/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Volume2, VolumeX, Pause, Backpack, Compass, Feather, Activity, Shield } from 'lucide-react';
import { Hotbar } from './Hotbar';
import { InventorySlot } from '../types/game';

interface HUDProps {
  hotbar: InventorySlot[];
  selectedIndex: number;
  onSelectSlot: (idx: number) => void;
  playerCoords: { x: number; y: number };
  fps: number;
  showFps: boolean;
  onToggleFps: () => void;
  isCreative: boolean;
  isFlying: boolean;
  health: number; // 0 to 20
  armor: number; // total worn armor points
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenInventory: () => void;
  onOpenPause: () => void;
  timeOfDay: number;
}

export const HUD: React.FC<HUDProps> = ({
  hotbar,
  selectedIndex,
  onSelectSlot,
  playerCoords,
  fps,
  showFps,
  onToggleFps,
  isCreative,
  isFlying,
  health,
  armor,
  soundEnabled,
  onToggleSound,
  onOpenInventory,
  onOpenPause,
  timeOfDay,
}) => {
  // Determine biome / depth level from player Y coordinate
  let depthLabel = 'Surface';
  if (playerCoords.y > 105) depthLabel = 'Deep Caverns (Diamond Layer)';
  else if (playerCoords.y > 80) depthLabel = 'Sub-level Caverns (Gold Layer)';
  else if (playerCoords.y > 55) depthLabel = 'Upper Mines (Iron Layer)';
  else if (playerCoords.y > 45) depthLabel = 'Shallow Underground';

  // Time format
  const hour = Math.floor(((timeOfDay + 6000) % 24000) / 1000);
  const minute = Math.floor(((((timeOfDay + 6000) % 24000) % 1000) / 1000) * 60);
  const timeFormatted = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  // 10 hearts (each heart = 2 health)
  const fullHearts = Math.floor(health / 2);
  const hasHalfHeart = health % 2 === 1;

  return (
    <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4 select-none z-20 font-mono">
      {/* Top Header Row */}
      <div className="flex justify-between items-start w-full">
        {/* Left: Coordinates & Biome info */}
        <div className="flex flex-col gap-1 pointer-events-auto max-w-[65%] sm:max-w-none">
          <div className="bg-stone-950/85 border border-stone-700/80 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[10px] sm:text-xs text-amber-200 flex flex-wrap items-center gap-1.5 sm:gap-2 shadow-lg">
            <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
            <span className="font-bold whitespace-nowrap">
              X:{Math.floor(playerCoords.x)} Y:{Math.floor(playerCoords.y)}
            </span>
            <span className="text-stone-500 hidden sm:inline">|</span>
            <span className="text-stone-300 truncate">{depthLabel}</span>
            <span className="text-stone-500 hidden sm:inline">|</span>
            <span className="text-amber-400 font-bold whitespace-nowrap">{timeFormatted}</span>
          </div>

          {/* F3 Debug / FPS overlay */}
          {showFps && (
            <div className="bg-stone-950/90 border border-stone-800 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] text-emerald-400 flex items-center gap-1.5 shadow">
              <Activity className="w-3 h-3 shrink-0" />
              <span>FPS: {fps}</span>
              <span className="text-stone-500 hidden sm:inline">·</span>
              <span className="hidden sm:inline">Renderer: Canvas2D Pixel Engine</span>
            </div>
          )}

          {/* Creative Mode / Flying status pill */}
          {isCreative && (
            <div className="bg-sky-950/90 border border-sky-500/60 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs text-sky-200 flex items-center gap-1.5 shadow">
              <Feather className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-400 shrink-0" />
              <span className="font-bold">CREATIVE</span>
              <span className="text-sky-300/80 text-[9px] sm:text-xs">{isFlying ? '(Flying)' : '(Fly: W/Space)'}</span>
            </div>
          )}

          {/* Health Hearts (in Survival mode) */}
          {!isCreative && (
            <div className="flex items-center gap-1 mt-0.5 bg-stone-950/85 border border-stone-800 px-2.5 py-1.5 w-fit shadow-md">
              {Array.from({ length: 10 }).map((_, i) => {
                const isFull = i < fullHearts;
                const isHalf = i === fullHearts && hasHalfHeart;
                return (
                  <svg
                    key={i}
                    viewBox="0 0 24 24"
                    className={`w-3.5 h-3.5 ${
                      isFull
                        ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_3px_rgba(244,63,94,0.6)]'
                        : isHalf
                        ? 'text-rose-400 fill-rose-400/50'
                        : 'text-stone-700 fill-stone-900'
                    }`}
                  >
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                );
              })}
            </div>
          )}

          {/* Armor points (in Survival mode, when wearing gear) */}
          {!isCreative && armor > 0 && (
            <div className="flex items-center gap-1 bg-stone-950/85 border border-stone-800 px-2.5 py-1 w-fit shadow-md text-sky-200">
              <Shield className="w-3.5 h-3.5 text-sky-400 fill-sky-400/30" />
              <span className="text-[11px] font-bold">{armor}</span>
              <span className="text-[9px] text-stone-400">
                · {Math.round(Math.min(0.8, armor * 0.04) * 100)}% protection
              </span>
            </div>
          )}
        </div>

        {/* Right: Top Controls (Mute, FPS, Inventory, Pause) */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={onToggleFps}
            className={`px-2.5 py-1.5 text-xs border font-mono transition-colors shadow-md ${
              showFps
                ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300'
                : 'bg-stone-950/80 border-stone-700/80 text-stone-300 hover:bg-stone-800'
            }`}
            title="Toggle FPS & Diagnostics (F3)"
          >
            F3
          </button>

          <button
            onClick={onToggleSound}
            className="p-1.5 bg-stone-950/80 border border-stone-700/80 text-amber-200 hover:bg-stone-800 transition-colors shadow-md"
            title={soundEnabled ? 'Mute SFX' : 'Unmute SFX'}
            aria-label={soundEnabled ? 'Mute audio' : 'Unmute audio'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
          </button>

          <button
            onClick={onOpenInventory}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-950/80 border border-amber-600/60 hover:bg-stone-800 text-amber-200 text-xs font-bold transition-colors shadow-md"
            title="Open Inventory & Crafting (E)"
          >
            <Backpack className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Craft [E]</span>
          </button>

          <button
            onClick={onOpenPause}
            className="p-1.5 bg-stone-950/80 border border-stone-700/80 text-stone-300 hover:bg-stone-800 transition-colors shadow-md"
            title="Pause Game (Esc)"
            aria-label="Pause game"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Center: Hotbar */}
      <div className="w-full flex justify-center mb-1">
        <Hotbar
          hotbar={hotbar}
          selectedIndex={selectedIndex}
          onSelectSlot={onSelectSlot}
          isCreative={isCreative}
        />
      </div>
    </div>
  );
};
