import * as THREE from 'three';
import type { ProjectileConfig } from '../GameTypes';
import { makeGlowSprite } from '../core/Materials';
import { rand } from '../core/Utils';

export class Projectile {
  mesh: THREE.Group;
  position: THREE.Vector3;
  private velocity: THREE.Vector3;
  damage: number;
  radius: number;
  life: number;
  owner: 'player' | 'enemy';
  pierce: boolean;
  style: string;
  color: string;
  dead = false;
  hitSet = new Set<object>();
  private time = 0;
  private core: THREE.Mesh;

  constructor(cfg: ProjectileConfig) {
    this.position = cfg.position.clone();
    this.velocity = cfg.direction.clone().normalize().multiplyScalar(cfg.speed);
    this.damage = cfg.damage;
    this.radius = cfg.radius ?? 0.6;
    this.life = cfg.life ?? 2.5;
    this.owner = cfg.owner;
    this.pierce = !!cfg.pierce;
    this.style = cfg.style;
    this.color = cfg.color;

    this.mesh = new THREE.Group();
    const geo = this.geometryForStyle(this.style);
    const mat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0.95,
      toneMapped: false,
    });
    this.core = new THREE.Mesh(geo, mat);
    this.core.scale.setScalar(cfg.radius ?? 0.6);
    this.mesh.add(this.core);
    const glow = makeGlowSprite(cfg.color, (cfg.radius ?? 0.6) * 5.5);
    this.mesh.add(glow);
    this.mesh.position.copy(this.position);
  }

  private geometryForStyle(style: string) {
    switch (style) {
      case 'crystal':
        return new THREE.OctahedronGeometry(0.8, 0);
      case 'rock':
        return new THREE.DodecahedronGeometry(0.8, 0);
      case 'ice':
        return new THREE.IcosahedronGeometry(0.8, 0);
      case 'electric':
        return new THREE.TetrahedronGeometry(0.9, 0);
      case 'slime':
        return new THREE.SphereGeometry(0.8, 8, 6);
      case 'sonic':
        return new THREE.TorusGeometry(0.7, 0.22, 6, 12);
      case 'void':
        return new THREE.SphereGeometry(0.75, 10, 8);
      default:
        return new THREE.IcosahedronGeometry(0.7, 1);
    }
  }

  update(dt: number) {
    this.time += dt;
    this.position.addScaledVector(this.velocity, dt);
    this.mesh.position.copy(this.position);
    this.life -= dt;
    this.core.rotation.x += dt * 6;
    this.core.rotation.y += dt * 8;
    const pulse = 1 + Math.sin(this.time * 18) * 0.08;
    this.core.scale.setScalar((this.radius || 0.6) * pulse);
    if (this.style === 'fire') {
      this.position.y += Math.sin(this.time * 20) * dt * 0.5;
    }
    if (this.life <= 0) this.dead = true;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
  }
}
