/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { BlockType, InventorySlot } from '../types/game';
import {
  canCraft,
  executeCraft,
  addItemToInventory,
  consumeItemFromSlot,
  countBlockInInventory,
  RECIPES,
  damageTool,
  moveSlot,
  hasStation,
} from './crafting';
import { TOOL_DURABILITY, BLOCK_DEFS } from './blocks';
import { EQUIPMENT } from './equipment';
import { World } from './world';
import { ENEMY_SPECS } from './enemies';

test('inventory counting returns exact sum across slots', () => {
  const inv: InventorySlot[] = [
    { blockId: BlockType.WOOD_LOG, count: 5 },
    { blockId: BlockType.STONE, count: 10 },
    { blockId: BlockType.WOOD_LOG, count: 3 },
  ];
  assert.equal(countBlockInInventory(inv, BlockType.WOOD_LOG), 8);
  assert.equal(countBlockInInventory(inv, BlockType.STONE), 10);
  assert.equal(countBlockInInventory(inv, BlockType.DIRT), 0);
});

test('crafting recipe validation verifies input requirements', () => {
  const plankRecipe = RECIPES.find((r) => r.id === 'planks')!;
  assert.ok(plankRecipe);

  const invSufficient: InventorySlot[] = [
    { blockId: BlockType.WOOD_LOG, count: 2 },
  ];
  assert.equal(canCraft(invSufficient, plankRecipe), true);

  const invInsufficient: InventorySlot[] = [
    { blockId: BlockType.WOOD_LOG, count: 0 },
    { blockId: BlockType.DIRT, count: 10 },
  ];
  assert.equal(canCraft(invInsufficient, plankRecipe), false);
});

test('crafting execution consumes inputs and awards outputs', () => {
  const torchRecipe = RECIPES.find((r) => r.id === 'torches')!;
  assert.ok(torchRecipe);

  const inv: InventorySlot[] = [
    { blockId: BlockType.STICK, count: 2 },
    { blockId: BlockType.COAL, count: 1 },
    { blockId: BlockType.AIR, count: 0 },
  ];

  const success = executeCraft(inv, torchRecipe);
  assert.equal(success, true);
  // Consumed 1 stick and 1 coal
  assert.equal(countBlockInInventory(inv, BlockType.STICK), 1);
  assert.equal(countBlockInInventory(inv, BlockType.COAL), 0);
  // Produced 4 torches
  assert.equal(countBlockInInventory(inv, BlockType.TORCH), 4);
});

test('adding items stacks up to max 64 per slot', () => {
  const inv: InventorySlot[] = [
    { blockId: BlockType.COBBLESTONE, count: 60 },
    { blockId: BlockType.AIR, count: 0 },
  ];

  const overflow = addItemToInventory(inv, BlockType.COBBLESTONE, 10);
  assert.equal(overflow, 0);
  assert.equal(inv[0].count, 64);
  assert.equal(inv[1].blockId, BlockType.COBBLESTONE);
  assert.equal(inv[1].count, 6);
});

test('consumeItemFromSlot decrements count and clears to AIR when zero', () => {
  const inv: InventorySlot[] = [
    { blockId: BlockType.DIRT, count: 1 },
  ];

  const success = consumeItemFromSlot(inv, 0);
  assert.equal(success, true);
  assert.equal(inv[0].count, 0);
  assert.equal(inv[0].blockId, BlockType.AIR);
});

test('tools do not stack and start at full durability', () => {
  const inv: InventorySlot[] = [
    { blockId: BlockType.AIR, count: 0 },
    { blockId: BlockType.AIR, count: 0 },
  ];
  addItemToInventory(inv, BlockType.STONE_PICKAXE, 1);
  addItemToInventory(inv, BlockType.STONE_PICKAXE, 1);
  assert.equal(inv[0].count, 1);
  assert.equal(inv[1].count, 1);
  assert.equal(inv[0].durability, TOOL_DURABILITY[2]);
});

test('damageTool wears tools down and breaks them at zero', () => {
  const inv: InventorySlot[] = [{ blockId: BlockType.WOOD_PICKAXE, count: 1, durability: 2 }];
  assert.equal(damageTool(inv, 0), false);
  assert.equal(inv[0].durability, 1);
  assert.equal(damageTool(inv, 0), true);
  assert.equal(inv[0].blockId, BlockType.AIR);
});

test('moveSlot merges matching stacks and swaps everything else', () => {
  const inv: InventorySlot[] = [
    { blockId: BlockType.DIRT, count: 10 },
    { blockId: BlockType.DIRT, count: 60 },
    { blockId: BlockType.STONE, count: 5 },
  ];
  moveSlot(inv, 0, 1);
  assert.equal(inv[1].count, 64);
  assert.equal(inv[0].count, 6);
  moveSlot(inv, 0, 2);
  assert.equal(inv[0].blockId, BlockType.STONE);
  assert.equal(inv[2].blockId, BlockType.DIRT);
});

test('station recipes need the station nearby', () => {
  const pickaxe = RECIPES.find((r) => r.id === 'wood_pickaxe')!;
  const planks = RECIPES.find((r) => r.id === 'planks')!;
  assert.equal(hasStation(pickaxe, new Set()), false);
  assert.equal(hasStation(pickaxe, new Set(['table'])), true);
  assert.equal(hasStation(planks, new Set()), true);
});

test('every piece of equipment can be crafted starting from what the world provides', () => {
  // Start with what mining and harvesting natural blocks yields, then craft outwards
  const obtainable = new Set<BlockType>();
  for (const def of Object.values(BLOCK_DEFS)) {
    if (def.category !== 'natural' && def.category !== 'ores' && def.category !== 'decoration') continue;
    if (def.dropId !== null) obtainable.add(def.dropId);
    for (const extra of def.randomDrops ?? []) obtainable.add(extra.id);
  }
  // Crafted decorations don't count as found in the world
  for (const crafted of [BlockType.TORCH, BlockType.LANTERN, BlockType.LADDER]) obtainable.delete(crafted);

  let grew = true;
  while (grew) {
    grew = false;
    for (const recipe of RECIPES) {
      if (obtainable.has(recipe.output.blockId)) continue;
      if (recipe.inputs.every((input) => obtainable.has(input.blockId))) {
        obtainable.add(recipe.output.blockId);
        grew = true;
      }
    }
  }

  for (const key of Object.keys(EQUIPMENT)) {
    const id = Number(key) as BlockType;
    assert.ok(obtainable.has(id), `${BlockType[id]} cannot be crafted`);
  }
});

test('every recipe uses known items', () => {
  for (const recipe of RECIPES) {
    for (const input of recipe.inputs) assert.ok(BlockType[input.blockId], recipe.id);
    assert.ok(BlockType[recipe.output.blockId], recipe.id);
  }
});

test('every non-craftable block or item is findable in a generated world', () => {
  const craftable = new Set<BlockType>(RECIPES.map((r) => r.output.blockId));

  const world = new World(12345);
  world.generate();

  const findable = new Set<BlockType>();
  for (const t of world.tiles) {
    const id = t as BlockType;
    findable.add(id);
    const def = BLOCK_DEFS[id];
    if (def?.dropId !== null && def?.dropId !== undefined) findable.add(def.dropId);
    for (const extra of def?.randomDrops ?? []) findable.add(extra.id);
  }
  for (const spec of Object.values(ENEMY_SPECS)) {
    for (const d of spec.drops) findable.add(d.id);
  }

  for (const val of Object.values(BlockType)) {
    if (typeof val !== 'number') continue;
    if (craftable.has(val)) continue;
    assert.ok(findable.has(val), `${BlockType[val]} is neither craftable nor findable in the game`);
  }
});
