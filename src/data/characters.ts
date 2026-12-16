// Main cast — used by the world, cutscenes and the codex.
export interface CharacterDef {
  id: string;
  name: string;
  role: string;
  affiliation: string;
  colors: { skin: string; hair: string; shirt: string; accent: string };
  bio: string;
  quotes: string[];
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'ben',
    name: 'Ben Tennyson',
    role: 'Hero / Omnitrix Wielder',
    affiliation: 'Plumbers',
    colors: { skin: '#e8b98a', hair: '#5a3a1e', shirt: '#2e7d32', accent: '#69f0ae' },
    bio: 'A cocky but big-hearted hero who can become any alien in the Omnitrix. Saving the universe is basically a summer job.',
    quotes: ['It’s hero time!', 'I’ve got a few tricks up my sleeve.', 'Omnitrix, don’t fail me now.'],
  },
  {
    id: 'gwen',
    name: 'Gwen Tennyson',
    role: 'Magic / Support',
    affiliation: 'Plumbers',
    colors: { skin: '#f0c9a6', hair: '#d84315', shirt: '#1565c0', accent: '#7c4dff' },
    bio: 'Ben’s cousin and the team’s resident Anodite. Her mana constructs can shield, bind and blast.',
    quotes: ['Focus, Ben. We need a plan.', 'Mana shield — now!', 'You’re not doing this alone.'],
  },
  {
    id: 'kevin',
    name: 'Kevin Levin',
    role: 'Bruiser / Mechanic',
    affiliation: 'Plumbers',
    colors: { skin: '#cfd8dc', hair: '#263238', shirt: '#37474f', accent: '#ff7043' },
    bio: 'An Osmosian who absorbs matter and energy. Grumpy, loyal, and very good at hitting things with other things.',
    quotes: ['Let me handle the heavy stuff.', 'I can absorb that. Probably.', 'Nice ride. I’m taking it.'],
  },
  {
    id: 'max',
    name: 'Grandpa Max',
    role: 'Plumber Commander',
    affiliation: 'Plumbers',
    colors: { skin: '#d7a97c', hair: '#bdbdbd', shirt: '#4e7a3a', accent: '#ffb300' },
    bio: 'Ben’s grandfather and a legendary Plumber. He has a gadget for everything and a story for every gadget.',
    quotes: ['Stay sharp, kids.', 'Plumber protocol says we help.', 'I’ve seen stranger things.'],
  },
  {
    id: 'azmuth',
    name: 'Azmuth',
    role: 'First Thinker of Galvan Prime',
    affiliation: 'Galvan',
    colors: { skin: '#8bc34a', hair: '#33691e', shirt: '#eeeeee', accent: '#69f0ae' },
    bio: 'The grumpy genius who created the Omnitrix. He trusts Ben with it — mostly.',
    quotes: ['The Omnitrix is not a toy.', 'Use your head, Tennyson.', 'I built it. I know what it can do.'],
  },
  {
    id: 'rook',
    name: 'Rook Blonko',
    role: 'Plumber Partner',
    affiliation: 'Revonnah',
    colors: { skin: '#8d6e63', hair: '#3e2723', shirt: '#1e88e5', accent: '#90caf9' },
    bio: 'A by-the-book Revonnahgander with a Proto-Tool that can become almost anything.',
    quotes: ['That is not regulation.', 'My Proto-Tool has a setting for this.', 'We should follow procedure.'],
  },
  {
    id: 'vilgax',
    name: 'Vilgax',
    role: 'Conqueror of Ten Worlds',
    affiliation: 'Vilgax Empire',
    colors: { skin: '#6a1b9a', hair: '#000000', shirt: '#1a0033', accent: '#ff1744' },
    bio: 'A warlord who wants the Omnitrix for himself. He has been defeated many times and never stays down.',
    quotes: ['The Omnitrix will be mine!', 'You are nothing without your toys.', 'This time, Tennyson, there is no escape.'],
  },
  {
    id: 'albedo',
    name: 'Albedo',
    role: 'Evil Clone',
    affiliation: 'Vilgax Empire',
    colors: { skin: '#e8b98a', hair: '#eeeeee', shirt: '#263238', accent: '#ff1744' },
    bio: 'A Galvan who built a copy of the Omnitrix and got stuck in Ben’s form. Bitter about it.',
    quotes: ['I am the superior Tennyson!', 'My Ultimatrix is perfect.', 'You’ll regret that.'],
  },
  {
    id: 'aggregor',
    name: 'Aggregor',
    role: 'Power Hunter',
    affiliation: 'None',
    colors: { skin: '#5d4037', hair: '#000000', shirt: '#3e2723', accent: '#ff6d00' },
    bio: 'An Osmosian who absorbs the powers of other aliens. He wants the map to the Forge of Creation.',
    quotes: ['Your power will be mine.', 'You cannot stop evolution.', 'I have already won.'],
  },
  {
    id: 'zombozo',
    name: 'Zombozo',
    role: 'Fear Feeder',
    affiliation: 'Circus Freaks',
    colors: { skin: '#f5f5f5', hair: '#00e5ff', shirt: '#6a1b9a', accent: '#ff4081' },
    bio: 'A clown who feeds on fear. His laugh is worse than his tricks.',
    quotes: ['Come on, laugh!', 'Fear is delicious.', 'A little clowning around...'],
  },
  {
    id: 'animo',
    name: 'Dr. Animo',
    role: 'Mad Scientist',
    affiliation: 'None',
    colors: { skin: '#bcaaa4', hair: '#e65100', shirt: '#eeeeee', accent: '#76ff03' },
    bio: 'A disgraced scientist who mutates animals into monsters with his Transmodulator.',
    quotes: ['Behold my creations!', 'The animal kingdom will rule!', 'Science marches on!'],
  },
  {
    id: 'hex',
    name: 'Hex',
    role: 'Sorcerer',
    affiliation: 'None',
    colors: { skin: '#cfd8dc', hair: '#000000', shirt: '#4a148c', accent: '#00e676' },
    bio: 'A powerful sorcerer obsessed with the Charms of Bezel and ultimate magical power.',
    quotes: ['The charms are mine!', 'Magic older than your Omnitrix!', 'Bow before true power!'],
  },
  {
    id: 'charmcaster',
    name: 'Charmcaster',
    role: 'Sorceress',
    affiliation: 'None',
    colors: { skin: '#f0c9a6', hair: '#6a1b9a', shirt: '#d81b60', accent: '#ff80ab' },
    bio: 'Hex’s niece and a talented sorceress with a bag full of magical tricks.',
    quotes: ['Let’s even the odds.', 'You’re not the only one with powers.', 'Hex, you fool.'],
  },
];

export const CHARACTER_BY_ID: Record<string, CharacterDef> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c]),
);
