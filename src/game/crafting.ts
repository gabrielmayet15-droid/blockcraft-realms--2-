/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockType, CraftingRecipe, CraftingStation, InventorySlot } from '../types/game';
import { getBlockDef, getStackSize } from './blocks';

export const RECIPES: CraftingRecipe[] = [
  // Hand crafting
  {
    id: 'planks',
    name: 'Oak Planks',
    inputs: [{ blockId: BlockType.WOOD_LOG, count: 1 }],
    output: { blockId: BlockType.PLANKS, count: 4 },
    description: 'Split a log into planks.',
  },
  {
    id: 'sticks',
    name: 'Sticks',
    inputs: [{ blockId: BlockType.PLANKS, count: 2 }],
    output: { blockId: BlockType.STICK, count: 4 },
    description: 'Handles for tools, torches and ladders.',
  },
  {
    id: 'crafting_table',
    name: 'Crafting Table',
    inputs: [{ blockId: BlockType.PLANKS, count: 4 }],
    output: { blockId: BlockType.CRAFTING_TABLE, count: 1 },
    description: 'Place it to unlock tools and building recipes.',
  },
  {
    id: 'torches',
    name: 'Torches',
    inputs: [{ blockId: BlockType.STICK, count: 1 }, { blockId: BlockType.COAL, count: 1 }],
    output: { blockId: BlockType.TORCH, count: 4 },
    description: 'Light up caves and keep the dark at bay.',
  },
  {
    id: 'ladder',
    name: 'Ladder',
    inputs: [{ blockId: BlockType.STICK, count: 4 }],
    output: { blockId: BlockType.LADDER, count: 3 },
    description: 'Climb up and down shafts.',
  },
  // Cloth and dyes for capes, cloaks and hats
  {
    id: 'cloth',
    name: 'Cloth',
    inputs: [{ blockId: BlockType.FIBER, count: 2 }],
    output: { blockId: BlockType.CLOTH, count: 1 },
    description: 'Weave plant fiber (from grass and leaves) into cloth.',
  },
  {
    id: 'red_dye',
    name: 'Red Dye',
    inputs: [{ blockId: BlockType.FLOWER_RED, count: 1 }],
    output: { blockId: BlockType.RED_DYE, count: 2 },
    description: 'Crush a red rose.',
  },
  {
    id: 'blue_dye',
    name: 'Blue Dye',
    inputs: [{ blockId: BlockType.FLOWER_BLUE, count: 1 }],
    output: { blockId: BlockType.BLUE_DYE, count: 2 },
    description: 'Crush a cornflower.',
  },
  {
    id: 'black_dye',
    name: 'Black Dye',
    inputs: [{ blockId: BlockType.COAL, count: 1 }],
    output: { blockId: BlockType.BLACK_DYE, count: 2 },
    description: 'Grind coal into pigment.',
  },
  // Crafting table
  {
    id: 'wood_pickaxe',
    name: 'Wooden Pickaxe',
    inputs: [{ blockId: BlockType.PLANKS, count: 3 }, { blockId: BlockType.STICK, count: 2 }],
    output: { blockId: BlockType.WOOD_PICKAXE, count: 1 },
    description: 'Mines stone and coal.',
    station: 'table',
  },
  {
    id: 'wood_axe',
    name: 'Wooden Axe',
    inputs: [{ blockId: BlockType.PLANKS, count: 3 }, { blockId: BlockType.STICK, count: 2 }],
    output: { blockId: BlockType.WOOD_AXE, count: 1 },
    description: 'Chops wood faster.',
    station: 'table',
  },
  {
    id: 'stone_pickaxe',
    name: 'Stone Pickaxe',
    inputs: [{ blockId: BlockType.COBBLESTONE, count: 3 }, { blockId: BlockType.STICK, count: 2 }],
    output: { blockId: BlockType.STONE_PICKAXE, count: 1 },
    description: 'Mines iron ore.',
    station: 'table',
  },
  {
    id: 'stone_axe',
    name: 'Stone Axe',
    inputs: [{ blockId: BlockType.COBBLESTONE, count: 3 }, { blockId: BlockType.STICK, count: 2 }],
    output: { blockId: BlockType.STONE_AXE, count: 1 },
    description: 'Chops wood faster.',
    station: 'table',
  },
  {
    id: 'iron_pickaxe',
    name: 'Iron Pickaxe',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 3 }, { blockId: BlockType.STICK, count: 2 }],
    output: { blockId: BlockType.IRON_PICKAXE, count: 1 },
    description: 'Mines gold and diamonds.',
    station: 'table',
  },
  {
    id: 'iron_axe',
    name: 'Iron Axe',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 3 }, { blockId: BlockType.STICK, count: 2 }],
    output: { blockId: BlockType.IRON_AXE, count: 1 },
    description: 'Chops wood much faster.',
    station: 'table',
  },
  {
    id: 'diamond_pickaxe',
    name: 'Diamond Pickaxe',
    inputs: [{ blockId: BlockType.DIAMOND, count: 3 }, { blockId: BlockType.STICK, count: 2 }],
    output: { blockId: BlockType.DIAMOND_PICKAXE, count: 1 },
    description: 'The fastest, toughest pickaxe.',
    station: 'table',
  },
  {
    id: 'diamond_axe',
    name: 'Diamond Axe',
    inputs: [{ blockId: BlockType.DIAMOND, count: 3 }, { blockId: BlockType.STICK, count: 2 }],
    output: { blockId: BlockType.DIAMOND_AXE, count: 1 },
    description: 'The fastest, toughest axe.',
    station: 'table',
  },
  {
    id: 'furnace',
    name: 'Furnace',
    inputs: [{ blockId: BlockType.COBBLESTONE, count: 8 }],
    output: { blockId: BlockType.FURNACE, count: 1 },
    description: 'Place it to smelt ores, sand and stone.',
    station: 'table',
  },
  {
    id: 'stone_bricks',
    name: 'Stone Bricks',
    inputs: [{ blockId: BlockType.STONE, count: 4 }],
    output: { blockId: BlockType.STONE_BRICKS, count: 4 },
    description: 'Neat masonry for walls and floors.',
    station: 'table',
  },
  {
    id: 'bricks',
    name: 'Bricks',
    inputs: [{ blockId: BlockType.STONE, count: 2 }],
    output: { blockId: BlockType.BRICK, count: 2 },
    description: 'Decorative terracotta masonry.',
    station: 'table',
  },
  {
    id: 'lantern',
    name: 'Lantern',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 1 }, { blockId: BlockType.TORCH, count: 1 }],
    output: { blockId: BlockType.LANTERN, count: 1 },
    description: 'A brighter light than a torch.',
    station: 'table',
  },
  {
    id: 'iron_block',
    name: 'Block of Iron',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 9 }],
    output: { blockId: BlockType.IRON_BLOCK, count: 1 },
    description: 'Store iron as a shiny block.',
    station: 'table',
  },
  {
    id: 'gold_block',
    name: 'Block of Gold',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 9 }],
    output: { blockId: BlockType.GOLD_BLOCK, count: 1 },
    description: 'Store gold as a shiny block.',
    station: 'table',
  },
  {
    id: 'diamond_block',
    name: 'Block of Diamond',
    inputs: [{ blockId: BlockType.DIAMOND, count: 9 }],
    output: { blockId: BlockType.DIAMOND_BLOCK, count: 1 },
    description: 'Show off your riches.',
    station: 'table',
  },
  // Armor & equipment (crafting table)
  {
    id: 'leather',
    name: 'Leather',
    inputs: [{ blockId: BlockType.FIBER, count: 3 }],
    output: { blockId: BlockType.LEATHER, count: 1 },
    description: 'Weave plant fiber into tough leather.',
    station: 'table',
  },
  {
    id: 'leather_cap',
    name: 'Leather Cap',
    inputs: [{ blockId: BlockType.LEATHER, count: 4 }],
    output: { blockId: BlockType.LEATHER_CAP, count: 1 },
    description: 'Light head protection.',
    station: 'table',
  },
  {
    id: 'iron_helmet',
    name: 'Iron Helmet',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 4 }],
    output: { blockId: BlockType.IRON_HELMET, count: 1 },
    description: 'Sturdy head protection.',
    station: 'table',
  },
  {
    id: 'gold_helmet',
    name: 'Gold Helmet',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 4 }],
    output: { blockId: BlockType.GOLD_HELMET, count: 1 },
    description: 'A shining helmet.',
    station: 'table',
  },
  {
    id: 'diamond_helmet',
    name: 'Diamond Helmet',
    inputs: [{ blockId: BlockType.DIAMOND, count: 4 }],
    output: { blockId: BlockType.DIAMOND_HELMET, count: 1 },
    description: 'The toughest helmet.',
    station: 'table',
  },
  {
    id: 'leather_tunic',
    name: 'Leather Tunic',
    inputs: [{ blockId: BlockType.LEATHER, count: 6 }],
    output: { blockId: BlockType.LEATHER_TUNIC, count: 1 },
    description: 'Light body armor.',
    station: 'table',
  },
  {
    id: 'iron_chestplate',
    name: 'Iron Chestplate',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 6 }],
    output: { blockId: BlockType.IRON_CHESTPLATE, count: 1 },
    description: 'Strong body armor.',
    station: 'table',
  },
  {
    id: 'gold_chestplate',
    name: 'Gold Armor',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 6 }],
    output: { blockId: BlockType.GOLD_CHESTPLATE, count: 1 },
    description: 'A gleaming chestplate.',
    station: 'table',
  },
  {
    id: 'diamond_chestplate',
    name: 'Diamond Armor',
    inputs: [{ blockId: BlockType.DIAMOND, count: 6 }],
    output: { blockId: BlockType.DIAMOND_CHESTPLATE, count: 1 },
    description: 'The toughest body armor.',
    station: 'table',
  },
  {
    id: 'leather_gloves',
    name: 'Leather Gloves',
    inputs: [{ blockId: BlockType.LEATHER, count: 2 }],
    output: { blockId: BlockType.LEATHER_GLOVES, count: 1 },
    description: 'Simple hand protection.',
    station: 'table',
  },
  {
    id: 'iron_gauntlets',
    name: 'Iron Gauntlets',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 2 }],
    output: { blockId: BlockType.IRON_GAUNTLETS, count: 1 },
    description: 'Armored gauntlets.',
    station: 'table',
  },
  {
    id: 'gold_gauntlets',
    name: 'Gold Gauntlets',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 2 }],
    output: { blockId: BlockType.GOLD_GAUNTLETS, count: 1 },
    description: 'Golden gauntlets.',
    station: 'table',
  },
  {
    id: 'diamond_gauntlets',
    name: 'Diamond Gauntlets',
    inputs: [{ blockId: BlockType.DIAMOND, count: 2 }],
    output: { blockId: BlockType.DIAMOND_GAUNTLETS, count: 1 },
    description: 'Diamond gauntlets.',
    station: 'table',
  },
  {
    id: 'leather_boots',
    name: 'Leather Boots',
    inputs: [{ blockId: BlockType.LEATHER, count: 3 }],
    output: { blockId: BlockType.LEATHER_BOOTS, count: 1 },
    description: 'Soften your falls a little.',
    station: 'table',
  },
  {
    id: 'iron_boots',
    name: 'Iron Boots',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 3 }],
    output: { blockId: BlockType.IRON_BOOTS, count: 1 },
    description: 'Armored boots that cushion falls.',
    station: 'table',
  },
  {
    id: 'gold_boots',
    name: 'Gold Boots',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 3 }],
    output: { blockId: BlockType.GOLD_BOOTS, count: 1 },
    description: 'Golden boots.',
    station: 'table',
  },
  {
    id: 'diamond_boots',
    name: 'Diamond Boots',
    inputs: [{ blockId: BlockType.DIAMOND, count: 3 }],
    output: { blockId: BlockType.DIAMOND_BOOTS, count: 1 },
    description: 'Barely feel any fall.',
    station: 'table',
  },
  {
    id: 'wooden_shield',
    name: 'Wooden Round Shield',
    inputs: [{ blockId: BlockType.PLANKS, count: 6 }, { blockId: BlockType.IRON_INGOT, count: 1 }],
    output: { blockId: BlockType.WOODEN_SHIELD, count: 1 },
    description: 'A simple round shield.',
    station: 'table',
  },
  {
    id: 'iron_shield',
    name: 'Iron Shield',
    inputs: [{ blockId: BlockType.IRON_INGOT, count: 5 }],
    output: { blockId: BlockType.IRON_SHIELD, count: 1 },
    description: 'A solid iron shield.',
    station: 'table',
  },
  {
    id: 'gold_shield',
    name: 'Gold Shield',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 5 }],
    output: { blockId: BlockType.GOLD_SHIELD, count: 1 },
    description: 'A gilded shield.',
    station: 'table',
  },
  {
    id: 'diamond_shield',
    name: 'Diamond Shield',
    inputs: [{ blockId: BlockType.DIAMOND, count: 4 }],
    output: { blockId: BlockType.DIAMOND_SHIELD, count: 1 },
    description: 'A gleaming diamond shield.',
    station: 'table',
  },
  {
    id: 'miner_headlamp',
    name: 'Miner Headlamp',
    inputs: [
      { blockId: BlockType.IRON_INGOT, count: 2 },
      { blockId: BlockType.LEATHER, count: 1 },
      { blockId: BlockType.GLASS, count: 1 },
      { blockId: BlockType.TORCH, count: 1 },
    ],
    output: { blockId: BlockType.MINER_HEADLAMP, count: 1 },
    description: 'Lights your way, hands-free.',
    station: 'table',
  },
  {
    id: 'mining_lamp_belt',
    name: 'Mining Lamp Belt',
    inputs: [{ blockId: BlockType.LEATHER, count: 2 }, { blockId: BlockType.LANTERN, count: 1 }],
    output: { blockId: BlockType.MINING_LAMP_BELT, count: 1 },
    description: 'A belt lamp that lights the dark.',
    station: 'table',
  },
  {
    id: 'ring',
    name: 'Ring',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 2 }, { blockId: BlockType.DIAMOND, count: 1 }],
    output: { blockId: BlockType.RING, count: 1 },
    description: 'Heals you a little faster.',
    station: 'table',
  },
  {
    id: 'necklace',
    name: 'Necklace',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 3 }, { blockId: BlockType.DIAMOND, count: 1 }],
    output: { blockId: BlockType.NECKLACE, count: 1 },
    description: 'A protective amulet.',
    station: 'table',
  },
  {
    id: 'crown',
    name: 'Crown',
    inputs: [{ blockId: BlockType.GOLD_INGOT, count: 5 }, { blockId: BlockType.DIAMOND, count: 2 }],
    output: { blockId: BlockType.CROWN, count: 1 },
    description: 'For the ruler of the realm.',
    station: 'table',
  },
  {
    id: 'goggles',
    name: 'Goggles',
    inputs: [{ blockId: BlockType.GLASS, count: 2 }, { blockId: BlockType.LEATHER, count: 1 }, { blockId: BlockType.IRON_INGOT, count: 1 }],
    output: { blockId: BlockType.GOGGLES, count: 1 },
    description: 'A rugged explorer look.',
    station: 'table',
  },
  {
    id: 'tool_belt',
    name: 'Tool Belt with Pouches',
    inputs: [{ blockId: BlockType.LEATHER, count: 3 }, { blockId: BlockType.IRON_INGOT, count: 1 }],
    output: { blockId: BlockType.TOOL_BELT, count: 1 },
    description: 'Handy pouches for an adventurer.',
    station: 'table',
  },
  {
    id: 'quiver',
    name: 'Quiver',
    inputs: [
      { blockId: BlockType.LEATHER, count: 3 },
      { blockId: BlockType.STICK, count: 2 },
      { blockId: BlockType.FEATHER, count: 2 },
    ],
    output: { blockId: BlockType.QUIVER, count: 1 },
    description: 'Carry arrows in style.',
    station: 'table',
  },
  {
    id: 'backpack',
    name: 'Backpack',
    inputs: [{ blockId: BlockType.LEATHER, count: 6 }],
    output: { blockId: BlockType.BACKPACK, count: 1 },
    description: 'A roomy traveler pack.',
    station: 'table',
  },
  {
    id: 'blue_cape',
    name: 'Long Blue Cape',
    inputs: [{ blockId: BlockType.CLOTH, count: 4 }, { blockId: BlockType.BLUE_DYE, count: 1 }],
    output: { blockId: BlockType.BLUE_CAPE, count: 1 },
    description: 'A flowing blue cape.',
    station: 'table',
  },
  {
    id: 'green_cloak',
    name: 'Green Hooded Cloak',
    inputs: [{ blockId: BlockType.CLOTH, count: 4 }, { blockId: BlockType.GREEN_DYE, count: 1 }],
    output: { blockId: BlockType.GREEN_CLOAK, count: 1 },
    description: 'A hooded forest cloak.',
    station: 'table',
  },
  {
    id: 'black_cloak',
    name: 'Black Cloak',
    inputs: [{ blockId: BlockType.CLOTH, count: 4 }, { blockId: BlockType.BLACK_DYE, count: 1 }],
    output: { blockId: BlockType.BLACK_CLOAK, count: 1 },
    description: 'A cloak of shadows.',
    station: 'table',
  },
  {
    id: 'red_cape',
    name: 'Red Cape',
    inputs: [{ blockId: BlockType.CLOTH, count: 4 }, { blockId: BlockType.RED_DYE, count: 1 }],
    output: { blockId: BlockType.RED_CAPE, count: 1 },
    description: 'A bold crimson cape.',
    station: 'table',
  },
  {
    id: 'scarf',
    name: 'Red Scarf',
    inputs: [{ blockId: BlockType.CLOTH, count: 2 }, { blockId: BlockType.RED_DYE, count: 1 }],
    output: { blockId: BlockType.SCARF, count: 1 },
    description: 'A warm scarf that softens blows a little.',
    station: 'table',
  },
  {
    id: 'bandana',
    name: 'Bandana',
    inputs: [{ blockId: BlockType.CLOTH, count: 1 }, { blockId: BlockType.BLUE_DYE, count: 1 }],
    output: { blockId: BlockType.BANDANA, count: 1 },
    description: 'A tough knotted head wrap.',
    station: 'table',
  },
  {
    id: 'feather_hat',
    name: 'Hat with Feather',
    inputs: [
      { blockId: BlockType.LEATHER, count: 3 },
      { blockId: BlockType.BLACK_DYE, count: 1 },
      { blockId: BlockType.FEATHER, count: 1 },
    ],
    output: { blockId: BlockType.FEATHER_HAT, count: 1 },
    description: 'Light on your feet: softens falls.',
    station: 'table',
  },
  {
    id: 'flower_hat',
    name: 'Flower Hat',
    inputs: [
      { blockId: BlockType.CLOTH, count: 3 },
      { blockId: BlockType.RED_DYE, count: 1 },
      { blockId: BlockType.FLOWER_YELLOW, count: 1 },
    ],
    output: { blockId: BlockType.FLOWER_HAT, count: 1 },
    description: 'Cheerful: health returns faster.',
    station: 'table',
  },
  {
    id: 'glasses',
    name: 'Glasses',
    inputs: [{ blockId: BlockType.GLASS, count: 2 }, { blockId: BlockType.IRON_INGOT, count: 1 }],
    output: { blockId: BlockType.GLASSES, count: 1 },
    description: 'Round spectacles.',
    station: 'table',
  },
  {
    id: 'eyepatch',
    name: 'Eyepatch',
    inputs: [{ blockId: BlockType.LEATHER, count: 1 }, { blockId: BlockType.BLACK_DYE, count: 1 }],
    output: { blockId: BlockType.EYEPATCH, count: 1 },
    description: 'For the pirate at heart.',
    station: 'table',
  },
  // Furnace (coal is the fuel)
  {
    id: 'green_dye',
    name: 'Green Dye',
    inputs: [{ blockId: BlockType.SAPLING, count: 1 }],
    output: { blockId: BlockType.GREEN_DYE, count: 2 },
    description: 'Cook a sapling down into green pigment.',
    station: 'furnace',
  },
  {
    id: 'iron_ingot',
    name: 'Iron Ingots',
    inputs: [{ blockId: BlockType.IRON_ORE, count: 2 }, { blockId: BlockType.COAL, count: 1 }],
    output: { blockId: BlockType.IRON_INGOT, count: 2 },
    description: 'Smelt iron ore into ingots.',
    station: 'furnace',
  },
  {
    id: 'gold_ingot',
    name: 'Gold Ingots',
    inputs: [{ blockId: BlockType.GOLD_ORE, count: 2 }, { blockId: BlockType.COAL, count: 1 }],
    output: { blockId: BlockType.GOLD_INGOT, count: 2 },
    description: 'Smelt gold ore into ingots.',
    station: 'furnace',
  },
  {
    id: 'glass',
    name: 'Glass',
    inputs: [{ blockId: BlockType.SAND, count: 4 }, { blockId: BlockType.COAL, count: 1 }],
    output: { blockId: BlockType.GLASS, count: 4 },
    description: 'Melt sand into clear glass.',
    station: 'furnace',
  },
  {
    id: 'smooth_stone',
    name: 'Stone',
    inputs: [{ blockId: BlockType.COBBLESTONE, count: 4 }, { blockId: BlockType.COAL, count: 1 }],
    output: { blockId: BlockType.STONE, count: 4 },
    description: 'Bake cobblestone back into smooth stone.',
    station: 'furnace',
  },
  {
    id: 'charcoal',
    name: 'Charcoal',
    inputs: [{ blockId: BlockType.WOOD_LOG, count: 2 }],
    output: { blockId: BlockType.COAL, count: 1 },
    description: 'Burn logs into fuel when coal runs out.',
    station: 'furnace',
  },
  {
    id: 'coal_from_ore',
    name: 'Coal',
    inputs: [{ blockId: BlockType.COAL_ORE, count: 1 }],
    output: { blockId: BlockType.COAL, count: 2 },
    description: 'Extract coal from old coal ore blocks.',
    station: 'furnace',
  },
];

/**
 * Counts total quantity of a block ID across all inventory slots.
 */
export function countBlockInInventory(inventory: InventorySlot[], blockId: BlockType): number {
  let total = 0;
  for (const slot of inventory) {
    if (slot.blockId === blockId) {
      total += slot.count;
    }
  }
  return total;
}

/** True if the recipe needs no station or the needed station is nearby. */
export function hasStation(recipe: CraftingRecipe, nearbyStations: ReadonlySet<CraftingStation>): boolean {
  return !recipe.station || nearbyStations.has(recipe.station);
}

/**
 * Checks whether an inventory satisfies all input requirements of a recipe.
 * (Station requirements are checked separately with hasStation.)
 */
export function canCraft(inventory: InventorySlot[], recipe: CraftingRecipe): boolean {
  for (const input of recipe.inputs) {
    const available = countBlockInInventory(inventory, input.blockId);
    if (available < input.count) {
      return false;
    }
  }
  return true;
}

/**
 * Crafts the recipe: consumes inputs and adds output to inventory.
 * Returns true if successful, false otherwise.
 */
export function executeCraft(inventory: InventorySlot[], recipe: CraftingRecipe): boolean {
  if (!canCraft(inventory, recipe)) return false;

  // 1. Consume inputs
  for (const input of recipe.inputs) {
    let remainingToConsume = input.count;
    for (const slot of inventory) {
      if (slot.blockId === input.blockId && slot.count > 0) {
        const take = Math.min(slot.count, remainingToConsume);
        slot.count -= take;
        remainingToConsume -= take;
        if (slot.count === 0) {
          slot.blockId = BlockType.AIR;
        }
        if (remainingToConsume <= 0) break;
      }
    }
  }

  // 2. Add output block
  addItemToInventory(inventory, recipe.output.blockId, recipe.output.count);
  return true;
}

/**
 * Adds items to inventory, stacking into existing slots first (up to the
 * item's stack size) and then using empty slots. Tools don't stack and start
 * with full durability. Returns how many items didn't fit.
 */
export function addItemToInventory(
  inventory: InventorySlot[],
  blockId: BlockType,
  countToAdd: number
): number {
  const maxStack = getStackSize(blockId);
  const toolInfo = getBlockDef(blockId).tool;
  let remaining = countToAdd;

  // First pass: stack into existing slots with same blockId
  if (maxStack > 1) {
    for (const slot of inventory) {
      if (slot.blockId === blockId && slot.count > 0 && slot.count < maxStack) {
        const add = Math.min(maxStack - slot.count, remaining);
        slot.count += add;
        remaining -= add;
        if (remaining <= 0) return 0;
      }
    }
  }

  // Second pass: fill empty slots (BlockType.AIR or count === 0)
  for (const slot of inventory) {
    if (slot.blockId === BlockType.AIR || slot.count === 0) {
      const add = Math.min(maxStack, remaining);
      slot.blockId = blockId;
      slot.count = add;
      if (toolInfo) slot.durability = toolInfo.durability;
      else delete slot.durability;
      remaining -= add;
      if (remaining <= 0) return 0;
    }
  }

  return remaining; // unadded overflow if inventory is full
}

/**
 * Wears down the tool in a slot by one use. Returns true if the tool broke.
 */
export function damageTool(inventory: InventorySlot[], slotIndex: number): boolean {
  const slot = inventory[slotIndex];
  const toolInfo = slot ? getBlockDef(slot.blockId).tool : undefined;
  if (!slot || !toolInfo) return false;
  const remaining = (slot.durability ?? toolInfo.durability) - 1;
  if (remaining <= 0) {
    slot.blockId = BlockType.AIR;
    slot.count = 0;
    delete slot.durability;
    return true;
  }
  slot.durability = remaining;
  return false;
}

/**
 * Moves the item in slot `from` onto slot `to`: identical stackable items
 * merge, anything else swaps places.
 */
export function moveSlot(inventory: InventorySlot[], from: number, to: number): void {
  if (from === to || !inventory[from] || !inventory[to]) return;
  const a = inventory[from];
  const b = inventory[to];
  const maxStack = getStackSize(a.blockId);
  if (a.blockId === b.blockId && a.blockId !== BlockType.AIR && maxStack > 1 && b.count < maxStack) {
    const move = Math.min(a.count, maxStack - b.count);
    b.count += move;
    a.count -= move;
    if (a.count === 0) a.blockId = BlockType.AIR;
    return;
  }
  inventory[from] = b;
  inventory[to] = a;
}

/**
 * Consumes 1 item from the specified slot (e.g. when placing a block).
 */
export function consumeItemFromSlot(inventory: InventorySlot[], slotIndex: number): boolean {
  if (slotIndex < 0 || slotIndex >= inventory.length) return false;
  const slot = inventory[slotIndex];
  if (slot.count <= 0 || slot.blockId === BlockType.AIR) return false;

  slot.count--;
  if (slot.count === 0) {
    slot.blockId = BlockType.AIR;
    delete slot.durability;
  }
  return true;
}

/**
 * Initializes a standard 36-slot player inventory with initial survival starter kit.
 */
export function createInitialInventory(): InventorySlot[] {
  const inv: InventorySlot[] = [];
  for (let i = 0; i < 36; i++) {
    inv.push({ blockId: BlockType.AIR, count: 0 });
  }

  // Starter kit: enough to craft a first table and tools, plus light and food.
  inv[0] = { blockId: BlockType.WOOD_LOG, count: 8 };
  inv[1] = { blockId: BlockType.TORCH, count: 8 };
  inv[2] = { blockId: BlockType.APPLE, count: 3 };

  return inv;
}
