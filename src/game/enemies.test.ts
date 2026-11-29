/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { BlockType, PlayerState } from '../types/game';
import { EnemyKind, EnemyManager, ENEMY_SPECS, PlayerHit, attackDamage, rollLoot } from './enemies';
import { ENEMY_FRAMES } from './spriteManifest';
import { World } from './world';

const KINDS = Object.keys(ENEMY_SPECS) as EnemyKind[];
const FLOOR = 60;

/** An empty world with a flat stone floor. */
function arena(): World {
  const world = new World(1);
  world.tiles.fill(BlockType.AIR);
  for (let x = 0; x < world.width; x++) {
    world.surfaceHeights[x] = FLOOR;
    for (let y = FLOOR; y < world.height; y++) world.tiles[y * world.width + x] = BlockType.STONE;
  }
  return world;
}

function hero(x: number, extra: Partial<PlayerState> = {}): PlayerState {
  return {
    x, y: FLOOR - 1.68, vx: 0, vy: 0, width: 0.72, height: 1.68, onGround: true, inWater: false,
    facing: 'right', miningProgress: 0, miningTile: null, miningTimer: 0, health: 20,
    isCreative: false, isFlying: false, inventory: [], selectedHotbarIndex: 0, equipment: {},
    ...extra,
  };
}

function simulate(manager: EnemyManager, world: World, player: PlayerState, seconds: number): PlayerHit[] {
  const hits: PlayerHit[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) hits.push(...manager.update(world, player, 1 / 60));
  return hits;
}

for (const kind of KINDS) {
  test(`${kind} approaches the player and lands an attack`, () => {
    const world = arena();
    const player = hero(100);
    const manager = new EnemyManager(() => 0.5);
    const spec = ENEMY_SPECS[kind];
    manager.spawn(kind, 106, FLOOR - spec.height - 0.01);
    const hits = simulate(manager, world, player, 12);
    assert.ok(hits.length > 0, `${kind} never hit`);
    assert.ok(hits.every((h) => h.damage > 0));
  });

  test(`${kind} has frames for every animation`, () => {
    for (const anim of ['idle', 'walk', 'attack', 'hurt', 'death'] as const) {
      assert.ok(ENEMY_FRAMES[kind][anim].length > 0, `${kind} ${anim}`);
    }
  });
}

test('creative players are left alone', () => {
  const manager = new EnemyManager(() => 0.5);
  manager.spawn('goblin', 103, FLOOR - 1.31);
  assert.equal(simulate(manager, arena(), hero(100, { isCreative: true }), 8).length, 0);
});

test('a wall blocks both sight and attacks', () => {
  const world = arena();
  for (let y = FLOOR - 8; y < FLOOR; y++) world.tiles[y * world.width + 102] = BlockType.STONE;
  const player = hero(100);
  for (let y = FLOOR - 8; y < FLOOR; y++) world.modifiedTiles[y * world.width + 102] = BlockType.STONE;
  const manager = new EnemyManager(() => 0.5);
  const enemy = manager.spawn('skeleton', 103.2, FLOOR - 1.61);
  assert.equal(manager.canReach(world, player, enemy), false);
  assert.equal(simulate(manager, world, player, 6).length, 0);
});

test('monsters pass wild trees but not logs the player placed', () => {
  for (const placed of [false, true]) {
    const world = arena();
    for (let y = FLOOR - 8; y < FLOOR; y++) {
      world.tiles[y * world.width + 103] = BlockType.WOOD_LOG;
      if (placed) world.modifiedTiles[y * world.width + 103] = BlockType.WOOD_LOG;
    }
    const manager = new EnemyManager(() => 0.1);
    manager.spawn('goblin', 106, FLOOR - 1.31);
    assert.equal(simulate(manager, world, hero(100), 10).length > 0, !placed);
  }
});

test('damage kills a monster, drops loot once and then removes it', () => {
  const world = arena();
  const manager = new EnemyManager(() => 0);
  const enemy = manager.spawn('goblin', 102, FLOOR - 1.31);
  assert.equal(manager.damage(enemy, 4, 100), null);
  assert.equal(enemy.anim, 'hurt');
  const death = manager.damage(enemy, 100, 100);
  assert.ok(death && death.loot.length > 0);
  assert.equal(manager.damage(enemy, 100, 100), null);
  assert.equal(manager.enemyAt(enemy.x + 0.3, enemy.y + 0.5), null);
  simulate(manager, world, hero(100), 2);
  assert.equal(manager.enemies.includes(enemy), false);
});

test('better tools hit harder and loot stays within its limits', () => {
  assert.equal(attackDamage(undefined), 2);
  assert.ok(attackDamage({ kind: 'pickaxe', tier: 4, durability: 1 }) > attackDamage({ kind: 'pickaxe', tier: 1, durability: 1 }));
  for (const kind of KINDS) {
    for (const [id, count] of rollLoot(kind, () => 0.999)) {
      const rule = ENEMY_SPECS[kind].drops.find((d) => d.id === id)!;
      assert.ok(count >= rule.min && count <= rule.max);
    }
  }
});

for (const [label, time] of [['day', 6000], ['night', 18000]] as const) {
  test(`in a generated world, monsters find a standing player by ${label}`, () => {
    let reached = 0;
    for (const seed of [123456, 222222, 987654]) {
      const world = new World(seed);
      world.generate();
      world.timeOfDay = time;
      let state = seed;
      const manager = new EnemyManager(() => ((state = (state * 16807) % 2147483647) / 2147483647));
      const player = hero(world.spawnX);
      player.y = world.surfaceHeights[world.spawnX] - player.height;
      if (simulate(manager, world, player, 240).length > 0) reached++;
    }
    assert.ok(reached >= 2, `only reached the player in ${reached} of 3 worlds`);
  });
}

test('nothing spawns during the opening grace period, monsters appear at night after it', () => {
  const world = arena();
  world.timeOfDay = 18000;
  let seed = 7;
  const manager = new EnemyManager(() => ((seed = (seed * 16807) % 2147483647) / 2147483647));
  const player = hero(128);
  simulate(manager, world, player, 30);
  assert.equal(manager.enemies.length, 0);
  simulate(manager, world, player, 30);
  assert.ok(manager.enemies.length > 0);
});
