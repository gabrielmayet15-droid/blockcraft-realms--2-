/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Draws monsters and their projectiles from public/sprites/enemies.png. */

import { Enemy, EnemyAnim, ENEMY_SPECS, Projectile } from './enemies';
import { ENEMY_FRAMES } from './spriteManifest';
import { getImage } from './spriteAssets';

type Frame = readonly [number, number, number, number];

/** Which frame of the current animation to show. */
export function enemyFrame(e: Enemy): Frame {
  const spec = ENEMY_SPECS[e.kind];
  const frames = ENEMY_FRAMES[e.kind] as Record<EnemyAnim, readonly Frame[]>;
  const list = frames[e.anim];
  let index = 0;
  switch (e.anim) {
    case 'walk':
      index = Math.floor(e.animTime * (spec.flying ? 9 : 6)) % list.length;
      break;
    case 'attack': {
      // The first frame is the warning; the rest play through the blow
      if (e.animTime >= spec.windup && list.length > 1) {
        const progress = (e.animTime - spec.windup) / spec.strike;
        index = Math.min(list.length - 1, 1 + Math.floor(progress * (list.length - 1)));
        // The dragon's last frame is its tail swipe, kept for close range
        if (e.kind === 'dragon') index = e.swipe ? 2 : 1;
      }
      break;
    }
    case 'death':
      index = Math.min(list.length - 1, Math.floor(e.animTime / 0.3));
      break;
  }
  return list[index];
}

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  wToSx: (x: number) => number,
  wToSy: (y: number) => number,
  zoom: number
): void {
  const spec = ENEMY_SPECS[e.kind];
  const cx = wToSx(e.x + spec.width / 2);
  const feet = wToSy(e.y + spec.height);
  const sheet = getImage('/sprites/enemies.png');

  ctx.save();
  // Corpses fade away at the end
  if (e.anim === 'death') ctx.globalAlpha = Math.max(0, Math.min(1, (1.4 - e.animTime) / 0.4));

  if (sheet) {
    const [sx, sy, sw, sh] = enemyFrame(e);
    // One scale for every frame of a monster, taken from its idle pose
    const scale = (spec.spriteHeight * zoom) / ENEMY_FRAMES[e.kind].idle[0][3];
    const w = sw * scale;
    const h = sh * scale;
    ctx.translate(cx, feet);
    if (e.facing === 'left') ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (e.flash > 0) ctx.filter = 'brightness(2.2)';
    // Flyers are centered on the hitbox; walkers stand on the ground
    const top = spec.flying && e.anim !== 'death' ? -(spec.height * zoom + h) / 2 : -h;
    ctx.drawImage(sheet, sx, sy, sw, sh, -w / 2, top, w, h);
  } else {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(cx - (spec.width * zoom) / 2, feet - spec.height * zoom, spec.width * zoom, spec.height * zoom);
  }
  ctx.restore();

  // Warning mark while winding up, so attacks can be dodged
  const headY = feet - Math.max(spec.height, spec.spriteHeight) * zoom - 8;
  if (e.anim === 'attack' && e.animTime < spec.windup) {
    ctx.save();
    ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText('!', cx, headY - 8);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('!', cx, headY - 8);
    ctx.restore();
  }

  // Health bar once hurt (the dragon always shows its name)
  if (e.anim !== 'death' && (e.health < spec.health || e.kind === 'dragon')) {
    const barW = Math.max(30, spec.width * zoom);
    ctx.fillStyle = 'rgba(10, 12, 20, 0.85)';
    ctx.fillRect(cx - barW / 2 - 1, headY - 1, barW + 2, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - barW / 2, headY, (barW * e.health) / spec.health, 4);
    if (e.kind === 'dragon') {
      ctx.save();
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bfdbfe';
      ctx.fillText(spec.name, cx, headY - 22);
      ctx.restore();
    }
  }
}

/** Flying crystal shards. */
export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  wToSx: (x: number) => number,
  wToSy: (y: number) => number,
  zoom: number
): void {
  const length = zoom * 0.45;
  ctx.save();
  ctx.translate(wToSx(p.x), wToSy(p.y));
  ctx.rotate(Math.atan2(p.vy, p.vx));
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.moveTo(length, 0);
  ctx.lineTo(0, -length * 0.3);
  ctx.lineTo(-length * 0.6, 0);
  ctx.lineTo(0, length * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e0f7ff';
  ctx.fillRect(-length * 0.2, -1, length * 0.8, 2);
  ctx.restore();
}
