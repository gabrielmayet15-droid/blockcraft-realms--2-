/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BlockType, InventorySlot } from '../types/game';
import { getBlockDef } from '../game/blocks';
import { BlockIcon } from './BlockIcon';

interface ItemStackProps {
  slot: InventorySlot;
  iconSize: number;
  /** Show ∞ instead of the count (creative mode). */
  infinite?: boolean;
}

/** An item's icon, stack count and (for tools) a durability bar, for use inside a slot. */
export const ItemStack: React.FC<ItemStackProps> = ({ slot, iconSize, infinite = false }) => {
  if (slot.blockId === BlockType.AIR || (slot.count <= 0 && !infinite)) return null;
  const def = getBlockDef(slot.blockId);
  const maxDurability = def.tool?.durability;
  const durability = slot.durability ?? maxDurability;
  const wear = maxDurability && durability !== undefined ? durability / maxDurability : null;

  return (
    <>
      <BlockIcon blockId={slot.blockId} size={iconSize} />
      {(infinite || slot.count > 1) && (
        <span className="absolute bottom-0.5 right-1 text-[11px] font-mono font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)] pointer-events-none">
          {infinite ? '∞' : slot.count}
        </span>
      )}
      {wear !== null && wear < 1 && (
        <span className="absolute bottom-1 left-1 right-1 h-1 bg-stone-950/90 pointer-events-none">
          <span
            className="block h-full"
            style={{
              width: `${Math.max(4, wear * 100)}%`,
              backgroundColor: wear > 0.5 ? '#4ade80' : wear > 0.2 ? '#facc15' : '#f87171',
            }}
          />
        </span>
      )}
    </>
  );
};
