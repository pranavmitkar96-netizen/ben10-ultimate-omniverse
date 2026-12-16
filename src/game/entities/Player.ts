import * as THREE from 'three';
import type { AlienDef } from '../../data/aliens';
import { ALIEN_BY_ID } from '../../data/aliens';
import type { Settings } from '../core/Store';
import type { Input } from '../core/Input';
import type { GameApi, Hittable } from '../GameTypes';
import { animateRig, buildAlienRig, buildHumanRig, type Rig } from '../entities/CharacterFactory';
import { clamp, damp, dampAngle, rand } from '../core/Utils';
import { audio } from '../core/Audio';
import { makeGlowSprite } from '../core/Materials';

export interface PlayerOptions {
  quality: number;
  settings: Settings;
}

const GRAVITY = 30;

export class Player {
  group = new THREE.Group();
  rig!: Rig;
  def: AlienDef;
  alienId: string;
  position = new THREE.Vector3(0, 3, 34);
  velocity = new THREE.Vector3();
  yaw = Math.PI;
  radius = 0.55;
  grounded = true;

  health = 100;
  maxHealth = 100;
  energy = 100;
  maxEnergy = 100;
  level = 1;
  xp = 0;
  xpNext = 250;
  credits = 0;

  attacking = 0;
  attack2 = 0;
  attackCooldown = 0;
  combo = 0;
  comboTimer = 0;
  hurt = 0;
  dead = false;
  deadTimer = 0;
  private deathReported = false;

  dodgeTimer = 0;
  dodgeCooldown = 0;
  iframes = 0;
  blocking = false;
  transformCooldown = 0;
  transforming = 0;
  flightTimer = 0;
  flyEnergy = 0;

  abilityCooldowns = [0, 0];
  buffTimer = 0;
  powerBuff = 1;
  speedBuff = 1;
  phaseTimer = 0;

  cameraYaw = Math.PI;
  cameraPitch = 0.22;
  cameraDistance = 9;
  cameraTarget = new THREE.Vector3();
  shakeAmount = 0;
  lastDamageAt = 0;
  time = 0;
  private attackHitDone = false;
  private lastAttackAt = -10;
  private game: GameApi;
  private input: Input;
  private camera: THREE.PerspectiveCamera;
  private settings: Settings;
  private glow?: THREE.Sprite;

  constructor(game: GameApi, input: Input, settings: Settings, alienId = 'heatblast') {
    this.game = game;
    this.input = input;
    this.camera = game.camera;
    this.settings = settings;
    this.alienId = alienId;
    this.def = ALIEN_BY_ID[alienId] ?? ALIEN_BY_ID.heatblast;
    this.buildRig();
    game.scene.add(this.group);
    this.applyStats();
    this.position.y = game.getHeight(0, 34) + 2;
    this.group.position.copy(this.position);
  }

  private buildRig() {
    if (this.rig) {
      this.group.remove(this.rig.group);
      this.rig.group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
      });
      this.rig.eyeMat.dispose();
    }
    this.rig = buildAlienRig(this.def);
    this.group.add(this.rig.group);
    this.radius = Math.max(0.42, this.rig.radius * 0.72);
    this.disposeGlow();
  }

  private disposeGlow() {
    if (!this.glow) return;
    this.group.remove(this.glow);
    this.glow.material.map?.dispose();
    this.glow.material.dispose();
    this.glow = undefined;
  }

  applyStats() {
    const s = this.def.stats;
    const levelBonus = (this.level - 1) * 5;
    this.maxHealth = 80 + s.durability * 12 + levelBonus;
    this.maxEnergy = 60 + s.energy * 6;
    this.health = this.maxHealth;
    this.energy = this.maxEnergy;
  }

  get moveSpeed() {
    return (5.2 + this.def.stats.speed * 0.55) * this.speedBuff * this.rig.scale;
  }

  get jumpPower() {
    return (6.5 + this.def.stats.jump * 0.62) * Math.sqrt(this.rig.scale);
  }

  get attackDamage() {
    return (12 + this.def.stats.power * 2.4) * this.powerBuff + this.level * 1.5;
  }

  get isFlying() {
    return this.flightTimer > 0;
  }

  setSettings(s: Settings) {
    this.settings = s;
  }

  transformTo(alienId: string, instant = false) {
    const def = ALIEN_BY_ID[alienId];
    if (!def) return;
    if (!instant && this.transformCooldown > 0) return;
    this.def = def;
    this.alienId = alienId;
    this.buildRig();
    this.applyStats();
    this.energy = this.maxEnergy;
    this.abilityCooldowns = [0, 0];
    this.transformCooldown = 2.2;
    this.transforming = instant ? 0 : 0.85;
    this.iframes = Math.max(this.iframes, 0.85);
    this.flightTimer = 0;
    this.game.onTransform(def);
    if (!instant) audio.play('transform');
    this.disposeGlow();
    const sprite = makeGlowSprite(def.colors.accent, 4.2 * this.rig.scale);
    sprite.position.y = this.rig.height * 0.5;
    sprite.material.opacity = 0.0;
    this.group.add(sprite);
    this.glow = sprite;
  }

  respawn(position: THREE.Vector3) {
    this.dead = false;
    this.deadTimer = 0;
    this.deathReported = false;
    this.health = this.maxHealth;
    this.energy = this.maxEnergy;
    this.position.copy(position);
    this.position.y = this.game.getHeight(position.x, position.z) + 2;
    this.velocity.set(0, 0, 0);
    this.group.rotation.z = 0;
    this.group.position.copy(this.position);
    this.iframes = 2;
    this.flightTimer = 0;
  }

  /**
   * Cooldowns keep running while a menu is open, otherwise the Omnitrix can
   * recharge forever behind the wheel overlay.
   */
  tickCooldowns(dt: number) {
    this.transformCooldown = Math.max(0, this.transformCooldown - dt);
    this.abilityCooldowns = this.abilityCooldowns.map((c) => Math.max(0, c - dt)) as [number, number];
    this.iframes = Math.max(0, this.iframes - dt);
  }

  update(dt: number) {
    this.time += dt;
    this.tickCooldowns(dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.hurt = Math.max(0, this.hurt - dt * 3);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    this.transforming = Math.max(0, this.transforming - dt);
    this.buffTimer = Math.max(0, this.buffTimer - dt);
    this.phaseTimer = Math.max(0, this.phaseTimer - dt);
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 4);
    if (this.buffTimer <= 0) {
      this.powerBuff = 1;
      this.speedBuff = 1;
    }
    if (this.comboTimer <= 0) this.combo = 0;

    if (this.dead) {
      this.deadTimer += dt;
      this.rig.group.rotation.z = Math.min(1.4, this.rig.group.rotation.z + dt * 3);
      this.rig.group.position.y = Math.max(-0.2, this.rig.group.position.y - dt);
      if (this.deadTimer > 2.4 && !this.deathReported) {
        this.deathReported = true;
        this.game.onPlayerDied();
      }
      return;
    }

    this.updateCamera(dt);

    // energy & health regen
    this.energy = clamp(this.energy + dt * (4 + this.def.stats.energy * 0.7), 0, this.maxEnergy);
    if (this.time - this.lastDamageAt > 7) {
      this.health = clamp(this.health + dt * 2.2, 0, this.maxHealth);
    }

    if (this.transforming > 0) {
      this.updateRig(dt, 0);
      return;
    }

    // block
    this.blocking = this.input.isDown('block') && this.grounded && !this.isFlying;
    if (this.blocking) this.speedBuff = 0.45;
    else if (this.buffTimer > 0 && this.powerBuff > 1) this.speedBuff = 1.15;
    else this.speedBuff = 1;

    // dodge
    if (this.input.justPressed('dodge') && this.dodgeCooldown <= 0) {
      const dir = this.currentMoveDirection();
      if (dir.lengthSq() < 0.01) dir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).negate();
      this.velocity.x = dir.x * 20;
      this.velocity.z = dir.z * 20;
      this.dodgeTimer = 0.32;
      this.dodgeCooldown = 1.1;
      this.iframes = 0.45;
      this.blocking = false;
      audio.play('dodge');
    }
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);

    // movement
    const mv = this.input.moveVector();
    const forward = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    const right = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    const wish = new THREE.Vector3()
      .addScaledVector(forward, -mv.y)
      .addScaledVector(right, mv.x);
    if (wish.lengthSq() > 1) wish.normalize();

    const sprinting = this.input.isDown('sprint') && mv.y < -0.1 && this.grounded && !this.blocking;
    let speed = this.moveSpeed * (sprinting ? 1.55 : 1) * (this.blocking ? 0.5 : 1);
    if (this.isFlying) speed *= 1.8;

    if (this.dodgeTimer <= 0) {
      const targetVx = wish.x * speed;
      const targetVz = wish.z * speed;
      this.velocity.x = damp(this.velocity.x, targetVx, this.grounded || this.isFlying ? 14 : 4, dt);
      this.velocity.z = damp(this.velocity.z, targetVz, this.grounded || this.isFlying ? 14 : 4, dt);
    }

    if (wish.lengthSq() > 0.01) {
      const targetYaw = Math.atan2(wish.x, wish.z);
      this.yaw = dampAngle(this.yaw, targetYaw, 16, dt);
    } else if (this.attacking <= 0) {
      // face camera direction when standing still (like the series' hero stance)
      this.yaw = dampAngle(this.yaw, this.cameraYaw + Math.PI, 4, dt);
    }

    // jump / flight
    if (this.input.justPressed('jump')) {
      if (this.isFlying) {
        this.flightTimer = 0;
        this.velocity.y = 4;
        this.game.setFlight(false);
      } else if (this.grounded) {
        this.velocity.y = this.jumpPower;
        this.grounded = false;
        audio.play('jump');
      }
    }
    if (this.isFlying) {
      this.velocity.y = damp(this.velocity.y, (3.2 + Math.sin(this.time * 2.4) * 0.5), 8, dt);
    } else {
      this.velocity.y -= GRAVITY * dt;
    }

    this.position.addScaledVector(this.velocity, dt);
    this.game.resolveCollision(this.position, this.radius);

    const ground = this.game.getHeight(this.position.x, this.position.z);
    const baseY = this.isFlying ? ground + 6.5 : ground + 0.05;
    if (this.isFlying) {
      this.position.y = damp(this.position.y, baseY, 4, dt);
      this.grounded = false;
    } else {
      if (this.position.y <= baseY) {
        this.position.y = baseY;
        if (this.velocity.y < -8) this.game.shake(0.06);
        this.velocity.y = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }
    }

    this.flightTimer = Math.max(0, this.flightTimer - dt);
    if (this.flightTimer === 0) this.game.setFlight(false);

    // attack
    if (this.input.justPressed('attack') && this.attackCooldown <= 0 && !this.blocking) {
      this.startAttack();
    }
    if (this.attacking > 0) {
      const prev = this.attacking;
      this.attacking = Math.max(0, this.attacking - dt);
      const total = 0.4;
      const progress = 1 - this.attacking / total;
      if (!this.attackHitDone && progress >= 0.42) {
        this.attackHitDone = true;
        this.dealMeleeDamage();
      }
      if (prev > 0 && this.attacking === 0) this.attackCooldown = 0.1;
    }
    if (this.attack2 > 0) this.attack2 = Math.max(0, this.attack2 - dt);

    // abilities
    if (this.input.justPressed('special1')) this.useAbility(0);
    if (this.input.justPressed('special2')) this.useAbility(1);

    // rig animation
    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.updateRig(dt, horizontalSpeed);

    this.group.position.copy(this.position);
    this.rig.group.rotation.y = this.yaw;
    this.group.rotation.y = 0;

    if (this.transforming > 0 && this.glow) this.glow.material.opacity = 0.65;
    else if (this.glow) this.glow.material.opacity = 0.12 + Math.sin(this.time * 3) * 0.04;
  }

  private updateRig(dt: number, speed: number) {
    animateRig(this.rig, {
      speed,
      time: this.time,
      attacking: this.attacking > 0 ? 1 - this.attacking / 0.4 : 0,
      attacking2: this.attack2 > 0 ? 1 - this.attack2 / 0.4 : 0,
      hurt: this.hurt,
      airborne: !this.grounded,
      blocking: this.blocking,
      flying: this.isFlying,
      dead: this.dead,
      dash: this.dodgeTimer,
    }, dt);
    if (this.isFlying) {
      this.rig.group.position.y = 0.6 + Math.sin(this.time * 3) * 0.12;
    } else {
      this.rig.group.position.y = 0;
    }
  }

  private currentMoveDirection() {
    const mv = this.input.moveVector();
    const forward = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    const right = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    return new THREE.Vector3().addScaledVector(forward, -mv.y).addScaledVector(right, mv.x);
  }

  private startAttack() {
    this.attacking = 0.4;
    this.attackHitDone = false;
    this.attackCooldown = this.def.attack === 'melee' ? 0.34 : 0.44;
    if (this.time - this.lastAttackAt < 1.4) this.combo = Math.min(9, this.combo + 1);
    else this.combo = 1;
    this.comboTimer = 1.5;
    this.lastAttackAt = this.time;
    this.attack2 = 0;

    const aimDir = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    if (this.def.attack === 'ranged' || this.def.attack === 'hybrid') {
      const dmg = this.attackDamage * (this.def.attack === 'ranged' ? 0.85 : 0.5);
      this.game.spawnProjectile({
        position: this.position.clone().add(new THREE.Vector3(0, this.rig.height * 0.55, 0)).addScaledVector(aimDir, 1.1),
        direction: aimDir,
        speed: 36,
        damage: dmg,
        color: this.def.colors.accent,
        style: this.def.projectile,
        owner: 'player',
        radius: 0.7,
        life: 2.2,
      });
      audio.play('ability');
    }
    if (this.def.attack !== 'ranged') audio.play('hit');
  }

  private dealMeleeDamage() {
    const range = this.def.meleeRange * this.rig.scale + 0.6;
    const aimDir = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const comboMult = 1 + Math.min(this.combo, 6) * 0.09;
    const dmg = this.attackDamage * comboMult;
    let hit = false;
    const targets = this.game.enemies;
    for (const e of targets) {
      if (!e.alive) continue;
      const to = new THREE.Vector3().subVectors(e.position, this.position);
      to.y = 0;
      const dist = to.length() - e.radius;
      if (dist > range) continue;
      const dot = to.normalize().dot(aimDir);
      if (dot < 0.25) continue;
      e.takeDamage(dmg, {
        knockback: 6,
        from: this.position.clone(),
        crit: this.combo >= 4,
      });
      hit = true;
      this.game.burst(e.position.clone().add(new THREE.Vector3(0, 1.2, 0)), this.def.colors.accent, 8);
    }
    const worldHit = this.position.clone().addScaledVector(aimDir, range * 0.55);
    this.game.hitDestructibles(worldHit, range, dmg);
    if (hit) {
      audio.play('hit');
      this.game.shake(0.06);
    }
  }

  useAbility(index: 0 | 1) {
    const ab = this.def.abilities[index];
    if (!ab) return;
    if (this.abilityCooldowns[index] > 0) {
      audio.play('ui');
      return;
    }
    if (this.energy < ab.cost) {
      this.game.notify('Not enough energy', 'Wait for the Omnitrix to recharge');
      audio.play('ui');
      return;
    }
    this.energy -= ab.cost;
    this.abilityCooldowns[index] = ab.cooldown;
    this.game.onAbility(this.def, index);
    audio.play('ability');
    this.game.shake(0.08);

    const aimDir = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const origin = this.position.clone().add(new THREE.Vector3(0, this.rig.height * 0.5, 0));
    const color = ab.color ?? this.def.colors.accent;
    const dmg = (ab.damage ?? 20) * (0.7 + this.def.stats.power * 0.08);

    switch (ab.kind) {
      case 'projectile': {
        const count = ab.count ?? 1;
        for (let i = 0; i < count; i++) {
          const spread = ab.spread ?? 0;
          const dir = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (i - (count - 1) / 2) * spread + rand(-0.03, 0.03));
          this.game.spawnProjectile({
            position: origin.clone(),
            direction: dir,
            speed: ab.speed ?? 32,
            damage: dmg,
            color,
            style: ab.projectile ?? this.def.projectile,
            owner: 'player',
            radius: 0.9,
            life: 2.4,
          });
        }
        break;
      }
      case 'aoe':
        this.game.aoe(this.position.clone(), ab.radius ?? 8, dmg, color);
        break;
      case 'dash': {
        const dir = aimDir.clone();
        this.velocity.x = dir.x * (ab.speed ?? 30);
        this.velocity.z = dir.z * (ab.speed ?? 30);
        this.dodgeTimer = ab.duration ?? 0.5;
        this.iframes = ab.duration ?? 0.5;
        this.game.aoe(this.position.clone().addScaledVector(dir, 3), (ab.radius ?? 3) + 2, dmg, color);
        break;
      }
      case 'beam':
        this.game.spawnProjectile({
          position: origin.clone(),
          direction: aimDir,
          speed: ab.speed ?? 50,
          damage: dmg,
          color,
          style: this.def.projectile,
          owner: 'player',
          radius: 1.4,
          life: 1.2,
          pierce: true,
        });
        break;
      case 'buff':
        this.buffTimer = ab.duration ?? 8;
        this.powerBuff = 1.45;
        this.speedBuff = 1.25;
        if (this.def.id === 'ghostfreak' || this.def.id === 'big-chill') this.phaseTimer = ab.duration ?? 4;
        break;
      case 'heal':
        this.game.aoe(this.position.clone(), ab.radius ?? 8, dmg, color, dmg * 0.7);
        break;
      case 'pull':
        this.game.pull(this.position.clone(), ab.radius ?? 10, dmg);
        break;
      case 'summon':
        this.game.summonClones(2, ab.duration ?? 10, dmg * 0.7);
        break;
      case 'flight':
        this.flightTimer = ab.duration ?? 6;
        this.game.setFlight(true);
        this.velocity.y = 5;
        this.grounded = false;
        break;
    }
  }

  takeDamage(amount: number, opts?: { from?: THREE.Vector3; ignoreBlock?: boolean }) {
    if (this.dead || this.iframes > 0 || this.transforming > 0) return;
    if (this.phaseTimer > 0) return;
    let dmg = amount;
    if (this.blocking && !opts?.ignoreBlock) {
      dmg *= 0.25;
      audio.play('block');
      if (opts?.from) {
        this.velocity.addScaledVector(opts.from.clone().sub(this.position).setY(0).normalize(), -3);
      }
    } else {
      audio.play('hurt');
      this.hurt = 1;
      this.game.playerDamageFlash();
    }
    this.health -= dmg;
    this.lastDamageAt = this.time;
    this.shakeAmount = Math.min(0.5, this.shakeAmount + 0.12);
    this.game.shake(this.settings.screenShake ? 0.12 : 0);
    if (opts?.from) {
      const kb = opts.from.clone().sub(this.position).setY(0);
      if (kb.lengthSq() > 0.01) this.velocity.addScaledVector(kb.normalize(), -4);
    }
    if (this.health <= 0) {
      this.health = 0;
      this.dead = true;
      this.deadTimer = 0;
      this.deathReported = false;
      audio.play('death');
    }
  }

  heal(amount: number) {
    this.health = clamp(this.health + amount, 0, this.maxHealth);
  }

  addEnergy(amount: number) {
    this.energy = clamp(this.energy + amount, 0, this.maxEnergy);
  }

  private updateCamera(dt: number) {
    if (!this.settings) return;
    const look = this.input.consumeLook();
    const sens = 0.0024 * this.settings.sensitivity;
    if (this.input.isPointerLocked || look.x !== 0 || look.y !== 0) {
      this.cameraYaw -= look.x * sens;
      this.cameraPitch = clamp(
        this.cameraPitch + look.y * sens * (this.settings.invertY ? -1 : 1),
        -0.35,
        1.1,
      );
    }

    const mode = this.settings.cameraMode;
    const baseDist = mode === 'far' ? 13 : mode === 'shoulder' ? 7.5 : 9.5;
    const dist = baseDist * this.rig.scale;
    this.cameraDistance = damp(this.cameraDistance, dist, 4, dt);
    const targetY = this.position.y + this.rig.height * 0.62;
    const target = new THREE.Vector3(this.position.x, targetY, this.position.z);
    this.cameraTarget.lerp(target, 1 - Math.exp(-10 * dt));

    const horizontal = Math.cos(this.cameraPitch) * this.cameraDistance;
    const vertical = Math.sin(this.cameraPitch) * this.cameraDistance + 1.4;
    const desired = new THREE.Vector3(
      this.cameraTarget.x + Math.sin(this.cameraYaw) * horizontal,
      this.cameraTarget.y + vertical,
      this.cameraTarget.z + Math.cos(this.cameraYaw) * horizontal,
    );

    const groundY = this.game.getHeight(desired.x, desired.z) + 1.2;
    if (desired.y < groundY) desired.y = groundY;

    this.camera.position.lerp(desired, 1 - Math.exp(-12 * dt));

    if (this.shakeAmount > 0 && this.settings.screenShake) {
      this.camera.position.x += rand(-1, 1) * this.shakeAmount * 0.25;
      this.camera.position.y += rand(-1, 1) * this.shakeAmount * 0.25;
    }
    this.camera.lookAt(this.cameraTarget);
  }

  get facing() {
    return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }

  dispose() {
    this.group.removeFromParent();
  }
}
