import * as THREE from 'three';

let gradientMap: THREE.Texture | null = null;

export function toonGradient() {
  if (gradientMap) return gradientMap;
  const data = new Uint8Array([90, 150, 205, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  gradientMap = tex;
  return tex;
}

const materialCache = new Map<string, THREE.MeshToonMaterial>();

export function toon(color: string, opts: { emissive?: string; emissiveIntensity?: number; transparent?: boolean; opacity?: number; side?: THREE.Side } = {}) {
  const key = `${color}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? 0}|${opts.transparent ?? false}|${opts.opacity ?? 1}|${opts.side ?? 0}`;
  const cached = materialCache.get(key);
  if (cached) return cached;
  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient(),
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : undefined,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side,
  });
  materialCache.set(key, mat);
  return mat;
}

export function glow(color: string, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    toneMapped: false,
  });
}

export function outlineMaterial() {
  return new THREE.MeshBasicMaterial({ color: '#0b0b0b', side: THREE.BackSide });
}

export function addOutline(mesh: THREE.Mesh, thickness = 1.045) {
  const o = new THREE.Mesh(mesh.geometry, outlineMaterial());
  o.scale.multiplyScalar(thickness);
  o.renderOrder = -1;
  mesh.add(o);
  return o;
}

export function makeGlowSprite(color: string, size = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.25, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(size);
  return sprite;
}
