import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  ANDROID_MIN,
  formatBytes,
  formatReleaseDate,
  FALLBACK_RELEASE,
  fetchLatestRelease,
  RELEASES_URL,
  SOURCE_URL,
  WEB_URL,
  type ReleaseInfo,
} from '../data/release';
import { Icon } from './icons';

type DownloadState = 'idle' | 'preparing' | 'started' | 'error';

const FEATURES: { icon: string; title: string; text: string }[] = [
  {
    icon: 'globe',
    title: 'Open world',
    text: 'Bellwood, Whispering Forest, Iron Ridge, Rust Desert, Alien Badlands, Mirror Lake, the Forge of Creation and Plumber HQ — with day/night, weather and traffic.',
  },
  {
    icon: 'alien',
    title: '41 playable aliens',
    text: 'Original Series, Alien Force / Ultimate Alien and Omniverse rosters. Every alien has its own model, stats, abilities and transformation flash.',
  },
  {
    icon: 'mission',
    title: '8 chapters · 24 missions',
    text: 'A full story campaign with dialogue scenes, bosses, side contracts, checkpoints, 16 achievements and 30 hidden Omnitrix cores.',
  },
  {
    icon: 'sword',
    title: 'Real-time combat',
    text: 'Melee combos, ranged shots, two alien abilities each, dodge, block, sprint, flight and breakable props that chain-explode.',
  },
  {
    icon: 'android',
    title: 'Built for touch',
    text: 'Floating joystick, swipe camera, action buttons, fullscreen landscape, four quality presets — and keyboard/mouse on desktop.',
  },
  {
    icon: 'package',
    title: 'Offline and self-contained',
    text: 'Every model, texture, effect and sound is generated in code. No downloads, no ads, no accounts — the APK plays with zero connection.',
  },
];

const STEPS: { title: string; text: string }[] = [
  {
    title: 'Tap Download APK',
    text: 'The Android package downloads straight from our GitHub Releases page to your phone or tablet.',
  },
  {
    title: 'Allow installs from your browser',
    text: 'If Android asks, open Settings → Apps → Special app access → Install unknown apps and allow your browser or file manager.',
  },
  {
    title: 'Open the file and install',
    text: 'Open app-debug.apk from your Downloads or the notification bar and tap Install. The game is landscape-only and fullscreen.',
  },
  {
    title: 'Play offline',
    text: 'Launch Ben 10: Ultimate Omniverse and pick New Game or Continue. Installing a newer APK over it keeps your saves.',
  },
];

export function LandingPage({ onPlay }: { onPlay: () => void }) {
  const [release, setRelease] = useState<ReleaseInfo>(FALLBACK_RELEASE);
  const [live, setLive] = useState(false);
  const [status, setStatus] = useState<DownloadState>('idle');
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === 'idle') return;
    statusRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [status]);

  useEffect(() => {
    const controller = new AbortController();
    fetchLatestRelease(controller.signal)
      .then((info) => {
        setRelease(info);
        setLive(true);
      })
      .catch(() => {
        /* keep the baked-in metadata; the latest/download alias still works */
      });
    return () => controller.abort();
  }, []);

  const size = formatBytes(release.sizeBytes);
  const date = formatReleaseDate(release.publishedAt);

  const triggerDownload = (event?: MouseEvent<HTMLAnchorElement>) => {
    event?.preventDefault();
    if (status === 'preparing') return;
    setStatus('preparing');
    // Give the status panel a frame to paint before the browser starts the download.
    window.setTimeout(() => {
      try {
        const link = document.createElement('a');
        link.href = release.downloadUrl;
        link.download = 'app-debug.apk';
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setStatus('started');
      } catch {
        setStatus('error');
      }
    }, 450);
  };

  return (
    <div className="landing" id="top">
      <div className="landing-backdrop" aria-hidden="true" />

      <header className="landing-nav">
        <a
          className="landing-brand"
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            const el = document.getElementById('top');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <span className="brand-mark">
            <i />
          </span>
          <span className="brand-text">
            BEN 10<em>Ultimate Omniverse</em>
          </span>
        </a>
        <nav className="landing-links" aria-label="Website sections">
          <a href="#download">Download</a>
          <a href="#install">Install</a>
          <a href="#features">Features</a>
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </nav>
        <button className="cta mini primary" onClick={onPlay} type="button">
          <Icon name="play" size={14} /> Play online
        </button>
      </header>

      <main>
        <section className="landing-hero">
          <div className="hero-copy">
            <span className="hero-pill">
              <i className="pulse-dot" /> Play in your browser or install the Android app
            </span>
            <h1 className="hero-title">
              Ben 10
              <span>Ultimate Omniverse</span>
            </h1>
            <p className="hero-sub">
              An open-world 3D action game across Bellwood and the wider universe. Transform into all
              41 aliens, fight through an 8-chapter story and take down Vilgax — free, offline,
              and built entirely in code.
            </p>

            <div className="hero-actions">
              <button className="cta primary hero-cta" onClick={onPlay} type="button" data-testid="play-online">
                <span className="cta-icon">
                  <Icon name="play" size={22} />
                </span>
                <span className="cta-text">
                  <b>Play Online</b>
                  <small>No install · runs in browser</small>
                </span>
              </button>
              <a
                className="cta apk hero-cta"
                href={release.downloadUrl}
                download="app-debug.apk"
                onClick={triggerDownload}
                data-testid="download-apk"
              >
                <span className="cta-icon">
                  <Icon name="android" size={24} />
                </span>
                <span className="cta-text">
                  <b>Download APK</b>
                  <small>
                    v{release.version} · {size} · Android {ANDROID_MIN.split(' ')[0]}
                  </small>
                </span>
              </a>
            </div>

            <div className="hero-meta">
              <span>
                <b>41</b> aliens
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
            </div>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="hero-glow" />
            <div className="hero-ring r1" />
            <div className="hero-ring r2" />
            <div className="hero-ring r3" />
            <div className="omni-emblem hero-emblem">
              <div className="glass">
                <div className="hourglass" />
              </div>
            </div>
            <div className="hero-chip c1">
              <Icon name="android" size={14} /> Android APK · {size}
            </div>
            <div className="hero-chip c2">
              <Icon name="globe" size={14} /> Instant browser play
            </div>
            <div className="hero-chip c3">
              <Icon name="alien" size={14} /> 41 aliens
            </div>
          </div>
        </section>

        <section className="download-section" id="download">
          <div className="section-head">
            <span className="eyebrow">Android build</span>
            <h2>Download for Android</h2>
            <p>
              One APK, the whole game. Grab the latest build straight from GitHub Releases — the
              button always points at the newest published version.
            </p>
          </div>

          <div className="download-grid">
            <div className="download-card">
              <div className="apk-head">
                <div className="apk-badge">
                  <Icon name="android" size={30} />
                </div>
                <div className="apk-title">
                  <h3>Ben 10 Ultimate Omniverse</h3>
                  <p>Full game · no ads · no in-app purchases</p>
                </div>
                <span className="version-tag">v{release.version}</span>
              </div>

              <dl className="release-facts">
                <div>
                  <dt>Latest version</dt>
                  <dd>v{release.version}</dd>
                </div>
                <div>
                  <dt>APK file size</dt>
                  <dd>{size}</dd>
                </div>
                <div>
                  <dt>Minimum Android</dt>
                  <dd>Android {ANDROID_MIN}</dd>
                </div>
                <div>
                  <dt>Release date</dt>
                  <dd>{date}</dd>
                </div>
                <div>
                  <dt>File name</dt>
                  <dd>app-debug.apk</dd>
                </div>
                <div>
                  <dt>Signing</dt>
                  <dd>Debug-signed (sideload)</dd>
                </div>
              </dl>

              <a
                className="cta apk wide"
                href={release.downloadUrl}
                download="app-debug.apk"
                onClick={triggerDownload}
                data-testid="download-apk-section"
              >
                <span className="cta-icon">
                  <Icon name="download" size={20} />
                </span>
                <span className="cta-text">
                  <b>{status === 'preparing' ? 'Preparing download…' : 'Download APK'}</b>
                  <small>Direct from GitHub Releases · {size}</small>
                </span>
              </a>

              <div className="dl-status" role="status" aria-live="polite" ref={statusRef}>
                {status === 'idle' && (
                  <p className="dl-hint">
                    <Icon name="info" size={13} /> Works on Android phones and tablets. The download
                    is served by GitHub Releases and always resolves to the latest APK.
                  </p>
                )}
                {status === 'preparing' && (
                  <div className="dl-progress" data-testid="dl-preparing">
                    <div className="dl-progress-top">
                      <span className="spinner" /> Starting secure download…
                    </div>
                    <div className="dl-bar">
                      <i />
                    </div>
                    <p>Contacting GitHub Releases for v{release.version} ({size}).</p>
                  </div>
                )}
                {status === 'started' && (
                  <div className="dl-progress started" data-testid="dl-started">
                    <div className="dl-progress-top">
                      <Icon name="check" size={16} /> Download started
                    </div>
                    <p>
                      app-debug.apk · {size} — your browser is downloading it now. Check your
                      notifications or Downloads folder when it finishes.
                    </p>
                    <a className="dl-again" href={release.downloadUrl} download="app-debug.apk" onClick={triggerDownload}>
                      Didn’t start? Tap here to download again
                    </a>
                  </div>
                )}
                {status === 'error' && (
                  <div className="dl-progress error" data-testid="dl-error">
                    <div className="dl-progress-top">
                      <Icon name="info" size={16} /> Download could not be started automatically
                    </div>
                    <p>
                      Open the{' '}
                      <a href={release.pageUrl} target="_blank" rel="noreferrer">
                        GitHub release page
                      </a>{' '}
                      and download <b>app-debug.apk</b> from the Assets section.
                    </p>
                  </div>
                )}
              </div>

              <div className="dl-source">
                <span className={`live-dot ${live ? 'on' : ''}`} />
                {live ? 'Version, size and date are live from GitHub Releases' : 'Served from GitHub Releases'}
                <a href={release.pageUrl} target="_blank" rel="noreferrer">
                  Release page <Icon name="arrow" size={12} />
                </a>
              </div>
            </div>

            <div className="install-card" id="install">
              <h3>
                <span className="step-icon">
                  <Icon name="download" size={18} />
                </span>
                Installation instructions
              </h3>
              <ol className="install-steps">
                {STEPS.map((step, i) => (
                  <li key={step.title}>
                    <span className="step-num">{i + 1}</span>
                    <div>
                      <b>{step.title}</b>
                      <p>{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="install-note">
                <Icon name="shield" size={15} />
                <p>
                  The APK is signed with the debug key so it can be sideloaded without a store
                  account. Android may show a standard “unknown app” warning — tap{' '}
                  <b>Install anyway</b>. Prefer not to install?{' '}
                  <button type="button" className="link-btn" onClick={onPlay}>
                    Play Online
                  </button>{' '}
                  instead.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-features" id="features">
          <div className="section-head">
            <span className="eyebrow">What’s inside</span>
            <h2>Everything in one build</h2>
          </div>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <article className="feature-card" key={f.title}>
                <span className="feature-icon">
                  <Icon name={f.icon} size={20} />
                </span>
                <h4>{f.title}</h4>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="footer-brand">
          <span className="brand-mark small">
            <i />
          </span>
          <div>
            <b>Ben 10: Ultimate Omniverse</b>
            <span>Fan-made tribute · all assets procedural · no affiliated assets</span>
          </div>
        </div>
        <div className="footer-links">
          <a href="#download">Download</a>
          <a href="#install">Install guide</a>
          <a href={RELEASES_URL} target="_blank" rel="noreferrer">
            Releases
          </a>
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">
            Source
          </a>
          <a href={WEB_URL} onClick={(e) => { e.preventDefault(); onPlay(); }}>
            Play online
          </a>
        </div>
      </footer>
    </div>
  );
}
