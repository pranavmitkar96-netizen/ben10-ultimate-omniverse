import { useGameStore } from '../game/core/Store';
import { openOverlay, pauseGame, toggleOmnitrix } from '../game/bridge';
import { Icon } from './icons';
import { Minimap } from './Map';

export function HUD() {
  const hud = useGameStore((s) => s.hud);
  const mission = useGameStore((s) => s.mission);
  const boss = useGameStore((s) => s.boss);
  const chapter = useGameStore((s) => s.chapter);
  const chapterTitle = useGameStore((s) => s.chapterTitle);
  const settings = useGameStore((s) => s.settings);
  const aliens = useGameStore((s) => s.aliens);
  const stats = useGameStore((s) => s.stats);
  const weather = useGameStore((s) => s.weather);

  const alien = aliens.find((a) => a.id === hud.alienId);
  const accent = alien?.colors.accent ?? '#57ff7a';
  const healthPct = hud.maxHealth > 0 ? (hud.health / hud.maxHealth) * 100 : 0;
  const energyPct = hud.maxEnergy > 0 ? (hud.energy / hud.maxEnergy) * 100 : 0;
  const xpPct = hud.xpNext > 0 ? (hud.xp / hud.xpNext) * 100 : 0;
  const missionPct =
    mission && mission.count > 0 ? Math.min(100, (mission.progress / mission.count) * 100) : 0;

  return (
    <div className="hud">
      <div className="hud-tl">
        <div className="portrait" style={{ ['--accent' as string]: accent }}>
          <span>{hud.alienName.slice(0, 1)}</span>
          <i className="omni-mini" />
        </div>
        <div className="hero-stack">
          <div className="hero-line">
            <div className="hero-name" style={{ color: accent }}>
              {hud.alienName}
            </div>
            <div className="hero-lvl">LVL {hud.level}</div>
          </div>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${healthPct}%` }} />
            <div className="bar-text">
              <span>HP {hud.health}</span>
              <span>
                {hud.health}/{hud.maxHealth}
              </span>
            </div>
          </div>
          <div className="bar energy">
            <div className="bar-fill" style={{ width: `${energyPct}%` }} />
            <div className="bar-text">
              <span>ENERGY</span>
              <span>
                {hud.energy}/{hud.maxEnergy}
              </span>
            </div>
          </div>
          <div className="bar xp">
            <div className="bar-fill" style={{ width: `${xpPct}%` }} />
          </div>
        </div>
      </div>

      <div className="hud-tr">
        <div className="top-actions">
          <button className="icon-btn" onClick={() => openOverlay('map')} title="World map (M)">
            <Icon name="map" />
          </button>
          <button className="icon-btn" onClick={() => openOverlay('missions')} title="Missions (N)">
            <Icon name="mission" />
          </button>
          <button className="icon-btn" onClick={() => openOverlay('aliens')} title="Alien codex">
            <Icon name="alien" />
          </button>
          <button className="icon-btn" onClick={pauseGame} title="Pause (Esc)">
            <Icon name="pause" />
          </button>
        </div>
        <Minimap />
        <div className="zone-chip">
          <span className="dot" style={{ width: 6, height: 6, borderRadius: '50%', background: '#57ff7a' }} />
          <b>{hud.zone}</b>
          <span>{weather}</span>
        </div>
      </div>

      {mission && mission.active && (
        <div className="mission-card">
          <div className="mc-top">
            <span>
              Chapter {chapter} · {chapterTitle}
            </span>
            <span>
              {mission.type.toUpperCase()}
            </span>
          </div>
          <h4>{mission.title}</h4>
          <p>{mission.brief}</p>
          <div className="mission-progress">
            <span>
              {mission.type === 'survive'
                ? `SURVIVE ${Math.floor(mission.progress)}s`
                : mission.count > 0
                  ? `${Math.min(mission.progress, mission.count)} / ${mission.count}`
                  : 'IN PROGRESS'}
            </span>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${mission.type === 'survive' ? missionPct : missionPct}%` }} />
            </div>
          </div>
        </div>
      )}

      {boss && (
        <div className="boss-bar">
          <div className="boss-name">
            {boss.name} · phase {boss.phase}
          </div>
          <div className="bar">
            <div
              className="bar-fill"
              style={{ width: `${Math.max(0, Math.min(100, (boss.hp / boss.max) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {hud.interaction && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 'calc(150px + var(--safe-bottom))',
            transform: 'translateX(-50%)',
            padding: '7px 14px',
            background: 'rgba(4,18,10,0.85)',
            border: '1px solid rgba(255,213,79,0.4)',
            borderRadius: 6,
            fontSize: 10,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: '#ffe082',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ opacity: 0.65 }}>F · </span>
          {hud.interaction}
        </div>
      )}

      <div className="hud-bc">
        {hud.abilities.map((ab, i) => (
          <div className={`ability-card ${ab.ready ? 'ready' : ''}`} key={i}>
            <span className="ab-key">{ab.key}</span>
            <div className="ab-icon">
              <Icon name={i === 0 ? 'spark' : 'sword'} size={20} />
            </div>
            <div className="ab-name" title={ab.desc}>
              {ab.name}
            </div>
            {ab.cd > 0 && <div className="ab-cd">{Math.ceil(ab.cd)}</div>}
          </div>
        ))}
      </div>

      <div className="combo-pop show" style={{ opacity: hud.combo >= 2 ? 1 : 0 }}>
        <div className="n">{hud.combo}</div>
        <div className="l">HIT COMBO</div>
      </div>

      <button className="omni-btn" onClick={toggleOmnitrix} title="Omnitrix (Q)">
        <span
          className="cd-ring"
          style={{ transform: `rotate(${hud.cooldown > 0 ? 45 + (1 - hud.cooldown / 6) * 360 : 45}deg)` }}
        />
        <div className="hourglass" />
      </button>

      <div className="desktop-hints">
        <div>
          <kbd>WASD</kbd> move · <kbd>SPACE</kbd> jump · <kbd>J</kbd> attack · <kbd>K</kbd>/<kbd>L</kbd> abilities
        </div>
        <div>
          <kbd>C</kbd> dodge · <kbd>R</kbd> block · <kbd>Q</kbd> Omnitrix · <kbd>M</kbd> map · <kbd>N</kbd> missions
        </div>
        <div>
          Cores {hud.cores}/{hud.coresTotal} · Kills {stats.enemiesDefeated} · Credits {hud.credits}
        </div>
      </div>

      {settings.showFps && <div className="fps">{hud.fps} FPS</div>}
    </div>
  );
}
