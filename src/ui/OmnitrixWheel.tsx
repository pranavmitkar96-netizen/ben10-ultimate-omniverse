import { useEffect, useMemo, useState } from 'react';
import { useGameStore } from '../game/core/Store';
import { previewAlien, transformInto } from '../game/bridge';
import { Icon } from './icons';

const FILTERS = ['All', 'Original Series', 'Alien Force / Ultimate Alien', 'Omniverse'];

function useCompact() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const on = () => setCompact(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return compact;
}

export function OmnitrixWheel() {
  const aliens = useGameStore((s) => s.aliens);
  const selected = useGameStore((s) => s.selectedAlien);
  const current = useGameStore((s) => s.currentAlien);
  const cooldown = useGameStore((s) => s.hud.cooldown);
  const [filter, setFilter] = useState('All');
  const compact = useCompact();

  const list = useMemo(
    () => aliens.filter((a) => filter === 'All' || a.series === filter),
    [aliens, filter],
  );
  const active = aliens.find((a) => a.id === selected) ?? aliens.find((a) => a.id === current) ?? aliens[0];
  const unlockedCount = aliens.filter((a) => a.unlocked).length;

  if (!aliens.length || !active) {
    return <div className="note" style={{ padding: 30 }}>Omnitrix database offline.</div>;
  }

  const pick = (id: string) => previewAlien(id);
  const transform = () => {
    if (active.unlocked) transformInto(active.id);
  };

  return (
    <div className="wheel-wrap">
      <div className="wheel-stage">
        <div className="codex-filters" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 3, margin: 0 }}>
          {FILTERS.map((f) => (
            <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'All' ? `All ${aliens.length}` : f === 'Original Series' ? 'Original' : f === 'Alien Force / Ultimate Alien' ? 'Alien Force' : 'Omniverse'}
            </button>
          ))}
          <span style={{ marginLeft: 'auto', alignSelf: 'center', fontSize: 9, color: 'var(--muted)', letterSpacing: '0.12em' }}>
            {unlockedCount}/{aliens.length} UNLOCKED
          </span>
        </div>

        {compact ? (
          <div className="wheel-grid">
            {list.map((a) => (
              <button
                key={a.id}
                className={`wheel-tile ${a.unlocked ? '' : 'locked'} ${active.id === a.id ? 'active' : ''}`}
                onClick={() => pick(a.id)}
                style={{ ['--a' as string]: a.colors.accent, ['--b' as string]: a.colors.secondary }}
              >
                <span>{a.name.slice(0, 1)}</span>
                <em>{a.name}</em>
              </button>
            ))}
          </div>
        ) : (
          <div className="wheel-ring">
            <div className="wheel-core">
              <div className="hourglass" />
            </div>
            {list.map((a, i) => {
              const angle = (i / list.length) * Math.PI * 2 - Math.PI / 2;
              return (
                <button
                  key={a.id}
                  className={`wheel-node ${a.unlocked ? '' : 'locked'} ${active.id === a.id ? 'active' : ''}`}
                  style={{
                    left: `${50 + Math.cos(angle) * 44}%`,
                    top: `${50 + Math.sin(angle) * 44}%`,
                    ['--a' as string]: a.colors.accent,
                    ['--b' as string]: a.colors.secondary,
                  }}
                  onClick={() => pick(a.id)}
                  title={a.name}
                >
                  {a.name.slice(0, 1)}
                  {!a.unlocked && <span className="lock">🔒</span>}
                  {a.id === current && <span className="current-dot" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="wheel-side">
        <div className="preview" style={{ borderColor: `${active.colors.accent}55` }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div
              className="mini-orb"
              style={{ ['--a' as string]: active.colors.accent, ['--b' as string]: active.colors.secondary }}
            >
              {active.name.slice(0, 1)}
            </div>
            <div>
              <h4 style={{ color: active.unlocked ? active.colors.accent : 'var(--muted)' }}>
                {active.name}
              </h4>
              <div className="series">{active.series}</div>
            </div>
          </div>
          <p style={{ marginTop: 10 }}>{active.bio}</p>
          <div className="stats-list" style={{ marginTop: 10 }}>
            {(
              [
                ['Power', active.stats.power],
                ['Speed', active.stats.speed],
                ['Durab.', active.stats.durability],
                ['Energy', active.stats.energy],
              ] as [string, number][]
            ).map(([k, v]) => (
              <div className="stat-row" key={k}>
                <span>{k}</span>
                <div className="track">
                  <div style={{ width: `${v * 10}%` }} />
                </div>
                <span className="val">{v}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 10 }}>
            {active.abilities.map((ab, i) => (
              <div className="ability-mini" key={i} style={{ padding: '7px 0' }}>
                <div className="ico">
                  <Icon name={i === 0 ? 'spark' : 'sword'} size={14} />
                </div>
                <div>
                  <h6>{ab.name}</h6>
                  <p>{ab.desc}</p>
                </div>
              </div>
            ))}
          </div>
          {!active.unlocked && (
            <div className="trait-box warn" style={{ marginTop: 8 }}>
              <b>Locked</b>
              {active.hint}
            </div>
          )}
        </div>

        <button
          className="big-btn"
          disabled={!active.unlocked || cooldown > 0 || active.id === current}
          onClick={transform}
        >
          {!active.unlocked
            ? 'Locked'
            : active.id === current
              ? 'Current form'
              : cooldown > 0
                ? `Recharging ${cooldown.toFixed(1)}s`
                : 'Transform'}
        </button>
      </div>
    </div>
  );
}
