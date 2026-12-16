import type * as THREE from 'three';
import type { AlienDef } from '../data/aliens';

export interface DamageOptions {
  knockback?: number;
  from?: THREE.Vector3;
  type?: string;
  crit?: boolean;
  ignoreBlock?: boolean;
}

export interface Hittable {
  position: THREE.Vector3;
  radius: number;
  alive: boolean;
  takeDamage(amount: number, opts?: DamageOptions): void;
}

export interface ProjectileConfig {
  position: THREE.Vector3;
  direction: THREE.Vector3;
  speed: number;
  damage: number;
  color: string;
  style: string;
  radius?: number;
  life?: number;
  owner: 'player' | 'enemy';
  pierce?: boolean;
}

export interface GameApi {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  enemies: Hittable[];
  spawnProjectile(cfg: ProjectileConfig): void;
  aoe(position: THREE.Vector3, radius: number, damage: number, color: string, heal?: number): void;
  pull(position: THREE.Vector3, radius: number, damage: number): void;
  summonClones(count: number, duration: number, damage: number): void;
  burst(position: THREE.Vector3, color: string, count?: number): void;
  shake(amount: number): void;
  getHeight(x: number, z: number): number;
  resolveCollision(position: THREE.Vector3, radius: number): void;
  onPlayerDied(): void;
  onTransform(def: AlienDef): void;
  addXp(amount: number): void;
  notify(text: string, sub?: string): void;
  playerDamageFlash(): void;
  setFlight(on: boolean): void;
  onAbility(def: AlienDef, index: number): void;
  hitDestructibles(center: THREE.Vector3, radius: number, damage: number): void;
}
