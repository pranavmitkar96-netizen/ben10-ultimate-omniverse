import { useMemo } from 'react';
import { CHAPTERS } from '../data/chapters';
import { useGameStore } from '../game/core/Store';
import { loadSave } from '../game/core/Save';
import { continueGame, openOverlay, startNewGame } from '../game/bridge';
import { Icon } from './icons';

export function MainMenu({ onOpenSite }: { onOpenSite?: () => void }) {
  const saveExists = useGameStore((s) => s.saveExists);
  const save = useMemo(() => (saveExists ? loadSave() : null), [saveExists]);

  const newGame = () => {
    if (saveExists && !window.confirm('Starting a new game overwrites your current save. Continue?')) return;
    startNewGame();
  };

  return (
    <div className="menu">
      <div className="menu-top">
        <div className="menu-brand">
          <span className="dot" />
          Plumber Omniverse System · Bellwood Division
        </div>
        <div className="menu-brand" style={{ gap: 14 }}>
          <span>Earth · 2026</span>
          <span style={{ color: 'var(--green)' }}>● ONLINE</span>
        </div>
      </div>

      <div className="menu-main">
        <div className="menu-left">
          <div className="menu-kicker">It’s hero time</div>
          <h1 className="menu-title">
            Ben 10
            <span>Ultimate Omniverse</span>
          </h1>
          <p className="menu-desc">
            Open-world action across Bellwood, alien badlands and the Forge of Creation. Transform
            into all 41 aliens, fight through an 8-chapter story, hunt Omnitrix cores and take down
            Vilgax. Built in real-time 3D — fully playable offline.
          </p>

          <div className="menu-actions">
            {saveExists && (
              <button className="big-btn primary" onClick={continueGame}>
                <Icon name="play" size={16} /> Continue
                {save ? (
                  <span style={{ fontSize: 9, letterSpacing: '0.1em', opacity: 0.72, marginLeft: 4 }}>
                    CH.{save.chapter} · LVL {save.level}
                  </span>
                ) : null}
              </button>
            )}
            <button className={`big-btn ${saveExists ? 'ghost' : 'primary'}`} onClick={newGame}>
              <Icon name="spark" size={15} /> New game
            </button>
            <button className="big-btn ghost small" onClick={() => openOverlay('aliens')}>
              <Icon name="alien" size={14} /> Alien codex
            </button>
            <button className="big-btn ghost small" onClick={() => openOverlay('achievements')}>
              <Icon name="trophy" size={14} /> Achievements
            </button>
            <button className="big-btn ghost small" onClick={() => openOverlay('settings')}>
              <Icon name="settings" size={14} /> Settings
            </button>
            <button className="big-btn ghost small" onClick={() => openOverlay('controls')}>
              <Icon name="info" size={14} /> Controls
            </button>
            {onOpenSite && (
              <button className="big-btn ghost small" onClick={onOpenSite}>
                <Icon name="download" size={14} /> Website · Download APK
              </button>
            )}
          </div>

          <div className="menu-meta">
            <span>
              <b>41</b> playable aliens
            </span>
            <span>
              <b>8</b> chapters
            </span>
            <span>
              <b>24</b> missions
            </span>
            <span>
              <b>8</b> regions
            </span>
            <span>
              <b>4</b> quality presets
            </span>
          </div>
          <p className="note" style={{ marginTop: 14, maxWidth: 460 }}>
            {save
              ? `Save detected — Chapter ${save.chapter}: ${CHAPTERS[save.chapter - 1]?.subtitle ?? ''}. ${save.stats.missionsDone} missions completed, ${save.stats.enemiesDefeated} enemies defeated.`
              : 'No save detected. New game starts in Chapter 1 with Heatblast, Four Arms and XLR8.'}
          </p>
        </div>

        <div className="menu-emblem-wrap">
          <div className="halo" />
          <div className="halo two" />
          <div className="omni-emblem spin-slow">
            <div className="glass">
              <div className="hourglass" />
            </div>
          </div>
        </div>
      </div>

      <div className="menu-foot">
        <span>Ben 10: Ultimate Omniverse · v1.0.0</span>
        <span>Three.js · React · Capacitor · WebGL2</span>
        <span>Fan-made tribute · all assets procedural</span>
      </div>
    </div>
  );
}
