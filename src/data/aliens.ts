// ─────────────────────────────────────────────────────────────
// ALIEN DATABASE
// Every entry here is fully playable. To add a new alien, add a
// definition — the Omnitrix, combat and character builder all read
// from this table, so no other file needs to change.
// ─────────────────────────────────────────────────────────────

export type AlienSeries = 'original' | 'alien-force' | 'omniverse';

export type BodyType =
  | 'humanoid'
  | 'bulky'
  | 'slim'
  | 'quadruped'
  | 'tiny'
  | 'giant'
  | 'ghost'
  | 'blob'
  | 'crystal'
  | 'flyer'
  | 'mech';

export type ProjectileStyle =
  | 'fire'
  | 'ice'
  | 'energy'
  | 'sonic'
  | 'slime'
  | 'crystal'
  | 'web'
  | 'water'
  | 'gas'
  | 'void'
  | 'electric'
  | 'rock';

export type AbilityKind =
  | 'projectile'
  | 'aoe'
  | 'dash'
  | 'beam'
  | 'buff'
  | 'pull'
  | 'heal'
  | 'summon'
  | 'flight';

export interface AbilityDef {
  id: string;
  name: string;
  desc: string;
  kind: AbilityKind;
  cooldown: number;
  cost: number;
  damage?: number;
  radius?: number;
  speed?: number;
  count?: number;
  spread?: number;
  projectile?: ProjectileStyle;
  duration?: number;
  color?: string;
}

export interface AlienStats {
  power: number;
  speed: number;
  durability: number;
  energy: number;
  jump: number;
}

export interface AlienDef {
  id: string;
  name: string;
  series: AlienSeries;
  body: BodyType;
  scale: number;
  colors: { primary: string; secondary: string; accent: string; eye: string };
  stats: AlienStats;
  attack: 'melee' | 'ranged' | 'hybrid';
  projectile: ProjectileStyle;
  meleeRange: number;
  abilities: [AbilityDef, AbilityDef];
  passive: string;
  weakness: string;
  bio: string;
  unlock: { type: 'default' | 'chapter'; value?: number; hint: string };
}

const ability = (
  id: string,
  name: string,
  desc: string,
  kind: AbilityKind,
  opts: Partial<AbilityDef> = {},
): AbilityDef => ({ id, name, desc, kind, cooldown: 8, cost: 20, ...opts });

export const ALIENS: AlienDef[] = [
  // ── ORIGINAL SERIES ─────────────────────────────────────────
  {
    id: 'heatblast',
    name: 'Heatblast',
    series: 'original',
    body: 'humanoid',
    scale: 1.05,
    colors: { primary: '#ff5a1f', secondary: '#8d1b00', accent: '#ffd166', eye: '#ffe36e' },
    stats: { power: 8, speed: 5, durability: 6, energy: 9, jump: 5 },
    attack: 'ranged',
    projectile: 'fire',
    meleeRange: 2.2,
    abilities: [
      ability('fireball', 'Fireball', 'Hurl a blazing sphere that explodes on impact.', 'projectile', {
        cooldown: 4, cost: 14, damage: 26, speed: 34, count: 1, projectile: 'fire', color: '#ff7a1a',
      }),
      ability('flame-ring', 'Flame Ring', 'Erupt in a ring of fire, burning everything nearby.', 'aoe', {
        cooldown: 13, cost: 34, damage: 44, radius: 8, color: '#ff5a1f',
      }),
    ],
    passive: 'Immune to fire and lava; heat melts weak enemies.',
    weakness: 'Water and ice damage are doubled.',
    bio: 'A Pyronite from Pyros. Heatblast can throw fire, surf on flames and go supernova when pushed.',
    unlock: { type: 'default', hint: 'Starter alien' },
  },
  {
    id: 'four-arms',
    name: 'Four Arms',
    series: 'original',
    body: 'bulky',
    scale: 1.22,
    colors: { primary: '#c0392b', secondary: '#7b241c', accent: '#f5cba7', eye: '#ffd54f' },
    stats: { power: 10, speed: 4, durability: 9, energy: 6, jump: 4 },
    attack: 'melee',
    projectile: 'rock',
    meleeRange: 3.0,
    abilities: [
      ability('quad-slam', 'Quad Slam', 'Bring all four fists down in a shockwave.', 'aoe', {
        cooldown: 8, cost: 22, damage: 42, radius: 7, color: '#e67e22',
      }),
      ability('shock-clap', 'Shock Clap', 'A thunderous clap that stuns enemies.', 'aoe', {
        cooldown: 14, cost: 30, damage: 30, radius: 10, color: '#ffca28',
      }),
    ],
    passive: 'Massive melee damage and knockback.',
    weakness: 'Slow; struggles against flying enemies.',
    bio: 'A Tetramand from Khoros. Four arms, four fists and enough strength to bench-press a tank.',
    unlock: { type: 'default', hint: 'Starter alien' },
  },
  {
    id: 'xlr8',
    name: 'XLR8',
    series: 'original',
    body: 'slim',
    scale: 1.0,
    colors: { primary: '#1f6fd1', secondary: '#123d73', accent: '#8fd3ff', eye: '#111111' },
    stats: { power: 5, speed: 10, durability: 4, energy: 7, jump: 8 },
    attack: 'melee',
    projectile: 'energy',
    meleeRange: 2.4,
    abilities: [
      ability('speed-dash', 'Speed Dash', 'Blur forward, shredding anything in the path.', 'dash', {
        cooldown: 5, cost: 16, damage: 30, speed: 46, duration: 0.45, color: '#57c7ff',
      }),
      ability('whirlwind', 'Whirlwind', 'Spin at supersonic speed to knock enemies away.', 'aoe', {
        cooldown: 12, cost: 28, damage: 36, radius: 8, color: '#8fd3ff',
      }),
    ],
    passive: 'Fastest runner in the roster; huge jump.',
    weakness: 'Low health and durability.',
    bio: 'A Kineceleran from Kinet. XLR8 moves so fast the world seems to stop around him.',
    unlock: { type: 'default', hint: 'Starter alien' },
  },
  {
    id: 'diamondhead',
    name: 'Diamondhead',
    series: 'original',
    body: 'crystal',
    scale: 1.15,
    colors: { primary: '#3fc1c9', secondary: '#1b6b72', accent: '#d6fbff', eye: '#7dffb0' },
    stats: { power: 8, speed: 5, durability: 10, energy: 7, jump: 5 },
    attack: 'hybrid',
    projectile: 'crystal',
    meleeRange: 2.6,
    abilities: [
      ability('shard-volley', 'Shard Volley', 'Fire a fan of razor-sharp crystal shards.', 'projectile', {
        cooldown: 5, cost: 16, damage: 16, speed: 40, count: 5, spread: 0.35, projectile: 'crystal', color: '#a9f7ff',
      }),
      ability('crystal-wall', 'Crystal Wall', 'Raise a crystal barricade and blast outward.', 'aoe', {
        cooldown: 14, cost: 30, damage: 34, radius: 7, color: '#3fc1c9',
      }),
    ],
    passive: 'Armored crystal body regenerates out of combat.',
    weakness: 'Sonic attacks shatter his armor.',
    bio: 'A Petrosapien from Petropia. Diamondhead grows blades and walls of indestructible crystal.',
    unlock: { type: 'default', hint: 'Starter alien' },
  },
  {
    id: 'cannonbolt',
    name: 'Cannonbolt',
    series: 'original',
    body: 'blob',
    scale: 1.1,
    colors: { primary: '#f2c744', secondary: '#8a6d1f', accent: '#fff4b8', eye: '#2b2b2b' },
    stats: { power: 7, speed: 6, durability: 9, energy: 6, jump: 6 },
    attack: 'melee',
    projectile: 'rock',
    meleeRange: 2.4,
    abilities: [
      ability('roll-out', 'Roll Out', 'Curl into a cannonball and bowl through enemies.', 'dash', {
        cooldown: 7, cost: 20, damage: 40, speed: 38, duration: 0.7, color: '#f2c744',
      }),
      ability('ground-bounce', 'Ground Bounce', 'Slam the ground and ricochet in all directions.', 'aoe', {
        cooldown: 12, cost: 26, damage: 32, radius: 9, color: '#ffe082',
      }),
    ],
    passive: 'Arburian armor absorbs impacts.',
    weakness: 'Hard to steer at top speed.',
    bio: 'An Arburian Pelarota from Arburia. Cannonbolt is a living wrecking ball wrapped in armor.',
    unlock: { type: 'default', hint: 'Starter alien' },
  },
  {
    id: 'wildmutt',
    name: 'Wildmutt',
    series: 'original',
    body: 'quadruped',
    scale: 1.0,
    colors: { primary: '#e07a1f', secondary: '#7a3a08', accent: '#ffd08a', eye: '#111111' },
    stats: { power: 7, speed: 8, durability: 6, energy: 5, jump: 7 },
    attack: 'melee',
    projectile: 'sonic',
    meleeRange: 2.4,
    abilities: [
      ability('pounce', 'Pounce', 'Leap at the nearest enemy and maul it.', 'dash', {
        cooldown: 6, cost: 18, damage: 34, speed: 30, duration: 0.5, color: '#ffb74d',
      }),
      ability('sonar-howl', 'Sonar Howl', 'A howl that reveals and stuns nearby enemies.', 'aoe', {
        cooldown: 12, cost: 24, damage: 18, radius: 12, color: '#ffe082',
      }),
    ],
    passive: 'Senses enemies through walls; excellent tracker.',
    weakness: 'Cannot speak; no ranged attack.',
    bio: 'A Vulpimancer from Vulpin. Blind, but sees the world through scent and sound.',
    unlock: { type: 'chapter', value: 2, hint: 'Complete Chapter 2' },
  },
  {
    id: 'upgrade',
    name: 'Upgrade',
    series: 'original',
    body: 'mech',
    scale: 1.12,
    colors: { primary: '#1b1b1b', secondary: '#0a0a0a', accent: '#3dff8b', eye: '#7dffb0' },
    stats: { power: 7, speed: 6, durability: 8, energy: 8, jump: 5 },
    attack: 'hybrid',
    projectile: 'energy',
    meleeRange: 2.6,
    abilities: [
      ability('tech-surge', 'Tech Surge', 'Blast a beam of living circuitry.', 'beam', {
        cooldown: 7, cost: 22, damage: 38, radius: 1.5, speed: 60, color: '#3dff8b',
      }),
      ability('overclock', 'Overclock', 'Merge with machines to boost power and speed.', 'buff', {
        cooldown: 18, cost: 26, duration: 8, color: '#3dff8b',
      }),
    ],
    passive: 'Can interface with and overload technology.',
    weakness: 'Vulnerable to EMP and magnetic attacks.',
    bio: 'A Galvanic Mechamorph from Galvan B. Upgrade can possess and upgrade any machine.',
    unlock: { type: 'chapter', value: 3, hint: 'Complete Chapter 3' },
  },
  {
    id: 'ghostfreak',
    name: 'Ghostfreak',
    series: 'original',
    body: 'ghost',
    scale: 1.05,
    colors: { primary: '#e8e8e8', secondary: '#9b9b9b', accent: '#6b2fa0', eye: '#b388ff' },
    stats: { power: 6, speed: 7, durability: 4, energy: 9, jump: 6 },
    attack: 'melee',
    projectile: 'void',
    meleeRange: 2.4,
    abilities: [
      ability('phase', 'Phase Shift', 'Turn intangible and slip through enemies.', 'buff', {
        cooldown: 10, cost: 22, duration: 4, color: '#b388ff',
      }),
      ability('fear-drain', 'Fear Drain', 'Drain life from everything nearby.', 'heal', {
        cooldown: 14, cost: 30, damage: 28, radius: 7, color: '#6b2fa0',
      }),
    ],
    passive: 'Phases through walls and enemy attacks.',
    weakness: 'Sunlight burns him; low durability.',
    bio: 'An Ectonurite from Anur Phaetos. Ghostfreak lives between dimensions — and has his own plans.',
    unlock: { type: 'chapter', value: 4, hint: 'Complete Chapter 4' },
  },
  {
    id: 'grey-matter',
    name: 'Grey Matter',
    series: 'original',
    body: 'tiny',
    scale: 0.55,
    colors: { primary: '#7a8b6f', secondary: '#4a5542', accent: '#c8d6b9', eye: '#9cff57' },
    stats: { power: 3, speed: 7, durability: 3, energy: 8, jump: 7 },
    attack: 'melee',
    projectile: 'energy',
    meleeRange: 1.4,
    abilities: [
      ability('mind-blast', 'Mind Blast', 'A concentrated psionic pulse.', 'projectile', {
        cooldown: 5, cost: 14, damage: 22, speed: 30, count: 1, projectile: 'energy', color: '#9cff57',
      }),
      ability('override', 'Override', 'Hack nearby machines to fight for you.', 'summon', {
        cooldown: 16, cost: 28, damage: 24, radius: 10, duration: 12, color: '#9cff57',
      }),
    ],
    passive: 'Genius intellect; tiny hitbox.',
    weakness: 'Very low health and melee power.',
    bio: 'A Galvan from Galvan Prime. Grey Matter is the smartest thing in the Omnitrix.',
    unlock: { type: 'chapter', value: 3, hint: 'Complete Chapter 3' },
  },
  {
    id: 'stinkfly',
    name: 'Stinkfly',
    series: 'original',
    body: 'flyer',
    scale: 1.05,
    colors: { primary: '#8bc34a', secondary: '#4d6b1f', accent: '#dcedc8', eye: '#ff7043' },
    stats: { power: 5, speed: 8, durability: 4, energy: 8, jump: 9 },
    attack: 'ranged',
    projectile: 'slime',
    meleeRange: 2.0,
    abilities: [
      ability('slime-shot', 'Slime Shot', 'Lob sticky goo that slows enemies.', 'projectile', {
        cooldown: 3, cost: 10, damage: 14, speed: 32, count: 1, projectile: 'slime', color: '#aed581',
      }),
      ability('flight', 'Flight', 'Take to the air and rain goo from above.', 'flight', {
        cooldown: 10, cost: 20, duration: 6, color: '#c5e1a5',
      }),
    ],
    passive: 'Flies; great for reaching rooftops.',
    weakness: 'Fragile wings; weak in melee.',
    bio: 'A Lepidopterran from Lepidopterra. Stinkfly flies, spits goo and smells exactly as advertised.',
    unlock: { type: 'chapter', value: 2, hint: 'Complete Chapter 2' },
  },
  {
    id: 'ripjaws',
    name: 'Ripjaws',
    series: 'original',
    body: 'humanoid',
    scale: 1.12,
    colors: { primary: '#1f7a8c', secondary: '#0d3f4a', accent: '#a8e6ef', eye: '#ffeb3b' },
    stats: { power: 8, speed: 6, durability: 7, energy: 6, jump: 5 },
    attack: 'melee',
    projectile: 'water',
    meleeRange: 2.6,
    abilities: [
      ability('water-jet', 'Water Jet', 'Blast a high-pressure stream of water.', 'beam', {
        cooldown: 6, cost: 18, damage: 32, radius: 1.4, speed: 55, color: '#4dd0e1',
      }),
      ability('feeding-frenzy', 'Feeding Frenzy', 'A savage biting flurry.', 'dash', {
        cooldown: 9, cost: 24, damage: 44, speed: 26, duration: 0.6, color: '#a8e6ef',
      }),
    ],
    passive: 'Breathes underwater and swims at speed.',
    weakness: 'Dries out on land — energy drains faster.',
    bio: 'A Piscciss Volann from Piscciss. Ripjaws is all teeth, and the ocean is his territory.',
    unlock: { type: 'chapter', value: 4, hint: 'Complete Chapter 4' },
  },
  {
    id: 'wildvine',
    name: 'Wildvine',
    series: 'original',
    body: 'humanoid',
    scale: 1.1,
    colors: { primary: '#2e7d32', secondary: '#1b5e20', accent: '#a5d6a7', eye: '#ffd54f' },
    stats: { power: 6, speed: 6, durability: 7, energy: 8, jump: 7 },
    attack: 'hybrid',
    projectile: 'slime',
    meleeRange: 3.2,
    abilities: [
      ability('vine-whip', 'Vine Whip', 'Lash out with stretching vines.', 'projectile', {
        cooldown: 4, cost: 14, damage: 24, speed: 38, count: 1, projectile: 'slime', color: '#66bb6a',
      }),
      ability('spore-cloud', 'Spore Cloud', 'Release sleep spores in a wide cloud.', 'aoe', {
        cooldown: 13, cost: 28, damage: 20, radius: 9, color: '#81c784',
      }),
    ],
    passive: 'Regenerates and grapples across gaps.',
    weakness: 'Fire burns through vines.',
    bio: 'A Methanosian from Methanos. Wildvine is a walking jungle with a sense of humor.',
    unlock: { type: 'chapter', value: 3, hint: 'Complete Chapter 3' },
  },
  {
    id: 'blitzwolfer',
    name: 'Blitzwolfer',
    series: 'original',
    body: 'quadruped',
    scale: 1.15,
    colors: { primary: '#5d4037', secondary: '#3e2723', accent: '#d7ccc8', eye: '#ffca28' },
    stats: { power: 8, speed: 7, durability: 7, energy: 7, jump: 6 },
    attack: 'hybrid',
    projectile: 'sonic',
    meleeRange: 2.6,
    abilities: [
      ability('sonic-howl', 'Sonic Howl', 'A howl that tears through armor.', 'aoe', {
        cooldown: 9, cost: 24, damage: 32, radius: 11, color: '#ffd54f',
      }),
      ability('lobo-charge', 'Lobo Charge', 'Charge on all fours and tackle.', 'dash', {
        cooldown: 6, cost: 18, damage: 36, speed: 34, duration: 0.5, color: '#d7ccc8',
      }),
    ],
    passive: 'Tracks by scent and hears everything.',
    weakness: 'Sonic attacks can be reflected.',
    bio: 'A Loboan from Luna Lobo. Blitzwolfer is a werewolf with a sonic boom for a voice.',
    unlock: { type: 'chapter', value: 4, hint: 'Complete Chapter 4' },
  },
  {
    id: 'upchuck',
    name: 'Upchuck',
    series: 'original',
    body: 'blob',
    scale: 0.9,
    colors: { primary: '#7cb342', secondary: '#33691e', accent: '#dcedc8', eye: '#ffeb3b' },
    stats: { power: 6, speed: 5, durability: 6, energy: 9, jump: 5 },
    attack: 'ranged',
    projectile: 'slime',
    meleeRange: 1.8,
    abilities: [
      ability('spit-bomb', 'Spit Bomb', 'Swallow debris and spit it back as a bomb.', 'projectile', {
        cooldown: 4, cost: 12, damage: 30, speed: 28, count: 1, projectile: 'slime', color: '#9ccc65',
      }),
      ability('bomb-barrage', 'Bomb Barrage', 'A rapid volley of explosive gulps.', 'projectile', {
        cooldown: 11, cost: 30, damage: 18, speed: 30, count: 6, spread: 0.5, projectile: 'slime', color: '#aed581',
      }),
    ],
    passive: 'Can eat almost anything and weaponize it.',
    weakness: 'Poor mobility; fragile stomach.',
    bio: 'A Gourmand from Peptos XI. Upchuck eats the problem, then spits it back out.',
    unlock: { type: 'chapter', value: 5, hint: 'Complete Chapter 5' },
  },
  {
    id: 'way-big',
    name: 'Way Big',
    series: 'original',
    body: 'giant',
    scale: 2.3,
    colors: { primary: '#e0e0e0', secondary: '#9e9e9e', accent: '#4dd0e1', eye: '#ff5252' },
    stats: { power: 10, speed: 4, durability: 10, energy: 8, jump: 4 },
    attack: 'hybrid',
    projectile: 'energy',
    meleeRange: 5.0,
    abilities: [
      ability('cosmic-ray', 'Cosmic Ray', 'Fire a colossal beam from his chest.', 'beam', {
        cooldown: 10, cost: 34, damage: 70, radius: 3.0, speed: 70, color: '#4dd0e1',
      }),
      ability('titan-stomp', 'Titan Stomp', 'A building-flattening stomp.', 'aoe', {
        cooldown: 12, cost: 30, damage: 50, radius: 16, color: '#4dd0e1',
      }),
    ],
    passive: 'Colossal size and strength; can fight kaiju.',
    weakness: 'A huge target; slow indoors.',
    bio: 'A To’kustar from To’kustar. Way Big is 60 metres of justice with a cosmic ray.',
    unlock: { type: 'chapter', value: 5, hint: 'Complete Chapter 5' },
  },

  // ── ALIEN FORCE / ULTIMATE ALIEN ────────────────────────────
  {
    id: 'swampfire',
    name: 'Swampfire',
    series: 'alien-force',
    body: 'humanoid',
    scale: 1.2,
    colors: { primary: '#558b2f', secondary: '#33691e', accent: '#ff7043', eye: '#ffeb3b' },
    stats: { power: 8, speed: 6, durability: 8, energy: 8, jump: 6 },
    attack: 'hybrid',
    projectile: 'fire',
    meleeRange: 2.8,
    abilities: [
      ability('methane-blast', 'Methane Blast', 'Ignite a burst of methane gas.', 'projectile', {
        cooldown: 5, cost: 16, damage: 28, speed: 32, count: 1, projectile: 'fire', color: '#ff7043',
      }),
      ability('root-grasp', 'Root Grasp', 'Roots erupt and hold enemies in place.', 'aoe', {
        cooldown: 12, cost: 28, damage: 24, radius: 9, color: '#8bc34a',
      }),
    ],
    passive: 'Regenerates quickly; immune to fire.',
    weakness: 'Ice freezes his regeneration.',
    bio: 'A Methanosian from Methanos. Swampfire hits like a tree and heals like a forest.',
    unlock: { type: 'chapter', value: 5, hint: 'Complete Chapter 5' },
  },
  {
    id: 'big-chill',
    name: 'Big Chill',
    series: 'alien-force',
    body: 'ghost',
    scale: 1.15,
    colors: { primary: '#1565c0', secondary: '#0d47a1', accent: '#b3e5fc', eye: '#80d8ff' },
    stats: { power: 6, speed: 8, durability: 4, energy: 9, jump: 9 },
    attack: 'ranged',
    projectile: 'ice',
    meleeRange: 2.2,
    abilities: [
      ability('ice-breath', 'Ice Breath', 'Freeze enemies solid with a cold exhale.', 'beam', {
        cooldown: 6, cost: 20, damage: 30, radius: 1.6, speed: 45, color: '#81d4fa',
      }),
      ability('phase-flight', 'Phase Flight', 'Turn intangible and fly through attacks.', 'flight', {
        cooldown: 12, cost: 24, duration: 6, color: '#b3e5fc',
      }),
    ],
    passive: 'Flies and phases through solid matter.',
    weakness: 'Fire and heat damage him badly.',
    bio: 'A Necrofriggian from Kylmyys. Big Chill is a moth of ice that can walk through walls.',
    unlock: { type: 'chapter', value: 5, hint: 'Complete Chapter 5' },
  },
  {
    id: 'humungousaur',
    name: 'Humungousaur',
    series: 'alien-force',
    body: 'bulky',
    scale: 1.45,
    colors: { primary: '#6d4c41', secondary: '#4e342e', accent: '#bcaaa4', eye: '#ffd54f' },
    stats: { power: 10, speed: 4, durability: 10, energy: 7, jump: 4 },
    attack: 'melee',
    projectile: 'rock',
    meleeRange: 3.6,
    abilities: [
      ability('dino-slam', 'Dino Slam', 'A ground-shaking double-fist slam.', 'aoe', {
        cooldown: 8, cost: 24, damage: 46, radius: 9, color: '#a1887f',
      }),
      ability('grow', 'Growth Spurt', 'Grow even larger, boosting power and reach.', 'buff', {
        cooldown: 20, cost: 30, duration: 9, color: '#ffb74d',
      }),
    ],
    passive: 'Grows up to 18 metres tall.',
    weakness: 'Indoors he can barely move.',
    bio: 'A Vaxasaurian from Terradino. Humungousaur is a dinosaur with a hero complex.',
    unlock: { type: 'chapter', value: 5, hint: 'Complete Chapter 5' },
  },
  {
    id: 'echo-echo',
    name: 'Echo Echo',
    series: 'alien-force',
    body: 'tiny',
    scale: 0.8,
    colors: { primary: '#9e9e9e', secondary: '#616161', accent: '#e0e0e0', eye: '#4dd0e1' },
    stats: { power: 5, speed: 6, durability: 4, energy: 9, jump: 5 },
    attack: 'ranged',
    projectile: 'sonic',
    meleeRange: 1.8,
    abilities: [
      ability('sonic-scream', 'Sonic Scream', 'A wall of sound that staggers enemies.', 'aoe', {
        cooldown: 6, cost: 18, damage: 26, radius: 10, color: '#4dd0e1',
      }),
      ability('clone-army', 'Clone Army', 'Split into a squad of sonic duplicates.', 'summon', {
        cooldown: 15, cost: 30, damage: 20, radius: 8, duration: 12, color: '#b0bec5',
      }),
    ],
    passive: 'Duplicates himself; sound attacks hit in all directions.',
    weakness: 'Very fragile individually.',
    bio: 'A Sonorosian from Sonorosia. Echo Echo is one small alien and a very loud army.',
    unlock: { type: 'chapter', value: 5, hint: 'Complete Chapter 5' },
  },
  {
    id: 'jetray',
    name: 'Jetray',
    series: 'alien-force',
    body: 'flyer',
    scale: 1.1,
    colors: { primary: '#c62828', secondary: '#7f1d1d', accent: '#ffcdd2', eye: '#ffeb3b' },
    stats: { power: 6, speed: 10, durability: 5, energy: 8, jump: 10 },
    attack: 'ranged',
    projectile: 'energy',
    meleeRange: 2.0,
    abilities: [
      ability('neuro-shock', 'Neuro Shock', 'Twin eye beams of neural energy.', 'beam', {
        cooldown: 5, cost: 18, damage: 30, radius: 1.4, speed: 65, color: '#ff5252',
      }),
      ability('super-flight', 'Super Flight', 'Blast into the sky at hypersonic speed.', 'flight', {
        cooldown: 9, cost: 18, duration: 7, color: '#ff8a80',
      }),
    ],
    passive: 'Fastest flyer; fires beams from his eyes.',
    weakness: 'Weak on the ground.',
    bio: 'An Aerophibian from Aeropela. Jetray is built for speed and hypersonic strafing runs.',
    unlock: { type: 'chapter', value: 5, hint: 'Complete Chapter 5' },
  },
  {
    id: 'chromastone',
    name: 'Chromastone',
    series: 'alien-force',
    body: 'crystal',
    scale: 1.2,
    colors: { primary: '#7b1fa2', secondary: '#4a148c', accent: '#e1bee7', eye: '#ea80fc' },
    stats: { power: 8, speed: 6, durability: 9, energy: 9, jump: 5 },
    attack: 'hybrid',
    projectile: 'crystal',
    meleeRange: 2.6,
    abilities: [
      ability('prism-blast', 'Prism Blast', 'Refract energy into a searing rainbow beam.', 'beam', {
        cooldown: 7, cost: 24, damage: 40, radius: 1.8, speed: 55, color: '#ce93d8',
      }),
      ability('absorb', 'Absorb', 'Drink incoming energy and heal.', 'heal', {
        cooldown: 14, cost: 20, damage: 0, radius: 6, color: '#ba68c8',
      }),
    ],
    passive: 'Absorbs energy attacks and converts them to health.',
    weakness: 'Physical impacts crack his body.',
    bio: 'A Crystalsapien from Petropia. Chromastone is a living prism and the guardian of his people.',
    unlock: { type: 'chapter', value: 5, hint: 'Complete Chapter 5' },
  },
  {
    id: 'brainstorm',
    name: 'Brainstorm',
    series: 'alien-force',
    body: 'mech',
    scale: 1.15,
    colors: { primary: '#c2703f', secondary: '#7a3f1d', accent: '#ffcc80', eye: '#4dd0e1' },
    stats: { power: 5, speed: 5, durability: 6, energy: 10, jump: 5 },
    attack: 'ranged',
    projectile: 'electric',
    meleeRange: 2.2,
    abilities: [
      ability('brain-blast', 'Brain Blast', 'A focused telekinetic lance.', 'projectile', {
        cooldown: 4, cost: 14, damage: 26, speed: 38, count: 1, projectile: 'electric', color: '#4dd0e1',
      }),
      ability('neural-storm', 'Neural Storm', 'Overload every mind in range.', 'aoe', {
        cooldown: 13, cost: 32, damage: 34, radius: 11, color: '#80deea',
      }),
    ],
    passive: 'Genius tactician; strongest energy pool.',
    weakness: 'Physically weak.',
    bio: 'A Cerebrocrustacean from Encephalonus IV. Brainstorm thinks in four dimensions.',
    unlock: { type: 'chapter', value: 6, hint: 'Complete Chapter 6' },
  },
  {
    id: 'goop',
    name: 'Goop',
    series: 'alien-force',
    body: 'blob',
    scale: 1.0,
    colors: { primary: '#7cb342', secondary: '#33691e', accent: '#c5e1a5', eye: '#aeea00' },
    stats: { power: 6, speed: 6, durability: 5, energy: 8, jump: 7 },
    attack: 'melee',
    projectile: 'slime',
    meleeRange: 2.2,
    abilities: [
      ability('acid-splash', 'Acid Splash', 'Fling corrosive goo.', 'projectile', {
        cooldown: 4, cost: 12, damage: 20, speed: 28, count: 3, spread: 0.3, projectile: 'slime', color: '#aed581',
      }),
      ability('slime-surf', 'Slime Surf', 'Flatten into a wave of goo.', 'dash', {
        cooldown: 8, cost: 20, damage: 30, speed: 30, duration: 0.8, color: '#9ccc65',
      }),
    ],
    passive: 'Splits and reforms; immune to physical hits while flat.',
    weakness: 'Wind and cold slow him down.',
    bio: 'A Polymorph from Viscosia. Goop is a pile of anti-gravity goo with a tiny controller.',
    unlock: { type: 'chapter', value: 6, hint: 'Complete Chapter 6' },
  },
  {
    id: 'alien-x',
    name: 'Alien X',
    series: 'alien-force',
    body: 'giant',
    scale: 2.0,
    colors: { primary: '#111111', secondary: '#000000', accent: '#e0e0e0', eye: '#ffffff' },
    stats: { power: 10, speed: 6, durability: 10, energy: 10, jump: 6 },
    attack: 'hybrid',
    projectile: 'void',
    meleeRange: 4.0,
    abilities: [
      ability('reality-punch', 'Reality Punch', 'A punch that rewrites the space it hits.', 'aoe', {
        cooldown: 12, cost: 40, damage: 90, radius: 14, color: '#b39ddb',
      }),
      ability('celestial-beam', 'Celestial Beam', 'A beam of pure creation.', 'beam', {
        cooldown: 18, cost: 50, damage: 120, radius: 3, speed: 80, color: '#ffffff',
      }),
    ],
    passive: 'Near-omnipotent — but the personalities must agree.',
    weakness: 'Slow to act; abilities cost huge energy.',
    bio: 'A Celestialsapien from the Forge of Creation. Alien X can do anything — if his two voices agree.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'rath',
    name: 'Rath',
    series: 'alien-force',
    body: 'bulky',
    scale: 1.25,
    colors: { primary: '#e65100', secondary: '#bf360c', accent: '#ffcc80', eye: '#ffeb3b' },
    stats: { power: 9, speed: 6, durability: 8, energy: 5, jump: 5 },
    attack: 'melee',
    projectile: 'rock',
    meleeRange: 3.0,
    abilities: [
      ability('rage-charge', 'Rage Charge', 'Charge fist-first at the enemy.', 'dash', {
        cooldown: 6, cost: 16, damage: 44, speed: 36, duration: 0.5, color: '#ff7043',
      }),
      ability('wrath-slam', 'Wrath Slam', 'Pound the ground until it cracks.', 'aoe', {
        cooldown: 10, cost: 24, damage: 40, radius: 8, color: '#ffab40',
      }),
    ],
    passive: 'Gets stronger as his health drops.',
    weakness: 'No ranged options; reckless.',
    bio: 'An Appoplexian from Appoplexia. Rath is angry. Rath is always angry.',
    unlock: { type: 'chapter', value: 6, hint: 'Complete Chapter 6' },
  },
  {
    id: 'lodestar',
    name: 'Lodestar',
    series: 'alien-force',
    body: 'mech',
    scale: 1.25,
    colors: { primary: '#37474f', secondary: '#212121', accent: '#ffc107', eye: '#ffd54f' },
    stats: { power: 7, speed: 5, durability: 9, energy: 8, jump: 4 },
    attack: 'ranged',
    projectile: 'electric',
    meleeRange: 2.6,
    abilities: [
      ability('magnet-pulse', 'Magnet Pulse', 'Yank enemies toward you with magnetism.', 'pull', {
        cooldown: 8, cost: 20, damage: 18, radius: 12, color: '#ffc107',
      }),
      ability('lodestone-crush', 'Lodestone Crush', 'Crush a target in a magnetic field.', 'aoe', {
        cooldown: 13, cost: 30, damage: 40, radius: 8, color: '#ffd54f',
      }),
    ],
    passive: 'Controls metal and magnetic fields.',
    weakness: 'Non-metal enemies resist his pull.',
    bio: 'A Biosovortian from an unknown system. Lodestar is a walking magnetic field.',
    unlock: { type: 'chapter', value: 6, hint: 'Complete Chapter 6' },
  },
  {
    id: 'ultimate-swampfire',
    name: 'Ultimate Swampfire',
    series: 'alien-force',
    body: 'bulky',
    scale: 1.4,
    colors: { primary: '#33691e', secondary: '#1b5e20', accent: '#ff6d00', eye: '#ffea00' },
    stats: { power: 9, speed: 6, durability: 9, energy: 9, jump: 5 },
    attack: 'hybrid',
    projectile: 'fire',
    meleeRange: 3.2,
    abilities: [
      ability('napalm-burst', 'Napalm Burst', 'Explosive blue flames everywhere.', 'aoe', {
        cooldown: 9, cost: 30, damage: 55, radius: 11, color: '#ff6d00',
      }),
      ability('fire-vines', 'Fire Vines', 'Flaming roots that seek enemies.', 'projectile', {
        cooldown: 5, cost: 18, damage: 30, speed: 34, count: 4, spread: 0.4, projectile: 'fire', color: '#ffab40',
      }),
    ],
    passive: 'Evolved regeneration and explosive firepower.',
    weakness: 'Energy hungry.',
    bio: 'Swampfire’s evolved form — a walking forest fire that refuses to die.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'ultimate-humungousaur',
    name: 'Ultimate Humungousaur',
    series: 'alien-force',
    body: 'giant',
    scale: 2.1,
    colors: { primary: '#4e342e', secondary: '#2d1b16', accent: '#ff8f00', eye: '#ffeb3b' },
    stats: { power: 10, speed: 5, durability: 10, energy: 8, jump: 4 },
    attack: 'hybrid',
    projectile: 'rock',
    meleeRange: 4.4,
    abilities: [
      ability('missile-volley', 'Missile Volley', 'Launch bone missiles from his arms.', 'projectile', {
        cooldown: 7, cost: 24, damage: 34, speed: 42, count: 4, spread: 0.2, projectile: 'rock', color: '#ffb74d',
      }),
      ability('meteor-slam', 'Meteor Slam', 'Leap and crash down like a meteor.', 'aoe', {
        cooldown: 12, cost: 34, damage: 70, radius: 14, color: '#ff8f00',
      }),
    ],
    passive: 'Armored hide and projectile bone growths.',
    weakness: 'Slow turning circle.',
    bio: 'Evolved Vaxasaurian: a living siege engine with a bad attitude.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'ultimate-echo-echo',
    name: 'Ultimate Echo Echo',
    series: 'alien-force',
    body: 'mech',
    scale: 1.2,
    colors: { primary: '#546e7a', secondary: '#263238', accent: '#00e5ff', eye: '#00e5ff' },
    stats: { power: 7, speed: 6, durability: 8, energy: 10, jump: 5 },
    attack: 'ranged',
    projectile: 'sonic',
    meleeRange: 2.4,
    abilities: [
      ability('sonic-dome', 'Sonic Dome', 'A crushing sphere of sound.', 'aoe', {
        cooldown: 9, cost: 30, damage: 50, radius: 12, color: '#00e5ff',
      }),
      ability('resonance-cannon', 'Resonance Cannon', 'A focused sonic beam.', 'beam', {
        cooldown: 8, cost: 26, damage: 48, radius: 2, speed: 60, color: '#84ffff',
      }),
    ],
    passive: 'Armored sonic suit; immune to sound.',
    weakness: 'Struggles in silence (energy regen halved in caves).',
    bio: 'Evolved Sonorosian. One voice, a thousand speakers.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'ultimate-big-chill',
    name: 'Ultimate Big Chill',
    series: 'alien-force',
    body: 'flyer',
    scale: 1.3,
    colors: { primary: '#0d47a1', secondary: '#001f3f', accent: '#b3e5fc', eye: '#e1f5fe' },
    stats: { power: 8, speed: 9, durability: 7, energy: 9, jump: 9 },
    attack: 'ranged',
    projectile: 'ice',
    meleeRange: 2.4,
    abilities: [
      ability('absolute-zero', 'Absolute Zero', 'Flash-freeze a wide area.', 'aoe', {
        cooldown: 10, cost: 32, damage: 44, radius: 12, color: '#81d4fa',
      }),
      ability('frost-barrage', 'Frost Barrage', 'A volley of ice shards.', 'projectile', {
        cooldown: 6, cost: 20, damage: 22, speed: 44, count: 5, spread: 0.35, projectile: 'ice', color: '#b3e5fc',
      }),
    ],
    passive: 'Flies and freezes; can turn to mist.',
    weakness: 'Heat melts his wings.',
    bio: 'Evolved Necrofriggian. A blizzard with wings and a very bad temper.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },

  // ── OMNIVERSE ───────────────────────────────────────────────
  {
    id: 'feedback',
    name: 'Feedback',
    series: 'omniverse',
    body: 'slim',
    scale: 1.1,
    colors: { primary: '#212121', secondary: '#000000', accent: '#00e676', eye: '#69f0ae' },
    stats: { power: 8, speed: 7, durability: 6, energy: 10, jump: 6 },
    attack: 'ranged',
    projectile: 'electric',
    meleeRange: 2.4,
    abilities: [
      ability('electric-blast', 'Electric Blast', 'Fire a crackling bolt of energy.', 'projectile', {
        cooldown: 4, cost: 12, damage: 28, speed: 42, count: 1, projectile: 'electric', color: '#00e676',
      }),
      ability('energy-drain', 'Energy Drain', 'Absorb an enemy’s power.', 'heal', {
        cooldown: 12, cost: 18, damage: 30, radius: 10, color: '#69f0ae',
      }),
    ],
    passive: 'Absorbs energy attacks through his antennae.',
    weakness: 'Physical attacks hurt.',
    bio: 'A Conductoid from Teslavorr. Feedback is a living power grid.',
    unlock: { type: 'chapter', value: 6, hint: 'Complete Chapter 6' },
  },
  {
    id: 'gravattack',
    name: 'Gravattack',
    series: 'omniverse',
    body: 'crystal',
    scale: 1.35,
    colors: { primary: '#4e342e', secondary: '#212121', accent: '#ffb300', eye: '#ffe082' },
    stats: { power: 8, speed: 4, durability: 9, energy: 9, jump: 4 },
    attack: 'hybrid',
    projectile: 'rock',
    meleeRange: 3.0,
    abilities: [
      ability('gravity-well', 'Gravity Well', 'Crush enemies under a gravity well.', 'pull', {
        cooldown: 9, cost: 26, damage: 34, radius: 12, color: '#ffb300',
      }),
      ability('orbit-slam', 'Orbit Slam', 'Hurl a chunk of rock at orbital speed.', 'projectile', {
        cooldown: 6, cost: 20, damage: 40, speed: 40, count: 1, projectile: 'rock', color: '#ffca28',
      }),
    ],
    passive: 'Controls gravity; can fly by repulsing the ground.',
    weakness: 'Slow and easy to hit.',
    bio: 'A Galilean from Gravattack’s home world. He is basically a planet with fists.',
    unlock: { type: 'chapter', value: 6, hint: 'Complete Chapter 6' },
  },
  {
    id: 'shocksquatch',
    name: 'Shocksquatch',
    series: 'omniverse',
    body: 'bulky',
    scale: 1.3,
    colors: { primary: '#eceff1', secondary: '#90a4ae', accent: '#ffd600', eye: '#ffee58' },
    stats: { power: 9, speed: 5, durability: 8, energy: 7, jump: 4 },
    attack: 'melee',
    projectile: 'electric',
    meleeRange: 3.0,
    abilities: [
      ability('thunder-clap', 'Thunder Clap', 'A clap of thunderous electricity.', 'aoe', {
        cooldown: 8, cost: 24, damage: 42, radius: 9, color: '#ffd600',
      }),
      ability('static-charge', 'Static Charge', 'Charge up and electrify your fists.', 'buff', {
        cooldown: 16, cost: 26, duration: 8, color: '#ffee58',
      }),
    ],
    passive: 'Electric fists and thick fur.',
    weakness: 'Conducts water — risky near lakes.',
    bio: 'A Gimlinopithecus from Pattersonea. Shocksquatch is a yeti with a lightning problem.',
    unlock: { type: 'chapter', value: 6, hint: 'Complete Chapter 6' },
  },
  {
    id: 'bloxx',
    name: 'Bloxx',
    series: 'omniverse',
    body: 'crystal',
    scale: 1.25,
    colors: { primary: '#d84315', secondary: '#8d2b0b', accent: '#ffab91', eye: '#ffeb3b' },
    stats: { power: 8, speed: 5, durability: 9, energy: 7, jump: 5 },
    attack: 'melee',
    projectile: 'rock',
    meleeRange: 3.0,
    abilities: [
      ability('block-wall', 'Block Wall', 'Assemble a wall and topple it on enemies.', 'aoe', {
        cooldown: 9, cost: 24, damage: 36, radius: 8, color: '#ff7043',
      }),
      ability('block-cannon', 'Block Cannon', 'Fire a barrage of building blocks.', 'projectile', {
        cooldown: 5, cost: 16, damage: 20, speed: 34, count: 5, spread: 0.4, projectile: 'rock', color: '#ffab91',
      }),
    ],
    passive: 'Builds and rebuilds his body from blocks.',
    weakness: 'His blocks can be knocked apart.',
    bio: 'A Segmentasapien from Polyominus. Bloxx is a walking Lego set with a punch.',
    unlock: { type: 'chapter', value: 6, hint: 'Complete Chapter 6' },
  },
  {
    id: 'crashhopper',
    name: 'Crashhopper',
    series: 'omniverse',
    body: 'slim',
    scale: 1.05,
    colors: { primary: '#43a047', secondary: '#1b5e20', accent: '#b9f6ca', eye: '#ffeb3b' },
    stats: { power: 6, speed: 9, durability: 5, energy: 6, jump: 10 },
    attack: 'melee',
    projectile: 'sonic',
    meleeRange: 2.2,
    abilities: [
      ability('rocket-kick', 'Rocket Kick', 'Kick off with explosive force.', 'dash', {
        cooldown: 5, cost: 14, damage: 32, speed: 42, duration: 0.4, color: '#69f0ae',
      }),
      ability('shock-jump', 'Shock Jump', 'Land with a concussive shockwave.', 'aoe', {
        cooldown: 10, cost: 22, damage: 30, radius: 8, color: '#b9f6ca',
      }),
    ],
    passive: 'Incredible jump height and wall kicks.',
    weakness: 'Low defense.',
    bio: 'An Orthopterran from Orthopterra. Crashhopper has legs like loaded springs.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'kickin-hawk',
    name: 'Kickin Hawk',
    series: 'omniverse',
    body: 'humanoid',
    scale: 1.15,
    colors: { primary: '#ff8f00', secondary: '#e65100', accent: '#ffe0b2', eye: '#ffeb3b' },
    stats: { power: 8, speed: 7, durability: 7, energy: 6, jump: 8 },
    attack: 'melee',
    projectile: 'sonic',
    meleeRange: 2.8,
    abilities: [
      ability('talon-dive', 'Talon Dive', 'Dive from above with talons out.', 'dash', {
        cooldown: 7, cost: 18, damage: 38, speed: 34, duration: 0.5, color: '#ffb74d',
      }),
      ability('feather-fury', 'Feather Fury', 'A spinning kick that clears the area.', 'aoe', {
        cooldown: 11, cost: 24, damage: 34, radius: 8, color: '#ffe0b2',
      }),
    ],
    passive: 'Natural fighter with powerful legs.',
    weakness: 'Overconfident; no ranged attack.',
    bio: 'A Vaxasaurian? No — Kickin Hawk is a martial-arts bird who never stops training.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'atomix',
    name: 'Atomix',
    series: 'omniverse',
    body: 'mech',
    scale: 1.5,
    colors: { primary: '#00c853', secondary: '#1b5e20', accent: '#b9f6ca', eye: '#ffffff' },
    stats: { power: 10, speed: 5, durability: 9, energy: 9, jump: 4 },
    attack: 'ranged',
    projectile: 'energy',
    meleeRange: 3.2,
    abilities: [
      ability('nuclear-blast', 'Nuclear Blast', 'A controlled nuclear detonation.', 'aoe', {
        cooldown: 12, cost: 36, damage: 80, radius: 13, color: '#69f0ae',
      }),
      ability('atomic-beam', 'Atomic Beam', 'A beam of raw atomic energy.', 'beam', {
        cooldown: 8, cost: 28, damage: 55, radius: 2.2, speed: 70, color: '#b9f6ca',
      }),
    ],
    passive: 'Unleashes nuclear energy; huge damage.',
    weakness: 'Radiation hurts allies — keep distance.',
    bio: 'A Prypiatosian-B from Prypiatos. Atomix is a walking reactor with a hero’s heart.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'whampire',
    name: 'Whampire',
    series: 'omniverse',
    body: 'ghost',
    scale: 1.1,
    colors: { primary: '#4a148c', secondary: '#1a0033', accent: '#ce93d8', eye: '#ff1744' },
    stats: { power: 7, speed: 8, durability: 6, energy: 9, jump: 7 },
    attack: 'hybrid',
    projectile: 'void',
    meleeRange: 2.4,
    abilities: [
      ability('corruptura', 'Corruptura', 'Drain life with a swarm of bats.', 'heal', {
        cooldown: 10, cost: 26, damage: 32, radius: 8, color: '#ce93d8',
      }),
      ability('hypno-gaze', 'Hypno Gaze', 'Stun enemies with a hypnotic stare.', 'aoe', {
        cooldown: 12, cost: 24, damage: 16, radius: 10, color: '#ea80fc',
      }),
    ],
    passive: 'Flies, drains life and controls minds.',
    weakness: 'Sunlight weakens him.',
    bio: 'A Vladat from Anur Vladias. Whampire is a vampire with a royal attitude.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'gutrot',
    name: 'Gutrot',
    series: 'omniverse',
    body: 'bulky',
    scale: 1.2,
    colors: { primary: '#7cb342', secondary: '#33691e', accent: '#ffeb3b', eye: '#aeea00' },
    stats: { power: 6, speed: 5, durability: 7, energy: 10, jump: 4 },
    attack: 'ranged',
    projectile: 'gas',
    meleeRange: 2.2,
    abilities: [
      ability('gas-cloud', 'Gas Cloud', 'Release a cloud of corrosive gas.', 'aoe', {
        cooldown: 8, cost: 24, damage: 30, radius: 10, color: '#c0ca33',
      }),
      ability('compound-blast', 'Compound Blast', 'Fire a custom chemical projectile.', 'projectile', {
        cooldown: 4, cost: 14, damage: 24, speed: 30, count: 2, spread: 0.2, projectile: 'gas', color: '#d4e157',
      }),
    ],
    passive: 'Synthesizes any chemical he needs.',
    weakness: 'Fragile containment suit.',
    bio: 'A Gourmand from Peptos XI. Gutrot is a chemistry lab in a containment suit.',
    unlock: { type: 'chapter', value: 7, hint: 'Complete Chapter 7' },
  },
  {
    id: 'toepick',
    name: 'Toepick',
    series: 'omniverse',
    body: 'bulky',
    scale: 1.2,
    colors: { primary: '#6d4c41', secondary: '#3e2723', accent: '#bcaaa4', eye: '#ff5252' },
    stats: { power: 6, speed: 4, durability: 8, energy: 7, jump: 4 },
    attack: 'melee',
    projectile: 'void',
    meleeRange: 2.6,
    abilities: [
      ability('fear-aura', 'Fear Aura', 'Open the cage — enemies flee in terror.', 'aoe', {
        cooldown: 14, cost: 30, damage: 20, radius: 12, color: '#8d6e63',
      }),
      ability('nightmare-grasp', 'Nightmare Grasp', 'A grip that paralyzes with fear.', 'pull', {
        cooldown: 9, cost: 22, damage: 26, radius: 9, color: '#a1887f',
      }),
    ],
    passive: 'His face is so horrifying enemies freeze.',
    weakness: 'Slow and mostly defensive.',
    bio: 'A mutant from an unknown world. Toepick’s face is a weapon nobody wants to see.',
    unlock: { type: 'chapter', value: 8, hint: 'Complete the final chapter' },
  },
  {
    id: 'bullfrag',
    name: 'Bullfrag',
    series: 'omniverse',
    body: 'slim',
    scale: 1.08,
    colors: { primary: '#7cb342', secondary: '#33691e', accent: '#ffeb3b', eye: '#ff5252' },
    stats: { power: 7, speed: 7, durability: 6, energy: 6, jump: 9 },
    attack: 'melee',
    projectile: 'slime',
    meleeRange: 2.4,
    abilities: [
      ability('tongue-lash', 'Tongue Lash', 'Snap a sticky tongue across the field.', 'projectile', {
        cooldown: 4, cost: 12, damage: 22, speed: 36, count: 1, projectile: 'slime', color: '#aed581',
      }),
      ability('frog-leap', 'Frog Leap', 'Leap high and crash down.', 'dash', {
        cooldown: 7, cost: 18, damage: 32, speed: 30, duration: 0.6, color: '#c5e1a5',
      }),
    ],
    passive: 'Superb jumper with a sticky tongue.',
    weakness: 'Lightweight and easily knocked back.',
    bio: 'An Incursean from the Incursean Empire. Bullfrag is all mouth and very good at jumping.',
    unlock: { type: 'chapter', value: 8, hint: 'Complete the final chapter' },
  },
];

export const ALIEN_BY_ID: Record<string, AlienDef> = Object.fromEntries(
  ALIENS.map((a) => [a.id, a]),
);

export const STARTER_ALIENS = ALIENS.filter((a) => a.unlock.type === 'default').map((a) => a.id);

export function aliensForChapter(chapter: number): string[] {
  return ALIENS.filter((a) => a.unlock.type === 'chapter' && a.unlock.value === chapter).map(
    (a) => a.id,
  );
}

export const SERIES_LABEL: Record<AlienSeries, string> = {
  original: 'Original Series',
  'alien-force': 'Alien Force / Ultimate Alien',
  omniverse: 'Omniverse',
};
