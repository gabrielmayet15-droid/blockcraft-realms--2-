/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Multiplayer realms over the Firebase Realtime Database.
 *
 * A realm is a shared world identified by a short room code and stored under
 * `rooms/{code}`:
 *   meta    { seed, host, createdAt } — the seed everyone generates the world from
 *   players/{uid} { name, x, y, ... } — live presence, removed on disconnect
 *   tiles/{index} = blockId           — every block change players have made
 *   time = timeOfDay                  — the host's clock, so day/night stays in sync
 *
 * The world is generated deterministically from the seed on every client, so
 * only the *changes* to it have to travel over the network. Each player's own
 * block edits are published through World.onTileChanged; remote edits are
 * applied back into the world with events muted so they don't echo.
 */

import {
  ref,
  onChildAdded,
  onChildChanged,
  onChildRemoved,
  onValue,
  onDisconnect,
  set,
  update,
  remove,
  get,
  type Unsubscribe,
} from 'firebase/database';
import { db } from '../firebase';
import { ensureSignedIn } from '../account';
import { BlockType, EquipSlot } from '../types/game';
import { EQUIPMENT, EQUIP_SLOTS } from './equipment';
import type { World } from './world';

/** How often (ms) the local player's position is pushed to the realm. */
const PRESENCE_INTERVAL = 90;
/** How often (ms) the host pushes the shared clock. */
const TIME_INTERVAL = 4000;
/** A presence record older than this (ms) is treated as a stale/disconnected player. */
const STALE_AFTER = 12000;

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 4;

export interface RoomInfo {
  code: string;
  seed: number;
  isHost: boolean;
}

/** One other player in the realm, with smoothed render position. */
export interface RemotePlayer {
  uid: string;
  name: string;
  /** Latest networked position. */
  nx: number;
  ny: number;
  /** Interpolated render position (eased toward nx/ny each frame). */
  rx: number;
  ry: number;
  vx: number;
  facing: 'left' | 'right';
  onGround: boolean;
  health: number;
  heldBlock: BlockType;
  mining: boolean;
  isCreative: boolean;
  equipment: Partial<Record<EquipSlot, BlockType>>;
  updatedAt: number;
}

/** The local player's state, published to the realm each tick. */
export interface SelfState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  onGround: boolean;
  health: number;
  heldBlock: BlockType;
  mining: boolean;
  isCreative: boolean;
  equipment: Partial<Record<EquipSlot, BlockType>>;
}

/** Keeps only real gear worn in its proper slot from a networked record. */
function parseEquipment(value: unknown): Partial<Record<EquipSlot, BlockType>> {
  const out: Partial<Record<EquipSlot, BlockType>> = {};
  if (!value || typeof value !== 'object') return out;
  const record = value as Record<string, unknown>;
  for (const slot of EQUIP_SLOTS) {
    const id = record[slot];
    if (typeof id === 'number' && EQUIPMENT[id as BlockType]?.slot === slot) out[slot] = id as BlockType;
  }
  return out;
}

function randomCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

/** Normalizes user-typed codes (trims, uppercases, strips stray characters). */
export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
}

function roomRef(code: string, path = '') {
  return ref(db, `rooms/${code}${path}`);
}

/**
 * Creates a new realm with a unique code and the given seed, and returns it.
 * Throws if sign-in or the database write fails.
 */
export async function createRoom(seed: number): Promise<RoomInfo> {
  const user = await ensureSignedIn();
  if (!user) throw new Error('not-signed-in');

  // Try a few codes in case of a (very unlikely) collision.
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = randomCode();
    const snapshot = await get(roomRef(code, '/meta'));
    if (snapshot.exists()) continue;
    await set(roomRef(code, '/meta'), { seed, host: user.uid, createdAt: Date.now() });
    return { code, seed, isHost: true };
  }
  throw new Error('no-code');
}

/**
 * Looks up an existing realm by code and returns its seed. Throws 'not-found'
 * if there is no realm with that code.
 */
export async function joinRoom(code: string): Promise<RoomInfo> {
  const user = await ensureSignedIn();
  if (!user) throw new Error('not-signed-in');

  const snapshot = await get(roomRef(code, '/meta'));
  if (!snapshot.exists()) throw new Error('not-found');
  const meta = snapshot.val() as { seed?: number; host?: string };
  if (typeof meta.seed !== 'number') throw new Error('not-found');
  return { code, seed: meta.seed, isHost: meta.host === user.uid };
}

/** Turns a sign-in / join error into a short player-facing message. */
export function describeRoomError(err: unknown): string {
  const code = err instanceof Error ? err.message : '';
  switch (code) {
    case 'not-found':
      return "No realm with that code. Check the code and try again.";
    case 'not-signed-in':
      return 'Multiplayer needs sign-in, which is off right now. Enable Anonymous sign-in in Firebase.';
    case 'no-code':
      return "Couldn't create a realm. Please try again.";
    default:
      if (/permission[_ ]denied/i.test(String(code))) {
        return 'The database refused the realm. Publish the updated rules from database.rules.json.';
      }
      return 'Something went wrong with the realm. Please try again.';
  }
}

/**
 * A live connection to one realm: publishes the local player and block edits,
 * and tracks the other players and their block edits.
 */
export class MultiplayerSession {
  readonly code: string;
  readonly isHost: boolean;
  private readonly name: string;

  private uid = '';
  private world: World | null = null;
  private started = false;
  private stopped = false;

  /** Other players, keyed by uid. */
  readonly players = new Map<string, RemotePlayer>();
  /** Block edits received from the network, waiting to be applied to the world. */
  private incoming: { index: number; blockId: number }[] = [];

  private unsubscribers: Unsubscribe[] = [];
  private lastPresenceAt = 0;
  private lastTimeAt = 0;

  constructor(info: RoomInfo, name: string) {
    this.code = info.code;
    this.isHost = info.isHost;
    this.name = name;
  }

  /**
   * Joins the realm's live data: starts listening for players and block edits,
   * registers presence, and wires the world's tile-change hook to publish edits.
   */
  async start(world: World): Promise<void> {
    if (this.started) return;
    this.started = true;
    this.world = world;

    const user = await ensureSignedIn();
    if (!user || this.stopped) return;
    this.uid = user.uid;

    // Publish our own block edits automatically.
    world.onTileChanged = (index, blockId) => this.publishTile(index, blockId);

    const selfRef = roomRef(this.code, `/players/${this.uid}`);
    // Remove our presence if the tab closes or the connection drops.
    onDisconnect(selfRef).remove().catch(() => {});

    // Remote block edits (onChildAdded also replays every edit already in the realm).
    const tilesRef = roomRef(this.code, '/tiles');
    const onTile = (snap: { key: string | null; val: () => unknown }) => {
      const index = Number(snap.key);
      const blockId = snap.val();
      if (Number.isFinite(index) && typeof blockId === 'number') {
        this.incoming.push({ index, blockId });
      }
    };
    this.unsubscribers.push(onChildAdded(tilesRef, onTile));
    this.unsubscribers.push(onChildChanged(tilesRef, onTile));

    // Other players joining, moving and leaving.
    const playersRef = roomRef(this.code, '/players');
    this.unsubscribers.push(
      onChildAdded(playersRef, (snap) => this.upsertPlayer(snap.key, snap.val())),
      onChildChanged(playersRef, (snap) => this.upsertPlayer(snap.key, snap.val())),
      onChildRemoved(playersRef, (snap) => {
        if (snap.key) this.players.delete(snap.key);
      })
    );

    // Non-host clients follow the host's clock.
    if (!this.isHost) {
      const timeRef = roomRef(this.code, '/time');
      this.unsubscribers.push(
        onValue(timeRef, (snap) => {
          const t = snap.val();
          if (typeof t === 'number' && this.world) {
            this.world.timeOfDay = t;
            this.world.updateLighting();
          }
        })
      );
    }
  }

  private upsertPlayer(uid: string | null, value: unknown): void {
    if (!uid || uid === this.uid || !value || typeof value !== 'object') return;
    const v = value as Record<string, unknown>;
    if (typeof v.x !== 'number' || typeof v.y !== 'number') return;

    const existing = this.players.get(uid);
    const player: RemotePlayer = existing ?? {
      uid,
      name: '',
      nx: v.x,
      ny: v.y,
      rx: v.x,
      ry: v.y,
      vx: 0,
      facing: 'right',
      onGround: true,
      health: 20,
      heldBlock: BlockType.AIR,
      mining: false,
      isCreative: false,
      equipment: {},
      updatedAt: Date.now(),
    };

    player.name = typeof v.name === 'string' ? v.name : player.name;
    player.nx = v.x;
    player.ny = v.y;
    player.vx = typeof v.vx === 'number' ? v.vx : 0;
    player.facing = v.facing === 'left' ? 'left' : 'right';
    player.onGround = v.onGround !== 0 && v.onGround !== false;
    player.health = typeof v.health === 'number' ? v.health : 20;
    player.heldBlock = typeof v.heldBlock === 'number' ? v.heldBlock : BlockType.AIR;
    player.mining = v.mining === 1 || v.mining === true;
    player.isCreative = v.creative === 1 || v.creative === true;
    player.equipment = parseEquipment(v.equipment);
    player.updatedAt = Date.now();

    this.players.set(uid, player);
  }

  /** Eases each remote player toward its latest known position and drops stale ones. */
  update(dt: number): void {
    const now = Date.now();
    const ease = Math.min(1, 12 * dt);
    for (const [uid, p] of this.players) {
      if (now - p.updatedAt > STALE_AFTER) {
        this.players.delete(uid);
        continue;
      }
      // Snap instead of easing across very large jumps (respawns/teleports).
      if (Math.abs(p.nx - p.rx) > 6 || Math.abs(p.ny - p.ry) > 6) {
        p.rx = p.nx;
        p.ry = p.ny;
      } else {
        p.rx += (p.nx - p.rx) * ease;
        p.ry += (p.ny - p.ry) * ease;
      }
    }
  }

  /** Applies any block edits received from the network into the world. */
  applyIncoming(): void {
    if (!this.world || this.incoming.length === 0) return;
    const world = this.world;
    const batch = this.incoming;
    this.incoming = [];

    let changed = false;
    world.muteTileEvents = true; // don't re-publish edits that came from the network
    for (const { index, blockId } of batch) {
      const x = index % world.width;
      const y = Math.floor(index / world.width);
      if (world.setTile(x, y, blockId as BlockType, true, false)) changed = true;
    }
    world.muteTileEvents = false;
    if (changed) world.updateLighting();
  }

  /** Publishes the local player's state, throttled to PRESENCE_INTERVAL. */
  publishSelf(state: SelfState): void {
    if (!this.uid || this.stopped) return;
    const now = Date.now();
    if (now - this.lastPresenceAt < PRESENCE_INTERVAL) return;
    this.lastPresenceAt = now;

    update(roomRef(this.code, `/players/${this.uid}`), {
      name: this.name,
      x: round(state.x),
      y: round(state.y),
      vx: round(state.vx),
      vy: round(state.vy),
      facing: state.facing,
      onGround: state.onGround ? 1 : 0,
      health: state.health,
      heldBlock: state.heldBlock,
      mining: state.mining ? 1 : 0,
      creative: state.isCreative ? 1 : 0,
      equipment: state.equipment,
      t: now,
    }).catch(() => {});
  }

  /** Publishes one block edit to the realm. */
  private publishTile(index: number, blockId: number): void {
    if (this.stopped) return;
    set(roomRef(this.code, `/tiles/${index}`), blockId).catch(() => {});
  }

  /** Host only: publishes the shared clock, throttled to TIME_INTERVAL. */
  publishTime(timeOfDay: number): void {
    if (!this.isHost || this.stopped) return;
    const now = Date.now();
    if (now - this.lastTimeAt < TIME_INTERVAL) return;
    this.lastTimeAt = now;
    set(roomRef(this.code, '/time'), Math.round(timeOfDay)).catch(() => {});
  }

  /** Number of players in the realm, including the local one. */
  get playerCount(): number {
    return this.players.size + 1;
  }

  /** Leaves the realm: detaches listeners, removes presence and clears the hook. */
  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const un of this.unsubscribers) un();
    this.unsubscribers = [];
    if (this.world) this.world.onTileChanged = null;
    if (this.uid) remove(roomRef(this.code, `/players/${this.uid}`)).catch(() => {});
    this.players.clear();
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
