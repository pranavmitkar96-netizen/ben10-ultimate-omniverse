import type { Settings } from './Store';
import { SAVE_KEY, SETTINGS_KEY } from './Utils';

export interface SaveData {
  version: number;
  timestamp: number;
  chapter: number;
  missionIndex: number;
  unlockedAliens: string[];
  currentAlien: string;
  level: number;
  xp: number;
  credits: number;
  health: number;
  energy: number;
  position: { x: number; z: number };
  completedMissions?: string[];
  claimedContracts?: string[];
  visitedZones?: string[];
  cores: number;
  collectedCores: string[];
  achievements: string[];
  stats: { enemiesDefeated: number; missionsDone: number; cores: number; transforms: number; deaths: number };
  storyComplete: boolean;
  playTime: number;
}

export const SAVE_VERSION = 1;

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    if (!data || data.version !== SAVE_VERSION) return null;
    if (!Array.isArray(data.unlockedAliens) || typeof data.chapter !== 'number') return null;
    return data;
  } catch {
    return null;
  }
}

export function writeSave(data: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function deleteSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function hasSave() {
  return loadSave() !== null;
}

export function loadSettings(): Partial<Settings> | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<Settings>;
  } catch {
    return null;
  }
}

export function writeSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
