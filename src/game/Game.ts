import * as THREE from 'three';
import {
  ALIENS,
  ALIEN_BY_ID,
  SERIES_LABEL,
  STARTER_ALIENS,
  aliensForChapter,
  type AlienDef,
} from '../data/aliens';
import { CHAPTERS, type MissionDef } from '../data/chapters';
import { CHARACTER_BY_ID } from '../data/characters';
import { ACHIEVEMENT_BY_ID, REGIONS } from '../data/achievements';
import { Input } from './core/Input';
import { audio } from './core/Audio';
import {
  QUALITY_PRESETS,
  useGameStore,
  type AlienSummary,
  type BossHud,
  type Marker,
  type Settings,
} from './core/Store';
import { clamp, rand, xpForLevel } from './core/Utils';
import { Sky } from './world/Sky';
import { Terrain, biomeAt, LAKE, terrainHeight } from './world/Terrain';
import { Props, makeLabelSprite, type Obstacle } from './world/Props';
import { Player } from './entities/Player';
import { Enemy, type EnemyType } from './entities/Enemy';
import { Projectile } from './entities/Projectile';
import { Pickup } from './entities/Pickup';
import { Destructible } from './entities/Destructible';
import { NPC } from './entities/NPC';
import { buildAlienRig, type Rig } from './entities/CharacterFactory';
import { OmnitrixSystem } from './systems/Omnitrix';
import { AchievementsSystem } from './systems/Achievements';
import { loadSave, writeSave, type SaveData } from './core/Save';
import type { GameApi, ProjectileConfig } from './GameTypes';

interface FastTravelPoint {
  id: string;
  name: string;
  x: number;
  z: number;
  chapter: number;
  desc: string;
}

interface EffectRing {
  mesh: THREE.Mesh;
  life: number;
  max: number;
  grow: number;
}

interface Clone {
  rig: Rig;
  group: THREE.Group;
  timer: number;
  shoot: number;
  damage: number;
}

const TRAVEL_POINTS: FastTravelPoint[] = [
  { id: 'plaza', name: 'Bellwood Plaza', x: 0, z: 45, chapter: 1, desc: 'The heart of Bellwood.' },
  { id: 'hq', name: 'Plumber HQ', x: 120, z: -85, chapter: 1, desc: 'Plumber command, Bellwood division.' },
  { id: 'forest', name: 'Whispering Forest', x: -520, z: -390, chapter: 2, desc: 'Ancient woods full of wildlife.' },
  { id: 'lake', name: 'Mirror Lake', x: -380, z: 310, chapter: 2, desc: 'A quiet lake that reflects the sky.' },
  { id: 'mountains', name: 'Iron Ridge', x: 500, z: -490, chapter: 4, desc: 'Snow-capped peaks and Vilgax’s flagship.' },
  { id: 'desert', name: 'Rust Desert', x: 600, z: 500, chapter: 4, desc: 'Dunes, ruins and buried secrets.' },
  { id: 'badlands', name: 'Alien Badlands', x: 0, z: 730, chapter: 5, desc: 'The crashed vessel and its strange cargo.' },
  { id: 'forge', name: 'Forge of Creation', x: -620, z: 440, chapter: 7, desc: 'Where Celestialsapiens are born.' },
];

interface ContractDef {
  id: string;
  title: string;
  brief: string;
  goal: number;
  xp: number;
  credits: number;
  counter: 'enemiesDefeated' | 'cores' | 'transforms' | 'missionsDone';
}

/** Long-tail side objectives that give free roam a steady reward loop. */
const CONTRACTS: ContractDef[] = [
  { id: 'street-sweeper', title: 'Street Sweeper', brief: 'Defeat 15 enemies anywhere in the world.', goal: 15, xp: 260, credits: 90, counter: 'enemiesDefeated' },
  { id: 'core-runner', title: 'Core Runner', brief: 'Collect 8 Omnitrix cores hidden across the map.', goal: 8, xp: 320, credits: 110, counter: 'cores' },
  { id: 'shape-shifter', title: 'Shape Shifter', brief: 'Transform into aliens 10 times.', goal: 10, xp: 240, credits: 80, counter: 'transforms' },
  { id: 'plumber-ally', title: 'Plumber Ally', brief: 'Complete 4 story missions.', goal: 4, xp: 380, credits: 130, counter: 'missionsDone' },
  { id: 'veteran', title: 'Bellwood Veteran', brief: 'Defeat 40 enemies to keep the streets safe.', goal: 40, xp: 560, credits: 190, counter: 'enemiesDefeated' },
  { id: 'core-hoarder', title: 'Core Hoarder', brief: 'Collect 20 Omnitrix cores.', goal: 20, xp: 620, credits: 210, counter: 'cores' },
];

const PATROLS: { type: EnemyType; x: number; z: number; count: number }[] = [
  { type: 'beast', x: -520, z: -370, count: 2 },
  { type: 'beast', x: -620, z: -500, count: 2 },
  { type: 'brute', x: 520, z: -540, count: 2 },
  { type: 'flyer', x: 600, z: -600, count: 2 },
  { type: 'raider', x: 620, z: 520, count: 2 },
  { type: 'raider', x: 700, z: 430, count: 2 },
  { type: 'enforcer', x: 100, z: 100, count: 2 },
  { type: 'drone', x: -120, z: 170, count: 2 },
  { type: 'beast', x: 40, z: 760, count: 2 },
  { type: 'drone', x: -350, z: 600, count: 1 },
];

export class Game implements GameApi {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  input: Input;
  sky!: Sky;
  terrain!: Terrain;
  props!: Props;
  player!: Player;
  enemies: Enemy[] = [];
  npcs: NPC[] = [];
  pickups: Pickup[] = [];
  destructibles: Destructible[] = [];
  projectiles: Projectile[] = [];
  clones: Clone[] = [];
  omnitrix = new OmnitrixSystem();
  achievements: AchievementsSystem;
  settings: Settings;

  ready = false;
  started = false;
  private canvas: HTMLCanvasElement;
  private clock = new THREE.Clock();
  private time = 0;
  private particleSystem!: THREE.Points;
  private particleData: { vel: Float32Array; life: Float32Array; max: number; colors: Float32Array };
  private rings: EffectRing[] = [];
  private obstacleGrid = new Map<string, Obstacle[]>();
  private coreSpots: { id: string; x: number; z: number }[] = [];
  private collectedCores = new Set<string>();
  private visitedZones = new Set<string>();
  private hudTimer = 0;
  private markerTimer = 0;
  private saveTimer = 60;
  private playTime = 0;
  private fps = 60;
  private fpsFrames = 0;
  private fpsTime = 0;
  private lastZone = '';
  private lastInteraction = '';

  chapter = 1;
  missionIndex = 0;
  missionState: 'idle' | 'active' | 'complete' = 'idle';
  missionProgress = 0;
  missionDef: MissionDef | null = null;
  private missionEnemies: Enemy[] = [];
  private missionPickups: Pickup[] = [];
  private missionSpawned = false;
  private missionDelay = 0;
  private surviveTimer = 0;
  private surviveWave = 0;
  private activeBoss: Enemy | null = null;
  private bossDamage = 0;
  private dialogueCallback: (() => void) | null = null;
  private missionMarker!: THREE.Group;
  private checkpoint = new THREE.Vector3(0, 3, 45);
  private flightState = false;

  level = 1;
  xp = 0;
  xpNext = 250;
  credits = 0;
  stats = { enemiesDefeated: 0, missionsDone: 0, cores: 0, transforms: 0, deaths: 0 };
  completedMissions = new Set<string>();
  claimedContracts = new Set<string>();
  private storyComplete = false;

  constructor(canvas: HTMLCanvasElement, settings: Settings) {
    this.canvas = canvas;
    this.settings = settings;
    const preset = QUALITY_PRESETS[settings.quality];
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: preset.antialias,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = preset.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene.background = new THREE.Color('#87c5f0');
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1600);
    this.camera.position.set(30, 40, 90);
    this.input = new Input(canvas);
    this.input.onAction = this.onAction;
    this.achievements = new AchievementsSystem((id) => this.onAchievement(id));
    this.omnitrix.onChange = () => this.refreshAlienStore();

    this.particleData = { vel: new Float32Array(900 * 3), life: new Float32Array(900), max: 900, colors: new Float32Array(900 * 3) };
    this.buildParticles();

    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.loop = this.loop.bind(this);
  }

  async init() {
    const store = useGameStore.getState();
    const qNum = { low: 0, medium: 1, high: 2, ultra: 3 }[this.settings.quality] ?? 2;
    const step = async (pct: number, text: string) => {
      useGameStore.setState({ loadingProgress: pct, loadingText: text });
      await new Promise((r) => setTimeout(r, 30));
    };

    await step(8, 'Calibrating Omnitrix…');
    this.sky = new Sky(this.scene, this.settings.quality);
    await step(22, 'Raising the sky over Bellwood…');
    this.terrain = new Terrain(this.scene, qNum);
    await step(46, 'Building Bellwood City…');
    this.props = new Props(this.scene, this.settings.quality);
    await step(66, 'Planting forests and carving mountains…');
    this.buildObstacleGrid();
    this.buildCoreSpots();
    this.buildTravelPads();
    this.buildMissionMarker();
    await step(82, 'Waking up the alien population…');
    this.spawnDestructibles();
    this.player = new Player(this, this.input, this.settings, 'heatblast');
    this.player.group.visible = false;
    this.buildNPCs();
    await step(92, 'Priming the Omnitrix database…');
    this.refreshAlienStore();
    useGameStore.setState({
      settings: this.settings,
      loadingProgress: 100,
      loadingText: 'Ready.',
      saveExists: loadSave() !== null,
    });
    await new Promise((r) => setTimeout(r, 250));
    useGameStore.setState({ loading: false });
    this.ready = true;
    this.started = false;
    this.clock.start();
    requestAnimationFrame(this.loop);
  }

  // ── SETUP ──────────────────────────────────────────────────
  private buildParticles() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.particleData.max * 3);
    for (let i = 0; i < this.particleData.max; i++) pos[i * 3 + 1] = -1000;
    const colors = new Float32Array(this.particleData.max * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.52,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      toneMapped: false,
    });
    this.particleSystem = new THREE.Points(geo, mat);
    this.particleSystem.frustumCulled = false;
    this.scene.add(this.particleSystem);
  }

  private buildObstacleGrid() {
    this.obstacleGrid.clear();
    const all = [...this.props.obstacles];
    for (const o of all) {
      const key = `${Math.floor(o.x / 40)},${Math.floor(o.z / 40)}`;
      const arr = this.obstacleGrid.get(key);
      if (arr) arr.push(o);
      else this.obstacleGrid.set(key, [o]);
    }
  }

  private buildCoreSpots() {
    const zones = [
      { x: 0, z: 150 }, { x: -420, z: -330 }, { x: 520, z: -480 }, { x: 600, z: 500 },
      { x: 0, z: 760 }, { x: -360, z: 320 }, { x: -620, z: 450 }, { x: 180, z: -220 },
    ];
    for (let i = 0; i < 30; i++) {
      const zone = zones[i % zones.length];
      const a = i * 2.399;
      const r = 34 + (i % 6) * 17;
      const x = zone.x + Math.cos(a) * r;
      const z = zone.z + Math.sin(a) * r;
      this.coreSpots.push({ id: `core-${i}`, x, z });
    }
  }

  private buildTravelPads() {
    for (const p of TRAVEL_POINTS) {
      const y = terrainHeight(p.x, p.z);
      const g = new THREE.Group();
      g.position.set(p.x, y + 0.05, p.z);
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.8, 0.4, 20),
        new THREE.MeshLambertMaterial({ color: '#173228' }),
      );
      g.add(disc);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3, 0.22, 6, 28),
        new THREE.MeshBasicMaterial({ color: '#5dff8a', transparent: true, opacity: 0.9, toneMapped: false }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.4;
      g.add(ring);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.6, 18, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: '#5dff8a',
          transparent: true,
          opacity: 0.09,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      beam.position.y = 9.5;
      g.add(beam);
      const label = makeLabelSprite(p.name, '#7dffb0');
      label.position.y = 5.2;
      label.scale.set(5.2, 1.3, 1);
      g.add(label);
      this.scene.add(g);
      this.rings.push({ mesh: ring as unknown as THREE.Mesh, life: 1, max: 1, grow: 0 });
    }
  }

  private buildMissionMarker() {
    this.missionMarker = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 40, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#ffd54f',
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    beam.position.y = 20;
    this.missionMarker.add(beam);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3, 0.2, 6, 24),
      new THREE.MeshBasicMaterial({ color: '#ffd54f', transparent: true, opacity: 0.9, toneMapped: false }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.3;
    this.missionMarker.add(ring);
    const label = makeLabelSprite('OBJECTIVE', '#ffe082');
    label.position.y = 9;
    label.scale.set(7, 1.8, 1);
    this.missionMarker.add(label);
    this.missionMarker.visible = false;
    this.scene.add(this.missionMarker);
  }

  private buildNPCs() {
    const add = (n: NPC) => {
      this.npcs.push(n);
      this.scene.add(n.group);
    };
    const at = (x: number, z: number) => new THREE.Vector3(x, terrainHeight(x, z), z);
    add(new NPC({
      id: 'gwen', name: 'Gwen', character: CHARACTER_BY_ID.gwen, position: at(34, 36),
      lines: [
        { speaker: 'gwen', text: 'The Omnitrix has a cooldown, Ben. Use your abilities wisely.' },
        { speaker: 'gwen', text: 'Collect green cores to power up. They are scattered all over the world.' },
        { speaker: 'ben', text: 'Got it. Hero stuff. On it.' },
      ],
    }));
    add(new NPC({
      id: 'kevin', name: 'Kevin', character: CHARACTER_BY_ID.kevin, position: at(-30, 32),
      lines: [
        { speaker: 'kevin', text: 'Block with R or hold the shield button. You take way less damage.' },
        { speaker: 'kevin', text: 'And dodge. Dodging is free. Getting hit is not.' },
      ],
    }));
    add(new NPC({
      id: 'max', name: 'Grandpa Max', character: CHARACTER_BY_ID.max, position: at(112, -78),
      lines: [
        { speaker: 'max', text: 'Check the mission log with N. Objectives pay XP and unlock new aliens.' },
        { speaker: 'max', text: 'The map is on M. Fast travel pads are marked in green.' },
      ],
    }));
    add(new NPC({
      id: 'rook', name: 'Rook', character: CHARACTER_BY_ID.rook, position: at(130, -150),
      lines: [
        { speaker: 'rook', text: 'Press Q to open the Omnitrix wheel. Choose an alien and press TRANSFORM.' },
        { speaker: 'rook', text: 'On a touch screen, use the joystick and the action buttons. It is regulation friendly.' },
      ],
    }));
    add(new NPC({
      id: 'azmuth', name: 'Azmuth', alienId: 'grey-matter', position: at(4, -600),
      lines: [
        { speaker: 'azmuth', text: 'The Omnitrix is a tool of understanding, not a weapon. Try to remember that.' },
        { speaker: 'azmuth', text: 'The signal leads into the Null Void. Be careful, Tennyson.' },
      ],
    }));
    const civilians: { x: number; z: number; name: string; color: string }[] = [
      { x: 12, z: 62, name: 'Civilian', color: '#5d4037' },
      { x: -18, z: 70, name: 'Civilian', color: '#6d4c41' },
      { x: 60, z: 20, name: 'Civilian', color: '#3e2723' },
      { x: -64, z: -20, name: 'Civilian', color: '#4e342e' },
      { x: 150, z: 20, name: 'Shopkeeper', color: '#212121' },
      { x: -150, z: 80, name: 'Civilian', color: '#4a148c' },
    ];
    civilians.forEach((c, i) => {
      add(new NPC({
        id: `civ-${i}`, name: c.name, position: at(c.x, c.z), color: c.color,
        lines: [
          { speaker: 'ben', text: 'Stay safe. The Plumbers are on it.' },
          { speaker: 'civ', text: 'Thanks, Ben! You’re the best.' },
        ],
      }));
    });
  }

  // ── FLOW ───────────────────────────────────────────────────
  startNewGame() {
    const store = useGameStore.getState();
    this.resetWorld();
    this.level = 1;
    this.xp = 0;
    this.xpNext = 250;
    this.credits = 100;
    this.stats = { enemiesDefeated: 0, missionsDone: 0, cores: 0, transforms: 0, deaths: 0 };
    this.storyComplete = false;
    this.collectedCores.clear();
    this.visitedZones.clear();
    this.completedMissions.clear();
    this.claimedContracts.clear();
    this.achievements.load([]);
    useGameStore.getState().setCompletedMissions([]);
    useGameStore.getState().setContracts([]);
    this.omnitrix.load(STARTER_ALIENS, 'heatblast');
    this.chapter = 1;
    this.missionIndex = 0;
    this.missionDef = null;
    this.missionState = 'idle';
    this.player.position.set(0, terrainHeight(0, 45) + 2, 45);
    this.player.velocity.set(0, 0, 0);
    this.player.transformTo('heatblast', true);
    this.player.respawn(new THREE.Vector3(0, 3, 45));
    this.checkpoint.copy(this.player.position);
    this.player.group.visible = true;
    this.spawnCorePickups();
    this.spawnPatrols();
    for (const d of this.destructibles) d.dispose();
    this.destructibles = [];
    this.spawnDestructibles();
    this.started = true;
    this.playTime = 0;
    this.settings = store.settings;
    audio.resume();
    audio.setVolumes(this.settings.sfxVolume, this.settings.musicVolume);
    useGameStore.setState({
      screen: 'game',
      overlay: null,
      paused: false,
      loading: false,
      error: null,
      storyComplete: false,
      saveExists: loadSave() !== null,
    });
    this.refreshAlienStore();
    this.startChapter(1);
  }

  continueGame() {
    const data = loadSave();
    if (!data) {
      this.startNewGame();
      return;
    }
    this.resetWorld();
    this.loadFromSave(data);
    this.player.group.visible = true;
    this.started = true;
    audio.resume();
    audio.setVolumes(this.settings.sfxVolume, this.settings.musicVolume);
    useGameStore.setState({ screen: 'game', overlay: null, paused: false, loading: false });
    this.refreshAlienStore();
    this.spawnCorePickups();
    this.spawnPatrols();
    this.startChapter(this.chapter, true);
  }

  private loadFromSave(data: SaveData) {
    this.chapter = clamp(data.chapter, 1, 8);
    this.missionIndex = clamp(data.missionIndex, 0, CHAPTERS[this.chapter - 1].missions.length - 1);
    this.level = data.level;
    this.xp = data.xp;
    this.xpNext = xpForLevel(this.level);
    this.credits = data.credits;
    this.stats = { ...data.stats };
    this.collectedCores = new Set(data.collectedCores);
    this.visitedZones = new Set(data.visitedZones ?? []);
    this.completedMissions = new Set(data.completedMissions ?? []);
    this.claimedContracts = new Set(data.claimedContracts ?? []);
    useGameStore.getState().setCompletedMissions([...this.completedMissions]);
    this.storyComplete = data.storyComplete;
    this.playTime = data.playTime ?? 0;
    this.omnitrix.load(data.unlockedAliens, data.currentAlien);
    this.achievements.load(data.achievements);
    this.player.level = this.level;
    this.player.transformTo(data.currentAlien, true);
    this.player.level = this.level;
    this.player.applyStats();
    this.player.position.set(data.position.x, terrainHeight(data.position.x, data.position.z) + 2, data.position.z);
    this.player.health = clamp(data.health, 1, this.player.maxHealth);
    this.player.energy = clamp(data.energy, 0, this.player.maxEnergy);
    this.checkpoint.copy(this.player.position);
    useGameStore.setState({ chapter: this.chapter, chapterTitle: CHAPTERS[this.chapter - 1].title, chapterSubtitle: CHAPTERS[this.chapter - 1].subtitle });
  }

  private startChapter(chapter: number, fromSave = false) {
    const savedMission = this.missionIndex;
    this.chapter = clamp(chapter, 1, CHAPTERS.length);
    this.missionIndex = fromSave ? savedMission : 0;
    const ch = CHAPTERS[this.chapter - 1];
    const unlocked = this.omnitrix.unlockChapter(this.chapter);
    unlocked.forEach((id) => {
      if (!STARTER_ALIENS.includes(id)) {
        useGameStore.getState().pushToast({
          kind: 'alien',
          title: 'New Transformation',
          text: `${ALIEN_BY_ID[id]?.name ?? id} added to the Omnitrix.`,
        });
      }
    });
    useGameStore.setState({
      chapter: this.chapter,
      chapterTitle: ch.title,
      chapterSubtitle: ch.subtitle,
      chapterProgress: 0,
    });
    this.refreshAlienStore();
    if (fromSave) {
      // A save can be taken in the 2.4 s window after a mission is marked
      // complete. Skip anything already in the log instead of replaying it.
      const missions = ch.missions;
      let idx = this.missionIndex;
      while (idx < missions.length && this.completedMissions.has(missions[idx].id)) idx++;
      if (idx < missions.length) {
        this.startMission(idx, true);
        return;
      }
      if (this.chapter < CHAPTERS.length) {
        this.startChapter(this.chapter + 1, true);
        return;
      }
      this.missionDef = null;
      this.missionState = 'idle';
      this.missionMarker.visible = false;
      this.storyComplete = true;
      useGameStore.setState({ storyComplete: true, overlay: 'ending' });
      return;
    }
    this.showDialogue(ch.intro, () => this.startMission(0));
  }

  private startMission(index: number, fromSave = false) {
    const ch = CHAPTERS[this.chapter - 1];
    if (!ch) return;
    if (index >= ch.missions.length) {
      this.completeChapter();
      return;
    }
    this.missionIndex = index;
    const def = ch.missions[index];
    this.missionDef = def;
    this.missionState = 'active';
    this.missionProgress = 0;
    this.missionSpawned = false;
    this.surviveTimer = 0;
    this.surviveWave = 0;
    this.activeBoss = null;
    this.clearMissionEntities();
    this.checkpoint.set(def.at[0], terrainHeight(def.at[0], def.at[1]) + 2, def.at[1]);
    this.missionMarker.position.set(def.at[0], terrainHeight(def.at[0], def.at[1]), def.at[1]);
    this.missionMarker.visible = true;
    useGameStore.getState().setMission({
      id: def.id,
      title: def.title,
      brief: def.brief,
      progress: 0,
      count: def.type === 'survive' ? (def.duration ?? 30) : (def.count ?? 0),
      type: def.type,
      active: true,
    });
    useGameStore.setState({ chapterProgress: index / ch.missions.length });
    if (fromSave) {
      this.spawnMissionContent(def);
    } else {
      this.showDialogue(def.dialogue, () => this.spawnMissionContent(def));
    }
  }

  private spawnMissionContent(def: MissionDef) {
    if (this.missionDef?.id !== def.id) return;
    this.missionSpawned = true;
    const [x, z] = def.at;
    if (def.type === 'defeat') {
      const count = def.count ?? 4;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rand(-0.2, 0.2);
        const r = def.radius * 0.45 + rand(0, 6);
        const e = this.spawnEnemy(
          def.enemy ?? 'enforcer',
          x + Math.cos(a) * r,
          z + Math.sin(a) * r,
          this.spawnLevel(),
        );
        if (e) this.missionEnemies.push(e);
      }
    } else if (def.type === 'boss' && def.boss) {
      const boss = this.spawnEnemy(def.boss, x, z, this.spawnLevel() + 1);
      if (boss) {
        boss.aggro = true;
        this.activeBoss = boss;
        this.missionEnemies.push(boss);
        this.bossDamage = 0;
        useGameStore.getState().setBoss({ name: boss.stats.name, hp: boss.hp, max: boss.maxHp, phase: 1 });
        audio.play('boss');
      }
    } else if (def.type === 'collect') {
      const n = def.count ?? 4;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const p = new Pickup(
          'core',
          `mission-${def.id}-${i}`,
          new THREE.Vector3(
            x + Math.cos(a) * 12,
            terrainHeight(x + Math.cos(a) * 12, z + Math.sin(a) * 12) + 1,
            z + Math.sin(a) * 12,
          ),
        );
        this.pickups.push(p);
        this.scene.add(p.group);
        this.missionPickups.push(p);
      }
    } else if (def.type === 'survive') {
      this.spawnSurviveWave();
    }
  }

  private completeMission() {
    if (!this.missionDef || this.missionState !== 'active') return;
    const def = this.missionDef;
    this.missionState = 'complete';
    this.missionDelay = 2.4;
    this.completedMissions.add(def.id);
    useGameStore.getState().setCompletedMissions([...this.completedMissions]);
    const store = useGameStore.getState();
    this.addXp(def.reward.xp);
    this.credits += def.reward.credits;
    this.stats.missionsDone++;
    store.pushToast({ kind: 'mission', title: 'Mission Complete', text: `${def.title} — +${def.reward.xp} XP` });
    audio.play('mission');
    this.achievements.unlock('first-mission');
    if (def.reward.alien) {
      if (this.omnitrix.unlock(def.reward.alien)) {
        this.refreshAlienStore();
        store.pushToast({
          kind: 'alien',
          title: 'Omnitrix Unlocked',
          text: `${ALIEN_BY_ID[def.reward.alien]?.name ?? def.reward.alien} is now playable.`,
        });
      }
    }
    this.missionMarker.visible = false;
    this.clearMissionEntities(true);
    this.autosave();
  }

  private completeChapter() {
    const ch = CHAPTERS[this.chapter - 1];
    this.missionState = 'idle';
    this.achievements.unlock(`chapter-${this.chapter}`);
    if (this.chapter === 4) this.achievements.unlock('chapter-4');
    this.showDialogue(ch.outro, () => {
      if (this.chapter >= CHAPTERS.length) {
        this.storyComplete = true;
        useGameStore.setState({ storyComplete: true, overlay: 'ending' });
        this.achievements.unlock('chapter-8');
        this.autosave();
        return;
      }
      this.startChapter(this.chapter + 1);
    });
  }

  private advanceMission() {
    const ch = CHAPTERS[this.chapter - 1];
    if (!ch) return;
    if (this.missionIndex + 1 < ch.missions.length) {
      this.startMission(this.missionIndex + 1);
    } else {
      this.completeChapter();
    }
  }

  private clearMissionEntities(includeCores = false) {
    for (const e of this.missionEnemies) {
      if (e.alive) e.dispose();
      const idx = this.enemies.indexOf(e);
      if (idx >= 0) this.enemies.splice(idx, 1);
    }
    this.missionEnemies = [];
    if (includeCores) {
      for (const p of this.missionPickups) {
        p.group.removeFromParent();
        const idx = this.pickups.indexOf(p);
        if (idx >= 0) this.pickups.splice(idx, 1);
      }
    }
    this.missionPickups = [];
    this.activeBoss = null;
    useGameStore.getState().setBoss(null);
  }

  private resetWorld() {
    for (const e of this.enemies) e.dispose();
    for (const p of this.pickups) p.group.removeFromParent();
    for (const p of this.projectiles) p.dispose();
    for (const c of this.clones) c.group.removeFromParent();
    this.enemies = [];
    this.pickups = [];
    this.projectiles = [];
    this.clones = [];
    this.missionEnemies = [];
    this.missionPickups = [];
    this.activeBoss = null;
    useGameStore.getState().setBoss(null);
    useGameStore.getState().setMission(null);
    this.missionMarker.visible = false;
    this.flightState = false;
  }

  private spawnLevel() {
    return Math.max(1, this.chapter * 2 - 1);
  }

  private spawnSurviveWave() {
    const def = this.missionDef;
    if (!def) return;
    const count = 3 + this.chapter;
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(12, def.radius * 0.7);
      const e = this.spawnEnemy(
        def.enemy ?? 'raider',
        this.player.position.x + Math.cos(a) * r,
        this.player.position.z + Math.sin(a) * r,
        this.spawnLevel(),
      );
      if (e) this.missionEnemies.push(e);
    }
    this.surviveWave++;
  }

  private spawnPatrols() {
    for (const p of PATROLS) {
      for (let i = 0; i < p.count; i++) {
        this.spawnEnemy(
          p.type,
          p.x + rand(-14, 14),
          p.z + rand(-14, 14),
          Math.max(1, this.chapter),
        );
      }
    }
  }

  private spawnEnemy(type: EnemyType, x: number, z: number, level: number): Enemy | null {
    const y = terrainHeight(x, z);
    const e = new Enemy({
      type,
      position: new THREE.Vector3(x, y, z),
      level,
      getHeight: (px, pz) => this.getHeight(px, pz),
      onDeath: (enemy) => this.onEnemyDeath(enemy),
      onHitPlayer: (dmg, from) => {
        this.player.takeDamage(dmg, { from });
        if (this.activeBoss) this.bossDamage += dmg;
      },
      spawnProjectile: (cfg) => this.spawnProjectile(cfg),
      aoe: (pos, radius, damage, color) => this.enemyAoe(pos, radius, damage, color),
      burst: (pos, color, count) => this.burst(pos, color, count),
      onBossSpecial: (boss) => {
        useGameStore.getState().setBoss({ name: boss.stats.name, hp: boss.hp, max: boss.maxHp, phase: 1 });
      },
    });
    this.enemies.push(e);
    this.scene.add(e.group);
    return e;
  }

  private onEnemyDeath(e: Enemy) {
    this.addXp(Math.round(e.stats.xp * (1 + (e.level - 1) * 0.08)));
    this.credits += Math.round(8 + e.stats.xp * 0.12);
    this.stats.enemiesDefeated++;
    this.achievements.unlock('first-blood');
    if (this.stats.enemiesDefeated >= 10) this.achievements.unlock('ten-enemies');
    if (this.stats.enemiesDefeated >= 50) this.achievements.unlock('fifty-enemies');
    if (e.isBoss) {
      if (e.type === 'vilgax' || e.type === 'vilgax-final') this.achievements.unlock('boss-vilgax');
      if (this.bossDamage <= 0) this.achievements.unlock('no-damage-boss');
      useGameStore.getState().setBoss(null);
      this.activeBoss = null;
      this.missionProgress = this.missionDef?.count ?? 1;
    }
    if (this.missionEnemies.includes(e) && this.missionDef?.type === 'defeat') {
      this.missionProgress = Math.min(this.missionDef.count ?? 0, this.missionProgress + 1);
    }
    if (this.missionEnemies.includes(e) && this.missionDef?.type === 'boss') {
      this.missionProgress = 1;
    }
    if (!e.isBoss && Math.random() < 0.16) {
      const p = new Pickup('core', `drop-${Date.now()}-${Math.random()}`, e.position.clone().setY(terrainHeight(e.position.x, e.position.z) + 0.4));
      this.pickups.push(p);
      this.scene.add(p.group);
    }
    setTimeout(() => {
      e.dispose();
      const idx = this.enemies.indexOf(e);
      if (idx >= 0) this.enemies.splice(idx, 1);
    }, 2000);
  }

  private onAchievement(id: string) {
    const def = ACHIEVEMENT_BY_ID[id];
    if (!def) return;
    useGameStore.getState().pushToast({ kind: 'achievement', title: 'Achievement', text: `${def.name} — ${def.desc}` });
    useGameStore.setState({ achievements: [...this.achievements.unlocked] });
    audio.play('achievement');
  }

  private spawnDestructibles() {
    const zones: { x: number; z: number; count: number }[] = [
      { x: 0, z: 20, count: 6 },
      { x: 40, z: 60, count: 4 },
      { x: -520, z: -390, count: 6 },
      { x: 520, z: -520, count: 6 },
      { x: 620, z: 520, count: 6 },
      { x: 0, z: 760, count: 6 },
      { x: -380, z: 300, count: 4 },
      { x: -630, z: 450, count: 5 },
    ];
    const kinds = ['crate', 'crate', 'barrel', 'crystal'] as const;
    zones.forEach((zone, zi) => {
      for (let i = 0; i < zone.count; i++) {
        const a = rand(0, Math.PI * 2);
        const r = rand(6, 34);
        const x = zone.x + Math.cos(a) * r;
        const z = zone.z + Math.sin(a) * r;
        const kind = kinds[(i + zi * 3) % kinds.length];
        const d = new Destructible(kind, new THREE.Vector3(x, terrainHeight(x, z), z));
        this.destructibles.push(d);
        this.scene.add(d.group);
      }
    });
  }

  private damageDestructible(d: Destructible, damage: number) {
    if (!d.alive) return false;
    const broke = d.takeDamage(damage);
    this.burst(d.position.clone().add(new THREE.Vector3(0, 0.9, 0)), d.color, 7);
    if (!broke) return false;
    this.addXp(8);
    this.credits += 4;
    this.burst(d.position.clone().add(new THREE.Vector3(0, 1, 0)), d.color, 22);
    if (d.kind === 'barrel') {
      this.ring(d.position, 6.5, '#ffb74d');
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const dist = Math.hypot(e.position.x - d.position.x, e.position.z - d.position.z);
        if (dist < 7) e.takeDamage(28 * (1 - dist / 9), { knockback: 8, from: d.position.clone() });
      }
      const pd = Math.hypot(this.player.position.x - d.position.x, this.player.position.z - d.position.z);
      if (pd < 6) this.player.takeDamage(9, { from: d.position.clone() });
      this.shake(0.2);
      audio.play('heavy');
      // chain other barrels / crates nearby
      this.hitDestructibles(d.position, 6, 30, d);
    } else {
      audio.play('hit');
    }
    const roll = Math.random();
    if (roll < 0.55) {
      const p = new Pickup('core', `break-${Date.now()}-${Math.random()}`, d.position.clone().add(new THREE.Vector3(0, 0.4, 0)));
      this.pickups.push(p);
      this.scene.add(p.group);
    } else if (roll < 0.8) {
      const p = new Pickup('health', `heal-${Date.now()}-${Math.random()}`, d.position.clone().add(new THREE.Vector3(0, 0.4, 0)));
      this.pickups.push(p);
      this.scene.add(p.group);
    } else {
      this.credits += 12;
    }
    const idx = this.destructibles.indexOf(d);
    if (idx >= 0) this.destructibles.splice(idx, 1);
    d.dispose();
    return true;
  }

  hitDestructibles(center: THREE.Vector3, radius: number, damage: number, source?: Destructible) {
    for (const d of [...this.destructibles]) {
      if (!d.alive || d === source) continue;
      const dist = Math.hypot(d.position.x - center.x, d.position.z - center.z);
      if (dist <= radius + d.radius) this.damageDestructible(d, damage);
    }
  }

  private spawnCorePickups() {
    this.pickups = this.pickups.filter((p) => !p.id.startsWith('core-'));
    for (const spot of this.coreSpots) {
      if (this.collectedCores.has(spot.id)) continue;
      const p = new Pickup('core', spot.id, new THREE.Vector3(spot.x, terrainHeight(spot.x, spot.z) + 0.6, spot.z));
      this.pickups.push(p);
      this.scene.add(p.group);
    }
  }

  // ── GAME API ───────────────────────────────────────────────
  getHeight(x: number, z: number) {
    let h = terrainHeight(x, z);
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.radius) {
      // Keep the hero at the waterline: the lake is shallow and walkable,
      // so players never end up underneath the water plane.
      h = Math.max(h, LAKE.y + 0.05);
    }
    return h;
  }

  resolveCollision(position: THREE.Vector3, radius: number) {
    const bound = 1040;
    position.x = clamp(position.x, -bound, bound);
    position.z = clamp(position.z, -bound, bound);
    const cx = Math.floor(position.x / 40);
    const cz = Math.floor(position.z / 40);
    for (let ix = cx - 1; ix <= cx + 1; ix++) {
      for (let iz = cz - 1; iz <= cz + 1; iz++) {
        const arr = this.obstacleGrid.get(`${ix},${iz}`);
        if (!arr) continue;
        for (const o of arr) {
          const dx = position.x - o.x;
          const dz = position.z - o.z;
          const minD = o.r + radius;
          const d2 = dx * dx + dz * dz;
          if (d2 < minD * minD && d2 > 0.0001) {
            const d = Math.sqrt(d2);
            const push = (minD - d) / d;
            position.x += dx * push;
            position.z += dz * push;
          }
        }
      }
    }
  }

  spawnProjectile(cfg: ProjectileConfig) {
    const p = new Projectile(cfg);
    this.projectiles.push(p);
    this.scene.add(p.mesh);
  }

  burst(position: THREE.Vector3, color: string, count = 10) {
    const c = new THREE.Color(color);
    const positions = this.particleSystem.geometry.attributes.position as THREE.BufferAttribute;
    const colors = this.particleSystem.geometry.attributes.color as THREE.BufferAttribute;
    const posArr = positions.array as Float32Array;
    const colArr = colors.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * this.particleData.max);
      posArr[idx * 3] = position.x + rand(-0.3, 0.3);
      posArr[idx * 3 + 1] = position.y + rand(-0.3, 0.3);
      posArr[idx * 3 + 2] = position.z + rand(-0.3, 0.3);
      this.particleData.vel[idx * 3] = rand(-4, 4);
      this.particleData.vel[idx * 3 + 1] = rand(1, 7);
      this.particleData.vel[idx * 3 + 2] = rand(-4, 4);
      this.particleData.life[idx] = rand(0.35, 0.9);
      colArr[idx * 3] = c.r;
      colArr[idx * 3 + 1] = c.g;
      colArr[idx * 3 + 2] = c.b;
    }
    positions.needsUpdate = true;
    colors.needsUpdate = true;
  }

  ring(position: THREE.Vector3, radius: number, color: string) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.1, 48),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(position);
    mesh.position.y += 0.25;
    mesh.scale.setScalar(radius * 0.25);
    this.scene.add(mesh);
    this.rings.push({ mesh, life: 0.6, max: 0.6, grow: radius });
  }

  private enemyAoe(position: THREE.Vector3, radius: number, damage: number, color: string) {
    const d = Math.hypot(this.player.position.x - position.x, this.player.position.z - position.z);
    if (d < radius) {
      this.player.takeDamage(damage * (1 - (d / radius) * 0.45), { from: position.clone() });
      if (this.activeBoss) this.bossDamage += damage;
    }
    this.burst(position.clone().add(new THREE.Vector3(0, 0.5, 0)), color, 32);
    this.ring(position, radius, color);
    this.shake(0.24);
  }

  aoe(position: THREE.Vector3, radius: number, damage: number, color: string, heal = 0) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.position.x - position.x, e.position.z - position.z);
      if (d < radius) {
        e.takeDamage(damage * (1 - (d / radius) * 0.35), { knockback: 8, from: position.clone(), crit: false });
      }
    }
    if (heal > 0) this.player.heal(heal);
    this.hitDestructibles(position, radius, damage);
    this.burst(position.clone().add(new THREE.Vector3(0, 0.4, 0)), color, 26);
    this.ring(position, radius, color);
    this.shake(0.16);
    audio.play('heavy');
  }

  pull(position: THREE.Vector3, radius: number, damage: number) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const to = position.clone().sub(e.position).setY(0);
      const d = to.length();
      if (d < radius && d > 0.5) {
        e.position.addScaledVector(to.normalize(), Math.min(6, d * 0.5));
        e.takeDamage(damage * 0.6, { knockback: 0, from: position.clone() });
      }
    }
    this.ring(position, radius, '#b388ff');
    this.burst(position.clone().add(new THREE.Vector3(0, 1, 0)), '#b388ff', 20);
  }

  summonClones(count: number, duration: number, damage: number) {
    const def = this.player.def;
    for (let i = 0; i < count; i++) {
      const rig = buildAlienRig(def);
      rig.group.scale.multiplyScalar(0.6);
      const group = new THREE.Group();
      group.add(rig.group);
      this.scene.add(group);
      this.clones.push({ rig, group, timer: duration, shoot: i * 0.3, damage });
    }
    audio.play('ability');
  }

  shake(amount: number) {
    if (this.player) this.player.shakeAmount = Math.min(0.5, this.player.shakeAmount + amount);
  }

  playerDamageFlash() {
    const el = document.getElementById('damage-vignette');
    if (el) {
      el.classList.remove('active');
      void el.offsetWidth;
      el.classList.add('active');
    }
  }

  notify(text: string, sub?: string) {
    useGameStore.getState().pushToast({ kind: 'info', title: text, text: sub ?? '' });
  }

  onTransform(def: AlienDef) {
    this.omnitrix.current = def.id;
    this.stats.transforms++;
    this.achievements.unlock('first-transform');
    useGameStore.setState({ currentAlien: def.id, selectedAlien: def.id });
    const el = document.getElementById('transform-flash');
    if (el) {
      el.classList.remove('active');
      void el.offsetWidth;
      el.classList.add('active');
    }
    this.burst(this.player.position.clone().add(new THREE.Vector3(0, 1.5, 0)), def.colors.accent, 45);
    this.ring(this.player.position, 8, def.colors.accent);
    this.shake(0.1);
  }

  onPlayerDied() {
    this.stats.deaths++;
    useGameStore.setState({ overlay: 'gameover', paused: true });
  }

  onAbility(def: AlienDef, index: number) {
    const ab = def.abilities[index];
    if (!ab) return;
    useGameStore.getState().pushToast({
      kind: 'info',
      title: ab.name,
      text: `${def.name} used ${ab.name}`,
    });
  }

  addXp(amount: number) {
    this.xp += amount;
    let leveled = false;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.level++;
      this.xpNext = xpForLevel(this.level);
      leveled = true;
      this.player.level = this.level;
      this.player.applyStats();
      this.player.heal(this.player.maxHealth);
      audio.play('levelup');
      if (this.level >= 10) this.achievements.unlock('level-10');
    }
    if (leveled) {
      useGameStore.getState().pushToast({
        kind: 'xp',
        title: `Level ${this.level}`,
        text: 'Health restored. Alien stats increased.',
      });
      this.ring(this.player.position, 7, '#ffd54f');
    }
  }

  setFlight(on: boolean) {
    if (this.flightState !== on) {
      this.flightState = on;
      useGameStore.getState().setHud({ flying: on });
    }
  }

  // ── TRANSFORMATION / UI ACTIONS ────────────────────────────
  transformAlien(id: string) {
    const def = ALIEN_BY_ID[id];
    if (!def) return;
    if (!this.omnitrix.isUnlocked(id)) {
      useGameStore.getState().pushToast({
        kind: 'info',
        title: 'Transformation locked',
        text: def.unlock.hint,
      });
      audio.play('ui');
      return;
    }
    if (this.player.transformCooldown > 0) {
      this.notify('Omnitrix recharging', `${this.player.transformCooldown.toFixed(1)}s remaining`);
      return;
    }
    if (this.player.alienId === id) {
      useGameStore.getState().setOverlay(null);
      return;
    }
    this.omnitrix.setCurrent(id);
    this.player.transformTo(id);
    useGameStore.getState().setOverlay(null);
    this.refreshAlienStore();
  }

  selectAlienPreview(id: string) {
    useGameStore.setState({ selectedAlien: id });
  }

  usePlayerAbility(index: 0 | 1) {
    if (this.player && !this.player.dead) this.player.useAbility(index);
  }

  toggleOmnitrix() {
    const overlay = useGameStore.getState().overlay;
    if (overlay === 'omnitrix') useGameStore.getState().setOverlay(null);
    else if (!overlay) useGameStore.getState().setOverlay('omnitrix');
  }

  pause() {
    const state = useGameStore.getState();
    if (state.screen !== 'game') return;
    if (state.overlay) state.setOverlay(null);
    else state.setOverlay('pause');
  }

  openOverlay(o: 'map' | 'missions' | 'aliens' | 'achievements' | 'settings' | 'controls') {
    useGameStore.getState().setOverlay(o);
  }

  closeOverlay() {
    useGameStore.getState().setOverlay(null);
  }

  resume() {
    useGameStore.getState().setOverlay(null);
  }

  exitToMenu() {
    this.started = false;
    this.player.group.visible = false;
    useGameStore.setState({
      screen: 'menu',
      overlay: null,
      paused: false,
      mission: null,
      boss: null,
      dialogue: null,
    });
    audio.play('ui');
  }

  respawnPlayer() {
    const pos = this.checkpoint.clone();
    this.player.respawn(pos);
    useGameStore.setState({ overlay: null, paused: false });
    this.spawnCorePickups();
  }

  // ── DIALOGUE ───────────────────────────────────────────────
  private showDialogue(lines: { speaker: string; text: string }[], onDone: () => void) {
    if (!lines.length) {
      onDone();
      return;
    }
    this.dialogueCallback = onDone;
    useGameStore.getState().setDialogue({ lines, index: 0 });
    useGameStore.setState({ overlay: 'dialogue' });
    audio.play('dialogue');
  }

  advanceDialogue() {
    const d = useGameStore.getState().dialogue;
    if (!d) return;
    if (d.index + 1 < d.lines.length) {
      useGameStore.getState().setDialogue({ ...d, index: d.index + 1 });
      audio.play('dialogue');
    } else {
      const cb = this.dialogueCallback;
      this.dialogueCallback = null;
      useGameStore.getState().setDialogue(null);
      useGameStore.getState().setOverlay(null);
      if (cb) cb();
    }
  }

  // ── SAVE ───────────────────────────────────────────────────
  autosave() {
    if (!this.settings.autoSave) return;
    this.saveGame(false);
  }

  saveGame(manual: boolean) {
    if (!this.started) return;
    const data: SaveData = {
      version: 1,
      timestamp: Date.now(),
      chapter: this.chapter,
      missionIndex: this.missionIndex,
      unlockedAliens: this.omnitrix.toJSON(),
      currentAlien: this.player.alienId,
      level: this.level,
      xp: this.xp,
      credits: this.credits,
      health: this.player.health,
      energy: this.player.energy,
      position: { x: this.player.position.x, z: this.player.position.z },
      completedMissions: [...this.completedMissions],
      claimedContracts: [...this.claimedContracts],
      visitedZones: [...this.visitedZones],
      cores: this.stats.cores,
      collectedCores: [...this.collectedCores],
      achievements: this.achievements.toJSON(),
      stats: this.stats,
      storyComplete: this.storyComplete,
      playTime: this.playTime,
    };
    const ok = writeSave(data);
    useGameStore.setState({ saveExists: ok });
    if (manual) {
      this.notify(ok ? 'Game saved' : 'Save failed', ok ? 'Your progress is safe.' : 'Storage unavailable.');
      audio.play('ui');
    }
  }

  // ── FAST TRAVEL / INTERACT ─────────────────────────────────
  getTravelPoints() {
    return TRAVEL_POINTS.map((p) => ({
      ...p,
      unlocked: this.chapter >= p.chapter || p.chapter <= 1,
    }));
  }

  fastTravel(id: string) {
    const p = TRAVEL_POINTS.find((t) => t.id === id);
    if (!p) return;
    if (this.chapter < p.chapter && p.chapter > 1) {
      this.notify('Travel locked', `Unlocks in chapter ${p.chapter}`);
      return;
    }
    this.player.respawn(new THREE.Vector3(p.x, terrainHeight(p.x, p.z) + 2, p.z));
    this.player.cameraYaw = Math.PI;
    this.player.cameraPitch = 0.22;
    this.camera.position.set(p.x + 6, terrainHeight(p.x, p.z) + 7, p.z + 10);
    this.burst(this.player.position.clone().add(new THREE.Vector3(0, 1, 0)), '#7dffb0', 30);
    useGameStore.getState().setOverlay(null);
    this.notify(p.name, 'Fast travel complete');
    audio.play('transform');
  }

  interact() {
    if (!this.player) return;
    let nearest: NPC | null = null;
    let best = 5;
    for (const npc of this.npcs) {
      const d = npc.position.distanceTo(this.player.position);
      if (d < best) {
        best = d;
        nearest = npc;
      }
    }
    if (nearest) {
      this.showDialogue(nearest.lines, () => undefined);
      return;
    }
    for (const p of TRAVEL_POINTS) {
      const d = Math.hypot(this.player.position.x - p.x, this.player.position.z - p.z);
      if (d < 5) {
        this.openOverlay('map');
        return;
      }
    }
  }

  // ── LOOP ───────────────────────────────────────────────────
  private loop() {
    if (!this.ready) return;
    requestAnimationFrame(this.loop);
    const rawDt = this.clock.getDelta();
    const dt = Math.min(0.05, rawDt);
    this.time += dt;

    this.fpsFrames++;
    this.fpsTime += rawDt;
    if (this.fpsTime >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsTime);
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }

    const state = useGameStore.getState();
    const playing = state.screen === 'game' && this.started;

    if (playing) {
      this.playTime += dt;
      if (!state.overlay) {
        this.updateGameplay(dt);
      } else {
        this.updateWorld(dt, false);
        this.updateOverlayTimers(dt);
        if (state.overlay === 'dialogue' && this.player) this.updateDialogueCamera(dt);
      }
    } else {
      this.updateMenu(dt);
      this.updateWorld(dt, true);
    }

    this.updateEffects(dt);
    if (playing && this.player) {
      this.sky.update(dt, this.player.position, this.camera);
      this.props.setNight(this.sky.isNight ? 1 : 0);
    } else {
      this.sky.update(dt, this.camera.position, this.camera);
    }
    this.renderer.render(this.scene, this.camera);
    this.input.endFrame();
  }

  /** Keeps timers and the HUD alive when the game is paused behind a menu. */
  private updateOverlayTimers(dt: number) {
    if (!this.player) return;
    this.player.tickCooldowns(dt);
    this.hudTimer += dt;
    if (this.hudTimer > 0.12) {
      this.hudTimer = 0;
      this.syncHud();
    }
  }

  private updateGameplay(dt: number) {
    if (!this.player) return;
    this.player.update(dt);
    for (const e of [...this.enemies]) e.update(dt, this.player.position);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateClones(dt);
    this.updateMission(dt, dt);

    for (const npc of this.npcs) npc.update(dt, this.player.position);

    this.updateWorld(dt, true);

    // boss hud
    if (this.activeBoss && this.activeBoss.alive) {
      useGameStore.getState().setBoss({
        name: this.activeBoss.stats.name,
        hp: this.activeBoss.hp,
        max: this.activeBoss.maxHp,
        phase: this.activeBoss.hp / this.activeBoss.maxHp > 0.66 ? 1 : this.activeBoss.hp / this.activeBoss.maxHp > 0.33 ? 2 : 3,
      });
      if (this.activeBoss.hp < this.activeBoss.maxHp) this.bossDamage += 0;
    }

    // interaction prompt
    let prompt = '';
    for (const npc of this.npcs) {
      if (npc.position.distanceTo(this.player.position) < 4.2) {
        prompt = `Talk to ${npc.name}`;
        break;
      }
    }
    if (!prompt) {
      for (const p of this.nodeTravelPoints()) {
        if (Math.hypot(this.player.position.x - p.x, this.player.position.z - p.z) < 4.5) {
          prompt = 'Open map / fast travel';
          break;
        }
      }
    }
    this.lastInteraction = prompt;

    this.hudTimer += dt;
    if (this.hudTimer > 0.12) {
      this.hudTimer = 0;
      this.syncHud();
    }
    this.markerTimer += dt;
    if (this.markerTimer > 0.4) {
      this.markerTimer = 0;
      this.syncMarkers();
    }

    this.saveTimer -= dt;
    if (this.saveTimer <= 0) {
      this.saveTimer = 60;
      this.autosave();
    }
  }

  private nodeTravelPoints() {
    return TRAVEL_POINTS;
  }

  private updateWorld(dt: number, gameplay: boolean) {
    this.terrain.update(dt, this.time);
    this.props.update(dt, this.time);
    for (const p of this.pickups) p.update(dt);
    for (const d of this.destructibles) d.update(dt, this.time);
    if (this.missionMarker.visible) {
      this.missionMarker.rotation.y = this.time * 0.6;
      const s = 1 + Math.sin(this.time * 2) * 0.06;
      this.missionMarker.scale.set(s, 1, s);
    }
  }

  private updateEffects(dt: number) {
    // particles
    const attr = this.particleSystem.geometry.attributes.position as THREE.BufferAttribute;
    const colors = this.particleSystem.geometry.attributes.color as THREE.BufferAttribute;
    const pos = attr.array as Float32Array;
    const col = colors.array as Float32Array;
    let changed = false;
    for (let i = 0; i < this.particleData.max; i++) {
      if (this.particleData.life[i] > 0) {
        this.particleData.life[i] -= dt;
        pos[i * 3] += this.particleData.vel[i * 3] * dt;
        pos[i * 3 + 1] += this.particleData.vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += this.particleData.vel[i * 3 + 2] * dt;
        this.particleData.vel[i * 3 + 1] -= 10 * dt;
        if (this.particleData.life[i] <= 0) {
          pos[i * 3 + 1] = -1000;
          col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0;
        }
        changed = true;
      }
    }
    if (changed) {
      attr.needsUpdate = true;
      colors.needsUpdate = true;
    }
    // rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      if (r.grow === 0) {
        // travel pad idle ring
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(this.time * 2 + r.mesh.position.x) * 0.2;
        continue;
      }
      r.life -= dt;
      const t = 1 - r.life / r.max;
      r.mesh.scale.setScalar(0.25 + t * r.grow);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.7 * (1 - t));
      if (r.life <= 0) {
        r.mesh.removeFromParent();
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt);
      let hit = false;
      if (p.position.y < this.getHeight(p.position.x, p.position.z)) {
        hit = true;
      }
      if (!hit && p.owner === 'player') {
        for (const e of this.enemies) {
          if (!e.alive || p.hitSet.has(e)) continue;
          const center = e.position.clone();
          center.y += e.rig.height * 0.45;
          if (center.distanceTo(p.position) < e.radius + p.radius) {
            e.takeDamage(p.damage, { knockback: 4, from: p.position.clone(), crit: false });
            p.hitSet.add(e);
            this.burst(p.position, p.color, 10);
            hit = true;
            if (!p.pierce) break;
          }
        }
        if (!hit || p.pierce) {
          for (const d of [...this.destructibles]) {
            if (!d.alive || p.hitSet.has(d)) continue;
            const center = d.position.clone();
            center.y += 1;
            if (center.distanceTo(p.position) < d.radius + p.radius) {
              p.hitSet.add(d);
              this.damageDestructible(d, p.damage);
              hit = true;
              if (!p.pierce) break;
            }
          }
        }
      } else if (!hit && p.owner === 'enemy') {
        const center = this.player.position.clone();
        center.y += 1;
        if (center.distanceTo(p.position) < this.player.radius + p.radius) {
          this.player.takeDamage(p.damage, { from: p.position.clone(), ignoreBlock: false });
          if (this.activeBoss) this.bossDamage += p.damage;
          this.burst(p.position, p.color, 8);
          hit = true;
        }
      }
      if ((hit && !p.pierce) || p.dead) {
        if (hit) this.burst(p.position, p.color, 6);
        p.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.update(dt);
      const d = Math.hypot(p.position.x - this.player.position.x, p.position.z - this.player.position.z);
      if (d < 2.4 + this.player.radius) {
        if (p.id.startsWith('core-')) {
          this.collectedCores.add(p.id);
          this.stats.cores++;
          this.addXp(30);
          this.player.heal(8);
          if (this.stats.cores >= 10) this.achievements.unlock('collector');
          if (this.stats.cores >= 25) this.achievements.unlock('collector-25');
          audio.play('pickup');
        } else if (p.id.startsWith('mission-')) {
          this.missionProgress = Math.min(this.missionDef?.count ?? 99, this.missionProgress + 1);
          this.addXp(20);
          audio.play('pickup');
        } else if (p.kind === 'core') {
          this.addXp(25);
          this.stats.cores++;
          audio.play('pickup');
        } else if (p.kind === 'health') {
          this.player.heal(30);
          this.burst(p.position.clone().add(new THREE.Vector3(0, 1, 0)), '#ff5d6c', 12);
          audio.play('pickup');
        } else if (p.kind === 'energy') {
          this.player.addEnergy(45);
          this.burst(p.position.clone().add(new THREE.Vector3(0, 1, 0)), '#5dc8ff', 12);
          audio.play('pickup');
        }
        this.burst(p.position.clone().add(new THREE.Vector3(0, 1, 0)), '#7dffb0', 14);
        p.group.removeFromParent();
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateClones(dt: number) {
    for (let i = this.clones.length - 1; i >= 0; i--) {
      const c = this.clones[i];
      c.timer -= dt;
      const a = this.time * 1.6 + i * 2.5;
      const target = new THREE.Vector3(
        this.player.position.x + Math.cos(a) * 2.2,
        this.player.position.y,
        this.player.position.z + Math.sin(a) * 2.2,
      );
      c.group.position.lerp(target, 1 - Math.exp(-8 * dt));
      c.rig.group.rotation.y = this.time * 2;
      c.shoot -= dt;
      if (c.shoot <= 0) {
        c.shoot = 0.85;
        const alive = this.enemies.filter((e) => e.alive);
        if (alive.length) {
          let nearest = alive[0];
          let best = Infinity;
          for (const e of alive) {
            const d = e.position.distanceTo(this.player.position);
            if (d < best) {
              best = d;
              nearest = e;
            }
          }
          const dir = nearest.position.clone().sub(c.group.position).setY(0).normalize();
          this.spawnProjectile({
            position: c.group.position.clone().add(new THREE.Vector3(0, 1, 0)),
            direction: dir,
            speed: 30,
            damage: c.damage,
            color: this.player.def.colors.accent,
            style: this.player.def.projectile,
            owner: 'player',
            radius: 0.6,
            life: 2,
          });
        }
      }
      if (c.timer <= 0) {
        c.group.removeFromParent();
        this.clones.splice(i, 1);
      }
    }
  }

  private updateMission(dt: number, _dt2: number) {
    const def = this.missionDef;
    if (!def) return;
    if (this.missionState === 'complete') {
      this.missionDelay -= dt;
      if (this.missionDelay <= 0) {
        this.missionState = 'idle';
        this.advanceMission();
      }
      return;
    }
    if (this.missionState !== 'active' || !this.missionSpawned) return;

    const dist = Math.hypot(this.player.position.x - def.at[0], this.player.position.z - def.at[1]);
    if (def.type === 'goto' || def.type === 'talk') {
      this.missionProgress = dist < def.radius ? 1 : 0;
      if (dist < def.radius) this.completeMission();
    } else if (def.type === 'defeat' || def.type === 'boss') {
      this.missionProgress = Math.min(this.missionProgress, def.count ?? 1);
      if (def.type === 'defeat' && this.missionProgress >= (def.count ?? 0)) this.completeMission();
      if (def.type === 'boss' && this.missionProgress >= 1) this.completeMission();
    } else if (def.type === 'collect') {
      if (this.missionProgress >= (def.count ?? 0)) this.completeMission();
    } else if (def.type === 'survive') {
      this.surviveTimer += dt;
      if (this.surviveWave < 4 && this.surviveTimer > this.surviveWave * 9) {
        this.spawnSurviveWave();
      }
      this.missionProgress = Math.min(def.duration ?? 30, this.surviveTimer);
      if (this.surviveTimer >= (def.duration ?? 30)) this.completeMission();
    }
  }

  private updateDialogueCamera(dt: number) {
    const p = this.player.position;
    const a = this.time * 0.22;
    const dist = 6.4 + Math.sin(this.time * 0.4) * 1.2;
    const desired = new THREE.Vector3(
      p.x + Math.sin(a) * dist,
      p.y + 3.4 + Math.sin(this.time * 0.3) * 0.5,
      p.z + Math.cos(a) * dist,
    );
    this.camera.position.lerp(desired, 1 - Math.exp(-2.4 * dt));
    this.camera.lookAt(p.x, p.y + 1.5, p.z);
  }

  private updateMenu(dt: number) {
    const t = this.time * 0.12;
    const target = new THREE.Vector3(Math.sin(t) * 145, 62 + Math.sin(t * 0.6) * 8, Math.cos(t) * 145);
    this.camera.position.lerp(target, 1 - Math.exp(-1.6 * dt));
    this.camera.lookAt(0, 8, 0);
    if (this.player) this.player.group.visible = false;
  }

  // ── SIDE CONTRACTS ─────────────────────────────────────────
  private syncContracts() {
    const list = CONTRACTS.map((c) => {
      const done = Math.min(this.stats[c.counter], c.goal);
      return {
        id: c.id,
        title: c.title,
        brief: c.brief,
        progress: done,
        goal: c.goal,
        complete: done >= c.goal,
        claimed: this.claimedContracts.has(c.id),
        xp: c.xp,
        credits: c.credits,
      };
    });
    useGameStore.getState().setContracts(list);
  }

  claimContract(id: string) {
    const def = CONTRACTS.find((c) => c.id === id);
    if (!def) return;
    if (this.claimedContracts.has(def.id)) return;
    if (this.stats[def.counter] < def.goal) {
      this.notify('Contract not complete', `${this.stats[def.counter]} / ${def.goal}`);
      return;
    }
    this.claimedContracts.add(def.id);
    this.addXp(def.xp);
    this.credits += def.credits;
    this.syncContracts();
    useGameStore.getState().pushToast({
      kind: 'mission',
      title: 'Contract claimed',
      text: `${def.title} — +${def.xp} XP, +${def.credits} credits`,
    });
    audio.play('achievement');
    this.autosave();
  }

  // ── STORE SYNC ─────────────────────────────────────────────
  private syncHud() {
    if (!this.player) return;
    const def = this.player.def;
    const zone = this.zoneName();
    if (zone !== this.lastZone) {
      this.lastZone = zone;
      this.useZone(zone);
    }
    const hud = {
      health: Math.max(0, Math.round(this.player.health)),
      maxHealth: Math.round(this.player.maxHealth),
      energy: Math.round(this.player.energy),
      maxEnergy: Math.round(this.player.maxEnergy),
      level: this.level,
      xp: Math.round(this.xp),
      xpNext: this.xpNext,
      credits: this.credits,
      alienId: def.id,
      alienName: def.name,
      cooldown: this.player.transformCooldown,
      transforming: this.player.transforming > 0,
      transformProgress: this.player.transforming / 0.85,
      combo: this.player.combo,
      zone,
      fps: this.fps,
      interaction: this.lastInteraction,
      sprint: this.player.velocity.length() > this.player.moveSpeed * 1.2,
      flying: this.player.isFlying,
      blocking: this.player.blocking,
      cores: this.stats.cores,
      coresTotal: this.coreSpots.length,
      abilities: def.abilities.map((a, i) => ({
        name: a.name,
        desc: a.desc,
        cd: this.player.abilityCooldowns[i],
        max: a.cooldown,
        key: i === 0 ? 'K' : 'L',
        ready: this.player.abilityCooldowns[i] <= 0 && this.player.energy >= a.cost,
      })),
    };
    useGameStore.getState().setHud(hud);
    if (this.missionDef) {
      const surv = this.missionDef.type === 'survive';
      const total = surv ? (this.missionDef.duration ?? 30) : (this.missionDef.count ?? 0);
      useGameStore.getState().setMission({
        id: this.missionDef.id,
        title: this.missionDef.title,
        brief: this.missionDef.brief,
        progress: Math.min(this.missionProgress, total || 1),
        count: total,
        type: this.missionDef.type,
        active: this.missionState === 'active',
      });
    }
    useGameStore.setState({
      playerPos: { x: this.player.position.x, z: this.player.position.z },
      playerYaw: this.player.yaw,
      gameTime: this.sky?.hour ?? 12,
      weather: this.sky?.weatherLabel ?? 'Clear',
      zoneName: zone,
      chapter: this.chapter,
      stats: this.stats,
    });
    this.syncContracts();
  }

  private zoneName() {
    if (!this.player) return 'Bellwood';
    const x = this.player.position.x;
    const z = this.player.position.z;
    if (Math.hypot(x - 120, z + 120) < 60) return 'Plumber HQ';
    if (Math.hypot(x + 640, z - 460) < 140) return 'Forge of Creation';
    if (Math.hypot(x, z) < 250) return 'Bellwood City';
    const b = biomeAt(x, z);
    switch (b) {
      case 'forest':
        return 'Whispering Forest';
      case 'mountain':
        return 'Iron Ridge';
      case 'desert':
        return 'Rust Desert';
      case 'badlands':
        return 'Alien Badlands';
      case 'lake':
        return 'Mirror Lake';
      case 'forge':
        return 'Forge of Creation';
      default:
        return 'Bellwood Outskirts';
    }
  }

  private useZone(zone: string) {
    for (const r of REGIONS) {
      if (r.name === zone) {
        this.visitedZones.add(r.id);
        if (this.visitedZones.size >= REGIONS.length) this.achievements.unlock('explorer');
      }
    }
    useGameStore.getState().setHud({ zone });
  }

  private syncMarkers() {
    const markers: Marker[] = [];
    if (this.missionDef && this.missionState === 'active') {
      markers.push({ x: this.missionDef.at[0], z: this.missionDef.at[1], kind: 'mission', label: this.missionDef.title });
    }
    for (const p of this.getTravelPoints()) {
      if (p.unlocked) markers.push({ x: p.x, z: p.z, kind: 'fast-travel', label: p.name });
    }
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.isBoss) markers.push({ x: e.position.x, z: e.position.z, kind: 'boss', label: e.stats.name });
      else if (e.position.distanceTo(this.player.position) < 90) {
        markers.push({ x: e.position.x, z: e.position.z, kind: 'enemy' });
      }
    }
    useGameStore.setState({ markers });
  }

  refreshAlienStore() {
    const list: AlienSummary[] = ALIENS.map((a) => ({
      id: a.id,
      name: a.name,
      series: SERIES_LABEL[a.series],
      unlocked: this.omnitrix.isUnlocked(a.id),
      hint: a.unlock.hint,
      colors: a.colors,
      stats: a.stats,
      attack: a.attack,
      bio: a.bio,
      passive: a.passive,
      weakness: a.weakness,
      abilities: a.abilities.map((ab) => ({ name: ab.name, desc: ab.desc })),
    }));
    useGameStore.setState({
      aliens: list,
      unlockedAliens: list.filter((a) => a.unlocked).map((a) => a.id),
      currentAlien: this.player?.alienId ?? 'heatblast',
      selectedAlien: useGameStore.getState().selectedAlien,
    });
    this.achievements.unlock('five-aliens');
    if (this.omnitrix.unlocked.size >= ALIENS.length) this.achievements.unlock('all-aliens');
  }

  applySettings(s: Settings) {
    const prevQuality = this.settings.quality;
    this.settings = s;
    this.player?.setSettings(s);
    audio.setVolumes(s.sfxVolume, s.musicVolume);
    const preset = QUALITY_PRESETS[s.quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio));
    this.renderer.shadowMap.enabled = preset.shadows;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.scene.fog = new THREE.Fog(this.scene.fog ? (this.scene.fog as THREE.Fog).color : '#cfe8ff', 150, preset.drawDistance * 1.6);
    if (prevQuality !== s.quality) {
      this.sky?.setQuality(s.quality);
    }
    useGameStore.getState().setSettings(s);
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, QUALITY_PRESETS[this.settings.quality].pixelRatio),
    );
  };

  private onVisibility = () => {
    if (document.hidden && this.started) {
      useGameStore.getState().setOverlay('pause');
    }
  };

  private onAction = (action: string) => {
    const state = useGameStore.getState();
    if (state.screen !== 'game') return;
    if (action === 'pause') {
      if (state.overlay === 'dialogue' || state.overlay === 'gameover') return;
      if (state.overlay) this.closeOverlay();
      else useGameStore.getState().setOverlay('pause');
      return;
    }
    if (state.overlay) return;
    if (action === 'omnitrix') this.toggleOmnitrix();
    else if (action === 'map') this.openOverlay('map');
    else if (action === 'missions') this.openOverlay('missions');
    else if (action === 'interact') this.interact();
    else if (action === 'camera') {
      const modes: Settings['cameraMode'][] = ['follow', 'far', 'shoulder'];
      const idx = modes.indexOf(this.settings.cameraMode);
      const next = modes[(idx + 1) % modes.length];
      const s = { ...this.settings, cameraMode: next };
      this.applySettings(s);
      this.notify('Camera', next === 'follow' ? 'Follow' : next === 'far' ? 'Far' : 'Shoulder');
    }
  };

  dispose() {
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
  }
}

let gameInstance: Game | null = null;
export function setGame(g: Game | null) {
  gameInstance = g;
}
export function getGame() {
  return gameInstance;
}
