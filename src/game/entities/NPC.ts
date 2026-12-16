import * as THREE from 'three';
import type { CharacterDef } from '../../data/characters';
import { ALIEN_BY_ID } from '../../data/aliens';
import type { DialogueLine } from '../../data/chapters';
import { animateRig, buildAlienRig, buildHumanRig, type Rig } from './CharacterFactory';
import { makeLabelSprite } from '../world/Props';

export interface NPCOptions {
  id: string;
  name: string;
  character?: CharacterDef;
  alienId?: string;
  position: THREE.Vector3;
  lines: DialogueLine[];
  color?: string;
  scale?: number;
}

export class NPC {
  id: string;
  name: string;
  group = new THREE.Group();
  rig: Rig;
  position: THREE.Vector3;
  lines: DialogueLine[];
  radius = 0.9;
  private time = Math.random() * 5;
  private label: THREE.Sprite;

  constructor(opts: NPCOptions) {
    this.id = opts.id;
    this.name = opts.name;
    this.position = opts.position.clone();
    this.lines = opts.lines;
    if (opts.alienId && ALIEN_BY_ID[opts.alienId]) {
      this.rig = buildAlienRig(ALIEN_BY_ID[opts.alienId]);
    } else if (opts.character) {
      this.rig = buildHumanRig(opts.character.name, opts.character.colors);
      this.rig.group.scale.setScalar((opts.scale ?? 1) * 0.95);
    } else {
      this.rig = buildHumanRig(opts.name, {
        skin: '#e8b98a',
        hair: opts.color ?? '#3e2723',
        shirt: '#546e7a',
        accent: '#90caf9',
      });
    }
    this.group.add(this.rig.group);
    this.group.position.copy(this.position);
    this.label = makeLabelSprite(opts.name, opts.color ?? '#8dffb0');
    this.label.position.y = this.rig.height + 0.7;
    this.label.scale.set(4.2, 1.05, 1);
    this.group.add(this.label);
    this.radius = Math.max(0.8, this.rig.radius);
  }

  update(dt: number, playerPos: THREE.Vector3) {
    this.time += dt;
    const to = new THREE.Vector3().subVectors(playerPos, this.position);
    const dist = to.length();
    const facing = dist < 10 ? Math.atan2(to.x, to.z) : Math.sin(this.time * 0.2) * 1.2;
    this.rig.group.rotation.y = facing;
    this.label.position.y = this.rig.height + 0.7;
    animateRig(this.rig, {
      speed: 0,
      time: this.time,
      attacking: 0,
      attacking2: 0,
      hurt: 0,
      airborne: false,
      blocking: false,
      flying: false,
      dead: false,
      dash: 0,
    }, dt);
    this.rig.group.position.y = Math.sin(this.time * 1.6) * 0.02;
  }

  dispose() {
    this.group.removeFromParent();
  }
}
