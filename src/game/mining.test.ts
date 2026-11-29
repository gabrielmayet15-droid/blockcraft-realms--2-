/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { BlockType } from '../types/game';
import { getBlockDef } from './blocks';
import { getMiningInfo, WRONG_TIER_PENALTY } from './mining';

const pick = (id: BlockType) => getBlockDef(id).tool;

test('stone needs a pickaxe to drop anything', () => {
  const stone = getBlockDef(BlockType.STONE);
  const byHand = getMiningInfo(stone);
  assert.equal(byHand.canHarvest, false);
  assert.equal(byHand.time, stone.hardness * WRONG_TIER_PENALTY);

  const withPick = getMiningInfo(stone, pick(BlockType.WOOD_PICKAXE));
  assert.equal(withPick.canHarvest, true);
  assert.equal(withPick.usesTool, true);
  assert.ok(withPick.time < stone.hardness);
});

test('ore tiers gate drops', () => {
  const iron = getBlockDef(BlockType.IRON_ORE);
  assert.equal(getMiningInfo(iron, pick(BlockType.WOOD_PICKAXE)).canHarvest, false);
  assert.equal(getMiningInfo(iron, pick(BlockType.STONE_PICKAXE)).canHarvest, true);
  const diamond = getBlockDef(BlockType.DIAMOND_ORE);
  assert.equal(getMiningInfo(diamond, pick(BlockType.STONE_PICKAXE)).canHarvest, false);
  assert.equal(getMiningInfo(diamond, pick(BlockType.IRON_PICKAXE)).canHarvest, true);
});

test('the wrong tool kind gives no speed bonus and takes no wear', () => {
  const log = getBlockDef(BlockType.WOOD_LOG);
  const withPick = getMiningInfo(log, pick(BlockType.DIAMOND_PICKAXE));
  assert.equal(withPick.usesTool, false);
  assert.equal(withPick.time, log.hardness);
  const withAxe = getMiningInfo(log, pick(BlockType.STONE_AXE));
  assert.equal(withAxe.usesTool, true);
  assert.ok(withAxe.time < log.hardness);
});
