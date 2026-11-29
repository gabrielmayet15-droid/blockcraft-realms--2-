/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Pickaxe, Hammer, Backpack } from 'lucide-react';

interface TouchControlsProps {
  onTouchLeft: (active: boolean) => void;
  onTouchRight: (active: boolean) => void;
  onTouchJump: (active: boolean) => void;
  isTouchMineMode: boolean;
  onToggleTouchMineMode: () => void;
  onOpenInventory: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onTouchLeft,
  onTouchRight,
  onTouchJump,
  isTouchMineMode,
  onToggleTouchMineMode,
  onOpenInventory,
}) => {
  return (
    <div className="fixed inset-0 pointer-events-none z-30 select-none flex justify-between items-end p-4 font-mono">
      {/* Left Cluster: D-Pad Left / Right */}
      <div className="flex gap-2 pointer-events-auto">
        <button
          onTouchStart={() => onTouchLeft(true)}
          onTouchEnd={() => onTouchLeft(false)}
          onMouseDown={() => onTouchLeft(true)}
          onMouseUp={() => onTouchLeft(false)}
          className="w-14 h-14 bg-stone-950/70 active:bg-amber-600/80 border border-stone-600 active:border-amber-400 text-white flex items-center justify-center rounded-lg shadow-lg touch-none"
          aria-label="Move Left"
        >
          <ArrowLeft className="w-7 h-7" />
        </button>

        <button
          onTouchStart={() => onTouchRight(true)}
          onTouchEnd={() => onTouchRight(false)}
          onMouseDown={() => onTouchRight(true)}
          onMouseUp={() => onTouchRight(false)}
          className="w-14 h-14 bg-stone-950/70 active:bg-amber-600/80 border border-stone-600 active:border-amber-400 text-white flex items-center justify-center rounded-lg shadow-lg touch-none"
          aria-label="Move Right"
        >
          <ArrowRight className="w-7 h-7" />
        </button>
      </div>

      {/* Right Cluster: Jump, Mode Toggle (Mine vs Place), and Inventory */}
      <div className="flex flex-col items-end gap-2 pointer-events-auto">
        <div className="flex gap-2">
          {/* Inventory Button */}
          <button
            onClick={onOpenInventory}
            className="w-12 h-12 bg-stone-950/70 active:bg-stone-800 border border-amber-600/70 text-amber-300 flex items-center justify-center rounded-lg shadow-lg"
            aria-label="Open Inventory"
          >
            <Backpack className="w-6 h-6" />
          </button>

          {/* Mine vs Place Mode Toggle */}
          <button
            onClick={onToggleTouchMineMode}
            className={`px-3 h-12 flex items-center gap-1.5 border rounded-lg shadow-lg font-bold text-xs ${
              isTouchMineMode
                ? 'bg-rose-950/80 border-rose-500 text-rose-200'
                : 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
            }`}
            aria-label="Toggle Mine or Place Mode"
          >
            {isTouchMineMode ? (
              <>
                <Pickaxe className="w-5 h-5 text-rose-400" />
                <span>MINE</span>
              </>
            ) : (
              <>
                <Hammer className="w-5 h-5 text-emerald-400" />
                <span>PLACE</span>
              </>
            )}
          </button>
        </div>

        {/* Jump Button */}
        <button
          onTouchStart={() => onTouchJump(true)}
          onTouchEnd={() => onTouchJump(false)}
          onMouseDown={() => onTouchJump(true)}
          onMouseUp={() => onTouchJump(false)}
          className="w-16 h-16 bg-stone-950/75 active:bg-amber-600 border-2 border-stone-500 active:border-amber-300 text-white flex items-center justify-center rounded-full shadow-2xl touch-none"
          aria-label="Jump / Swim"
        >
          <ArrowUp className="w-8 h-8" />
        </button>
      </div>
    </div>
  );
};
