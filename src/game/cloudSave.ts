/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Cloud saves in the Firebase Realtime Database.
 *
 * Each player (guest or signed in, see account.ts) gets one save slot at
 * `saves/{uid}`. localStorage stays the primary, instant save; the cloud copy
 * is written after it and read back on startup, and whichever copy is newer
 * wins.
 *
 * The save is stored as a JSON string rather than as nested database nodes:
 * the Realtime Database turns objects with numeric keys (like
 * `modifiedTiles`) into arrays and drops null entries, which would corrupt
 * the save on the way back.
 */

import { ref, get, set } from 'firebase/database';
import { db } from '../firebase';
import { ensureSignedIn } from '../account';
import type { SavedGameData } from './saveLoad';

interface CloudSaveRecord {
  data: string;
  timestamp: number;
  seed: number;
}

/** Outcome of the most recent cloud read or write, shown to the player. */
export type CloudStatus =
  | { state: 'idle' }
  | { state: 'saved'; at: number }
  | { state: 'error'; message: string };

let status: CloudStatus = { state: 'idle' };
const statusListeners = new Set<(status: CloudStatus) => void>();

function setStatus(next: CloudStatus) {
  status = next;
  statusListeners.forEach((listener) => listener(status));
}

/** Calls back with the cloud save status now and whenever it changes. */
export function subscribeToCloudStatus(callback: (status: CloudStatus) => void): () => void {
  statusListeners.add(callback);
  callback(status);
  return () => statusListeners.delete(callback);
}

function describeCloudError(err: unknown): string {
  const text = String((err as { code?: string; message?: string })?.code ?? '') + ' ' + String((err as Error)?.message ?? err);
  if (/permission[_ ]denied/i.test(text)) {
    return 'The database refused the save. Publish the rules from database.rules.json in the Firebase console.';
  }
  if (/offline|network/i.test(text)) return "Can't reach the cloud right now. Your progress is still saved on this device.";
  return 'Cloud save failed. Your progress is still saved on this device.';
}

const NOT_SIGNED_IN =
  "Couldn't sign in, so saves stay on this device only. Turn on Anonymous sign-in in the Firebase console.";

function saveRef(uid: string) {
  return ref(db, `saves/${uid}`);
}

/** Writes the save to the cloud. Resolves to true on success; never throws. */
export async function saveGameToCloud(data: SavedGameData): Promise<boolean> {
  try {
    const user = await ensureSignedIn();
    if (!user) {
      setStatus({ state: 'error', message: NOT_SIGNED_IN });
      return false;
    }
    const record: CloudSaveRecord = {
      data: JSON.stringify(data),
      timestamp: data.timestamp,
      seed: data.seed,
    };
    await set(saveRef(user.uid), record);
    setStatus({ state: 'saved', at: Date.now() });
    return true;
  } catch (err) {
    console.warn('Failed to write cloud save:', err);
    setStatus({ state: 'error', message: describeCloudError(err) });
    return false;
  }
}

function isSaveData(value: unknown): value is SavedGameData {
  const v = value as SavedGameData | null;
  return !!v && typeof v === 'object' && !!v.world && !!v.player && typeof v.timestamp === 'number';
}

/** Turns an array-like value from the database back into a plain array. */
function toArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object') return Object.values(value) as T[];
  return [];
}

/**
 * Reads a cloud save record in either format:
 * - `{ data: "<json>", timestamp, seed }`, written by this game; or
 * - the save object stored directly as nested nodes (written by other copies
 *   of the game). The database may have turned `modifiedTiles` into an array
 *   or `inventory` into an object, so both are normalized back.
 */
export function parseCloudRecord(record: unknown): SavedGameData | null {
  const r = record as Partial<CloudSaveRecord> | null;
  if (typeof r?.data === 'string') {
    const data = JSON.parse(r.data);
    return isSaveData(data) ? data : null;
  }

  if (!isSaveData(record)) return null;
  const save = record as SavedGameData;
  const rawTiles = save.world.modifiedTiles as unknown;
  const modifiedTiles: Record<number, number> = {};
  if (rawTiles && typeof rawTiles === 'object') {
    for (const [key, blockId] of Object.entries(rawTiles)) {
      if (typeof blockId === 'number') modifiedTiles[Number(key)] = blockId;
    }
  }
  return {
    ...save,
    world: { ...save.world, modifiedTiles },
    player: { ...save.player, inventory: toArray(save.player.inventory) },
  };
}

/** Reads the player's cloud save, or null if there is none or it can't be reached. Never throws. */
export async function loadGameFromCloud(): Promise<SavedGameData | null> {
  try {
    const user = await ensureSignedIn();
    if (!user) {
      setStatus({ state: 'error', message: NOT_SIGNED_IN });
      return null;
    }
    const snapshot = await get(saveRef(user.uid));
    if (!snapshot.exists()) return null;
    return parseCloudRecord(snapshot.val());
  } catch (err) {
    console.warn('Failed to read cloud save:', err);
    setStatus({ state: 'error', message: describeCloudError(err) });
    return null;
  }
}
