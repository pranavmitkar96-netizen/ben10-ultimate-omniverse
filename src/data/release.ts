/**
 * Release metadata for the website's Android download section.
 *
 * The download URL always points at GitHub's `releases/latest/download/...`
 * alias, so it keeps working when a new APK release is published — no site
 * redeploy required. The version, size and date are refreshed from the public
 * Releases API and fall back to the values baked in at build time.
 */

export const REPO = 'pranavmitkar96-netizen/ben10-ultimate-omniverse';
export const APK_ASSET = 'app-debug.apk';

/** Stable alias that always resolves to the newest published APK. */
export const APK_LATEST_URL = `https://github.com/${REPO}/releases/latest/download/${APK_ASSET}`;
export const RELEASES_URL = `https://github.com/${REPO}/releases`;
export const RELEASES_LATEST_PAGE = `https://github.com/${REPO}/releases/latest`;
export const SOURCE_URL = `https://github.com/${REPO}`;
export const WEB_URL = 'https://pranavmitkar96-netizen.github.io/ben10-ultimate-omniverse/';

/** Mirrors `minSdkVersion` in android/variables.gradle. */
export const ANDROID_MIN = '5.1+ (API 22)';
export const ANDROID_TARGET = '14 (API 34)';

export interface ReleaseInfo {
  version: string;
  sizeBytes: number;
  publishedAt: string;
  downloadUrl: string;
  pageUrl: string;
}

/** Known-good values for the v1.0.0 release; used if the API is unreachable. */
export const FALLBACK_RELEASE: ReleaseInfo = {
  version: '1.0.0',
  sizeBytes: 4057622,
  publishedAt: '2026-12-16T11:14:26Z',
  downloadUrl: APK_LATEST_URL,
  pageUrl: RELEASES_LATEST_PAGE,
};

const API_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
const CACHE_KEY = 'ben10-omniverse-release-cache-v1';
const CACHE_TTL = 10 * 60 * 1000;

interface GithubAsset {
  name?: string;
  size?: number;
}

interface GithubRelease {
  tag_name?: string;
  html_url?: string;
  published_at?: string;
  assets?: GithubAsset[];
}

function readCache(): ReleaseInfo | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; release: ReleaseInfo };
    if (!parsed?.release?.downloadUrl || Date.now() - parsed.at > CACHE_TTL) return null;
    return { ...parsed.release, downloadUrl: APK_LATEST_URL };
  } catch {
    return null;
  }
}

function writeCache(release: ReleaseInfo) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), release }));
  } catch {
    /* private mode / storage full — not important */
  }
}

function normalize(data: GithubRelease): ReleaseInfo | null {
  const assets = Array.isArray(data.assets) ? data.assets : [];
  const apk = assets.find((a) => a?.name === APK_ASSET) ?? assets.find((a) => a?.name?.endsWith('.apk'));
  if (!apk) return null;
  const version = String(data.tag_name ?? '').replace(/^v/i, '').trim();
  if (!version) return null;
  return {
    version,
    sizeBytes: Number(apk.size) > 0 ? Number(apk.size) : FALLBACK_RELEASE.sizeBytes,
    publishedAt: data.published_at ?? FALLBACK_RELEASE.publishedAt,
    // Always the `latest` alias, never the version-pinned asset URL.
    downloadUrl: APK_LATEST_URL,
    pageUrl: data.html_url ?? RELEASES_LATEST_PAGE,
  };
}

export async function fetchLatestRelease(signal?: AbortSignal): Promise<ReleaseInfo> {
  const cached = readCache();
  if (cached) return cached;
  const res = await fetch(API_URL, {
    signal,
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const release = normalize((await res.json()) as GithubRelease);
  if (!release) throw new Error('Latest release has no APK asset');
  writeCache(release);
  return release;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function formatReleaseDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
