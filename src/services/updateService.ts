import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import type { UpdateInfo } from '../types/quran';

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
export const APP_VERSION_CODE: number =
  typeof __APP_VERSION_CODE__ !== 'undefined' ? __APP_VERSION_CODE__ : 10001;

export function normalizeGithubRepo(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/github\.com\/([^/\s]+\/[^/\s#?]+)/i);
  const cleaned = (match ? match[1] : trimmed).replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(cleaned)) {
    return cleaned;
  }
  return '';
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

function parseTagVersion(tag: string): { version: string; versionCode: number } {
  // Supports tags like "v1.2.0-b10012" or "v1.2.0"
  const buildMatch = tag.match(/-b(\d+)/i);
  const versionCode = buildMatch ? parseInt(buildMatch[1], 10) : 0;
  const version = tag.replace(/^v/i, '').split('-')[0] || APP_VERSION;
  return { version, versionCode };
}

interface GithubReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  assets?: Array<{
    name: string;
    browser_download_url: string;
  }>;
}

interface ManifestVersionPayload {
  version?: string;
  versionCode?: number;
  releaseDate?: string;
  apkUrl?: string;
  releaseNotes?: string[];
}

export async function checkForAppUpdate(githubRepoInput: string): Promise<UpdateInfo> {
  const nowIso = new Date().toISOString();
  const repo = normalizeGithubRepo(githubRepoInput);

  if (repo) {
    try {
      const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
      const res = await fetch(apiUrl, {
        headers: { Accept: 'application/vnd.github+json' },
      });

      if (!res.ok) {
        if (res.status === 404) {
          return {
            available: false,
            latestVersion: APP_VERSION,
            latestVersionCode: APP_VERSION_CODE,
            currentVersion: APP_VERSION,
            currentVersionCode: APP_VERSION_CODE,
            apkUrl: `https://github.com/${repo}/releases/latest/download/ReelQuran.apk`,
            releaseUrl: `https://github.com/${repo}/releases`,
            releaseNotes: 'Belum ada rilis APK di repository GitHub ini. Jalankan GitHub Actions terlebih dahulu.',
            publishedAt: null,
            source: 'github',
            checkedAt: nowIso,
          };
        }
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as GithubReleasePayload;
      const tag = data.tag_name ?? '';
      const parsed = parseTagVersion(tag);
      const apkAsset =
        data.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'))?.browser_download_url ??
        `https://github.com/${repo}/releases/latest/download/ReelQuran.apk`;

      const isNewer =
        (parsed.versionCode > 0 && parsed.versionCode > APP_VERSION_CODE) ||
        compareSemver(parsed.version, APP_VERSION) > 0;

      return {
        available: isNewer,
        latestVersion: parsed.version,
        latestVersionCode: parsed.versionCode || APP_VERSION_CODE,
        currentVersion: APP_VERSION,
        currentVersionCode: APP_VERSION_CODE,
        apkUrl: apkAsset,
        releaseUrl: data.html_url ?? `https://github.com/${repo}/releases/latest`,
        releaseNotes: (data.body ?? 'Pembaruan Reel Quran tersedia. Instal langsung di atas versi lama tanpa uninstall.').slice(0, 600),
        publishedAt: data.published_at ?? null,
        source: 'github',
        checkedAt: nowIso,
      };
    } catch {
      return {
        available: false,
        latestVersion: APP_VERSION,
        latestVersionCode: APP_VERSION_CODE,
        currentVersion: APP_VERSION,
        currentVersionCode: APP_VERSION_CODE,
        apkUrl: `https://github.com/${repo}/releases/latest/download/ReelQuran.apk`,
        releaseUrl: `https://github.com/${repo}/releases`,
        releaseNotes: '',
        publishedAt: null,
        source: 'github',
        checkedAt: nowIso,
        error: 'Gagal terhubung ke GitHub Releases. Periksa nama repository dan koneksi internet.',
      };
    }
  }

  // Fallback: check local/hosted /version.json manifest
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Manifest unavailable');
    const data = (await res.json()) as ManifestVersionPayload;
    const latestVersion = data.version ?? APP_VERSION;
    const latestCode = Number(data.versionCode ?? APP_VERSION_CODE);
    const isNewer = latestCode > APP_VERSION_CODE || compareSemver(latestVersion, APP_VERSION) > 0;

    return {
      available: isNewer,
      latestVersion,
      latestVersionCode: latestCode,
      currentVersion: APP_VERSION,
      currentVersionCode: APP_VERSION_CODE,
      apkUrl: data.apkUrl ?? '',
      releaseUrl: '',
      releaseNotes: Array.isArray(data.releaseNotes) ? data.releaseNotes.join('\n') : '',
      publishedAt: data.releaseDate ?? null,
      source: 'manifest',
      checkedAt: nowIso,
    };
  } catch {
    return {
      available: false,
      latestVersion: APP_VERSION,
      latestVersionCode: APP_VERSION_CODE,
      currentVersion: APP_VERSION,
      currentVersionCode: APP_VERSION_CODE,
      apkUrl: '',
      releaseUrl: '',
      releaseNotes: '',
      publishedAt: null,
      source: 'manifest',
      checkedAt: nowIso,
      error: 'Tidak dapat memeriksa pembaruan saat offline.',
    };
  }
}

export async function openExternalDownload(url: string): Promise<void> {
  if (!url) return;
  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({ url });
      return;
    } catch {
      // Fallback below
    }
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
