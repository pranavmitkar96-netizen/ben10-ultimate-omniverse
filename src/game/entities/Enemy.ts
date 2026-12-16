import * as THREE from 'three';
import type { AlienDef } from '../../data/aliens';
import type { DamageOptions, ProjectileConfig } from '../GameTypes';
import { animateRig, buildAlienRig, type Rig } from './CharacterFactory';
import { makeGlowSprite } from '../core/Materials';
import { clamp, damp, dampAngle, rand } from '../core/Utils';
import { audio } from '../core/Audio';

export type EnemyType =
  | 'drone'
  | 'enforcer'
  | 'beast'
  | 'flyer'
  | 'raider'
  | 'brute'
  | 'animo'
  | 'hex'
  | 'albedo'
  | 'aggregor'
  | 'aggregor-ult'
  | 'vilgax'
  | 'vilgax-final';

interface EnemyStatBlock {
  hp: number;
  damage: number;
  speed: number;
  radius: number;
  range: number;
  aggro: number;
  attackCd: number;
  boss: boolean;
  ranged: boolean;
  flying: boolean;
  name: string;
  scale: number;
  body: AlienDef['body'];
  colors: { primary: string; secondary: string; accent: string; eye: string };
  xp: number;
  color: string;
}

const ENEMY_STATS: Record<EnemyType, EnemyStatBlock> = {
  drone: {
    hp: 55, damage: 7, speed: 5.2, radius: 0.55, range: 14, aggro: 24, attackCd: 2.4, boss: false,
    ranged: true, flying: true, name: 'Alien Drone', scale: 0.75, body: 'mech',
    colors: { primary: '#3b2f4a', secondary: '#1b1424', accent: '#b388ff', eye: '#ff4dff' }, xp: 35, color: '#b388ff',
  },
  enforcer: {
    hp: 110, damage: 11, speed: 4.2, radius: 0.7, range: 2.4, aggro: 22, attackCd: 1.8, boss: false,
    ranged: false, flying: false, name: 'Enforcer', scale: 1.0, body: 'bulky',
    colors: { primary: '#4a3328', secondary: '#241812', accent: '#ff7043', eye: '#ff5252' }, xp: 55, color: '#ff7043',
  },
  beast: {
    hp: 90, damage: 13, speed: 6.2, radius: 0.8, range: 2.6, aggro: 22, attackCd: 1.6, boss: false,
    ranged: false, flying: false, name: 'Mutant Beast', scale: 0.95, body: 'quadruped',
    colors: { primary: '#5a7d3a', secondary: '#2f4620', accent: '#b2ff59', eye: '#ffea00' }, xp: 60, color: '#b2ff59',
  },
  flyer: {
    hp: 70, damage: 9, speed: 7.4, radius: 0.6, range: 16, aggro: 30, attackCd: 2.1, boss: false,
    ranged: true, flying: true, name: 'Sky Raider', scale: 0.9, body: 'flyer',
    colors: { primary: '#6a3fa0', secondary: '#3a1f5a', accent: '#e040fb', eye: '#ff80ab' }, xp: 65, color: '#e040fb',
  },
  raider: {
    hp: 140, damage: 15, speed: 5.0, radius: 0.75, range: 2.8, aggro: 26, attackCd: 1.7, boss: false,
    ranged: false, flying: false, name: 'Alien Raider', scale: 1.1, body: 'humanoid',
    colors: { primary: '#7a5c2e', secondary: '#3d2c12', accent: '#ffd54f', eye: '#ff7043' }, xp: 85, color: '#ffd54f',
  },
  brute: {
    hp: 240, damage: 20, speed: 3.6, radius: 1.1, range: 3.4, aggro: 26, attackCd: 2.2, boss: false,
    ranged: false, flying: false, name: 'Vilgax Brute', scale: 1.4, body: 'bulky',
    colors: { primary: '#5e2a2a', secondary: '#2b1010', accent: '#ff5252', eye: '#ff1744' }, xp: 120, color: '#ff5252',
  },
  animo: {
    hp: 850, damage: 18, speed: 4.2, radius: 1.3, range: 3.6, aggro: 60, attackCd: 2.0, boss: true,
    ranged: false, flying: false, name: 'Dr. Animo', scale: 1.45, body: 'humanoid',
    colors: { primary: '#cfd8dc', secondary: '#eeeeee', accent: '#76ff03', eye: '#76ff03' }, xp: 400, color: '#76ff03',
  },
  hex: {
    hp: 900, damage: 22, speed: 4.4, radius: 1.2, range: 18, aggro: 60, attackCd: 2.2, boss: true,
    ranged: true, flying: false, name: 'Hex', scale: 1.5, body: 'humanoid',
    colors: { primary: '#4a148c', secondary: '#1a0033', accent: '#00e676', eye: '#69f0ae' }, xp: 500, color: '#00e676',
  },
  albedo: {
    hp: 1100, damage: 24, speed: 5.4, radius: 1.1, range: 3.0, aggro: 70, attackCd: 1.6, boss: true,
    ranged: false, flying: false, name: 'Albedo', scale: 1.35, body: 'humanoid',
    colors: { primary: '#e0e0e0', secondary: '#212121', accent: '#ff1744', eye: '#ff1744' }, xp: 800, color: '#ff1744',
  },
  aggregor: {
    hp: 1200, damage: 26, speed: 5.0, radius: 1.3, range: 3.6, aggro: 70, attackCd: 1.8, boss: true,
    ranged: false, flying: false, name: 'Aggregor', scale: 1.55, body: 'bulky',
    colors: { primary: '#5d4037', secondary: '#2d1b16', accent: '#ff6d00', eye: '#ffab40' }, xp: 800, color: '#ff6d00',
  },
  'aggregor-ult': {
    hp: 1900, damage: 34, speed: 5.6, radius: 1.6, range: 22, aggro: 80, attackCd: 1.7, boss: true,
    ranged: true, flying: false, name: 'Aggregor Ascendant', scale: 1.9, body: 'giant',
    colors: { primary: '#4e342e', secondary: '#1b0f0b', accent: '#ff9100', eye: '#ffff00' }, xp: 1000, color: '#ff9100',
  },
  vilgax: {
    hp: 1400, damage: 30, speed: 4.6, radius: 1.5, range: 4.2, aggro: 80, attackCd: 1.8, boss: true,
    ranged: false, flying: false, name: 'Vilgax', scale: 1.9, body: 'giant',
    colors: { primary: '#5a2a6e', secondary: '#241030', accent: '#ff1744', eye: '#ff1744' }, xp: 1000, color: '#ff1744',
  },
  'vilgax-final': {
    hp: 2800, damage: 38, speed: 5.0, radius: 1.9, range: 24, aggro: 90, attackCd: 1.5, boss: true,
    ranged: true, flying: false, name: 'Vilgax Unbound', scale: 2.4, body: 'giant',
    colors: { primary: '#4a0f5e', secondary: '#12001c', accent: '#ff0055', eye: '#ff0055' }, xp: 1500, color: '#ff0055',
  },
};

function makeDef(type: EnemyType, name: string, colors: EnemyStatBlock['colors'], body: AlienDef['body'], scale: number): AlienDef {
  return {
    id: `enemy-${type}`,
    name,
    series: 'original',
    body,
    scale,
    colors,
    stats: { power: 5, speed: 5, durability: 5, energy: 5, jump: 5 },
    attack: 'melee',
    projectile: 'energy',
    meleeRange: 2.4,
    abilities: [
      { id: 'a', name: 'A', desc: '', kind: 'projectile', cooldown: 5, cost: 1 },
      { id: 'b', name: 'B', desc: '', kind: 'aoe', cooldown: 5, cost: 1 },
    ],
    passive: '',
    weakness: '',
    bio: '',
    unlock: { type: 'default', hint: '' },
  };
}

function makeHealthBar(color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 20;
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.38, 1);
  return { canvas, ctx: canvas.getContext('2d')!, tex, sprite, color, last: -1 };
}

export interface EnemyOptions {
  type: EnemyType;
  position: THREE.Vector3;
  level: number;
  onDeath: (e: Enemy) => void;
  onHitPlayer: (dmg: number, from: THREE.Vector3, boss: boolean) => void;
  spawnProjectile: (cfg: ProjectileConfig) => void;
  aoe: (pos: THREE.Vector3, radius: number, damage: number, color: string) => void;
  burst: (pos: THREE.Vector3, color: string, count?: number) => void;
  getHeight: (x: number, z: number) => number;
  onBossSpecial?: (e: Enemy) => void;
  elite?: boolean;
}

export class Enemy {
  type: EnemyType;
  stats: EnemyStatBlock;
  position: THREE.Vector3;
  home: THREE.Vector3;
  rig: Rig;
  group = new THREE.Group();
  hp: number;
  maxHp: number;
  alive = true;
  radius: number;
  damage: number;
  speed: number;
  level: number;
  isBoss: boolean;
  aggro = false;
  deadTimer = 0;
  private state: 'idle' | 'chase' | 'attack' | 'stagger' | 'dead' = 'idle';
  private wanderTarget = new THREE.Vector3();
  private wanderTimer = 0;
  private attackTimer = 0;
  private windup = 0;
  private attackCooldown = 0;
  private hurt = 0;
  private time = 0;
  private healthBar: ReturnType<typeof makeHealthBar>;
  private barVisible = false;
  private specialTimer = 6;
  private telegraph: THREE.Mesh | null = null;
  private telegraphTimer = 0;
  private phase = 1;
  private opts: EnemyOptions;
  private yaw = 0;
  private baseY = 0;
  private spawned = false;

  constructor(opts: EnemyOptions) {
    this.opts = opts;
    this.type = opts.type;
    this.stats = ENEMY_STATS[opts.type];
    this.level = opts.level;
    this.isBoss = this.stats.boss;
    this.maxHp = Math.round(this.stats.hp * (1 + (opts.level - 1) * 0.16));
    this.hp = this.maxHp;
    this.radius = this.stats.radius * this.stats.scale;
    this.damage = this.stats.damage * (1 + (opts.level - 1) * 0.1);
    this.speed = this.stats.speed;
    this.position = opts.position.clone();
    this.home = opts.position.clone();

    const def = makeDef(opts.type, this.stats.name, this.stats.colors, this.stats.body, this.stats.scale);
    this.rig = buildAlienRig(def);
    this.group.add(this.rig.group);
    this.group.position.copy(this.position);
    this.healthBar = makeHealthBar(this.stats.color);
    this.healthBar.sprite.position.y = this.rig.height + 0.8;
    this.group.add(this.healthBar.sprite);
    this.healthBar.sprite.visible = false;
    this.baseY = opts.getHeight(this.position.x, this.position.z);
    this.position.y = this.baseY + (this.stats.flying ? rand(3, 6) : 0);
    if (this.isBoss) {
      const glow = makeGlowSprite(this.stats.color, this.rig.height * 2.2);
      glow.position.y = this.rig.height * 0.45;
      glow.material.opacity = 0.16;
      this.group.add(glow);
    }
  }

  update(dt: number, playerPos: THREE.Vector3) {
    this.time += dt;
    if (!this.alive) {
      this.deadTimer += dt;
      animateRig(this.rig, {
        speed: 0, time: this.time, attacking: 0, attacking2: 0, hurt: 0,
        airborne: false, blocking: false, flying: false, dead: true, dash: 0,
      }, dt);
      this.group.position.copy(this.position);
      return;
    }

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.hurt = Math.max(0, this.hurt - dt * 4);

    const toPlayer = new THREE.Vector3().subVectors(playerPos, this.position);
    toPlayer.y = 0;
    const dist = toPlayer.length();
    const dir = dist > 0.01 ? toPlayer.clone().divideScalar(dist) : new THREE.Vector3(0, 0, 1);

    if (!this.aggro && dist < this.stats.aggro) this.aggro = true;

    // phase transitions
    if (this.isBoss) {
      const pct = this.hp / this.maxHp;
      const newPhase = pct > 0.66 ? 1 : pct > 0.33 ? 2 : 3;
      if (newPhase > this.phase) {
        this.phase = newPhase;
        this.speed *= 1.12;
        this.damage *= 1.08;
        this.opts.burst(this.position.clone().add(new THREE.Vector3(0, 1.5, 0)), this.stats.color, 40);
        audio.play('boss');
        this.specialTimer = 1.2;
      }
    }

    if (this.aggro) {
      // boss specials
      if (this.isBoss) {
        this.specialTimer -= dt;
        if (this.specialTimer <= 0 && dist < 45) {
          this.specialTimer = rand(6, 9);
          this.startSpecial();
        }
      }
      if (this.specialTimer > 0 && this.telegraphTimer > 0) {
        this.telegraphTimer -= dt;
        if (this.telegraph) {
          const s = 1 + (1 - this.telegraphTimer / 1.0) * 6;
          this.telegraph.scale.setScalar(s);
          (this.telegraph.material as THREE.MeshBasicMaterial).opacity = 0.35 * (this.telegraphTimer / 1.0);
        }
        if (this.telegraphTimer <= 0) {
          this.executeSpecial();
        }
      }

      if (this.stats.ranged && dist < this.stats.range && dist > 5 && this.attackCooldown <= 0) {
        this.attackCooldown = this.stats.attackCd;
        this.fireProjectile(dir);
        this.state = 'attack';
      } else if (!this.stats.ranged || dist < 6) {
        if (dist > this.stats.range * 0.8) {
          // move toward player
          const move = dir.multiplyScalar(this.speed * (this.isBoss ? 1 : 1));
          this.position.addScaledVector(move, dt);
          this.resolveSeparation();
          this.state = 'chase';
        } else if (this.attackCooldown <= 0 && this.windup <= 0) {
          this.windup = 0.42;
          this.attackCooldown = this.stats.attackCd;
        }
      }
      this.yaw = dampAngle(this.yaw, Math.atan2(dir.x, dir.z), 10, dt);

      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) {
          if (dist < this.stats.range + 1.5) {
            this.opts.onHitPlayer(this.damage, this.position.clone(), this.isBoss);
            this.opts.burst(playerPos.clone().add(new THREE.Vector3(0, 1, 0)), this.stats.color, 8);
          }
        }
      }
    } else {
      // wander
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = rand(2.5, 5.5);
        const a = rand(0, Math.PI * 2);
        const r = rand(3, 12);
        this.wanderTarget.set(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r);
      }
      const toW = new THREE.Vector3(this.wanderTarget.x - this.position.x, 0, this.wanderTarget.z - this.position.z);
      if (toW.lengthSq() > 0.5) {
        toW.normalize();
        this.position.addScaledVector(toW, this.speed * 0.3 * dt);
        this.yaw = dampAngle(this.yaw, Math.atan2(toW.x, toW.z), 5, dt);
      }
      this.state = 'idle';
    }

    // gravity / ground
    const ground = this.opts.getHeight(this.position.x, this.position.z);
    this.baseY = ground;
    if (this.stats.flying) {
      this.position.y = damp(this.position.y, ground + 3.2 + Math.sin(this.time * 1.6) * 0.6, 3, dt);
    } else {
      this.position.y = ground;
    }

    this.group.position.copy(this.position);
    this.rig.group.rotation.y = this.yaw;

    animateRig(this.rig, {
      speed: this.state === 'chase' ? this.speed : 0,
      time: this.time,
      attacking: this.windup > 0 ? 1 - this.windup / 0.42 : 0,
      attacking2: 0,
      hurt: this.hurt,
      airborne: this.stats.flying,
      blocking: false,
      flying: this.stats.flying,
      dead: false,
      dash: 0,
    }, dt);
    if (this.stats.flying) this.rig.group.position.y = 0.5 + Math.sin(this.time * 2) * 0.15;

    // health bar only when damaged or boss/aggro
    const showBar = this.isBoss || (this.hp < this.maxHp && this.aggro);
    this.healthBar.sprite.visible = showBar;
    if (showBar && this.healthBar.last !== this.hp) {
      this.drawHealthBar();
    }
    this.healthBar.sprite.position.y = this.rig.height + 0.8;
    this.healthBar.sprite.visible = showBar && !this.isBoss;
  }

  private resolveSeparation() {
    // cheap: nudge away from buildings is done by game collision for enemies only on spawn
  }

  private startSpecial() {
    if (this.type === 'hex' || this.type === 'vilgax-final' || this.type === 'aggregor-ult') {
      // ranged volley
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        this.opts.spawnProjectile({
          position: this.position.clone().add(new THREE.Vector3(0, this.rig.height * 0.6, 0)),
          direction: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)),
          speed: 20,
          damage: this.damage * 0.7,
          color: this.stats.color,
          style: 'void',
          owner: 'enemy',
          radius: 0.9,
          life: 3,
        });
      }
      audio.play('boss');
      return;
    }
    // shockwave telegraph
    const geo = new THREE.RingGeometry(0.6, 1, 32);
    const mat = new THREE.MeshBasicMaterial({
      color: this.stats.color,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.position.x, this.baseY + 0.2, this.position.z);
    this.group.parent?.add(ring);
    ring.scale.setScalar(1);
    this.telegraph = ring;
    this.telegraphTimer = 1.0;
    audio.play('boss');
  }

  private executeSpecial() {
    if (!this.telegraph) return;
    const radius = 10 + this.phase * 1.5;
    this.opts.aoe(
      new THREE.Vector3(this.position.x, this.baseY, this.position.z),
      radius,
      this.damage * 1.3,
      this.stats.color,
    );
    this.telegraph.removeFromParent();
    this.telegraph.geometry.dispose();
    (this.telegraph.material as THREE.Material).dispose();
    this.telegraph = null;
    this.telegraphTimer = 0;
  }

  private fireProjectile(dir: THREE.Vector3) {
    for (let i = 0; i < (this.isBoss ? 3 : 1); i++) {
      const spread = this.isBoss ? (i - 1) * 0.13 : 0;
      const d = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
      this.opts.spawnProjectile({
        position: this.position.clone().add(new THREE.Vector3(0, this.rig.height * 0.55, 0)).addScaledVector(d, 1),
        direction: d,
        speed: 22,
        damage: this.damage * 0.8,
        color: this.stats.color,
        style: this.type === 'hex' ? 'void' : 'energy',
        owner: 'enemy',
        radius: 0.8,
        life: 3,
      });
    }
  }

  takeDamage(amount: number, opts?: DamageOptions) {
    if (!this.alive) return;
    this.aggro = true;
    const dmg = opts?.crit ? amount * 1.3 : amount;
    this.hp -= dmg;
    this.hurt = 1;
    this.opts.burst(this.position.clone().add(new THREE.Vector3(0, this.rig.height * 0.5, 0)), this.stats.color, opts?.crit ? 14 : 7);
    if (opts?.knockback && !this.isBoss) {
      const from = opts.from ?? this.position;
      const kb = this.position.clone().sub(from).setY(0);
      if (kb.lengthSq() > 0.001) {
        kb.normalize().multiplyScalar(opts.knockback * 0.16);
        this.position.add(kb);
      }
    }
    if (this.isBoss) {
      this.opts.onBossSpecial?.(this);
    }
    this.drawHealthBar();
    if (this.hp <= 0) this.die();
  }

  private die() {
    this.alive = false;
    this.state = 'dead';
    this.hp = 0;
    this.deadTimer = 0;
    this.healthBar.sprite.visible = false;
    if (this.telegraph) {
      this.telegraph.removeFromParent();
      this.telegraph = null;
    }
    this.opts.burst(this.position.clone().add(new THREE.Vector3(0, 1, 0)), this.stats.color, 30);
    audio.play(this.isBoss ? 'death' : 'hit');
    this.opts.onDeath(this);
  }

  private drawHealthBar() {
    const { ctx, canvas, tex } = this.healthBar;
    const pct = clamp(this.hp / this.maxHp, 0, 1);
    if (Math.abs(this.hp - this.healthBar.last) < 0.5) return;
    this.healthBar.last = this.hp;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 4, 128, 12);
    ctx.fillStyle = this.stats.color;
    ctx.fillRect(1, 5, 126 * pct, 10);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 4.5, 127, 11);
    tex.needsUpdate = true;
  }

  dispose() {
    this.group.removeFromParent();
    if (this.telegraph) {
      this.telegraph.removeFromParent();
      this.telegraph.geometry.dispose();
      (this.telegraph.material as THREE.Material).dispose();
    }
  }
}

export const BOSS_TYPES: EnemyType[] = ['animo', 'hex', 'albedo', 'aggregor', 'aggregor-ult', 'vilgax', 'vilgax-final'];
