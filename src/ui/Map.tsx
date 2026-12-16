import { useEffect, useRef, type RefObject } from 'react';
import { REGIONS } from '../data/achievements';
import { LAKE } from '../game/world/Terrain';
import { useGameStore } from '../game/core/Store';
import { travelPoints } from '../game/bridge';

const REGION_COLORS: Record<string, string> = {
  bellwood: '#57ff7a',
  forest: '#2e9e4f',
  mountains: '#9fb4c7',
  desert: '#d9a441',
  lake: '#5dc8ff',
  badlands: '#b388ff',
  forge: '#ff8a65',
  plumber: '#ffd54f',
};

function useCanvasSize(ref: RefObject<HTMLCanvasElement>, size: number) {
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext('2d');
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, [ref, size]);
}

export function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvasSize(ref, 168);
  const size = 168;

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const c = ref.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const state = useGameStore.getState();
      const px = state.playerPos.x;
      const pz = state.playerPos.z;
      const range = 190;
      const scale = size / (range * 2);
      ctx.clearRect(0, 0, size, size);

      const bg = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
      bg.addColorStop(0, '#0d2417');
      bg.addColorStop(1, '#050f09');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      const toMap = (x: number, z: number) => ({
        x: size / 2 + (x - px) * scale,
        y: size / 2 + (z - pz) * scale,
      });

      // regions
      for (const r of REGIONS) {
        const p = toMap(r.x, r.z);
        const rr = r.r * scale;
        if (p.x + rr < 0 || p.x - rr > size || p.y + rr < 0 || p.y - rr > size) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
        ctx.fillStyle = `${REGION_COLORS[r.id] ?? '#57ff7a'}22`;
        ctx.fill();
        ctx.strokeStyle = `${REGION_COLORS[r.id] ?? '#57ff7a'}44`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // lake
      const lake = toMap(LAKE.x, LAKE.z);
      ctx.beginPath();
      ctx.arc(lake.x, lake.y, LAKE.radius * scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(93,200,255,0.22)';
      ctx.fill();

      // road cross through Bellwood
      ctx.strokeStyle = 'rgba(160, 200, 180, 0.16)';
      ctx.lineWidth = 3;
      const c0 = toMap(0, -1040);
      const c1 = toMap(0, 1040);
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y);
      ctx.lineTo(c1.x, c1.y);
      const c2 = toMap(-1040, 0);
      const c3 = toMap(1040, 0);
      ctx.moveTo(c2.x, c2.y);
      ctx.lineTo(c3.x, c3.y);
      ctx.stroke();

      // fast travel
      for (const t of travelPoints()) {
        if (!t.unlocked) continue;
        const p = toMap(t.x, t.z);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#57ff7a';
        ctx.fill();
      }

      // markers
      for (const m of state.markers) {
        const p = toMap(m.x, m.z);
        if (m.kind === 'enemy') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = '#ff5470';
          ctx.fill();
        } else if (m.kind === 'boss') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
          ctx.fillStyle = '#ff1744';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,84,112,0.6)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (m.kind === 'mission') {
          const dx = p.x - size / 2;
          const dy = p.y - size / 2;
          const len = Math.hypot(dx, dy);
          const max = size / 2 - 10;
          const cx = len > max ? size / 2 + (dx / len) * max : p.x;
          const cy = len > max ? size / 2 + (dy / len) * max : p.y;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#ffd54f';
          ctx.fillRect(-3, -3, 6, 6);
          ctx.restore();
        }
      }

      // player arrow
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.rotate(-state.playerYaw + Math.PI);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fillStyle = '#eafff0';
      ctx.fill();
      ctx.strokeStyle = '#57ff7a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // compass
      ctx.fillStyle = 'rgba(87,255,122,0.85)';
      ctx.font = 'bold 9px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('N', size - 12, 14);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return (
    <div className="minimap">
      <canvas ref={ref} style={{ width: '100%', height: '100%' }} />
      <div className="map-compass">N</div>
    </div>
  );
}

export function WorldMapContent() {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const draw = () => {
      const state = useGameStore.getState();
      const markers = state.markers;
      const pos = state.playerPos;
      const chapter = state.chapter;
      const points = travelPoints();
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, rect.width);
      const h = Math.max(240, rect.height);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const world = 2200;
      const pad = 18;
      const scale = Math.min((w - pad * 2) / world, (h - pad * 2) / world);
      const ox = w / 2;
      const oy = h / 2;
      const toMap = (x: number, z: number) => ({ x: ox + x * scale, y: oy + z * scale });

      ctx.fillStyle = '#07130c';
      ctx.fillRect(0, 0, w, h);

      // grid
      ctx.strokeStyle = 'rgba(87,255,122,0.05)';
      ctx.lineWidth = 1;
      for (let i = -1000; i <= 1000; i += 200) {
        const a = toMap(i, -1100);
        const b = toMap(i, 1100);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        const c = toMap(-1100, i);
        const d = toMap(1100, i);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }

      // regions
      for (const r of REGIONS) {
        const p = toMap(r.x, r.z);
        const rr = r.r * scale;
        const color = REGION_COLORS[r.id] ?? '#57ff7a';
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
        grad.addColorStop(0, `${color}33`);
        grad.addColorStop(1, `${color}08`);
        ctx.beginPath();
        ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = `${color}55`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = `${color}cc`;
        ctx.font = 'bold 10px Trebuchet MS, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(r.name.toUpperCase(), p.x, p.y - rr - 5);
      }

      // lake
      const lake = toMap(LAKE.x, LAKE.z);
      ctx.beginPath();
      ctx.arc(lake.x, lake.y, LAKE.radius * scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(93,200,255,0.28)';
      ctx.fill();

      // roads
      ctx.strokeStyle = 'rgba(190,220,205,0.13)';
      ctx.lineWidth = 5;
      const a = toMap(0, -1050);
      const b = toMap(0, 1050);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      const c = toMap(-1050, 0);
      const d = toMap(1050, 0);
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();

      // fast travel pads
      for (const t of points) {
        const p = toMap(t.x, t.z);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = t.unlocked ? '#57ff7a' : '#3b5c47';
        ctx.fill();
        ctx.strokeStyle = 'rgba(87,255,122,0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = t.unlocked ? '#bfffd2' : '#6f8a7a';
        ctx.font = '9px Trebuchet MS, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t.name, p.x, p.y + 16);
      }

      // live markers
      for (const m of markers) {
        const p = toMap(m.x, m.z);
        if (m.kind === 'mission') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#ffd54f';
          ctx.fillRect(-6, -6, 12, 12);
          ctx.restore();
          ctx.fillStyle = '#ffe082';
          ctx.font = 'bold 10px Trebuchet MS, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('OBJECTIVE', p.x, p.y - 12);
        } else if (m.kind === 'boss') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#ff1744';
          ctx.fill();
        } else if (m.kind === 'enemy') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#ff5470';
          ctx.fill();
        }
      }

      // player
      const pp = toMap(pos.x, pos.z);
      const yaw = useGameStore.getState().playerYaw;
      ctx.save();
      ctx.translate(pp.x, pp.y);
      ctx.rotate(-yaw + Math.PI);
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 9);
      ctx.lineTo(0, 5);
      ctx.lineTo(-7, 9);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#57ff7a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(143,182,160,0.7)';
      ctx.font = '9px Trebuchet MS, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`CHAPTER ${chapter}`, w - 10, h - 10);
    };
    draw();
    const t = setInterval(draw, 500);
    window.addEventListener('resize', draw);
    return () => {
      clearInterval(t);
      window.removeEventListener('resize', draw);
    };
  }, []);

  return (
    <div className="map-canvas-wrap" ref={wrapRef}>
      <canvas ref={ref} />
      <div className="map-legend">
        <span>
          <i style={{ background: '#ffd54f' }} />
          Objective
        </span>
        <span>
          <i style={{ background: '#57ff7a' }} />
          Travel pad
        </span>
        <span>
          <i style={{ background: '#ff5470' }} />
          Hostile
        </span>
        <span>
          <i style={{ background: '#fff' }} />
          You
        </span>
      </div>
    </div>
  );
}
