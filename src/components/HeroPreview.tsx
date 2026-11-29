/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { BlockType, EquipSlot } from '../types/game';
import { FIGURE_HEIGHT, FIGURE_WIDTH, getHeroLayers } from '../game/heroComposite';
import { onSpriteLoaded } from '../game/spriteAssets';

interface HeroPreviewProps {
  equipment: Partial<Record<EquipSlot, BlockType>>;
  className?: string;
}

/** Standing portrait of the hero in the currently worn gear. */
export const HeroPreview: React.FC<HeroPreviewProps> = ({ equipment, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loaded, setLoaded] = useState(0);

  useEffect(() => onSpriteLoaded(() => setLoaded((n) => n + 1)), []);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const layers = getHeroLayers(equipment);
    if (!layers) return; // redrawn when the images arrive
    ctx.clearRect(0, 0, FIGURE_WIDTH, FIGURE_HEIGHT);
    ctx.drawImage(layers.back, 0, 0);
    ctx.drawImage(layers.body, 0, 0);
  }, [equipment, loaded]);

  return (
    <canvas
      ref={canvasRef}
      width={FIGURE_WIDTH}
      height={FIGURE_HEIGHT}
      className={className}
      aria-label="Your hero wearing the equipped gear"
      role="img"
    />
  );
};
