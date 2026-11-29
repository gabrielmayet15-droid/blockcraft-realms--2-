/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { BlockType } from '../types/game';
import {
  EQUIPMENT,
  isEquippable,
  slotOf,
  totalArmor,
  damageReduction,
  reduceDamage,
  fallReduction,
  wornLight,
  regenMultiplier,
} from './equipment';
import { getBlockDef } from './blocks';

test('equippable items are detected and know their slot', () => {
  assert.equal(isEquippable(BlockType.DIAMOND_CHESTPLATE), true);
  assert.equal(slotOf(BlockType.DIAMOND_CHESTPLATE), 'chest');
  assert.equal(slotOf(BlockType.IRON_BOOTS), 'boots');
  assert.equal(isEquippable(BlockType.DIRT), false);
  assert.equal(slotOf(BlockType.DIRT), undefined);
});

test('armor points add up and reduce damage, capped at 80%', () => {
  const full = {
    helmet: BlockType.DIAMOND_HELMET,
    chest: BlockType.DIAMOND_CHESTPLATE,
    gloves: BlockType.DIAMOND_GAUNTLETS,
    boots: BlockType.DIAMOND_BOOTS,
    shield: BlockType.DIAMOND_SHIELD,
    accessory: BlockType.NECKLACE,
  } as const;
  // 3 + 8 + 2 + 3 + 3 + 1 = 20 points -> 80% cap
  assert.equal(totalArmor(full), 20);
  assert.equal(damageReduction(full), 0.8);
  assert.equal(reduceDamage(10, full), 2);

  assert.equal(totalArmor({}), 0);
  assert.equal(reduceDamage(10, {}), 10);
});

test('boots soften falls, lamps light the player, rings speed regen', () => {
  assert.equal(fallReduction({ boots: BlockType.DIAMOND_BOOTS }), 4);
  assert.equal(fallReduction({ boots: BlockType.LEATHER_BOOTS }), 1);
  assert.equal(fallReduction({}), 0);

  assert.ok(wornLight({ accessory: BlockType.MINER_HEADLAMP }) > 0);
  assert.equal(wornLight({ accessory: BlockType.RING }), 0);

  assert.equal(regenMultiplier({ accessory: BlockType.RING }), 2);
  assert.equal(regenMultiplier({}), 1);
});

test('every equippable item has a non-stacking item definition', () => {
  for (const key of Object.keys(EQUIPMENT)) {
    const id = Number(key) as BlockType;
    const def = getBlockDef(id);
    assert.ok(def, `missing def for ${BlockType[id]}`);
    assert.equal(def.stackSize, 1, `${BlockType[id]} should not stack`);
    assert.equal(def.placeable, false, `${BlockType[id]} should not be placeable`);
  }
});
