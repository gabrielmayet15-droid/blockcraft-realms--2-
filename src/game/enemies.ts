/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Monsters: where they appear, how they move and attack, taking damage and
 * dropping loot. Pure game logic with no drawing, so it can be tested.
 *
 * Positions are in tiles; (x, y) is the top-left of the hitbox, like the player.
 */

import { BlockType, PlayerState, ToolInfo } from '../types/game';
import type { World } from './world';
import { getBlockDef } from './blocks';

export type EnemyKind = 'slime' | 'goblin' | 'spider' | 'bat' | 'skeleton' | 'golem' | 'dragon';
export type EnemyAnim = 'idle' | 'walk' | 'attack' | 'hurt' | 'death';

export interface DropRule {
  id: BlockType;
  min: number;
  max: number;
  chance: number;
}

export interface EnemySpec {
  name: string;
  health: number;
  /** Damage before armor (the player has 20 health). */
  damage: number;
  speed: number;
  width: number;
  height: number;
  /** Drawn height of the idle sprite, in tiles. */
  spriteHeight: number;
  /** Distance at which it notices the player. */
  aggro: number;
  /** Horizontal gap at which it starts an attack. */
  reach: number;
  /** Seconds of warning before the blow, the length of the blow, and the pause after. */
  windup: number;
  strike: number;
  cooldown: number;
  flying?: boolean;
  /** Heavy monsters aren't interrupted or knocked far by hits. */
  heavy?: boolean;
  drops: DropRule[];
}

const drop = (id: BlockType, min: number, max: number, chance = 1): DropRule => ({ id, min, max, chance });

export const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  slime: {
    name: 'Cave Slime', health: 10, damage: 2, speed: 2.6, width: 0.9, height: 0.7, spriteHeight: 0.9,
    aggro: 9, reach: 0.9, windup: 0.4, strike: 0.45, cooldown: 1.1,
    drops: [drop(BlockType.FIBER, 1, 2)],
  },
  goblin: {
    name: 'Goblin Bandit', health: 16, damage: 3, speed: 3.4, width: 0.75, height: 1.3, spriteHeight: 1.55,
    aggro: 12, reach: 0.9, windup: 0.45, strike: 0.3, cooldown: 1.6,
    drops: [drop(BlockType.LEATHER, 1, 2), drop(BlockType.APPLE, 1, 1, 0.35), drop(BlockType.GOLD_INGOT, 1, 1, 0.2)],
  },
  spider: {
    name: 'Forest Spider', health: 14, damage: 3, speed: 3, width: 1.3, height: 0.8, spriteHeight: 1.05,
    aggro: 10, reach: 1.8, windup: 0.55, strike: 0.5, cooldown: 1.7,
    drops: [drop(BlockType.FIBER, 2, 3)],
  },
  bat: {
    name: 'Giant Cave Bat', health: 6, damage: 2, speed: 3.6, width: 0.9, height: 0.7, spriteHeight: 1,
    aggro: 11, reach: 1.2, windup: 0.3, strike: 0.45, cooldown: 1.3, flying: true,
    drops: [drop(BlockType.FEATHER, 1, 2)],
  },
  skeleton: {
    name: 'Skeleton Miner', health: 20, damage: 4, speed: 2.1, width: 0.75, height: 1.6, spriteHeight: 1.9,
    aggro: 11, reach: 1.1, windup: 0.6, strike: 0.3, cooldown: 1.5,
    drops: [drop(BlockType.COAL, 1, 3), drop(BlockType.IRON_INGOT, 1, 2, 0.4)],
  },
  golem: {
    name: 'Stone Golem', health: 48, damage: 8, speed: 1.4, width: 1.4, height: 1.9, spriteHeight: 2.3,
    aggro: 9, reach: 1.7, windup: 0.9, strike: 0.4, cooldown: 1.8, heavy: true,
    drops: [drop(BlockType.COBBLESTONE, 3, 6), drop(BlockType.IRON_ORE, 1, 3), drop(BlockType.DIAMOND, 1, 1, 0.15)],
  },
  dragon: {
    name: 'Crystal Dragon', health: 90, damage: 6, speed: 2.2, width: 2.2, height: 1.9, spriteHeight: 2.6,
    aggro: 16, reach: 8, windup: 0.8, strike: 0.5, cooldown: 2, heavy: true,
    drops: [drop(BlockType.DIAMOND, 4, 7), drop(BlockType.GOLD_INGOT, 3, 6)],
  },
};

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  health: number;
  onGround: boolean;
  anim: EnemyAnim;
  /** Seconds spent in the current animation. */
  animTime: number;
  /** Seconds until it may attack again. */
  cooldown: number;
  /** The current blow has already landed. */
  struck: boolean;
  /** Seconds left of the white flash after being hit. */
  flash: number;
  /** Seconds until it picks a new direction to wander. */
  think: number;
  /** Seconds until a slime may hop again. */
  hop: number;
  /** The dragon is swiping its tail rather than breathing. */
  swipe?: boolean;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
}

/** A blow that reached the player this frame. `fromX` gives the knockback direction. */
export interface PlayerHit {
  damage: number;
  fromX: number;
}

export interface EnemyDeath {
  enemy: Enemy;
  loot: [BlockType, number][];
}

/** Most monsters alive at once: fewer in the open than in the caves. */
export const MAX_SURFACE_ENEMIES = 3;
export const MAX_CAVE_ENEMIES = 5;
export const ATTACK_COOLDOWN = 0.4;
export const ATTACK_REACH = 3.2;
const HURT_TIME = 0.25;
const DEATH_TIME = 1.4;
const SPAWN_INTERVAL = 8;
const START_GRACE = 45;
const DESPAWN_DISTANCE = 46;
const TORCH_SAFE_RADIUS = 7;
const GRAVITY = 26;
/** Seconds before another dragon may appear. */
const DRAGON_REST = 240;

/** Damage one hit deals with the held tool (bare hands if none). */
export function attackDamage(tool: ToolInfo | undefined): number {
  if (!tool) return 2;
  return [2, 4, 5, 7, 9][tool.tier] + (tool.kind === 'axe' ? 1 : 0);
}

export function rollLoot(kind: EnemyKind, random: () => number = Math.random): [BlockType, number][] {
  const loot: [BlockType, number][] = [];
  for (const rule of ENEMY_SPECS[kind].drops) {
    if (random() >= rule.chance) continue;
    loot.push([rule.id, rule.min + Math.floor(random() * (rule.max - rule.min + 1))]);
  }
  return loot;
}

/**
 * True if a tile stops monsters. They slip past the trunks and leaves of wild
 * trees (otherwise every tree would pen them in), but not blocks a player placed.
 */
function stops(world: World, tx: number, ty: number): boolean {
  const id = world.getTile(tx, ty);
  if (!getBlockDef(id).solid) return false;
  if (id !== BlockType.WOOD_LOG && id !== BlockType.LEAVES) return true;
  return world.modifiedTiles[ty * world.width + tx] !== undefined;
}

/** True if a box overlaps any tile that stops monsters. */
function blocked(world: World, x: number, y: number, w: number, h: number): boolean {
  for (let ty = Math.floor(y); ty <= Math.floor(y + h - 0.001); ty++) {
    for (let tx = Math.floor(x); tx <= Math.floor(x + w - 0.001); tx++) {
      if (stops(world, tx, ty)) return true;
    }
  }
  return false;
}

/** True if no solid tile lies on the straight line between two points. */
export function hasLineOfSight(world: World, ax: number, ay: number, bx: number, by: number): boolean {
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 4);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const tx = Math.floor(ax + (bx - ax) * t);
    const ty = Math.floor(ay + (by - ay) * t);
    if (stops(world, tx, ty) && !getBlockDef(world.getTile(tx, ty)).transparent) return false;
  }
  return true;
}

export class EnemyManager {
  public enemies: Enemy[] = [];
  public projectiles: Projectile[] = [];
  private nextId = 1;
  private spawnTimer = START_GRACE;
  private dragonTimer = 0;

  constructor(private random: () => number = Math.random) {}

  /** Removes every monster and holds off new ones for `grace` seconds. */
  public clear(grace = START_GRACE): void {
    this.enemies = [];
    this.projectiles = [];
    this.spawnTimer = grace;
  }

  public spawn(kind: EnemyKind, x: number, y: number): Enemy {
    const enemy: Enemy = {
      id: this.nextId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: 'left',
      health: ENEMY_SPECS[kind].health,
      onGround: false,
      anim: 'idle',
      animTime: 0,
      cooldown: 0.8,
      struck: false,
      flash: 0,
      think: 0,
      hop: 0,
    };
    this.enemies.push(enemy);
    return enemy;
  }

  /** The living monster under a world point, if any. */
  public enemyAt(wx: number, wy: number, padding = 0.25): Enemy | null {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.anim === 'death') continue;
      const spec = ENEMY_SPECS[e.kind];
      // The sprite is taller than the hitbox, so accept clicks on its upper part too
      const top = e.y + spec.height - Math.max(spec.height, spec.spriteHeight);
      if (
        wx >= e.x - padding && wx <= e.x + spec.width + padding &&
        wy >= top - padding && wy <= e.y + spec.height + padding
      ) {
        return e;
      }
    }
    return null;
  }

  /** True if the player is close enough, with nothing in the way, to hit it. */
  public canReach(world: World, player: PlayerState, e: Enemy): boolean {
    const spec = ENEMY_SPECS[e.kind];
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const nx = Math.max(e.x, Math.min(px, e.x + spec.width));
    const ny = Math.max(e.y, Math.min(py, e.y + spec.height));
    return (
      Math.hypot(nx - px, ny - py) <= ATTACK_REACH &&
      hasLineOfSight(world, px, py, e.x + spec.width / 2, e.y + spec.height / 2)
    );
  }

  /** The closest monster the player could strike in the direction they face. */
  public nearestTarget(world: World, player: PlayerState): Enemy | null {
    const px = player.x + player.width / 2;
    let best: Enemy | null = null;
    let bestDistance = Infinity;
    for (const e of this.enemies) {
      if (e.anim === 'death' || !this.canReach(world, player, e)) continue;
      const dx = e.x + ENEMY_SPECS[e.kind].width / 2 - px;
      const behind = player.facing === 'right' ? dx < -0.6 : dx > 0.6;
      const distance = Math.abs(dx) + (behind ? 10 : 0);
      if (distance < bestDistance) {
        best = e;
        bestDistance = distance;
      }
    }
    return best;
  }

  /** Hurts a monster. Returns its loot if the blow killed it. */
  public damage(e: Enemy, amount: number, fromX: number): EnemyDeath | null {
    if (e.anim === 'death') return null;
    const spec = ENEMY_SPECS[e.kind];
    e.health -= amount;
    e.flash = 0.15;
    const away = e.x + spec.width / 2 >= fromX ? 1 : -1;
    e.vx = away * (spec.heavy ? 1.5 : 6);
    if (!spec.heavy) e.vy = -4;

    if (e.health <= 0) {
      e.health = 0;
      this.setAnim(e, 'death');
      return { enemy: e, loot: rollLoot(e.kind, this.random) };
    }
    if (!spec.heavy) {
      this.setAnim(e, 'hurt');
      e.cooldown = Math.max(e.cooldown, 0.35);
    }
    return null;
  }

  /** Advances every monster and projectile; returns the blows that hit the player. */
  public update(world: World, player: PlayerState, dt: number): PlayerHit[] {
    const hits: PlayerHit[] = [];
    this.dragonTimer = Math.max(0, this.dragonTimer - dt);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = SPAWN_INTERVAL;
      this.trySpawn(world, player);
    }

    for (const e of this.enemies) this.updateEnemy(e, world, player, dt, hits);
    this.updateProjectiles(world, player, dt, hits);

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    this.enemies = this.enemies.filter(
      (e) =>
        !(e.anim === 'death' && e.animTime > DEATH_TIME) &&
        Math.hypot(e.x - px, e.y - py) < DESPAWN_DISTANCE &&
        e.y < world.height
    );
    return hits;
  }

  private setAnim(e: Enemy, anim: EnemyAnim): void {
    if (e.anim === anim) return;
    e.anim = anim;
    e.animTime = 0;
    e.struck = false;
  }

  private updateEnemy(e: Enemy, world: World, player: PlayerState, dt: number, hits: PlayerHit[]): void {
    const spec = ENEMY_SPECS[e.kind];
    e.animTime += dt;
    e.flash = Math.max(0, e.flash - dt);
    e.cooldown = Math.max(0, e.cooldown - dt);
    e.think -= dt;
    if (e.onGround) e.hop -= dt;

    const cx = e.x + spec.width / 2;
    const cy = e.y + spec.height / 2;
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dx = px - cx;
    const dy = py - cy;
    const gapX = Math.max(0, Math.abs(dx) - (spec.width + player.width) / 2);
    const distance = Math.hypot(dx, dy);
    const notices =
      !player.isCreative && distance < spec.aggro && hasLineOfSight(world, cx, cy, px, py);

    if (e.anim === 'death') {
      e.vx *= Math.max(0, 1 - 6 * dt);
      this.move(e, world, dt, false);
      return;
    }

    if (e.anim === 'hurt') {
      if (e.animTime >= HURT_TIME) this.setAnim(e, 'idle');
      this.move(e, world, dt, spec.flying === true);
      return;
    }

    if (e.anim === 'attack') {
      const striking = e.animTime >= spec.windup;
      if (striking && !e.struck) this.beginStrike(e, world, player, hits);
      // Lunging monsters hurt on contact for as long as the blow lasts
      if (striking && (e.kind === 'slime' || e.kind === 'spider' || e.kind === 'bat' || e.kind === 'goblin')) {
        if (e.cooldown <= 0 && this.touches(e, player, 0.15)) {
          hits.push({ damage: spec.damage, fromX: cx });
          e.cooldown = spec.cooldown;
        }
      } else if (!striking) {
        e.vx *= Math.max(0, 1 - 10 * dt);
        if (spec.flying) e.vy *= Math.max(0, 1 - 8 * dt);
      }
      if (e.animTime >= spec.windup + spec.strike) {
        e.cooldown = Math.max(e.cooldown, spec.cooldown);
        this.setAnim(e, 'idle');
      }
      this.move(e, world, dt, spec.flying === true);
      return;
    }

    if (notices) e.facing = dx >= 0 ? 'right' : 'left';

    const inRange = spec.flying
      ? distance < spec.reach + 0.6
      : gapX <= spec.reach && Math.abs(dy) < (e.kind === 'dragon' ? 3 : 1.8);
    if (notices && inRange && e.cooldown <= 0 && (e.onGround || spec.flying)) {
      this.setAnim(e, 'attack');
      this.move(e, world, dt, spec.flying === true);
      return;
    }

    // Moving about
    let direction = 0;
    if (notices) {
      const closeEnough = e.kind === 'dragon' ? gapX < 3.5 : gapX < Math.min(spec.reach, 0.5);
      direction = closeEnough ? 0 : Math.sign(dx);
    } else {
      if (e.think <= 0) {
        e.think = 1.5 + this.random() * 3;
        // Out of sight, monsters mostly drift towards the player, so they do turn up
        const towards: Enemy['facing'] = dx >= 0 ? 'right' : 'left';
        const away: Enemy['facing'] = dx >= 0 ? 'left' : 'right';
        e.facing = !player.isCreative && this.random() < 0.8 ? towards : away;
      }
      direction = e.think > 0.8 ? (e.facing === 'right' ? 0.6 : -0.6) : 0;
    }

    if (spec.flying) {
      // Hover a little above the player while hunting, bob when idle
      const targetVx = notices ? Math.sign(dx) * spec.speed : direction * spec.speed;
      const targetVy = notices
        ? Math.max(-spec.speed, Math.min(spec.speed, (dy - 1) * 2))
        : Math.sin(e.animTime * 3 + e.id) * 0.8;
      e.vx += (targetVx - e.vx) * Math.min(1, 4 * dt);
      e.vy += (targetVy - e.vy) * Math.min(1, 4 * dt);
      this.setAnim(e, 'walk');
      this.move(e, world, dt, true);
      return;
    }

    if (e.kind === 'slime') {
      // Slimes travel in hops
      if (e.onGround) {
        e.vx *= Math.max(0, 1 - 12 * dt);
        if (direction !== 0 && e.hop <= 0) {
          e.vy = -10.5; // high enough to clear a two-block step
          e.vx = Math.sign(direction) * spec.speed;
          e.onGround = false;
          e.hop = notices ? 0.45 : 0.9;
        }
      } else if (direction !== 0) {
        // Keep pushing in mid-air, so a hop carries it over the ledge it jumped at
        e.vx = Math.sign(direction) * spec.speed;
      }
    } else {
      const target = direction * spec.speed;
      e.vx += (target - e.vx) * Math.min(1, 8 * dt);
    }
    this.setAnim(e, Math.abs(e.vx) > 0.3 ? 'walk' : 'idle');

    const wanted = e.vx;
    const hitWall = this.move(e, world, dt, false);
    if (hitWall && direction !== 0) {
      if (e.kind === 'spider') {
        e.vy = -3.5; // spiders scale walls
        e.vx = wanted;
      } else if (e.onGround) {
        e.vy = -10.5; // jump up a ledge, as high as the player can
        e.onGround = false;
      }
    }
  }

  /** The moment the windup ends. */
  private beginStrike(e: Enemy, world: World, player: PlayerState, hits: PlayerHit[]): void {
    e.struck = true;
    const spec = ENEMY_SPECS[e.kind];
    const cx = e.x + spec.width / 2;
    const cy = e.y + spec.height / 2;
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dir = e.facing === 'right' ? 1 : -1;
    const gapX = Math.max(0, Math.abs(px - cx) - (spec.width + player.width) / 2);
    const inFront = (px - cx) * dir > -0.4;
    // A contact blow may land during this strike even right after an earlier cooldown
    e.cooldown = 0;

    switch (e.kind) {
      case 'slime':
        e.vx = dir * 5.5;
        e.vy = -5;
        break;
      case 'spider':
        e.vx = dir * 7;
        e.vy = -6.5;
        break;
      case 'goblin':
        e.vx = dir * 7.5;
        break;
      case 'bat': {
        const length = Math.hypot(px - cx, py - cy) || 1;
        e.vx = ((px - cx) / length) * 8;
        e.vy = ((py - cy) / length) * 8;
        break;
      }
      case 'skeleton':
        if (!player.isCreative && inFront && gapX <= spec.reach + 0.3 && Math.abs(py - cy) < 1.8) {
          hits.push({ damage: spec.damage, fromX: cx });
        }
        break;
      case 'golem':
        // The ground slam shakes everything standing nearby, on either side
        if (!player.isCreative && gapX <= 2.4 && Math.abs(player.y + player.height - (e.y + spec.height)) < 1.2) {
          hits.push({ damage: spec.damage, fromX: cx });
        }
        break;
      case 'dragon':
        e.swipe = gapX < 1.4;
        if (e.swipe) {
          // Tail swipe up close
          if (!player.isCreative && Math.abs(py - cy) < 2.5) hits.push({ damage: spec.damage, fromX: cx });
        } else {
          // Crystal breath: a fan of shards from the mouth
          const mx = cx + dir * spec.width * 0.55;
          const my = e.y + spec.height * 0.2;
          const aim = Math.atan2(py - my, px - mx);
          for (const spread of [-0.18, 0, 0.18]) {
            this.projectiles.push({
              x: mx,
              y: my,
              vx: Math.cos(aim + spread) * 9,
              vy: Math.sin(aim + spread) * 9,
              life: 1.6,
              damage: 4,
            });
          }
        }
        break;
    }
    if (e.kind === 'skeleton' || e.kind === 'golem' || e.kind === 'dragon') e.cooldown = spec.cooldown;
  }

  private updateProjectiles(world: World, player: PlayerState, dt: number, hits: PlayerHit[]): void {
    this.projectiles = this.projectiles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) return false;
      if (stops(world, Math.floor(p.x), Math.floor(p.y))) return false;
      if (
        !player.isCreative &&
        p.x > player.x && p.x < player.x + player.width &&
        p.y > player.y && p.y < player.y + player.height
      ) {
        hits.push({ damage: p.damage, fromX: p.x - p.vx });
        return false;
      }
      return true;
    });
  }

  private touches(e: Enemy, player: PlayerState, margin: number): boolean {
    if (player.isCreative) return false;
    const spec = ENEMY_SPECS[e.kind];
    return (
      e.x - margin < player.x + player.width && e.x + spec.width + margin > player.x &&
      e.y - margin < player.y + player.height && e.y + spec.height + margin > player.y
    );
  }

  /** Moves with tile collision. Returns true if a wall stopped it sideways. */
  private move(e: Enemy, world: World, dt: number, flying: boolean): boolean {
    const spec = ENEMY_SPECS[e.kind];
    if (!flying) e.vy = Math.min(20, e.vy + GRAVITY * dt);
    let hitWall = false;

    const nx = e.x + e.vx * dt;
    if (!blocked(world, nx, e.y, spec.width, spec.height)) {
      e.x = nx;
    } else {
      // Stop flush against the wall
      e.x = e.vx > 0 ? Math.floor(nx + spec.width) - spec.width - 0.001 : Math.floor(nx) + 1.001;
      if (blocked(world, e.x, e.y, spec.width, spec.height)) e.x = nx - e.vx * dt;
      e.vx = 0;
      hitWall = true;
    }

    const ny = e.y + e.vy * dt;
    e.onGround = false;
    if (!blocked(world, e.x, ny, spec.width, spec.height)) {
      e.y = ny;
    } else {
      if (e.vy > 0) {
        const resting = Math.floor(ny + spec.height) - spec.height - 0.001;
        if (!blocked(world, e.x, resting, spec.width, spec.height)) e.y = resting;
        e.onGround = true;
      }
      e.vy = 0;
    }
    return hitWall;
  }

  /** Picks a monster suited to the place and time, near but not on top of the player. */
  private trySpawn(world: World, player: PlayerState): void {
    if (player.isCreative) return;
    const living = this.enemies.filter((e) => e.anim !== 'death').length;
    const night = world.getSkyBrightness() < 9;
    // Monsters share the player's level: surface ones above ground, cave ones below
    const column = Math.max(0, Math.min(world.width - 1, Math.floor(player.x)));
    const underground = player.y + player.height > world.surfaceHeights[column] + 3;
    if (living >= (underground ? MAX_CAVE_ENEMIES : MAX_SURFACE_ENEMIES)) return;
    // By daylight the surface is quiet apart from the odd slime
    if (!underground && !night && (living >= 2 || this.random() < 0.6)) return;
    for (let attempt = 0; attempt < 12; attempt++) {
      const side = this.random() < 0.5 ? -1 : 1;
      // Just beyond the edge of the screen
      const tx = Math.floor(player.x + side * (13 + this.random() * 7));
      if (tx < 2 || tx >= world.width - 3) continue;
      const startY = Math.floor(player.y + (this.random() - 0.5) * 16);
      if (startY < 2 || startY >= world.height - 4) continue;

      const kind = this.pickKind(underground, night, startY);
      const spot = this.findStandingSpot(world, kind, tx, startY, underground);
      if (!spot) continue;

      this.spawn(kind, spot.x, spot.y);
      if (kind === 'dragon') this.dragonTimer = DRAGON_REST;
      return;
    }
  }

  private pickKind(underground: boolean, night: boolean, depth: number): EnemyKind {
    const table: [EnemyKind, number][] = underground
      ? [
          ['slime', 3],
          ['bat', 4],
          ['skeleton', 3],
          ['spider', 2],
          ['golem', depth > 75 ? 2 : 0],
          ['dragon', depth > 95 && this.dragonTimer <= 0 ? 0.8 : 0],
        ]
      : night
      ? [['slime', 2], ['goblin', 4], ['spider', 3], ['golem', 0.5]]
      : [['slime', 1]];
    let roll = this.random() * table.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [kind, weight] of table) {
      roll -= weight;
      if (roll < 0) return kind;
    }
    return 'slime';
  }

  /** A dry, open, unlit spot at or below (tx, startY) big enough for the monster. */
  private findStandingSpot(
    world: World,
    kind: EnemyKind,
    tx: number,
    startY: number,
    underground: boolean
  ): { x: number; y: number } | null {
    const spec = ENEMY_SPECS[kind];
    // On the surface, drop in from the terrain line; underground, search downwards
    let y = underground ? startY : Math.max(2, world.surfaceHeights[tx] - 8);
    for (let i = 0; i < 14 && y < world.height - 3; i++, y++) {
      const top = y - spec.height;
      const floorUnder = blocked(world, tx, y, spec.width, 0.5);
      if (!floorUnder || blocked(world, tx, top - 0.001, spec.width, spec.height)) continue;
      if (underground && y <= world.surfaceHeights[tx] + 3) continue;
      for (let wy = Math.floor(top); wy < y; wy++) {
        for (let wx = tx; wx <= Math.floor(tx + spec.width); wx++) {
          if (world.getTile(wx, wy) === BlockType.WATER) return null;
        }
      }
      for (const idx of world.torches) {
        const lx = idx % world.width;
        const ly = Math.floor(idx / world.width);
        if (Math.hypot(lx - tx, ly - y) < TORCH_SAFE_RADIUS && getBlockDef(world.getTile(lx, ly)).lightEmission > 5) {
          return null;
        }
      }
      return { x: tx, y: top - 0.001 };
    }
    return null;
  }
}
