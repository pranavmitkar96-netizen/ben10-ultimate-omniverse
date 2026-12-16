import { useEffect, type ReactNode } from 'react';
import { CHARACTER_BY_ID } from '../data/characters';
import { useGameStore } from '../game/core/Store';
import {
  advanceDialogue,
  closeOverlay,
  exitToMenu,
  openOverlay,
  respawn,
  resumeGame,
} from '../game/bridge';
import { Icon } from './icons';
import { OmnitrixWheel } from './OmnitrixWheel';
import {
  AchievementsContent,
  CodexContent,
  ControlsContent,
  MapContent,
  MissionsContent,
  SettingsContent,
} from './panels';

const SPEAKER_LABEL: Record<string, string> = {
  ben: 'Ben Tennyson',
  gwen: 'Gwen Tennyson',
  kevin: 'Kevin Levin',
  max: 'Grandpa Max',
  rook: 'Rook Blonko',
  azmuth: 'Azmuth',
  vilgax: 'Vilgax',
  albedo: 'Albedo',
  aggregor: 'Aggregor',
  zombozo: 'Zombozo',
  animo: 'Dr. Animo',
  hex: 'Hex',
  charmcaster: 'Charmcaster',
  civ: 'Civilian',
  plumber: 'Plumber',
};

const SPEAKER_COLOR: Record<string, [string, string]> = {
  ben: ['#69f0ae', '#1b5e20'],
  gwen: ['#7c4dff', '#1565c0'],
  kevin: ['#ff7043', '#37474f'],
  max: ['#ffb300', '#4e7a3a'],
  rook: ['#90caf9', '#1e88e5'],
  azmuth: ['#69f0ae', '#33691e'],
  vilgax: ['#ff1744', '#1a0033'],
  albedo: ['#ff1744', '#263238'],
  aggregor: ['#ff6d00', '#3e2723'],
  zombozo: ['#ff4081', '#6a1b9a'],
  animo: ['#76ff03', '#e65100'],
  hex: ['#00e676', '#4a148c'],
  charmcaster: ['#ff80ab', '#d81b60'],
  civ: ['#90caf9', '#546e7a'],
};

function speakerName(id: string) {
  return SPEAKER_LABEL[id] ?? CHARACTER_BY_ID[id]?.name ?? id;
}

export function DialogueOverlay() {
  const dialogue = useGameStore((s) => s.dialogue);
  const overlay = useGameStore((s) => s.overlay);

  useEffect(() => {
    if (overlay !== 'dialogue') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') {
        e.preventDefault();
        advanceDialogue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay]);

  if (overlay !== 'dialogue' || !dialogue) return null;
  const line = dialogue.lines[dialogue.index];
  if (!line) return null;
  const [a, b] = SPEAKER_COLOR[line.speaker] ?? ['#57ff7a', '#123a22'];

  return (
    <div className="dialogue" onClick={advanceDialogue}>
      <div className="dialogue-bars" />
      <div className="dialogue-box panel">
        <div className="dialogue-portrait" style={{ ['--a' as string]: a, ['--b' as string]: b }}>
          {speakerName(line.speaker).slice(0, 1)}
        </div>
        <div style={{ flex: 1 }}>
          <div className="dialogue-name">{speakerName(line.speaker)}</div>
          <div className="dialogue-text">{line.text}</div>
          <div className="dialogue-next">
            {dialogue.index + 1 < dialogue.lines.length ? (
              <>
                <b>CLICK</b> or press <b>SPACE</b> to continue · {dialogue.index + 1}/{dialogue.lines.length}
              </>
            ) : (
              <>
                <b>CLICK</b> or press <b>SPACE</b> to close
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Toasts() {
  const toasts = useGameStore((s) => s.toasts);
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div className={`toast ${t.kind}`} key={t.id}>
          <div className="t-title">{t.title}</div>
          {t.text && <div className="t-text">{t.text}</div>}
        </div>
      ))}
    </div>
  );
}

function Sheet({
  kicker,
  title,
  children,
  onClose,
}: {
  kicker: string;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet panel">
        <div className="sheet-head">
          <div>
            <div className="kicker">{kicker}</div>
            <h3>{title}</h3>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Overlays() {
  const overlay = useGameStore((s) => s.overlay);
  const chapter = useGameStore((s) => s.chapter);
  const hud = useGameStore((s) => s.hud);
  const stats = useGameStore((s) => s.stats);

  switch (overlay) {
    case 'omnitrix':
      return (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && closeOverlay()}>
          <div className="sheet panel" style={{ width: 'min(1100px, 97vw)' }}>
            <div className="sheet-head">
              <div>
                <div className="kicker">Omnitrix · {hud.alienName}</div>
                <h3>Choose your transformation</h3>
              </div>
              <button className="close-btn" onClick={closeOverlay} aria-label="Close">
                <Icon name="close" size={16} />
              </button>
            </div>
            <OmnitrixWheel />
          </div>
        </div>
      );
    case 'map':
      return (
        <Sheet kicker="Bellwood and beyond" title="World map" onClose={closeOverlay}>
          <MapContent />
        </Sheet>
      );
    case 'missions':
      return (
        <Sheet kicker={`Chapter ${chapter}`} title="Mission log" onClose={closeOverlay}>
          <MissionsContent />
        </Sheet>
      );
    case 'aliens':
      return (
        <Sheet kicker="41 transformations" title="Omnitrix codex" onClose={closeOverlay}>
          <CodexContent />
        </Sheet>
      );
    case 'achievements':
      return (
        <Sheet kicker="Trophies" title="Achievements" onClose={closeOverlay}>
          <AchievementsContent />
        </Sheet>
      );
    case 'settings':
      return (
        <Sheet kicker="Graphics · audio · controls" title="Settings" onClose={closeOverlay}>
          <SettingsContent />
        </Sheet>
      );
    case 'controls':
      return (
        <Sheet kicker="Desktop and touch" title="Controls" onClose={closeOverlay}>
          <ControlsContent />
        </Sheet>
      );
    case 'gameover':
      return (
        <div className="overlay">
          <div className="gameover panel">
            <div className="omni-emblem spin-slow" style={{ margin: '0 auto 18px', width: 84, height: 84 }}>
              <div className="glass">
                <div className="hourglass" />
              </div>
            </div>
            <div className="eyebrow">Omnitrix offline</div>
            <h2>You went down</h2>
            <p>
              {stats.deaths === 1
                ? 'Your first knockout. The Omnitrix can reboot you at the last checkpoint.'
                : `Knocked out ${stats.deaths} times. The Plumbers have your coordinates — respawn at the last checkpoint and finish the mission.`}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 18 }}>
              <button className="big-btn" onClick={respawn}>
                <Icon name="reset" size={15} /> Respawn
              </button>
              <button className="big-btn ghost" onClick={exitToMenu}>
                <Icon name="home" size={15} /> Main menu
              </button>
            </div>
          </div>
        </div>
      );
    case 'ending':
      return (
        <div className="overlay">
          <div className="ending panel">
            <div className="eyebrow">Story complete</div>
            <h2>Omniverse saved</h2>
            <p style={{ color: 'var(--muted)', fontSize: 13, lineHeight: 1.8 }}>
              Vilgax is beaten, the Forge of Creation is sealed, and Bellwood is quiet again — for
              now. The Omnitrix still holds every alien you unlocked. Keep exploring for cores,
              achievements and fast-travel zones.
            </p>
            <div className="credits">
              <div>
                <b>Ben 10: Ultimate Omniverse</b>
              </div>
              <div>41 aliens · 8 chapters · 24 missions · one very busy summer</div>
              <div>
                Kills <b>{stats.enemiesDefeated}</b> · Missions <b>{stats.missionsDone}</b> · Cores{' '}
                <b>{stats.cores}</b> · Transforms <b>{stats.transforms}</b>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 22 }}>
              <button className="big-btn" onClick={resumeGame}>
                Continue exploring
              </button>
              <button className="big-btn ghost" onClick={exitToMenu}>
                Main menu
              </button>
              <button className="big-btn ghost" onClick={() => openOverlay('achievements')}>
                Achievements
              </button>
            </div>
          </div>
        </div>
      );
    default:
      return null;
  }
}
