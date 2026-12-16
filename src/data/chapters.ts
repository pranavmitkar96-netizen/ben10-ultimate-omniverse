import type { EnemyType } from '../game/entities/Enemy';

export interface DialogueLine {
  speaker: string;
  text: string;
}

export type MissionType = 'goto' | 'defeat' | 'collect' | 'talk' | 'boss' | 'survive';

export interface MissionDef {
  id: string;
  chapter: number;
  title: string;
  brief: string;
  type: MissionType;
  at: [number, number];
  radius: number;
  count?: number;
  enemy?: EnemyType;
  boss?: EnemyType;
  duration?: number;
  reward: { xp: number; credits: number; alien?: string };
  dialogue: DialogueLine[];
}

export interface ChapterDef {
  id: number;
  title: string;
  subtitle: string;
  location: string;
  intro: DialogueLine[];
  outro: DialogueLine[];
  missions: MissionDef[];
}

const d = (speaker: string, text: string): DialogueLine => ({ speaker, text });

export const CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    title: 'Chapter 1',
    subtitle: 'The Beginning',
    location: 'Bellwood',
    intro: [
      d('ben', 'Another boring summer. No aliens, no bad guys, no—'),
      d('gwen', 'Ben, your Omnitrix is glowing.'),
      d('ben', 'That’s... not supposed to happen. It’s picking up a signal.'),
      d('max', 'Then we follow it. Suit up, kids — something big is coming.'),
    ],
    outro: [
      d('max', 'A signal from deep space. Plumber command has gone dark.'),
      d('ben', 'So much for a quiet summer.'),
    ],
    missions: [
      {
        id: 'c1m1',
        chapter: 1,
        title: 'Signal in the Park',
        brief: 'Follow the Omnitrix signal to Bellwood Park and investigate the crash site.',
        type: 'goto',
        at: [40, 55],
        radius: 10,
        reward: { xp: 80, credits: 50 },
        dialogue: [
          d('ben', 'The signal is coming from the park. Let’s move.'),
          d('gwen', 'Careful. It could be a trap.'),
        ],
      },
      {
        id: 'c1m2',
        chapter: 1,
        title: 'First Contact',
        brief: 'Alien drones are swarming the park. Take them down.',
        type: 'defeat',
        at: [40, 55],
        radius: 40,
        count: 4,
        enemy: 'drone',
        reward: { xp: 120, credits: 80 },
        dialogue: [
          d('ben', 'Drones! Looks like someone followed the signal too.'),
          d('gwen', 'Ben, we need to protect the civilians!'),
        ],
      },
      {
        id: 'c1m3',
        chapter: 1,
        title: 'The Plumber Base',
        brief: 'Escort the signal data to the Plumber base and report to Grandpa Max.',
        type: 'talk',
        at: [120, -120],
        radius: 14,
        reward: { xp: 150, credits: 100, alien: 'cannonbolt' },
        dialogue: [
          d('max', 'The data is encrypted with a Plumber code. This is bigger than Bellwood.'),
          d('rook', 'Commander, we have reports of ships entering the system.'),
        ],
      },
    ],
  },
  {
    id: 2,
    title: 'Chapter 2',
    subtitle: 'Bellwood Under Attack',
    location: 'Bellwood City',
    intro: [
      d('vilgax', 'Tennyson. I have come for the Omnitrix.'),
      d('ben', 'Vilgax. Let me guess — you want to take over the universe?'),
      d('vilgax', 'You have no idea what is coming.'),
    ],
    outro: [
      d('gwen', 'They were after something under the city.'),
      d('max', 'There are old Plumber tunnels down there. We need to find them.'),
    ],
    missions: [
      {
        id: 'c2m1',
        chapter: 2,
        title: 'City in Flames',
        brief: 'Alien enforcers are attacking the streets of Bellwood. Push them back.',
        type: 'defeat',
        at: [0, 0],
        radius: 60,
        count: 5,
        enemy: 'enforcer',
        reward: { xp: 180, credits: 120, alien: 'wildmutt' },
        dialogue: [
          d('ben', 'Bellwood is under attack! Time to go hero!'),
          d('gwen', 'I’ll shield the civilians — go!'),
        ],
      },
      {
        id: 'c2m2',
        chapter: 2,
        title: 'Rooftop Pursuit',
        brief: 'A drone commander is fleeing across the rooftops. Stop it in the financial district.',
        type: 'defeat',
        at: [90, 60],
        radius: 45,
        count: 3,
        enemy: 'flyer',
        reward: { xp: 200, credits: 140, alien: 'stinkfly' },
        dialogue: [
          d('kevin', 'It’s heading east. I’m taking the car.'),
          d('ben', 'You don’t have a car!'),
          d('kevin', 'Not yet.'),
        ],
      },
      {
        id: 'c2m3',
        chapter: 2,
        title: 'Vilgax’s Vanguard',
        brief: 'Vilgax’s vanguard is holding the plaza. Break their line.',
        type: 'defeat',
        at: [-70, -40],
        radius: 45,
        count: 4,
        enemy: 'brute',
        reward: { xp: 250, credits: 180 },
        dialogue: [
          d('vilgax', 'You are stronger than I remember. It will not be enough.'),
          d('ben', 'I’m just getting warmed up.'),
        ],
      },
    ],
  },
  {
    id: 3,
    title: 'Chapter 3',
    subtitle: 'Grandpa Max',
    location: 'Plumber Tunnels',
    intro: [
      d('max', 'Welcome to the Plumber base. What I’m about to show you is classified.'),
      d('ben', 'More classified than an alien watch?'),
      d('max', 'Much more.'),
    ],
    outro: [
      d('max', 'The tunnels lead everywhere. Including places that shouldn’t exist.'),
      d('gwen', 'Then we’d better map them.'),
    ],
    missions: [
      {
        id: 'c3m1',
        chapter: 3,
        title: 'Under the City',
        brief: 'Clear the mutant infestation from the Plumber tunnels.',
        type: 'defeat',
        at: [-160, -80],
        radius: 40,
        count: 4,
        enemy: 'beast',
        reward: { xp: 220, credits: 160, alien: 'upgrade' },
        dialogue: [
          d('max', 'Dr. Animo has been down here. These things are his experiments.'),
          d('ben', 'Gross. Also, kind of awesome?'),
        ],
      },
      {
        id: 'c3m2',
        chapter: 3,
        title: 'The Secret Lab',
        brief: 'Find Dr. Animo’s hidden laboratory in the old subway station.',
        type: 'goto',
        at: [-220, -140],
        radius: 12,
        reward: { xp: 240, credits: 180, alien: 'grey-matter' },
        dialogue: [
          d('gwen', 'These readings are off the charts.'),
          d('ben', 'Grey Matter could crack this door in seconds.'),
        ],
      },
      {
        id: 'c3m3',
        chapter: 3,
        title: 'Animo’s Pets',
        brief: 'Dr. Animo has released his mutants. Shut down the lab.',
        type: 'boss',
        at: [-220, -140],
        radius: 45,
        boss: 'animo',
        reward: { xp: 400, credits: 300, alien: 'wildvine' },
        dialogue: [
          d('animo', 'Behold! My beautiful creations!'),
          d('ben', 'Beautiful is... a strong word.'),
        ],
      },
    ],
  },
  {
    id: 4,
    title: 'Chapter 4',
    subtitle: 'Azmuth’s Secret',
    location: 'Galvan Prime / Null Void Gate',
    intro: [
      d('azmuth', 'You again. And you brought the whole circus.'),
      d('ben', 'Good to see you too, Azmuth.'),
      d('azmuth', 'The Omnitrix is broadcasting a signal it should not be able to send.'),
    ],
    outro: [
      d('azmuth', 'Someone is using your watch as a key. Find them before they open the door.'),
      d('ben', 'No pressure.'),
    ],
    missions: [
      {
        id: 'c4m1',
        chapter: 4,
        title: 'The First Thinker',
        brief: 'Travel to the Null Void gate and meet Azmuth.',
        type: 'talk',
        at: [0, -620],
        radius: 14,
        reward: { xp: 280, credits: 200, alien: 'ghostfreak' },
        dialogue: [
          d('azmuth', 'The Omnitrix is not a toy. I should know — I built it.'),
          d('ben', 'Then tell me what’s wrong with it.'),
        ],
      },
      {
        id: 'c4m2',
        chapter: 4,
        title: 'Rift Breach',
        brief: 'Null Void creatures are pouring through the gate. Seal the breach.',
        type: 'defeat',
        at: [0, -680],
        radius: 55,
        count: 6,
        enemy: 'beast',
        reward: { xp: 320, credits: 220, alien: 'ripjaws' },
        dialogue: [
          d('gwen', 'The rift is destabilizing!'),
          d('ben', 'Keep them busy — I’ll find the anchor!'),
        ],
      },
      {
        id: 'c4m3',
        chapter: 4,
        title: 'The Gatekeeper',
        brief: 'A Null Void enforcer is guarding the rift anchor. Take it down.',
        type: 'boss',
        at: [0, -720],
        radius: 50,
        boss: 'hex',
        reward: { xp: 500, credits: 350, alien: 'blitzwolfer' },
        dialogue: [
          d('hex', 'You are meddling with forces beyond your comprehension!'),
          d('ben', 'Story of my life.'),
        ],
      },
    ],
  },
  {
    id: 5,
    title: 'Chapter 5',
    subtitle: 'Alien Worlds',
    location: 'The Badlands / Alien Crater',
    intro: [
      d('rook', 'The signal is coming from the Badlands. An alien ship has crashed there.'),
      d('ben', 'Finally — a field trip to space. Sort of.'),
    ],
    outro: [
      d('gwen', 'This ship is carrying something alive.'),
      d('ben', 'And it’s waking up.'),
    ],
    missions: [
      {
        id: 'c5m1',
        chapter: 5,
        title: 'Crash Site',
        brief: 'Reach the crashed alien vessel in the southern badlands.',
        type: 'goto',
        at: [0, 760],
        radius: 16,
        reward: { xp: 300, credits: 220, alien: 'swampfire' },
        dialogue: [
          d('kevin', 'This thing is bigger than a Plumber cruiser.'),
          d('ben', 'Let’s see who was flying it.'),
        ],
      },
      {
        id: 'c5m2',
        chapter: 5,
        title: 'Badlands Patrol',
        brief: 'Alien raiders are stripping the ship. Clear them out.',
        type: 'defeat',
        at: [40, 800],
        radius: 55,
        count: 6,
        enemy: 'raider',
        reward: { xp: 380, credits: 260, alien: 'humungousaur' },
        dialogue: [
          d('rook', 'They are stealing the ship’s core!'),
          d('ben', 'Not on my watch.'),
        ],
      },
      {
        id: 'c5m3',
        chapter: 5,
        title: 'The Core Guardian',
        brief: 'The ship’s guardian has awakened. Defeat it and secure the core.',
        type: 'boss',
        at: [0, 820],
        radius: 55,
        boss: 'aggregor',
        reward: { xp: 650, credits: 420, alien: 'jetray' },
        dialogue: [
          d('aggregor', 'The core is mine. As is your Omnitrix.'),
          d('ben', 'You can have the core. The watch is not for sale.'),
        ],
      },
    ],
  },
  {
    id: 6,
    title: 'Chapter 6',
    subtitle: 'Vilgax Returns',
    location: 'Vilgax Flagship',
    intro: [
      d('vilgax', 'I have waited long enough. Bring me the Omnitrix.'),
      d('ben', 'You say that every time.'),
      d('vilgax', 'And every time, you get lucky. Luck runs out.'),
    ],
    outro: [
      d('vilgax', 'This is not over. The Omnitrix belongs to me!'),
      d('ben', 'It really doesn’t.'),
    ],
    missions: [
      {
        id: 'c6m1',
        chapter: 6,
        title: 'Flagship Assault',
        brief: 'Board Vilgax’s flagship above the mountains and fight to the bridge.',
        type: 'defeat',
        at: [540, -540],
        radius: 55,
        count: 7,
        enemy: 'enforcer',
        reward: { xp: 450, credits: 300, alien: 'feedback' },
        dialogue: [
          d('kevin', 'I’ll hold the hangar. Go!'),
          d('gwen', 'Ben, the bridge is that way!'),
        ],
      },
      {
        id: 'c6m2',
        chapter: 6,
        title: 'The Clone',
        brief: 'Albedo is guarding the bridge with an army of drones. Break through.',
        type: 'defeat',
        at: [600, -600],
        radius: 55,
        count: 6,
        enemy: 'drone',
        reward: { xp: 500, credits: 340, alien: 'gravattack' },
        dialogue: [
          d('albedo', 'I am the superior Tennyson!'),
          d('ben', 'You keep saying that. It’s not getting truer.'),
        ],
      },
      {
        id: 'c6m3',
        chapter: 6,
        title: 'Albedo',
        brief: 'Defeat Albedo and shut down the flagship’s weapon.',
        type: 'boss',
        at: [620, -640],
        radius: 55,
        boss: 'albedo',
        reward: { xp: 800, credits: 520, alien: 'rath' },
        dialogue: [
          d('albedo', 'My Ultimatrix is perfect!'),
          d('ben', 'Perfectly broken, maybe.'),
        ],
      },
    ],
  },
  {
    id: 7,
    title: 'Chapter 7',
    subtitle: 'Ultimate Power',
    location: 'Forge of Creation',
    intro: [
      d('azmuth', 'The Omnitrix has unlocked its ultimate matrix. Use it carefully.'),
      d('ben', 'Define “carefully.”'),
      d('azmuth', 'Try not to erase a solar system.'),
    ],
    outro: [
      d('gwen', 'The forge is opening. Something is coming through.'),
      d('ben', 'Then we meet it head-on.'),
    ],
    missions: [
      {
        id: 'c7m1',
        chapter: 7,
        title: 'The Forge',
        brief: 'Reach the Forge of Creation and stabilize the ultimate matrix.',
        type: 'goto',
        at: [-620, 420],
        radius: 16,
        reward: { xp: 500, credits: 360, alien: 'alien-x' },
        dialogue: [
          d('azmuth', 'The forge responds to willpower. Do not let it read your ego.'),
          d('ben', 'That’s going to be a problem.'),
        ],
      },
      {
        id: 'c7m2',
        chapter: 7,
        title: 'Aggregor’s Army',
        brief: 'Aggregor has brought an army to the forge. Hold the line.',
        type: 'defeat',
        at: [-660, 460],
        radius: 55,
        count: 8,
        enemy: 'raider',
        reward: { xp: 600, credits: 400, alien: 'atomix' },
        dialogue: [
          d('aggregor', 'The forge will make me a god.'),
          d('ben', 'Pretty sure the forge has better taste.'),
        ],
      },
      {
        id: 'c7m3',
        chapter: 7,
        title: 'Aggregor Ascendant',
        brief: 'Defeat Aggregor before he absorbs the forge.',
        type: 'boss',
        at: [-680, 500],
        radius: 55,
        boss: 'aggregor-ult',
        reward: { xp: 1000, credits: 700, alien: 'whampire' },
        dialogue: [
          d('aggregor', 'I am the ultimate life form!'),
          d('ben', 'Ultimate? That’s cute.'),
        ],
      },
    ],
  },
  {
    id: 8,
    title: 'Final Chapter',
    subtitle: 'Omniverse Crisis',
    location: 'Bellwood / The Rift',
    intro: [
      d('gwen', 'Every rift in the universe is opening at once.'),
      d('max', 'This is what the signal was warning us about.'),
      d('ben', 'Then we close them. All of them.'),
    ],
    outro: [
      d('azmuth', 'You did it. The Omniverse is stable.'),
      d('ben', 'So... same time next summer?'),
      d('gwen', 'Don’t push it.'),
    ],
    missions: [
      {
        id: 'c8m1',
        chapter: 8,
        title: 'The Rift Opens',
        brief: 'The rift has opened above Bellwood. Fight through the invasion.',
        type: 'defeat',
        at: [0, 40],
        radius: 60,
        count: 8,
        enemy: 'brute',
        reward: { xp: 700, credits: 450 },
        dialogue: [
          d('ben', 'This is it. Everyone ready?'),
          d('kevin', 'Born ready.'),
        ],
      },
      {
        id: 'c8m2',
        chapter: 8,
        title: 'Hold the Line',
        brief: 'Survive the rift storm until Gwen can seal the anchor.',
        type: 'survive',
        at: [0, 0],
        radius: 60,
        duration: 45,
        count: 10,
        enemy: 'raider',
        reward: { xp: 900, credits: 600, alien: 'bullfrag' },
        dialogue: [
          d('gwen', 'I need time! Keep them off me!'),
          d('ben', 'You heard her — hero time!'),
        ],
      },
      {
        id: 'c8m3',
        chapter: 8,
        title: 'Vilgax Unbound',
        brief: 'Vilgax has fused with the rift. Defeat him and save the Omniverse.',
        type: 'boss',
        at: [0, -30],
        radius: 60,
        boss: 'vilgax-final',
        reward: { xp: 1500, credits: 1000, alien: 'toepick' },
        dialogue: [
          d('vilgax', 'I AM THE OMNIVERSE NOW!'),
          d('ben', 'Not if I have anything to say about it.'),
        ],
      },
    ],
  },
];

export const MISSION_BY_ID: Record<string, MissionDef> = Object.fromEntries(
  CHAPTERS.flatMap((c) => c.missions).map((m) => [m.id, m]),
);

export const ALL_MISSIONS = CHAPTERS.flatMap((c) => c.missions);
