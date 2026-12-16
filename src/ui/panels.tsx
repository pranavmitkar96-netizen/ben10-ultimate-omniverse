import { useMemo, useState } from 'react';
import { CHAPTERS } from '../data/chapters';
import { CHARACTERS } from '../data/characters';
import { ACHIEVEMENTS } from '../data/achievements';
import { useGameStore, type AlienSummary, type Settings } from '../game/core/Store';
import {
  claimContract,
  clearSave,
  fastTravel,
  resetSettings,
  saveNow,
  toggleFullscreen,
  transformInto,
  travelPoints,
  updateSettings,
} from '../game/bridge';
import { Icon } from './icons';
import { WorldMapContent } from './Map';

const SERIES_FILTERS = ['All', 'Original Series', 'Alien Force / Ultimate Alien', 'Omniverse'];

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat-row">
      <span>{label}</span>
      <div className="track">
        <div style={{ width: `${Math.min(100, value * 10)}%` }} />
      </div>
      <span className="val">{value}</span>
    </div>
  );
}

function AlienDetail({ alien }: { alien: AlienSummary }) {
  const screen = useGameStore((s) => s.screen);
  const current = useGameStore((s) => s.currentAlien);
  const cooldown = useGameStore((s) => s.hud.cooldown);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="alien-hero" style={{ padding: 14 }}>
        <div
          className="big-orb"
          style={{ ['--a' as string]: alien.colors.accent, ['--b' as string]: alien.colors.secondary }}
        >
          {alien.name.slice(0, 1)}
        </div>
        <h4>{alien.name}</h4>
        <div className="series">{alien.series}</div>
        <p>{alien.bio}</p>
      </div>

      <div className="stats-list">
        <StatRow label="Power" value={alien.stats.power} />
        <StatRow label="Speed" value={alien.stats.speed} />
        <StatRow label="Durability" value={alien.stats.durability} />
        <StatRow label="Energy" value={alien.stats.energy} />
        <StatRow label="Jump" value={alien.stats.jump} />
      </div>

      <div className="trait-box">
        <b>Passive</b>
        {alien.passive}
      </div>
      <div className="trait-box warn">
        <b>Weakness</b>
        {alien.weakness}
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 2 }}>
          Abilities
        </div>
        {alien.abilities.map((ab, i) => (
          <div className="ability-mini" key={i}>
            <div className="ico">
              <Icon name={i === 0 ? 'spark' : 'sword'} size={16} />
            </div>
            <div>
              <h6>{ab.name}</h6>
              <p>{ab.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {!alien.unlocked && (
        <div className="trait-box warn">
          <b>Locked</b>
          {alien.hint}
        </div>
      )}

      <button
        className="big-btn"
        disabled={!alien.unlocked || screen !== 'game'}
        onClick={() => transformInto(alien.id)}
      >
        {!alien.unlocked
          ? 'Locked'
          : current === alien.id
            ? 'Active form'
            : cooldown > 0
              ? `Recharging ${cooldown.toFixed(1)}s`
              : 'Transform'}
      </button>
    </div>
  );
}

export function CodexContent() {
  const aliens = useGameStore((s) => s.aliens);
  const selected = useGameStore((s) => s.selectedAlien);
  const setSelected = useGameStore((s) => s.set);
  const [tab, setTab] = useState<'aliens' | 'cast'>('aliens');
  const [series, setSeries] = useState('All');
  const [unlockedOnly, setUnlockedOnly] = useState(false);

  const filtered = useMemo(
    () =>
      aliens.filter(
        (a) => (series === 'All' || a.series === series) && (!unlockedOnly || a.unlocked),
      ),
    [aliens, series, unlockedOnly],
  );
  const active = aliens.find((a) => a.id === selected) ?? filtered[0] ?? aliens[0];

  if (!aliens.length) {
    return <div className="note">The Omnitrix database is still loading…</div>;
  }

  return (
    <>
      <div className="codex-filters">
        <button className={`chip ${tab === 'aliens' ? 'active' : ''}`} onClick={() => setTab('aliens')}>
          Alien Codex
        </button>
        <button className={`chip ${tab === 'cast' ? 'active' : ''}`} onClick={() => setTab('cast')}>
          Cast
        </button>
      </div>

      {tab === 'cast' ? (
        <div className="ach-grid">
          {CHARACTERS.map((c) => (
            <div className="ach-card" key={c.id} style={{ alignItems: 'flex-start' }}>
              <div
                className="ico"
                style={{
                  background: `radial-gradient(circle at 40% 30%, ${c.colors.accent}, ${c.colors.shirt})`,
                  color: '#04120a',
                  fontWeight: 900,
                  fontSize: 16,
                }}
              >
                {c.name.slice(0, 1)}
              </div>
              <div>
                <h5>{c.name}</h5>
                <div style={{ fontSize: 8, letterSpacing: '0.14em', color: 'var(--green)', textTransform: 'uppercase', marginTop: 2 }}>
                  {c.role}
                </div>
                <p>{c.bio}</p>
                <p style={{ color: 'var(--text)', fontStyle: 'italic' }}>“{c.quotes[0]}”</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="codex-filters">
            {SERIES_FILTERS.map((f) => (
              <button
                key={f}
                className={`chip ${series === f ? 'active' : ''}`}
                onClick={() => setSeries(f)}
              >
                {f}
              </button>
            ))}
            <button
              className={`chip ${unlockedOnly ? 'active' : ''}`}
              onClick={() => setUnlockedOnly((v) => !v)}
            >
              Unlocked only
            </button>
            <span style={{ marginLeft: 'auto', fontSize: 9, color: 'var(--muted)', alignSelf: 'center' }}>
              {aliens.filter((a) => a.unlocked).length} / {aliens.length} unlocked
            </span>
          </div>

          <div className="codex-layout">
            <div className="codex-grid">
              {filtered.map((a) => (
                <button
                  key={a.id}
                  className={`alien-card ${a.unlocked ? '' : 'locked'} ${active?.id === a.id ? 'selected' : ''}`}
                  onClick={() => setSelected({ selectedAlien: a.id })}
                >
                  <div
                    className="swatch"
                    data-initial={a.name.slice(0, 1)}
                    style={{
                      ['--a' as string]: a.colors.accent,
                      ['--b' as string]: a.colors.secondary,
                    }}
                  />
                  <h5>{a.name}</h5>
                  <div className="series-tag">{a.series}</div>
                  {!a.unlocked && <span className="lock">🔒</span>}
                </button>
              ))}
            </div>
            {active && (
              <div className="codex-detail">
                <AlienDetail alien={active} />
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

export function MissionsContent() {
  const chapter = useGameStore((s) => s.chapter);
  const currentMission = useGameStore((s) => s.mission);
  const completed = useGameStore((s) => s.completedMissions);
  const contracts = useGameStore((s) => s.contracts);
  const total = CHAPTERS.reduce((n, c) => n + c.missions.length, 0);

  return (
    <>
      <div className="codex-filters" style={{ justifyContent: 'space-between' }}>
        <span className="eyebrow">Story progress</span>
        <span style={{ fontSize: 10, color: 'var(--green)', letterSpacing: '0.1em' }}>
          {completed.length} / {total} missions complete
        </span>
      </div>
      <div className="mission-list">
        {CHAPTERS.map((c) => {
          const isCurrent = c.id === chapter;
          const isLocked = c.id > chapter;
          return (
            <div className="mission-chapter" key={c.id} style={isLocked ? { opacity: 0.5 } : undefined}>
              <div className="mission-chapter-head">
                <div>
                  {c.title} — {c.subtitle}
                </div>
                <span>{isLocked ? 'LOCKED' : c.location}</span>
              </div>
              {c.missions.map((m) => {
                const done = completed.includes(m.id);
                const active = !done && isCurrent && currentMission?.id === m.id;
                return (
                  <div className={`mission-row ${done ? 'done' : active ? 'active' : ''}`} key={m.id}>
                    <span className="dot" />
                    <div>
                      <b>{m.title}</b>
                      <small>
                        {isLocked ? 'Complete the previous chapter to unlock.' : m.brief}
                      </small>
                      {!isLocked && (
                        <small style={{ display: 'block', marginTop: 3, color: 'var(--gold)' }}>
                          {m.reward.xp} XP · {m.reward.credits} credits
                          {m.reward.alien ? ` · unlocks ${m.reward.alien.replace(/-/g, ' ')}` : ''}
                        </small>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="codex-filters" style={{ marginTop: 22, justifyContent: 'space-between' }}>
        <span className="eyebrow">Side contracts</span>
        <span style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.1em' }}>
          Free-roam objectives · claim your rewards
        </span>
      </div>
      <div className="contract-grid">
        {contracts.map((c) => {
          const pct = Math.min(100, (c.progress / c.goal) * 100);
          return (
            <div className={`contract-card ${c.complete ? 'complete' : ''} ${c.claimed ? 'claimed' : ''}`} key={c.id}>
              <div className="contract-head">
                <b>{c.title}</b>
                <span>{c.claimed ? 'CLAIMED' : `${c.progress} / ${c.goal}`}</span>
              </div>
              <small>{c.brief}</small>
              <div className="contract-bar">
                <div style={{ width: `${pct}%` }} />
              </div>
              <div className="contract-foot">
                <span>
                  {c.xp} XP · {c.credits} cr
                </span>
                <button
                  className="mini-btn"
                  disabled={!c.complete || c.claimed}
                  onClick={() => claimContract(c.id)}
                >
                  {c.claimed ? 'Done' : c.complete ? 'Claim' : 'In progress'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function AchievementsContent() {
  const unlocked = useGameStore((s) => s.achievements);
  const count = ACHIEVEMENTS.filter((a) => unlocked.includes(a.id)).length;
  return (
    <>
      <div className="codex-filters" style={{ justifyContent: 'space-between' }}>
        <span className="eyebrow">Trophies</span>
        <span style={{ fontSize: 10, color: 'var(--gold)', letterSpacing: '0.1em' }}>
          {count} / {ACHIEVEMENTS.length} unlocked
        </span>
      </div>
      <div className="ach-grid">
        {ACHIEVEMENTS.map((a) => {
          const has = unlocked.includes(a.id);
          return (
            <div className={`ach-card ${has ? '' : 'locked'}`} key={a.id}>
              <div className="ico">{has ? a.icon : '🔒'}</div>
              <div>
                <h5>{a.name}</h5>
                <p>{a.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function StatsContent() {
  const stats = useGameStore((s) => s.stats);
  const hud = useGameStore((s) => s.hud);
  const achievements = useGameStore((s) => s.achievements);
  const aliens = useGameStore((s) => s.aliens);
  const chapter = useGameStore((s) => s.chapter);
  const completed = useGameStore((s) => s.completedMissions);
  const saveExists = useGameStore((s) => s.saveExists);

  const boxes = [
    { k: 'Level', v: hud.level },
    { k: 'Credits', v: hud.credits },
    { k: 'Enemies defeated', v: stats.enemiesDefeated },
    { k: 'Missions complete', v: stats.missionsDone },
    { k: 'Cores collected', v: `${stats.cores}/${hud.coresTotal}` },
    { k: 'Transformations', v: stats.transforms },
    { k: 'Deaths', v: stats.deaths },
    { k: 'Chapter', v: `${chapter} / 8` },
    { k: 'Aliens unlocked', v: `${aliens.filter((a) => a.unlocked).length}/${aliens.length}` },
    { k: 'Achievements', v: `${achievements.length}/${ACHIEVEMENTS.length}` },
    { k: 'Story missions', v: completed.length },
    { k: 'Save slot', v: saveExists ? 'Active' : 'Empty' },
  ];

  return (
    <>
      <div className="stat-grid">
        {boxes.map((b) => (
          <div className="stat-box" key={b.k}>
            <div className="k">{b.k}</div>
            <div className="v">{b.v}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
        <button className="big-btn small" onClick={saveNow}>
          <Icon name="save" size={14} /> Save now
        </button>
        <button
          className="big-btn small ghost"
          onClick={() => {
            if (window.confirm('Delete your save file? This cannot be undone.')) clearSave();
          }}
        >
          <Icon name="reset" size={14} /> Delete save
        </button>
      </div>
      <p className="note" style={{ marginTop: 12 }}>
        The game autosaves every 60 seconds and after every mission. Manual saves also store your
        position, cores and unlocked aliens.
      </p>
    </>
  );
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return <button className={`toggle ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on} />;
}

function Volume({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="setting">
      <label>
        {label} <b>{Math.round(value * 100)}%</b>
      </label>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function SettingsContent() {
  const settings = useGameStore((s) => s.settings);
  const set = (patch: Partial<Settings>) => updateSettings(patch);

  return (
    <>
      <div className="settings-grid">
        <div className="setting">
          <label>
            Graphics quality <b>{settings.quality.toUpperCase()}</b>
          </label>
          <div className="segmented">
            {(['low', 'medium', 'high', 'ultra'] as const).map((q) => (
              <button
                key={q}
                className={settings.quality === q ? 'active' : ''}
                onClick={() => set({ quality: q })}
              >
                {q}
              </button>
            ))}
          </div>
          <p className="note">
            Medium is tuned for 6 GB Android phones at ~30 FPS. Ultra targets desktop GPUs.
          </p>
        </div>

        <Volume label="SFX volume" value={settings.sfxVolume} onChange={(v) => set({ sfxVolume: v })} />
        <Volume label="Music volume" value={settings.musicVolume} onChange={(v) => set({ musicVolume: v })} />

        <div className="setting">
          <label>
            Look sensitivity <b>{settings.sensitivity.toFixed(2)}×</b>
          </label>
          <input
            type="range"
            min={0.35}
            max={2.2}
            step={0.05}
            value={settings.sensitivity}
            onChange={(e) => set({ sensitivity: Number(e.target.value) })}
          />
        </div>

        <div className="setting">
          <label>
            Camera <b>{settings.cameraMode}</b>
          </label>
          <div className="segmented">
            {(['follow', 'far', 'shoulder'] as const).map((m) => (
              <button
                key={m}
                className={settings.cameraMode === m ? 'active' : ''}
                onClick={() => set({ cameraMode: m })}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="setting">
          <label>
            Joystick side <b>{settings.joystickSide}</b>
          </label>
          <div className="segmented">
            {(['left', 'right'] as const).map((m) => (
              <button
                key={m}
                className={settings.joystickSide === m ? 'active' : ''}
                onClick={() => set({ joystickSide: m })}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {(
          [
            ['invertY', 'Invert look Y'],
            ['subtitles', 'Subtitles / dialogue'],
            ['showFps', 'Show FPS counter'],
            ['screenShake', 'Screen shake'],
            ['autoSave', 'Autosave'],
          ] as [keyof Settings, string][]
        ).map(([key, label]) => (
          <div className="setting" key={key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <label style={{ flexDirection: 'column', alignItems: 'flex-start' }}>{label}</label>
            <Toggle on={!!settings[key]} onClick={() => set({ [key]: !settings[key] } as Partial<Settings>)} />
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
        <button className="big-btn small ghost" onClick={resetSettings}>
          Reset settings
        </button>
        <button className="big-btn small ghost" onClick={() => void toggleFullscreen()}>
          Toggle fullscreen
        </button>
      </div>
      <p className="note" style={{ marginTop: 12 }}>
        Settings are stored on this device. The omnitrix wheel, HUD scale and camera respond
        immediately — no restart required.
      </p>
    </>
  );
}

export function ControlsContent() {
  const rows: [string, string][] = [
    ['Move', 'W A S D / arrow keys / left joystick'],
    ['Camera', 'Mouse drag (or click to lock pointer) / drag the right side of the screen'],
    ['Jump', 'SPACE / JUMP button'],
    ['Attack', 'J / left mouse / ATTACK button'],
    ['Ability 1', 'K / ABILITY 1 button'],
    ['Ability 2', 'L or E / ABILITY 2 button'],
    ['Dodge', 'C / DODGE button'],
    ['Block', 'R / right mouse / BLOCK button'],
    ['Sprint', 'SHIFT while moving forward'],
    ['Interact / talk', 'F / USE button'],
    ['Omnitrix', 'Q / TAB / hourglass button'],
    ['World map', 'M / map icon'],
    ['Missions', 'N / mission icon'],
    ['Pause', 'ESC / pause icon'],
    ['Camera mode', 'V'],
  ];
  return (
    <>
      <div className="stat-grid">
        {rows.map(([k, v]) => (
          <div className="stat-box" key={k} style={{ minHeight: 64 }}>
            <div className="k">{k}</div>
            <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text)', lineHeight: 1.5 }}>{v}</div>
          </div>
        ))}
      </div>
      <p className="note" style={{ marginTop: 16 }}>
        On phones and tablets the joystick, look area and action buttons appear automatically.
        You can flip the joystick to the right side in Settings.
      </p>
    </>
  );
}

export function MapContent({ onTravel }: { onTravel?: () => void }) {
  const chapter = useGameStore((s) => s.chapter);
  const points = travelPoints();
  return (
    <div className="map-layout">
      <WorldMapContent />
      <div>
        <div className="eyebrow" style={{ marginBottom: 8 }}>
          Fast travel
        </div>
        <div className="travel-list">
          {points.map((p) => {
            const locked = chapter < p.chapter && p.chapter > 1;
            return (
              <button
                className="travel-item"
                key={p.id}
                disabled={locked}
                onClick={() => {
                  fastTravel(p.id);
                  onTravel?.();
                }}
              >
                <b>
                  {p.name}
                  {locked && <span className="locktext">CH. {p.chapter}</span>}
                </b>
                <span>{p.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
