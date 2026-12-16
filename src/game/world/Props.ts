import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rand, randInt } from '../core/Utils';
import { biomeAt, terrainHeight, LAKE, CITY_Y } from './Terrain';
import type { Quality } from '../core/Store';

export interface Obstacle {
  x: number;
  z: number;
  r: number;
}

interface Animated {
  obj: THREE.Object3D;
  update: (t: number, dt: number) => void;
}

interface Car {
  group: THREE.Group;
  axis: 'x' | 'z';
  offset: number;
  dir: number;
  speed: number;
}

function makeFacade(variant: number) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const bases = ['#3a4750', '#4a4f5c', '#5c554e'];
  const wc = ['#ffe9a8', '#b9e3ff', '#ffd0a1'];
  ctx.fillStyle = bases[variant];
  ctx.fillRect(0, 0, 128, 256);
  // vertical structure lines
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 3, 256);
  for (let y = 10; y < 256; y += 24) {
    for (let x = 6; x < 120; x += 32) {
      const lit = Math.random() > 0.55;
      ctx.fillStyle = lit ? wc[variant] : '#1a2228';
      ctx.fillRect(x, y, 20, 13);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, 20, 2);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const e = document.createElement('canvas');
  e.width = 128;
  e.height = 256;
  const ectx = e.getContext('2d')!;
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 256; y += 24) {
    for (let x = 6; x < 120; x += 32) {
      if (Math.random() > 0.55) {
        ectx.fillStyle = wc[variant];
        ectx.fillRect(x, y, 20, 13);
      }
    }
  }
  const emissive = new THREE.CanvasTexture(e);
  emissive.wrapS = emissive.wrapT = THREE.RepeatWrapping;
  emissive.repeat.set(2, 3);
  emissive.colorSpace = THREE.SRGBColorSpace;

  return new THREE.MeshLambertMaterial({
    map,
    emissiveMap: emissive,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.15,
  });
}

function makeSignTexture(text: string, color: string) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(8,12,12,0.9)';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = color;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeLabelSprite(text: string, color = '#7dffb0', sub = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(4,12,8,0.72)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  const h = sub ? 96 : 62;
  const y = sub ? 18 : 36;
  ctx.beginPath();
  ctx.roundRect(56, y, 400, h, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, y + (sub ? 32 : 33));
  if (sub) {
    ctx.fillStyle = '#d9ffe6';
    ctx.font = '26px sans-serif';
    ctx.fillText(sub, 256, y + 70);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(6, 1.5, 1);
  return sprite;
}

export class Props {
  obstacles: Obstacle[] = [];
  animated: Animated[] = [];
  cars: Car[] = [];
  private facadeMats: THREE.MeshLambertMaterial[] = [];
  private lampMat: THREE.MeshBasicMaterial;
  private signMats: THREE.MeshBasicMaterial[] = [];
  private smoke?: THREE.Points;
  private smokeData: Float32Array | null = null;
  private nightFactor = 0;
  private quality: Quality;

  constructor(private scene: THREE.Scene, quality: Quality) {
    this.quality = quality;
    this.lampMat = new THREE.MeshBasicMaterial({ color: '#ffd67a' });
    this.buildCity();
    this.buildNature();
    this.buildLandmarks();
    this.buildTraffic();
  }

  // ── CITY ───────────────────────────────────────────────────
  private buildCity() {
    const geos: THREE.BufferGeometry[] = [];
    const roofGeos: THREE.BufferGeometry[] = [];
    const trimGeos: THREE.BufferGeometry[] = [];
    const neonGeos: THREE.BufferGeometry[] = [];
    const signGeos: THREE.BufferGeometry[] = [];

    for (let variant = 0; variant < 3; variant++) {
      this.facadeMats.push(makeFacade(variant));
    }

    const blocks: [number, number][] = [];
    for (const x of [-150, -50, 50, 150]) {
      for (const z of [-150, -50, 50, 150]) blocks.push([x, z]);
    }

    const maxBuildings = this.quality === 'low' ? 10 : this.quality === 'medium' ? 15 : 20;
    blocks.forEach(([bx, bz], bi) => {
      if (bi > 0 && Math.random() < 0.1) return; // park block
      const count = randInt(1, this.quality === 'low' ? 2 : 3);
      for (let i = 0; i < count; i++) {
        const w = rand(14, 30);
        const d = rand(14, 30);
        const centerDist = Math.hypot(bx, bz);
        const h = rand(12, 34) + Math.max(0, 26 - centerDist * 0.08) + (Math.random() < 0.15 ? rand(20, 45) : 0);
        const variant = bi % 3;
        const ox = bx + rand(-32 + w / 2, 32 - w / 2);
        const oz = bz + rand(-32 + d / 2, 32 - d / 2);
        const geo = new THREE.BoxGeometry(w, h, d);
        geo.translate(ox, CITY_Y + h / 2, oz);
        geo.userData.variant = variant;
        geos.push(geo);
        const roof = new THREE.BoxGeometry(w + 1.5, 1.1, d + 1.5);
        roof.translate(ox, CITY_Y + h + 0.4, oz);
        roofGeos.push(roof);

        // rooftop AC units / antennas
        const acCount = randInt(1, 3);
        for (let a = 0; a < acCount; a++) {
          const ac = new THREE.BoxGeometry(rand(3, 6), rand(1.5, 3), rand(3, 6));
          ac.translate(ox + rand(-w / 3, w / 3), CITY_Y + h + 1.4, oz + rand(-d / 3, d / 3));
          trimGeos.push(ac);
        }
        if (Math.random() < 0.35) {
          const antenna = new THREE.CylinderGeometry(0.18, 0.18, rand(6, 16), 5);
          antenna.translate(ox, CITY_Y + h + 8, oz);
          trimGeos.push(antenna);
          const tip = new THREE.SphereGeometry(0.4, 6, 5);
          tip.translate(ox, CITY_Y + h + 15, oz);
          neonGeos.push(tip);
        }

        this.obstacles.push({ x: ox, z: oz, r: Math.max(w, d) * 0.62 });

        // neon sign
        if (Math.random() < 0.5) {
          const signH = rand(7, 14);
          const sg = new THREE.BoxGeometry(0.5, signH, 3.2);
          sg.translate(ox + w / 2 + 0.4, CITY_Y + rand(7, Math.max(8, h * 0.5)), oz + d / 4);
          signGeos.push(sg);
          const colors = ['#ff4d6d', '#4dffc3', '#4da6ff', '#ffd93d', '#c77dff'];
          this.signMats.push(new THREE.MeshBasicMaterial({ color: colors[bi % colors.length] }));
        }

        // ground floor glass
        const glass = new THREE.BoxGeometry(w + 0.4, 3.4, d + 0.4);
        glass.translate(ox, CITY_Y + 1.8, oz);
        trimGeos.push(glass);
      }
    });

    // merge per variant
    for (let v = 0; v < 3; v++) {
      const subset = geos.filter((g) => g.userData.variant === v);
      if (subset.length) {
        const merged = mergeGeometries(subset, false);
        if (merged) {
          const mesh = new THREE.Mesh(merged, this.facadeMats[v]);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          this.scene.add(mesh);
        }
      }
    }
    const roofMerged = mergeGeometries(roofGeos, false);
    if (roofMerged) {
      const m = new THREE.Mesh(roofMerged, new THREE.MeshLambertMaterial({ color: '#2c3033' }));
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
    }
    const trimMerged = mergeGeometries(trimGeos, false);
    if (trimMerged) {
      const m = new THREE.Mesh(trimMerged, new THREE.MeshLambertMaterial({ color: '#8f9a96', transparent: true, opacity: 0.55 }));
      m.castShadow = false;
      this.scene.add(m);
    }
    const neonMerged = mergeGeometries(neonGeos, false);
    if (neonMerged) {
      this.scene.add(new THREE.Mesh(neonMerged, new THREE.MeshBasicMaterial({ color: '#ff4d6d' })));
    }
    const signMerged = mergeGeometries(signGeos, false);
    if (signMerged) {
      const m = new THREE.Mesh(signMerged, this.signMats[0]);
      this.scene.add(m);
    }

    // street lights (instanced)
    const poleGeo = new THREE.CylinderGeometry(0.16, 0.22, 7, 6);
    const poleMat = new THREE.MeshLambertMaterial({ color: '#22282a' });
    const lampGeo = new THREE.SphereGeometry(0.5, 8, 6);
    const positions: [number, number][] = [];
    for (const o of [-200, -100, 0, 100, 200]) {
      for (let t = -240; t <= 240; t += 60) {
        positions.push([t, o + 9]);
        positions.push([o + 9, t]);
      }
    }
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, positions.length);
    const lamps = new THREE.InstancedMesh(lampGeo, this.lampMat, positions.length);
    const m4 = new THREE.Matrix4();
    positions.forEach(([x, z], i) => {
      m4.makeTranslation(x, CITY_Y + 3.5, z);
      poles.setMatrixAt(i, m4);
      m4.makeTranslation(x, CITY_Y + 7.1, z);
      lamps.setMatrixAt(i, m4);
    });
    poles.castShadow = false;
    this.scene.add(poles, lamps);

    // welcome arch
    const archMat = new THREE.MeshLambertMaterial({ color: '#3f5d47' });
    const post = new THREE.BoxGeometry(2, 16, 2);
    for (const x of [-14, 14]) {
      const p = new THREE.Mesh(post, archMat);
      p.position.set(x, CITY_Y + 8, 255);
      p.castShadow = true;
      this.scene.add(p);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(32, 2.4, 2.4), archMat);
    beam.position.set(0, CITY_Y + 16, 255);
    beam.castShadow = true;
    this.scene.add(beam);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 4),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('BELLWOOD', '#6dff8f'), transparent: true }),
    );
    sign.position.set(0, CITY_Y + 13, 256.4);
    this.scene.add(sign);

    // a few benches / planters around the plaza
    const benchMat = new THREE.MeshLambertMaterial({ color: '#6d4c41' });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(5, 0.8, 1.4), benchMat);
      bench.position.set(Math.cos(a) * 30, CITY_Y + 0.7, Math.sin(a) * 30);
      bench.rotation.y = -a;
      bench.castShadow = true;
      this.scene.add(bench);
    }
  }

  // ── NATURE ─────────────────────────────────────────────────
  private buildNature() {
    const treeCount = Math.round((this.quality === 'low' ? 240 : this.quality === 'medium' ? 380 : 520));
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 5, 5);
    trunkGeo.translate(0, 2.5, 0);
    const canopyGeo = new THREE.IcosahedronGeometry(2.6, 1);
    canopyGeo.translate(0, 6, 0);
    const trunkMat = new THREE.MeshLambertMaterial({ color: '#4e342e' });
    const canopyMat = new THREE.MeshLambertMaterial({ color: '#2f6b2c' });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    trunks.castShadow = true;
    canopies.castShadow = true;
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const color = new THREE.Color();
    let placed = 0;
    let guard = 0;
    while (placed < treeCount && guard < treeCount * 12) {
      guard++;
      const x = rand(-950, 950);
      const z = rand(-950, 950);
      const b = biomeAt(x, z);
      if (b === 'city' || b === 'lake' || b === 'desert' || b === 'forge') continue;
      if (Math.hypot(x, z) < 270) continue;
      const density = b === 'forest' ? 0.95 : b === 'badlands' ? 0.12 : 0.28;
      if (Math.random() > density) continue;
      const y = terrainHeight(x, z);
      if (b === 'mountain' && y > 55) continue;
      const scale = rand(0.7, 1.5);
      p.set(x, y, z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(0, Math.PI * 2));
      s.set(scale, rand(0.85, 1.4) * scale, scale);
      m4.compose(p, q, s);
      trunks.setMatrixAt(placed, m4);
      canopies.setMatrixAt(placed, m4);
      color.setHSL(rand(0.24, 0.34), rand(0.35, 0.6), rand(0.22, 0.36));
      canopies.setColorAt(placed, color);
      this.obstacles.push({ x, z, r: 0.9 * scale });
      placed++;
    }
    trunks.count = placed;
    canopies.count = placed;
    this.scene.add(trunks, canopies);

    // rocks
    const rockCount = this.quality === 'low' ? 90 : 160;
    const rockGeo = new THREE.DodecahedronGeometry(1.2, 0);
    const rockMat = new THREE.MeshLambertMaterial({ color: '#6e6a63', flatShading: true });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rocks.castShadow = true;
    let rp = 0;
    guard = 0;
    while (rp < rockCount && guard < rockCount * 10) {
      guard++;
      const x = rand(-1000, 1000);
      const z = rand(-1000, 1000);
      const b = biomeAt(x, z);
      if (b === 'city' || b === 'lake') continue;
      const y = terrainHeight(x, z);
      const sc = rand(0.5, 2.4);
      p.set(x, y + sc * 0.3, z);
      q.setFromEuler(new THREE.Euler(rand(0, 3), rand(0, 3), rand(0, 3)));
      s.set(sc, sc * rand(0.6, 1.1), sc);
      m4.compose(p, q, s);
      rocks.setMatrixAt(rp, m4);
      if (sc > 1.1) this.obstacles.push({ x, z, r: sc * 0.8 });
      rp++;
    }
    rocks.count = rp;
    this.scene.add(rocks);

    // alien crystals in the badlands
    const crystalCount = 46;
    const crystalGeo = new THREE.ConeGeometry(0.6, 4.5, 5);
    const crystalMat = new THREE.MeshLambertMaterial({ color: '#4dffb0', emissive: '#1a6b45', emissiveIntensity: 0.9 });
    const crystals = new THREE.InstancedMesh(crystalGeo, crystalMat, crystalCount);
    let cp = 0;
    guard = 0;
    while (cp < crystalCount && guard < 2000) {
      guard++;
      const x = rand(-240, 240);
      const z = rand(600, 960);
      if (Math.hypot(x, z - 780) > 300) continue;
      const y = terrainHeight(x, z);
      const sc = rand(0.5, 1.5);
      p.set(x, y + sc * 2, z);
      q.setFromEuler(new THREE.Euler(rand(-0.25, 0.25), rand(0, 3), rand(-0.25, 0.25)));
      s.set(sc, sc, sc);
      m4.compose(p, q, s);
      crystals.setMatrixAt(cp, m4);
      cp++;
    }
    crystals.count = cp;
    this.scene.add(crystals);

    // desert ruins
    const ruinMat = new THREE.MeshLambertMaterial({ color: '#a1887f' });
    for (let i = 0; i < 9; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, rand(6, 13), 6), ruinMat);
      const x = 640 + rand(-60, 60);
      const z = 430 + rand(-50, 50);
      col.position.set(x, terrainHeight(x, z) + 5, z);
      col.rotation.z = rand(-0.15, 0.15);
      col.castShadow = true;
      this.scene.add(col);
      this.obstacles.push({ x, z, r: 1.6 });
    }

    // grass tufts
    const grassCount = this.quality === 'low' ? 0 : this.quality === 'medium' ? 500 : 900;
    if (grassCount > 0) {
      const gGeo = new THREE.ConeGeometry(0.16, 0.8, 3);
      gGeo.translate(0, 0.4, 0);
      const gMat = new THREE.MeshLambertMaterial({ color: '#6b9c4a' });
      const grass = new THREE.InstancedMesh(gGeo, gMat, grassCount);
      let gp = 0;
      guard = 0;
      while (gp < grassCount && guard < grassCount * 8) {
        guard++;
        const x = rand(-800, 800);
        const z = rand(-800, 800);
        const b = biomeAt(x, z);
        if (b !== 'forest' && b !== 'plains' && b !== 'badlands') continue;
        const y = terrainHeight(x, z);
        p.set(x, y, z);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(0, 3));
        s.setScalar(rand(0.7, 1.8));
        m4.compose(p, q, s);
        grass.setMatrixAt(gp, m4);
        gp++;
      }
      grass.count = gp;
      this.scene.add(grass);
    }
  }

  // ── LANDMARKS ──────────────────────────────────────────────
  private buildLandmarks() {
    this.buildPlumberHq();
    this.buildGate();
    this.buildFlagship();
    this.buildCrash();
    this.buildForge();
    this.buildCaves();
  }

  private buildPlumberHq() {
    const g = new THREE.Group();
    const x = 120;
    const z = -120;
    const y = terrainHeight(x, z);
    g.position.set(x, y, z);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(20, 24, 9, 24),
      new THREE.MeshLambertMaterial({ color: '#38434a' }),
    );
    base.position.y = 4.5;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(16, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: '#4c5b63' }),
    );
    dome.position.y = 9;
    dome.castShadow = true;
    g.add(dome);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(17, 0.6, 8, 40),
      new THREE.MeshBasicMaterial({ color: '#57ff7a' }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 9.2;
    g.add(ring);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 18, 6), new THREE.MeshLambertMaterial({ color: '#9aa5a8' }));
    antenna.position.y = 25;
    g.add(antenna);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#57ff7a' }));
    tip.position.y = 34;
    g.add(tip);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(10, 10, 0.5, 20),
      new THREE.MeshLambertMaterial({ color: '#26302f' }),
    );
    pad.position.set(0, 0.3, 28);
    g.add(pad);

    const label = makeLabelSprite('PLUMBER HQ', '#6dff8f', 'Bellwood Division');
    label.position.y = 40;
    label.scale.set(14, 3.5, 1);
    g.add(label);

    this.scene.add(g);
    this.obstacles.push({ x, z, r: 24 });
  }

  private buildGate() {
    const x = 0;
    const z = -620;
    const y = terrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const ringMat = new THREE.MeshBasicMaterial({ color: '#b388ff', transparent: true, opacity: 0.9 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(11, 1.1, 10, 40), ringMat);
    ring.position.y = 13;
    g.add(ring);
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(10, 32),
      new THREE.MeshBasicMaterial({ color: '#2b0b4a', transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    inner.position.y = 13;
    g.add(inner);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 10, 2.4), new THREE.MeshLambertMaterial({ color: '#3b3f52' }));
      pillar.position.set(Math.cos(a) * 13, 5, Math.sin(a) * 13);
      pillar.castShadow = true;
      g.add(pillar);
    }
    const label = makeLabelSprite('NULL VOID GATE', '#c9a7ff');
    label.position.y = 27;
    label.scale.set(12, 3, 1);
    g.add(label);
    this.scene.add(g);

    this.animated.push({
      obj: ring,
      update: (t) => {
        ring.rotation.z = t * 0.3;
        ring.material.opacity = 0.65 + Math.sin(t * 3) * 0.2;
      },
    });
  }

  private buildFlagship() {
    const x = 540;
    const z = -540;
    const y = terrainHeight(x, z) + 58;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = 0.5;

    const hullMat = new THREE.MeshLambertMaterial({ color: '#2a2431' });
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(22, 30, 12, 10), hullMat);
    hull.scale.z = 2.1;
    hull.castShadow = true;
    g.add(hull);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(20, 30, 10), hullMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 28;
    nose.scale.z = 1.9;
    g.add(nose);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(46, 6, 8), new THREE.MeshLambertMaterial({ color: '#3a3145' }));
    spine.position.y = 7;
    g.add(spine);

    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(18, 2, 20), hullMat);
      fin.position.set(-8, 3, side * 28);
      fin.rotation.z = 0.2 * side;
      g.add(fin);
      const engine = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 8, 10), new THREE.MeshBasicMaterial({ color: '#ff3d5a' }));
      engine.rotation.z = Math.PI / 2;
      engine.position.set(-26, 0, side * 14);
      g.add(engine);
    }

    const label = makeLabelSprite('VILGAX FLAGSHIP', '#ff6b8a', 'Hostile');
    label.position.y = 24;
    label.scale.set(16, 4, 1);
    g.add(label);

    this.scene.add(g);
    this.animated.push({
      obj: g,
      update: (t) => {
        g.position.y = y + Math.sin(t * 0.7) * 2.2;
        g.rotation.y = 0.5 + Math.sin(t * 0.2) * 0.06;
      },
    });
  }

  private buildCrash() {
    const x = 0;
    const z = 760;
    const y = terrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = 0.4;

    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(7, 10, 34, 12),
      new THREE.MeshLambertMaterial({ color: '#56636b' }),
    );
    hull.rotation.z = Math.PI / 2 + 0.18;
    hull.position.y = 5;
    hull.castShadow = true;
    g.add(hull);

    const cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: '#7fd2e0', emissive: '#1c4a52', emissiveIntensity: 0.7 }),
    );
    cockpit.position.set(13, 7, 0);
    cockpit.rotation.z = -0.2;
    g.add(cockpit);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 16), new THREE.MeshLambertMaterial({ color: '#45525a' }));
      wing.position.set(-4, 2, side * 12);
      wing.rotation.x = 0.25 * side;
      wing.castShadow = true;
      g.add(wing);
    }

    const label = makeLabelSprite('CRASH SITE', '#7dffb0', 'Alien vessel');
    label.position.y = 20;
    label.scale.set(13, 3.25, 1);
    g.add(label);
    this.scene.add(g);

    // smoke particles
    const count = 220;
    const pos = new Float32Array(count * 3);
    const data = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      pos[idx] = x + rand(-5, 5);
      pos[idx + 1] = y + rand(0, 12);
      pos[idx + 2] = z + rand(-5, 5);
      data[i * 4] = rand(0, 1);
      data[i * 4 + 1] = rand(0.8, 2.2);
      data[i * 4 + 2] = rand(-1, 1);
      data[i * 4 + 3] = rand(-1, 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: '#6b6b6b', size: 2.2, transparent: true, opacity: 0.38, depthWrite: false });
    this.smoke = new THREE.Points(geo, mat);
    this.smoke.frustumCulled = false;
    this.scene.add(this.smoke);
    this.smokeData = data;
  }

  private buildForge() {
    const x = -640;
    const z = 460;
    const y = terrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 30, 3, 32),
      new THREE.MeshLambertMaterial({ color: '#3b3350' }),
    );
    disc.position.y = 1.5;
    disc.receiveShadow = true;
    g.add(disc);

    const obeliskMat = new THREE.MeshLambertMaterial({ color: '#6b5b8f', emissive: '#2a1150', emissiveIntensity: 0.6 });
    const obelisk = new THREE.Mesh(new THREE.ConeGeometry(4.5, 26, 4), obeliskMat);
    obelisk.position.y = 16;
    obelisk.castShadow = true;
    g.add(obelisk);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(19, 0.9, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#b388ff' }),
    );
    ring.rotation.x = Math.PI / 2 + 0.4;
    ring.position.y = 20;
    g.add(ring);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(rand(2, 3.4)),
        new THREE.MeshLambertMaterial({ color: '#8e7ab8', emissive: '#4a2b7a', emissiveIntensity: 0.8 }),
      );
      shard.position.set(Math.cos(a) * 20, 12 + Math.sin(i) * 3, Math.sin(a) * 20);
      g.add(shard);
      this.animated.push({
        obj: shard,
        update: (t) => {
          shard.rotation.y = t * 0.4 + i;
          shard.position.y = 12 + Math.sin(t * 0.8 + i) * 2.5;
        },
      });
    }

    const label = makeLabelSprite('FORGE OF CREATION', '#d4b3ff', 'Celestialsapien');
    label.position.y = 38;
    label.scale.set(18, 4.5, 1);
    g.add(label);
    this.scene.add(g);
    this.animated.push({
      obj: ring,
      update: (t) => {
        ring.rotation.z = t * 0.25;
        ring.rotation.y = Math.sin(t * 0.3) * 0.25;
      },
    });
    this.obstacles.push({ x, z, r: 30 });
  }

  private buildCaves() {
    const caves = [
      [-520, -300],
      [-350, 620],
    ];
    for (const [x, z] of caves) {
      const y = terrainHeight(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const mound = new THREE.Mesh(
        new THREE.DodecahedronGeometry(14, 1),
        new THREE.MeshLambertMaterial({ color: '#5f5b52', flatShading: true }),
      );
      mound.scale.set(1.2, 0.8, 1);
      mound.position.y = 2;
      mound.receiveShadow = true;
      g.add(mound);
      const mouth = new THREE.Mesh(
        new THREE.CircleGeometry(5, 20),
        new THREE.MeshBasicMaterial({ color: '#050707' }),
      );
      mouth.position.set(0, 4, 12);
      g.add(mouth);
      const label = makeLabelSprite('HIDDEN CAVE', '#ffd166');
      label.position.y = 17;
      label.scale.set(9, 2.2, 1);
      g.add(label);
      this.scene.add(g);
      this.obstacles.push({ x, z, r: 14 });
    }
  }

  // ── TRAFFIC ────────────────────────────────────────────────
  private buildTraffic() {
    const colors = ['#d94f4f', '#4f7bd9', '#e0c341', '#4fd98a', '#cfcfcf', '#8a4fd9'];
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshLambertMaterial({ color: colors[i % colors.length] });
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 2.1), bodyMat);
      body.position.y = 0.9;
      body.castShadow = true;
      g.add(body);
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.1, 1.9),
        new THREE.MeshLambertMaterial({ color: '#1e2b31' }),
      );
      cabin.position.set(-0.2, 1.85, 0);
      g.add(cabin);
      for (const side of [-1, 1]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 0.4, 8),
          new THREE.MeshLambertMaterial({ color: '#111111' }),
        );
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(1.3, 0.45, side * 1.05);
        g.add(wheel);
      }
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 1.4), new THREE.MeshBasicMaterial({ color: '#fff6c0' }));
      head.position.set(2.15, 1, 0);
      g.add(head);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 1.4), new THREE.MeshBasicMaterial({ color: '#ff3b3b' }));
      tail.position.set(-2.15, 1, 0);
      g.add(tail);

      const axis = Math.random() < 0.5 ? 'x' : 'z';
      const offset = [-200, -100, 0, 100, 200][randInt(0, 4)] + (Math.random() < 0.5 ? 3 : -3);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const start = rand(-250, 250);
      if (axis === 'x') {
        g.position.set(start, CITY_Y, offset);
        g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        g.position.set(offset, CITY_Y, start);
        g.rotation.y = dir > 0 ? 0 : Math.PI;
      }
      this.scene.add(g);
      this.cars.push({ group: g, axis, offset, dir, speed: rand(9, 17) });
    }
  }

  setNight(factor: number) {
    this.nightFactor = factor;
    this.facadeMats.forEach((m) => {
      m.emissiveIntensity = 0.1 + factor * 1.35;
    });
    this.lampMat.color.set(factor > 0.4 ? '#ffe08a' : '#8a7a55');
    this.signMats.forEach((m) => {
      const c = m.color;
      const base = c.getHSL({ h: 0, s: 0, l: 0 });
      m.color.setHSL(base.h, base.s, 0.4 + factor * 0.3);
    });
  }

  update(dt: number, t: number) {
    for (const c of this.cars) {
      c.group.position[c.axis] += c.speed * c.dir * dt;
      if (c.group.position[c.axis] > 260) c.group.position[c.axis] = -260;
      if (c.group.position[c.axis] < -260) c.group.position[c.axis] = 260;
    }
    for (const a of this.animated) a.update(t, dt);

    if (this.smoke && this.smokeData) {
      const pos = this.smoke.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const data = this.smokeData;
      for (let i = 0; i < data.length / 4; i++) {
        const idx = i * 3;
        arr[idx + 1] += data[i * 4 + 1] * dt;
        arr[idx] += data[i * 4 + 2] * dt * 0.4;
        arr[idx + 2] += data[i * 4 + 3] * dt * 0.4;
        const life = (data[i * 4] += dt * 0.15);
        if (life > 1) {
          data[i * 4] = 0;
          arr[idx] = 0 + rand(-5, 5);
          arr[idx + 1] = terrainHeight(0, 760) + rand(0, 3);
          arr[idx + 2] = 760 + rand(-5, 5);
        }
      }
      pos.needsUpdate = true;
    }
  }
}
