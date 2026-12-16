import { useState } from 'react';
import { useGameStore } from '../game/core/Store';
import { exitToMenu, resumeGame, saveNow } from '../game/bridge';
import { Icon } from './icons';
import {
  AchievementsContent,
  CodexContent,
  ControlsContent,
  MapContent,
  MissionsContent,
  SettingsContent,
} from './panels';

type Tab = 'overview' | 'aliens' | 'missions' | 'map' | 'achievements' | 'settings' | 'controls';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'aliens', label: 'Omnitrix', icon: 'alien' },
  { id: 'missions', label: 'Missions', icon: 'mission' },
  { id: 'map', label: 'World map', icon: 'map' },
  { id: 'achievements', label: 'Trophies', icon: 'trophy' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
  { id: 'controls', label: 'Controls', icon: 'info' },
];

export function PauseMenu() {
  const [tab, setTab] = useState<Tab>('overview');
  const chapter = useGameStore((s) => s.chapter);
  const chapterTitle = useGameStore((s) => s.chapterTitle);
  const chapterSubtitle = useGameStore((s) => s.chapterSubtitle);
  const mission = useGameStore((s) => s.mission);
  const hud = useGameStore((s) => s.hud);
  const stats = useGameStore((s) => s.stats);
  const saveExists = useGameStore((s) => s.saveExists);

  const titles: Record<Tab, [string, string]> = {
    overview: ['Paused', 'Mission status and quick actions'],
    aliens: ['Omnitrix Codex', 'All 41 transformations'],
    missions: ['Mission Log', 'Eight chapters, twenty-four missions'],
    map: ['World Map', 'Bellwood and beyond'],
    achievements: ['Achievements', 'Trophies earned across the Omniverse'],
    settings: ['Settings', 'Graphics, audio and controls'],
    controls: ['Controls', 'Keyboard, mouse and touch'],
  };

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && resumeGame()}>
      <div className="sheet panel">
        <div className="sheet-head">
          <div>
            <div className="kicker">{titles[tab][1]}</div>
            <h3>{titles[tab][0]}</h3>
          </div>
          <button className="close-btn" onClick={resumeGame} aria-label="Resume">
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="pause-grid">
          <nav className="pause-nav">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={tab === t.id ? 'active' : ''}
                onClick={() => setTab(t.id)}
              >
                <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                  <Icon name={t.icon} size={14} /> {t.label}
                </span>
              </button>
            ))}
          </nav>

          <div className="pause-content">
            {tab === 'overview' && (
              <>
                <div
                  style={{
                    padding: 16,
                    border: '1px solid var(--line-soft)',
                    borderRadius: 10,
                    background: 'linear-gradient(120deg, rgba(87,255,122,0.08), transparent)',
                  }}
                >
                  <div className="eyebrow">
                    Chapter {chapter} · {chapterTitle}
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, marginTop: 4, letterSpacing: '0.04em' }}>
                    {chapterSubtitle}
                  </div>
                  {mission ? (
                    <>
                      <div style={{ marginTop: 12, fontSize: 11, color: 'var(--gold)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                        Current objective
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, marginTop: 3 }}>{mission.title}</div>
                      <p style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.6, margin: '5px 0 0' }}>
                        {mission.brief}
                      </p>
                      <div className="mission-progress" style={{ marginTop: 10 }}>
                        <span>
                          {mission.type === 'survive'
                            ? `${Math.floor(mission.progress)}s`
                            : `${Math.min(mission.progress, mission.count)} / ${mission.count}`}
                        </span>
                        <div className="bar">
                          <div
                            className="bar-fill"
                            style={{
                              width: `${mission.count > 0 ? Math.min(100, (mission.progress / mission.count) * 100) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <p style={{ fontSize: 12, color: 'var(--muted)' }}>No active objective. Explore freely.</p>
                  )}
                </div>

                <div className="stat-grid" style={{ marginTop: 14 }}>
                  <div className="stat-box">
                    <div className="k">Alien</div>
                    <div className="v" style={{ fontSize: 16 }}>{hud.alienName}</div>
                  </div>
                  <div className="stat-box">
                    <div className="k">Level</div>
                    <div className="v">{hud.level}</div>
                  </div>
                  <div className="stat-box">
                    <div className="k">Kills</div>
                    <div className="v">{stats.enemiesDefeated}</div>
                  </div>
                  <div className="stat-box">
                    <div className="k">Cores</div>
                    <div className="v">
                      {hud.cores}
                      <small>/{hud.coresTotal}</small>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
                  <button className="big-btn" onClick={resumeGame}>
                    <Icon name="play" size={15} /> Resume
                  </button>
                  <button className="big-btn ghost small" onClick={saveNow}>
                    <Icon name="save" size={14} /> Save game
                  </button>
                  <button className="big-btn ghost small" onClick={() => setTab('settings')}>
                    <Icon name="settings" size={14} /> Settings
                  </button>
                  <button
                    className="big-btn danger small"
                    onClick={() => {
                      if (window.confirm('Return to the main menu? Progress since the last save may be lost.')) {
                        saveNow();
                        exitToMenu();
                      }
                    }}
                  >
                    <Icon name="home" size={14} /> Main menu
                  </button>
                </div>
                <p className="note" style={{ marginTop: 14 }}>
                  {saveExists ? 'Progress is stored locally on this device.' : 'No save yet — missions and autosaves will create one.'}
                </p>
              </>
            )}
            {tab === 'aliens' && <CodexContent />}
            {tab === 'missions' && <MissionsContent />}
            {tab === 'map' && <MapContent />}
            {tab === 'achievements' && <AchievementsContent />}
            {tab === 'settings' && <SettingsContent />}
            {tab === 'controls' && <ControlsContent />}
          </div>
        </div>
      </div>
    </div>
  );
}
