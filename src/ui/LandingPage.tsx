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
          <a href="#gallery">Screenshots</a>
          <a href="#about">About</a>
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

        <section className="landing-gallery" id="gallery">
          <div className="section-head">
            <span className="eyebrow">From the game</span>
            <h2>Game screenshots</h2>
            <p>
              Screenshots below are captured from the live game. Play it online to see the Omnitrix,
              the open world and the aliens in action yourself.
            </p>
          </div>
          <div className="gallery-grid">
            <article className="gallery-card">
              <div className="gallery-placeholder" aria-hidden="true">
                <Icon name="globe" size={34} />
                <span>Open world</span>
              </div>
              <div className="gallery-caption">
                <b>Open-world regions</b>
                <p>Bellwood, Iron Ridge, Rust Desert, Mirror Lake, the Forge of Creation and more.</p>
              </div>
            </article>
            <article className="gallery-card">
              <div className="gallery-placeholder" aria-hidden="true">
                <Icon name="alien" size={34} />
                <span>Omnitrix</span>
              </div>
              <div className="gallery-caption">
                <b>41 playable aliens</b>
                <p>Transform with the animated Omnitrix wheel and per-alien abilities.</p>
              </div>
            </article>
            <article className="gallery-card">
              <div className="gallery-placeholder" aria-hidden="true">
                <Icon name="mission" size={34} />
                <span>Missions</span>
              </div>
              <div className="gallery-caption">
                <b>Story campaign</b>
                <p>24 missions across 8 chapters with bosses, checkpoints and side contracts.</p>
              </div>
            </article>
            <div className="gallery-cta">
              <p>
                Want more?{' '}
                <button type="button" className="link-btn" onClick={onPlay}>
                  Play Online
                </button>{' '}
                and see every region, alien and mission in the browser.
              </p>
            </div>
          </div>
        </section>

        <section className="landing-about" id="about">
          <div className="section-head">
            <span className="eyebrow">About the game</span>
            <h2>Ben 10: Ultimate Omniverse</h2>
          </div>
          <div className="about-grid">
            <div className="about-copy">
              <p>
                Ben 10: Ultimate Omniverse is a free, open-world 3D action game built entirely in
                code with Three.js, React and TypeScript. Explore Bellwood and beyond, transform into
                all 41 aliens from the Original Series, Alien Force / Ultimate Alien and Omniverse,
                and fight through a 24-mission story across 8 chapters.
              </p>
              <p>
                Every model, texture, effect and sound is generated procedurally — there are no
                downloaded assets, no ads and no accounts. Play it instantly in your browser, or
                install the Android APK and play offline wherever you go.
              </p>
              <ul className="about-facts">
                <li>
                  <Icon name="alien" size={16} />
                  <span>41 playable aliens</span>
                </li>
                <li>
                  <Icon name="mission" size={16} />
                  <span>24 story missions · 8 chapters</span>
                </li>
                <li>
                  <Icon name="globe" size={16} />
                  <span>8 open regions to explore</span>
                </li>
                <li>
                  <Icon name="trophy" size={16} />
                  <span>16 achievements to unlock</span>
                </li>
                <li>
                  <Icon name="save" size={16} />
                  <span>Save / load your progress</span>
                </li>
                <li>
                  <Icon name="package" size={16} />
                  <span>Fully offline · no in-app purchases</span>
                </li>
              </ul>
              <div className="about-note">
                <Icon name="shield" size={16} />
                <span>
                  Fan-made tribute project. All assets are procedural; this game is not affiliated
                  with or endorsed by any official Ben 10 rights holder.
                </span>
              </div>
            </div>
            <div className="about-art" aria-hidden="true">
              <div className="about-glow" />
              <div className="omni-emblem about-emblem">
                <div className="glass">
                  <div className="hourglass" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-requirements" id="requirements">
          <div className="section-head">
            <span className="eyebrow">System requirements</span>
            <h2>What you need to play</h2>
          </div>
          <div className="req-grid">
            <div className="req-card">
              <h3><Icon name="globe" size={20} /> Play Online (browser)</h3>
              <dl className="req-list">
                <div>
                  <dt>Browser</dt>
                  <dd>Chrome, Firefox, Safari or Edge with WebGL2</dd>
                </div>
                <div>
                  <dt>Desktop</dt>
                  <dd>Windows, macOS or Linux · keyboard + mouse</dd>
                </div>
                <div>
                  <dt>Mobile</dt>
                  <dd>Android 7+ or iOS 13+ · Chrome / Safari · touch controls</dd>
                </div>
                <div>
                  <dt>Connection</dt>
                  <dd>Internet to load · offline play after the bundle is cached</dd>
                </div>
              </dl>
            </div>
            <div className="req-card">
              <h3><Icon name="android" size={20} /> Download APK (Android)</h3>
              <dl className="req-list">
                <div>
                  <dt>Android version</dt>
                  <dd>5.1+ (API 22) and up</dd>
                </div>
                <dt>Architecture</dt>
                  <dd>ARM64 (most modern phones)</dd>
                <div>
                  <dt>Storage</dt>
                  <dd>~4 MB download · ~15 MB installed</dd>
                </div>
                <div>
                  <dt>RAM</dt>
                  <dd>2 GB recommended (Medium quality targets 30 FPS on 6 GB phones)</dd>
                </div>
                <div>
                  <dt>Permissions</dt>
                  <dd>Install from unknown apps (sideload); no other special permissions</dd>
                </div>
                <div>
                  <dt>Connection</dt>
                  <dd>None — the APK runs fully offline</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="landing-faq" id="faq">
          <div className="section-head">
            <span className="eyebrow">Questions</span>
            <h2>Frequently asked questions</h2>
          </div>
          <div className="faq-list">
            {[
              {
                q: 'How do I download the APK?',
                a: 'Tap the <b>Download APK</b> button anywhere on this page. The file app-debug.apk downloads straight from GitHub Releases and always resolves to the latest published version.',
              },
              {
                q: 'How do I install the game on Android?',
                a: 'Open the downloaded app-debug.apk from your Downloads or the notification bar. If Android asks, allow your browser or file manager to install unknown apps, then tap Install.',
              },
              {
                q: 'Does the game work offline?',
                a: 'Yes. Both the browser version (after loading) and the APK run fully offline — no internet, no ads and no account needed.',
              },
              {
                q: 'Which Android versions are supported?',
                a: 'Android 5.1+ (API 22). The APK installs over itself and keeps your saves when you update to a newer release.',
              },
              {
                q: 'Can I play without installing anything?',
                a: 'Yes — tap <b>Play Online</b> to run the full 3D game directly in your browser on desktop or mobile.',
              },
              {
                q: 'How can I report a bug or give feedback?',
                a: 'Use the contact form below, or open an issue on the GitHub repository linked in the footer.',
              },
            ].map((item, i) => (
              <details className="faq-item" key={i}>
                <summary>
                  <span className="faq-q">{item.q}</span>
                  <Icon name="arrow" size={14} className="faq-arrow" />
                </summary>
                <div className="faq-a" dangerouslySetInnerHTML={{ __html: item.a }} />
              </details>
            ))}
          </div>
        </section>

        <section className="landing-contact" id="contact">
          <div className="section-head">
            <span className="eyebrow">Get in touch</span>
            <h2>Bug report &amp; feedback</h2>
          </div>
          <div className="contact-grid">
            <form className="contact-form" onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
              const honeypot = data.website;
              if (honeypot) {
                // Spam trap filled — silently ignore.
                return;
              }
              const subject = encodeURIComponent(
                `[Ben 10 Website] ${data.subject || 'Feedback'}`
              );
              const body = encodeURIComponent(
                `From: ${data.name || 'Anonymous'}\n` +
                  `Email: ${data.email || '—'}\n\n` +
                  data.message || ''
              );
              const to = encodeURIComponent('pranavmitkar98@gmail.com');
              window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
            }}>
              <label>
                <span>Name</span>
                <input name="name" type="text" required />
              </label>
              <label>
                <span>Email</span>
                <input name="email" type="email" required />
              </label>
              <label className="contact-subject">
                <span>Subject</span>
                <input name="subject" type="text" />
              </label>
              <label>
                <span>Message</span>
                <textarea name="message" rows={5} required />
              </label>
              {/* Spam honeypot — hidden from humans. */}
              <label style={{ position: 'absolute', left: '-9999px', opacity: 0 }}>
                <span>Leave this field empty</span>
                <input name="website" type="text" />
              </label>
              <button className="cta primary wide" type="submit">
                <Icon name="mail" size={18} />
                Send feedback
              </button>
              <p className="contact-note">
                No personal information is stored. Your message opens in your default email app.
              </p>
            </form>
            <div className="contact-alt">
              <h3>Other ways to reach us</h3>
              <ul className="contact-links">
                <li>
                  <Icon name="globe" size={16} />
                  <a href={SOURCE_URL} target="_blank" rel="noreferrer">
                    GitHub source code
                  </a>
                </li>
                <li>
                  <Icon name="trophy" size={16} />
                  <a href={RELEASES_URL} target="_blank" rel="noreferrer">
                    Releases &amp; version history
                  </a>
                </li>
                <li>
                  <Icon name="info" size={16} />
                  <a href={WEB_URL}>
                    Play the game online
                  </a>
                </li>
              </ul>
            </div>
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
          <a href="#gallery">Screenshots</a>
          <a href="#about">About</a>
          <a href="#faq">FAQ</a>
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
