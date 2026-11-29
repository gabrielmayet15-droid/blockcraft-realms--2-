/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockType, PlayerState } from '../types/game';
import { drawHero, FIGURE_BODY_HEIGHT, getHeroLayers } from './heroComposite';
import { atlasPos, getBlockDef, getTileAtlas, TILE_SIZE } from './blocks';
import { drawGearIcon } from './spriteAssets';

interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ProcessedFrame {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

class HeroSpriteManager {
  private isLoaded: boolean = false;
  private idleFrame: ProcessedFrame | null = null;
  private walkFrames: ProcessedFrame[] = [];
  private jumpFrames: ProcessedFrame[] = [];
  private mineFrames: ProcessedFrame[] = [];
  private animTimer: number = 0;

  constructor() {
    this.loadSpriteSheet();
  }

  /** Draws the item swung or carried by a dressed hero, grip at the origin. */
  private drawHeld(ctx: CanvasRenderingContext2D, id: BlockType, size: number): void {
    const isTool = getBlockDef(id).tool !== undefined;
    // Tools are gripped low on the handle; everything else sits in the palm
    const x = -size * 0.2;
    const y = isTool ? -size * 0.85 : -size * 0.35;
    const s = isTool ? size : size * 0.6;
    if (drawGearIcon(ctx, id, x, y, s)) return;
    const { sx, sy } = atlasPos(id);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(getTileAtlas(), sx, sy, TILE_SIZE, TILE_SIZE, x, y, s, s);
    ctx.restore();
  }

  /**
   * Draws the hero in their worn gear. Returns false if nothing is worn or the
   * gear images haven't loaded, so the plain sprite sheet can be used instead.
   */
  private drawEquipped(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    screenCenterX: number,
    screenCenterY: number,
    targetHeight: number
  ): boolean {
    if (!Object.values(player.equipment).some((id) => id !== undefined)) return false;
    const layers = getHeroLayers(player.equipment);
    if (!layers) return false;

    const mining = player.miningTile !== null && player.miningProgress > 0;
    const attacking = (player.swing ?? 0) > 0;
    const swing = attacking ? 1 - player.swing! : mining ? (player.miningTimer * 2.6) % 1 : null;
    const airborne = !player.onGround && !player.isFlying;
    const walking = !airborne && Math.abs(player.vx) > 0.5;
    const slot = player.inventory[player.selectedHotbarIndex];
    const held = slot && slot.count > 0 && slot.blockId !== BlockType.AIR ? slot.blockId : null;

    const scale = (targetHeight * 1.12) / FIGURE_BODY_HEIGHT;
    ctx.save();
    ctx.translate(screenCenterX, screenCenterY + targetHeight * 0.5);
    ctx.scale(player.facing === 'left' ? -scale : scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (player.isCreative && player.isFlying) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(-85, -215, 170, 225);
    }
    drawHero(
      ctx,
      layers,
      { walk: walking ? this.animTimer * 9 : null, airborne, swing },
      held,
      (c, id, size) => this.drawHeld(c, id, size)
    );
    ctx.restore();
    return true;
  }

  public getIsLoaded(): boolean {
    return this.isLoaded;
  }

  private loadSpriteSheet(): void {
    if (typeof window === 'undefined') return;

    const img = new Image();
    img.src = '/hero_spritesheet.png';
    img.onload = () => {
      this.processSpriteSheet(img);
    };
  }

  private processSpriteSheet(img: HTMLImageElement): void {
    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = img.naturalWidth;
    rawCanvas.height = img.naturalHeight;
    const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
    if (!rawCtx) return;

    rawCtx.drawImage(img, 0, 0);
    const rawData = rawCtx.getImageData(0, 0, rawCanvas.width, rawCanvas.height);
    const pixels = rawData.data;

    // Background color: [200, 209, 216]
    const isBg = (r: number, g: number, b: number) => {
      return (
        Math.abs(r - 200) < 26 &&
        Math.abs(g - 210) < 26 &&
        Math.abs(b - 217) < 26
      );
    };

    // Cuts a frame, keys out background, removes grey border
    const extractFrame = (box: FrameRect): ProcessedFrame => {
      // Inset 5px past grey border
      const insetX = box.x + 5;
      const insetY = box.y + 5;
      const insetW = box.w - 10;
      const insetH = box.h - 10;

      // Find tight bounds of non-bg pixels
      let minX = insetW;
      let maxX = 0;
      let minY = insetH;
      let maxY = 0;

      for (let y = 0; y < insetH; y++) {
        for (let x = 0; x < insetW; x++) {
          const idx = ((insetY + y) * rawCanvas.width + (insetX + x)) * 4;
          const r = pixels[idx];
          const g = pixels[idx + 1];
          const b = pixels[idx + 2];

          if (!isBg(r, g, b)) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX <= minX || maxY <= minY) {
        // Fallback frame if empty
        minX = 0;
        maxX = insetW - 1;
        minY = 0;
        maxY = insetH - 1;
      }

      const tightW = maxX - minX + 1;
      const tightH = maxY - minY + 1;

      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = tightW;
      frameCanvas.height = tightH;
      const frameCtx = frameCanvas.getContext('2d');
      if (!frameCtx) return { canvas: frameCanvas, width: tightW, height: tightH };

      const frameData = frameCtx.createImageData(tightW, tightH);
      const dest = frameData.data;

      for (let y = 0; y < tightH; y++) {
        for (let x = 0; x < tightW; x++) {
          const srcIdx = ((insetY + minY + y) * rawCanvas.width + (insetX + minX + x)) * 4;
          const destIdx = (y * tightW + x) * 4;

          const r = pixels[srcIdx];
          const g = pixels[srcIdx + 1];
          const b = pixels[srcIdx + 2];

          if (isBg(r, g, b)) {
            // Transparent
            dest[destIdx + 3] = 0;
          } else {
            dest[destIdx] = r;
            dest[destIdx + 1] = g;
            dest[destIdx + 2] = b;
            dest[destIdx + 3] = 255;
          }
        }
      }

      frameCtx.putImageData(frameData, 0, 0);
      return { canvas: frameCanvas, width: tightW, height: tightH };
    };

    // Extract Idle (Side 3/4 view)
    this.idleFrame = extractFrame({ x: 248, y: 414, w: 107, h: 115 });

    // Extract Walk (4 frames under WALK)
    this.walkFrames = [
      extractFrame({ x: 533, y: 98, w: 111, h: 124 }),
      extractFrame({ x: 649, y: 98, w: 115, h: 124 }),
      extractFrame({ x: 768, y: 98, w: 115, h: 124 }),
      extractFrame({ x: 888, y: 98, w: 111, h: 124 }),
    ];

    // Extract Jump (2 frames under JUMP)
    this.jumpFrames = [
      extractFrame({ x: 533, y: 257, w: 111, h: 119 }),
      extractFrame({ x: 648, y: 256, w: 116, h: 120 }),
    ];

    // Extract Attack / Mine (Pickaxe windup, strike, axe)
    this.mineFrames = [
      extractFrame({ x: 648, y: 416, w: 116, h: 113 }),
      extractFrame({ x: 768, y: 414, w: 116, h: 116 }),
      extractFrame({ x: 529, y: 414, w: 116, h: 115 }),
    ];

    this.isLoaded = true;
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    screenCenterX: number,
    screenCenterY: number,
    targetWidth: number,
    targetHeight: number,
    dt: number
  ): boolean {
    this.animTimer += dt;
    if (this.drawEquipped(ctx, player, screenCenterX, screenCenterY, targetHeight)) return true;
    if (!this.isLoaded || !this.idleFrame) return false;

    let currentFrame: ProcessedFrame = this.idleFrame;

    // Pick appropriate frame based on player action
    if ((player.swing ?? 0) > 0) {
      // Attacking: wind up, then strike
      currentFrame = this.mineFrames[player.swing! > 0.5 ? 0 : 1] || this.idleFrame;
    } else if (player.miningTile && player.miningProgress > 0) {
      // Mining: alternate strike animation
      const mineIndex = Math.min(
        this.mineFrames.length - 1,
        Math.floor(player.miningProgress * this.mineFrames.length)
      );
      currentFrame = this.mineFrames[mineIndex] || this.idleFrame;
    } else if (!player.onGround && !player.isFlying) {
      // In air (jump / fall)
      const jumpIndex = player.vy < 0 ? 0 : 1;
      currentFrame = this.jumpFrames[jumpIndex] || this.idleFrame;
    } else if (Math.abs(player.vx) > 0.5) {
      // Walking: 4 frames cycle
      const walkFps = 9;
      const walkIndex = Math.floor(this.animTimer * walkFps) % this.walkFrames.length;
      currentFrame = this.walkFrames[walkIndex] || this.idleFrame;
    } else {
      // Idle
      currentFrame = this.idleFrame;
    }

    ctx.save();
    ctx.translate(screenCenterX, screenCenterY);

    // Flip horizontally when facing left
    if (player.facing === 'left') {
      ctx.scale(-1, 1);
    }

    // Creative Flying aura
    if (player.isCreative && player.isFlying) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(-targetWidth * 0.6, -targetHeight * 0.55, targetWidth * 1.2, targetHeight * 1.1);
    }

    // Draw sprite scaled cleanly to player collision box dimensions
    // Feet aligned to bottom of player hitbox for natural footing on terrain
    const scale = (targetHeight * 1.12) / currentFrame.height;
    const drawW = currentFrame.width * scale;
    const drawH = currentFrame.height * scale;

    ctx.drawImage(
      currentFrame.canvas,
      -drawW * 0.5,
      targetHeight * 0.5 - drawH,
      drawW,
      drawH
    );

    ctx.restore();
    return true;
  }
}

export const heroSpriteManager = new HeroSpriteManager();
