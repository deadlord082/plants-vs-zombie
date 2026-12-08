/**
 * Level definition types for easy level creation
 */

import type { TerrainTileType } from "../tiles";
import type { ConveyorConfig, LevelCategory, LevelChallenge, LevelMode, LevelReward, TileObjectPlacement } from "../types";

export interface ZombieSpawn {
  type: "basic" | "imp" | "cone" | "bucket" | "duckyTubeZombie" | "duckyTubeConeZombie" | "duckyTubeBucketZombie"
    | "footballZombie" | "chickenJockeyZombie" | "screenDoorZombie"
    | "gargantuar" | "elephant" | "wallNutZombie" | "peashooterZombie" | "horseman" | "undyingWraith" | "poleVaulting";
  count: number;
}

export interface WaveDefinition {
  zombies: ZombieSpawn[];
  bossWaves?: boolean;
}

export interface LevelDefinition {
  id: number;
  mode?: LevelMode;
  conveyor?: ConveyorConfig;
  category?: LevelCategory;
  isNight: boolean;
  unlockAfterLevelId?: number;
  title: string;
  description: string;
  introTexts?: string[];
  backgroundImage?: string;
  musicTrack?: string;
  initialSun?: number;
  initialDelayMs: number;
  regularSpawnIntervalMs: number;
  betweenWaveDelayMs: number;
  waveSpawnIntervalMs: number;
  skySunIntervalMs?: number;
  gloveRechargeMs?: number;
  reward?: LevelReward;
  challenges?: LevelChallenge[];
  tiles: TerrainTileType[][];
  tileObjects?: TileObjectPlacement[];
  // Each wave spawns together unless it is marked as a boss wave.
  waves: WaveDefinition[];
}

/**
 * Converted level config that the game uses
 */
export interface CompiledLevelConfig {
  id: number;
  mode: LevelMode;
  conveyor?: ConveyorConfig;
  category: LevelCategory;
  isNight: boolean;
  unlockAfterLevelId?: number;
  title: string;
  description: string;
  introTexts?: string[];
  backgroundImage?: string;
  musicTrack?: string;
  initialSun: number;
  initialDelayMs: number;
  regularSpawnIntervalMs: number;
  betweenWaveDelayMs: number;
  waveSpawnIntervalMs: number;
  skySunIntervalMs?: number;
  gloveRechargeMs: number;
  reward?: LevelReward;
  challenges?: LevelChallenge[];
  tiles: TerrainTileType[][];
  tileObjects: TileObjectPlacement[];
  // Total pre-wave zombies
  preWaveCount: number;
  // Total zombies in each boss wave
  wave1Count: number;
  midCount: number;
  wave2Count: number;
  // Compiled regular wave batches, retained for progress and Almanac data.
  waveSpawns: Array<Array<{ type: ZombieSpawn["type"]; index: number }>>;
  // Boss wave sequences
  bossWaveSequences: Array<Array<{ type: ZombieSpawn["type"]; index: number }>>;
  spawnWaves: Array<{
    zombies: Array<{ type: ZombieSpawn["type"]; index: number }>;
    isBoss: boolean;
  }>;
  totalZombieCount: number;
}
