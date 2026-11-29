/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PlayerState, Vector2D, BlockType, Particle } from '../types/game';
import { World } from './world';
import {
  atlasPos,
  CRACK_ROW,
  getBlockDef,
  getTileAtlas,
  TILE_SIZE,
  WALL_DIRT,
  WALL_ROW,
  WALL_STONE,
} from './blocks';
import { isTileWithinReach } from './physics';
import { heroSpriteManager } from './heroSprites';
import type { RemotePlayer } from './multiplayer';
import type { EnemyManager } from './enemies';
import { drawEnemy, drawProjectile } from './enemySprites';

const REMOTE_W = 0.72;
const REMOTE_H = 1.68;

export interface Camera {
  x: number; // in world tile coords
  y: number;
  zoom: number; // pixels per tile (e.g. 32px or 40px)
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

type RGB = [number, number, number];

/** Sky colors (top, bottom) through the day. Time 0 = dawn, 6000 = noon, 12000 = dusk, 18000 = midnight. */
const SKY_KEYS: { t: number; top: RGB; bottom: RGB }[] = [
  { t: 0, top: [67, 56, 202], bottom: [251, 146, 60] },
  { t: 1500, top: [56, 189, 248], bottom: [186, 230, 253] },
  { t: 10500, top: [56, 189, 248], bottom: [186, 230, 253] },
  { t: 12000, top: [49, 46, 129], bottom: [234, 88, 12] },
  { t: 13500, top: [5, 8, 22], bottom: [15, 23, 42] },
  { t: 22500, top: [5, 8, 22], bottom: [15, 23, 42] },
  { t: 24000, top: [67, 56, 202], bottom: [251, 146, 60] },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRGB(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function rgb([r, g, b]: RGB, alpha = 1): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;
}

/** 0 at night, 1 in full daylight, smooth in between. */
function daylight(time: number): number {
  if (time >= 1500 && time <= 10500) return 1;
  if (time > 10500 && time < 13500) return 1 - (time - 10500) / 3000;
  if (time >= 13500 && time <= 22500) return 0;
  const t = time > 22500 ? time - 22500 : time + 1500; // 0..3000 across dawn
  return t / 3000;
}

export class GameRenderer {
  public camera: Camera;
  public particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private walkCycleTimer: number = 0;
  private torchFlicker: number = 0;
  private damageFlash: number = 0;
  private elapsed: number = 0;
  /** Small offscreen canvas holding one pixel of darkness per visible tile. */
  private lightCanvas: HTMLCanvasElement | null = null;

  constructor() {
    this.camera = {
      x: 128,
      y: 40,
      zoom: 36, // 36px per 16x16 tile = 2.25x pixel scale
    };
  }

  public addBlockBreakParticles(tileX: number, tileY: number, color: string): void {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.5;
      this.particles.push({
        x: tileX + 0.5 + (Math.random() - 0.5) * 0.4,
        y: tileY + 0.5 + (Math.random() - 0.5) * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.0, // slight upward pop
        life: 0,
        maxLife: 0.35 + Math.random() * 0.3,
        color,
        size: 3 + Math.random() * 3,
      });
    }
  }

  /** Puff of dust at the player's feet after a hard landing. */
  public addLandingDust(x: number, y: number): void {
    for (let i = 0; i < 10; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 0.4,
        y: y - 0.1,
        vx: dir * (1.5 + Math.random() * 2.5),
        vy: -1 - Math.random() * 1.5,
        life: 0,
        maxLife: 0.3 + Math.random() * 0.25,
        color: '#c8b8a0',
        size: 3 + Math.random() * 3,
      });
    }
  }

  /** Text that floats up from a point in the world and fades (e.g. "+1 Coal"). */
  public addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({ x, y, text, color, life: 0, maxLife: 1.3 });
    if (this.floatingTexts.length > 12) this.floatingTexts.shift();
  }

  /** Red screen-edge flash when the player is hurt. */
  public flashDamage(): void {
    this.damageFlash = 1;
  }

  public updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 18.0 * dt; // gravity
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life += dt;
      f.y -= 0.9 * dt;
      if (f.life >= f.maxLife) this.floatingTexts.splice(i, 1);
    }
  }

  /**
   * Main render method called every animation frame.
   */
  public render(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    world: World,
    player: PlayerState,
    hoveredTile: Vector2D | null,
    dt: number,
    remotePlayers?: Iterable<RemotePlayer>,
    playerLight: number = 0,
    monsters?: EnemyManager
  ): void {
    ctx.imageSmoothingEnabled = false;

    // Advance animation timers
    this.elapsed += dt;
    this.torchFlicker += dt * 8;
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    if (Math.abs(player.vx) > 0.5 && player.onGround) {
      this.walkCycleTimer += dt * 10;
    }

    // 1. Smooth Camera follow player
    const targetCamX = player.x + player.width * 0.5;
    const targetCamY = player.y + player.height * 0.5;
    const camLerp = Math.min(1, 8.0 * dt);
    this.camera.x += (targetCamX - this.camera.x) * camLerp;
    this.camera.y += (targetCamY - this.camera.y) * camLerp;

    // Viewport tile coordinates bounds
    const zoom = this.camera.zoom;
    const halfTilesX = canvasWidth / (2 * zoom);
    const halfTilesY = canvasHeight / (2 * zoom);

    const minTileX = Math.max(0, Math.floor(this.camera.x - halfTilesX) - 1);
    const maxTileX = Math.min(world.width - 1, Math.ceil(this.camera.x + halfTilesX) + 1);
    const minTileY = Math.max(0, Math.floor(this.camera.y - halfTilesY) - 1);
    const maxTileY = Math.min(world.height - 1, Math.ceil(this.camera.y + halfTilesY) + 1);

    // Coordinate conversion: World tile -> Screen pixels
    const worldToScreenX = (wx: number) => Math.floor(canvasWidth * 0.5 + (wx - this.camera.x) * zoom);
    const worldToScreenY = (wy: number) => Math.floor(canvasHeight * 0.5 + (wy - this.camera.y) * zoom);

    // 2. Draw Dynamic Sky & Background (Sun, Moon, Stars, Parallax Hills, Clouds)
    this.drawSkyAndParallax(ctx, canvasWidth, canvasHeight, world);

    // 3. Draw cave walls, blocks and edge shading
    const atlas = getTileAtlas();
    const tileSize = zoom;
    const cols = maxTileX - minTileX + 1;
    const rows = maxTileY - minTileY + 1;
    // Darkness per visible tile (0 = fully lit), filled while drawing tiles
    const darkness = new Float32Array(cols * rows);

    for (let ty = minTileY; ty <= maxTileY; ty++) {
      for (let tx = minTileX; tx <= maxTileX; tx++) {
        const blockId = world.getTile(tx, ty);
        const def = getBlockDef(blockId);
        const sx = worldToScreenX(tx);
        const sy = worldToScreenY(ty);
        // Size to the next tile's edge so rounding never leaves 1px seams
        const w = worldToScreenX(tx + 1) - sx;
        const h = worldToScreenY(ty + 1) - sy;

        // Below the original ground line, empty space shows a dark rock/dirt wall instead of sky
        const surface = world.surfaceHeights[tx];
        const showsWall = def.transparent && ty > surface;
        if (showsWall) {
          const wall = ty <= surface + 5 ? WALL_DIRT : WALL_STONE;
          ctx.drawImage(atlas, wall * TILE_SIZE, WALL_ROW * TILE_SIZE, TILE_SIZE, TILE_SIZE, sx, sy, w, h);
        }

        const light = world.getLight(tx, ty);
        const cell = (ty - minTileY) * cols + (tx - minTileX);
        // Open sky stays undarkened (the sky gradient already shows the time of day)
        darkness[cell] = blockId === BlockType.AIR && !showsWall ? 0 : Math.min(0.86, ((15 - light) / 15) * 0.92);

        if (blockId === BlockType.AIR) continue;

        const { sx: ax, sy: ay } = atlasPos(blockId);
        ctx.drawImage(atlas, ax, ay, TILE_SIZE, TILE_SIZE, sx, sy, w, h);

        // Water surface shimmer effect
        if (blockId === BlockType.WATER && world.getTile(tx, ty - 1) === BlockType.AIR) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          const shimmer = Math.sin(this.torchFlicker * 0.5 + tx * 0.8) * 2;
          ctx.fillRect(sx, sy, w, 2 + Math.max(0, shimmer));
        }

        // Edge shading on solid blocks next to open space gives the terrain depth
        if (!def.transparent) {
          const edge = Math.max(2, Math.round(tileSize / 14));
          if (getBlockDef(world.getTile(tx, ty - 1)).transparent) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
            ctx.fillRect(sx, sy, w, edge);
          }
          if (getBlockDef(world.getTile(tx, ty + 1)).transparent) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
            ctx.fillRect(sx, sy + h - edge, w, edge);
          }
          ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
          if (getBlockDef(world.getTile(tx - 1, ty)).transparent) ctx.fillRect(sx, sy, edge, h);
          if (getBlockDef(world.getTile(tx + 1, ty)).transparent) ctx.fillRect(sx + w - edge, sy, edge, h);
        }
      }
    }

    // 4. Smooth lighting: draw the darkness map scaled up with smoothing so light fades gradually
    this.drawLightMap(ctx, darkness, cols, rows, worldToScreenX(minTileX), worldToScreenY(minTileY), zoom);
    this.drawLightGlows(ctx, world, minTileX, maxTileX, minTileY, maxTileY, worldToScreenX, worldToScreenY, zoom);

    // A lamp carried by the player (headlamp / lamp belt) lights the area around them
    if (playerLight > 0) {
      const cx = worldToScreenX(player.x + player.width / 2);
      const cy = worldToScreenY(player.y + player.height / 2);
      const radius = (3.5 + playerLight * 2.5) * zoom;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `rgba(255, 240, 200, ${0.3 * playerLight})`);
      grad.addColorStop(0.4, `rgba(255, 220, 150, ${0.12 * playerLight})`);
      grad.addColorStop(1, 'rgba(255, 210, 140, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      ctx.restore();
    }

    // 5. Draw Mining Crack Overlay if currently mining
    if (player.miningTile && player.miningProgress > 0) {
      const { x: mx, y: my } = player.miningTile;
      if (mx >= minTileX && mx <= maxTileX && my >= minTileY && my <= maxTileY) {
        const crackStage = Math.min(9, Math.floor(player.miningProgress * 10));
        const msx = worldToScreenX(mx);
        const msy = worldToScreenY(my);
        ctx.drawImage(
          atlas,
          crackStage * TILE_SIZE,
          CRACK_ROW * TILE_SIZE,
          TILE_SIZE,
          TILE_SIZE,
          msx,
          msy,
          tileSize,
          tileSize
        );
      }
    }

    // 6. Draw Target Highlight Reticle on Hovered Block
    if (hoveredTile) {
      const hx = hoveredTile.x;
      const hy = hoveredTile.y;
      if (hx >= minTileX && hx <= maxTileX && hy >= minTileY && hy <= maxTileY) {
        const canReach = isTileWithinReach(player, hx, hy);
        const hsx = worldToScreenX(hx);
        const hsy = worldToScreenY(hy);

        ctx.lineWidth = 2;
        if (canReach) {
          ctx.strokeStyle = '#ffffff';
          ctx.strokeRect(hsx + 1, hsy + 1, tileSize - 2, tileSize - 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.fillRect(hsx + 1, hsy + 1, tileSize - 2, tileSize - 2);
        } else {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
          ctx.strokeRect(hsx + 1, hsy + 1, tileSize - 2, tileSize - 2);
        }
      }
    }

    // Monsters stand behind the players
    if (monsters) {
      for (const e of monsters.enemies) drawEnemy(ctx, e, worldToScreenX, worldToScreenY, zoom);
      for (const p of monsters.projectiles) drawProjectile(ctx, p, worldToScreenX, worldToScreenY, zoom);
    }

    // 7. Draw other players (behind the local player), then the local player
    if (remotePlayers) {
      for (const rp of remotePlayers) {
        this.drawRemotePlayer(ctx, rp, worldToScreenX, worldToScreenY, zoom, dt);
      }
    }
    this.drawPlayer(ctx, player, worldToScreenX, worldToScreenY, zoom, dt);

    // 8. Draw Particles
    for (const p of this.particles) {
      const psx = worldToScreenX(p.x);
      const psy = worldToScreenY(p.y);
      const alpha = 1 - p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(psx - p.size * 0.5, psy - p.size * 0.5, p.size, p.size);
    }
    ctx.globalAlpha = 1.0;

    // 9. Floating pickup/status text
    if (this.floatingTexts.length > 0) {
      ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      for (const f of this.floatingTexts) {
        const t = f.life / f.maxLife;
        ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        const fx = worldToScreenX(f.x);
        const fy = worldToScreenY(f.y);
        ctx.strokeText(f.text, fx, fy);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, fx, fy);
      }
      ctx.globalAlpha = 1.0;
    }

    // 10. Damage flash around the screen edges
    if (this.damageFlash > 0) {
      const grad = ctx.createRadialGradient(
        canvasWidth / 2,
        canvasHeight / 2,
        Math.min(canvasWidth, canvasHeight) * 0.25,
        canvasWidth / 2,
        canvasHeight / 2,
        Math.max(canvasWidth, canvasHeight) * 0.7
      );
      grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      grad.addColorStop(1, `rgba(220, 38, 38, ${0.55 * this.damageFlash})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }
  }

  /**
   * Draws a cols x rows darkness map over the tiles, scaled up with bilinear
   * smoothing so each tile's light blends into its neighbors.
   */
  private drawLightMap(
    ctx: CanvasRenderingContext2D,
    darkness: Float32Array,
    cols: number,
    rows: number,
    originX: number,
    originY: number,
    zoom: number
  ): void {
    if (!this.lightCanvas) this.lightCanvas = document.createElement('canvas');
    const lc = this.lightCanvas;
    if (lc.width !== cols || lc.height !== rows) {
      lc.width = cols;
      lc.height = rows;
    }
    const lctx = lc.getContext('2d');
    if (!lctx) return;

    const image = lctx.createImageData(cols, rows);
    const data = image.data;
    for (let i = 0; i < darkness.length; i++) {
      data[i * 4] = 10;
      data[i * 4 + 1] = 10;
      data[i * 4 + 2] = 24;
      data[i * 4 + 3] = Math.round(darkness[i] * 255);
    }
    lctx.putImageData(image, 0, 0);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(lc, originX, originY, cols * zoom, rows * zoom);
    ctx.restore();
  }

  /** Warm, flickering glow around torches, lanterns and other light sources. */
  private drawLightGlows(
    ctx: CanvasRenderingContext2D,
    world: World,
    minTileX: number,
    maxTileX: number,
    minTileY: number,
    maxTileY: number,
    toSx: (x: number) => number,
    toSy: (y: number) => number,
    zoom: number
  ): void {
    if (world.torches.size === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const idx of world.torches) {
      const tx = idx % world.width;
      const ty = Math.floor(idx / world.width);
      if (tx < minTileX - 5 || tx > maxTileX + 5 || ty < minTileY - 5 || ty > maxTileY + 5) continue;
      const emission = getBlockDef(world.getTile(tx, ty)).lightEmission;
      if (emission < 5) continue;

      const flicker = 0.85 + Math.sin(this.torchFlicker + idx * 1.7) * 0.08 + Math.sin(this.torchFlicker * 2.3 + idx) * 0.05;
      const cx = toSx(tx + 0.5);
      const cy = toSy(ty + 0.45);
      const radius = (emission / 15) * 4.5 * zoom * flicker;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `rgba(255, 170, 70, ${0.32 * flicker})`);
      grad.addColorStop(0.35, `rgba(255, 130, 40, ${0.12 * flicker})`);
      grad.addColorStop(1, 'rgba(255, 110, 30, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }
    ctx.restore();
  }

  /**
   * Dynamic sky gradient, sun, moon, stars, parallax hills & clouds.
   */
  private drawSkyAndParallax(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    world: World
  ): void {
    const time = world.timeOfDay % 24000;
    const day = daylight(time);

    // Blend smoothly between the sky colors either side of the current time
    let k = 0;
    while (k < SKY_KEYS.length - 2 && time >= SKY_KEYS[k + 1].t) k++;
    const a = SKY_KEYS[k];
    const b = SKY_KEYS[k + 1];
    const t = Math.max(0, Math.min(1, (time - a.t) / (b.t - a.t)));
    const skyTop = lerpRGB(a.top, b.top, t);
    const skyBottom = lerpRGB(a.bottom, b.bottom, t);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, rgb(skyTop));
    grad.addColorStop(1, rgb(skyBottom));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars fade in as the light goes
    const night = 1 - day;
    if (night > 0.05) {
      for (let i = 0; i < 70; i++) {
        const sx = ((i * 137 + this.camera.x * 2) % w + w) % w;
        const sy = (i * 93 + (i % 7) * 31) % (h * 0.6);
        const sz = i % 5 === 0 ? 2 : 1;
        const twinkle = 0.55 + 0.45 * Math.sin(this.elapsed * (1.5 + (i % 4) * 0.7) + i);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * night * twinkle})`;
        ctx.fillRect(sx, sy, sz, sz);
      }
    }

    // Celestial angle (0 to 2PI over 24000 ticks)
    const angle = (time / 24000) * Math.PI * 2 - Math.PI * 0.5;
    const celestialRadius = Math.min(w, h) * 0.65;
    const centerX = w * 0.5 - this.camera.x * 0.2;
    const centerY = h * 0.8;

    const sunX = centerX + Math.cos(angle) * celestialRadius;
    const sunY = centerY + Math.sin(angle) * celestialRadius;
    const moonX = centerX + Math.cos(angle + Math.PI) * celestialRadius;
    const moonY = centerY + Math.sin(angle + Math.PI) * celestialRadius;

    // Sun with a soft halo
    if (sunY < h + 50) {
      const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 120);
      halo.addColorStop(0, 'rgba(255, 236, 160, 0.45)');
      halo.addColorStop(1, 'rgba(255, 236, 160, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(sunX - 120, sunY - 120, 240, 240);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sunX - 18, sunY - 18, 36, 36);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sunX - 12, sunY - 12, 24, 24);
    }

    // Moon with a faint glow
    if (moonY < h + 50) {
      const glow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 80);
      glow.addColorStop(0, 'rgba(199, 210, 254, 0.25)');
      glow.addColorStop(1, 'rgba(199, 210, 254, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(moonX - 80, moonY - 80, 160, 160);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(moonX - 16, moonY - 16, 32, 32);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(moonX - 8, moonY - 8, 8, 8);
      ctx.fillRect(moonX + 2, moonY + 2, 6, 6);
    }

    // Parallax distant hills, tinted by the time of day
    const hillFar = lerpRGB([30, 41, 59], [100, 130, 160], day);
    const hillNear = lerpRGB([15, 23, 42], [71, 105, 92], day);
    this.drawParallaxRidge(ctx, w, h, 0.05, h * 0.55, 60, rgb(hillFar));
    this.drawParallaxRidge(ctx, w, h, 0.12, h * 0.65, 40, rgb(hillNear));

    // Drifting clouds
    const cloud = lerpRGB([51, 65, 85], [255, 255, 255], day);
    ctx.fillStyle = rgb(cloud, lerp(0.45, 0.7, day));
    const cloudOffset = this.camera.x * 4 + world.timeOfDay * 0.4;
    for (let c = 0; c < 6; c++) {
      const cx = ((((c * 300) - cloudOffset) % (w + 400)) + (w + 400)) % (w + 400) - 200;
      const cy = 40 + (c % 3) * 35;
      ctx.fillRect(cx, cy, 110, 22);
      ctx.fillRect(cx + 18, cy - 10, 70, 16);
      ctx.fillRect(cx + 36, cy - 16, 40, 10);
    }
  }

  private drawParallaxRidge(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    speed: number,
    baseY: number,
    amplitude: number,
    color: string
  ): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);

    const step = 20;
    for (let x = 0; x <= w + step; x += step) {
      const worldX = (x + this.camera.x * this.camera.zoom * speed) * 0.005;
      const hillY = baseY + Math.sin(worldX) * amplitude + Math.cos(worldX * 2.3) * (amplitude * 0.4);
      ctx.lineTo(x, hillY);
    }

    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Draws another player at their interpolated position, with a name tag and
   * (when hurt) a small health bar.
   */
  private drawRemotePlayer(
    ctx: CanvasRenderingContext2D,
    rp: RemotePlayer,
    wToSx: (x: number) => number,
    wToSy: (y: number) => number,
    zoom: number,
    dt: number
  ): void {
    const px = wToSx(rp.rx);
    const py = wToSy(rp.ry);
    const pw = Math.round(REMOTE_W * zoom);
    const ph = Math.round(REMOTE_H * zoom);

    // Reuse the hero sprite with a stand-in player built from the networked state.
    const pseudo: PlayerState = {
      x: rp.rx,
      y: rp.ry,
      vx: rp.vx,
      vy: 0,
      width: REMOTE_W,
      height: REMOTE_H,
      onGround: rp.onGround,
      inWater: false,
      facing: rp.facing,
      miningProgress: rp.mining ? 0.5 : 0,
      miningTile: rp.mining ? { x: 0, y: 0 } : null,
      miningTimer: 0,
      health: rp.health,
      isCreative: rp.isCreative,
      isFlying: false,
      inventory: [],
      selectedHotbarIndex: 0,
      equipment: rp.equipment,
    };

    const drawn = heroSpriteManager.draw(ctx, pseudo, px + pw * 0.5, py + ph * 0.5, pw, ph, dt);
    if (!drawn) {
      // Fallback body if the sprite sheet isn't loaded yet
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(px + pw * 0.2, py + ph * 0.25, pw * 0.6, ph * 0.7);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(px + pw * 0.25, py, pw * 0.5, ph * 0.3);
    }

    // Name tag above the head
    const label = rp.name || 'Player';
    const cx = px + pw * 0.5;
    const tagY = py - 8;
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tagW = ctx.measureText(label).width + 10;
    ctx.fillStyle = 'rgba(10, 12, 20, 0.75)';
    ctx.fillRect(cx - tagW / 2, tagY - 9, tagW, 16);
    ctx.fillStyle = rp.isCreative ? '#7dd3fc' : '#fde68a';
    ctx.fillText(label, cx, tagY);

    // Health bar when hurt
    if (rp.health < 20) {
      const barW = pw * 0.9;
      const barX = cx - barW / 2;
      const barY = tagY + 5;
      ctx.fillStyle = 'rgba(10, 12, 20, 0.8)';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, 5);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(barX, barY, (barW * Math.max(0, rp.health)) / 20, 3);
    }
  }

  /**
   * Draws the animated pixel-art character.
   */
  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    wToSx: (x: number) => number,
    wToSy: (y: number) => number,
    zoom: number,
    dt: number
  ): void {
    const px = wToSx(player.x);
    const py = wToSy(player.y);
    const pw = Math.round(player.width * zoom);
    const ph = Math.round(player.height * zoom);

    // 1. Render using Hero Sprite Sheet from uploaded user image
    const heroDrawn = heroSpriteManager.draw(
      ctx,
      player,
      px + pw * 0.5,
      py + ph * 0.5,
      pw,
      ph,
      dt
    );

    if (heroDrawn) {
      // The dressed hero already carries the held item in hand
      if (Object.values(player.equipment).some((id) => id !== undefined)) return;

      // If holding a block in hotbar and not currently swinging pickaxe, draw small held block
      const isMining = player.miningTile !== null && player.miningProgress > 0;
      const selectedSlot = player.inventory[player.selectedHotbarIndex];
      if (!isMining && selectedSlot && selectedSlot.blockId !== BlockType.AIR && selectedSlot.count > 0) {
        ctx.save();
        ctx.translate(px + pw * 0.5, py + ph * 0.5);
        if (player.facing === 'left') {
          ctx.scale(-1, 1);
        }
        const atlas = getTileAtlas();
        ctx.drawImage(
          atlas,
          atlasPos(selectedSlot.blockId).sx,
          atlasPos(selectedSlot.blockId).sy,
          TILE_SIZE,
          TILE_SIZE,
          pw * 0.2,
          -ph * 0.1,
          14,
          14
        );
        ctx.restore();
      }
      return;
    }

    // Fallback procedural rendering
    ctx.save();
    ctx.translate(px + pw * 0.5, py + ph * 0.5);

    // Flip if facing left
    if (player.facing === 'left') {
      ctx.scale(-1, 1);
    }

    // Walking leg bob
    const isMoving = Math.abs(player.vx) > 0.5 && player.onGround;
    const legOffset = isMoving ? Math.sin(this.walkCycleTimer) * 3 : 0;
    const bodyBob = isMoving ? Math.abs(Math.cos(this.walkCycleTimer)) * 2 : 0;

    // Creative flying visual aura
    if (player.isCreative && player.isFlying) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(-pw * 0.5 - 3, -ph * 0.5 - 3, pw + 6, ph + 6);
    }

    // Head (Hair / Face)
    const headSize = Math.round(pw * 0.85);
    const headY = -ph * 0.5 + bodyBob;

    // Hair
    ctx.fillStyle = '#451a03'; // brown hair
    ctx.fillRect(-headSize * 0.5, headY, headSize, Math.round(headSize * 0.45));
    // Face skin
    ctx.fillStyle = '#fbcfe8'; // pale peach skin tone
    ctx.fillRect(-headSize * 0.5, headY + Math.round(headSize * 0.4), headSize, Math.round(headSize * 0.6));
    // Eye
    ctx.fillStyle = '#1e3a8a'; // blue eye looking forward
    ctx.fillRect(headSize * 0.15, headY + Math.round(headSize * 0.5), 3, 3);

    // Torso (Shirt)
    const torsoY = headY + headSize;
    const torsoHeight = Math.round(ph * 0.38);
    ctx.fillStyle = '#0284c7'; // cyan/teal shirt
    ctx.fillRect(-pw * 0.4, torsoY, pw * 0.8, torsoHeight);

    // Legs / Pants
    const legsY = torsoY + torsoHeight;
    const legWidth = Math.round(pw * 0.35);
    const legHeight = ph * 0.5 - (legsY - (-ph * 0.5));

    // Left leg
    ctx.fillStyle = '#1e293b'; // dark slate pants
    ctx.fillRect(-pw * 0.38, legsY - legOffset, legWidth, legHeight + legOffset);
    // Right leg
    ctx.fillRect(pw * 0.05, legsY + legOffset, legWidth, legHeight - legOffset);

    // Boots
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-pw * 0.38, legsY + legHeight - 3, legWidth, 4);
    ctx.fillRect(pw * 0.05, legsY + legHeight - 3, legWidth, 4);

    // Arm & Equipped Item/Tool swing
    const isMining = player.miningTile !== null && player.miningProgress > 0;
    const armSwing = isMining ? Math.sin(player.miningProgress * Math.PI * 6) * 14 : isMoving ? -legOffset * 1.5 : 0;

    ctx.save();
    ctx.translate(pw * 0.1, torsoY + 4);
    ctx.rotate((armSwing * Math.PI) / 180);

    // Arm sleeve
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(-2, 0, 4, 10);
    // Hand
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(-2, 10, 4, 4);

    // Held item preview in hand
    const selectedSlot = player.inventory[player.selectedHotbarIndex];
    if (selectedSlot && selectedSlot.blockId !== BlockType.AIR && selectedSlot.count > 0) {
      const atlas = getTileAtlas();
      ctx.drawImage(
        atlas,
        atlasPos(selectedSlot.blockId).sx,
        atlasPos(selectedSlot.blockId).sy,
        TILE_SIZE,
        TILE_SIZE,
        0,
        6,
        14,
        14
      );
    } else {
      // Small pickaxe silhouette
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(1, 10, 6, 2);
      ctx.fillRect(3, 8, 2, 6);
    }
    ctx.restore();

    ctx.restore();
  }
}
