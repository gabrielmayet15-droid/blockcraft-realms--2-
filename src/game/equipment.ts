/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * The equipment system: wearable gear that gives armor and small perks.
 *
 * Each piece belongs to one body slot (helmet, chest, gloves, boots, shield,
 * accessory, back). Worn armor points reduce incoming damage; some pieces add
 * extra effects — boots soften falls, lamps light the player's surroundings,
 * a ring speeds up healing.
 */

import { BlockType, EquipSlot } from '../types/game';

export interface EquipmentInfo {
  slot: EquipSlot;
  /** Armor points — each point cuts incoming damage, up to an 80% cap. */
  armor: number;
  /** Extra tiles of fall absorbed (boots). */
  fallReduction?: number;
  /** Emits light around the player (0–1) so you can see in the dark. */
  light?: number;
  /** Multiplies the natural health-regen speed (e.g. 2 = twice as fast). */
  regenBoost?: number;
}

/** The body slots, in the order they appear in the equipment panel. */
export const EQUIP_SLOTS: EquipSlot[] = ['helmet', 'chest', 'gloves', 'boots', 'shield', 'accessory', 'back'];

export const SLOT_LABELS: Record<EquipSlot, string> = {
  helmet: 'Head',
  chest: 'Body',
  gloves: 'Hands',
  boots: 'Feet',
  shield: 'Shield',
  accessory: 'Trinket',
  back: 'Back',
};

const B = BlockType;

/** Metadata for every wearable item. Items missing here are not equippable. */
export const EQUIPMENT: Partial<Record<BlockType, EquipmentInfo>> = {
  // Helmets
  [B.LEATHER_CAP]: { slot: 'helmet', armor: 1 },
  [B.IRON_HELMET]: { slot: 'helmet', armor: 2 },
  [B.GOLD_HELMET]: { slot: 'helmet', armor: 2 },
  [B.DIAMOND_HELMET]: { slot: 'helmet', armor: 3 },
  [B.FEATHER_HAT]: { slot: 'helmet', armor: 0, fallReduction: 1 },
  [B.FLOWER_HAT]: { slot: 'helmet', armor: 0, regenBoost: 1.5 },
  [B.BANDANA]: { slot: 'helmet', armor: 1 },
  // Chest
  [B.LEATHER_TUNIC]: { slot: 'chest', armor: 3 },
  [B.IRON_CHESTPLATE]: { slot: 'chest', armor: 6 },
  [B.GOLD_CHESTPLATE]: { slot: 'chest', armor: 5 },
  [B.DIAMOND_CHESTPLATE]: { slot: 'chest', armor: 8 },
  // Gloves
  [B.LEATHER_GLOVES]: { slot: 'gloves', armor: 1 },
  [B.IRON_GAUNTLETS]: { slot: 'gloves', armor: 2 },
  [B.GOLD_GAUNTLETS]: { slot: 'gloves', armor: 1 },
  [B.DIAMOND_GAUNTLETS]: { slot: 'gloves', armor: 2 },
  // Boots (also soften falls)
  [B.LEATHER_BOOTS]: { slot: 'boots', armor: 1, fallReduction: 1 },
  [B.IRON_BOOTS]: { slot: 'boots', armor: 2, fallReduction: 2 },
  [B.GOLD_BOOTS]: { slot: 'boots', armor: 1, fallReduction: 2 },
  [B.DIAMOND_BOOTS]: { slot: 'boots', armor: 3, fallReduction: 4 },
  // Shields
  [B.WOODEN_SHIELD]: { slot: 'shield', armor: 1 },
  [B.IRON_SHIELD]: { slot: 'shield', armor: 2 },
  [B.GOLD_SHIELD]: { slot: 'shield', armor: 2 },
  [B.DIAMOND_SHIELD]: { slot: 'shield', armor: 3 },
  // Accessories (pick one)
  [B.MINER_HEADLAMP]: { slot: 'accessory', armor: 0, light: 1 },
  [B.RING]: { slot: 'accessory', armor: 0, regenBoost: 2 },
  [B.GOGGLES]: { slot: 'accessory', armor: 0 },
  [B.CROWN]: { slot: 'accessory', armor: 1 },
  [B.NECKLACE]: { slot: 'accessory', armor: 1 },
  [B.GLASSES]: { slot: 'accessory', armor: 0 },
  [B.SCARF]: { slot: 'accessory', armor: 1 },
  [B.EYEPATCH]: { slot: 'accessory', armor: 0 },
  // Backs: capes, belts, bags (pick one)
  [B.BLUE_CAPE]: { slot: 'back', armor: 0 },
  [B.GREEN_CLOAK]: { slot: 'back', armor: 0 },
  [B.BLACK_CLOAK]: { slot: 'back', armor: 0 },
  [B.MINING_LAMP_BELT]: { slot: 'back', armor: 0, light: 0.85 },
  [B.TOOL_BELT]: { slot: 'back', armor: 1 },
  [B.QUIVER]: { slot: 'back', armor: 0 },
  [B.BACKPACK]: { slot: 'back', armor: 1 },
  [B.RED_CAPE]: { slot: 'back', armor: 0 },
};

export type Equipment = Partial<Record<EquipSlot, BlockType>>;

export function getEquipment(id: BlockType): EquipmentInfo | undefined {
  return EQUIPMENT[id];
}

export function isEquippable(id: BlockType): boolean {
  return EQUIPMENT[id] !== undefined;
}

export function slotOf(id: BlockType): EquipSlot | undefined {
  return EQUIPMENT[id]?.slot;
}

/** Worn armor info across all slots. */
function wornInfos(equipped: Equipment): EquipmentInfo[] {
  const out: EquipmentInfo[] = [];
  for (const slot of EQUIP_SLOTS) {
    const id = equipped[slot];
    const info = id !== undefined ? EQUIPMENT[id] : undefined;
    if (info) out.push(info);
  }
  return out;
}

/** Total armor points currently worn. */
export function totalArmor(equipped: Equipment): number {
  return wornInfos(equipped).reduce((sum, info) => sum + info.armor, 0);
}

/** Fraction of damage blocked by the worn armor (0–0.8). */
export function damageReduction(equipped: Equipment): number {
  return Math.min(0.8, totalArmor(equipped) * 0.04);
}

/** Applies armor to a raw damage amount, returning the damage actually taken. */
export function reduceDamage(amount: number, equipped: Equipment): number {
  if (amount <= 0) return 0;
  const taken = amount * (1 - damageReduction(equipped));
  return Math.max(0, Math.round(taken));
}

/** Tiles of fall damage absorbed by the worn boots. */
export function fallReduction(equipped: Equipment): number {
  return wornInfos(equipped).reduce((sum, info) => sum + (info.fallReduction ?? 0), 0);
}

/** Strongest light (0–1) emitted by worn gear, 0 if none. */
export function wornLight(equipped: Equipment): number {
  return wornInfos(equipped).reduce((max, info) => Math.max(max, info.light ?? 0), 0);
}

/** Health-regen speed multiplier from worn gear (at least 1). */
export function regenMultiplier(equipped: Equipment): number {
  return wornInfos(equipped).reduce((max, info) => Math.max(max, info.regenBoost ?? 1), 1);
}
