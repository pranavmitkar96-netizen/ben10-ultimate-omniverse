import * as THREE from 'three';
import { fbm, ridged } from '../core/Noise';
import { clamp, lerp, mixHex } from '../core/Utils';

export const WORLD_SIZE = 2200;
export const CITY_Y = 0.85;
export const LAKE = { x: -420, z: 300, y: -1.4, radius: 190 };

const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Single source of truth for ground elevation. */
export function terrainHeight(x: number, z: number): number {
  let h = 4 + (fbm(x * 0.0038 + 11.3, z * 0.0038 - 7.1, 4) - 0.5) * 26;
  h += (fbm(x * 0.011, z * 0.011, 3) - 0.5) * 6;

  // Iron Ridge Mountains (north-east)
  const dm = Math.hypot(x - 560, z + 560);
  const mf = 1 - smoothstep(90, 380, dm);
  h += ridged(x * 0.0065, z * 0.0065, 5) * 105 * mf;

  // Rust Desert dunes (south-east)
  const dd = Math.hypot(x - 620, z - 520);
  const df = 1 - smoothstep(90, 430, dd);
  h += (Math.sin(x * 0.045 + z * 0.03) * 2.8 + fbm(x * 0.02, z * 0.02, 3) * 8) * df;

  // Mirror Lake basin (west)
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z);
  const lf = 1 - smoothstep(30, 210, dl);
  h = lerp(h, LAKE.y - 5.2, lf * 0.95);

  // Alien badlands crater (south)
  const db = Math.hypot(x, z - 780);
  const bf = 1 - smoothstep(120, 430, db);
  h += bf * (ridged(x * 0.011, z * 0.011, 3) * 24 - 7);

  // Forge plateau (west, elevated)
  const dfo = Math.hypot(x + 640, z - 460);
  const ff = 1 - smoothstep(60, 240, dfo);
  h = lerp(h, 30, ff * 0.92);

  // Whispering Forest gentle rise (north-west)
  const dwf = Math.hypot(x + 560, z + 420);
  const wff = 1 - smoothstep(80, 380, dwf);
  h += wff * (fbm(x * 0.012, z * 0.012, 3) * 10);

  // Bellwood flattening
  const dCity = Math.hypot(x, z);
  const cf = 1 - smoothstep(195, 330, dCity);
  h = lerp(h, CITY_Y, cf);

  // gentle falloff at the world edge
  const edge = Math.max(Math.abs(x), Math.abs(z));
  if (edge > 980) h += (edge - 980) * 0.55;

  return h;
}

export function biomeAt(x: number, z: number): string {
  const dCity = Math.hypot(x, z);
  if (dCity < 250) return 'city';
  if (Math.hypot(x + 560, z + 420) < 330) return 'forest';
  if (Math.hypot(x - 560, z + 560) < 330) return 'mountain';
  if (Math.hypot(x - 620, z - 520) < 360) return 'desert';
  if (Math.hypot(x, z - 780) < 340) return 'badlands';
  if (Math.hypot(x + 640, z - 460) < 220) return 'forge';
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < 220) return 'lake';
  return 'plains';
}

export class Terrain {
  mesh: THREE.Mesh;
  water: THREE.Mesh;
  private waterUniforms: { [key: string]: THREE.IUniform };
  readonly size = WORLD_SIZE;

  constructor(scene: THREE.Scene, quality: number) {
    const segments = Math.round(140 + quality * 60);
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = terrainHeight(x, z);
      pos.setY(i, y);
      const biome = biomeAt(x, z);
      let hex = '#4f7a3a';
      switch (biome) {
        case 'city':
          hex = '#5c6b58';
          break;
        case 'forest':
          hex = '#2f5d2b';
          break;
        case 'mountain':
          hex = y > 62 ? '#e8eef2' : y > 40 ? '#7c7f80' : '#5b6355';
          break;
        case 'desert':
          hex = '#c9a86a';
          break;
        case 'badlands':
          hex = '#9c5a3c';
          break;
        case 'forge':
          hex = '#5a4a6b';
          break;
        case 'lake':
          hex = y < LAKE.y ? '#7a7f63' : '#8a8259';
          break;
        default:
          hex = '#5d8a45';
      }
      const variation = 0.88 + fbm(x * 0.09, z * 0.09, 2) * 0.24;
      c.set(hex).multiplyScalar(variation);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
    this.mesh.name = 'terrain';
    scene.add(this.mesh);

    // ── water ────────────────────────────────────────────────
    this.waterUniforms = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#0d3b4f') },
      uShallow: { value: new THREE.Color('#2e8b9a') },
      uSun: { value: new THREE.Color('#fff4d6') },
    };
    const waterGeo = new THREE.PlaneGeometry(LAKE.radius * 2.4, LAKE.radius * 2.4, 60, 60);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.ShaderMaterial({
      uniforms: this.waterUniforms,
      transparent: true,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorld;
        varying vec3 vNormal;
        varying float vWave;
        void main(){
          vec3 p = position;
          float w = sin(p.x*0.08 + uTime*1.3)*0.35 + sin(p.z*0.11 - uTime*1.7)*0.25 + sin((p.x+p.z)*0.04 + uTime*0.6)*0.5;
          p.y += w;
          vWave = w;
          vec4 world = modelMatrix * vec4(p,1.0);
          vWorld = world.xyz;
          vNormal = normalize(vec3(
            -cos(p.x*0.08 + uTime*1.3)*0.08*0.35,
            1.0,
            -cos(p.z*0.11 - uTime*1.7)*0.11*0.25
          ));
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uSun;
        varying vec3 vWorld;
        varying vec3 vNormal;
        varying float vWave;
        void main(){
          vec3 viewDir = normalize(cameraPosition - vWorld);
          float fres = pow(1.0 - max(dot(viewDir, normalize(vNormal)), 0.0), 2.2);
          vec3 col = mix(uDeep, uShallow, clamp(vWave*0.4+0.5,0.0,1.0));
          col = mix(col, uSun, fres*0.55);
          float spec = pow(max(dot(reflect(-viewDir, normalize(vNormal)), normalize(vec3(0.5,0.8,0.3))),0.0), 48.0);
          col += spec * 0.5;
          float shimmer = sin(vWorld.x*0.7 + uTime*2.0) * sin(vWorld.z*0.6 - uTime*1.4);
          col += shimmer * 0.025;
          gl_FragColor = vec4(col, 0.86);
        }
      `,
    });
    this.water = new THREE.Mesh(waterGeo, waterMat);
    this.water.position.set(LAKE.x, LAKE.y, LAKE.z);
    this.water.name = 'water';
    scene.add(this.water);

    this.buildRoads(scene);
  }

  private buildRoads(scene: THREE.Scene) {
    const asphalt = new THREE.MeshLambertMaterial({ color: '#2c2f31' });
    const lineMat = new THREE.MeshBasicMaterial({ color: '#d8d2b0' });
    const sidewalkMat = new THREE.MeshLambertMaterial({ color: '#8b8f86' });
    const roadW = 14;
    const span = 500;
    const offsets = [-200, -100, 0, 100, 200];

    for (const o of offsets) {
      const hRoad = new THREE.Mesh(new THREE.BoxGeometry(span, 0.2, roadW), asphalt);
      hRoad.position.set(0, CITY_Y + 0.02, o);
      hRoad.receiveShadow = true;
      scene.add(hRoad);

      const vRoad = new THREE.Mesh(new THREE.BoxGeometry(roadW, 0.2, span), asphalt);
      vRoad.position.set(o, CITY_Y + 0.02, 0);
      vRoad.receiveShadow = true;
      scene.add(vRoad);

      for (let i = -span / 2 + 10; i < span / 2; i += 24) {
        const dashH = new THREE.Mesh(new THREE.BoxGeometry(8, 0.02, 0.5), lineMat);
        dashH.position.set(i, CITY_Y + 0.14, o);
        scene.add(dashH);
        const dashV = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 8), lineMat);
        dashV.position.set(o, CITY_Y + 0.14, i);
        scene.add(dashV);
      }
    }

    // central plaza
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 0.25, 40), sidewalkMat);
    plaza.position.set(0, CITY_Y + 0.02, 0);
    plaza.receiveShadow = true;
    scene.add(plaza);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(38, 1.1, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#57ff7a' }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, CITY_Y + 0.18, 0);
    scene.add(ring);

    // sidewalks framing the blocks
    for (const x of offsets) {
      for (const z of offsets) {
        if (x === 0 && z === 0) continue;
        const walk = new THREE.Mesh(new THREE.BoxGeometry(60, 0.12, 60), sidewalkMat);
        walk.position.set(x + 50, CITY_Y + 0.01, z + 50);
        walk.receiveShadow = true;
        scene.add(walk);
      }
    }
  }

  update(dt: number, time: number) {
    this.waterUniforms.uTime.value = time;
  }
}
