import * as THREE from 'three';
import { makeGlowSprite } from '../core/Materials';

export type PickupKind = 'core' | 'health' | 'energy';

export class Pickup {
  group = new THREE.Group();
  kind: PickupKind;
  id: string;
  position: THREE.Vector3;
  collected = false;
  private time: number;
  private baseY: number;
  private ring: THREE.Mesh;
  private core: THREE.Mesh;

  constructor(kind: PickupKind, id: string, position: THREE.Vector3) {
    this.kind = kind;
    this.id = id;
    this.position = position.clone();
    this.baseY = position.y;
    this.time = Math.random() * 10;
    const color = kind === 'core' ? '#5dff8a' : kind === 'health' ? '#ff5d6c' : '#5dc8ff';
    const geo = kind === 'core' ? new THREE.OctahedronGeometry(0.55, 0) : new THREE.SphereGeometry(0.55, 10, 8);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, toneMapped: false });
    this.core = new THREE.Mesh(geo, mat);
    this.core.position.y = 0.9;
    this.group.add(this.core);
    const glow = makeGlowSprite(color, 2.6);
    glow.position.y = 0.9;
    this.group.add(glow);
    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.06, 6, 20),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, toneMapped: false }),
    );
    this.ring.rotation.x = Math.PI / 2;
    this.ring.position.y = 0.15;
    this.group.add(this.ring);
    this.group.position.copy(this.position);
  }

  update(dt: number) {
    this.time += dt;
    this.core.position.y = 0.9 + Math.sin(this.time * 2.2) * 0.18;
    this.core.rotation.y += dt * 1.8;
    this.ring.rotation.z += dt * 1.2;
    this.group.position.y = this.baseY;
  }
}
