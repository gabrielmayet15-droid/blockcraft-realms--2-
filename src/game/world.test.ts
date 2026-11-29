/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { World, WORLD_WIDTH, WORLD_HEIGHT } from './world';
import { BlockType } from '../types/game';

test('world generation produces valid bounds and bedrock base', () => {
  const world = new World(424242);
  world.generate();

  assert.equal(world.width, WORLD_WIDTH);
  assert.equal(world.height, WORLD_HEIGHT);

  // Bedrock layer at bottom
  assert.equal(world.getTile(0, WORLD_HEIGHT - 1), BlockType.BEDROCK);
  assert.equal(world.getTile(50, WORLD_HEIGHT - 1), BlockType.BEDROCK);
  assert.equal(world.getTile(100, WORLD_HEIGHT - 2), BlockType.BEDROCK);

  // Top sky is air
  assert.equal(world.getTile(world.spawnX, 0), BlockType.AIR);

  // Spawn position is valid
  assert.ok(world.spawnX >= 0 && world.spawnX < WORLD_WIDTH);
  assert.ok(world.spawnY >= 0 && world.spawnY < WORLD_HEIGHT);
});

test('world setTile records modified tile delta', () => {
  const world = new World(999);
  world.generate();

  const testX = 50;
  const testY = 20;
  const success = world.setTile(testX, testY, BlockType.BRICK, true);

  assert.equal(success, true);
  assert.equal(world.getTile(testX, testY), BlockType.BRICK);

  const idx = testY * world.width + testX;
  assert.equal(world.modifiedTiles[idx], BlockType.BRICK);
});

test('sand falls into the gap when the block below it is removed', () => {
  const world = new World(1);
  world.generate();
  const x = 10;
  // Clear a column section and stack sand above a gap
  for (let y = 5; y <= 12; y++) world.setTile(x, y, BlockType.AIR, true, false);
  world.setTile(x, 13, BlockType.STONE, true, false);
  world.setTile(x, 6, BlockType.SAND, true, false);
  world.settleColumn(x);
  assert.equal(world.getTile(x, 6), BlockType.AIR);
  assert.equal(world.getTile(x, 12), BlockType.SAND);
});

test('light sources and saplings are tracked when placed and loaded', () => {
  const world = new World(2);
  world.generate();
  world.setTile(20, 10, BlockType.LANTERN, true, false);
  world.setTile(21, 10, BlockType.SAPLING, true, false);
  assert.ok(world.torches.has(10 * world.width + 20));
  assert.ok(world.saplings.has(10 * world.width + 21));
  world.torches.clear();
  world.saplings.clear();
  world.rebuildTileIndexes();
  assert.ok(world.torches.has(10 * world.width + 20));
  assert.ok(world.saplings.has(10 * world.width + 21));
});

test('crafting stations are found within reach', () => {
  const world = new World(3);
  world.generate();
  world.setTile(50, 20, BlockType.CRAFTING_TABLE, true, false);
  assert.ok(world.findStationsNear(52, 20.5, 5).has('table'));
  assert.equal(world.findStationsNear(70, 20.5, 5).has('table'), false);
});

test('tile edits fire the multiplayer hook, and muting suppresses it', () => {
  const world = new World(7);
  world.generate();
  const events: Array<{ index: number; blockId: number }> = [];
  world.onTileChanged = (index, blockId) => events.push({ index, blockId });

  // A recorded edit fires the hook
  world.setTile(30, 30, BlockType.PLANKS, true, false);
  assert.equal(events.length, 1);
  assert.equal(events[0].index, 30 * world.width + 30);
  assert.equal(events[0].blockId, BlockType.PLANKS);

  // Applying a remote edit with events muted does not echo back
  world.muteTileEvents = true;
  world.setTile(31, 30, BlockType.STONE_BRICKS, true, false);
  world.muteTileEvents = false;
  assert.equal(events.length, 1);

  // Non-recorded edits never fire the hook
  world.setTile(32, 30, BlockType.GLASS, false, false);
  assert.equal(events.length, 1);
});

test('every natural world block, ore, flower, sand and water generates across seeds', () => {
  const requiredWorldBlocks: BlockType[] = [
    BlockType.GRASS,
    BlockType.DIRT,
    BlockType.STONE,
    BlockType.SAND,
    BlockType.WOOD_LOG,
    BlockType.LEAVES,
    BlockType.COAL_ORE,
    BlockType.IRON_ORE,
    BlockType.GOLD_ORE,
    BlockType.DIAMOND_ORE,
    BlockType.WATER,
    BlockType.BEDROCK,
    BlockType.FLOWER_RED,
    BlockType.FLOWER_YELLOW,
    BlockType.FLOWER_BLUE,
  ];

  for (let s = 1; s <= 15; s++) {
    const world = new World(s * 997);
    world.generate();
    const present = new Set<BlockType>();
    for (const t of world.tiles) present.add(t as BlockType);

    for (const block of requiredWorldBlocks) {
      assert.ok(present.has(block), `Seed ${s * 997} is missing ${BlockType[block]}`);
    }
  }
});
