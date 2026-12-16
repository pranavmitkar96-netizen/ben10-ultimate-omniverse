import { create } from 'zustand';
import type { AbilityDef, AlienDef } from '../../data/aliens';
import type { DialogueLine } from '../../data/chapters';
import type { EnemyType } from '../entities/Enemy';

export type Screen = 'menu' | 'game';
export type Overlay =
  | null
  | 'pause'
  | 'map'
  | 'aliens'
  | 'missions'
  | 'achievements'
  | 'settings'
  | 'controls'
  | 'gameover'
  | 'ending'
  | 'dialogue'
  | 'omnitrix';

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export type CameraMode = 'follow' | 'far' | 'shoulder';

export interface Settings {
  quality: Quality;
  sfxVolume: number;
  musicVolume: number;
  sensitivity: number;
  invertY: boolean;
  cameraMode: CameraMode;
  subtitles: boolean;
  showFps: boolean;
  joystickSide: 'left' | 'right';
  screenShake: boolean;
  autoSave: boolean;
  language: 'en';
}

export interface HudState {
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  level: number;
  xp: number;
  xpNext: number;
  credits: number;
  alienId: string;
  alienName: string;
  transforming: boolean;
  transformProgress: number;
  cooldown: number;
  abilities: { name: string; desc: string; cd: number; max: number; key: string; ready: boolean }[];
  combo: number;
  zone: string;
  fps: number;
  interaction: string;
  sprint: boolean;
  flying: boolean;
  blocking: boolean;
  cores: number;
  coresTotal: number;
}

export interface MissionHud {
  id: string;
  title: string;
  brief: string;
  progress: number;
  count: number;
  type: string;
  active: boolean;
}

export interface BossHud {
  name: string;
  hp: number;
  max: number;
  phase: number;
}

export interface ContractHud {
  id: string;
  title: string;
  brief: string;
  progress: number;
  goal: number;
  complete: boolean;
  claimed: boolean;
  xp: number;
  credits: number;
}

export interface Toast {
  id: number;
  title: string;
  text: string;
  kind: 'xp' | 'achievement' | 'alien' | 'info' | 'mission';
}

export interface Marker {
  x: number;
  z: number;
  kind: 'mission' | 'fast-travel' | 'core' | 'enemy' | 'boss' | 'npc';
  label?: string;
}

export interface DialogueState {
  lines: DialogueLine[];
  index: number;
  onDone?: () => void;
}

export interface AlienSummary {
  id: string;
  name: string;
  series: string;
  unlocked: boolean;
  hint: string;
  colors: { primary: string; secondary: string; accent: string; eye: string };
  stats: { power: number; speed: number; durability: number; energy: number; jump: number };
  attack: string;
  bio: string;
  passive: string;
  weakness: string;
  abilities: { name: string; desc: string }[];
}

interface GameStore {
  screen: Screen;
  overlay: Overlay;
  paused: boolean;
  loading: boolean;
  loadingProgress: number;
  loadingText: string;
  error: string | null;
  hud: HudState;
  mission: MissionHud | null;
  boss: BossHud | null;
  contracts: ContractHud[];
  chapter: number;
  chapterTitle: string;
  chapterSubtitle: string;
  chapterProgress: number;
  unlockedAliens: string[];
  currentAlien: string;
  selectedAlien: string;
  aliens: AlienSummary[];
  achievements: string[];
  completedMissions: string[];
  toasts: Toast[];
  dialogue: DialogueState | null;
  markers: Marker[];
  playerPos: { x: number; z: number };
  playerYaw: number;
  settings: Settings;
  saveExists: boolean;
  gameTime: number;
  weather: string;
  zoneName: string;
  storyComplete: boolean;
  stats: { enemiesDefeated: number; missionsDone: number; cores: number; transforms: number; deaths: number };
  set: (partial: Partial<GameStore>) => void;
  setOverlay: (o: Overlay) => void;
  setHud: (h: Partial<HudState>) => void;
  setMission: (m: MissionHud | null) => void;
  setBoss: (b: BossHud | null) => void;
  setContracts: (c: ContractHud[]) => void;
  setDialogue: (d: DialogueState | null) => void;
  pushToast: (t: Omit<Toast, 'id'>) => void;
  removeToast: (id: number) => void;
  setAliens: (a: AlienSummary[]) => void;
  setCompletedMissions: (ids: string[]) => void;
  setSettings: (s: Partial<Settings>) => void;
  reset: () => void;
}

let toastId = 1;

export const defaultSettings: Settings = {
  quality: 'high',
  sfxVolume: 0.8,
  musicVolume: 0.35,
  sensitivity: 1,
  invertY: false,
  cameraMode: 'follow',
  subtitles: true,
  showFps: false,
  joystickSide: 'left',
  screenShake: true,
  autoSave: true,
  language: 'en',
};

const initialHud: HudState = {
  health: 100,
  maxHealth: 100,
  energy: 100,
  maxEnergy: 100,
  level: 1,
  xp: 0,
  xpNext: 250,
  credits: 0,
  alienId: 'heatblast',
  alienName: 'Heatblast',
  transforming: false,
  transformProgress: 0,
  cooldown: 0,
  abilities: [],
  combo: 0,
  zone: 'Bellwood',
  fps: 60,
  interaction: '',
  sprint: false,
  flying: false,
  blocking: false,
  cores: 0,
  coresTotal: 0,
};

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'menu',
  overlay: null,
  paused: false,
  loading: true,
  loadingProgress: 0,
  loadingText: 'Booting Omnitrix…',
  error: null,
  hud: initialHud,
  mission: null,
  boss: null,
  contracts: [],
  chapter: 1,
  chapterTitle: 'Chapter 1',
  chapterSubtitle: 'The Beginning',
  chapterProgress: 0,
  unlockedAliens: [],
  currentAlien: 'heatblast',
  selectedAlien: 'heatblast',
  aliens: [],
  achievements: [],
  completedMissions: [],
  toasts: [],
  dialogue: null,
  markers: [],
  playerPos: { x: 0, z: 0 },
  playerYaw: 0,
  settings: defaultSettings,
  saveExists: false,
  gameTime: 12,
  weather: 'clear',
  zoneName: 'Bellwood',
  storyComplete: false,
  stats: { enemiesDefeated: 0, missionsDone: 0, cores: 0, transforms: 0, deaths: 0 },
  set: (partial) => set(partial),
  setOverlay: (o) => set({ overlay: o, paused: o !== null && o !== 'dialogue' }),
  setHud: (h) => set({ hud: { ...get().hud, ...h } }),
  setMission: (m) => set({ mission: m }),
  setBoss: (b) => set({ boss: b }),
  setContracts: (c) => set({ contracts: c }),
  setDialogue: (d) => set({ dialogue: d }),
  pushToast: (t) => {
    const id = toastId++;
    set({ toasts: [...get().toasts.slice(-3), { ...t, id }] });
    setTimeout(() => {
      set({ toasts: get().toasts.filter((x) => x.id !== id) });
    }, 4200);
  },
  removeToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setAliens: (a) => set({ aliens: a }),
  setCompletedMissions: (ids) => set({ completedMissions: ids }),
  setSettings: (s) => set({ settings: { ...get().settings, ...s } }),
  reset: () =>
    set({
      hud: initialHud,
      mission: null,
      boss: null,
      dialogue: null,
      overlay: null,
      toasts: [],
      storyComplete: false,
    }),
}));

export const QUALITY_PRESETS: Record<
  Quality,
  {
    pixelRatio: number;
    shadows: boolean;
    shadowSize: number;
    drawDistance: number;
    foliage: number;
    particles: number;
    antialias: boolean;
  }
> = {
  low: { pixelRatio: 1, shadows: false, shadowSize: 512, drawDistance: 220, foliage: 0.45, particles: 0.35, antialias: false },
  medium: { pixelRatio: 1.25, shadows: true, shadowSize: 1024, drawDistance: 340, foliage: 0.7, particles: 0.65, antialias: false },
  high: { pixelRatio: 1.75, shadows: true, shadowSize: 2048, drawDistance: 460, foliage: 1, particles: 1, antialias: true },
  ultra: { pixelRatio: 2, shadows: true, shadowSize: 4096, drawDistance: 620, foliage: 1.25, particles: 1.35, antialias: true },
};

export type { AbilityDef, AlienDef, EnemyType };
