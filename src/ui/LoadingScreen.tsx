import { useEffect, useState } from 'react';
import { useGameStore } from '../game/core/Store';

const TIPS = [
  'Use <b>Q</b> to open the Omnitrix and swap aliens at any time.',
  'Each alien has <b>two unique abilities</b> — try them all.',
  'Dodging gives you brief invulnerability. Blocking cuts damage by 75%.',
  'Follow the <b>gold beacon</b> to the current mission objective.',
  'Green <b>cores</b> are scattered across every region. Collect them for XP.',
  'Fast travel pads unlock as the story pushes into new regions.',
  'Bosses telegraph their shockwaves with a <b>red ring</b> — move!',
  'You can play offline: the Android build bundles every asset.',
];

export function LoadingScreen() {
  const progress = useGameStore((s) => s.loadingProgress);
  const text = useGameStore((s) => s.loadingText);
  const [tip, setTip] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTip((v) => (v + 1) % TIPS.length), 4200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="loading">
      <div className="loading-inner">
        <div className="loading-ring">
          <span className="track" />
          <span className="arc" />
          <div className="omni-emblem">
            <div className="glass">
              <div className="hourglass" />
            </div>
          </div>
        </div>
        <div className="loading-title">Ben 10</div>
        <div className="loading-sub">Ultimate Omniverse</div>
        <div className="loading-bar">
          <div style={{ width: `${Math.max(2, progress)}%` }} />
        </div>
        <div className="loading-pct">
          {Math.round(progress)}% · {text}
        </div>
        <div className="loading-tip" dangerouslySetInnerHTML={{ __html: TIPS[tip] }} />
      </div>
    </div>
  );
}
