import { ACHIEVEMENT_BY_ID } from '../../data/achievements';

export class AchievementsSystem {
  unlocked = new Set<string>();
  private notify: (id: string) => void;

  constructor(notify: (id: string) => void) {
    this.notify = notify;
  }

  has(id: string) {
    return this.unlocked.has(id);
  }

  unlock(id: string) {
    if (this.unlocked.has(id)) return;
    if (!ACHIEVEMENT_BY_ID[id]) return;
    this.unlocked.add(id);
    this.notify(id);
  }

  load(ids: string[]) {
    this.unlocked = new Set(ids.filter((id) => !!ACHIEVEMENT_BY_ID[id]));
  }

  toJSON() {
    return [...this.unlocked];
  }
}
