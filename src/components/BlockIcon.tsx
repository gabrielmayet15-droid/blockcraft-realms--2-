/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { BlockType } from '../types/game';
import { atlasPos, getTileAtlas, TILE_SIZE } from '../game/blocks';
import { drawGearIcon, gearIconRect, getGearIconSheet, onSpriteLoaded } from '../game/spriteAssets';

interface BlockIconProps {
  blockId: BlockType;
  size?: number;
  className?: string;
}

export const BlockIcon: React.FC<BlockIconProps> = ({ blockId, size = 32, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [loaded, setLoaded] = useState(0);

  // Gear icons come from an image; redraw once it arrives
  useEffect(() => {
    if (!gearIconRect(blockId) || getGearIconSheet()) return;
    return onSpriteLoaded(() => setLoaded((n) => n + 1));
  }, [blockId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);
    if (blockId === BlockType.AIR) return;

    if (drawGearIcon(ctx, blockId, 0, 0, size)) return;

    ctx.imageSmoothingEnabled = false;
    const atlas = getTileAtlas();
    const { sx, sy } = atlasPos(blockId);

    ctx.drawImage(atlas, sx, sy, TILE_SIZE, TILE_SIZE, 0, 0, size, size);
  }, [blockId, size, loaded]);

  if (blockId === BlockType.AIR) {
    return <div style={{ width: size, height: size }} className={`inline-block ${className}`} />;
  }

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`inline-block image-pixelated pointer-events-none ${className}`}
      style={{ imageRendering: 'pixelated', width: size, height: size }}
    />
  );
};
