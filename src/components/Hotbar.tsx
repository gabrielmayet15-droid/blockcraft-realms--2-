/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { InventorySlot, BlockType } from '../types/game';
import { getBlockDef } from '../game/blocks';
import { ItemStack } from './ItemStack';

interface HotbarProps {
  hotbar: InventorySlot[];
  selectedIndex: number;
  onSelectSlot: (index: number) => void;
  isCreative: boolean;
}

export const Hotbar: React.FC<HotbarProps> = ({
  hotbar,
  selectedIndex,
  onSelectSlot,
  isCreative,
}) => {
  const selectedSlot = hotbar[selectedIndex] || { blockId: BlockType.AIR, count: 0 };
  const selectedDef = getBlockDef(selectedSlot.blockId);

  return (
    <div className="flex flex-col items-center pointer-events-auto select-none">
      {/* Selected Block Name Tooltip */}
      {selectedSlot.blockId !== BlockType.AIR && (
        <div className="mb-1.5 px-3 py-1 bg-stone-950/85 border border-stone-700/80 text-amber-200 text-xs font-mono font-bold tracking-wider shadow-lg rounded-none transition-all">
          {selectedDef.name}{' '}
          {isCreative
            ? '· Infinite'
            : selectedDef.tool
            ? `(${selectedSlot.durability ?? selectedDef.tool.durability}/${selectedDef.tool.durability})`
            : selectedDef.food
            ? `(${selectedSlot.count}) · Right-click to eat`
            : `(${selectedSlot.count})`}
        </div>
      )}

      {/* 9 Slots Container */}
      <div className="flex bg-stone-950/90 p-1.5 border-2 border-stone-800 shadow-2xl gap-1.5">
        {hotbar.slice(0, 9).map((slot, index) => {
          const isSelected = index === selectedIndex;
          const hasItem = slot.blockId !== BlockType.AIR && (slot.count > 0 || isCreative);

          return (
            <button
              key={index}
              onClick={() => onSelectSlot(index)}
              className={`relative w-11 h-11 sm:w-13 sm:h-13 flex items-center justify-center transition-all ${
                isSelected
                  ? 'bg-stone-700/80 border-2 border-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.5)] scale-105 z-10'
                  : 'bg-stone-900/90 border border-stone-700/60 hover:bg-stone-800'
              }`}
              title={`[${index + 1}] ${getBlockDef(slot.blockId).name}`}
            >
              {/* Slot Number Label */}
              <span className="absolute top-0.5 left-1 text-[9px] font-mono text-stone-400 pointer-events-none font-bold">
                {index + 1}
              </span>

              <ItemStack slot={slot} iconSize={28} infinite={isCreative && hasItem} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
