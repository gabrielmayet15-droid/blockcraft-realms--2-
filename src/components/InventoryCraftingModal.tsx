/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { X, Hammer, Backpack, Sparkles, Plus, Flame, Hand, Lock } from 'lucide-react';
import { InventorySlot, BlockType, CraftingRecipe, CraftingStation, EquipSlot } from '../types/game';
import {
  RECIPES,
  canCraft,
  hasStation,
  executeCraft,
  addItemToInventory,
  countBlockInInventory,
  moveSlot,
} from '../game/crafting';
import { getBlockDef, BLOCK_DEFS } from '../game/blocks';
import { EQUIP_SLOTS, SLOT_LABELS, getEquipment, isEquippable, totalArmor } from '../game/equipment';
import { BlockIcon } from './BlockIcon';
import { ItemStack } from './ItemStack';
import { HeroPreview } from './HeroPreview';
import { soundManager } from '../game/audio';

interface InventoryCraftingModalProps {
  inventory: InventorySlot[];
  onUpdateInventory: (newInv: InventorySlot[]) => void;
  isCreative: boolean;
  /** Crafting stations within reach of the player. */
  nearbyStations: ReadonlySet<CraftingStation>;
  /** Currently worn gear, one item id per body slot. */
  equipment: Partial<Record<EquipSlot, BlockType>>;
  onEquip: (inventoryIndex: number) => void;
  onUnequip: (slot: EquipSlot) => void;
  onClose: () => void;
}

type StationFilter = 'all' | 'hand' | CraftingStation;

const STATION_INFO: Record<StationFilter, { label: string; icon: React.ReactNode }> = {
  all: { label: 'All', icon: null },
  hand: { label: 'Hand', icon: <Hand className="w-3.5 h-3.5" /> },
  table: { label: 'Crafting Table', icon: <Hammer className="w-3.5 h-3.5" /> },
  furnace: { label: 'Furnace', icon: <Flame className="w-3.5 h-3.5" /> },
};

type CategoryFilter = 'all' | 'gear' | 'supplies';

const CATEGORY_LABELS: Record<CategoryFilter, string> = {
  all: 'Everything',
  gear: 'Equipment',
  supplies: 'Materials, Tools & Blocks',
};

function matchesCategory(recipe: CraftingRecipe, category: CategoryFilter): boolean {
  return category === 'all' || isEquippable(recipe.output.blockId) === (category === 'gear');
}

/** One line describing what a piece of gear does. */
function gearSummary(id: BlockType): string | null {
  const info = getEquipment(id);
  if (!info) return null;
  const parts = [SLOT_LABELS[info.slot]];
  if (info.armor > 0) parts.push(`+${info.armor} armor`);
  if (info.fallReduction) parts.push('softer falls');
  if (info.light) parts.push('light');
  if (info.regenBoost) parts.push('faster healing');
  return parts.join(' · ');
}

function recipeStation(recipe: CraftingRecipe): StationFilter {
  return recipe.station ?? 'hand';
}

export const InventoryCraftingModal: React.FC<InventoryCraftingModalProps> = ({
  inventory,
  onUpdateInventory,
  isCreative,
  nearbyStations,
  equipment,
  onEquip,
  onUnequip,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'crafting' | 'creative'>(isCreative ? 'creative' : 'crafting');
  const [stationFilter, setStationFilter] = useState<StationFilter>('all');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [hoveredBlockId, setHoveredBlockId] = useState<BlockType | null>(null);
  const [heldSlot, setHeldSlot] = useState<number | null>(null);

  const handleCraft = (recipe: CraftingRecipe) => {
    // Clone inventory to mutate and trigger update
    const cloned = inventory.map((slot) => ({ ...slot }));
    const success = executeCraft(cloned, recipe);
    if (success) {
      soundManager.playCraftSound();
      onUpdateInventory(cloned);
    }
  };

  const handleAddCreativeItem = (blockId: BlockType) => {
    const cloned = inventory.map((slot) => ({ ...slot }));
    addItemToInventory(cloned, blockId, getBlockDef(blockId).stackSize ?? 64);
    soundManager.playPlaceSound(blockId);
    onUpdateInventory(cloned);
  };

  // Click a slot to pick its item up, then click another slot to move/swap it there.
  // Clicking a wearable item equips it straight away.
  const handleSlotClick = (index: number) => {
    if (heldSlot === null) {
      const slot = inventory[index];
      if (!slot || slot.blockId === BlockType.AIR || slot.count <= 0) return;
      if (isEquippable(slot.blockId)) {
        onEquip(index);
        return;
      }
      setHeldSlot(index);
      return;
    }
    if (heldSlot !== index) {
      const cloned = inventory.map((slot) => ({ ...slot }));
      moveSlot(cloned, heldSlot, index);
      onUpdateInventory(cloned);
    }
    setHeldSlot(null);
  };

  // Recipes for the chosen station, craftable ones first
  const visibleRecipes = useMemo(() => {
    const list = RECIPES.filter(
      (r) => (stationFilter === 'all' || recipeStation(r) === stationFilter) && matchesCategory(r, category)
    );
    const score = (r: CraftingRecipe) =>
      (canCraft(inventory, r) && hasStation(r, nearbyStations) ? 0 : 2) + (hasStation(r, nearbyStations) ? 0 : 1);
    return [...list].sort((a, b) => score(a) - score(b));
  }, [stationFilter, category, inventory, nearbyStations]);

  // Everything except air for creative mode
  const allBlocks = Object.values(BLOCK_DEFS).filter((b) => b.id !== BlockType.AIR);

  const renderSlot = (slot: InventorySlot, index: number, label?: string) => {
    const isHeld = heldSlot === index;
    return (
      <button
        key={index}
        type="button"
        onClick={() => handleSlotClick(index)}
        onMouseEnter={() => setHoveredBlockId(slot.count > 0 ? slot.blockId : null)}
        onMouseLeave={() => setHoveredBlockId(null)}
        className={`relative w-full aspect-square bg-stone-900 border flex items-center justify-center transition-colors ${
          isHeld
            ? 'border-amber-300 bg-amber-950/60 shadow-[0_0_8px_rgba(251,191,36,0.6)]'
            : heldSlot !== null
            ? 'border-stone-600 hover:border-amber-400'
            : 'border-stone-700/80 hover:border-amber-500/80'
        }`}
        aria-label={slot.count > 0 ? `${getBlockDef(slot.blockId).name} x${slot.count}` : 'Empty slot'}
      >
        {label && <span className="absolute top-0.5 left-1 text-[8px] text-stone-500 font-bold">{label}</span>}
        <ItemStack slot={slot} iconSize={24} />
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 select-none font-mono">
      <div className="relative w-full max-w-3xl bg-stone-900 border-2 border-stone-700 shadow-2xl flex flex-col text-amber-100 max-h-[94vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-stone-950 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <Backpack className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base tracking-wider text-amber-200">INVENTORY & WORKSHOP</h2>
          </div>

          <div className="flex items-center gap-2">
            {isCreative && (
              <div className="flex gap-1 text-xs">
                <button
                  onClick={() => setActiveTab('creative')}
                  className={`px-2.5 py-1 border transition-colors ${
                    activeTab === 'creative'
                      ? 'bg-sky-950 border-sky-400 text-sky-200 font-bold'
                      : 'bg-stone-800 border-stone-700 text-stone-300'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 inline mr-1 text-sky-400" />
                  Creative Items
                </button>
                <button
                  onClick={() => setActiveTab('crafting')}
                  className={`px-2.5 py-1 border transition-colors ${
                    activeTab === 'crafting'
                      ? 'bg-amber-950 border-amber-400 text-amber-200 font-bold'
                      : 'bg-stone-800 border-stone-700 text-stone-300'
                  }`}
                >
                  <Hammer className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                  Crafting
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              className="p-1 text-stone-400 hover:text-white hover:bg-stone-800 border border-transparent hover:border-stone-700 transition-colors"
              aria-label="Close inventory"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 flex flex-col gap-4">
          {activeTab === 'crafting' ? (
            <div>
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                {(Object.keys(STATION_INFO) as StationFilter[]).map((key) => {
                  const nearby = key === 'table' || key === 'furnace' ? nearbyStations.has(key) : true;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStationFilter(key)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 text-xs border transition-colors ${
                        stationFilter === key
                          ? 'bg-amber-950 border-amber-400 text-amber-200 font-bold'
                          : 'bg-stone-800 border-stone-700 text-stone-300 hover:bg-stone-700'
                      }`}
                    >
                      {STATION_INFO[key].icon}
                      {STATION_INFO[key].label}
                      {!nearby && <Lock className="w-3 h-3 text-stone-500" aria-label="not nearby" />}
                    </button>
                  );
                })}
              </div>

              {(stationFilter === 'table' || stationFilter === 'furnace') && !nearbyStations.has(stationFilter) && (
                <p className="text-[11px] text-amber-300/90 mb-2">
                  Stand next to a placed {STATION_INFO[stationFilter].label} to use these recipes.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                {(Object.keys(CATEGORY_LABELS) as CategoryFilter[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`px-2.5 py-1 text-xs border transition-colors ${
                      category === key
                        ? 'bg-sky-950 border-sky-400 text-sky-200 font-bold'
                        : 'bg-stone-800 border-stone-700 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    {CATEGORY_LABELS[key]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[34vh] overflow-y-auto pr-1">
                {visibleRecipes.map((recipe) => {
                  const stationOk = hasStation(recipe, nearbyStations);
                  const craftable = stationOk && canCraft(inventory, recipe);
                  const station = recipeStation(recipe);

                  return (
                    <div
                      key={recipe.id}
                      className={`p-2.5 border flex items-center gap-2.5 transition-all ${
                        craftable
                          ? 'bg-stone-950/80 border-amber-700/60 hover:border-amber-400'
                          : 'bg-stone-950/40 border-stone-800'
                      }`}
                    >
                      <div className="w-10 h-10 bg-stone-900 border border-stone-700 flex items-center justify-center shrink-0">
                        <BlockIcon blockId={recipe.output.blockId} size={28} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs font-bold ${craftable ? 'text-amber-100' : 'text-stone-400'}`}>
                          {recipe.name}
                          {recipe.output.count > 1 && <span className="text-amber-400"> x{recipe.output.count}</span>}
                        </div>
                        {isEquippable(recipe.output.blockId) && (
                          <div className="text-[9px] text-sky-300/80">{gearSummary(recipe.output.blockId)}</div>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          {recipe.inputs.map((inp) => {
                            const have = countBlockInInventory(inventory, inp.blockId);
                            const enough = have >= inp.count;
                            return (
                              <span
                                key={inp.blockId}
                                title={getBlockDef(inp.blockId).name}
                                className={`flex items-center gap-1 text-[10px] px-1 py-0.5 border ${
                                  enough ? 'border-emerald-800/70 text-emerald-300' : 'border-rose-900/70 text-rose-300'
                                }`}
                              >
                                <BlockIcon blockId={inp.blockId} size={14} />
                                {Math.min(have, 999)}/{inp.count}
                              </span>
                            );
                          })}
                          {station !== 'hand' && (
                            <span
                              className={`flex items-center gap-1 text-[10px] ${
                                stationOk ? 'text-stone-400' : 'text-amber-400'
                              }`}
                              title={stationOk ? undefined : `Needs a ${STATION_INFO[station].label} nearby`}
                            >
                              {STATION_INFO[station].icon}
                              {!stationOk && 'needed'}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        disabled={!craftable}
                        onClick={() => handleCraft(recipe)}
                        className={`px-3 py-1.5 text-xs font-bold shrink-0 border transition-all ${
                          craftable
                            ? 'bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-stone-950 border-amber-800 shadow cursor-pointer'
                            : 'bg-stone-800 text-stone-500 border-stone-700 cursor-not-allowed'
                        }`}
                        title={recipe.description}
                      >
                        Craft
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 mb-2 text-xs font-bold text-sky-300 uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                <span>Creative Item Palette (click to add a stack)</span>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-8 gap-2 bg-stone-950/80 p-3 border border-stone-800">
                {allBlocks.map((block) => (
                  <button
                    key={block.id}
                    onClick={() => handleAddCreativeItem(block.id)}
                    onMouseEnter={() => setHoveredBlockId(block.id)}
                    onMouseLeave={() => setHoveredBlockId(null)}
                    className="group relative flex flex-col items-center justify-center p-2 bg-stone-900 border border-stone-700 hover:border-sky-400 hover:bg-stone-800 transition-all cursor-pointer"
                    title={`Add ${block.name}`}
                  >
                    <BlockIcon blockId={block.id} size={28} />
                    <span className="text-[9px] text-stone-400 group-hover:text-sky-200 mt-1 truncate max-w-full text-center">
                      {block.name}
                    </span>
                    <Plus className="absolute top-1 right-1 w-3 h-3 text-sky-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Equipment */}
          <div>
            <div className="flex items-center justify-between mb-2 text-xs font-bold text-sky-300 uppercase tracking-wider gap-2">
              <span>Equipment</span>
              <span className="text-sky-200 normal-case font-normal">🛡 {totalArmor(equipment)} armor</span>
            </div>
            <div className="flex gap-2 bg-stone-950 p-2 border border-sky-900/50">
              <HeroPreview equipment={equipment} className="w-24 sm:w-32 h-auto self-center shrink-0" />
              <div className="flex-1 grid grid-cols-4 sm:grid-cols-7 gap-1 sm:gap-1.5 content-center">
              {EQUIP_SLOTS.map((slot) => {
                const id = equipment[slot];
                const worn = id !== undefined;
                const info = worn ? getEquipment(id) : undefined;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => worn && onUnequip(slot)}
                    onMouseEnter={() => setHoveredBlockId(worn ? id! : null)}
                    onMouseLeave={() => setHoveredBlockId(null)}
                    className={`relative aspect-square flex flex-col items-center justify-center border transition-colors ${
                      worn
                        ? 'bg-sky-950/40 border-sky-500/70 hover:border-rose-400'
                        : 'bg-stone-900 border-stone-700/70'
                    }`}
                    title={worn ? `${getBlockDef(id!).name} — click to remove` : `${SLOT_LABELS[slot]} (empty)`}
                    aria-label={worn ? `${getBlockDef(id!).name} equipped` : `${SLOT_LABELS[slot]} slot empty`}
                  >
                    {worn ? (
                      <>
                        <BlockIcon blockId={id!} size={24} />
                        {info && info.armor > 0 && (
                          <span className="absolute bottom-0 right-0.5 text-[9px] font-bold text-sky-300">
                            {info.armor}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-[8px] text-stone-500 font-bold text-center leading-tight px-0.5">
                        {SLOT_LABELS[slot]}
                      </span>
                    )}
                  </button>
                );
              })}
              </div>
            </div>
            <p className="text-[10px] text-stone-500 mt-1">Click a wearable item below to equip it; click a worn piece to take it off.</p>
          </div>

          {/* Player inventory */}
          <div>
            <div className="flex items-center justify-between mb-2 text-xs font-bold text-amber-300 uppercase tracking-wider gap-2">
              <span>Inventory</span>
              <span className="text-amber-400 normal-case font-normal truncate">
                {hoveredBlockId !== null
                  ? getBlockDef(hoveredBlockId).name
                  : heldSlot !== null
                  ? 'Click another slot to move it there'
                  : 'Click an item, then a slot, to move it'}
              </span>
            </div>

            <div className="grid grid-cols-9 gap-1 sm:gap-1.5 bg-stone-950 p-2 border border-stone-800">
              {inventory.slice(9, 36).map((slot, index) => renderSlot(slot, index + 9))}
            </div>

            <div className="mt-3">
              <div className="text-xs font-bold text-amber-300 uppercase tracking-wider mb-1.5">Hotbar</div>
              <div className="grid grid-cols-9 gap-1 sm:gap-1.5 bg-stone-950 p-2 border-2 border-amber-900/60">
                {inventory.slice(0, 9).map((slot, index) => renderSlot(slot, index, String(index + 1)))}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-2.5 bg-stone-950 border-t border-stone-800 text-[11px] text-stone-400 flex justify-between items-center">
          <span>Press [E] or [Esc] to resume game</span>
          <button
            onClick={onClose}
            className="px-3 py-1 bg-stone-800 hover:bg-stone-700 text-amber-200 border border-stone-600 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
