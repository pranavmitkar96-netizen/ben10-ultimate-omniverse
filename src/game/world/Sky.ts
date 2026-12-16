import * as THREE from 'three';
import { clamp, lerp, mixHex, rand } from '../core/Utils';
import type { Quality } from '../core/Store';
import { QUALITY_PRESETS } from '../core/Store';

export type Weather = 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog' | 'snow';

const WEATHER_LABEL: Record<Weather, string> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rain',
  storm: 'Thunderstorm',
  fog: 'Fog',
  snow: 'Snow',
};

export class Sky {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  timeOfDay = 9.5;
  weather: Weather = 'clear';
  private scene: THREE.Scene;
  private dome: THREE.Mesh;
  private uniforms: { [k: string]: THREE.IUniform };
  private stars: THREE.Points;
  private starMat: THREE.PointsMaterial;
  private clouds: THREE.Group;
  private rain: THREE.Points;
  private rainMat: THREE.PointsMaterial;
  private rainVel: Float32Array;
  private rainCount: number;
  private quality: Quality;
  private lightningTimer = 8;
  private flash = 0;
  private weatherTimer = 100;
  private moon: THREE.Sprite;
  private sunSprite: THREE.Sprite;
  private wind = new THREE.Vector2(1, 0.3);

  constructor(scene: THREE.Scene, quality: Quality) {
    this.scene = scene;
    this.quality = quality;
    const preset = QUALITY_PRESETS[quality];

    this.hemi = new THREE.HemisphereLight('#bfe3ff', '#3d4a2e', 0.85);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fff2d0', 2.1);
    this.sun.position.set(180, 320, 120);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 900;
    const d = 160;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.5;
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.uniforms = {
      uTop: { value: new THREE.Color('#3d8ee8') },
      uHorizon: { value: new THREE.Color('#cfe8ff') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) },
      uSunColor: { value: new THREE.Color('#fff3c4') },
      uNight: { value: 0 },
    };

    const domeGeo = new THREE.SphereGeometry(1500, 32, 20);
    const domeMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main(){
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uNight;
        varying vec3 vDir;
        void main(){
          float h = clamp(vDir.y, -1.0, 1.0);
          float t = pow(clamp(h*1.15 + 0.08, 0.0, 1.0), 0.62);
          vec3 col = mix(uHorizon, uTop, t);
          float sun = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sun, 380.0) * 1.8;
          col += uSunColor * pow(sun, 8.0) * 0.22;
          float horizonGlow = pow(1.0 - abs(h), 6.0) * 0.18;
          col += uSunColor * horizonGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.dome = new THREE.Mesh(domeGeo, domeMat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -100;
    scene.add(this.dome);

    // stars
    const starCount = quality === 'low' ? 600 : quality === 'medium' ? 1100 : 1800;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(1350);
      if (v.y < 60) v.y = Math.abs(v.y) + 60;
      starPos[i * 3] = v.x;
      starPos[i * 3 + 1] = v.y;
      starPos[i * 3 + 2] = v.z;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 2.6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.stars.frustumCulled = false;
    scene.add(this.stars);

    // clouds
    this.clouds = new THREE.Group();
    const cloudTex = this.makeCloudTexture();
    const cloudMat = new THREE.MeshBasicMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      fog: false,
      color: '#ffffff',
    });
    const cloudCount = quality === 'low' ? 8 : quality === 'medium' ? 14 : 20;
    for (let i = 0; i < cloudCount; i++) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(rand(180, 360), rand(110, 220)), cloudMat);
      plane.rotation.x = -Math.PI / 2;
      plane.rotation.z = rand(0, Math.PI);
      plane.position.set(rand(-1100, 1100), rand(170, 260), rand(-1100, 1100));
      this.clouds.add(plane);
    }
    scene.add(this.clouds);

    // sun & moon sprites
    this.sunSprite = this.makeCelestial('#fff2b0', 70);
    scene.add(this.sunSprite);
    this.moon = this.makeCelestial('#dbe7ff', 46);
    scene.add(this.moon);

    // rain
    this.rainCount = Math.round(2600 * preset.particles);
    const rainPos = new Float32Array(this.rainCount * 3);
    this.rainVel = new Float32Array(this.rainCount);
    for (let i = 0; i < this.rainCount; i++) {
      rainPos[i * 3] = rand(-60, 60);
      rainPos[i * 3 + 1] = rand(0, 50);
      rainPos[i * 3 + 2] = rand(-60, 60);
      this.rainVel[i] = rand(26, 44);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainMat = new THREE.PointsMaterial({
      color: '#a8d8ff',
      size: 0.16,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.rain = new THREE.Points(rainGeo, this.rainMat);
    this.rain.frustumCulled = false;
    scene.add(this.rain);

    scene.fog = new THREE.Fog('#cfe8ff', 160, preset.drawDistance * 1.6);
    this.applyTimeOfDay(0, new THREE.Vector3());
  }

  private makeCelestial(color: string, size: number) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, color);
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
      fog: false,
      toneMapped: false,
    });
    const s = new THREE.Sprite(mat);
    s.scale.setScalar(size);
    return s;
  }

  private makeCloudTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 22; i++) {
        const x = rand(50, 206);
        const y = rand(70, 186);
        const r = rand(28, 62);
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  setQuality(q: Quality) {
    this.quality = q;
    const preset = QUALITY_PRESETS[q];
    this.sun.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    (this.scene.fog as THREE.Fog).far = preset.drawDistance * 1.6;
  }

  setWeather(w: Weather) {
    this.weather = w;
    this.weatherTimer = rand(80, 140);
    this.rainMat.opacity = w === 'rain' || w === 'storm' ? 0.65 : w === 'snow' ? 0.5 : 0;
    this.rainMat.color.set(w === 'snow' ? '#ffffff' : '#a8d8ff');
    this.rainMat.size = w === 'snow' ? 0.3 : 0.16;
    (this.clouds.children[0] as THREE.Mesh).material;
    this.clouds.children.forEach((c) => {
      const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.opacity = w === 'clear' ? 0.28 : w === 'fog' ? 0.15 : 0.72;
    });
  }

  get weatherLabel() {
    return WEATHER_LABEL[this.weather];
  }

  get isNight() {
    const angle = (this.timeOfDay / 24) * Math.PI * 2 - Math.PI / 2;
    return Math.sin(angle) < -0.02;
  }

  get dayFactor() {
    const angle = (this.timeOfDay / 24) * Math.PI * 2 - Math.PI / 2;
    return clamp((Math.sin(angle) + 0.12) / 0.4, 0, 1);
  }

  get hour() {
    return this.timeOfDay;
  }

  setHour(h: number) {
    this.timeOfDay = ((h % 24) + 24) % 24;
  }

  private applyTimeOfDay(dt: number, playerPos: THREE.Vector3) {
    const angle = (this.timeOfDay / 24) * Math.PI * 2 - Math.PI / 2;
    const elev = Math.sin(angle);
    const day = clamp((elev + 0.12) / 0.4, 0, 1);
    const dusk = clamp(1 - Math.abs(elev) / 0.35, 0, 1) * (1 - Math.abs(elev) * 0.4);

    const top = mixHex(mixHex('#060b1a', '#3d8ee8', day), '#2b3f6b', dusk * 0.5);
    const horizon = mixHex(mixHex('#101a2e', '#cfe8ff', day), '#ff9d5c', dusk * 0.7);
    (this.uniforms.uTop.value as THREE.Color).set(top);
    (this.uniforms.uHorizon.value as THREE.Color).set(horizon);
    (this.uniforms.uNight.value as THREE.Color).setScalar(1 - day);

    const sunPos = new THREE.Vector3(
      Math.cos(angle) * 800,
      Math.sin(angle) * 800,
      Math.cos(angle * 0.7) * 260,
    );
    (this.uniforms.uSunDir.value as THREE.Vector3).copy(sunPos).normalize();
    const sunColor = mixHex('#ff9d5c', '#fff2d0', clamp(elev * 3, 0, 1));
    (this.uniforms.uSunColor.value as THREE.Color).set(sunColor);

    const weatherDim = this.weather === 'storm' ? 0.35 : this.weather === 'rain' ? 0.55 : this.weather === 'fog' ? 0.6 : this.weather === 'cloudy' ? 0.75 : 1;
    const lightIntensity = day * 2.2 * weatherDim + (this.weather === 'storm' ? this.flash * 3 : 0);
    this.sun.intensity = lightIntensity;
    this.sun.color.set(sunColor);
    this.sun.position.copy(playerPos).add(new THREE.Vector3(sunPos.x, Math.max(sunPos.y, 30), sunPos.z).multiplyScalar(0.55));
    this.sun.target.position.copy(playerPos);

    this.hemi.intensity = lerp(0.22, 0.9, day) * weatherDim + this.flash * 0.8;
    this.hemi.color.set(mixHex('#1a2540', '#bfe3ff', day));
    this.hemi.groundColor.set(mixHex('#0a0f12', '#3d4a2e', day));

    this.starMat.opacity = clamp(1 - day * 1.6, 0, 1) * 0.9;
    this.dome.position.copy(playerPos);
    this.stars.position.copy(playerPos);
    this.clouds.position.x = playerPos.x;
    this.clouds.position.z = playerPos.z;

    this.sunSprite.position.copy(playerPos).add(sunPos.clone().multiplyScalar(1.1));
    this.sunSprite.material.opacity = clamp(day * 1.4, 0, 1);
    this.moon.position.copy(playerPos).add(sunPos.clone().multiplyScalar(-1.05));
    this.moon.material.opacity = clamp(1 - day * 1.5, 0, 0.9);

    const fog = this.scene.fog as THREE.Fog;
    if (fog) {
      fog.color.set(mixHex(horizon, '#7d8a94', this.weather === 'storm' ? 0.35 : 0.1));
      const preset = QUALITY_PRESETS[this.quality];
      const targetFar = preset.drawDistance * (this.weather === 'fog' ? 0.6 : this.weather === 'storm' ? 0.8 : 1.6);
      fog.far = lerp(fog.far, targetFar, clamp(dt * 0.4, 0, 1));
      fog.near = this.weather === 'fog' ? 40 : 150;
    }
  }

  update(dt: number, playerPos: THREE.Vector3, camera: THREE.Camera) {
    // day runs at 1 in-game minute per 2.2 real seconds
    this.timeOfDay = (this.timeOfDay + dt * (24 / 1400)) % 24;

    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      const options: Weather[] = ['clear', 'clear', 'cloudy', 'rain', 'fog', 'storm', 'snow'];
      this.setWeather(options[Math.floor(Math.random() * options.length)]);
    }

    this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.weather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = rand(4, 12);
        this.flash = 1;
      }
    }

    this.applyTimeOfDay(dt, playerPos);

    // rain follows camera
    const positions = this.rain.geometry.attributes.position as THREE.BufferAttribute;
    const arr = positions.array as Float32Array;
    const active = this.weather === 'rain' || this.weather === 'storm' || this.weather === 'snow';
    this.rain.visible = active;
    if (active) {
      for (let i = 0; i < this.rainCount; i++) {
        arr[i * 3 + 1] -= this.rainVel[i] * dt * (this.weather === 'snow' ? 0.15 : 1);
        arr[i * 3] += this.wind.x * dt * 2.4;
        arr[i * 3 + 2] += this.wind.y * dt * 2.4;
        if (arr[i * 3 + 1] < -2) {
          arr[i * 3 + 1] = rand(30, 55);
          arr[i * 3] = rand(-60, 60);
          arr[i * 3 + 2] = rand(-60, 60);
        }
        if (Math.abs(arr[i * 3]) > 70) arr[i * 3] = rand(-60, 60);
        if (Math.abs(arr[i * 3 + 2]) > 70) arr[i * 3 + 2] = rand(-60, 60);
      }
      positions.needsUpdate = true;
      this.rain.position.set(camera.position.x, 0, camera.position.z);
    }

    // clouds drift
    this.clouds.children.forEach((c) => {
      c.position.x += this.wind.x * dt * (this.weather === 'storm' ? 14 : 3);
      if (c.position.x > 1200) c.position.x = -1200;
    });
  }
}
