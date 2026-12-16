import { useEffect, useRef, useState } from 'react';
import { Game, setGame } from './game/Game';
import { loadSettings } from './game/core/Save';
import type { Quality, Settings } from './game/core/Store';
import { useGameStore } from './game/core/Store';
import { isTouchDevice } from './game/bridge';
import { LoadingScreen } from './ui/LoadingScreen';
import { MainMenu } from './ui/MainMenu';
import { LandingPage } from './ui/LandingPage';
import { HUD } from './ui/HUD';
import { TouchControls } from './ui/TouchControls';
import { PauseMenu } from './ui/PauseMenu';
import { DialogueOverlay, Overlays, Toasts } from './ui/Overlays';

const QUALITIES: Quality[] = ['low', 'medium', 'high', 'ultra'];

function isNativeApp(): boolean {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

function bootSettings(): Settings {
  const base = useGameStore.getState().settings;
  const saved = loadSettings();
  const merged: Settings = { ...base, ...(saved ?? {}) };
  if (!QUALITIES.includes(merged.quality)) merged.quality = 'high';
  merged.sfxVolume = Math.min(1, Math.max(0, Number(merged.sfxVolume) || 0));
  merged.musicVolume = Math.min(1, Math.max(0, Number(merged.musicVolume) || 0));
  merged.sensitivity = Math.min(2.2, Math.max(0.35, Number(merged.sensitivity) || 1));
  merged.cameraMode = ['follow', 'far', 'shoulder'].includes(merged.cameraMode) ? merged.cameraMode : 'follow';
  merged.joystickSide = merged.joystickSide === 'right' ? 'right' : 'left';
  return merged;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const screen = useGameStore((s) => s.screen);
  const loading = useGameStore((s) => s.loading);
  const overlay = useGameStore((s) => s.overlay);
  const [touch] = useState(isTouchDevice);
  const [bootError, setBootError] = useState<string | null>(null);
  // The website opens on the landing page (Play Online / Download APK) and only
  // boots the 3D engine once the visitor presses Play Online, so the page is
  // instant on phones. The installed Android app skips the landing and boots
  // straight into the game menu.
  const [showLanding, setShowLanding] = useState(() => !isNativeApp());
  const [engineRequested, setEngineRequested] = useState(() => !isNativeApp());

  const enterGame = () => {
    setEngineRequested(true);
    setShowLanding(false);
  };

  useEffect(() => {
    if (!engineRequested) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let instance: Game | null = null;
    try {
      const settings = bootSettings();
      useGameStore.setState({ settings, loading: true });
      instance = new Game(canvas, settings);
      setGame(instance);
      void instance.init().catch((err: unknown) => {
        console.error('Game init failed', err);
        setBootError(err instanceof Error ? err.message : String(err));
        useGameStore.setState({ loading: false });
      });
    } catch (err) {
      console.error('Game boot failed', err);
      setBootError(err instanceof Error ? err.message : String(err));
      useGameStore.setState({ loading: false });
    }
    return () => {
      instance?.dispose();
      setGame(null);
    };
  }, [engineRequested]);

  if (bootError) {
    return (
      <div className="error-screen">
        <div>
          <h2>Unable to start the 3D engine</h2>
          <p>
            WebGL could not be initialised on this device. Enable hardware acceleration / WebGL2,
            close other 3D apps and reload. On Android, make sure the System WebView is up to date.
          </p>
          <p style={{ color: '#ff8a9c', fontSize: 11 }}>{bootError}</p>
          <button className="big-btn" style={{ marginTop: 18 }} onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <canvas id="game-canvas" ref={canvasRef} />
      <div className="screen-tint" />

      {loading && <LoadingScreen />}
      {!loading && screen === 'menu' && <MainMenu onOpenSite={() => setShowLanding(true)} />}
      {screen === 'game' && <HUD />}
      {screen === 'game' && touch && <TouchControls />}
      {screen === 'game' && overlay === 'pause' && <PauseMenu />}
      <Overlays />
      <DialogueOverlay />
      <Toasts />

      {showLanding && <LandingPage onPlay={enterGame} />}

      <div id="damage-vignette" />
      <div id="transform-flash" />
    </div>
  );
}
