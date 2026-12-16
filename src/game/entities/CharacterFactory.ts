import * as THREE from 'three';
import type { AlienDef, BodyType } from '../../data/aliens';
import { addOutline, glow, makeGlowSprite, toon } from '../core/Materials';
import { clamp } from '../core/Utils';

export interface RigParts {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftFore: THREE.Group;
  rightFore: THREE.Group;
  extraArms?: THREE.Group[];
  wings?: THREE.Group[];
  tail?: THREE.Group;
  badge?: THREE.Mesh;
  holders: THREE.Object3D[];
}

export interface Rig {
  group: THREE.Group;
  parts: RigParts;
  height: number;
  radius: number;
  scale: number;
  eyeMat: THREE.MeshBasicMaterial;
  accentMat: THREE.MeshToonMaterial;
  glowSprite?: THREE.Sprite;
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function capsule(radius: number, length: number, mat: THREE.Material) {
  return mesh(new THREE.CapsuleGeometry(radius, length, 4, 10), mat);
}

const BODY_SCALE: Record<BodyType, number> = {
  humanoid: 1,
  bulky: 1.1,
  slim: 0.92,
  quadruped: 1,
  tiny: 0.75,
  giant: 1.3,
  ghost: 1,
  blob: 1,
  crystal: 1.05,
  flyer: 1,
  mech: 1.05,
};

function buildHumanoid(def: AlienDef | null, colors: { primary: string; secondary: string; accent: string; eye: string }, type: BodyType, isBen = false): Rig {
  const group = new THREE.Group();
  const parts: RigParts = {
    root: new THREE.Group(),
    body: new THREE.Group(),
    head: new THREE.Group(),
    leftArm: new THREE.Group(),
    rightArm: new THREE.Group(),
    leftLeg: new THREE.Group(),
    rightLeg: new THREE.Group(),
    leftFore: new THREE.Group(),
    rightFore: new THREE.Group(),
    holders: [] as THREE.Object3D[],
  };
  group.add(parts.root);

  const primary = toon(colors.primary);
  const secondary = toon(colors.secondary);
  const accent = toon(colors.accent);
  const skin = toon(colors.primary);
  const eyeMat = new THREE.MeshBasicMaterial({ color: colors.eye, toneMapped: false });

  const bulky = type === 'bulky' || type === 'giant';
  const slim = type === 'slim';
  const torsoW = bulky ? 1.05 : slim ? 0.62 : 0.8;
  const torsoH = bulky ? 1.25 : 1.0;
  const limbR = bulky ? 0.17 : slim ? 0.09 : 0.12;

  const torso = mesh(new THREE.CylinderGeometry(torsoW * 0.62, torsoW * 0.52, torsoH, 8), primary);
  torso.position.y = torsoH * 0.5;
  parts.body.add(torso);

  // chest accent plates
  const plate = mesh(new THREE.BoxGeometry(torsoW * 0.9, torsoH * 0.35, 0.12), secondary);
  plate.position.set(0, torsoH * 0.62, torsoW * 0.45);
  parts.body.add(plate);

  if (isBen) {
    const jacket = mesh(new THREE.CylinderGeometry(torsoW * 0.64, torsoW * 0.54, torsoH * 0.55, 8), toon('#f2f2f2'));
    jacket.position.y = torsoH * 0.72;
    parts.body.add(jacket);
    const stripe = mesh(new THREE.BoxGeometry(0.18, torsoH * 0.55, 0.03), toon('#2e7d32'));
    stripe.position.set(0, torsoH * 0.72, torsoW * 0.56);
    parts.body.add(stripe);
  }

  // head
  const headR = isBen ? 0.33 : bulky ? 0.3 : slim ? 0.27 : 0.32;
  const head = mesh(new THREE.SphereGeometry(headR, 16, 12), isBen ? skin : primary);
  head.scale.set(1, 1.08, 1);
  head.position.y = headR * 1.05;
  parts.head.add(head);
  parts.head.position.y = torsoH + (isBen ? 0.05 : 0.02);
  parts.body.add(parts.head);

  if (isBen) {
    const hair = mesh(new THREE.SphereGeometry(headR * 1.04, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), toon('#5a3a1e'));
    hair.position.y = headR * 0.18;
    parts.head.add(hair);
  } else if (type === 'crystal') {
    const crown = mesh(new THREE.ConeGeometry(headR * 1.15, headR * 1.6, 5), accent);
    crown.position.y = headR * 0.75;
    parts.head.add(crown);
  } else if (type === 'ghost') {
    const hood = mesh(new THREE.ConeGeometry(headR * 1.25, headR * 1.3, 8), secondary);
    hood.position.y = headR * 0.55;
    hood.rotation.x = Math.PI;
    parts.head.add(hood);
  } else if (bulky) {
    const horn = mesh(new THREE.ConeGeometry(0.08, 0.35, 5), accent);
    horn.position.set(0, headR + 0.1, 0);
    parts.head.add(horn);
  }

  // eyes
  const eyeGeo = new THREE.SphereGeometry(headR * 0.16, 8, 6);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-headR * 0.38, headR * 0.08, headR * 0.86);
  const eyeR = eyeL.clone();
  eyeR.position.x = headR * 0.38;
  parts.head.add(eyeL, eyeR);

  // Omnitrix badge on chest
  if (!isBen) {
    const ring = mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 16), toon('#101010'));
    ring.position.set(0, torsoH * 0.5, torsoW * 0.5 + 0.03);
    parts.body.add(ring);
    const core = mesh(new THREE.CircleGeometry(0.12, 16), glow('#4dff70'));
    core.position.set(0, torsoH * 0.5, torsoW * 0.5 + 0.065);
    parts.body.add(core);
    parts.holders.push(parts.body);
  }

  // arms
  const armY = torsoH * 0.82;
  const armX = torsoW * 0.62 + limbR;
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(armX * side, armY, 0);
    const upper = capsule(limbR, bulky ? 0.55 : 0.45, skin);
    upper.position.y = -0.25;
    arm.add(upper);
    const fore = new THREE.Group();
    fore.position.y = -0.52;
    const foreMesh = capsule(limbR * 0.92, bulky ? 0.5 : 0.4, secondary);
    foreMesh.position.y = -0.2;
    fore.add(foreMesh);
    const fist = mesh(new THREE.SphereGeometry(limbR * 1.25, 8, 6), skin);
    fist.position.y = -0.5;
    fore.add(fist);
    arm.add(fore);
    parts.root.add(arm);
    if (side < 0) {
      parts.leftArm = arm;
      parts.leftFore = fore;
    } else {
      parts.rightArm = arm;
      parts.rightFore = fore;
    }
  }
  parts.root.position.y = 0;
  parts.body.position.y = 0.25;

  // legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(limbR * 2.1 * side, 0.25, 0);
    const thigh = capsule(limbR * 1.05, 0.5, secondary);
    thigh.position.y = -0.3;
    leg.add(thigh);
    const shin = capsule(limbR * 0.9, 0.45, skin);
    shin.position.y = -0.78;
    leg.add(shin);
    const foot = mesh(new THREE.BoxGeometry(limbR * 2.2, limbR * 1.1, limbR * 3.2), toon('#1b1b1b'));
    foot.position.set(0, -1.04, limbR * 0.6);
    leg.add(foot);
    parts.root.add(leg);
    if (side < 0) parts.leftLeg = leg;
    else parts.rightLeg = leg;
  }

  if (def?.id === 'four-arms') {
    const extra: THREE.Group[] = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(armX * side * 1.1, armY - 0.35, 0);
      const upper = capsule(limbR * 1.1, 0.5, skin);
      upper.position.y = -0.22;
      arm.add(upper);
      const fore = new THREE.Group();
      fore.position.y = -0.48;
      const f = capsule(limbR * 1.05, 0.45, secondary);
      f.position.y = -0.18;
      fore.add(f);
      const fist = mesh(new THREE.SphereGeometry(limbR * 1.4, 8, 6), skin);
      fist.position.y = -0.46;
      fore.add(fist);
      arm.add(fore);
      parts.root.add(arm);
      parts.extraArms?.push(arm);
      extra.push(arm);
    }
    parts.extraArms = extra;
  }

  // wrist Omnitrix for Ben
  if (isBen) {
    const wrist = new THREE.Group();
    wrist.position.set(-0.02, -0.32, 0);
    const band = mesh(new THREE.CylinderGeometry(limbR * 1.35, limbR * 1.35, 0.16, 10), toon('#1a1a1a'));
    band.rotation.z = Math.PI / 2;
    wrist.add(band);
    const face = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), glow('#4dff70'));
    face.rotation.z = Math.PI / 2;
    face.position.x = 0.1;
    wrist.add(face);
    parts.leftFore.add(wrist);
    parts.holders.push(wrist);
  }

  return {
    group,
    parts,
    height: (bulky ? 2.5 : 2.2) * (isBen ? 0.95 : 1),
    radius: bulky ? 0.85 : 0.5,
    scale: 1,
    eyeMat,
    accentMat: accent,
  };
}

function buildQuadruped(def: AlienDef, colors: { primary: string; secondary: string; accent: string; eye: string }): Rig {
  const group = new THREE.Group();
  const parts: RigParts = {
    root: new THREE.Group(),
    body: new THREE.Group(),
    head: new THREE.Group(),
    leftArm: new THREE.Group(),
    rightArm: new THREE.Group(),
    leftLeg: new THREE.Group(),
    rightLeg: new THREE.Group(),
    leftFore: new THREE.Group(),
    rightFore: new THREE.Group(),
    holders: [],
  };
  group.add(parts.root);
  const primary = toon(colors.primary);
  const secondary = toon(colors.secondary);
  const accent = toon(colors.accent);
  const eyeMat = new THREE.MeshBasicMaterial({ color: colors.eye, toneMapped: false });

  const torso = mesh(new THREE.CapsuleGeometry(0.55, 1.25, 5, 12), primary);
  torso.rotation.z = Math.PI / 2;
  torso.position.set(0, 1.05, 0);
  parts.body.add(torso);
  parts.body.position.y = 0;
  parts.root.add(parts.body);

  const stripes = mesh(new THREE.BoxGeometry(1.1, 0.22, 0.7), secondary);
  stripes.position.set(0, 1.28, 0);
  parts.body.add(stripes);

  const neck = mesh(new THREE.CapsuleGeometry(0.24, 0.5, 4, 8), primary);
  neck.rotation.z = Math.PI / 2.6;
  neck.position.set(0.85, 1.35, 0);
  parts.body.add(neck);

  const head = mesh(new THREE.SphereGeometry(0.46, 14, 10), primary);
  head.scale.set(1.2, 0.9, 1);
  head.position.set(1.3, 1.4, 0);
  parts.head.add(head);
  parts.head.position.set(0, 0, 0);
  parts.body.add(parts.head);
  const snout = mesh(new THREE.BoxGeometry(0.45, 0.28, 0.34), secondary);
  snout.position.set(1.62, 1.32, 0);
  parts.head.add(snout);
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.13, 0.38, 4), accent);
    ear.position.set(0.95, 1.82, side * 0.28);
    parts.head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), eyeMat);
    eye.position.set(1.68, 1.5, side * 0.2);
    parts.head.add(eye);
  }
  const jaw = mesh(new THREE.BoxGeometry(0.5, 0.12, 0.4), toon('#2b1b12'));
  jaw.position.set(1.55, 1.18, 0);
  parts.head.add(jaw);

  const legPos = [
    [0.62, 0.45],
    [0.62, -0.45],
    [-0.62, 0.45],
    [-0.62, -0.45],
  ];
  const legs: THREE.Group[] = [];
  legPos.forEach(([x, z], i) => {
    const leg = new THREE.Group();
    leg.position.set(x, 1.0, z);
    const upper = mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.75, 6), secondary);
    upper.position.y = -0.35;
    leg.add(upper);
    const paw = mesh(new THREE.SphereGeometry(0.16, 6, 5), primary);
    paw.position.y = -0.76;
    leg.add(paw);
    parts.root.add(leg);
    legs.push(leg);
    if (i === 0) parts.leftArm = leg;
    if (i === 1) parts.rightArm = leg;
    if (i === 2) parts.leftLeg = leg;
    if (i === 3) parts.rightLeg = leg;
  });

  const tail = new THREE.Group();
  tail.position.set(-1.15, 1.2, 0);
  const tailMesh = mesh(new THREE.ConeGeometry(0.16, 1.1, 6), primary);
  tailMesh.rotation.z = Math.PI / 2;
  tailMesh.position.x = -0.45;
  tail.add(tailMesh);
  parts.body.add(tail);
  parts.tail = tail;

  return { group, parts, height: 1.9, radius: 0.9, scale: 1, eyeMat, accentMat: accent };
}

function buildGhost(def: AlienDef, colors: { primary: string; secondary: string; accent: string; eye: string }): Rig {
  const rig = buildHumanoid(def, colors, 'humanoid');
  rig.parts.leftLeg.visible = false;
  rig.parts.rightLeg.visible = false;
  const wisp = mesh(new THREE.ConeGeometry(0.5, 1.4, 10, 1, true), toon(colors.secondary, { transparent: true, opacity: 0.55 }));
  wisp.position.y = -0.55;
  wisp.rotation.x = Math.PI;
  rig.parts.body.add(wisp);
  if (rig.parts.leftArm) rig.parts.leftArm.scale.setScalar(1.2);
  rig.group.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      const m = o.material as THREE.MeshToonMaterial;
      if (m && m.transparent === false) {
        /* keep body solid */
      }
    }
  });
  rig.height = 2.3;
  return rig;
}

function buildBlob(def: AlienDef, colors: { primary: string; secondary: string; accent: string; eye: string }): Rig {
  const group = new THREE.Group();
  const parts: RigParts = {
    root: new THREE.Group(),
    body: new THREE.Group(),
    head: new THREE.Group(),
    leftArm: new THREE.Group(),
    rightArm: new THREE.Group(),
    leftLeg: new THREE.Group(),
    rightLeg: new THREE.Group(),
    leftFore: new THREE.Group(),
    rightFore: new THREE.Group(),
    holders: [],
  };
  group.add(parts.root);
  const primary = toon(colors.primary);
  const secondary = toon(colors.secondary);
  const eyeMat = new THREE.MeshBasicMaterial({ color: colors.eye, toneMapped: false });

  const body = mesh(new THREE.SphereGeometry(0.9, 18, 14), primary);
  body.scale.set(1, 0.92, 1);
  body.position.y = 1.0;
  parts.body.add(body);
  parts.root.add(parts.body);

  const belt = mesh(new THREE.TorusGeometry(0.78, 0.14, 6, 18), secondary);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.75;
  parts.body.add(belt);

  const head = mesh(new THREE.SphereGeometry(0.55, 14, 12), primary);
  head.position.set(0, 1.6, 0.15);
  parts.head.add(head);
  parts.head.position.set(0, 0, 0);
  parts.body.add(parts.head);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), eyeMat);
    eye.position.set(side * 0.2, 1.7, 0.6);
    parts.head.add(eye);
    const arm = new THREE.Group();
    arm.position.set(side * 0.85, 1.15, 0);
    const a = mesh(new THREE.CapsuleGeometry(0.17, 0.4, 4, 8), primary);
    a.position.y = -0.2;
    arm.add(a);
    parts.root.add(arm);
    if (side < 0) parts.leftArm = arm;
    else parts.rightArm = arm;
    const foot = mesh(new THREE.SphereGeometry(0.3, 8, 6), secondary);
    foot.scale.set(1, 0.6, 1.2);
    foot.position.set(side * 0.35, 0.2, 0.35);
    parts.leftLeg.add(foot);
    parts.root.add(foot);
  }

  return { group, parts, height: 2.1, radius: 1.0, scale: 1, eyeMat, accentMat: toon(colors.accent) };
}

function buildCrystal(def: AlienDef, colors: { primary: string; secondary: string; accent: string; eye: string }): Rig {
  const rig = buildHumanoid(def, colors, 'humanoid');
  // replace forearms with crystal spikes and add shoulder crystals
  const accent = toon(colors.accent);
  for (const side of [-1, 1]) {
    const spike = mesh(new THREE.ConeGeometry(0.16, 0.7, 5), accent);
    spike.position.set(side * 0.9, 1.75, 0);
    spike.rotation.z = side * 0.5;
    rig.parts.body.add(spike);
  }
  const crest = mesh(new THREE.OctahedronGeometry(0.28), accent);
  crest.position.y = 2.4;
  rig.parts.head.add(crest);
  rig.height = 2.5;
  return rig;
}

function buildFlyer(def: AlienDef, colors: { primary: string; secondary: string; accent: string; eye: string }): Rig {
  const rig = buildHumanoid(def, colors, 'slim');
  const accent = toon(colors.accent, { transparent: true, opacity: 0.85 });
  const wings: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.5, 1.6, -0.15);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(side * 1.5, 0.5);
    shape.lineTo(side * 1.7, -0.15);
    shape.lineTo(side * 0.9, -0.55);
    shape.lineTo(0, -0.25);
    const geo = new THREE.ShapeGeometry(shape);
    const w = new THREE.Mesh(geo, accent);
    w.material.side = THREE.DoubleSide;
    wing.add(w);
    wing.rotation.z = side * 0.2;
    rig.parts.body.add(wing);
    wings.push(wing);
  }
  rig.parts.wings = wings;
  rig.height = 2.4;
  return rig;
}

function buildMech(def: AlienDef, colors: { primary: string; secondary: string; accent: string; eye: string }): Rig {
  const rig = buildHumanoid(def, colors, 'humanoid');
  const accent = toon(colors.accent, { emissive: colors.accent, emissiveIntensity: 1.2 });
  for (let i = 0; i < 4; i++) {
    const line = mesh(new THREE.BoxGeometry(0.05, 0.55, 0.04), accent);
    line.position.set(-0.3 + i * 0.2, 1.05, 0.42);
    rig.parts.body.add(line);
  }
  const visor = mesh(new THREE.BoxGeometry(0.42, 0.12, 0.06), new THREE.MeshBasicMaterial({ color: colors.eye, toneMapped: false }));
  visor.position.set(0, 0.08, 0.3);
  rig.parts.head.add(visor);
  rig.height = 2.5;
  return rig;
}

export function buildAlienRig(def: AlienDef): Rig {
  const c = def.colors;
  let rig: Rig;
  switch (def.body) {
    case 'quadruped':
      rig = buildQuadruped(def, c);
      break;
    case 'ghost':
      rig = buildGhost(def, c);
      break;
    case 'blob':
      rig = buildBlob(def, c);
      break;
    case 'crystal':
      rig = buildCrystal(def, c);
      break;
    case 'flyer':
      rig = buildFlyer(def, c);
      break;
    case 'mech':
      rig = buildMech(def, c);
      break;
    default:
      rig = buildHumanoid(def, c, def.body);
      break;
  }

  const scale = def.scale * (BODY_SCALE[def.body] ?? 1);
  rig.group.scale.setScalar(scale);
  rig.scale = scale;
  rig.radius = rig.radius * scale;
  rig.height *= scale;

  // Subtle emissive aura for energy-heavy aliens
  if (def.stats.energy >= 9) {
    const sprite = makeGlowSprite(def.colors.accent, 3.5);
    sprite.position.y = rig.height * 0.55;
    sprite.material.opacity = 0.18;
    rig.group.add(sprite);
    rig.glowSprite = sprite;
  }

  addOutline(rig.parts.head.children[0] as THREE.Mesh, 1.04);
  rig.group.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return rig;
}

export function buildHumanRig(
  name: string,
  colors: { skin: string; hair: string; shirt: string; accent: string },
  kind: 'ben' | 'npc' = 'npc',
): Rig {
  const def: AlienDef = {
    id: 'human',
    name,
    series: 'original',
    body: 'humanoid',
    scale: 1,
    colors: { primary: colors.skin, secondary: colors.shirt, accent: colors.accent, eye: '#1b1b1b' },
    stats: { power: 3, speed: 5, durability: 3, energy: 3, jump: 5 },
    attack: 'melee',
    projectile: 'energy',
    meleeRange: 1.8,
    abilities: [
      { id: 'a', name: 'A', desc: '', kind: 'projectile', cooldown: 5, cost: 1 },
      { id: 'b', name: 'B', desc: '', kind: 'aoe', cooldown: 5, cost: 1 },
    ],
    passive: '',
    weakness: '',
    bio: '',
    unlock: { type: 'default', hint: '' },
  };
  // build with skin/shirt mapping
  const rig = buildHumanoid(def, {
    primary: colors.skin,
    secondary: colors.shirt,
    accent: colors.accent,
    eye: colors.skin === '#cfd8dc' ? '#1b1b1b' : '#1b1b1b',
  }, 'humanoid', kind === 'ben');
  // hair
  const hair = mesh(
    new THREE.SphereGeometry(0.31, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    toon(colors.hair),
  );
  hair.position.y = 0.07;
  hair.scale.set(1.03, 0.9, 1.03);
  rig.parts.head.add(hair);
  rig.group.scale.setScalar(0.95);
  rig.scale = 0.95;
  return rig;
}

export interface AnimState {
  speed: number;
  time: number;
  attacking: number; // 0..1 progress of attack
  attacking2: number;
  hurt: number;
  airborne: boolean;
  blocking: boolean;
  flying: boolean;
  dead: boolean;
  dash: number;
}

export function animateRig(rig: Rig, state: AnimState, dt: number) {
  const p = rig.parts;
  const t = state.time;
  const walk = Math.min(1, state.speed / 6);
  const swing = Math.sin(t * 10) * (0.15 + walk * 0.75);
  const bob = Math.sin(t * 2.2) * 0.04 + Math.abs(Math.sin(t * 10)) * 0.06 * walk;

  if (state.dead) {
    rig.group.rotation.z += dt * 2.2;
    rig.group.position.y = Math.max(-0.6, rig.group.position.y - dt * 1.5);
    return;
  }

  if (p.leftLeg && p.rightLeg) {
    p.leftLeg.rotation.x = swing;
    p.rightLeg.rotation.x = -swing;
  }
  if (p.leftArm && p.rightArm) {
    p.leftArm.rotation.x = -swing * 0.8;
    p.rightArm.rotation.x = swing * 0.8;
    p.leftArm.rotation.z = 0.08;
    p.rightArm.rotation.z = -0.08;
  }
  if (p.extraArms) {
    p.extraArms.forEach((a, i) => {
      a.rotation.x = swing * (i % 2 === 0 ? 0.7 : -0.7);
      a.rotation.z = i % 2 === 0 ? 0.25 : -0.25;
    });
  }
  if (p.wings) {
    p.wings.forEach((w, i) => {
      const s = i === 0 ? 1 : -1;
      w.rotation.y = Math.sin(t * 9) * 0.6 * s;
      w.rotation.z = 0.2 * s + Math.sin(t * 9) * 0.2;
    });
  }
  if (p.tail) {
    p.tail.rotation.y = Math.sin(t * 4) * 0.35;
  }
  if (p.body) {
    p.body.position.y = 0.25 + bob;
    p.body.rotation.z = Math.sin(t * 5) * 0.02 * walk;
    p.body.rotation.x = walk * 0.12;
  }

  // attack punch
  if (state.attacking > 0 && p.rightArm) {
    const a = Math.sin(clamp(state.attacking, 0, 1) * Math.PI);
    p.rightArm.rotation.x = -1.7 * a;
    p.rightArm.rotation.z = -0.5 * a;
    if (p.rightFore) p.rightFore.rotation.x = -0.5 * a;
  }
  if (state.attacking2 > 0 && p.leftArm) {
    const a = Math.sin(clamp(state.attacking2, 0, 1) * Math.PI);
    p.leftArm.rotation.x = -1.7 * a;
    p.leftArm.rotation.z = 0.5 * a;
  }
  if (state.blocking && p.leftArm && p.rightArm) {
    p.leftArm.rotation.x = -1.9;
    p.rightArm.rotation.x = -1.9;
    p.leftArm.rotation.z = 0.5;
    p.rightArm.rotation.z = -0.5;
  }
  if (state.flying) {
    rig.group.position.y = 0.55 + Math.sin(t * 3) * 0.1;
    if (p.leftLeg) p.leftLeg.rotation.x = 0.4;
    if (p.rightLeg) p.rightLeg.rotation.x = 0.4;
  }
  if (state.hurt > 0) {
    p.body.rotation.x = -0.35 * Math.sin(state.hurt * Math.PI);
  }
  if (state.dash > 0) {
    rig.group.rotation.y += Math.sin(t * 30) * 0.01;
  }
}
