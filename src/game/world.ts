/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockType, CraftingStation } from '../types/game';
import { SimplexNoise, createPRNG } from './proceduralNoise';
import { LightingSystem } from './lighting';
import { getBlockDef } from './blocks';

export const WORLD_WIDTH = 256;
export const WORLD_HEIGHT = 128;
export const SEA_LEVEL = 54;

export class World {
  public width: number;
  public height: number;
  public seed: number;
  public tiles: Uint8Array;
  public lightMap: Uint8Array;
  public modifiedTiles: Record<number, number>;
  public spawnX: number;
  public spawnY: number;
  public timeOfDay: number; // 0 to 24000
  /** Indices of light-emitting tiles (torches, lanterns...). */
  public torches: Set<number>;
  /** Indices of saplings waiting to grow. */
  public saplings: Set<number>;
  /** Original terrain surface row per column; below it, empty tiles show a cave wall. */
  public surfaceHeights: Int16Array;
  public lightingSystem: LightingSystem;

  /** Called with (index, blockId) on every recorded tile change, for multiplayer sync. */
  public onTileChanged: ((index: number, blockId: number) => void) | null = null;
  /** While true, setTile does not fire onTileChanged (used when applying remote edits). */
  public muteTileEvents: boolean = false;

  private lastSkyBrightness: number = 15;

  constructor(seed: number = Date.now()) {
    this.width = WORLD_WIDTH;
    this.height = WORLD_HEIGHT;
    this.seed = seed;
    this.tiles = new Uint8Array(this.width * this.height);
    this.lightMap = new Uint8Array(this.width * this.height);
    this.modifiedTiles = {};
    this.spawnX = Math.floor(WORLD_WIDTH / 2);
    this.spawnY = 40;
    this.timeOfDay = 6000; // Early morning/day
    this.torches = new Set<number>();
    this.saplings = new Set<number>();
    this.surfaceHeights = new Int16Array(this.width);
    this.lightingSystem = new LightingSystem(this.width, this.height);
  }

  /**
   * Generates a rich, seeded procedural sandbox world.
   */
  public generate(): void {
    const noise = new SimplexNoise(this.seed);
    const caveNoise = new SimplexNoise(this.seed + 101);
    const oreNoise = new SimplexNoise(this.seed + 202);
    const treePrng = createPRNG(this.seed + 303);

    const surfaceHeights = new Int32Array(this.width);

    // 1. Base terrain heightmap
    for (let x = 0; x < this.width; x++) {
      // Multi-octave rolling hills + gentle plains
      const h1 = noise.noise1D(x * 0.015) * 16;
      const h2 = noise.noise1D(x * 0.04) * 6;
      const h3 = noise.noise1D(x * 0.08) * 2;
      const surfaceY = Math.floor(46 + h1 + h2 + h3);
      surfaceHeights[x] = Math.max(20, Math.min(this.height - 20, surfaceY));
      this.surfaceHeights[x] = surfaceHeights[x];
    }

    this.ensureLakeAndBeach(surfaceHeights, treePrng);

    // 2. Fill basic terrain layers
    for (let x = 0; x < this.width; x++) {
      const surfaceY = surfaceHeights[x];
      const isBeach = Math.abs(surfaceY - SEA_LEVEL) <= 2;

      for (let y = 0; y < this.height; y++) {
        const idx = y * this.width + x;

        // Bedrock layer at bottom
        if (y >= this.height - 2) {
          this.tiles[idx] = BlockType.BEDROCK;
          continue;
        }

        // Sky or Water above surface
        if (y < surfaceY) {
          if (y >= SEA_LEVEL) {
            this.tiles[idx] = BlockType.WATER;
          } else {
            this.tiles[idx] = BlockType.AIR;
          }
          continue;
        }

        // Surface block
        if (y === surfaceY) {
          if (isBeach || surfaceY >= SEA_LEVEL) {
            this.tiles[idx] = BlockType.SAND;
          } else {
            this.tiles[idx] = BlockType.GRASS;
          }
          continue;
        }

        // Subsurface (dirt layer: 3-5 blocks)
        if (y < surfaceY + 5) {
          if (isBeach) {
            this.tiles[idx] = BlockType.SAND;
          } else {
            this.tiles[idx] = BlockType.DIRT;
          }
          continue;
        }

        // Deep underground: Stone
        this.tiles[idx] = BlockType.STONE;
      }
    }

    // 3. Carve caves underground
    for (let x = 0; x < this.width; x++) {
      const surfaceY = surfaceHeights[x];
      for (let y = surfaceY + 4; y < this.height - 3; y++) {
        const idx = y * this.width + x;
        // 2D cave tunnels
        const n1 = caveNoise.noise2D(x * 0.045, y * 0.045);
        const n2 = caveNoise.noise2D(x * 0.09 + 50, y * 0.09 + 50);
        const caveVal = Math.abs(n1) + Math.abs(n2) * 0.5;

        if (caveVal < 0.16) {
          this.tiles[idx] = BlockType.AIR;
        }
      }
    }

    // 4. Generate Ore veins in stone
    for (let x = 0; x < this.width; x++) {
      for (let y = 24; y < this.height - 3; y++) {
        const idx = y * this.width + x;
        if (this.tiles[idx] !== BlockType.STONE) continue;

        const oreN = oreNoise.noise2D(x * 0.12, y * 0.12);
        const oreN2 = oreNoise.noise2D(x * 0.2 + 80, y * 0.2 + 80);

        // Coal: everywhere from y=24 downward
        if (oreN > 0.48 && oreN2 > 0.05) {
          this.tiles[idx] = BlockType.COAL_ORE;
          continue;
        }

        // Iron: y > 42
        if (y > 42 && oreN < -0.46 && oreN2 > 0.1) {
          this.tiles[idx] = BlockType.IRON_ORE;
          continue;
        }

        // Gold: deep y > 65
        if (y > 65 && oreN > 0.48 && oreN2 < -0.1) {
          this.tiles[idx] = BlockType.GOLD_ORE;
          continue;
        }

        // Diamond: very deep y > 82
        if (y > 82 && oreN < -0.52 && oreN2 < -0.1) {
          this.tiles[idx] = BlockType.DIAMOND_ORE;
          continue;
        }
      }
    }

    this.ensureMinimumOreVeins(treePrng);

    // 5. Place trees & flowers on grass surfaces
    for (let x = 4; x < this.width - 4; x++) {
      const surfaceY = surfaceHeights[x];
      const surfaceBlock = this.tiles[surfaceY * this.width + x];

      // Only grow on Grass above water level
      if (surfaceBlock !== BlockType.GRASS || surfaceY >= SEA_LEVEL) continue;

      const r = treePrng();

      // Trees (spaced out)
      if (r < 0.16 && x % 3 !== 0) {
        this.growTree(x, surfaceY - 1, false);
        x += 2; // spacing
        continue;
      }

      // Flowers
      if (r > 0.65) {
        const flowerIdx = (surfaceY - 1) * this.width + x;
        if (this.tiles[flowerIdx] === BlockType.AIR) {
          this.tiles[flowerIdx] =
            r > 0.85 ? BlockType.FLOWER_RED : r > 0.76 ? BlockType.FLOWER_BLUE : BlockType.FLOWER_YELLOW;
        }
      }
    }

    this.ensureFlowers(surfaceHeights);

    // 6. Find suitable spawn point near center
    const midX = Math.floor(this.width / 2);
    this.spawnX = midX;
    this.spawnY = surfaceHeights[midX] - 2;

    // Recalculate full light map
    this.updateLighting();
  }

  /**
   * Ensures every generated world has at least one water lake and sandy beach
   * even when the heightmap stays above SEA_LEVEL across the map.
   */
  private ensureLakeAndBeach(surfaceHeights: Int32Array, prng: () => number): void {
    let waterCols = 0;
    let beachCols = 0;
    for (let x = 0; x < this.width; x++) {
      if (surfaceHeights[x] > SEA_LEVEL) waterCols++;
      if (Math.abs(surfaceHeights[x] - SEA_LEVEL) <= 2) beachCols++;
    }
    if (waterCols >= 12 && beachCols >= 12) return;

    const lakeCenter = prng() < 0.5 ? Math.floor(this.width * 0.22) : Math.floor(this.width * 0.78);
    const radius = 12;
    for (let dx = -radius; dx <= radius; dx++) {
      const x = lakeCenter + dx;
      if (x < 4 || x >= this.width - 4) continue;
      const t = 1 - Math.abs(dx) / (radius + 1);
      const targetY = Math.round(SEA_LEVEL - 2 + t * 6); // slopes from SEA_LEVEL-2 at edges to SEA_LEVEL+4 at center
      if (surfaceHeights[x] < targetY) {
        surfaceHeights[x] = targetY;
        this.surfaceHeights[x] = targetY;
      }
    }
  }

  /**
   * Guarantees minimum underground ore deposits for every ore type.
   */
  private ensureMinimumOreVeins(prng: () => number): void {
    const targets: Array<{ id: BlockType; minCount: number; minY: number; maxY: number }> = [
      { id: BlockType.COAL_ORE, minCount: 45, minY: 28, maxY: this.height - 6 },
      { id: BlockType.IRON_ORE, minCount: 40, minY: 44, maxY: this.height - 6 },
      { id: BlockType.GOLD_ORE, minCount: 28, minY: 66, maxY: this.height - 5 },
      { id: BlockType.DIAMOND_ORE, minCount: 20, minY: 84, maxY: this.height - 4 },
    ];

    const counts = new Map<BlockType, number>();
    for (const t of this.tiles) {
      if (t === BlockType.COAL_ORE || t === BlockType.IRON_ORE || t === BlockType.GOLD_ORE || t === BlockType.DIAMOND_ORE) {
        counts.set(t as BlockType, (counts.get(t as BlockType) ?? 0) + 1);
      }
    }

    for (const { id, minCount, minY, maxY } of targets) {
      let count = counts.get(id) ?? 0;
      let attempts = 0;
      while (count < minCount && attempts < 200) {
        attempts++;
        const x = 4 + Math.floor(prng() * (this.width - 8));
        const y = minY + Math.floor(prng() * Math.max(1, maxY - minY));
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (ny >= minY && ny < maxY && this.tiles[ny * this.width + nx] === BlockType.STONE) {
            this.tiles[ny * this.width + nx] = id;
            count++;
            if (count >= minCount) break;
          }
        }
      }
    }
  }

  /**
   * Ensures every flower variety appears at least once on grass surfaces.
   */
  private ensureFlowers(surfaceHeights: Int32Array): void {
    const flowers = [BlockType.FLOWER_RED, BlockType.FLOWER_BLUE, BlockType.FLOWER_YELLOW];
    const present = new Set<BlockType>();
    for (const t of this.tiles) {
      if (flowers.includes(t as BlockType)) present.add(t as BlockType);
    }

    let searchX = 6;
    for (const flower of flowers) {
      if (present.has(flower)) continue;
      for (; searchX < this.width - 6; searchX++) {
        const sy = surfaceHeights[searchX];
        if (sy >= SEA_LEVEL) continue;
        if (this.tiles[sy * this.width + searchX] !== BlockType.GRASS) continue;
        const aboveIdx = (sy - 1) * this.width + searchX;
        if (this.tiles[aboveIdx] === BlockType.AIR) {
          this.tiles[aboveIdx] = flower;
          searchX += 2;
          break;
        }
      }
    }
  }

  /**
   * Grows a natural pixel-art oak tree at (x, groundY).
   */
  private growTree(baseX: number, groundY: number, duringPlay: boolean): void {
    const put = (x: number, y: number, id: BlockType) => {
      if (duringPlay) this.setTile(x, y, id, true, false);
      else this.tiles[y * this.width + x] = id;
    };

    const trunkHeight = 4 + Math.floor(Math.sin(baseX * 11) * 1.5 + 1.5); // 4 to 6 logs
    const topY = groundY - trunkHeight + 1;

    // Trunk
    for (let y = groundY; y >= topY; y--) {
      if (y >= 0 && y < this.height) {
        put(baseX, y, BlockType.WOOD_LOG);
      }
    }

    // Foliage canopy (3x3 to 5x5 leafy crown)
    for (let dy = -2; dy <= 1; dy++) {
      const ly = topY + dy;
      if (ly < 0 || ly >= this.height) continue;

      const radius = dy <= -1 ? 1 : 2;
      for (let dx = -radius; dx <= radius; dx++) {
        const lx = baseX + dx;
        if (lx < 0 || lx >= this.width) continue;

        // Skip corners of crown for rounded natural tree shape
        if (Math.abs(dx) === 2 && Math.abs(dy) === 2) continue;

        const leafIdx = ly * this.width + lx;
        if (this.tiles[leafIdx] === BlockType.AIR) {
          put(lx, ly, BlockType.LEAVES);
        }
      }
    }
  }

  public getTile(x: number, y: number): BlockType {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return BlockType.BEDROCK; // Outside borders behave as solid
    }
    return this.tiles[y * this.width + x] as BlockType;
  }

  public setTile(
    x: number,
    y: number,
    blockId: BlockType,
    recordModification: boolean = true,
    relight: boolean = true
  ): boolean {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return false;
    const idx = y * this.width + x;

    const oldBlock = this.tiles[idx];
    if (oldBlock === blockId) return false;

    this.tiles[idx] = blockId;
    this.trackTile(idx, blockId);

    if (recordModification) {
      this.modifiedTiles[idx] = blockId;
      if (!this.muteTileEvents && this.onTileChanged) this.onTileChanged(idx, blockId);
    }

    if (relight) this.updateLighting();
    return true;
  }

  /** Keeps the light-source and sapling indexes in sync with a tile's block. */
  private trackTile(idx: number, blockId: BlockType): void {
    if (getBlockDef(blockId).lightEmission > 0) this.torches.add(idx);
    else this.torches.delete(idx);
    if (blockId === BlockType.SAPLING) this.saplings.add(idx);
    else this.saplings.delete(idx);
  }

  /** Rebuilds the light-source and sapling indexes from the tiles (after loading a save). */
  public rebuildTileIndexes(): void {
    this.torches.clear();
    this.saplings.clear();
    for (let idx = 0; idx < this.tiles.length; idx++) {
      const id = this.tiles[idx];
      if (id !== BlockType.AIR) this.trackTile(idx, id as BlockType);
    }
  }

  /** True if the tile can be replaced by a placed or falling block. */
  public isReplaceable(x: number, y: number): boolean {
    const id = this.getTile(x, y);
    return id === BlockType.AIR || id === BlockType.WATER || getBlockDef(id).needsGround === true;
  }

  /**
   * Lets gravity blocks (sand) in a column fall into empty space below them.
   * Returns true if anything moved. Lighting is recomputed by the caller.
   */
  public settleColumn(x: number): boolean {
    let moved = false;
    for (let y = this.height - 2; y >= 0; y--) {
      const id = this.getTile(x, y);
      if (!getBlockDef(id).gravity) continue;
      let target = y;
      while (target + 1 < this.height && this.isReplaceable(x, target + 1)) target++;
      if (target !== y) {
        this.setTile(x, y, BlockType.AIR, true, false);
        this.setTile(x, target, id, true, false);
        moved = true;
      }
    }
    return moved;
  }

  /**
   * Gives each sapling a chance to grow into a tree (about once a minute on average).
   * Returns true if any tree grew.
   */
  public tickPlants(dt: number): boolean {
    let grew = false;
    const chance = dt / 60;
    for (const idx of [...this.saplings]) {
      if (Math.random() > chance) continue;
      const x = idx % this.width;
      const y = Math.floor(idx / this.width);
      if (!this.hasRoomForTree(x, y)) continue;
      this.setTile(x, y, BlockType.AIR, true, false);
      this.growTree(x, y, true);
      grew = true;
    }
    if (grew) this.updateLighting();
    return grew;
  }

  private hasRoomForTree(x: number, groundY: number): boolean {
    for (let y = groundY - 1; y >= groundY - 6; y--) {
      const id = this.getTile(x, y);
      if (id !== BlockType.AIR && id !== BlockType.LEAVES) return false;
    }
    return true;
  }

  /** Crafting stations within `radius` tiles of a point. */
  public findStationsNear(cx: number, cy: number, radius: number): Set<CraftingStation> {
    const found = new Set<CraftingStation>();
    const r = Math.ceil(radius);
    for (let y = Math.floor(cy) - r; y <= Math.floor(cy) + r; y++) {
      for (let x = Math.floor(cx) - r; x <= Math.floor(cx) + r; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy > radius * radius) continue;
        const id = this.getTile(x, y);
        if (id === BlockType.CRAFTING_TABLE) found.add('table');
        else if (id === BlockType.FURNACE) found.add('furnace');
      }
    }
    return found;
  }

  public getLight(x: number, y: number): number {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return 0;
    return this.lightMap[y * this.width + x];
  }

  /**
   * Recalculates lighting based on current daylight level and placed torches.
   */
  public updateLighting(forceSkyBrightness?: number): void {
    const sky = forceSkyBrightness !== undefined ? forceSkyBrightness : this.getSkyBrightness();
    this.lastSkyBrightness = sky;
    this.lightingSystem.computeFullLightMap(this.tiles, this.torches, sky, this.lightMap);
  }

  /**
   * Calculates sky brightness (0 to 15) from time of day.
   * Day: 0 to 12000 (noon is 6000)
   * Night: 12000 to 24000 (midnight is 18000)
   */
  public getSkyBrightness(): number {
    // 0 is dawn, 6000 is noon, 12000 is dusk, 18000 is midnight
    const t = this.timeOfDay % 24000;
    if (t >= 1000 && t <= 11000) {
      // Broad daylight
      return 15;
    } else if (t > 11000 && t < 13000) {
      // Sunset transition
      const progress = (t - 11000) / 2000;
      return Math.round(15 - progress * 11); // down to 4
    } else if (t >= 13000 && t <= 23000) {
      // Nighttime
      return 4;
    } else {
      // Sunrise transition
      const progress = t < 1000 ? (t + 1000) / 2000 : (t - 23000) / 2000;
      return Math.round(4 + progress * 11);
    }
  }

  /**
   * Advance time of day.
   */
  public tickTime(dt: number): void {
    // Full day-night cycle: e.g. 300 seconds (5 minutes)
    const ticksPerSecond = 24000 / 300;
    const oldSky = this.lastSkyBrightness;
    this.timeOfDay = (this.timeOfDay + dt * ticksPerSecond) % 24000;
    const newSky = this.getSkyBrightness();
    if (newSky !== oldSky) {
      this.updateLighting(newSky);
    }
  }
}
