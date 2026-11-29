/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockType, BlockDef, ToolKind } from '../types/game';

/** Uses per tool tier (index 1 = wood ... 4 = diamond). */
export const TOOL_DURABILITY = [0, 60, 132, 251, 1562];
/** Mining speed multiplier per tool tier when the right tool is used. */
export const TOOL_SPEED = [1, 3, 5.5, 8, 11];

/** [main, highlight] colors per tool tier. */
const TOOL_COLORS: [string, string][] = [
  ['#000000', '#000000'],
  ['#a0703c', '#c99a5b'],
  ['#7d7f85', '#a8aaaf'],
  ['#d4d4d4', '#ffffff'],
  ['#2fd2e6', '#b5f6ff'],
];

function item(id: BlockType, name: string, colorHex: string): BlockDef {
  return {
    id,
    name,
    hardness: 0,
    solid: false,
    transparent: true,
    lightEmission: 0,
    dropId: null,
    dropCount: 0,
    category: 'items',
    colorHex,
    placeable: false,
  };
}

function tool(id: BlockType, name: string, kind: ToolKind, tier: number): BlockDef {
  return {
    ...item(id, name, TOOL_COLORS[tier][0]),
    category: 'tools',
    stackSize: 1,
    tool: { kind, tier, durability: TOOL_DURABILITY[tier] },
  };
}

/** Builds a non-stacking wearable item definition. */
function gear(
  id: BlockType,
  name: string,
  colorHex: string,
  category: 'armor' | 'shield' | 'accessory'
): BlockDef {
  return { ...item(id, name, colorHex), category, stackSize: 1 };
}

export const BLOCK_DEFS: Record<BlockType, BlockDef> = {
  [BlockType.AIR]: {
    id: BlockType.AIR,
    name: 'Air',
    hardness: 0,
    solid: false,
    transparent: true,
    lightEmission: 0,
    dropId: null,
    dropCount: 0,
    category: 'natural',
    colorHex: 'transparent',
  },
  [BlockType.GRASS]: {
    id: BlockType.GRASS,
    name: 'Grass Block',
    hardness: 0.45,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.DIRT,
    dropCount: 1,
    category: 'natural',
    colorHex: '#48a238',
    randomDrops: [{ id: BlockType.FIBER, chance: 0.45 }],
  },
  [BlockType.DIRT]: {
    id: BlockType.DIRT,
    name: 'Dirt',
    hardness: 0.4,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.DIRT,
    dropCount: 1,
    category: 'natural',
    colorHex: '#866043',
  },
  [BlockType.STONE]: {
    id: BlockType.STONE,
    name: 'Stone',
    hardness: 1.2,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.COBBLESTONE,
    dropCount: 1,
    category: 'natural',
    colorHex: '#737373',
    preferredTool: 'pickaxe',
    minTier: 1,
  },
  [BlockType.COBBLESTONE]: {
    id: BlockType.COBBLESTONE,
    name: 'Cobblestone',
    hardness: 1.4,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.COBBLESTONE,
    dropCount: 1,
    category: 'building',
    colorHex: '#5e5e5e',
    preferredTool: 'pickaxe',
    minTier: 1,
  },
  [BlockType.SAND]: {
    id: BlockType.SAND,
    name: 'Sand',
    hardness: 0.5,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.SAND,
    dropCount: 1,
    category: 'natural',
    colorHex: '#d8c47d',
    gravity: true,
  },
  [BlockType.WOOD_LOG]: {
    id: BlockType.WOOD_LOG,
    name: 'Oak Wood',
    hardness: 0.9,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.WOOD_LOG,
    dropCount: 1,
    category: 'natural',
    colorHex: '#6d4c2a',
    preferredTool: 'axe',
  },
  [BlockType.PLANKS]: {
    id: BlockType.PLANKS,
    name: 'Oak Planks',
    hardness: 0.8,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.PLANKS,
    dropCount: 1,
    category: 'building',
    colorHex: '#b88a53',
    preferredTool: 'axe',
  },
  [BlockType.LEAVES]: {
    id: BlockType.LEAVES,
    name: 'Oak Leaves',
    hardness: 0.18,
    solid: true,
    transparent: true,
    lightEmission: 0,
    dropId: null,
    dropCount: 0,
    category: 'natural',
    colorHex: '#2e7d32',
    randomDrops: [
      { id: BlockType.SAPLING, chance: 0.25 },
      { id: BlockType.APPLE, chance: 0.15 },
      { id: BlockType.FIBER, chance: 0.35 },
      { id: BlockType.FEATHER, chance: 0.18 },
    ],
  },
  [BlockType.GLASS]: {
    id: BlockType.GLASS,
    name: 'Glass',
    hardness: 0.3,
    solid: true,
    transparent: true,
    lightEmission: 0,
    dropId: null, // fragile
    dropCount: 0,
    category: 'building',
    colorHex: '#c2f2ff',
  },
  [BlockType.BRICK]: {
    id: BlockType.BRICK,
    name: 'Bricks',
    hardness: 2.0,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.BRICK,
    dropCount: 1,
    category: 'building',
    colorHex: '#994433',
    preferredTool: 'pickaxe',
    minTier: 1,
  },
  [BlockType.COAL_ORE]: {
    id: BlockType.COAL_ORE,
    name: 'Coal Ore',
    hardness: 1.6,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.COAL,
    dropCount: 2,
    category: 'ores',
    colorHex: '#262626',
    preferredTool: 'pickaxe',
    minTier: 1,
  },
  [BlockType.IRON_ORE]: {
    id: BlockType.IRON_ORE,
    name: 'Iron Ore',
    hardness: 2.0,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.IRON_ORE,
    dropCount: 2,
    category: 'ores',
    colorHex: '#d8af92',
    preferredTool: 'pickaxe',
    minTier: 2,
  },
  [BlockType.GOLD_ORE]: {
    id: BlockType.GOLD_ORE,
    name: 'Gold Ore',
    hardness: 2.2,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.GOLD_ORE,
    dropCount: 2,
    category: 'ores',
    colorHex: '#fcd34d',
    preferredTool: 'pickaxe',
    minTier: 3,
  },
  [BlockType.DIAMOND_ORE]: {
    id: BlockType.DIAMOND_ORE,
    name: 'Diamond Ore',
    hardness: 2.6,
    solid: true,
    transparent: false,
    lightEmission: 1,
    dropId: BlockType.DIAMOND,
    dropCount: 2,
    category: 'ores',
    colorHex: '#38bdf8',
    preferredTool: 'pickaxe',
    minTier: 3,
  },
  [BlockType.WATER]: {
    id: BlockType.WATER,
    name: 'Water',
    hardness: 0,
    solid: false,
    transparent: true,
    lightEmission: 0,
    dropId: null,
    dropCount: 0,
    isLiquid: true,
    category: 'natural',
    colorHex: '#2563eb',
  },
  [BlockType.TORCH]: {
    id: BlockType.TORCH,
    name: 'Torch',
    hardness: 0.1,
    solid: false,
    transparent: true,
    lightEmission: 14,
    dropId: BlockType.TORCH,
    dropCount: 1,
    category: 'decoration',
    colorHex: '#f59e0b',
  },
  [BlockType.BEDROCK]: {
    id: BlockType.BEDROCK,
    name: 'Bedrock',
    hardness: -1, // unbreakable!
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: null,
    dropCount: 0,
    category: 'natural',
    colorHex: '#18181b',
  },
  [BlockType.FLOWER_RED]: {
    id: BlockType.FLOWER_RED,
    name: 'Red Rose',
    hardness: 0.1,
    solid: false,
    transparent: true,
    lightEmission: 0,
    dropId: BlockType.FLOWER_RED,
    dropCount: 1,
    category: 'decoration',
    colorHex: '#ef4444',
    needsGround: true,
  },
  [BlockType.FLOWER_YELLOW]: {
    id: BlockType.FLOWER_YELLOW,
    name: 'Dandelion',
    hardness: 0.1,
    solid: false,
    transparent: true,
    lightEmission: 0,
    dropId: BlockType.FLOWER_YELLOW,
    dropCount: 1,
    category: 'decoration',
    colorHex: '#facc15',
    needsGround: true,
  },
  [BlockType.CRAFTING_TABLE]: {
    id: BlockType.CRAFTING_TABLE,
    name: 'Crafting Table',
    hardness: 1.5,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.CRAFTING_TABLE,
    dropCount: 1,
    category: 'building',
    colorHex: '#8a5a2b',
    preferredTool: 'axe',
  },
  [BlockType.FURNACE]: {
    id: BlockType.FURNACE,
    name: 'Furnace',
    hardness: 2.5,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.FURNACE,
    dropCount: 1,
    category: 'building',
    colorHex: '#6b6b6b',
    preferredTool: 'pickaxe',
    minTier: 1,
  },
  [BlockType.LADDER]: {
    id: BlockType.LADDER,
    name: 'Ladder',
    hardness: 0.4,
    solid: false,
    transparent: true,
    lightEmission: 0,
    dropId: BlockType.LADDER,
    dropCount: 1,
    category: 'decoration',
    colorHex: '#9b6b3a',
    preferredTool: 'axe',
    climbable: true,
  },
  [BlockType.SAPLING]: {
    id: BlockType.SAPLING,
    name: 'Oak Sapling',
    hardness: 0.05,
    solid: false,
    transparent: true,
    lightEmission: 0,
    dropId: BlockType.SAPLING,
    dropCount: 1,
    category: 'decoration',
    colorHex: '#3e9c36',
    needsGround: true,
  },
  [BlockType.STONE_BRICKS]: {
    id: BlockType.STONE_BRICKS,
    name: 'Stone Bricks',
    hardness: 1.8,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.STONE_BRICKS,
    dropCount: 1,
    category: 'building',
    colorHex: '#7a7a7a',
    preferredTool: 'pickaxe',
    minTier: 1,
  },
  [BlockType.LANTERN]: {
    id: BlockType.LANTERN,
    name: 'Lantern',
    hardness: 0.8,
    solid: false,
    transparent: true,
    lightEmission: 15,
    dropId: BlockType.LANTERN,
    dropCount: 1,
    category: 'decoration',
    colorHex: '#fbbf24',
    preferredTool: 'pickaxe',
  },
  [BlockType.IRON_BLOCK]: {
    id: BlockType.IRON_BLOCK,
    name: 'Block of Iron',
    hardness: 3.0,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.IRON_BLOCK,
    dropCount: 1,
    category: 'building',
    colorHex: '#d4d4d4',
    preferredTool: 'pickaxe',
    minTier: 2,
  },
  [BlockType.GOLD_BLOCK]: {
    id: BlockType.GOLD_BLOCK,
    name: 'Block of Gold',
    hardness: 3.0,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.GOLD_BLOCK,
    dropCount: 1,
    category: 'building',
    colorHex: '#facc15',
    preferredTool: 'pickaxe',
    minTier: 3,
  },
  [BlockType.DIAMOND_BLOCK]: {
    id: BlockType.DIAMOND_BLOCK,
    name: 'Block of Diamond',
    hardness: 4.0,
    solid: true,
    transparent: false,
    lightEmission: 0,
    dropId: BlockType.DIAMOND_BLOCK,
    dropCount: 1,
    category: 'building',
    colorHex: '#5eead4',
    preferredTool: 'pickaxe',
    minTier: 3,
  },
  [BlockType.STICK]: item(BlockType.STICK, 'Stick', '#8b5a2b'),
  [BlockType.COAL]: item(BlockType.COAL, 'Coal', '#262626'),
  [BlockType.IRON_INGOT]: item(BlockType.IRON_INGOT, 'Iron Ingot', '#d4d4d4'),
  [BlockType.GOLD_INGOT]: item(BlockType.GOLD_INGOT, 'Gold Ingot', '#facc15'),
  [BlockType.DIAMOND]: item(BlockType.DIAMOND, 'Diamond', '#38bdf8'),
  [BlockType.WOOD_PICKAXE]: tool(BlockType.WOOD_PICKAXE, 'Wooden Pickaxe', 'pickaxe', 1),
  [BlockType.STONE_PICKAXE]: tool(BlockType.STONE_PICKAXE, 'Stone Pickaxe', 'pickaxe', 2),
  [BlockType.IRON_PICKAXE]: tool(BlockType.IRON_PICKAXE, 'Iron Pickaxe', 'pickaxe', 3),
  [BlockType.DIAMOND_PICKAXE]: tool(BlockType.DIAMOND_PICKAXE, 'Diamond Pickaxe', 'pickaxe', 4),
  [BlockType.WOOD_AXE]: tool(BlockType.WOOD_AXE, 'Wooden Axe', 'axe', 1),
  [BlockType.STONE_AXE]: tool(BlockType.STONE_AXE, 'Stone Axe', 'axe', 2),
  [BlockType.IRON_AXE]: tool(BlockType.IRON_AXE, 'Iron Axe', 'axe', 3),
  [BlockType.DIAMOND_AXE]: tool(BlockType.DIAMOND_AXE, 'Diamond Axe', 'axe', 4),
  [BlockType.APPLE]: { ...item(BlockType.APPLE, 'Apple', '#dc2626'), food: 4 },
  [BlockType.FIBER]: item(BlockType.FIBER, 'Plant Fiber', '#6ea53a'),
  [BlockType.LEATHER]: item(BlockType.LEATHER, 'Leather', '#9b6836'),
  [BlockType.LEATHER_CAP]: gear(BlockType.LEATHER_CAP, 'Leather Cap', '#8a5a2e', 'armor'),
  [BlockType.IRON_HELMET]: gear(BlockType.IRON_HELMET, 'Iron Helmet', '#c2c6cd', 'armor'),
  [BlockType.GOLD_HELMET]: gear(BlockType.GOLD_HELMET, 'Gold Helmet', '#ecb73a', 'armor'),
  [BlockType.DIAMOND_HELMET]: gear(BlockType.DIAMOND_HELMET, 'Diamond Helmet', '#5fd6e6', 'armor'),
  [BlockType.LEATHER_TUNIC]: gear(BlockType.LEATHER_TUNIC, 'Leather Tunic', '#8a5a2e', 'armor'),
  [BlockType.IRON_CHESTPLATE]: gear(BlockType.IRON_CHESTPLATE, 'Iron Chestplate', '#c2c6cd', 'armor'),
  [BlockType.GOLD_CHESTPLATE]: gear(BlockType.GOLD_CHESTPLATE, 'Gold Chestplate', '#ecb73a', 'armor'),
  [BlockType.DIAMOND_CHESTPLATE]: gear(BlockType.DIAMOND_CHESTPLATE, 'Diamond Chestplate', '#5fd6e6', 'armor'),
  [BlockType.LEATHER_GLOVES]: gear(BlockType.LEATHER_GLOVES, 'Leather Gloves', '#8a5a2e', 'armor'),
  [BlockType.IRON_GAUNTLETS]: gear(BlockType.IRON_GAUNTLETS, 'Iron Gauntlets', '#c2c6cd', 'armor'),
  [BlockType.GOLD_GAUNTLETS]: gear(BlockType.GOLD_GAUNTLETS, 'Gold Gauntlets', '#ecb73a', 'armor'),
  [BlockType.DIAMOND_GAUNTLETS]: gear(BlockType.DIAMOND_GAUNTLETS, 'Diamond Gauntlets', '#5fd6e6', 'armor'),
  [BlockType.LEATHER_BOOTS]: gear(BlockType.LEATHER_BOOTS, 'Leather Boots', '#8a5a2e', 'armor'),
  [BlockType.IRON_BOOTS]: gear(BlockType.IRON_BOOTS, 'Iron Boots', '#c2c6cd', 'armor'),
  [BlockType.GOLD_BOOTS]: gear(BlockType.GOLD_BOOTS, 'Gold Boots', '#ecb73a', 'armor'),
  [BlockType.DIAMOND_BOOTS]: gear(BlockType.DIAMOND_BOOTS, 'Diamond Boots', '#5fd6e6', 'armor'),
  [BlockType.WOODEN_SHIELD]: gear(BlockType.WOODEN_SHIELD, 'Wooden Shield', '#9a6a39', 'shield'),
  [BlockType.IRON_SHIELD]: gear(BlockType.IRON_SHIELD, 'Iron Shield', '#c2c6cd', 'shield'),
  [BlockType.GOLD_SHIELD]: gear(BlockType.GOLD_SHIELD, 'Gold Shield', '#ecb73a', 'shield'),
  [BlockType.DIAMOND_SHIELD]: gear(BlockType.DIAMOND_SHIELD, 'Diamond Shield', '#5fd6e6', 'shield'),
  [BlockType.MINER_HEADLAMP]: gear(BlockType.MINER_HEADLAMP, 'Miner Headlamp', '#fde047', 'accessory'),
  [BlockType.RING]: gear(BlockType.RING, 'Ring', '#ecb73a', 'accessory'),
  [BlockType.GOGGLES]: gear(BlockType.GOGGLES, 'Goggles', '#7d7f85', 'accessory'),
  [BlockType.CROWN]: gear(BlockType.CROWN, 'Crown', '#ecb73a', 'accessory'),
  [BlockType.NECKLACE]: gear(BlockType.NECKLACE, 'Necklace', '#5fd6e6', 'accessory'),
  [BlockType.BLUE_CAPE]: gear(BlockType.BLUE_CAPE, 'Long Blue Cape', '#3b5aa6', 'accessory'),
  [BlockType.GREEN_CLOAK]: gear(BlockType.GREEN_CLOAK, 'Green Hooded Cloak', '#2f6b3a', 'accessory'),
  [BlockType.BLACK_CLOAK]: gear(BlockType.BLACK_CLOAK, 'Black Cloak', '#2a2a30', 'accessory'),
  [BlockType.MINING_LAMP_BELT]: gear(BlockType.MINING_LAMP_BELT, 'Mining Lamp Belt', '#6b4a2a', 'accessory'),
  [BlockType.TOOL_BELT]: gear(BlockType.TOOL_BELT, 'Tool Belt with Pouches', '#7a5129', 'accessory'),
  [BlockType.QUIVER]: gear(BlockType.QUIVER, 'Quiver', '#7a5129', 'accessory'),
  [BlockType.BACKPACK]: gear(BlockType.BACKPACK, 'Backpack', '#8a5a2e', 'accessory'),
  [BlockType.CLOTH]: item(BlockType.CLOTH, 'Cloth', '#d9d2bd'),
  [BlockType.FEATHER]: item(BlockType.FEATHER, 'Feather', '#e8eaf0'),
  [BlockType.RED_DYE]: item(BlockType.RED_DYE, 'Red Dye', '#c0303a'),
  [BlockType.BLUE_DYE]: item(BlockType.BLUE_DYE, 'Blue Dye', '#3457c4'),
  [BlockType.GREEN_DYE]: item(BlockType.GREEN_DYE, 'Green Dye', '#3a8a3f'),
  [BlockType.BLACK_DYE]: item(BlockType.BLACK_DYE, 'Black Dye', '#26262c'),
  [BlockType.FLOWER_BLUE]: {
    id: BlockType.FLOWER_BLUE,
    name: 'Cornflower',
    hardness: 0.1,
    solid: false,
    transparent: true,
    lightEmission: 0,
    dropId: BlockType.FLOWER_BLUE,
    dropCount: 1,
    category: 'decoration',
    colorHex: '#4f7df0',
    needsGround: true,
  },
  [BlockType.RED_CAPE]: gear(BlockType.RED_CAPE, 'Red Cape', '#8f2a30', 'accessory'),
  [BlockType.GLASSES]: gear(BlockType.GLASSES, 'Glasses', '#b9c4d6', 'accessory'),
  [BlockType.SCARF]: gear(BlockType.SCARF, 'Red Scarf', '#a8323a', 'accessory'),
  [BlockType.FEATHER_HAT]: gear(BlockType.FEATHER_HAT, 'Hat with Feather', '#4a4650', 'armor'),
  [BlockType.FLOWER_HAT]: gear(BlockType.FLOWER_HAT, 'Flower Hat', '#8a2f3c', 'armor'),
  [BlockType.EYEPATCH]: gear(BlockType.EYEPATCH, 'Eyepatch', '#222226', 'accessory'),
  [BlockType.BANDANA]: gear(BlockType.BANDANA, 'Bandana', '#27406e', 'armor'),
};

export function getBlockDef(id: BlockType): BlockDef {
  return BLOCK_DEFS[id] || BLOCK_DEFS[BlockType.AIR];
}

export function isPlaceable(id: BlockType): boolean {
  return id !== BlockType.AIR && BLOCK_DEFS[id] !== undefined && BLOCK_DEFS[id].placeable !== false;
}

export function getStackSize(id: BlockType): number {
  return getBlockDef(id).stackSize ?? 64;
}

export const TILE_SIZE = 16; // 16x16 pixels per tile

/** Atlas layout: rows 0-3 hold block/item ids 0-127 (32 per row), row 4 crack stages, row 5 background walls. */
const ATLAS_COLUMNS = 32;
export const CRACK_ROW = 4;
export const WALL_ROW = 5;
export const WALL_DIRT = 0;
export const WALL_STONE = 1;

/** Top-left pixel of a block or item texture in the atlas. */
export function atlasPos(id: BlockType): { sx: number; sy: number } {
  return {
    sx: (id % ATLAS_COLUMNS) * TILE_SIZE,
    sy: Math.floor(id / ATLAS_COLUMNS) * TILE_SIZE,
  };
}

let atlasCanvas: HTMLCanvasElement | null = null;
let crackCanvases: HTMLCanvasElement[] = [];

/**
 * Procedurally draws 16x16 pixel textures for all blocks into an offscreen atlas canvas.
 * Also generates crack overlays (0-9 stages).
 */
export function initTileAtlas(): HTMLCanvasElement {
  if (atlasCanvas) return atlasCanvas;

  const canvas = document.createElement('canvas');
  // 32 columns x 6 rows of 16x16 tiles (see the layout note above)
  canvas.width = ATLAS_COLUMNS * TILE_SIZE;
  canvas.height = (WALL_ROW + 1) * TILE_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not get 2d context for atlas');

  ctx.imageSmoothingEnabled = false;

  for (const def of Object.values(BLOCK_DEFS)) {
    const { sx, sy } = atlasPos(def.id);
    drawProceduralTexture(ctx, def.id, sx, sy);
  }

  // 10 crack stages
  for (let stage = 0; stage < 10; stage++) {
    drawCrackOverlay(ctx, stage, stage * TILE_SIZE, CRACK_ROW * TILE_SIZE);
  }

  // Darkened background walls shown behind caves and dug-out tunnels
  const wallY = WALL_ROW * TILE_SIZE;
  drawProceduralTexture(ctx, BlockType.DIRT, WALL_DIRT * TILE_SIZE, wallY);
  drawProceduralTexture(ctx, BlockType.STONE, WALL_STONE * TILE_SIZE, wallY);
  ctx.fillStyle = 'rgba(8, 6, 12, 0.6)';
  ctx.fillRect(0, wallY, 2 * TILE_SIZE, TILE_SIZE);

  atlasCanvas = canvas;
  return canvas;
}

export function getTileAtlas(): HTMLCanvasElement {
  return atlasCanvas || initTileAtlas();
}

/**
 * Procedurally paints an authentic 16x16 pixel texture for a block.
 */
function drawProceduralTexture(
  ctx: CanvasRenderingContext2D,
  id: BlockType,
  ox: number,
  oy: number
) {
  // Simple seeded pseudo-random for consistent pixel noise per block
  const rand = (seed: number) => {
    const x = Math.sin(seed * 9999 + id * 1337) * 10000;
    return x - Math.floor(x);
  };

  switch (id) {
    case BlockType.AIR:
      // Leave transparent
      break;

    case BlockType.DIRT: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 16 + y);
          let col = '#775233'; // base dirt
          if (r < 0.25) col = '#69462a'; // darker loam
          else if (r > 0.75) col = '#8a603c'; // lighter loam
          else if (r > 0.92) col = '#59391f'; // dark speckle
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.GRASS: {
      // Dirt base
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 16 + y);
          let col = '#775233';
          if (r < 0.25) col = '#69462a';
          else if (r > 0.75) col = '#8a603c';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      // Grass top with overhang roots
      const overhangs = [3, 4, 3, 5, 4, 3, 4, 5, 3, 4, 3, 5, 4, 3, 4, 3];
      for (let x = 0; x < 16; x++) {
        const h = overhangs[x];
        for (let y = 0; y < h; y++) {
          const r = rand(x * 7 + y * 13);
          let col = '#4fa328';
          if (y === 0) col = '#64c832'; // bright sunny top highlight
          else if (r < 0.3) col = '#3e841f';
          else if (r > 0.7) col = '#5cb82b';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.STONE: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 31 + y * 17);
          let col = '#6e7075';
          if (r < 0.2) col = '#5b5d61';
          else if (r < 0.35) col = '#505256';
          else if (r > 0.75) col = '#808288';
          else if (r > 0.9) col = '#94969c';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.COBBLESTONE: {
      // Stone mortar pattern
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 11 + y * 23);
          let col = '#626468';
          // cobble outlines
          const isEdge = (x % 5 === 0 && y % 4 !== 0) || (y % 4 === 0 && x % 5 !== 0);
          if (isEdge) {
            col = '#363738';
          } else if (r < 0.3) {
            col = '#4d4f52';
          } else if (r > 0.7) {
            col = '#7d7f85';
          }
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.SAND: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 19 + y * 29);
          let col = '#dbcb88';
          if (r < 0.2) col = '#cdba73';
          else if (r > 0.8) col = '#e9dc9d';
          else if (r > 0.95) col = '#bfab5d';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.WOOD_LOG: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          // Tree bark vertical grooves
          const r = rand(x * 7 + y * 43);
          let col = '#5a3d20';
          if (x === 0 || x === 15) col = '#3d2812';
          else if (x % 4 === 1) col = '#493016';
          else if (r < 0.3) col = '#4d3319';
          else if (r > 0.7) col = '#6e4c29';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.PLANKS: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const plankRow = Math.floor(y / 4);
          const isSeam = y % 4 === 3;
          let col = '#b88950';
          if (isSeam) {
            col = '#704f29';
          } else {
            const r = rand(x * 13 + y * 17);
            if (r < 0.25) col = '#a67843';
            else if (r > 0.75) col = '#c7995e';
            // nail dot
            if ((plankRow % 2 === 0 && x === 2) || (plankRow % 2 === 1 && x === 13)) {
              if (y % 4 === 1) col = '#543b1e';
            }
          }
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.LEAVES: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 37 + y * 53);
          if (r < 0.15) {
            // tiny see-through leaf gap
            continue;
          }
          let col = '#2d7a27';
          if (r < 0.35) col = '#1f591a';
          else if (r > 0.7) col = '#3e9c36';
          else if (r > 0.88) col = '#52b848';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.GLASS: {
      // Clear pane with crisp cyan frame & shine streaks
      ctx.fillStyle = 'rgba(195, 240, 255, 0.2)';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = '#a8e5f7';
      // Border
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      // Diagonal glint
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 3, oy + 3, 2, 1);
      ctx.fillRect(ox + 4, oy + 4, 3, 1);
      ctx.fillRect(ox + 9, oy + 9, 2, 1);
      ctx.fillRect(ox + 10, oy + 10, 3, 1);
      break;
    }

    case BlockType.BRICK: {
      ctx.fillStyle = '#944236';
      ctx.fillRect(ox, oy, 16, 16);
      // Mortar lines
      ctx.fillStyle = '#d5c4b8';
      ctx.fillRect(ox, oy + 3, 16, 1);
      ctx.fillRect(ox, oy + 7, 16, 1);
      ctx.fillRect(ox, oy + 11, 16, 1);
      ctx.fillRect(ox, oy + 15, 16, 1);
      // Vertical joints
      ctx.fillRect(ox + 7, oy, 1, 4);
      ctx.fillRect(ox + 15, oy, 1, 4);
      ctx.fillRect(ox + 3, oy + 4, 1, 4);
      ctx.fillRect(ox + 11, oy + 4, 1, 4);
      ctx.fillRect(ox + 7, oy + 8, 1, 4);
      ctx.fillRect(ox + 15, oy + 8, 1, 4);
      ctx.fillRect(ox + 3, oy + 12, 1, 4);
      ctx.fillRect(ox + 11, oy + 12, 1, 4);
      break;
    }

    case BlockType.COAL_ORE:
    case BlockType.IRON_ORE:
    case BlockType.GOLD_ORE:
    case BlockType.DIAMOND_ORE: {
      // Base stone first
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 31 + y * 17);
          let col = '#6e7075';
          if (r < 0.2) col = '#5b5d61';
          else if (r > 0.75) col = '#808288';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      // Ore specs
      let oreMain = '#222222';
      let oreHi = '#444444';
      if (id === BlockType.IRON_ORE) {
        oreMain = '#d69e7b';
        oreHi = '#eed0be';
      } else if (id === BlockType.GOLD_ORE) {
        oreMain = '#f6c32c';
        oreHi = '#fff199';
      } else if (id === BlockType.DIAMOND_ORE) {
        oreMain = '#3ce1ff';
        oreHi = '#c6f7ff';
      }

      const oreSpots = [
        [3, 4], [4, 4], [4, 5],
        [8, 9], [9, 9], [9, 10], [10, 9],
        [12, 3], [13, 3], [13, 4],
        [6, 13], [7, 13], [7, 14],
      ];
      for (const [px, py] of oreSpots) {
        ctx.fillStyle = oreMain;
        ctx.fillRect(ox + px, oy + py, 1, 1);
      }
      // Highlights
      ctx.fillStyle = oreHi;
      ctx.fillRect(ox + 4, oy + 4, 1, 1);
      ctx.fillRect(ox + 9, oy + 9, 1, 1);
      ctx.fillRect(ox + 13, oy + 3, 1, 1);
      break;
    }

    case BlockType.WATER: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 13 + y * 27);
          let col = 'rgba(29, 87, 219, 0.72)';
          if (y === 0) col = 'rgba(82, 148, 255, 0.85)';
          else if (r > 0.8) col = 'rgba(48, 112, 237, 0.75)';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.TORCH: {
      // Transparent background
      // Stick
      ctx.fillStyle = '#654321';
      ctx.fillRect(ox + 7, oy + 7, 2, 8);
      // Ember base
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(ox + 7, oy + 6, 2, 2);
      // Flame
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(ox + 6, oy + 4, 4, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(ox + 7, oy + 3, 2, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 7, oy + 4, 1, 1);
      break;
    }

    case BlockType.BEDROCK: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 47 + y * 59);
          let col = '#151517';
          if (r < 0.25) col = '#0a0a0c';
          else if (r < 0.45) col = '#222226';
          else if (r > 0.8) col = '#38383e';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.FLOWER_RED: {
      // Stem
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(ox + 7, oy + 9, 2, 7);
      ctx.fillRect(ox + 6, oy + 11, 1, 2);
      ctx.fillRect(ox + 9, oy + 12, 1, 2);
      // Flower head
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(ox + 6, oy + 4, 4, 5);
      ctx.fillRect(ox + 5, oy + 5, 6, 3);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(ox + 7, oy + 5, 2, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ox + 7, oy + 6, 1, 1);
      break;
    }

    case BlockType.FLOWER_YELLOW: {
      // Stem
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(ox + 7, oy + 9, 2, 7);
      // Flower head
      ctx.fillStyle = '#eab308';
      ctx.fillRect(ox + 6, oy + 5, 4, 4);
      ctx.fillRect(ox + 5, oy + 6, 6, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 7, oy + 6, 2, 2);
      break;
    }

    case BlockType.CRAFTING_TABLE: {
      // Plank body
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 13 + y * 17);
          let col = y % 4 === 3 ? '#6b4423' : r < 0.3 ? '#9c6a36' : r > 0.75 ? '#b8854b' : '#a8763f';
          if (x === 0 || x === 15) col = '#5a3a1c';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      // Dark worktop with a grid
      ctx.fillStyle = '#5a3a1c';
      ctx.fillRect(ox, oy, 16, 4);
      ctx.fillStyle = '#7a5129';
      for (let x = 1; x < 16; x += 3) ctx.fillRect(ox + x, oy + 1, 2, 2);
      // Saw and hammer on the front
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(ox + 3, oy + 7, 5, 2);
      ctx.fillStyle = '#4a3016';
      ctx.fillRect(ox + 8, oy + 7, 2, 2);
      ctx.fillStyle = '#9a9a9a';
      ctx.fillRect(ox + 10, oy + 9, 4, 2);
      ctx.fillStyle = '#4a3016';
      ctx.fillRect(ox + 11, oy + 11, 2, 4);
      break;
    }

    case BlockType.FURNACE: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 11 + y * 23);
          let col = r < 0.3 ? '#5a5c60' : r > 0.7 ? '#808287' : '#6b6d71';
          if (x === 0 || y === 0 || x === 15 || y === 15) col = '#3f4043';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      // Fire opening
      ctx.fillStyle = '#1c1c1e';
      ctx.fillRect(ox + 4, oy + 8, 8, 6);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(ox + 5, oy + 11, 6, 3);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ox + 6, oy + 12, 2, 2);
      ctx.fillRect(ox + 9, oy + 12, 1, 2);
      // Chimney slot
      ctx.fillStyle = '#2a2b2d';
      ctx.fillRect(ox + 5, oy + 3, 6, 2);
      break;
    }

    case BlockType.LADDER: {
      ctx.fillStyle = '#7a4f26';
      ctx.fillRect(ox + 2, oy, 2, 16);
      ctx.fillRect(ox + 12, oy, 2, 16);
      ctx.fillStyle = '#a87440';
      ctx.fillRect(ox + 2, oy, 1, 16);
      ctx.fillRect(ox + 12, oy, 1, 16);
      for (let y = 2; y < 16; y += 4) {
        ctx.fillStyle = '#9b6b3a';
        ctx.fillRect(ox + 4, oy + y, 8, 2);
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(ox + 4, oy + y + 1, 8, 1);
      }
      break;
    }

    case BlockType.SAPLING: {
      ctx.fillStyle = '#6d4c2a';
      ctx.fillRect(ox + 7, oy + 9, 2, 7);
      const leaf = [
        [7, 3], [8, 3], [6, 4], [7, 4], [8, 4], [9, 4], [5, 5], [6, 5], [9, 5], [10, 5],
        [6, 6], [7, 6], [8, 6], [9, 6], [4, 7], [5, 7], [10, 7], [11, 7], [6, 8], [9, 8],
      ];
      for (const [x, y] of leaf) {
        ctx.fillStyle = rand(x * 7 + y) > 0.5 ? '#3e9c36' : '#2d7a27';
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
      break;
    }

    case BlockType.STONE_BRICKS: {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = rand(x * 31 + y * 17);
          const row = Math.floor(y / 8);
          const jointX = row === 0 ? 7 : 15;
          let col = r < 0.25 ? '#6a6c70' : r > 0.8 ? '#8d8f94' : '#7b7d82';
          if (y % 8 === 7 || x === jointX || (row === 1 && x === 0)) col = '#4a4b4e';
          else if (y % 8 === 0) col = '#9a9ca1';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    }

    case BlockType.LANTERN: {
      // Hook and chain
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(ox + 7, oy, 2, 3);
      // Cap
      ctx.fillStyle = '#52525b';
      ctx.fillRect(ox + 4, oy + 3, 8, 2);
      // Glass body with glowing core
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(ox + 4, oy + 5, 8, 9);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 5, oy + 6, 6, 7);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(ox + 6, oy + 7, 4, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 7, oy + 8, 2, 2);
      // Base
      ctx.fillStyle = '#52525b';
      ctx.fillRect(ox + 4, oy + 14, 8, 2);
      break;
    }

    case BlockType.IRON_BLOCK:
    case BlockType.GOLD_BLOCK:
    case BlockType.DIAMOND_BLOCK: {
      const [base, hi, lo] =
        id === BlockType.IRON_BLOCK
          ? ['#cfcfcf', '#f2f2f2', '#9a9a9a']
          : id === BlockType.GOLD_BLOCK
          ? ['#f5c542', '#fff2a8', '#c28a12']
          : ['#4fe0d2', '#c8fff8', '#1f9e94'];
      ctx.fillStyle = base;
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = hi;
      ctx.fillRect(ox, oy, 16, 1);
      ctx.fillRect(ox, oy, 1, 16);
      ctx.fillRect(ox + 3, oy + 3, 4, 1);
      ctx.fillStyle = lo;
      ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox + 15, oy, 1, 16);
      ctx.fillRect(ox + 2, oy + 7, 12, 1);
      ctx.fillRect(ox + 7, oy + 2, 1, 12);
      break;
    }

    case BlockType.STICK: {
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(ox + 3 + i, oy + 12 - i, 2, 2);
        ctx.fillStyle = '#a87440';
        ctx.fillRect(ox + 3 + i, oy + 12 - i, 1, 1);
      }
      break;
    }

    case BlockType.COAL: {
      const lump = [
        [6, 4, 4, 1], [5, 5, 7, 1], [4, 6, 8, 4], [5, 10, 7, 1], [6, 11, 5, 1],
      ];
      ctx.fillStyle = '#1f1f22';
      for (const [x, y, w, h] of lump) ctx.fillRect(ox + x, oy + y, w, h);
      ctx.fillStyle = '#4b4b52';
      ctx.fillRect(ox + 6, oy + 5, 2, 1);
      ctx.fillRect(ox + 5, oy + 7, 1, 2);
      ctx.fillRect(ox + 9, oy + 8, 1, 1);
      break;
    }

    case BlockType.IRON_INGOT:
    case BlockType.GOLD_INGOT: {
      const [base, hi, lo] =
        id === BlockType.IRON_INGOT ? ['#c9c9c9', '#f5f5f5', '#8d8d8d'] : ['#f2bf2e', '#fff3a6', '#b07a0c'];
      ctx.fillStyle = lo;
      ctx.fillRect(ox + 2, oy + 10, 12, 2);
      ctx.fillStyle = base;
      ctx.fillRect(ox + 3, oy + 6, 10, 4);
      ctx.fillRect(ox + 2, oy + 8, 12, 2);
      ctx.fillStyle = hi;
      ctx.fillRect(ox + 4, oy + 6, 8, 1);
      ctx.fillRect(ox + 4, oy + 7, 2, 1);
      break;
    }

    case BlockType.DIAMOND: {
      const rows: [number, number][] = [
        [3, 6], [4, 8], [5, 10], [6, 10], [7, 8], [8, 6], [9, 4], [10, 2],
      ];
      for (const [y, w] of rows) {
        ctx.fillStyle = '#22c3e6';
        ctx.fillRect(ox + 8 - w / 2, oy + y + 1, w, 1);
      }
      ctx.fillStyle = '#b5f6ff';
      ctx.fillRect(ox + 6, oy + 5, 2, 1);
      ctx.fillRect(ox + 5, oy + 6, 2, 1);
      ctx.fillStyle = '#0e7490';
      ctx.fillRect(ox + 9, oy + 8, 2, 1);
      break;
    }

    case BlockType.WOOD_PICKAXE:
    case BlockType.STONE_PICKAXE:
    case BlockType.IRON_PICKAXE:
    case BlockType.DIAMOND_PICKAXE:
    case BlockType.WOOD_AXE:
    case BlockType.STONE_AXE:
    case BlockType.IRON_AXE:
    case BlockType.DIAMOND_AXE: {
      const info = BLOCK_DEFS[id].tool!;
      drawToolTexture(ctx, ox, oy, info.kind, TOOL_COLORS[info.tier]);
      break;
    }

    case BlockType.APPLE: {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(ox + 4, oy + 6, 8, 8);
      ctx.fillRect(ox + 3, oy + 7, 10, 6);
      ctx.fillRect(ox + 5, oy + 14, 6, 1);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ox + 5, oy + 7, 3, 3);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(ox + 5, oy + 7, 1, 1);
      ctx.fillStyle = '#5a3a1c';
      ctx.fillRect(ox + 8, oy + 3, 1, 4);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(ox + 9, oy + 3, 3, 2);
      break;
    }

    case BlockType.FIBER: {
      ctx.fillStyle = '#6ea53a';
      ctx.fillRect(ox + 3, oy + 5, 1, 7);
      ctx.fillRect(ox + 5, oy + 4, 1, 8);
      ctx.fillRect(ox + 7, oy + 5, 1, 8);
      ctx.fillRect(ox + 9, oy + 4, 1, 8);
      ctx.fillRect(ox + 11, oy + 5, 1, 7);
      ctx.fillStyle = '#8fd14f';
      ctx.fillRect(ox + 5, oy + 4, 1, 2);
      ctx.fillRect(ox + 9, oy + 4, 1, 2);
      ctx.fillStyle = '#b07a44';
      ctx.fillRect(ox + 3, oy + 9, 10, 2);
      break;
    }

    case BlockType.LEATHER: {
      ctx.fillStyle = '#9b6836';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      ctx.fillStyle = '#b07a44';
      ctx.fillRect(ox + 3, oy + 3, 10, 1);
      ctx.fillRect(ox + 3, oy + 3, 1, 10);
      ctx.fillStyle = '#7a4a23';
      ctx.fillRect(ox + 12, oy + 3, 1, 10);
      ctx.fillRect(ox + 3, oy + 12, 10, 1);
      ctx.fillStyle = '#5a3a1c';
      ctx.fillRect(ox + 5, oy + 5, 1, 1);
      ctx.fillRect(ox + 10, oy + 5, 1, 1);
      ctx.fillRect(ox + 5, oy + 10, 1, 1);
      ctx.fillRect(ox + 10, oy + 10, 1, 1);
      break;
    }

    case BlockType.FLOWER_BLUE: {
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(ox + 7, oy + 8, 2, 8);
      ctx.fillRect(ox + 5, oy + 12, 2, 1);
      ctx.fillStyle = '#3457c4';
      ctx.fillRect(ox + 5, oy + 5, 6, 3);
      ctx.fillRect(ox + 6, oy + 3, 1, 2);
      ctx.fillRect(ox + 9, oy + 3, 1, 2);
      ctx.fillStyle = '#7ea6ff';
      ctx.fillRect(ox + 7, oy + 4, 2, 3);
      break;
    }

    case BlockType.CLOTH: {
      ctx.fillStyle = '#d9d2bd';
      ctx.fillRect(ox + 3, oy + 4, 10, 9);
      ctx.fillStyle = '#bdb49b';
      for (let y = 5; y < 13; y += 2) ctx.fillRect(ox + 3, oy + y, 10, 1);
      ctx.fillStyle = '#f2eddd';
      ctx.fillRect(ox + 3, oy + 4, 10, 1);
      break;
    }

    case BlockType.FEATHER: {
      for (let i = 0; i < 11; i++) {
        ctx.fillStyle = '#8b8f9c';
        ctx.fillRect(ox + 2 + i, oy + 13 - i, 1, 1);
        if (i > 3) {
          ctx.fillStyle = '#f1f3f8';
          ctx.fillRect(ox + 1 + i, oy + 12 - i, 2, 1);
          ctx.fillStyle = '#c9cdd8';
          ctx.fillRect(ox + 3 + i, oy + 13 - i, 1, 2);
        }
      }
      break;
    }

    case BlockType.RED_DYE:
    case BlockType.BLUE_DYE:
    case BlockType.GREEN_DYE:
    case BlockType.BLACK_DYE: {
      // A small pot filled with pigment
      ctx.fillStyle = BLOCK_DEFS[id].colorHex;
      ctx.fillRect(ox + 5, oy + 4, 6, 3);
      ctx.fillRect(ox + 4, oy + 5, 8, 2);
      ctx.fillStyle = '#a8765a';
      ctx.fillRect(ox + 3, oy + 7, 10, 2);
      ctx.fillStyle = '#8a5a43';
      ctx.fillRect(ox + 4, oy + 9, 8, 4);
      ctx.fillRect(ox + 5, oy + 13, 6, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(ox + 6, oy + 4, 2, 1);
      break;
    }

    case BlockType.LEATHER_CAP:
      drawHelmet(ctx, ox, oy, GEAR_PAL.leather);
      break;
    case BlockType.IRON_HELMET:
      drawHelmet(ctx, ox, oy, GEAR_PAL.iron);
      break;
    case BlockType.GOLD_HELMET:
      drawHelmet(ctx, ox, oy, GEAR_PAL.gold);
      break;
    case BlockType.DIAMOND_HELMET:
      drawHelmet(ctx, ox, oy, GEAR_PAL.diamond);
      break;

    case BlockType.LEATHER_TUNIC:
      drawChest(ctx, ox, oy, GEAR_PAL.leather);
      break;
    case BlockType.IRON_CHESTPLATE:
      drawChest(ctx, ox, oy, GEAR_PAL.iron);
      break;
    case BlockType.GOLD_CHESTPLATE:
      drawChest(ctx, ox, oy, GEAR_PAL.gold);
      break;
    case BlockType.DIAMOND_CHESTPLATE:
      drawChest(ctx, ox, oy, GEAR_PAL.diamond);
      break;

    case BlockType.LEATHER_GLOVES:
      drawGlove(ctx, ox, oy, GEAR_PAL.leather);
      break;
    case BlockType.IRON_GAUNTLETS:
      drawGlove(ctx, ox, oy, GEAR_PAL.iron);
      break;
    case BlockType.GOLD_GAUNTLETS:
      drawGlove(ctx, ox, oy, GEAR_PAL.gold);
      break;
    case BlockType.DIAMOND_GAUNTLETS:
      drawGlove(ctx, ox, oy, GEAR_PAL.diamond);
      break;

    case BlockType.LEATHER_BOOTS:
      drawBoot(ctx, ox, oy, GEAR_PAL.leather);
      break;
    case BlockType.IRON_BOOTS:
      drawBoot(ctx, ox, oy, GEAR_PAL.iron);
      break;
    case BlockType.GOLD_BOOTS:
      drawBoot(ctx, ox, oy, GEAR_PAL.gold);
      break;
    case BlockType.DIAMOND_BOOTS:
      drawBoot(ctx, ox, oy, GEAR_PAL.diamond);
      break;

    case BlockType.WOODEN_SHIELD:
      drawShield(ctx, ox, oy, GEAR_PAL.wood);
      break;
    case BlockType.IRON_SHIELD:
      drawShield(ctx, ox, oy, GEAR_PAL.iron);
      break;
    case BlockType.GOLD_SHIELD:
      drawShield(ctx, ox, oy, GEAR_PAL.gold);
      break;
    case BlockType.DIAMOND_SHIELD:
      drawShield(ctx, ox, oy, GEAR_PAL.diamond);
      break;

    case BlockType.MINER_HEADLAMP: {
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(ox + 2, oy + 6, 12, 3);
      ctx.fillStyle = '#d4d4d4';
      ctx.fillRect(ox + 6, oy + 3, 4, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 7, oy + 4, 2, 2);
      ctx.fillStyle = '#fff59a';
      ctx.fillRect(ox + 7, oy + 2, 2, 1);
      break;
    }

    case BlockType.RING: {
      ctx.fillStyle = '#ecb73a';
      ctx.fillRect(ox + 5, oy + 8, 6, 2);
      ctx.fillRect(ox + 5, oy + 12, 6, 2);
      ctx.fillRect(ox + 4, oy + 10, 2, 2);
      ctx.fillRect(ox + 10, oy + 10, 2, 2);
      ctx.fillStyle = '#5fd6e6';
      ctx.fillRect(ox + 7, oy + 4, 2, 3);
      ctx.fillStyle = '#c3f5fb';
      ctx.fillRect(ox + 7, oy + 4, 1, 1);
      break;
    }

    case BlockType.GOGGLES: {
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(ox + 2, oy + 7, 12, 2);
      ctx.fillStyle = '#7d7f85';
      ctx.fillRect(ox + 3, oy + 6, 4, 4);
      ctx.fillRect(ox + 9, oy + 6, 4, 4);
      ctx.fillStyle = '#5fd6e6';
      ctx.fillRect(ox + 4, oy + 7, 2, 2);
      ctx.fillRect(ox + 10, oy + 7, 2, 2);
      ctx.fillStyle = '#c3f5fb';
      ctx.fillRect(ox + 4, oy + 7, 1, 1);
      ctx.fillRect(ox + 10, oy + 7, 1, 1);
      break;
    }

    case BlockType.CROWN: {
      ctx.fillStyle = '#ecb73a';
      ctx.fillRect(ox + 3, oy + 8, 10, 4);
      ctx.fillRect(ox + 3, oy + 4, 2, 4);
      ctx.fillRect(ox + 7, oy + 3, 2, 5);
      ctx.fillRect(ox + 11, oy + 4, 2, 4);
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(ox + 3, oy + 8, 10, 1);
      ctx.fillStyle = '#e5557a';
      ctx.fillRect(ox + 7, oy + 9, 2, 2);
      ctx.fillStyle = '#5fd6e6';
      ctx.fillRect(ox + 4, oy + 9, 1, 1);
      ctx.fillRect(ox + 11, oy + 9, 1, 1);
      break;
    }

    case BlockType.NECKLACE: {
      ctx.fillStyle = '#ecb73a';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(ox + 5 + i, oy + 4 + i, 1, 1);
        ctx.fillRect(ox + 10 - i, oy + 4 + i, 1, 1);
      }
      ctx.fillStyle = '#5fd6e6';
      ctx.fillRect(ox + 7, oy + 8, 3, 3);
      ctx.fillStyle = '#c3f5fb';
      ctx.fillRect(ox + 7, oy + 8, 1, 1);
      break;
    }

    case BlockType.BLUE_CAPE:
      drawCape(ctx, ox, oy, '#3b5aa6', false);
      break;
    case BlockType.GREEN_CLOAK:
      drawCape(ctx, ox, oy, '#2f6b3a', true);
      break;
    case BlockType.BLACK_CLOAK:
      drawCape(ctx, ox, oy, '#2a2a30', true);
      break;

    case BlockType.MINING_LAMP_BELT: {
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(ox + 2, oy + 6, 12, 3);
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(ox + 7, oy + 6, 2, 3);
      ctx.fillStyle = '#d4d4d4';
      ctx.fillRect(ox + 7, oy + 10, 3, 3);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 8, oy + 11, 1, 1);
      break;
    }

    case BlockType.TOOL_BELT: {
      ctx.fillStyle = '#7a5129';
      ctx.fillRect(ox + 2, oy + 6, 12, 3);
      ctx.fillStyle = '#9b6836';
      ctx.fillRect(ox + 3, oy + 9, 3, 4);
      ctx.fillRect(ox + 10, oy + 9, 3, 4);
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(ox + 7, oy + 6, 2, 3);
      break;
    }

    case BlockType.QUIVER: {
      ctx.fillStyle = '#b0b0b0';
      ctx.fillRect(ox + 6, oy + 2, 1, 5);
      ctx.fillRect(ox + 8, oy + 2, 1, 5);
      ctx.fillRect(ox + 10, oy + 2, 1, 5);
      ctx.fillStyle = '#e5557a';
      ctx.fillRect(ox + 6, oy + 2, 1, 1);
      ctx.fillRect(ox + 8, oy + 2, 1, 1);
      ctx.fillRect(ox + 10, oy + 2, 1, 1);
      ctx.fillStyle = '#7a5129';
      ctx.fillRect(ox + 5, oy + 6, 6, 9);
      ctx.fillStyle = '#5a3a1c';
      ctx.fillRect(ox + 5, oy + 12, 6, 1);
      break;
    }

    case BlockType.BACKPACK: {
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(ox + 4, oy + 4, 8, 10);
      ctx.fillStyle = '#5a3a1c';
      ctx.fillRect(ox + 5, oy + 3, 1, 2);
      ctx.fillRect(ox + 10, oy + 3, 1, 2);
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(ox + 4, oy + 4, 8, 2);
      ctx.fillRect(ox + 4, oy + 9, 8, 2);
      ctx.fillStyle = '#9b6836';
      ctx.fillRect(ox + 6, oy + 11, 4, 3);
      break;
    }

  }
}

/** [main, highlight, dark] colors for each gear tier. */
const GEAR_PAL = {
  leather: ['#8a5a2e', '#b07a44', '#5a3a1c'] as [string, string, string],
  iron: ['#c2c6cd', '#eef1f5', '#898d94'] as [string, string, string],
  gold: ['#ecb73a', '#ffe08a', '#b07d10'] as [string, string, string],
  diamond: ['#5fd6e6', '#c3f5fb', '#2a9fb3'] as [string, string, string],
  wood: ['#9a6a39', '#c08a52', '#5f3f1f'] as [string, string, string],
};

function drawHelmet(ctx: CanvasRenderingContext2D, ox: number, oy: number, [m, l, d]: [string, string, string]) {
  ctx.fillStyle = m;
  ctx.fillRect(ox + 3, oy + 3, 10, 7);
  ctx.fillRect(ox + 2, oy + 5, 12, 5);
  ctx.fillStyle = l;
  ctx.fillRect(ox + 4, oy + 3, 5, 2);
  ctx.fillStyle = d;
  ctx.fillRect(ox + 3, oy + 9, 10, 2);
  ctx.fillStyle = m;
  ctx.fillRect(ox + 3, oy + 10, 2, 3);
  ctx.fillRect(ox + 11, oy + 10, 2, 3);
}

function drawChest(ctx: CanvasRenderingContext2D, ox: number, oy: number, [m, l, d]: [string, string, string]) {
  ctx.fillStyle = m;
  ctx.fillRect(ox + 3, oy + 3, 10, 11);
  ctx.fillRect(ox + 2, oy + 4, 12, 8);
  ctx.fillStyle = l;
  ctx.fillRect(ox + 2, oy + 4, 12, 2);
  ctx.fillStyle = d;
  ctx.fillRect(ox + 7, oy + 6, 2, 7);
  ctx.fillRect(ox + 3, oy + 12, 10, 2);
}

function drawGlove(ctx: CanvasRenderingContext2D, ox: number, oy: number, [m, l, d]: [string, string, string]) {
  ctx.fillStyle = d;
  ctx.fillRect(ox + 3, oy + 10, 10, 3);
  ctx.fillStyle = m;
  ctx.fillRect(ox + 4, oy + 4, 8, 7);
  ctx.fillRect(ox + 11, oy + 7, 2, 3);
  ctx.fillStyle = l;
  ctx.fillRect(ox + 4, oy + 4, 8, 2);
  ctx.fillStyle = d;
  ctx.fillRect(ox + 6, oy + 6, 1, 4);
  ctx.fillRect(ox + 9, oy + 6, 1, 4);
}

function drawBoot(ctx: CanvasRenderingContext2D, ox: number, oy: number, [m, l, d]: [string, string, string]) {
  ctx.fillStyle = m;
  ctx.fillRect(ox + 4, oy + 3, 6, 8);
  ctx.fillRect(ox + 4, oy + 10, 9, 3);
  ctx.fillStyle = l;
  ctx.fillRect(ox + 4, oy + 3, 6, 2);
  ctx.fillStyle = d;
  ctx.fillRect(ox + 4, oy + 13, 10, 2);
}

function drawShield(ctx: CanvasRenderingContext2D, ox: number, oy: number, [m, l, d]: [string, string, string]) {
  ctx.fillStyle = m;
  ctx.fillRect(ox + 3, oy + 2, 10, 8);
  ctx.fillRect(ox + 4, oy + 10, 8, 2);
  ctx.fillRect(ox + 5, oy + 12, 6, 2);
  ctx.fillRect(ox + 7, oy + 14, 2, 1);
  ctx.fillStyle = l;
  ctx.fillRect(ox + 3, oy + 2, 10, 1);
  ctx.fillRect(ox + 3, oy + 2, 1, 8);
  ctx.fillStyle = d;
  ctx.fillRect(ox + 7, oy + 6, 2, 2);
  ctx.fillStyle = l;
  ctx.fillRect(ox + 7, oy + 6, 1, 1);
}

function drawCape(ctx: CanvasRenderingContext2D, ox: number, oy: number, color: string, hood: boolean) {
  ctx.fillStyle = color;
  ctx.fillRect(ox + 4, oy + 4, 8, 2);
  ctx.fillRect(ox + 3, oy + 6, 10, 7);
  ctx.fillRect(ox + 4, oy + 13, 8, 2);
  if (hood) {
    ctx.fillRect(ox + 5, oy + 2, 6, 3);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(ox + 4, oy + 6, 1, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(ox + 8, oy + 6, 1, 9);
  ctx.fillRect(ox + 11, oy + 6, 1, 7);
}


/**
 * Draws mining crack overlays (stages 0 to 9) with authentic jagged fracture patterns.
 */
function drawCrackOverlay(
  ctx: CanvasRenderingContext2D,
  stage: number,
  ox: number,
  oy: number
) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  const density = (stage + 1) / 10;

  // Progressive fracture patterns
  if (stage >= 0) {
    ctx.fillRect(ox + 7, oy + 7, 2, 2);
  }
  if (stage >= 1) {
    ctx.fillRect(ox + 6, oy + 6, 4, 1);
    ctx.fillRect(ox + 7, oy + 9, 1, 2);
  }
  if (stage >= 2) {
    ctx.fillRect(ox + 4, oy + 5, 3, 1);
    ctx.fillRect(ox + 9, oy + 8, 3, 1);
    ctx.fillRect(ox + 8, oy + 11, 2, 2);
  }
  if (stage >= 3) {
    ctx.fillRect(ox + 3, oy + 4, 2, 1);
    ctx.fillRect(ox + 11, oy + 9, 2, 2);
    ctx.fillRect(ox + 5, oy + 10, 2, 1);
    ctx.fillRect(ox + 7, oy + 3, 1, 3);
  }
  if (stage >= 4) {
    ctx.fillRect(ox + 2, oy + 3, 2, 2);
    ctx.fillRect(ox + 12, oy + 11, 2, 2);
    ctx.fillRect(ox + 3, oy + 12, 3, 1);
    ctx.fillRect(ox + 10, oy + 4, 2, 2);
  }
  if (stage >= 5) {
    ctx.fillRect(ox + 5, oy + 2, 2, 3);
    ctx.fillRect(ox + 13, oy + 6, 2, 2);
    ctx.fillRect(ox + 8, oy + 13, 2, 2);
    ctx.fillRect(ox + 1, oy + 8, 3, 2);
  }
  if (stage >= 6) {
    ctx.fillRect(ox + 1, oy + 2, 2, 2);
    ctx.fillRect(ox + 13, oy + 2, 2, 2);
    ctx.fillRect(ox + 1, oy + 13, 3, 2);
    ctx.fillRect(ox + 12, oy + 13, 3, 2);
  }
  if (stage >= 7) {
    ctx.fillRect(ox + 5, oy + 8, 6, 2);
    ctx.fillRect(ox + 8, oy + 5, 2, 6);
  }
  if (stage >= 8) {
    ctx.fillRect(ox + 3, oy + 7, 10, 2);
    ctx.fillRect(ox + 7, oy + 2, 2, 12);
  }
  if (stage >= 9) {
    // Almost completely shattered
    for (let i = 0; i < 16; i += 2) {
      ctx.fillRect(ox + i, oy + (i % 5), 1, 3);
      ctx.fillRect(ox + (15 - i), oy + 12 - (i % 4), 1, 3);
    }
  }
}

/**
 * Draws a pickaxe or axe: a diagonal wooden handle with a head colored by tier.
 */
function drawToolTexture(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  kind: ToolKind,
  [main, hi]: [string, string]
) {
  // Handle, bottom-left to top-right
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(ox + 2 + i, oy + 13 - i, 2, 2);
    ctx.fillStyle = '#a87440';
    ctx.fillRect(ox + 2 + i, oy + 13 - i, 1, 1);
  }

  if (kind === 'pickaxe') {
    // Head crosses the top of the handle, with tips bending down
    for (let i = -4; i <= 4; i++) {
      ctx.fillStyle = main;
      ctx.fillRect(ox + 10 + i, oy + 4 + i, 2, 2);
      ctx.fillStyle = hi;
      ctx.fillRect(ox + 10 + i, oy + 4 + i, 1, 1);
    }
    ctx.fillStyle = main;
    ctx.fillRect(ox + 5, oy + 0, 2, 2);
    ctx.fillRect(ox + 14, oy + 9, 2, 2);
  } else {
    // Blade on the upper-left of the handle
    const blade: [number, number, number][] = [
      [1, 8, 3], [2, 7, 5], [3, 6, 6], [4, 6, 5], [5, 7, 3],
    ];
    for (const [y, x, w] of blade) {
      ctx.fillStyle = main;
      ctx.fillRect(ox + x, oy + y, w, 1);
    }
    ctx.fillStyle = hi;
    ctx.fillRect(ox + 7, oy + 2, 1, 3);
    ctx.fillRect(ox + 8, oy + 1, 2, 1);
  }
}
