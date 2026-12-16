import * as THREE from 'three';
import { makeGlowSprite } from '../core/Materials';
import { toon } from '../core/Materials';

export type DestructibleKind = 'crate' | 'barrel' | 'crystal';

/** Breakable prop used for combat feedback, loot and chain explosions. */
export class Destructible {
  group = new THREE.Group();
  kind: DestructibleKind;
  position: THREE.Vector3;
  radius: number;
  hp: number;
  maxHp: number;
  alive = true;
  color: string;
  private time = Math.random() * 6;
  private glow?: THREE.Sprite;

  constructor(kind: DestructibleKind, position: THREE.Vector3) {
    this.kind = kind;
    this.position = position.clone();
    this.hp = kind === 'barrel' ? 24 : kind === 'crystal' ? 46 : 32;
    this.maxHp = this.hp;
    this.radius = kind === 'crystal' ? 1.25 : 1.05;
    this.color = kind === 'barrel' ? '#ffb74d' : kind === 'crystal' ? '#8ee8ff' : '#c79a5b';
    this.build();
    this.group.position.copy(this.position);
  }

  private build() {
    if (this.kind === 'crate') {
      const wood = toon('#a9793f');
      const dark = toon('#5c3f1f');
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), wood);
      box.position.y = 0.8;
      box.castShadow = true;
      this.group.add(box);
      const geoV = new THREE.BoxGeometry(0.22, 1.7, 1.7);
      const geoH = new THREE.BoxGeometry(1.7, 0.22, 1.7);
      for (const g of [geoV, geoH]) {
        const band = new THREE.Mesh(g, dark);
        band.position.y = 0.8;
        this.group.add(band);
      }
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 0.22), dark);
      band2.position.set(0, 1.2, 0.8);
      this.group.add(band2);
    } else if (this.kind === 'barrel') {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.66, 0.7, 1.6, 12),
        toon('#e65100', { emissive: '#ff8f00', emissiveIntensity: 0.25 }),
      );
      body.position.y = 0.8;
      body.castShadow = true;
      this.group.add(body);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.09, 6, 16),
        toon('#263238'),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.15;
      this.group.add(ring);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12), toon('#ffca28'));
      top.position.y = 1.62;
      this.group.add(top);
      this.glow = makeGlowSprite('#ff8f00', 3.2);
      this.glow.position.y = 1;
      this.glow.material.opacity = 0.2;
      this.group.add(this.glow);
    } else {
      const mat = toon('#6fd8f5', {
        emissive: '#26c6da',
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.92,
      });
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), mat);
      shard.position.y = 1.3;
      shard.castShadow = true;
      shard.rotation.y = 0.4;
      this.group.add(shard);
      const shard2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mat);
      shard2.position.set(0.7, 0.6, 0.2);
      shard2.rotation.z = 0.3;
      this.group.add(shard2);
      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), toon('#37474f'));
      base.position.y = 0.2;
      base.scale.y = 0.4;
      this.group.add(base);
      this.glow = makeGlowSprite('#4dd0e1', 3.6);
      this.glow.position.y = 1.1;
      this.glow.material.opacity = 0.24;
      this.group.add(this.glow);
    }
  }

  update(dt: number, _time: number) {
    if (!this.alive) return;
    this.time += dt;
    if (this.kind === 'crystal') {
      this.group.rotation.y += dt * 0.25;
      if (this.glow) this.glow.material.opacity = 0.18 + Math.sin(this.time * 2.2) * 0.08;
    }
    if (this.kind === 'barrel' && this.glow) {
      this.glow.material.opacity = 0.16 + Math.sin(this.time * 3.2) * 0.07;
    }
  }

  /** Returns true when the prop breaks on this hit. */
  takeDamage(amount: number) {
    if (!this.alive) return false;
    this.hp -= amount;
    this.group.scale.setScalar(1 + Math.max(0, (1 - this.hp / this.maxHp)) * 0.03);
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
    });
  }
}
