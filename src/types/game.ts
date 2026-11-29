/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum BlockType {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  SAND = 5,
  WOOD_LOG = 6,
  PLANKS = 7,
  LEAVES = 8,
  GLASS = 9,
  BRICK = 10,
  COAL_ORE = 11,
  IRON_ORE = 12,
  GOLD_ORE = 13,
  DIAMOND_ORE = 14,
  WATER = 15,
  TORCH = 16,
  BEDROCK = 17,
  FLOWER_RED = 18,
  FLOWER_YELLOW = 19,

  // Placeable blocks added later (ids must stay stable: they are saved)
  CRAFTING_TABLE = 20,
  FURNACE = 21,
  LADDER = 22,
  SAPLING = 23,
  STONE_BRICKS = 24,
  LANTERN = 25,
  IRON_BLOCK = 26,
  GOLD_BLOCK = 27,
  DIAMOND_BLOCK = 28,

  // Items (not placeable)
  STICK = 40,
  COAL = 41,
  IRON_INGOT = 42,
  GOLD_INGOT = 43,
  DIAMOND = 44,
  WOOD_PICKAXE = 45,
  STONE_PICKAXE = 46,
  IRON_PICKAXE = 47,
  DIAMOND_PICKAXE = 48,
  WOOD_AXE = 49,
  STONE_AXE = 50,
  IRON_AXE = 51,
  DIAMOND_AXE = 52,
  APPLE = 53,

  // Crafting materials
  FIBER = 54,
  LEATHER = 55,

  // Equipment — helmets
  LEATHER_CAP = 56,
  IRON_HELMET = 57,
  GOLD_HELMET = 58,
  DIAMOND_HELMET = 59,
  // Chest armor
  LEATHER_TUNIC = 60,
  IRON_CHESTPLATE = 61,
  GOLD_CHESTPLATE = 62,
  DIAMOND_CHESTPLATE = 63,
  // Gloves
  LEATHER_GLOVES = 64,
  IRON_GAUNTLETS = 65,
  GOLD_GAUNTLETS = 66,
  DIAMOND_GAUNTLETS = 67,
  // Boots
  LEATHER_BOOTS = 68,
  IRON_BOOTS = 69,
  GOLD_BOOTS = 70,
  DIAMOND_BOOTS = 71,
  // Shields
  WOODEN_SHIELD = 72,
  IRON_SHIELD = 73,
  GOLD_SHIELD = 74,
  DIAMOND_SHIELD = 75,
  // Accessories
  MINER_HEADLAMP = 76,
  RING = 77,
  GOGGLES = 78,
  CROWN = 79,
  NECKLACE = 80,
  // Backs (capes, belts, bags)
  BLUE_CAPE = 81,
  GREEN_CLOAK = 82,
  BLACK_CLOAK = 83,
  MINING_LAMP_BELT = 84,
  TOOL_BELT = 85,
  QUIVER = 86,
  BACKPACK = 87,

  // Dyed and woven materials
  CLOTH = 88,
  FEATHER = 89,
  RED_DYE = 90,
  BLUE_DYE = 91,
  GREEN_DYE = 92,
  BLACK_DYE = 93,
  /** Placeable flower, source of blue dye. */
  FLOWER_BLUE = 94,

  // More equipment from the equipment sheet
  RED_CAPE = 95,
  GLASSES = 96,
  SCARF = 97,
  FEATHER_HAT = 98,
  FLOWER_HAT = 99,
  EYEPATCH = 100,
  BANDANA = 101,
}

export type ToolKind = 'pickaxe' | 'axe';

/** Body slots a piece of equipment can occupy. */
export type EquipSlot = 'helmet' | 'chest' | 'gloves' | 'boots' | 'shield' | 'accessory' | 'back';

/** Tool tiers: 0 = bare hand, 1 = wood, 2 = stone, 3 = iron, 4 = diamond. */
export interface ToolInfo {
  kind: ToolKind;
  tier: number;
  durability: number;
}

export type CraftingStation = 'table' | 'furnace';

export interface BlockDef {
  id: BlockType;
  name: string;
  hardness: number; // seconds to break by hand. -1 = unbreakable
  solid: boolean;
  transparent: boolean;
  lightEmission: number; // 0 to 15
  dropId: BlockType | null;
  dropCount: number;
  isLiquid?: boolean;
  category: 'natural' | 'building' | 'ores' | 'decoration' | 'items' | 'tools' | 'armor' | 'shield' | 'accessory';
  colorHex: string;
  /** False for items that can't be placed in the world (tools, ingots, food). */
  placeable?: boolean;
  /** Tool that mines this block faster. */
  preferredTool?: ToolKind;
  /** Minimum pickaxe tier needed for the block to drop anything. */
  minTier?: number;
  /** Extra chance-based drops (e.g. saplings and apples from leaves). */
  randomDrops?: { id: BlockType; chance: number }[];
  /** Breaks (and drops) when the block underneath is removed. */
  needsGround?: boolean;
  /** Can be climbed like a ladder. */
  climbable?: boolean;
  /** Falls when nothing is underneath. */
  gravity?: boolean;
  /** Set on tools. */
  tool?: ToolInfo;
  /** Health restored when eaten. */
  food?: number;
  /** Max stack size (default 64). */
  stackSize?: number;
}

export interface InventorySlot {
  blockId: BlockType;
  count: number;
  /** Remaining uses, for tools only. */
  durability?: number;
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface CraftingRecipe {
  id: string;
  name: string;
  inputs: { blockId: BlockType; count: number }[];
  output: { blockId: BlockType; count: number };
  description: string;
  /** Station that must be within reach; none means it can be crafted anywhere. */
  station?: CraftingStation;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  onGround: boolean;
  inWater: boolean;
  facing: 'left' | 'right';
  miningProgress: number; // 0 to 1
  miningTile: Vector2D | null;
  miningTimer: number;
  health: number; // max 20 (10 hearts)
  isCreative: boolean;
  isFlying: boolean;
  inventory: InventorySlot[]; // 36 slots (0-8 is hotbar)
  selectedHotbarIndex: number;
  /** Worn equipment, one item id per body slot. */
  equipment: Partial<Record<EquipSlot, BlockType>>;
  /** Weapon swing in progress: 1 just after striking, falling to 0. */
  swing?: number;
}

export interface WorldState {
  width: number;
  height: number;
  seed: number;
  tiles: Uint8Array;
  lightMap: Uint8Array;
  modifiedTiles: Record<number, number>; // index -> blockId for easy serialization
  spawnX: number;
  spawnY: number;
  timeOfDay: number; // 0 to 24000 (day-night cycle)
  torches: Set<number>; // set of tile indices with torches
}

export interface GameSettings {
  soundEnabled: boolean;
  soundVolume: number;
  showFps: boolean;
  touchControls: boolean;
}
