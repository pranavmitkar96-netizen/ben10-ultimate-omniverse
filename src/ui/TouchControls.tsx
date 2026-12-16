import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import type { Action } from '../game/core/Input';
import { useGameStore } from '../game/core/Store';
import { addLook, setMoveAxis, setVirtual, toggleFullscreen } from '../game/bridge';
import { Icon } from './icons';

function TouchButton({
  action,
  className,
  icon,
  label,
  repeat,
  onTap,
}: {
  action?: Action;
  className: string;
  icon?: string;
  label: string;
  repeat?: boolean;
  onTap?: () => void;
}) {
  const timer = useRef<number | null>(null);

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (onTap) onTap();
    if (!action) return;
    setVirtual(action, true);
    if (repeat) {
      if (timer.current) window.clearInterval(timer.current);
      timer.current = window.setInterval(() => {
        setVirtual(action, false);
        setVirtual(action, true);
      }, 140);
    }
  };

  const up = () => {
    if (timer.current) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
    if (action) setVirtual(action, false);
  };

  useEffect(() => () => {
    if (timer.current) window.clearInterval(timer.current);
    if (action) setVirtual(action, false);
  }, [action]);

  return (
    <button
      className={`touch-btn ${className}`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={(e) => {
        if (e.buttons === 0) up();
      }}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={label}
    >
      {icon && <span className="tb-icon">{icon}</span>}
      {label && <span className="tb-label">{label}</span>}
    </button>
  );
}

export function TouchControls() {
  const stickSide = useGameStore((s) => s.settings.joystickSide);
  const overlay = useGameStore((s) => s.overlay);
  const stickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const look = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    if (overlay) {
      setMoveAxis(0, 0);
      setDragging(false);
    }
  }, [overlay]);

  const stickDown = (e: RPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    moveStick(e);
  };

  const moveStick = (e: RPointerEvent<HTMLDivElement>) => {
    const el = stickRef.current;
    const knob = knobRef.current;
    if (!el || !knob) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = rect.width / 2 - 18;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    setMoveAxis(dx / max, dy / max);
  };

  const stickUp = () => {
    setDragging(false);
    setMoveAxis(0, 0);
    if (knobRef.current) knobRef.current.style.transform = 'translate(0,0)';
  };

  const lookDown = (e: RPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    look.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };

  const lookMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!look.current || look.current.id !== e.pointerId) return;
    addLook((e.clientX - look.current.x) * 1.5, (e.clientY - look.current.y) * 1.5);
    look.current.x = e.clientX;
    look.current.y = e.clientY;
  };

  const lookUp = () => {
    look.current = null;
  };

  if (overlay) return null;

  return (
    <div className="touch">
      <div
        className="look-zone"
        onPointerDown={lookDown}
        onPointerMove={lookMove}
        onPointerUp={lookUp}
        onPointerCancel={lookUp}
      />

      <div
        ref={stickRef}
        className={`joystick ${stickSide === 'right' ? 'right' : ''}`}
        onPointerDown={stickDown}
        onPointerMove={(e) => dragging && moveStick(e)}
        onPointerUp={stickUp}
        onPointerCancel={stickUp}
      >
        <div className="knob" ref={knobRef} />
      </div>

      <div className={`touch-actions ${stickSide === 'right' ? 'left' : ''}`}>
        <TouchButton action="attack" className="attack" icon="⚔" label="ATTACK" repeat />
        <TouchButton action="jump" className="jump" icon="⤒" label="JUMP" />
        <TouchButton action="dodge" className="dodge" icon="»" label="DODGE" />
        <TouchButton action="special1" className="special1" icon="✦" label="ABILITY 1" />
        <TouchButton action="special2" className="special2" icon="✹" label="ABILITY 2" />
        <TouchButton action="block" className="block" icon="◈" label="BLOCK" />
        <TouchButton action="interact" className="interact" icon="!" label="USE" />
      </div>

      <button
        className="touch-btn fullscreen-btn"
        onPointerDown={(e) => {
          e.preventDefault();
          void toggleFullscreen();
        }}
        aria-label="Fullscreen"
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 'calc(10px + var(--safe-bottom))',
          transform: 'translateX(-50%)',
          width: 40,
          height: 40,
          borderRadius: 8,
        }}
      >
        <Icon name="arrow" size={15} />
      </button>
    </div>
  );
}
