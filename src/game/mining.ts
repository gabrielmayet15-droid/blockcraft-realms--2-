/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockDef, ToolInfo } from '../types/game';
import { TOOL_SPEED } from './blocks';

export interface MiningInfo {
  /** Seconds to break the block. */
  time: number;
  /** Whether breaking it drops anything. */
  canHarvest: boolean;
  /** Whether the held tool is the right kind (and so wears down). */
  usesTool: boolean;
}

/** Mining without a high enough pickaxe tier is this many times slower. */
export const WRONG_TIER_PENALTY = 3;

/**
 * Works out how long a block takes to break with the held tool (if any),
 * and whether it drops anything.
 */
export function getMiningInfo(def: BlockDef, tool?: ToolInfo): MiningInfo {
  const usesTool = !!tool && def.preferredTool === tool.kind;
  const tier = usesTool ? tool!.tier : 0;
  const canHarvest = !def.minTier || tier >= def.minTier;

  let time = def.hardness;
  if (usesTool) time /= TOOL_SPEED[tier];
  if (!canHarvest) time *= WRONG_TIER_PENALTY;

  return { time: Math.max(0.08, time), canHarvest, usesTool };
}
