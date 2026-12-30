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

export type ShareOutcome = 'native-shared' | 'web-shared' | 'cancelled' | 'fallback-download';

export async function shareVideoFile(params: {
  blob: Blob;
  fileName: string;
  mimeType: string;
  caption: string;
}): Promise<ShareOutcome> {
  const { blob, fileName, mimeType, caption } = params;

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

      await Share.share({
        title: 'Reel Quran',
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
        title: 'Reel Quran',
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

  // 3. Fallback: download directly so user can upload to Reels/TikTok/Shorts/WhatsApp manually
  return 'fallback-download';
}
