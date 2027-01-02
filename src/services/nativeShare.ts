import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      } else {
        reject(new Error('Gagal mengonversi file video'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca video'));
    reader.readAsDataURL(blob);
  });
}

function triggerWebDownload(blobOrDataUrl: Blob | string, fileName: string): void {
  const url =
    typeof blobOrDataUrl === 'string' ? blobOrDataUrl : URL.createObjectURL(blobOrDataUrl);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (typeof blobOrDataUrl !== 'string') {
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

async function ensurePublicStoragePermission(): Promise<void> {
  try {
    const status = await Filesystem.checkPermissions();
    if (status.publicStorage !== 'granted') {
      await Filesystem.requestPermissions();
    }
  } catch {
    // Some Android 11+ builds don't expose publicStorage runtime prompt; safe to continue
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback (works inside restricted Android WebViews)
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

async function cleanupOldShareCache(keepFileName: string): Promise<void> {
  try {
    const list = await Filesystem.readdir({ path: '', directory: Directory.Cache });
    const mediaFiles = list.files
      .filter(
        (f) =>
          f.name !== keepFileName &&
          /^reel-quran-.*\.(mp4|webm|jpg|png)$/i.test(f.name)
      )
      .sort((a, b) => Number(b.mtime ?? 0) - Number(a.mtime ?? 0));
    // Keep the 3 newest cached share files so Android apps finish reading asynchronously
    const stale = mediaFiles.slice(3);
    for (const f of stale) {
      await Filesystem.deleteFile({ path: f.name, directory: Directory.Cache }).catch(() => {});
    }
  } catch {
    // Best-effort cache cleanup; never block sharing
  }
}

export type ShareOutcome = 'native-shared' | 'web-shared' | 'cancelled' | 'fallback-download';

export async function shareVideoFile(params: {
  blob: Blob;
  fileName: string;
  mimeType: string;
  caption: string;
  shareTitle?: string;
}): Promise<ShareOutcome> {
  const { blob, fileName, mimeType, caption, shareTitle } = params;
  const resolvedTitle = (shareTitle || 'Reel Quran').replace(/[\r\n]+/g, ' ').trim();

  // 1. Inside Capacitor Android APK: write to cache directory and open native Android Share Sheet
  // so Reels, TikTok, YouTube Shorts, and WhatsApp receive the real video file.
  if (Capacitor.isNativePlatform()) {
    try {
      const base64Data = await blobToBase64(blob);
      const saved = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache,
      });

      void cleanupOldShareCache(fileName);

      await Share.share({
        title: resolvedTitle,
        text: caption,
        files: [saved.uri],
        dialogTitle: 'Bagikan Video Reel Quran',
      });
      return 'native-shared';
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('cancel')) return 'cancelled';
      // Fall through to web share / download
    }
  }

  // 2. Mobile browsers supporting Web Share API with files
  try {
    const file = new File([blob], fileName, { type: mimeType });
    if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: resolvedTitle,
        text: caption,
        files: [file],
      });
      return 'web-shared';
    }
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') {
      return 'cancelled';
    }
  }

  // 3. Fallback: save directly to device
  return 'fallback-download';
}

export interface SaveFileResult {
  ok: boolean;
  method: 'gallery' | 'documents' | 'share-fallback' | 'web-download' | 'cancelled' | 'error';
  message: string;
}

export async function saveVideoToDevice(params: {
  blob: Blob;
  fileName: string;
  mimeType: string;
  caption?: string;
}): Promise<SaveFileResult> {
  const { blob, fileName, caption } = params;

  if (Capacitor.isNativePlatform()) {
    let base64Data = '';
    try {
      base64Data = await blobToBase64(blob);
    } catch {
      return { ok: false, method: 'error', message: 'Gagal membaca data video.' };
    }

    // 1. Primary on Android: Movies/ReelQuran/<fileName> so video appears in Galeri / Google Photos
    try {
      await ensurePublicStoragePermission();
      await Filesystem.writeFile({
        path: `Movies/ReelQuran/${fileName}`,
        data: base64Data,
        directory: Directory.ExternalStorage,
        recursive: true,
      });
      return {
        ok: true,
        method: 'gallery',
        message: `Tersimpan di Galeri (Movies/ReelQuran/${fileName})`,
      };
    } catch {
      // Fall through to scoped-storage-friendly Documents folder
    }

    // 2. Fallback on Android 11–16 strict scoped storage: Documents/ReelQuran/<fileName>
    try {
      await Filesystem.writeFile({
        path: `ReelQuran/${fileName}`,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });
      return {
        ok: true,
        method: 'documents',
        message: `Tersimpan di File Saya → Dokumen → ReelQuran/${fileName}`,
      };
    } catch {
      // 3. Final fallback: write to Cache and open native Share Sheet so user can Save to Gallery / Files
      try {
        const cached = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });
        await Share.share({
          title: fileName,
          text: caption || 'Simpan video Reel Quran',
          files: [cached.uri],
          dialogTitle: 'Simpan Video ke Galeri / File',
        });
        return {
          ok: true,
          method: 'share-fallback',
          message: 'Pilih aplikasi Galeri/File untuk menyimpan video.',
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (msg.includes('cancel')) {
          return { ok: false, method: 'cancelled', message: 'Penyimpanan dibatalkan.' };
        }
        return {
          ok: false,
          method: 'error',
          message: 'Gagal menyimpan video di perangkat.',
        };
      }
    }
  }

  // Standard web browser download
  triggerWebDownload(blob, fileName);
  return {
    ok: true,
    method: 'web-download',
    message: `Video diunduh sebagai ${fileName}`,
  };
}

export async function saveImageDataUrlToDevice(params: {
  dataUrl: string;
  fileName: string;
}): Promise<SaveFileResult> {
  const { dataUrl, fileName } = params;

  if (Capacitor.isNativePlatform()) {
    const commaIdx = dataUrl.indexOf(',');
    const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;

    // 1. Primary on Android: Pictures/ReelQuran/<fileName> so cover appears directly in Galeri
    try {
      await ensurePublicStoragePermission();
      await Filesystem.writeFile({
        path: `Pictures/ReelQuran/${fileName}`,
        data: base64Data,
        directory: Directory.ExternalStorage,
        recursive: true,
      });
      return {
        ok: true,
        method: 'gallery',
        message: `Sampul tersimpan di Galeri (Pictures/ReelQuran/${fileName})`,
      };
    } catch {
      // Fall through to Documents
    }

    // 2. Fallback: Documents/ReelQuran/<fileName>
    try {
      await Filesystem.writeFile({
        path: `ReelQuran/${fileName}`,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });
      return {
        ok: true,
        method: 'documents',
        message: `Sampul tersimpan di Dokumen/ReelQuran/${fileName}`,
      };
    } catch {
      try {
        const cached = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });
        await Share.share({
          title: fileName,
          files: [cached.uri],
          dialogTitle: 'Simpan Sampul Reel Quran',
        });
        return {
          ok: true,
          method: 'share-fallback',
          message: 'Pilih Galeri/File untuk menyimpan sampul.',
        };
      } catch {
        return { ok: false, method: 'error', message: 'Gagal menyimpan gambar sampul.' };
      }
    }
  }

  triggerWebDownload(dataUrl, fileName);
  return { ok: true, method: 'web-download', message: 'Gambar sampul tersimpan' };
}
