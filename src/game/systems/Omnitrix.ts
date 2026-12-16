import { ALIEN_BY_ID, STARTER_ALIENS, aliensForChapter, type AlienDef } from '../../data/aliens';

/** Owns unlocked-alien state and the selection used by the Omnitrix wheel. */
export class OmnitrixSystem {
  unlocked = new Set<string>(STARTER_ALIENS);
  current = 'heatblast';
  onChange?: () => void;

  unlock(id: string) {
    if (!ALIEN_BY_ID[id] || this.unlocked.has(id)) return false;
    this.unlocked.add(id);
    this.onChange?.();
    return true;
  }

  unlockChapter(chapter: number) {
    const ids = aliensForChapter(chapter);
    const added: string[] = [];
    ids.forEach((id) => {
      if (!this.unlocked.has(id)) {
        this.unlocked.add(id);
        added.push(id);
      }
    });
    if (added.length) this.onChange?.();
    return added;
  }

  isUnlocked(id: string) {
    return this.unlocked.has(id);
  }

  get def(): AlienDef {
    return ALIEN_BY_ID[this.current] ?? ALIEN_BY_ID.heatblast;
  }

  setCurrent(id: string) {
    if (this.unlocked.has(id)) this.current = id;
  }

  load(ids: string[], current: string) {
    this.unlocked = new Set([...STARTER_ALIENS, ...ids.filter((id) => !!ALIEN_BY_ID[id])]);
    if (ALIEN_BY_ID[current]) this.current = current;
    this.onChange?.();
  }

  toJSON() {
    return [...this.unlocked];
  }
}
