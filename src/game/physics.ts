/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PlayerState, Vector2D, BlockType } from '../types/game';
import { World } from './world';
import { getBlockDef } from './blocks';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressedEdge: boolean;
  jumpReleasedEdge: boolean;
  /** Held Shift: move faster on the ground. */
  sprint?: boolean;
}

export interface PhysicsResult {
  spawnedOrTeleported: boolean;
  splash: boolean;
  footstep: boolean;
  /** Health lost from this frame's landing (0 if none). */
  fallDamage: number;
  /** Downward speed when the player touched the ground this frame (0 if they didn't land). */
  landingSpeed: number;
}

export const GRAVITY = 28.0; // tiles / s^2
export const WALK_SPEED = 6.2; // tiles / s
export const FLY_SPEED = 12.0; // tiles / s in creative
export const JUMP_VELOCITY = -10.5; // tiles / s
export const WATER_GRAVITY = 6.0;
export const WATER_DRAG = 0.82;
export const WATER_SWIM_UP = -4.5;
export const MAX_FALL_SPEED = 24.0;
export const REACH_DISTANCE = 6.0; // in tiles
export const SPRINT_MULTIPLIER = 1.5;
export const CLIMB_SPEED = 4.5; // tiles / s on ladders
/** Falls shorter than this many tiles are harmless; each extra tile costs 1 health. */
export const SAFE_FALL_DISTANCE = 3.5;

/**
 * Checks AABB intersection between two bounding boxes.
 */
export function checkAABB(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export class PhysicsController {
  private coyoteTimer: number = 0;
  private jumpBufferTimer: number = 0;
  /** Highest point (smallest y) since the player left the ground, or null when grounded/safe. */
  private fallStartY: number | null = null;

  /** Forget any fall in progress (after respawning or teleporting). */
  public resetFall(): void {
    this.fallStartY = null;
  }

  public updatePlayer(
    player: PlayerState,
    input: InputState,
    world: World,
    dt: number
  ): PhysicsResult {
    let spawnedOrTeleported = false;
    let splash = false;
    let footstep = false;
    let fallDamage = 0;
    let landingSpeed = 0;

    // Check world bounds / fall out of bottom
    if (player.y > world.height + 4) {
      player.x = world.spawnX;
      player.y = world.spawnY;
      player.vx = 0;
      player.vy = 0;
      this.fallStartY = null;
      return { spawnedOrTeleported: true, splash: false, footstep: false, fallDamage: 0, landingSpeed: 0 };
    }

    // Check if player is currently intersecting water
    const wasInWater = player.inWater;
    player.inWater = this.isPlayerInWater(player, world);

    if (!wasInWater && player.inWater && Math.abs(player.vy) > 2) {
      splash = true;
    }

    // Facing direction
    if (input.left && !input.right) {
      player.facing = 'left';
    } else if (input.right && !input.left) {
      player.facing = 'right';
    }

    // CREATIVE FLYING MODE
    if (player.isCreative && player.isFlying) {
      const moveSpeed = FLY_SPEED;
      player.vx = 0;
      player.vy = 0;

      if (input.left) player.vx -= moveSpeed;
      if (input.right) player.vx += moveSpeed;
      if (input.up) player.vy -= moveSpeed;
      if (input.down) player.vy += moveSpeed;

      player.x += player.vx * dt;
      player.y += player.vy * dt;

      // Clamp within world bounds
      player.x = Math.max(0.5, Math.min(world.width - player.width - 0.5, player.x));
      player.y = Math.max(0.5, Math.min(world.height - player.height - 0.5, player.y));
      player.onGround = false;
      this.fallStartY = null;
      return { spawnedOrTeleported, splash, footstep, fallDamage, landingSpeed };
    }

    // REGULAR SURVIVAL / WALKING PHYSICS
    // Horizontal acceleration & movement
    const speed = WALK_SPEED * (input.sprint && !player.inWater ? SPRINT_MULTIPLIER : 1);
    const targetVx = input.left ? -speed : input.right ? speed : 0;
    const accel = player.onGround ? 28.0 : 16.0;
    player.vx += (targetVx - player.vx) * Math.min(1, accel * dt);

    // Swimming in water
    const onLadder = this.isPlayerOnLadder(player, world);

    if (onLadder) {
      // Climb with up/jump, slide down with down, otherwise hold on
      if (input.up || input.jump) player.vy = -CLIMB_SPEED;
      else if (input.down) player.vy = CLIMB_SPEED;
      else player.vy = 0;
    } else if (player.inWater) {
      player.vy += WATER_GRAVITY * dt;
      player.vy *= Math.pow(WATER_DRAG, dt * 60);

      if (input.jump || input.up) {
        player.vy = WATER_SWIM_UP;
      }
    } else {
      // Gravity
      player.vy += GRAVITY * dt;
      if (player.vy > MAX_FALL_SPEED) {
        player.vy = MAX_FALL_SPEED;
      }

      // Coyote time tracking
      if (player.onGround) {
        this.coyoteTimer = 0.12; // 120ms coyote time
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      // Jump buffer tracking
      if (input.jumpPressedEdge) {
        this.jumpBufferTimer = 0.12;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      // Jump trigger
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        player.vy = JUMP_VELOCITY;
        player.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
      }

      // Variable jump height cut when releasing jump key while moving up
      if (input.jumpReleasedEdge && player.vy < -2.0) {
        player.vy *= 0.45;
      }
    }

    // Step physics & solve AABB collisions along X, then Y
    const fallingSpeed = player.vy;
    this.moveAndCollide(player, world, dt);

    // Fall damage: measured from the highest point of the jump/fall
    if (onLadder || player.inWater) {
      this.fallStartY = null;
    } else if (!player.onGround) {
      this.fallStartY = this.fallStartY === null ? player.y : Math.min(this.fallStartY, player.y);
    } else if (this.fallStartY !== null) {
      const distance = player.y - this.fallStartY;
      fallDamage = Math.max(0, Math.floor(distance - SAFE_FALL_DISTANCE));
      landingSpeed = Math.max(0, fallingSpeed);
      this.fallStartY = null;
    }
    if (player.isCreative) fallDamage = 0;

    return { spawnedOrTeleported, splash, footstep, fallDamage, landingSpeed };
  }

  private isPlayerOnLadder(player: PlayerState, world: World): boolean {
    const minX = Math.floor(player.x + 0.15);
    const maxX = Math.floor(player.x + player.width - 0.15);
    const minY = Math.floor(player.y + 0.1);
    const maxY = Math.floor(player.y + player.height - 0.05);
    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        if (getBlockDef(world.getTile(tx, ty)).climbable) return true;
      }
    }
    return false;
  }

  /**
   * Separated Axis AABB collision against solid world blocks.
   */
  private moveAndCollide(player: PlayerState, world: World, dt: number): void {
    // 1. Horizontal movement
    const dx = player.vx * dt;
    player.x += dx;

    // Check collisions with tiles in bounding area
    let minX = Math.floor(player.x);
    let maxX = Math.floor(player.x + player.width);
    let minY = Math.floor(player.y);
    let maxY = Math.floor(player.y + player.height);

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const blockId = world.getTile(tx, ty);
        const def = getBlockDef(blockId);
        if (!def.solid) continue;

        if (checkAABB(player.x, player.y, player.width, player.height, tx, ty, 1, 1)) {
          if (dx > 0) {
            // Moving right, hit left edge of tile
            player.x = tx - player.width;
            player.vx = 0;
          } else if (dx < 0) {
            // Moving left, hit right edge of tile
            player.x = tx + 1;
            player.vx = 0;
          }
        }
      }
    }

    // 2. Vertical movement
    const dy = player.vy * dt;
    player.y += dy;

    minX = Math.floor(player.x);
    maxX = Math.floor(player.x + player.width);
    minY = Math.floor(player.y);
    maxY = Math.floor(player.y + player.height);

    player.onGround = false;

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const blockId = world.getTile(tx, ty);
        const def = getBlockDef(blockId);
        if (!def.solid) continue;

        if (checkAABB(player.x, player.y, player.width, player.height, tx, ty, 1, 1)) {
          if (dy > 0) {
            // Falling down, landed on top of tile
            player.y = ty - player.height;
            player.vy = 0;
            player.onGround = true;
          } else if (dy < 0) {
            // Jumping up, hit bottom of tile
            player.y = ty + 1;
            player.vy = 0;
          }
        }
      }
    }

    // World border clamps
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    } else if (player.x > world.width - player.width) {
      player.x = world.width - player.width;
      player.vx = 0;
    }
  }

  private isPlayerInWater(player: PlayerState, world: World): boolean {
    const minX = Math.floor(player.x + 0.1);
    const maxX = Math.floor(player.x + player.width - 0.1);
    const minY = Math.floor(player.y + 0.2);
    const maxY = Math.floor(player.y + player.height - 0.2);

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const block = world.getTile(tx, ty);
        if (block === BlockType.WATER) return true;
      }
    }
    return false;
  }
}

/**
 * Checks if a tile is within reach distance of the player center.
 */
export function isTileWithinReach(
  player: PlayerState,
  tileX: number,
  tileY: number,
  maxReach = REACH_DISTANCE
): boolean {
  const playerCenterX = player.x + player.width * 0.5;
  const playerCenterY = player.y + player.height * 0.5;
  const tileCenterX = tileX + 0.5;
  const tileCenterY = tileY + 0.5;

  const dx = tileCenterX - playerCenterX;
  const dy = tileCenterY - playerCenterY;
  return dx * dx + dy * dy <= maxReach * maxReach;
}
