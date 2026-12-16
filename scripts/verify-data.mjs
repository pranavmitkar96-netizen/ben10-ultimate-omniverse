/**
 * Data integrity check. Runs with plain Node (native TypeScript stripping).
 *   node scripts/verify-data.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ALIENS, ALIEN_BY_ID, STARTER_ALIENS, aliensForChapter } from '../src/data/aliens.ts';
import { CHAPTERS } from '../src/data/chapters.ts';
import { CHARACTERS } from '../src/data/characters.ts';
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID, REGIONS } from '../src/data/achievements.ts';

const here = dirname(fileURLToPath(import.meta.url));

assert.equal(ALIENS.length, 41, 'roster must contain 41 aliens');
assert.equal(new Set(ALIENS.map((a) => a.id)).size, 41, 'alien ids must be unique');
for (const a of ALIENS) {
  assert.ok(a.name && a.bio && a.passive && a.weakness, `${a.id} is missing flavour text`);
  assert.ok(a.abilities.length >= 2, `${a.id} needs two abilities`);
  assert.ok(a.colors.primary && a.colors.accent && a.colors.eye, `${a.id} is missing colours`);
  for (const s of Object.values(a.stats)) {
    assert.ok(s >= 1 && s <= 10, `${a.id} stat out of range`);
  }
  assert.ok(a.unlock.type === 'default' || a.unlock.value >= 2, `${a.id} has a bad unlock chapter`);
}
assert.equal(STARTER_ALIENS.length, 5, 'expected five starter aliens');

const storyAliens = [];
for (let chapter = 2; chapter <= 8; chapter++) {
  const ids = aliensForChapter(chapter);
  assert.ok(ids.length > 0, `chapter ${chapter} unlocks no aliens`);
  storyAliens.push(...ids);
}
assert.equal(new Set(storyAliens).size, 36, 'starter + story unlocks must cover all 41 aliens');
assert.equal(new Set([...STARTER_ALIENS, ...storyAliens]).size, 41, 'every alien needs a real unlock path');
assert.ok(storyAliens.every((id) => ALIEN_BY_ID[id]), 'unknown alien in unlock table');

assert.equal(CHAPTERS.length, 8, 'campaign must have eight chapters');
const missionIds = new Set();
for (const c of CHAPTERS) {
  assert.ok(c.missions.length >= 3, `chapter ${c.id} needs at least three missions`);
  assert.ok(c.intro.length && c.outro.length, `chapter ${c.id} needs intro/outro dialogue`);
  for (const m of c.missions) {
    assert.ok(!missionIds.has(m.id), `duplicate mission id ${m.id}`);
    missionIds.add(m.id);
    assert.ok(Array.isArray(m.at) && m.at.length === 2, `${m.id} has no world position`);
    assert.ok(m.reward.xp > 0 && m.reward.credits >= 0, `${m.id} has a bad reward`);
    if (m.reward.alien) assert.ok(ALIEN_BY_ID[m.reward.alien], `${m.id} rewards unknown alien`);
    for (const line of m.dialogue) {
      assert.ok(line.speaker && line.text, `${m.id} has an empty dialogue line`);
    }
  }
}
assert.ok(CHAPTERS.some((c) => c.missions.some((m) => m.type === 'boss')), 'campaign has no boss fight');
assert.equal(missionIds.size, 24, 'expected 24 story missions');

assert.equal(CHARACTERS.length, 13, 'expected 13 cast members');
assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, 13, 'character ids must be unique');
assert.ok(REGIONS.length >= 7, 'world map needs at least seven regions');

// These are the exact strings returned by Game.zoneName(). The explorer
// achievement compares them by name, so any drift silently breaks it.
const ZONE_NAMES = new Set([
  'Bellwood City',
  'Bellwood Outskirts',
  'Plumber HQ',
  'Forge of Creation',
  'Whispering Forest',
  'Iron Ridge',
  'Rust Desert',
  'Alien Badlands',
  'Mirror Lake',
]);
for (const r of REGIONS) {
  assert.ok(ZONE_NAMES.has(r.name), `region "${r.name}" never matches a zone name`);
}

const source = readFileSync(join(here, '../src/game/Game.ts'), 'utf8');
const unlocked = [...source.matchAll(/achievements\.unlock\(\s*'([^']+)'/g)].map((m) => m[1]);
for (const id of unlocked) {
  assert.ok(ACHIEVEMENT_BY_ID[id], `Game.ts unlocks unknown achievement "${id}"`);
}
for (const a of ACHIEVEMENTS) {
  assert.ok(a.name && a.desc, `achievement ${a.id} is incomplete`);
}

console.log(
  `OK · ${ALIENS.length} aliens · ${missionIds.size} missions in ${CHAPTERS.length} chapters · ` +
    `${CHARACTERS.length} characters · ${ACHIEVEMENTS.length} achievements · ${REGIONS.length} regions`,
);
