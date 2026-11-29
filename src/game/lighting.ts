/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockType } from '../types/game';
import { getBlockDef } from './blocks';

/**
 * Calculates lighting for the entire world or localized updates.
 * Light levels range from 0 (pitch dark) to 15 (brightest).
 */
export class LightingSystem {
  private width: number;
  private height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  /**
   * Computes the complete lightmap for the world given blocks, torches, and sky brightness.
   * skyBrightness is from 0 (midnight) to 15 (noon).
   */
  public computeFullLightMap(
    tiles: Uint8Array,
    torches: Set<number>,
    skyBrightness: number = 15,
    outLightMap?: Uint8Array
  ): Uint8Array {
    const totalTiles = this.width * this.height;
    const light = outLightMap || new Uint8Array(totalTiles);
    light.fill(0);

    // Queue for BFS propagation: store indices
    const queue: number[] = [];

    // 1. Raycast sunlight downward from the top
    for (let x = 0; x < this.width; x++) {
      let currentSun = skyBrightness;
      for (let y = 0; y < this.height; y++) {
        const idx = y * this.width + x;
        const blockId = tiles[idx];
        const def = getBlockDef(blockId as BlockType);

        if (!def.transparent) {
          // Surface solid block gets partial sunlight
          light[idx] = Math.max(light[idx], Math.floor(currentSun * 0.75));
          break;
        }

        // Air or water or glass: light penetrates
        if (def.isLiquid) {
          currentSun = Math.max(0, currentSun - 2); // water attenuates sunlight
        } else if (blockId === BlockType.LEAVES) {
          currentSun = Math.max(0, currentSun - 1); // leaves filter sunlight gently
        }

        light[idx] = currentSun;
        if (currentSun > 1) {
          queue.push(idx);
        }

        if (currentSun <= 0) break;
      }
    }

    // 2. Initialize torch light sources
    for (const torchIdx of torches) {
      const blockId = tiles[torchIdx];
      const def = getBlockDef(blockId as BlockType);
      const emission = def.lightEmission || 14;
      if (emission > light[torchIdx]) {
        light[torchIdx] = emission;
        queue.push(torchIdx);
      }
    }

    // 3. BFS Light propagation
    let head = 0;
    while (head < queue.length) {
      const currIdx = queue[head++];
      const currLight = light[currIdx];
      if (currLight <= 1) continue;

      const cx = currIdx % this.width;
      const cy = Math.floor(currIdx / this.width);

      // Check 4 orthogonal neighbors
      const neighbors = [
        [cx - 1, cy],
        [cx + 1, cy],
        [cx, cy - 1],
        [cx, cy + 1],
      ];

      for (let i = 0; i < 4; i++) {
        const [nx, ny] = neighbors[i];
        if (nx < 0 || nx >= this.width || ny < 0 || ny >= this.height) continue;

        const nIdx = ny * this.width + nx;
        const nBlock = tiles[nIdx];
        const nDef = getBlockDef(nBlock as BlockType);

        // Attenuation: 1 step through transparent, 2 steps through solid surface edge
        const drop = nDef.transparent ? 1 : 3;
        const potentialLight = Math.max(0, currLight - drop);

        if (potentialLight > light[nIdx]) {
          light[nIdx] = potentialLight;
          if (potentialLight > 1 && nDef.transparent) {
            queue.push(nIdx);
          }
        }
      }
    }

    // 4. Ensure ambient minimum light so deep caves and subsurface rock are visible
    for (let i = 0; i < totalTiles; i++) {
      if (light[i] < 3) {
        light[i] = 3;
      }
    }

    return light;
  }
}
