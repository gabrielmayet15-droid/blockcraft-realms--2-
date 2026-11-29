/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Loading for the sprite images cut from the reference art (see
 * tools/extract-sprites.ps1), plus the item icons for wearable gear.
 */

import { BlockType } from '../types/game';
import { GEAR_ICON_COLUMNS, GEAR_ICON_ORDER, GEAR_ICON_SIZE } from './spriteManifest';

const cache = new Map<string, HTMLImageElement>();
const listeners = new Set<() => void>();

/** Calls back each time another sprite finishes loading. Returns an unsubscribe function. */
export function onSpriteLoaded(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The image at `src` once it has loaded, or null while it is still on the way. */
export function getImage(src: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = cache.get(src);
  if (!img) {
    img = new Image();
    img.onload = () => listeners.forEach((listener) => listener());
    img.src = src;
    cache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Source rectangle of an item's icon in gear-icons.png, or null if it has none. */
export function gearIconRect(id: BlockType): { sx: number; sy: number; size: number } | null {
  const name = BlockType[id]?.toLowerCase();
  const index = (GEAR_ICON_ORDER as readonly string[]).indexOf(name);
  if (index < 0) return null;
  return {
    sx: (index % GEAR_ICON_COLUMNS) * GEAR_ICON_SIZE,
    sy: Math.floor(index / GEAR_ICON_COLUMNS) * GEAR_ICON_SIZE,
    size: GEAR_ICON_SIZE,
  };
}

export function getGearIconSheet(): HTMLImageElement | null {
  return getImage('/sprites/gear-icons.png');
}

/**
 * Draws an item's illustrated icon into a square. Returns false (drawing
 * nothing) if the item has no illustration or the sheet isn't loaded yet.
 */
export function drawGearIcon(
  ctx: CanvasRenderingContext2D,
  id: BlockType,
  x: number,
  y: number,
  size: number
): boolean {
  const rect = gearIconRect(id);
  const sheet = rect ? getGearIconSheet() : null;
  if (!rect || !sheet) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sheet, rect.sx, rect.sy, rect.size, rect.size, x, y, size, size);
  ctx.restore();
  return true;
}
