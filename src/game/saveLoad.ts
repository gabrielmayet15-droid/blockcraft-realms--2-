/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PlayerState, InventorySlot, BlockType, EquipSlot } from '../types/game';
import { World } from './world';
import { saveGameToCloud, loadGameFromCloud } from './cloudSave';

const SAVE_KEY = 'blockcraft_realms_save_v1';

export interface SavedGameData {
  version: number;
  seed: number;
  timestamp: number;
  player: {
    x: number;
    y: number;
    health: number;
    isCreative: boolean;
    isFlying: boolean;
    inventory: InventorySlot[];
    selectedHotbarIndex: number;
    equipment?: Partial<Record<EquipSlot, BlockType>>;
  };
  world: {
    timeOfDay: number;
    modifiedTiles: Record<number, number>;
  };
}

export function saveGame(world: World, player: PlayerState): boolean {
  try {
    const saveData: SavedGameData = {
      version: 1,
      seed: world.seed,
      timestamp: Date.now(),
      player: {
        x: player.x,
        y: player.y,
        health: player.health,
        isCreative: player.isCreative,
        isFlying: player.isFlying,
        inventory: player.inventory,
        selectedHotbarIndex: player.selectedHotbarIndex,
        equipment: player.equipment ?? {},
      },
      world: {
        timeOfDay: world.timeOfDay,
        modifiedTiles: world.modifiedTiles,
      },
    };

    // Back up to the cloud in the background; localStorage stays the instant save.
    void saveGameToCloud(saveData);

    const json = JSON.stringify(saveData);
    localStorage.setItem(SAVE_KEY, json);
    return true;
  } catch (err) {
    console.error('Failed to save game to localStorage:', err);
    return false;
  }
}

export function loadGame(): SavedGameData | null {
  try {
    const json = localStorage.getItem(SAVE_KEY);
    if (!json) return null;
    const data = JSON.parse(json) as SavedGameData;
    if (!data || !data.world || !data.player) return null;
    return data;
  } catch (err) {
    console.error('Failed to load game from localStorage:', err);
    return null;
  }
}

export function hasSavedGame(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch {
    return false;
  }
}

/** Overwrites the local save with the given data (e.g. a save downloaded from the cloud). */
export function storeLocalSave(data: SavedGameData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to store save locally:', err);
  }
}

/**
 * Reconciles the local save with the cloud save and returns the newer one.
 * A newer cloud save is copied into localStorage (so loadGame() returns it);
 * a newer local save is uploaded to the cloud.
 */
export async function syncSaveWithCloud(): Promise<SavedGameData | null> {
  const local = loadGame();
  const cloud = await loadGameFromCloud();

  if (cloud && (!local || cloud.timestamp > local.timestamp)) {
    storeLocalSave(cloud);
    return cloud;
  }

  if (local && (!cloud || local.timestamp > cloud.timestamp)) {
    void saveGameToCloud(local);
  }
  return local;
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (err) {
    console.error('Failed to clear saved game:', err);
  }
}

/**
 * Applies saved modifications to a generated world instance.
 */
export function applySaveToWorld(world: World, data: SavedGameData): void {
  world.timeOfDay = data.world.timeOfDay ?? 6000;
  world.modifiedTiles = data.world.modifiedTiles || {};

  // Apply delta modifications
  for (const [key, blockId] of Object.entries(world.modifiedTiles)) {
    const idx = Number(key);
    if (idx >= 0 && idx < world.tiles.length) {
      world.tiles[idx] = blockId as BlockType;
    }
  }

  world.rebuildTileIndexes();
  world.updateLighting();
}
