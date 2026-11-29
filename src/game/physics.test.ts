/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAABB, isTileWithinReach } from './physics';
import { PlayerState, BlockType } from '../types/game';

test('checkAABB correctly detects overlapping boxes', () => {
  // Overlapping
  assert.equal(checkAABB(0, 0, 1, 1, 0.5, 0.5, 1, 1), true);
  // Touching edge (not strictly intersecting)
  assert.equal(checkAABB(0, 0, 1, 1, 1, 0, 1, 1), false);
  // Completely separate
  assert.equal(checkAABB(0, 0, 1, 1, 5, 5, 1, 1), false);
});

test('isTileWithinReach correctly gates distance limit', () => {
  const dummyPlayer: PlayerState = {
    x: 10,
    y: 10,
    vx: 0,
    vy: 0,
    width: 0.8,
    height: 1.8,
    onGround: true,
    inWater: false,
    facing: 'right',
    miningProgress: 0,
    miningTile: null,
    miningTimer: 0,
    health: 20,
    isCreative: false,
    isFlying: false,
    inventory: [],
    selectedHotbarIndex: 0,
    equipment: {},
  };

  // Nearby block (dx=1, dy=0)
  assert.equal(isTileWithinReach(dummyPlayer, 11, 10), true);
  // Block within 5 tiles
  assert.equal(isTileWithinReach(dummyPlayer, 13, 11), true);
  // Block far away (dx=10)
  assert.equal(isTileWithinReach(dummyPlayer, 22, 10), false);
});
