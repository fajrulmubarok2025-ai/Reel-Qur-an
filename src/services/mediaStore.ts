import type { RenderHistoryItem } from '../types/quran';

const DB_NAME = 'reelquran-media-v1';
const DB_VERSION = 1;

const STORE_AUDIO = 'audio';
const STORE_HISTORY = 'history';
const STORE_VIDEOS = 'videos';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      dbPromise = null;
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO);
      }
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        db.createObjectStore(STORE_VIDEOS);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => {
        dbPromise = null;
      };
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Gagal membuka penyimpanan lokal'));
    };
  });
  return dbPromise;
}

function makeAudioKey(reciterId: string, globalAyahNumber: number): string {
  return `${reciterId}:${globalAyahNumber}`;
}

export async function getCachedAudioBlob(
  reciterId: string,
  globalAyahNumber: number
): Promise<Blob | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(makeAudioKey(reciterId, globalAyahNumber));
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function putCachedAudioBlob(
  reciterId: string,
  globalAyahNumber: number,
  blob: Blob
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).put(blob, makeAudioKey(reciterId, globalAyahNumber));
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveRenderHistoryItem(
  item: RenderHistoryItem,
  videoBlob?: Blob
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_HISTORY, STORE_VIDEOS], 'readwrite');
      tx.objectStore(STORE_HISTORY).put(item);
      if (videoBlob) {
        tx.objectStore(STORE_VIDEOS).put(videoBlob, item.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore quota errors
  }
}

export async function listRenderHistory(): Promise<RenderHistoryItem[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_HISTORY, 'readonly');
      const req = tx.objectStore(STORE_HISTORY).getAll();
      req.onsuccess = () => {
        const items = (Array.isArray(req.result) ? req.result : []) as RenderHistoryItem[];
        items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        resolve(items);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function getRenderVideoBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).get(id);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function updateRenderHistoryUploadedPlatforms(
  id: string,
  platforms: string[]
): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      const store = tx.objectStore(STORE_HISTORY);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        if (getReq.result) {
          store.put({
            ...getReq.result,
            uploadedPlatforms: platforms,
          });
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export async function deleteRenderHistoryItem(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_HISTORY, STORE_VIDEOS], 'readwrite');
      tx.objectStore(STORE_HISTORY).delete(id);
      tx.objectStore(STORE_VIDEOS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export async function getMediaCacheStats(): Promise<{
  audioCount: number;
  audioMB: number;
  videoCount: number;
  videoMB: number;
}> {
  try {
    const db = await openDB();
    const audioStats = await new Promise<{ count: number; bytes: number }>((resolve) => {
      let count = 0;
      let bytes = 0;
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          count += 1;
          if (cursor.value instanceof Blob) bytes += cursor.value.size;
          cursor.continue();
        } else {
          resolve({ count, bytes });
        }
      };
      req.onerror = () => resolve({ count: 0, bytes: 0 });
    });

    const videoStats = await new Promise<{ count: number; bytes: number }>((resolve) => {
      let count = 0;
      let bytes = 0;
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          count += 1;
          if (cursor.value instanceof Blob) bytes += cursor.value.size;
          cursor.continue();
        } else {
          resolve({ count, bytes });
        }
      };
      req.onerror = () => resolve({ count: 0, bytes: 0 });
    });

    return {
      audioCount: audioStats.count,
      audioMB: Math.round((audioStats.bytes / (1024 * 1024)) * 10) / 10,
      videoCount: videoStats.count,
      videoMB: Math.round((videoStats.bytes / (1024 * 1024)) * 10) / 10,
    };
  } catch {
    return { audioCount: 0, audioMB: 0, videoCount: 0, videoMB: 0 };
  }
}

export async function clearAudioCache(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export async function clearVideoHistory(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_HISTORY, STORE_VIDEOS], 'readwrite');
      tx.objectStore(STORE_HISTORY).clear();
      tx.objectStore(STORE_VIDEOS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}
