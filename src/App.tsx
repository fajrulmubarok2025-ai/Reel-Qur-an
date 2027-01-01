import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  Bell,
  Compass,
  Download,
  Film,
  History,
  Moon,
  Settings,
  Sun,
  WifiOff,
} from 'lucide-react';
import { BatchRenderModal } from './components/BatchRenderModal';
import { CarouselModal } from './components/CarouselModal';
import { HistoryView } from './components/HistoryView';
import { RenderModal } from './components/RenderModal';
import { SettingsView } from './components/SettingsView';
import { StudioView } from './components/StudioView';
import { TemaSuggestionsView } from './components/TemaSuggestionsView';
import {
  CURATED_REELS,
  getCuratedMoodForAyah,
  getDailyCuratedAyah,
  type CuratedReelGroup,
} from './data/curatedReels';
import { getReciterById } from './data/reciters';
import { getSurahMeta } from './data/surahs';
import { getAyahThemeRecommendation } from './data/templates';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { buildAutoCaption } from './services/captionBuilder';
import {
  deleteRenderHistoryItem,
  listRenderHistory,
  saveRenderHistoryItem,
  updateRenderHistoryUploadedPlatforms,
} from './services/mediaStore';
import { fetchShortHikmahSummary, fetchSurahReels } from './services/quranApi';
import {
  getAyahKey,
  loadBookmarks,
  loadSettings,
  loadStudioDraft,
  loadUsedAyahKeys,
  loadWeeklySchedule,
  reelAyahToBookmark,
  saveBookmarks,
  saveSettings,
  saveStudioDraft,
  saveUsedAyahKeys,
  saveWeeklySchedule,
} from './services/storage';
import {
  APP_CERT_SHA256,
  APP_SIGNING_MODE,
  APP_VERSION,
  APP_VERSION_CODE,
  checkForAppUpdate,
  formatApkSize,
  getSigningCompatibility,
  openExternalDownload,
} from './services/updateService';
import {
  renderReelVideo,
  type RenderProgress,
  type RenderResult,
} from './services/videoRenderer';
import type {
  AmbientSoundId,
  AppSettings,
  BookmarkedAyah,
  ReelAyah,
  RenderHistoryItem,
  ScheduledContentItem,
  SocialPlatformId,
  StudioConfig,
  TabId,
  UpdateInfo,
  VideoTemplateId,
} from './types/quran';

export default function App() {
  const isOnline = useOnlineStatus();

  const [tab, setTab] = useState<TabId>('studio');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [config, setConfig] = useState<StudioConfig>(() => loadStudioDraft(loadSettings()));

  const [surahAyahs, setSurahAyahs] = useState<ReelAyah[]>([]);
  const [loadingAyahs, setLoadingAyahs] = useState(false);
  const [ayahsError, setAyahsError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [historyItems, setHistoryItems] = useState<RenderHistoryItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkedAyah[]>(() => loadBookmarks());
  const [usedAyahList, setUsedAyahList] = useState<string[]>(() => loadUsedAyahKeys());
  const [weeklySchedule, setWeeklySchedule] = useState<ScheduledContentItem[]>(() =>
    loadWeeklySchedule()
  );
  const [customQueue, setCustomQueue] = useState<ReelAyah[] | null>(null);
  const [carouselOpen, setCarouselOpen] = useState(false);
  const [batchGroups, setBatchGroups] = useState<CuratedReelGroup[] | null>(null);
  const [dailyReminderCard, setDailyReminderCard] = useState<ReelAyah | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [dismissUpdateBanner, setDismissUpdateBanner] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Video render modal state
  const [renderOpen, setRenderOpen] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState<RenderProgress | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderResult, setRenderResult] = useState<RenderResult | null>(null);
  const renderAbortRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Hide mobile bottom nav while typing in text/numeric inputs so soft keyboard leaves full room
  useEffect(() => {
    let blurTimer: number | null = null;
    const isTextEditable = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.tagName === 'TEXTAREA') return true;
      if (el.tagName === 'INPUT') {
        const type = (el as HTMLInputElement).type.toLowerCase();
        return !['checkbox', 'radio', 'range', 'file', 'button', 'submit', 'color'].includes(type);
      }
      return false;
    };
    const handleFocusIn = (e: FocusEvent) => {
      if (blurTimer) {
        window.clearTimeout(blurTimer);
        blurTimer = null;
      }
      if (isTextEditable(e.target)) setIsKeyboardOpen(true);
    };
    const handleFocusOut = () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (!isTextEditable(document.activeElement)) setIsKeyboardOpen(false);
      }, 120);
    };
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const updateConfig = useCallback((patch: Partial<StudioConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      saveStudioDraft(next);
      return next;
    });
  }, []);

  const usedAyahKeys = useMemo(() => new Set(usedAyahList), [usedAyahList]);

  // Load render history from IndexedDB and ensure existing history ayahs are locked as used
  const refreshHistory = useCallback(() => {
    listRenderHistory()
      .then((items) => {
        setHistoryItems(items);
        if (items.length > 0) {
          setUsedAyahList((prev) => {
            const next = new Set(prev);
            let changed = false;
            for (const item of items) {
              const start = Math.max(1, item.startAyah);
              const end = Math.max(start, item.endAyah);
              if (end - start <= 20) {
                for (let n = start; n <= end; n++) {
                  const key = getAyahKey(item.surahNumber, n);
                  if (!next.has(key)) {
                    next.add(key);
                    changed = true;
                  }
                }
              }
            }
            if (!changed) return prev;
            const arr = Array.from(next);
            saveUsedAyahKeys(arr);
            return arr;
          });
        }
      })
      .catch(() => {});
  }, []);

  const markAyahsAsUsed = useCallback((list: ReelAyah[]) => {
    if (list.length === 0) return;
    setUsedAyahList((prev) => {
      const next = new Set(prev);
      for (const a of list) {
        next.add(getAyahKey(a.surahNumber, a.ayahNumber));
      }
      const arr = Array.from(next);
      saveUsedAyahKeys(arr);
      return arr;
    });
  }, []);

  const handleUnlockUsedAyah = useCallback(
    (key: string) => {
      setUsedAyahList((prev) => {
        const next = prev.filter((k) => k !== key);
        saveUsedAyahKeys(next);
        return next;
      });
      notify('Kunci dibuka — ayat ini dapat dibuat video kembali');
    },
    [notify]
  );

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  // Sync theme & Android StatusBar
  useEffect(() => {
    const isDark = settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#042624' : '#F6F4EF');
    }

    if (Capacitor.isNativePlatform()) {
      StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
      StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: isDark ? '#042624' : '#F6F4EF' }).catch(() => {});
    }
  }, [settings.theme]);

  // Silent background check for APK updates when repo configured
  useEffect(() => {
    if (!settings.githubRepo || !isOnline) return;
    const timer = window.setTimeout(() => {
      checkForAppUpdate(settings.githubRepo)
        .then(setUpdateInfo)
        .catch(() => {});
    }, 1800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.githubRepo, isOnline]);

  // Fetch active surah ayahs (with instant curated fallback so first load is immediate!)
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const curatedMatches = CURATED_REELS.filter(
      (a) => a.surahNumber === config.surahNumber
    );
    if (curatedMatches.length > 0) {
      setSurahAyahs((prev) =>
        prev.length > 0 && prev[0].surahNumber === config.surahNumber ? prev : curatedMatches
      );
    }

    setLoadingAyahs(curatedMatches.length === 0);
    setAyahsError(null);

    fetchSurahReels(config.surahNumber, { signal: controller.signal })
      .then(({ ayahs }) => {
        if (!cancelled) {
          setSurahAyahs(ayahs);
          setLoadingAyahs(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadingAyahs(false);
          if (curatedMatches.length === 0) {
            setAyahsError(
              err instanceof Error
                ? err.message
                : 'Tidak dapat memuat ayat. Periksa koneksi internet untuk mengambil ayat baru.'
            );
          }
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [config.surahNumber, reloadNonce]);

  // Daily content creation reminder check (local, offline-ready)
  useEffect(() => {
    if (!settings.dailyReminderEnabled) {
      setDailyReminderCard(null);
      return;
    }
    const checkReminder = () => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      if (settings.lastReminderDate === today) return;
      const [rh, rm] = (settings.dailyReminderTime || '06:00').split(':').map(Number);
      const targetMin = (rh || 6) * 60 + (rm || 0);
      const currentMin = now.getHours() * 60 + now.getMinutes();
      if (currentMin >= targetMin) {
        const daily = getDailyCuratedAyah(now, usedAyahKeys);
        setDailyReminderCard(daily);
        updateSettings({ lastReminderDate: today });
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification('Waktunya buat konten Reel Quran', {
              body: `Saran hari ini: QS. ${daily.surahNameLatin} ${daily.surahNumber}:${daily.ayahNumber}`,
            });
          } catch {
            // Ignore notification errors in restricted WebViews
          }
        }
      }
    };
    checkReminder();
    const id = window.setInterval(checkReminder, 30_000);
    return () => window.clearInterval(id);
  }, [
    settings.dailyReminderEnabled,
    settings.dailyReminderTime,
    settings.lastReminderDate,
    updateSettings,
    usedAyahKeys,
  ]);

  const handleToggleBookmark = useCallback(
    (ayah: ReelAyah) => {
      const targetId = `${ayah.surahNumber}:${ayah.ayahNumber}`;
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.id === targetId);
        const next = exists
          ? prev.filter((b) => b.id !== targetId)
          : [reelAyahToBookmark(ayah), ...prev];
        saveBookmarks(next);
        notify(
          exists
            ? `Dihapus dari favorit: ${ayah.surahNameLatin} ${ayah.ayahNumber}`
            : `Disimpan ke favorit: ${ayah.surahNameLatin} ${ayah.ayahNumber}`
        );
        return next;
      });
    },
    [notify]
  );

  // Slice the exact chosen ayah range (or use multi-surah custom favorite queue if active)
  const activeAyahs = useMemo<ReelAyah[]>(() => {
    if (customQueue && customQueue.length > 0) return customQueue;
    const start = Math.max(1, config.startAyah);
    const end = Math.max(start, config.endAyah);
    const inRange = surahAyahs.filter(
      (a) => a.ayahNumber >= start && a.ayahNumber <= end
    );
    if (inRange.length > 0) return inRange;
    const curatedInRange = CURATED_REELS.filter(
      (a) => a.surahNumber === config.surahNumber && a.ayahNumber >= start && a.ayahNumber <= end
    );
    return curatedInRange;
  }, [customQueue, surahAyahs, config.surahNumber, config.startAyah, config.endAyah]);

  // Auto-load a concise 1-sentence tafsir summary for non-curated ayahs when Kartu Hikmah is enabled
  const firstActiveId = activeAyahs[0]?.id;
  const firstActiveHasHikmah = Boolean((activeAyahs[0]?.tafsirShortId || '').trim());
  const firstActiveSurah = activeAyahs[0]?.surahNumber;
  const firstActiveAyahNum = activeAyahs[0]?.ayahNumber;
  useEffect(() => {
    if (!config.showHikmahCard || !firstActiveId || firstActiveHasHikmah) return;
    if (!firstActiveSurah || !firstActiveAyahNum) return;
    const controller = new AbortController();
    fetchShortHikmahSummary(firstActiveSurah, firstActiveAyahNum, controller.signal)
      .then((summary) => {
        if (!summary || controller.signal.aborted) return;
        setSurahAyahs((prev) =>
          prev.map((a) => (a.id === firstActiveId ? { ...a, tafsirShortId: summary } : a))
        );
        setCustomQueue((prev) =>
          prev
            ? prev.map((a) => (a.id === firstActiveId ? { ...a, tafsirShortId: summary } : a))
            : prev
        );
      })
      .catch(() => {});
    return () => controller.abort();
  }, [config.showHikmahCard, firstActiveId, firstActiveHasHikmah, firstActiveSurah, firstActiveAyahNum]);

  const handleGenerateVideo = useCallback(async () => {
    if (activeAyahs.length === 0) {
      notify('Ayat belum tersedia. Tunggu selesai memuat atau periksa internet.');
      return;
    }
    const alreadyUsed = activeAyahs.filter((a) =>
      usedAyahKeys.has(getAyahKey(a.surahNumber, a.ayahNumber))
    );
    if (alreadyUsed.length > 0) {
      notify('Ayat ini sudah pernah dibuat video. Pilih ayat lain di tab Tema.');
      return;
    }

    renderAbortRef.current?.abort();
    const controller = new AbortController();
    renderAbortRef.current = controller;

    setRenderOpen(true);
    setIsRendering(true);
    setRenderError(null);
    setRenderResult(null);
    setRenderProgress({ stage: 'preparing', label: 'Menyiapkan proyek video...', percent: 4 });

    try {
      const result = await renderReelVideo({
        ayahs: activeAyahs,
        config,
        signal: controller.signal,
        onProgress: setRenderProgress,
      });
      setRenderResult(result);
      setIsRendering(false);

      const reciter = getReciterById(config.reciterId);
      const surahMeta = getSurahMeta(config.surahNumber);
      const caption = buildAutoCaption({
        ayahs: activeAyahs,
        reciterName: reciter.name,
        accountHandle: config.accountHandle,
        platform: 'instagram',
        languageMode: config.languageMode,
        mood:
          activeAyahs[0]?.mood ??
          getCuratedMoodForAyah(activeAyahs[0].surahNumber, activeAyahs[0].ayahNumber),
      });

      const historyItem: RenderHistoryItem = {
        id: `rq-${Date.now()}`,
        createdAt: new Date().toISOString(),
        surahNumber: config.surahNumber,
        startAyah: activeAyahs[0].ayahNumber,
        endAyah: activeAyahs[activeAyahs.length - 1].ayahNumber,
        surahNameLatin: surahMeta.nameLatin,
        surahNameArabic: surahMeta.nameArabic,
        templateId: config.templateId,
        reciterId: config.reciterId,
        reciterName: reciter.name,
        accountHandle: config.accountHandle,
        caption,
        durationSec: result.durationSec,
        mimeType: result.mimeType,
        fileSizeBytes: result.blob.size,
        thumbnailDataUrl: result.thumbnailDataUrl,
        hasVideoBlob: true,
        configSnapshot: {
          ...config,
          background: {
            kind: config.background.kind === 'video' ? 'preset' : config.background.kind,
            presetId: config.background.presetId,
            gradientId: config.background.gradientId,
            customName: config.background.customName,
            customVideoMuted: config.background.customVideoMuted,
          },
        },
      };

      await saveRenderHistoryItem(historyItem, result.blob);
      markAyahsAsUsed(activeAyahs);
      refreshHistory();
      notify('Video selesai dibuat & ayat otomatis ditandai Sudah Dibuat');
    } catch (err) {
      setIsRendering(false);
      const msg = err instanceof Error ? err.message : 'Gagal membuat video.';
      if (msg.toLowerCase().includes('dibatalkan')) {
        setRenderOpen(false);
        notify('Pembuatan video dibatalkan');
      } else {
        setRenderError(msg);
      }
    }
  }, [activeAyahs, config, markAyahsAsUsed, notify, refreshHistory, usedAyahKeys]);

  const handleCancelRender = useCallback(() => {
    renderAbortRef.current?.abort();
  }, []);

  const handleUseSuggestion = useCallback(
    (
      surahNumber: number,
      ayahNumber: number,
      presetId?: number,
      templateId?: VideoTemplateId,
      scrimOpacity?: number,
      ambientSound?: AmbientSoundId,
      gradientId?: string
    ) => {
      setCustomQueue(null);
      const mood = getCuratedMoodForAyah(surahNumber, ayahNumber);
      const curatedTranslation = CURATED_REELS.find(
        (c) => c.surahNumber === surahNumber && c.ayahNumber === ayahNumber
      )?.translationId;
      const rec = getAyahThemeRecommendation(surahNumber, ayahNumber, mood, curatedTranslation);
      const applyEffects = Boolean(templateId) || config.autoMatchTheme !== false;
      updateConfig({
        surahNumber,
        startAyah: ayahNumber,
        endAyah: ayahNumber,
        ...(templateId ? { templateId } : applyEffects ? { templateId: rec.templateId } : {}),
        ...(typeof scrimOpacity === 'number'
          ? { scrimOpacity }
          : applyEffects
            ? { scrimOpacity: rec.scrimOpacity }
            : {}),
        ...(ambientSound
          ? { ambientSound }
          : applyEffects
            ? { ambientSound: rec.ambientSound }
            : {}),
        ...(applyEffects
          ? {
              transitionStyle: rec.transitionStyle,
              highlightStyle: rec.highlightStyle,
              cornerOrnament: rec.cornerOrnament,
              progressBarPosition: rec.progressBarPosition,
              ambientEffect: rec.ambientEffect,
              bgMotion: rec.bgMotion,
              slowZoomBg: rec.bgMotion !== 'none',
            }
          : {}),
        ...(typeof presetId === 'number'
          ? {
              background: {
                ...config.background,
                kind: 'preset',
                presetId,
                ...(gradientId ? { gradientId } : {}),
              },
            }
          : applyEffects
            ? {
                background: {
                  ...config.background,
                  kind: 'preset',
                  presetId: rec.backdropId,
                  gradientId: rec.gradientId,
                },
              }
            : {}),
      });
      setTab('studio');
      notify(
        applyEffects
          ? 'Ayat, template, efek, latar & suara tema dimuat ke Studio'
          : 'Ayat dimuat ke Studio'
      );
    },
    [config.autoMatchTheme, config.background, notify, updateConfig]
  );

  const handleUseCustomAyahs = useCallback(
    (picked: ReelAyah[]) => {
      if (picked.length === 0) return;
      setCustomQueue(picked);
      setTab('studio');
      notify(`${picked.length} ayat favorit digabung ke Studio`);
    },
    [notify]
  );

  const handleRemoveFromCustomQueue = useCallback((id: string) => {
    setCustomQueue((prev) => {
      if (!prev) return null;
      const next = prev.filter((item) => item.id !== id);
      return next.length > 0 ? next : null;
    });
  }, []);

  const handleReopenHistory = useCallback(
    (item: RenderHistoryItem) => {
      const snap = item.configSnapshot;
      updateConfig({
        ...snap,
        background: {
          ...snap.background,
        },
      });
      const correctedSurah = getSurahMeta(item.surahNumber).nameLatin;
      setTab('studio');
      notify(`Proyek ${correctedSurah} dibuka kembali di Studio`);
    },
    [notify, updateConfig]
  );

  const handleUseRangeInStudio = useCallback(
    (
      surahNumber: number,
      startAyah: number,
      endAyah: number,
      presetId?: number,
      templateId?: VideoTemplateId,
      scrimOpacity?: number,
      ambientSound?: AmbientSoundId,
      gradientId?: string
    ) => {
      setCustomQueue(null);
      const mood = getCuratedMoodForAyah(surahNumber, startAyah);
      const curatedTranslation = CURATED_REELS.filter(
        (c) => c.surahNumber === surahNumber && c.ayahNumber >= startAyah && c.ayahNumber <= endAyah
      )
        .map((c) => c.translationId)
        .join(' ');
      const rec = getAyahThemeRecommendation(surahNumber, startAyah, mood, curatedTranslation);
      const applyEffects = Boolean(templateId) || config.autoMatchTheme !== false;
      updateConfig({
        surahNumber,
        startAyah,
        endAyah,
        ...(templateId ? { templateId } : applyEffects ? { templateId: rec.templateId } : {}),
        ...(typeof scrimOpacity === 'number'
          ? { scrimOpacity }
          : applyEffects
            ? { scrimOpacity: rec.scrimOpacity }
            : {}),
        ...(ambientSound
          ? { ambientSound }
          : applyEffects
            ? { ambientSound: rec.ambientSound }
            : {}),
        ...(applyEffects
          ? {
              transitionStyle: rec.transitionStyle,
              highlightStyle: rec.highlightStyle,
              cornerOrnament: rec.cornerOrnament,
              progressBarPosition: rec.progressBarPosition,
              ambientEffect: rec.ambientEffect,
              bgMotion: rec.bgMotion,
              slowZoomBg: rec.bgMotion !== 'none',
            }
          : {}),
        ...(typeof presetId === 'number'
          ? {
              background: {
                ...config.background,
                kind: 'preset',
                presetId,
                ...(gradientId ? { gradientId } : {}),
              },
            }
          : applyEffects
            ? {
                background: {
                  ...config.background,
                  kind: 'preset',
                  presetId: rec.backdropId,
                  gradientId: rec.gradientId,
                },
              }
            : {}),
      });
      setTab('studio');
      notify(
        applyEffects
          ? startAyah === endAyah
            ? 'Ayat, template, efek, latar & suara dimuat ke Studio'
            : `Ayat ${startAyah}–${endAyah} beserta efek & suara tema dimuat ke Studio`
          : startAyah === endAyah
            ? 'Ayat dimuat ke Studio'
            : `Episode ${startAyah}–${endAyah} dimuat ke Studio`
      );
    },
    [config.autoMatchTheme, config.background, notify, updateConfig]
  );

  const handleSaveWeeklySchedule = useCallback((items: ScheduledContentItem[]) => {
    setWeeklySchedule(items);
    saveWeeklySchedule(items);
  }, []);

  const handleToggleUploadedPlatform = useCallback(
    (id: string, platform: SocialPlatformId) => {
      setHistoryItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const current = new Set(item.uploadedPlatforms ?? []);
          if (current.has(platform)) current.delete(platform);
          else current.add(platform);
          const nextPlatforms = Array.from(current);
          void updateRenderHistoryUploadedPlatforms(id, nextPlatforms);
          return { ...item, uploadedPlatforms: nextPlatforms };
        })
      );
    },
    []
  );

  const handleBackupRestored = useCallback(() => {
    setSettings(loadSettings());
    setBookmarks(loadBookmarks());
    setUsedAyahList(loadUsedAyahKeys());
    setWeeklySchedule(loadWeeklySchedule());
    refreshHistory();
  }, [refreshHistory]);

  const handleDeleteHistory = useCallback(
    async (id: string) => {
      await deleteRenderHistoryItem(id);
      refreshHistory();
      notify('Video dihapus dari riwayat');
    },
    [notify, refreshHistory]
  );

  const navItems: { id: TabId; label: string; icon: typeof Film }[] = [
    { id: 'studio', label: 'Buat', icon: Film },
    { id: 'tema', label: 'Tema', icon: Compass },
    { id: 'riwayat', label: 'Riwayat', icon: History },
    { id: 'setelan', label: 'Setelan', icon: Settings },
  ];

  const activeReciter = getReciterById(config.reciterId);

  return (
    <div className="fixed inset-0 w-full flex flex-col lg:flex-row bg-[#F6F4EF] dark:bg-[#061312] text-[#14201D] dark:text-[#F3EFE6] overflow-hidden">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex flex-col justify-between w-60 xl:w-64 shrink-0 border-r border-[#14201D]/10 dark:border-white/8 bg-[#FBF9F5] dark:bg-[#041D1B] px-4 py-6">
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-2">
            <img
              src="/assets/aistudio/icon-reel-quran_e8ac6831.png"
              alt="Reel Quran"
              className="h-9 w-9 rounded-xl shrink-0"
            />
            <span className="font-display text-xl font-semibold tracking-tight whitespace-nowrap">
              Reel Quran
            </span>
          </div>

          <nav className="space-y-1" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#E5C670]/18 text-[#8A6623] dark:text-[#E5C670] font-semibold'
                      : 'text-[#14201D]/70 dark:text-[#F3EFE6]/70 hover:bg-[#14201D]/5 dark:hover:bg-white/6 hover:text-[#14201D] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-[#14201D]/10 dark:border-white/8 px-2">
          <p className="text-[11px] leading-relaxed text-[#14201D]/55 dark:text-[#F3EFE6]/55">
            Video 9:16 tanpa AI generatif. Teks &amp; suara dari sumber Al-Qur&apos;an daring.
          </p>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setTab('setelan')}
              className="text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55 hover:text-[#9A7426] dark:hover:text-[#E5C670] tabular-nums cursor-pointer"
            >
              v{APP_VERSION} · b{APP_VERSION_CODE}
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label="Ganti tema"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[#14201D]/6 dark:hover:bg-white/8 cursor-pointer"
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#E5C670]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header (< 8% height, safe-area aware) */}
      <header className="lg:hidden shrink-0 min-h-[52px] pt-safe pb-2 px-4 flex items-center justify-between bg-[#042422] text-[#F3EFE6] border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/aistudio/icon-reel-quran_e8ac6831.png"
            alt="Reel Quran"
            className="h-7 w-7 rounded-lg shrink-0"
          />
          <span className="font-display text-base font-semibold tracking-tight whitespace-nowrap">
            Reel Quran
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          aria-label="Ganti tema"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
        >
          {settings.theme === 'dark' ? (
            <Sun className="h-4 w-4 text-[#E5C670]" />
          ) : (
            <Moon className="h-4 w-4 text-[#F3EFE6]" />
          )}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="relative flex-1 min-h-0 overflow-hidden">
        {updateInfo?.available && !dismissUpdateBanner && (() => {
          const compat = getSigningCompatibility(APP_SIGNING_MODE, APP_CERT_SHA256, updateInfo);
          const hasSigningRisk =
            compat === 'debug-release' ||
            compat === 'debug-installed' ||
            compat === 'cert-mismatch';
          return (
            <div className="fixed top-14 lg:top-4 left-3 right-3 lg:left-auto lg:right-5 z-40 lg:max-w-sm rounded-2xl bg-[#042624] border border-[#E5C670]/55 text-[#F3EFE6] p-3.5 shadow-2xl flex items-center justify-between gap-3 animate-subtle-fade">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#E5C670] tabular-nums">
                  Update v{updateInfo.latestVersion} (b{updateInfo.latestVersionCode})
                  {formatApkSize(updateInfo.apkSizeBytes)
                    ? ` · ${formatApkSize(updateInfo.apkSizeBytes)}`
                    : ''}
                </p>
                <p className="text-[11px] text-[#F3EFE6]/80 truncate">
                  {hasSigningRisk
                    ? 'Cek kecocokan tanda tangan di Setelan dulu.'
                    : 'Unduh langsung file APK tanpa ekstrak ZIP.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (hasSigningRisk) {
                      setDismissUpdateBanner(true);
                      setTab('setelan');
                      notify('Buka Setelan untuk cek peringatan tanda tangan APK sebelum update');
                      return;
                    }
                    notify(`Mengunduh ${updateInfo.apkFileName || 'ReelQuran.apk'} dari GitHub...`);
                    void openExternalDownload(
                      updateInfo.apkUrl,
                      updateInfo.apkFileName || 'ReelQuran.apk'
                    );
                  }}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg btn-gold-primary text-xs font-semibold cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{hasSigningRisk ? 'Cek' : 'Update'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDismissUpdateBanner(true)}
                  className="min-h-[36px] px-2 text-xs text-[#F3EFE6]/60 hover:text-white cursor-pointer"
                >
                  Nanti
                </button>
              </div>
            </div>
          );
        })()}

        {dailyReminderCard && !updateInfo?.available && (
          <div className="fixed top-14 lg:top-4 left-3 right-3 lg:left-auto lg:right-5 z-40 lg:max-w-sm rounded-2xl bg-[#042624] border border-[#E5C670]/55 text-[#F3EFE6] p-3.5 shadow-2xl flex items-center justify-between gap-3 animate-subtle-fade">
            <div className="flex items-start gap-2.5 min-w-0">
              <Bell className="h-4 w-4 text-[#E5C670] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#E5C670]">
                  Saran Ayat Hari Ini
                </p>
                <p className="text-[11px] text-[#F3EFE6]/85 truncate">
                  QS. {dailyReminderCard.surahNameLatin} {dailyReminderCard.surahNumber}:{dailyReminderCard.ayahNumber}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const target = dailyReminderCard;
                  setDailyReminderCard(null);
                  handleUseSuggestion(target.surahNumber, target.ayahNumber);
                }}
                className="min-h-[34px] px-3 rounded-lg btn-gold-primary text-xs font-semibold cursor-pointer"
              >
                Buat
              </button>
              <button
                type="button"
                onClick={() => setDailyReminderCard(null)}
                className="min-h-[34px] px-2 text-xs text-[#F3EFE6]/60 hover:text-white cursor-pointer"
              >
                Nanti
              </button>
            </div>
          </div>
        )}

        {tab === 'studio' && (
          <StudioView
            config={config}
            onChangeConfig={updateConfig}
            ayahs={activeAyahs}
            isCustomQueue={Boolean(customQueue && customQueue.length > 0)}
            onClearCustomQueue={() => setCustomQueue(null)}
            onRemoveFromCustomQueue={handleRemoveFromCustomQueue}
            bookmarks={bookmarks}
            usedAyahKeys={usedAyahKeys}
            onToggleBookmark={handleToggleBookmark}
            onGoToTema={() => setTab('tema')}
            loadingAyahs={loadingAyahs && !(customQueue && customQueue.length > 0)}
            ayahsError={customQueue && customQueue.length > 0 ? null : ayahsError}
            onRetryLoadAyahs={() => setReloadNonce((n) => n + 1)}
            onGenerateVideo={() => void handleGenerateVideo()}
            onOpenCarousel={() => setCarouselOpen(true)}
            onNotify={notify}
          />
        )}

        {tab === 'tema' && (
          <TemaSuggestionsView
            bookmarks={bookmarks}
            usedAyahKeys={usedAyahKeys}
            weeklySchedule={weeklySchedule}
            onSaveWeeklySchedule={handleSaveWeeklySchedule}
            onToggleBookmark={handleToggleBookmark}
            onUnlockUsedAyah={handleUnlockUsedAyah}
            onUseCustomAyahsInStudio={handleUseCustomAyahs}
            onUseRangeInStudio={handleUseRangeInStudio}
            onUseAyahInStudio={handleUseSuggestion}
            onStartBatchRender={(groups) => setBatchGroups(groups)}
            onNotify={notify}
          />
        )}

        {tab === 'riwayat' && (
          <HistoryView
            items={historyItems}
            onReopenInStudio={handleReopenHistory}
            onToggleUploadedPlatform={handleToggleUploadedPlatform}
            onDeleteItem={(id) => void handleDeleteHistory(id)}
            onNotify={notify}
          />
        )}

        {tab === 'setelan' && (
          <SettingsView
            settings={settings}
            usedAyahKeys={usedAyahKeys}
            onUpdateSettings={updateSettings}
            updateInfo={updateInfo}
            onUpdateInfo={setUpdateInfo}
            onHistoryCleared={refreshHistory}
            onBackupRestored={handleBackupRestored}
            onUseDailyAyah={(s, a) => handleUseSuggestion(s, a)}
            onNotify={notify}
          />
        )}

        {!isOnline && (
          <div className="fixed bottom-[82px] lg:bottom-5 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-600/95 text-white px-3.5 py-2 text-xs font-medium shadow-lg whitespace-nowrap">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Offline — Ayat &amp; suara yang sudah diunduh tetap tersedia</span>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-[86px] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] rounded-xl bg-[#042422] dark:bg-[#F3EFE6] text-[#F3EFE6] dark:text-[#041C1A] px-4 py-2.5 text-xs font-medium shadow-xl text-center animate-subtle-fade">
            {toast}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      {!isKeyboardOpen && (
        <nav
          aria-label="Navigasi bawah"
          className="lg:hidden shrink-0 relative z-30 grid grid-cols-4 items-stretch min-h-[60px] pt-1.5 pb-safe bg-[#042422] border-t border-white/12 shadow-[0_-6px_20px_rgba(0,0,0,0.28)]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[50px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer touch-manipulation select-none ${
                  active ? 'text-[#E5C670]' : 'text-[#F3EFE6]/65 hover:text-[#F3EFE6]'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Video Render Progress & Export Modal */}
      <RenderModal
        open={renderOpen}
        isRendering={isRendering}
        progress={renderProgress}
        error={renderError}
        result={renderResult}
        ayahs={activeAyahs}
        config={config}
        reciterName={activeReciter.name}
        onCancel={handleCancelRender}
        onRetry={() => void handleGenerateVideo()}
        onClose={() => setRenderOpen(false)}
        onNotify={notify}
      />
      <CarouselModal
        open={carouselOpen}
        ayahs={activeAyahs}
        config={config}
        reciterName={activeReciter.name}
        onClose={() => setCarouselOpen(false)}
        onNotify={notify}
      />
      <BatchRenderModal
        open={Boolean(batchGroups && batchGroups.length > 0)}
        groups={batchGroups ?? []}
        baseConfig={config}
        onItemCompleted={(group) => {
          markAyahsAsUsed(group.ayahs);
          refreshHistory();
        }}
        onClose={() => setBatchGroups(null)}
        onOpenHistory={() => {
          setBatchGroups(null);
          setTab('riwayat');
        }}
        onNotify={notify}
      />
    </div>
  );
}
