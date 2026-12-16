export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  secret?: boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-transform', name: 'It’s Hero Time', desc: 'Transform into an alien for the first time.', icon: '⌚' },
  { id: 'first-blood', name: 'First Contact', desc: 'Defeat your first enemy.', icon: '⚔️' },
  { id: 'ten-enemies', name: 'Plumber Recruit', desc: 'Defeat 10 enemies.', icon: '🛡️' },
  { id: 'fifty-enemies', name: 'Galactic Veteran', desc: 'Defeat 50 enemies.', icon: '🌟' },
  { id: 'first-mission', name: 'Mission Accepted', desc: 'Complete your first mission.', icon: '📋' },
  { id: 'chapter-1', name: 'The Beginning', desc: 'Complete Chapter 1.', icon: '📖' },
  { id: 'chapter-4', name: 'First Thinker', desc: 'Complete Chapter 4.', icon: '🧠' },
  { id: 'chapter-8', name: 'Omniverse Savior', desc: 'Complete the story.', icon: '🌌' },
  { id: 'collector', name: 'Core Collector', desc: 'Collect 10 Omnitrix cores.', icon: '💎' },
  { id: 'collector-25', name: 'Core Hoarder', desc: 'Collect 25 Omnitrix cores.', icon: '🔮' },
  { id: 'five-aliens', name: 'Omnitrix Online', desc: 'Unlock 5 aliens.', icon: '👽' },
  { id: 'all-aliens', name: 'Complete Collection', desc: 'Unlock every alien in the Omnitrix.', icon: '🏆' },
  { id: 'boss-vilgax', name: 'Conqueror Conquered', desc: 'Defeat Vilgax.', icon: '👑' },
  { id: 'level-10', name: 'Seasoned Hero', desc: 'Reach level 10.', icon: '⭐' },
  { id: 'no-damage-boss', name: 'Untouchable', desc: 'Defeat a boss without taking damage.', icon: '✨' },
  { id: 'explorer', name: 'Omniverse Explorer', desc: 'Visit every major region.', icon: '🧭' },
];

export const ACHIEVEMENT_BY_ID: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
);

export const REGIONS = [
  { id: 'bellwood', name: 'Bellwood City', x: 0, z: 0, r: 260 },
  { id: 'forest', name: 'Whispering Forest', x: -560, z: -420, r: 220 },
  { id: 'mountains', name: 'Iron Ridge', x: 560, z: -560, r: 240 },
  { id: 'desert', name: 'Rust Desert', x: 620, z: 520, r: 240 },
  { id: 'lake', name: 'Mirror Lake', x: -420, z: 300, r: 180 },
  { id: 'badlands', name: 'Alien Badlands', x: 0, z: 780, r: 260 },
  { id: 'forge', name: 'Forge of Creation', x: -640, z: 460, r: 200 },
  { id: 'plumber', name: 'Plumber HQ', x: 120, z: -120, r: 70 },
];
