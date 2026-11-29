/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { PlayerState, BlockType, Vector2D, InventorySlot, CraftingStation, BlockDef, EquipSlot } from '../types/game';
import { World } from '../game/world';
import { PhysicsController, InputState, isTileWithinReach, checkAABB, REACH_DISTANCE } from '../game/physics';
import { GameRenderer } from '../game/renderer';
import { getBlockDef, isPlaceable } from '../game/blocks';
import { getMiningInfo } from '../game/mining';
import { soundManager } from '../game/audio';
import { Enemy, EnemyManager, EnemyDeath, ENEMY_SPECS, ATTACK_COOLDOWN, attackDamage } from '../game/enemies';
import { createInitialInventory, addItemToInventory, consumeItemFromSlot, damageTool } from '../game/crafting';
import {
  getEquipment,
  totalArmor,
  reduceDamage,
  fallReduction,
  wornLight,
  regenMultiplier,
} from '../game/equipment';
import { saveGame, applySaveToWorld, SavedGameData } from '../game/saveLoad';
import { MultiplayerSession, RoomInfo } from '../game/multiplayer';
import { getAccountInfo } from '../account';
import { HUD } from './HUD';
import { InventoryCraftingModal } from './InventoryCraftingModal';
import { PauseMenu } from './PauseMenu';
import { TouchControls } from './TouchControls';

interface GameCanvasProps {
  seed: number;
  initialSaveData?: SavedGameData | null;
  /** When set, this world is a shared multiplayer realm. */
  room?: RoomInfo | null;
  onQuitToTitle: () => void;
  onNewWorld: () => void;
}

const MONSTERS_KEY = 'blockcraft_realms_monsters';

export const GameCanvas: React.FC<GameCanvasProps> = ({
  seed,
  initialSaveData,
  room,
  onQuitToTitle,
  onNewWorld,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Engine refs (Mutable, NO React re-renders on 60fps frame tick)
  const worldRef = useRef<World | null>(null);
  const playerRef = useRef<PlayerState | null>(null);
  const physicsRef = useRef<PhysicsController>(new PhysicsController());
  const rendererRef = useRef<GameRenderer>(new GameRenderer());
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    jumpPressedEdge: false,
    jumpReleasedEdge: false,
  });

  const mouseStateRef = useRef<{
    isLeftDown: boolean;
    isRightDown: boolean;
    screenX: number;
    screenY: number;
    hoveredTile: Vector2D | null;
  }>({
    isLeftDown: false,
    isRightDown: false,
    screenX: 0,
    screenY: 0,
    hoveredTile: null,
  });

  // UI state synchronized only when changed or throttled
  const [gameState, setGameState] = useState<'playing' | 'paused' | 'inventory'>('playing');
  const [hotbar, setHotbar] = useState<InventorySlot[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [playerCoords, setPlayerCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [timeOfDay, setTimeOfDay] = useState<number>(6000);
  const [fps, setFps] = useState<number>(60);
  const [showFps, setShowFps] = useState<boolean>(false);
  const [isCreative, setIsCreative] = useState<boolean>(false);
  const [isFlying, setIsFlying] = useState<boolean>(false);
  const [health, setHealth] = useState<number>(20);
  const [equipment, setEquipment] = useState<Partial<Record<EquipSlot, BlockType>>>({});
  const [armor, setArmor] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => soundManager.isEnabled());
  const [isTouchMineMode, setIsTouchMineMode] = useState<boolean>(true);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);
  const [nearbyStations, setNearbyStations] = useState<Set<CraftingStation>>(() => new Set());
  const [showDeathNotice, setShowDeathNotice] = useState<boolean>(false);
  const lastDamageAtRef = useRef<number>(0);
  const regenTimerRef = useRef<number>(0);

  // Monsters (single-player only; they aren't synced between realm players)
  const enemiesRef = useRef<EnemyManager>(new EnemyManager());
  const attackTimerRef = useRef<number>(0);
  const invulnerableRef = useRef<number>(0);
  const [monstersEnabled, setMonstersEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MONSTERS_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const monstersActive = monstersEnabled && !room;

  // Multiplayer session (null in single-player)
  const sessionRef = useRef<MultiplayerSession | null>(null);
  const [playerCount, setPlayerCount] = useState<number>(1);

  // Synchronize document.body.dataset.state for Ultra Mode verification
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Check touch capability & responsive screen width
  useEffect(() => {
    const checkTouch = () => {
      const hasTouch =
        typeof window !== 'undefined' &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 768);
      setIsTouchDevice(hasTouch);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  // Initialize or restore Game World and Player
  useEffect(() => {
    const world = new World(seed);
    world.generate();

    let initialInv = createInitialInventory();
    let initPlayerX = world.spawnX;
    let initPlayerY = world.spawnY;
    let initCreative = false;
    let initFlying = false;
    let initHotbarIdx = 0;
    let initHealth = 20;
    let initEquipment: Partial<Record<EquipSlot, BlockType>> = {};

    if (initialSaveData) {
      applySaveToWorld(world, initialSaveData);
      initPlayerX = initialSaveData.player.x;
      initPlayerY = initialSaveData.player.y;
      initialInv = initialSaveData.player.inventory;
      initCreative = initialSaveData.player.isCreative;
      initFlying = initialSaveData.player.isFlying;
      initHotbarIdx = initialSaveData.player.selectedHotbarIndex ?? 0;
      initHealth = initialSaveData.player.health ?? 20;
      initEquipment = initialSaveData.player.equipment ?? {};
    }

    const player: PlayerState = {
      x: initPlayerX,
      y: initPlayerY,
      vx: 0,
      vy: 0,
      width: 0.72,
      height: 1.68,
      onGround: false,
      inWater: false,
      facing: 'right',
      miningProgress: 0,
      miningTile: null,
      miningTimer: 0,
      health: initHealth,
      isCreative: initCreative,
      isFlying: initFlying,
      inventory: initialInv,
      selectedHotbarIndex: initHotbarIdx,
      equipment: initEquipment,
    };

    worldRef.current = world;
    playerRef.current = player;
    enemiesRef.current.clear();
    rendererRef.current.camera.x = player.x;
    rendererRef.current.camera.y = player.y;

    setHotbar([...player.inventory.slice(0, 9)]);
    setSelectedIndex(initHotbarIdx);
    setIsCreative(initCreative);
    setIsFlying(initFlying);
    setHealth(initHealth);
    setEquipment({ ...initEquipment });
    setArmor(totalArmor(initEquipment));
    setPlayerCoords({ x: player.x, y: player.y });
    setTimeOfDay(world.timeOfDay);
  }, [seed, initialSaveData]);

  // Join or leave the multiplayer realm alongside the world it belongs to
  useEffect(() => {
    const world = worldRef.current;
    if (!room || !world) return;

    const account = getAccountInfo();
    const name =
      account?.displayName?.trim() || `Guest ${account?.uid.slice(0, 4).toUpperCase() ?? '????'}`;
    const session = new MultiplayerSession(room, name);
    sessionRef.current = session;
    void session.start(world);

    const poll = window.setInterval(() => setPlayerCount(session.playerCount), 1000);
    return () => {
      window.clearInterval(poll);
      session.stop();
      if (sessionRef.current === session) sessionRef.current = null;
      setPlayerCount(1);
    };
    // Re-attach if the realm or the underlying world (seed) changes
  }, [room, seed]);

  // Convert screen pixels to world tile coordinates
  const screenToWorldTile = useCallback((screenX: number, screenY: number): Vector2D | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const renderer = rendererRef.current;

    const zoom = renderer.camera.zoom;
    const wx = renderer.camera.x + (screenX - canvas.width * 0.5) / zoom;
    const wy = renderer.camera.y + (screenY - canvas.height * 0.5) / zoom;

    return {
      x: Math.floor(wx),
      y: Math.floor(wy),
    };
  }, []);

  // Update selected hotbar slot
  const handleSelectHotbarSlot = (index: number) => {
    if (playerRef.current) {
      playerRef.current.selectedHotbarIndex = index;
      setSelectedIndex(index);
    }
  };

  // Toggle Creative Mode
  const handleToggleCreative = () => {
    if (!playerRef.current) return;
    const nextCreative = !playerRef.current.isCreative;
    playerRef.current.isCreative = nextCreative;
    playerRef.current.isFlying = nextCreative;
    setIsCreative(nextCreative);
    setIsFlying(nextCreative);
  };

  // Toggle Audio
  const handleToggleSound = () => {
    const next = !soundEnabled;
    soundManager.setEnabled(next);
    setSoundEnabled(next);
  };

  // Perform Manual or Auto Save
  const handleSaveRealm = useCallback(() => {
    if (worldRef.current && playerRef.current) {
      saveGame(worldRef.current, playerRef.current);
    }
  }, []);

  // Auto-save every 30 seconds & on tab close
  useEffect(() => {
    const autoSaveInterval = setInterval(() => {
      handleSaveRealm();
    }, 30000);

    const onBeforeUnload = () => {
      handleSaveRealm();
    };

    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      clearInterval(autoSaveInterval);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [handleSaveRealm]);

  const syncHotbar = (player: PlayerState) => {
    setHotbar(player.inventory.slice(0, 9).map((slot) => ({ ...slot })));
  };

  const syncEquipment = (player: PlayerState) => {
    setEquipment({ ...player.equipment });
    setArmor(totalArmor(player.equipment));
  };

  // Wear an item from an inventory slot into its body slot (swapping any current one back)
  const handleEquip = (index: number) => {
    const player = playerRef.current;
    if (!player) return;
    const slot = player.inventory[index];
    const info = slot ? getEquipment(slot.blockId) : undefined;
    if (!slot || !info || slot.count <= 0) return;

    const itemId = slot.blockId;
    const previous = player.equipment[info.slot];
    consumeItemFromSlot(player.inventory, index);
    player.equipment = { ...player.equipment, [info.slot]: itemId };
    if (previous !== undefined) addItemToInventory(player.inventory, previous, 1);

    soundManager.playPlaceSound(itemId);
    syncHotbar(player);
    syncEquipment(player);
  };

  // Take a worn item off and put it back in the inventory
  const handleUnequip = (bodySlot: EquipSlot) => {
    const player = playerRef.current;
    if (!player) return;
    const itemId = player.equipment[bodySlot];
    if (itemId === undefined) return;
    if (addItemToInventory(player.inventory, itemId, 1) > 0) {
      rendererRef.current.addFloatingText(
        player.x + player.width / 2,
        player.y - 0.3,
        'Inventory full',
        '#fca5a5'
      );
      return;
    }
    const next = { ...player.equipment };
    delete next[bodySlot];
    player.equipment = next;
    soundManager.playPickupSound();
    syncHotbar(player);
    syncEquipment(player);
  };

  // Damage, death and respawn. `minimum` is the least a hit can do through armor.
  const applyDamage = (amount: number, minimum: number = 0) => {
    const world = worldRef.current;
    const player = playerRef.current;
    if (!world || !player || player.isCreative || amount <= 0) return;

    // Worn armor soaks up part of the hit
    const taken = Math.max(minimum, reduceDamage(amount, player.equipment));
    if (taken <= 0) return;

    player.health = Math.max(0, player.health - taken);
    lastDamageAtRef.current = performance.now();
    rendererRef.current.flashDamage();
    soundManager.playHurtSound();

    if (player.health <= 0) {
      // Faint and wake up at spawn with full health; inventory is kept.
      player.x = world.spawnX;
      player.y = world.spawnY;
      player.vx = 0;
      player.vy = 0;
      player.health = 20;
      physicsRef.current.resetFall();
      enemiesRef.current.clear();
      rendererRef.current.camera.x = player.x;
      rendererRef.current.camera.y = player.y;
      setShowDeathNotice(true);
      window.setTimeout(() => setShowDeathNotice(false), 2800);
    }
    setHealth(player.health);
  };

  // Put a broken block's drops (and any lucky extra drops) into the inventory
  const collectDrops = (player: PlayerState, def: BlockDef, tx: number, ty: number) => {
    const drops: [BlockType, number][] = [];
    if (def.dropId !== null && def.dropCount > 0) drops.push([def.dropId, def.dropCount]);
    for (const extra of def.randomDrops ?? []) {
      if (Math.random() < extra.chance) drops.push([extra.id, 1]);
    }

    let textY = ty + 0.2;
    for (const [id, count] of drops) {
      const got = count - addItemToInventory(player.inventory, id, count);
      if (got > 0) {
        rendererRef.current.addFloatingText(tx + 0.5, textY, `+${got} ${getBlockDef(id).name}`, '#fde68a');
      } else {
        rendererRef.current.addFloatingText(tx + 0.5, textY, 'Inventory full', '#fca5a5');
      }
      textY -= 0.5;
    }
    if (drops.length > 0) soundManager.playPickupSound();
  };

  // Collect what a defeated monster leaves behind
  const collectLoot = (player: PlayerState, death: EnemyDeath) => {
    const spec = ENEMY_SPECS[death.enemy.kind];
    const x = death.enemy.x + spec.width / 2;
    let y = death.enemy.y - 0.2;
    for (const [id, count] of death.loot) {
      const got = count - addItemToInventory(player.inventory, id, count);
      rendererRef.current.addFloatingText(
        x,
        y,
        got > 0 ? `+${got} ${getBlockDef(id).name}` : 'Inventory full',
        got > 0 ? '#fde68a' : '#fca5a5'
      );
      y -= 0.5;
    }
    syncHotbar(player);
  };

  // Swing the held item, hitting `target` if there is one
  const attack = (target: Enemy | null) => {
    const player = playerRef.current;
    if (!player || attackTimerRef.current > 0) return;
    attackTimerRef.current = ATTACK_COOLDOWN;
    player.swing = 1;
    soundManager.playSwingSound();
    if (!target) return;

    const spec = ENEMY_SPECS[target.kind];
    const centerX = player.x + player.width / 2;
    player.facing = target.x + spec.width / 2 >= centerX ? 'right' : 'left';

    const slotIndex = player.selectedHotbarIndex;
    const held = player.inventory[slotIndex];
    const heldDef = held && held.count > 0 ? getBlockDef(held.blockId) : undefined;
    const damage = player.isCreative ? 1000 : attackDamage(heldDef?.tool);
    const death = enemiesRef.current.damage(target, damage, centerX);

    soundManager.playHitSound();
    rendererRef.current.addFloatingText(
      target.x + spec.width / 2,
      target.y,
      `-${Math.min(damage, spec.health)}`,
      '#fca5a5'
    );
    if (death) {
      soundManager.playDefeatSound();
      collectLoot(player, death);
    }

    // Fighting wears tools down too
    if (!player.isCreative && heldDef?.tool && damageTool(player.inventory, slotIndex)) {
      soundManager.playToolBreakSound();
    }
    syncHotbar(player);
  };

  // The reachable monster under a screen position, if any
  const monsterAtScreen = (screenX: number, screenY: number): Enemy | null => {
    const canvas = canvasRef.current;
    const world = worldRef.current;
    const player = playerRef.current;
    if (!canvas || !world || !player || !monstersActive) return null;
    const { x, y, zoom } = rendererRef.current.camera;
    const target = enemiesRef.current.enemyAt(
      x + (screenX - canvas.width * 0.5) / zoom,
      y + (screenY - canvas.height * 0.5) / zoom
    );
    return target && enemiesRef.current.canReach(world, player, target) ? target : null;
  };

  const handleToggleMonsters = () => {
    const next = !monstersEnabled;
    setMonstersEnabled(next);
    enemiesRef.current.clear(10);
    try {
      localStorage.setItem(MONSTERS_KEY, next ? 'on' : 'off');
    } catch {
      // the choice just won't be remembered
    }
  };

  // Mine Block Logic
  const executeBreakBlock = (tx: number, ty: number) => {
    const world = worldRef.current;
    const player = playerRef.current;
    if (!world || !player) return;

    const blockId = world.getTile(tx, ty);
    const def = getBlockDef(blockId);
    if (blockId === BlockType.AIR || def.hardness < 0) return; // bedrock or air

    // Spawn break particles & sound
    rendererRef.current.addBlockBreakParticles(tx, ty, def.colorHex);
    soundManager.playBreakSound(blockId);

    if (!player.isCreative) {
      const slotIndex = player.selectedHotbarIndex;
      const held = player.inventory[slotIndex];
      const heldDef = held && held.count > 0 ? getBlockDef(held.blockId) : undefined;
      const mining = getMiningInfo(def, heldDef?.tool);

      if (mining.canHarvest) {
        collectDrops(player, def, tx, ty);
      } else {
        rendererRef.current.addFloatingText(tx + 0.5, ty + 0.2, 'Needs a better pickaxe', '#fca5a5');
      }

      if (mining.usesTool && heldDef && damageTool(player.inventory, slotIndex)) {
        soundManager.playToolBreakSound();
        rendererRef.current.addFloatingText(
          player.x + player.width / 2,
          player.y - 0.3,
          `${heldDef.name} broke!`,
          '#fca5a5'
        );
      }
    }

    world.setTile(tx, ty, BlockType.AIR, true, false);

    // Flowers and saplings on top lose their ground and pop off
    const aboveDef = getBlockDef(world.getTile(tx, ty - 1));
    if (aboveDef.needsGround) {
      if (!player.isCreative) collectDrops(player, aboveDef, tx, ty - 1);
      world.setTile(tx, ty - 1, BlockType.AIR, true, false);
    }

    // Sand above falls into the gap
    world.settleColumn(tx);
    world.updateLighting();
    syncHotbar(player);

    // Reset mining status
    player.miningProgress = 0;
    player.miningTile = null;
    player.miningTimer = 0;
  };

  // Place Block (or use the held item) Logic
  const executePlaceBlock = (tx: number, ty: number) => {
    const world = worldRef.current;
    const player = playerRef.current;
    if (!world || !player) return;

    const selectedSlot = player.inventory[player.selectedHotbarIndex];
    if (!selectedSlot || selectedSlot.blockId === BlockType.AIR) return;
    if (!player.isCreative && selectedSlot.count <= 0) return;

    const itemId = selectedSlot.blockId;
    const itemDef = getBlockDef(itemId);

    // Eating food restores health
    if (itemDef.food) {
      if (player.isCreative || player.health >= 20) return;
      player.health = Math.min(20, player.health + itemDef.food);
      consumeItemFromSlot(player.inventory, player.selectedHotbarIndex);
      soundManager.playEatSound();
      rendererRef.current.addFloatingText(
        player.x + player.width / 2,
        player.y - 0.3,
        `+${itemDef.food / 2} hearts`,
        '#fda4af'
      );
      setHealth(player.health);
      syncHotbar(player);
      return;
    }

    if (!isPlaceable(itemId)) return;
    if (!isTileWithinReach(player, tx, ty)) return;

    // Can only place into air, water, or plants
    if (!world.isReplaceable(tx, ty)) return;

    // Plants need the right ground underneath
    if (itemDef.needsGround) {
      const below = world.getTile(tx, ty + 1);
      const ok =
        itemId === BlockType.SAPLING
          ? below === BlockType.GRASS || below === BlockType.DIRT
          : getBlockDef(below).solid;
      if (!ok) return;
    }

    // Prevent placing solid blocks that intersect player hitbox
    if (itemDef.solid && checkAABB(player.x, player.y, player.width, player.height, tx, ty, 1, 1)) {
      return;
    }

    world.setTile(tx, ty, itemId, true, false);
    if (itemDef.gravity) world.settleColumn(tx);
    world.updateLighting();
    soundManager.playPlaceSound(itemId);

    // Consume 1 item if not in creative
    if (!player.isCreative) {
      consumeItemFromSlot(player.inventory, player.selectedHotbarIndex);
      syncHotbar(player);
    }
  };

  // Update Inventory from Crafting Modal
  const handleUpdateInventory = (newInv: InventorySlot[]) => {
    if (!playerRef.current) return;
    playerRef.current.inventory = newInv;
    setHotbar([...newInv.slice(0, 9)]);
  };

  // The game loop reads the latest handlers through this ref, so it doesn't
  // have to restart every time React re-renders.
  const actionsRef = useRef({ breakBlock: executeBreakBlock, applyDamage, attack, monsterAtScreen });
  actionsRef.current = { breakBlock: executeBreakBlock, applyDamage, attack, monsterAtScreen };

  // Work out which crafting stations are in reach whenever the inventory opens
  useEffect(() => {
    const world = worldRef.current;
    const player = playerRef.current;
    if (gameState !== 'inventory' || !world || !player) return;
    setNearbyStations(
      world.findStationsNear(player.x + player.width / 2, player.y + player.height / 2, REACH_DISTANCE)
    );
  }, [gameState]);

  // Main Loop Effect
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = 0;
    let uiThrottleTimer = 0;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Handle canvas sizing
    const handleResize = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const gameLoop = (currentTime: number) => {
      animId = requestAnimationFrame(gameLoop);

      const rawDt = (currentTime - lastTime) / 1000;
      lastTime = currentTime;
      // Clamp dt to max 0.05s as per game physics guidelines
      const dt = Math.min(rawDt, 0.05);

      // FPS tracking
      frameCount++;
      fpsTimer += dt;
      if (fpsTimer >= 0.5) {
        setFps(Math.round((frameCount / fpsTimer)));
        frameCount = 0;
        fpsTimer = 0;
      }

      const world = worldRef.current;
      const player = playerRef.current;
      if (!world || !player) return;

      // Multiplayer: apply others' block edits and ease their positions every frame
      const session = sessionRef.current;
      if (session) {
        session.applyIncoming();
        session.update(dt);
      }

      // Update simulation if playing
      if (gameState === 'playing') {
        // Advance time of day (the host owns the clock in a shared realm)
        if (!session || session.isHost) world.tickTime(dt);
        if (session?.isHost) session.publishTime(world.timeOfDay);

        // Advance particles
        rendererRef.current.updateParticles(dt);

        // Update physics
        const physResult = physicsRef.current.updatePlayer(player, inputRef.current, world, dt);
        if (physResult.splash) {
          soundManager.playSplashSound();
        }
        if (physResult.landingSpeed > 9) {
          rendererRef.current.addLandingDust(player.x + player.width / 2, player.y + player.height);
        }
        if (physResult.fallDamage > 0) {
          // Boots absorb some of the fall before armor reduces the rest
          const fd = Math.max(0, physResult.fallDamage - fallReduction(player.equipment));
          if (fd > 0) actionsRef.current.applyDamage(fd);
        }

        // Saplings grow into trees over time
        world.tickPlants(dt);

        // Slowly regenerate health a few seconds after the last hit
        if (!player.isCreative && player.health < 20 && performance.now() - lastDamageAtRef.current > 4000) {
          regenTimerRef.current += dt;
          if (regenTimerRef.current >= 3 / regenMultiplier(player.equipment)) {
            regenTimerRef.current = 0;
            player.health = Math.min(20, player.health + 1);
          }
        } else {
          regenTimerRef.current = 0;
        }

        // Reset one-shot input edges
        inputRef.current.jumpPressedEdge = false;
        inputRef.current.jumpReleasedEdge = false;

        // Combat timers
        attackTimerRef.current = Math.max(0, attackTimerRef.current - dt);
        invulnerableRef.current = Math.max(0, invulnerableRef.current - dt);
        player.swing = Math.max(0, (player.swing ?? 0) - dt / 0.28);

        if (monstersActive) {
          for (const hit of enemiesRef.current.update(world, player, dt)) {
            // A moment of safety after each hit so a crowd can't drain health instantly
            if (invulnerableRef.current > 0) continue;
            invulnerableRef.current = 1;
            const away = player.x + player.width / 2 >= hit.fromX ? 1 : -1;
            player.vx = away * 9;
            player.vy = -5;
            actionsRef.current.applyDamage(hit.damage, 1);
          }
        }

        // Holding the button on a monster attacks it; otherwise it mines
        const mouse = mouseStateRef.current;
        const target = mouse.isLeftDown
          ? actionsRef.current.monsterAtScreen(mouse.screenX, mouse.screenY)
          : null;
        if (target) actionsRef.current.attack(target);

        // Mining continuous hold logic
        const hovered = mouseStateRef.current.hoveredTile;
        if (mouseStateRef.current.isLeftDown && hovered && !target) {
          const { x: hx, y: hy } = hovered;
          const blockId = world.getTile(hx, hy);
          const def = getBlockDef(blockId);

          if (blockId !== BlockType.AIR && def.hardness >= 0 && isTileWithinReach(player, hx, hy)) {
            // Target is valid mineable block
            if (
              !player.miningTile ||
              player.miningTile.x !== hx ||
              player.miningTile.y !== hy
            ) {
              player.miningTile = { x: hx, y: hy };
              player.miningProgress = 0;
              player.miningTimer = 0;
            }

            // Creative mode breaks blocks instantly
            if (player.isCreative) {
              actionsRef.current.breakBlock(hx, hy);
            } else {
              const held = player.inventory[player.selectedHotbarIndex];
              const tool = held && held.count > 0 ? getBlockDef(held.blockId).tool : undefined;
              const { time } = getMiningInfo(def, tool);
              player.miningTimer += dt;
              player.miningProgress = Math.min(1, player.miningTimer / time);

              if (player.miningProgress >= 1) {
                actionsRef.current.breakBlock(hx, hy);
              }
            }
          } else {
            player.miningProgress = 0;
            player.miningTile = null;
          }
        } else {
          player.miningProgress = 0;
          player.miningTile = null;
        }

        // Publish our own state to the realm for other players to see
        if (session) {
          const held = player.inventory[player.selectedHotbarIndex];
          session.publishSelf({
            x: player.x,
            y: player.y,
            vx: player.vx,
            vy: player.vy,
            facing: player.facing,
            onGround: player.onGround,
            health: player.health,
            heldBlock: held && held.count > 0 ? held.blockId : BlockType.AIR,
            mining: player.miningTile !== null && player.miningProgress > 0,
            isCreative: player.isCreative,
            equipment: player.equipment,
          });
        }

        // Throttle UI synchronization (coords, health, time) to ~10Hz
        uiThrottleTimer += dt;
        if (uiThrottleTimer >= 0.1) {
          uiThrottleTimer = 0;
          setPlayerCoords({ x: player.x, y: player.y });
          setTimeOfDay(world.timeOfDay);
          setHealth(player.health);
        }
      }

      // Render world, entities, sky, lighting
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      rendererRef.current.render(
        ctx,
        canvas.width,
        canvas.height,
        world,
        player,
        mouseStateRef.current.hoveredTile,
        dt,
        session?.players.values(),
        wornLight(player.equipment),
        monstersActive ? enemiesRef.current : undefined
      );
    };

    animId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [gameState, monstersActive]);

  // Pointer & Input Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent browser scrolling with Space / Arrow keys
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        inputRef.current.left = true;
      }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        inputRef.current.right = true;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        inputRef.current.up = true;
      }
      if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        inputRef.current.down = true;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputRef.current.sprint = true;
      }
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        if (!inputRef.current.jump) {
          inputRef.current.jumpPressedEdge = true;
        }
        inputRef.current.jump = true;
      }

      // Hotbar selection keys 1-9
      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        const slotIdx = parseInt(e.code.replace('Digit', ''), 10) - 1;
        handleSelectHotbarSlot(slotIdx);
      }

      // Attack the nearest monster (F)
      if (e.code === 'KeyF' && gameState === 'playing') {
        const world = worldRef.current;
        const player = playerRef.current;
        if (world && player) {
          actionsRef.current.attack(
            monstersActive ? enemiesRef.current.nearestTarget(world, player) : null
          );
        }
      }

      // Toggle Creative Mode (C)
      if (e.code === 'KeyC') {
        handleToggleCreative();
      }

      // Toggle Inventory (E)
      if (e.code === 'KeyE') {
        if (gameState === 'inventory') {
          setGameState('playing');
        } else if (gameState === 'playing') {
          setGameState('inventory');
        }
      }

      // Toggle Pause (Escape or P)
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (gameState === 'inventory') {
          setGameState('playing');
        } else if (gameState === 'paused') {
          setGameState('playing');
        } else if (gameState === 'playing') {
          setGameState('paused');
        }
      }

      // Toggle F3 FPS overlay
      if (e.code === 'F3') {
        setShowFps((prev) => !prev);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputRef.current.sprint = false;
      }
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        inputRef.current.left = false;
      }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        inputRef.current.right = false;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        inputRef.current.up = false;
      }
      if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        inputRef.current.down = false;
      }
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        inputRef.current.jump = false;
        inputRef.current.jumpReleasedEdge = true;
      }
    };

    // Clear keys on blur
    const handleBlur = () => {
      inputRef.current = {
        left: false,
        right: false,
        up: false,
        down: false,
        jump: false,
        jumpPressedEdge: false,
        jumpReleasedEdge: false,
      };
      mouseStateRef.current.isLeftDown = false;
      mouseStateRef.current.isRightDown = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [gameState, monstersActive]);

  // Mouse & Wheel Event Handlers on Canvas
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    mouseStateRef.current.screenX = e.clientX;
    mouseStateRef.current.screenY = e.clientY;
    mouseStateRef.current.hoveredTile = screenToWorldTile(e.clientX, e.clientY);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState !== 'playing') return;
    const tile = screenToWorldTile(e.clientX, e.clientY);
    mouseStateRef.current.hoveredTile = tile;
    mouseStateRef.current.screenX = e.clientX;
    mouseStateRef.current.screenY = e.clientY;

    if (e.button === 0) {
      // Left click: Mine block
      mouseStateRef.current.isLeftDown = true;
    } else if (e.button === 2) {
      // Right click: Place block
      e.preventDefault();
      mouseStateRef.current.isRightDown = true;
      if (tile) {
        executePlaceBlock(tile.x, tile.y);
      }
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 0) {
      mouseStateRef.current.isLeftDown = false;
    } else if (e.button === 2) {
      mouseStateRef.current.isRightDown = false;
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault(); // suppress native context menu for right click block placement
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    setSelectedIndex((prev) => {
      const next = (prev + dir + 9) % 9;
      if (playerRef.current) {
        playerRef.current.selectedHotbarIndex = next;
      }
      return next;
    });
  };

  // Touch Event Handlers
  const handleCanvasTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (gameState !== 'playing') return;
    const touch = e.touches[0];
    if (!touch) return;

    const tile = screenToWorldTile(touch.clientX, touch.clientY);
    mouseStateRef.current.hoveredTile = tile;
    mouseStateRef.current.screenX = touch.clientX;
    mouseStateRef.current.screenY = touch.clientY;

    if (tile) {
      // Tapping a monster attacks it in either mode
      if (isTouchMineMode || monsterAtScreen(touch.clientX, touch.clientY)) {
        // Mine mode
        mouseStateRef.current.isLeftDown = true;
      } else {
        // Place mode
        executePlaceBlock(tile.x, tile.y);
      }
    }
  };

  const handleCanvasTouchEnd = () => {
    mouseStateRef.current.isLeftDown = false;
  };

  return (
    <div className="relative w-full h-full min-h-screen overflow-hidden bg-slate-950 select-none">
      {/* 60 FPS HTML5 Canvas */}
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onContextMenu={handleContextMenu}
        onWheel={handleWheel}
        onTouchStart={handleCanvasTouchStart}
        onTouchEnd={handleCanvasTouchEnd}
        className="block w-full h-full cursor-crosshair touch-none"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Primary HUD Overlay */}
      <HUD
        hotbar={hotbar}
        selectedIndex={selectedIndex}
        onSelectSlot={handleSelectHotbarSlot}
        playerCoords={playerCoords}
        fps={fps}
        showFps={showFps}
        onToggleFps={() => setShowFps((p) => !p)}
        isCreative={isCreative}
        isFlying={isFlying}
        health={health}
        armor={armor}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenInventory={() => setGameState('inventory')}
        onOpenPause={() => setGameState('paused')}
        timeOfDay={timeOfDay}
      />

      {/* Mobile Touch Controls Overlay */}
      {isTouchDevice && gameState === 'playing' && (
        <TouchControls
          onTouchLeft={(active) => {
            inputRef.current.left = active;
          }}
          onTouchRight={(active) => {
            inputRef.current.right = active;
          }}
          onTouchJump={(active) => {
            if (active && !inputRef.current.jump) {
              inputRef.current.jumpPressedEdge = true;
            } else if (!active && inputRef.current.jump) {
              inputRef.current.jumpReleasedEdge = true;
            }
            inputRef.current.jump = active;
          }}
          isTouchMineMode={isTouchMineMode}
          onToggleTouchMineMode={() => setIsTouchMineMode((p) => !p)}
          onOpenInventory={() => setGameState('inventory')}
        />
      )}

      {/* Multiplayer realm badge */}
      {room && (
        <div className="fixed top-16 sm:top-20 left-3 sm:left-4 z-20 pointer-events-none font-mono">
          <div className="bg-stone-950/85 border border-emerald-600/50 px-2.5 py-1.5 text-[10px] sm:text-xs text-emerald-200 flex items-center gap-2 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold tracking-wider">REALM {room.code}</span>
            <span className="text-stone-500">|</span>
            <span className="text-amber-200">
              {playerCount} {playerCount === 1 ? 'player' : 'players'}
            </span>
          </div>
        </div>
      )}

      {/* Respawn notice */}
      {showDeathNotice && (
        <div className="fixed inset-x-0 top-1/3 z-30 flex justify-center pointer-events-none font-mono">
          <div className="bg-stone-950/90 border-2 border-rose-700/70 px-6 py-4 text-center shadow-2xl">
            <div className="text-rose-400 font-black text-lg tracking-wider">YOU FAINTED</div>
            <div className="text-amber-100/80 text-xs mt-1">You woke up back at the spawn point. Your items are safe.</div>
          </div>
        </div>
      )}

      {/* Inventory & Crafting Modal (E) */}
      {gameState === 'inventory' && playerRef.current && (
        <InventoryCraftingModal
          inventory={playerRef.current.inventory}
          onUpdateInventory={handleUpdateInventory}
          isCreative={isCreative}
          nearbyStations={nearbyStations}
          equipment={equipment}
          onEquip={handleEquip}
          onUnequip={handleUnequip}
          onClose={() => setGameState('playing')}
        />
      )}

      {/* Pause Menu (Esc) */}
      {gameState === 'paused' && (
        <PauseMenu
          onResume={() => setGameState('playing')}
          onSave={handleSaveRealm}
          onNewWorld={onNewWorld}
          onQuitToTitle={() => {
            // Save before leaving so progress since the last autosave isn't lost.
            handleSaveRealm();
            onQuitToTitle();
          }}
          isCreative={isCreative}
          onToggleCreative={handleToggleCreative}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          monstersEnabled={monstersEnabled}
          onToggleMonsters={handleToggleMonsters}
          inRealm={Boolean(room)}
        />
      )}
    </div>
  );
};
