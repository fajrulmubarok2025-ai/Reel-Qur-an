import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  Loader2,
  Lock,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { REEL_BACKDROPS, SOCIAL_PLATFORM_OPTIONS } from '../data/backdrops';
import { getCompletePassageForAyah, getCuratedMoodForAyah } from '../data/curatedReels';
import { getReciterById, RECITERS } from '../data/reciters';
import { getSurahMeta, matchesSurahQuery, SURAHS } from '../data/surahs';
import {
  AMBIENT_EFFECT_OPTIONS,
  ARABIC_FONT_OPTIONS,
  BG_FILTER_OPTIONS,
  BG_MOTION_OPTIONS,
  FRAME_STYLE_OPTIONS,
  getAyahThemeRecommendation,
  getTemplateById,
  GRADIENT_BACKGROUNDS,
  MOMENT_PRESETS,
  TRANSITION_OPTIONS,
  VIDEO_TEMPLATES,
} from '../data/templates';
import {
  AMBIENT_SOUND_OPTIONS,
  createAmbientAudioBuffer,
  getAmbientSoundLabel,
  getEffectiveAmbientGain,
} from '../services/ambientAudio';
import { getThemeHookSuggestion } from '../services/captionBuilder';
import { saveImageDataUrlToDevice } from '../services/nativeShare';
import { buildSrtContent, downloadSrtFile } from '../services/srtExport';
import {
  createStylePresetFromConfig,
  decodeStylePresetCode,
  encodeStylePresetCode,
  loadStylePresets,
  saveStylePresets,
} from '../services/storage';
import {
  analyzeAudioBlobCached,
  drawReelFrame,
  fetchAndCacheAudioBlob,
  getPreviewDimensions,
  mapAudioTimeToSyncedProgress,
  renderCoverPngDataUrl,
  type AudioSpeechAnalysis,
  type RenderPhase,
} from '../services/videoRenderer';
import type {
  AmbientSoundId,
  AspectRatioId,
  BookmarkedAyah,
  HighlightStyle,
  LanguageMode,
  MomentPresetId,
  ProgressBarPosition,
  ReelAyah,
  SafeZoneGuide,
  SocialPlatformId,
  StudioConfig,
  StylePreset,
  TextPosition,
  VideoQuality,
  WatermarkCorner,
} from '../types/quran';

type StudioTab = 'ayat' | 'template' | 'latar' | 'teks';

interface StudioViewProps {
  config: StudioConfig;
  onChangeConfig: (patch: Partial<StudioConfig>) => void;
  ayahs: ReelAyah[];
  isCustomQueue: boolean;
  onClearCustomQueue: () => void;
  onRemoveFromCustomQueue: (id: string) => void;
  bookmarks: BookmarkedAyah[];
  usedAyahKeys: Set<string>;
  onToggleBookmark: (ayah: ReelAyah) => void;
  onGoToTema: () => void;
  loadingAyahs: boolean;
  ayahsError: string | null;
  onRetryLoadAyahs: () => void;
  onGenerateVideo: () => void;
  onTestRender3s?: () => void;
  onOpenCarousel: () => void;
  onAutoPrepareVideo?: (momentId?: MomentPresetId) => void;
  onPickFreshRandomAyah?: () => void;
  reciterSyncOffsets?: Record<string, number>;
  onSaveReciterSyncOffset?: (reciterId: string, offsetSec: number) => void;
  autoPickFullStack?: boolean;
  onToggleAutoPickFullStack?: (enabled: boolean) => void;
  onNotify: (msg: string) => void;
}

const QUICK_PICKS = [
  { label: 'Taha 25–28', surah: 20, start: 25, end: 28 },
  { label: 'Al-Insyirah 5–6', surah: 94, start: 5, end: 6 },
  { label: 'Al-Fatihah 1–7', surah: 1, start: 1, end: 7 },
  { label: 'Ad-Duha 1–5', surah: 93, start: 1, end: 5 },
  { label: "Al-'Asr 1–3", surah: 103, start: 1, end: 3 },
  { label: 'Al-Ikhlas 1–4', surah: 112, start: 1, end: 4 },
  { label: 'Al-Baqarah 286', surah: 2, start: 286, end: 286 },
  { label: 'Az-Zumar 53', surah: 39, start: 53, end: 53 },
];

const HIGHLIGHT_OPTIONS: { id: HighlightStyle; label: string }[] = [
  { id: 'gold', label: 'Emas' },
  { id: 'underline', label: 'Garis' },
  { id: 'bright', label: 'Terang' },
  { id: 'none', label: 'Mati' },
];

export function StudioView({
  config,
  onChangeConfig,
  ayahs,
  isCustomQueue,
  onClearCustomQueue,
  onRemoveFromCustomQueue,
  bookmarks,
  usedAyahKeys,
  onToggleBookmark,
  onGoToTema,
  loadingAyahs,
  ayahsError,
  onRetryLoadAyahs,
  onGenerateVideo,
  onTestRender3s,
  onOpenCarousel,
  onAutoPrepareVideo,
  onPickFreshRandomAyah,
  reciterSyncOffsets,
  onSaveReciterSyncOffset,
  autoPickFullStack,
  onToggleAutoPickFullStack,
  onNotify,
}: StudioViewProps) {
  const [editorTab, setEditorTab] = useState<StudioTab>('ayat');
  const [surahQuery, setSurahQuery] = useState('');
  const [previewIdx, setPreviewIdx] = useState(0);
  const [previewPhase, setPreviewPhase] = useState<RenderPhase>('ayah');
  const [safeZoneGuide, setSafeZoneGuide] = useState<SafeZoneGuide>('none');
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [isLoadingPreviewAudio, setIsLoadingPreviewAudio] = useState(false);
  const [startAyahText, setStartAyahText] = useState(() => String(config.startAyah));
  const [endAyahText, setEndAyahText] = useState(() => String(config.endAyah));
  const [editingField, setEditingField] = useState<'start' | 'end' | null>(null);
  const [fontsVersion, setFontsVersion] = useState(0);
  const [stylePresets, setStylePresets] = useState<StylePreset[]>(() => loadStylePresets());
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetCodeInput, setPresetCodeInput] = useState('');
  const [showPresetCodeBox, setShowPresetCodeBox] = useState(false);
  const [showAdvancedEffects, setShowAdvancedEffects] = useState(false);
  const [savingCover, setSavingCover] = useState(false);
  const [scrubValue, setScrubValue] = useState(28);

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);
  const usedInSelection = useMemo(
    () => ayahs.filter((a) => usedAyahKeys.has(`${a.surahNumber}:${a.ayahNumber}`)),
    [ayahs, usedAyahKeys]
  );
  const isSelectionLocked = usedInSelection.length > 0;
  const previewDims = useMemo(() => getPreviewDimensions(config.aspectRatio), [config.aspectRatio]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgMediaRef = useRef<HTMLImageElement | HTMLVideoElement | null>(null);
  const watermarkImgRef = useRef<HTMLImageElement | null>(null);
  const watermarkInputRef = useRef<HTMLInputElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ambientCtxRef = useRef<AudioContext | null>(null);
  const ambientSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const ambientGainRef = useRef<GainNode | null>(null);
  const audioBlobUrlRef = useRef<string | null>(null);
  const rafRef = useRef<number>(0);
  const pauseTimerRef = useRef<number | null>(null);
  const repeatCursorRef = useRef<number>(0);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const previewIdxRef = useRef(0);
  const previewPhaseRef = useRef<RenderPhase>('ayah');
  const previewProgressRef = useRef(0.28);
  const speechAnalysisRef = useRef<AudioSpeechAnalysis | null>(null);
  const ayahsRef = useRef<ReelAyah[]>(ayahs);
  const isPlayingRef = useRef(false);
  const configRef = useRef<StudioConfig>(config);
  const customVideoUrlRef = useRef<string | null>(null);

  ayahsRef.current = ayahs;
  previewIdxRef.current = previewIdx;
  previewPhaseRef.current = previewPhase;
  isPlayingRef.current = isPreviewPlaying;
  configRef.current = config;

  const surahMeta = useMemo(() => getSurahMeta(config.surahNumber), [config.surahNumber]);
  const selectedReciter = useMemo(() => getReciterById(config.reciterId), [config.reciterId]);
  const activePassage = useMemo(
    () => (isCustomQueue ? null : getCompletePassageForAyah(config.surahNumber, config.startAyah)),
    [isCustomQueue, config.surahNumber, config.startAyah]
  );
  const isPartialPassage = Boolean(
    activePassage &&
      (config.startAyah > activePassage.startAyah || config.endAyah < activePassage.endAyah)
  );
  const activeAyahMood = useMemo(
    () => activePassage?.mood ?? getCuratedMoodForAyah(config.surahNumber, config.startAyah),
    [activePassage, config.surahNumber, config.startAyah]
  );
  const activeTranslationSample = useMemo(
    () => ayahs.map((a) => a.translationId).join(' '),
    [ayahs]
  );
  const surahThemeRec = useMemo(
    () =>
      getAyahThemeRecommendation(
        config.surahNumber,
        config.startAyah,
        activeAyahMood,
        activeTranslationSample
      ),
    [config.surahNumber, config.startAyah, activeAyahMood, activeTranslationSample]
  );
  const recommendedTemplate = useMemo(
    () => getTemplateById(surahThemeRec.templateId),
    [surahThemeRec.templateId]
  );
  const recommendedBackdrop = useMemo(
    () => REEL_BACKDROPS.find((b) => b.id === surahThemeRec.backdropId) ?? REEL_BACKDROPS[0],
    [surahThemeRec.backdropId]
  );
  const isUsingRecommendedTheme =
    config.templateId === surahThemeRec.templateId &&
    config.background.kind === 'preset' &&
    config.background.presetId === surahThemeRec.backdropId &&
    config.ambientSound === surahThemeRec.ambientSound &&
    (config.ambientEffect ?? 'dust') === surahThemeRec.ambientEffect &&
    config.transitionStyle === surahThemeRec.transitionStyle &&
    (config.bgMotion ?? 'zoom-in') === surahThemeRec.bgMotion &&
    (!surahThemeRec.arabicFont || (config.arabicFont ?? 'amiri') === surahThemeRec.arabicFont) &&
    (!surahThemeRec.bgFilter || (config.bgFilter ?? 'none') === surahThemeRec.bgFilter) &&
    (!surahThemeRec.frameStyleOverride ||
      (config.frameStyleOverride ?? 'auto') === surahThemeRec.frameStyleOverride) &&
    (!surahThemeRec.reciterId || config.reciterId === surahThemeRec.reciterId);

  const lastAutoRefinedKeyRef = useRef<string>('');
  useEffect(() => {
    if (config.autoMatchTheme === false) return;
    if (ayahs.length === 0) return;
    const first = ayahs[0];
    if (first.surahNumber !== config.surahNumber || first.ayahNumber !== config.startAyah) return;
    const loadedText = ayahs.map((a) => a.translationId).join(' ').trim();
    if (loadedText.length < 10) return;

    const ayahKey = `${config.surahNumber}:${config.startAyah}:${config.endAyah}`;
    // Initialize on first mount without overwriting user's saved manual studio edits
    if (!lastAutoRefinedKeyRef.current) {
      lastAutoRefinedKeyRef.current = ayahKey;
      return;
    }
    if (lastAutoRefinedKeyRef.current === ayahKey) return;
    lastAutoRefinedKeyRef.current = ayahKey;

    const rec = getAyahThemeRecommendation(
      config.surahNumber,
      config.startAyah,
      activeAyahMood,
      loadedText
    );
    const isCustomMedia =
      config.background.kind === 'photo' || config.background.kind === 'video';
    onChangeConfig({
      templateId: rec.templateId,
      scrimOpacity: rec.scrimOpacity,
      ambientSound: rec.ambientSound,
      transitionStyle: rec.transitionStyle,
      highlightStyle: rec.highlightStyle,
      cornerOrnament: rec.cornerOrnament,
      progressBarPosition: rec.progressBarPosition,
      ambientEffect: rec.ambientEffect,
      bgMotion: rec.bgMotion,
      slowZoomBg: rec.bgMotion !== 'none',
      ...(rec.reciterId
        ? {
            reciterId: rec.reciterId,
            audioSyncOffsetSec: reciterSyncOffsets?.[rec.reciterId] ?? 0,
          }
        : {}),
      ...(rec.arabicFont ? { arabicFont: rec.arabicFont } : {}),
      ...(rec.frameStyleOverride ? { frameStyleOverride: rec.frameStyleOverride } : {}),
      ...(rec.bgFilter ? { bgFilter: rec.bgFilter } : {}),
      ...(typeof rec.playbackRate === 'number' ? { playbackRate: rec.playbackRate } : {}),
      background: isCustomMedia
        ? config.background
        : {
            ...config.background,
            kind: 'preset',
            gradientId: rec.gradientId,
            presetId: rec.backdropId,
          },
    });
  }, [
    activeAyahMood,
    ayahs,
    config.autoMatchTheme,
    config.background,
    config.endAyah,
    config.startAyah,
    config.surahNumber,
    onChangeConfig,
    reciterSyncOffsets,
  ]);

  const applySurahTheme = useCallback(() => {
    onChangeConfig({
      templateId: surahThemeRec.templateId,
      scrimOpacity: surahThemeRec.scrimOpacity,
      ambientSound: surahThemeRec.ambientSound,
      transitionStyle: surahThemeRec.transitionStyle,
      highlightStyle: surahThemeRec.highlightStyle,
      cornerOrnament: surahThemeRec.cornerOrnament,
      progressBarPosition: surahThemeRec.progressBarPosition,
      ambientEffect: surahThemeRec.ambientEffect,
      bgMotion: surahThemeRec.bgMotion,
      slowZoomBg: surahThemeRec.bgMotion !== 'none',
      ...(surahThemeRec.reciterId
        ? {
            reciterId: surahThemeRec.reciterId,
            audioSyncOffsetSec: reciterSyncOffsets?.[surahThemeRec.reciterId] ?? 0,
          }
        : {}),
      ...(surahThemeRec.arabicFont ? { arabicFont: surahThemeRec.arabicFont } : {}),
      ...(surahThemeRec.frameStyleOverride
        ? { frameStyleOverride: surahThemeRec.frameStyleOverride }
        : {}),
      ...(surahThemeRec.bgFilter ? { bgFilter: surahThemeRec.bgFilter } : {}),
      ...(typeof surahThemeRec.playbackRate === 'number'
        ? { playbackRate: surahThemeRec.playbackRate }
        : {}),
      background: {
        ...config.background,
        kind:
          config.background.kind === 'video' || config.background.kind === 'photo'
            ? config.background.kind
            : 'preset',
        gradientId: surahThemeRec.gradientId,
        presetId: recommendedBackdrop.id,
      },
    });
    if (isPreviewPlaying) {
      startAmbientPreview(surahThemeRec.ambientSound, config.ambientVolume);
    }
    const effectLabel =
      AMBIENT_EFFECT_OPTIONS.find((e) => e.id === surahThemeRec.ambientEffect)?.label ?? 'Cahaya';
    const qariShort = surahThemeRec.reciterId
      ? getReciterById(surahThemeRec.reciterId).name.split(' ')[0]
      : selectedReciter.name.split(' ')[0];
    onNotify(
      `Sinkron diterapkan: ${recommendedTemplate.name} · ${qariShort} · Efek ${effectLabel} · ${getAmbientSoundLabel(surahThemeRec.ambientSound)}`
    );
  }, [
    config.ambientVolume,
    config.background,
    isPreviewPlaying,
    onChangeConfig,
    onNotify,
    reciterSyncOffsets,
    recommendedBackdrop,
    recommendedTemplate.name,
    selectedReciter.name,
    surahThemeRec,
  ]);
  const toggleSocialPlatform = useCallback(
    (id: SocialPlatformId) => {
      const current = Array.isArray(config.socialPlatforms) ? config.socialPlatforms : [];
      const next = current.includes(id)
        ? current.filter((p) => p !== id)
        : [...current, id];
      onChangeConfig({ socialPlatforms: next });
    },
    [config.socialPlatforms, onChangeConfig]
  );
  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim();
    if (!q) return SURAHS;
    return SURAHS.filter((s) => matchesSurahQuery(s, q));
  }, [surahQuery]);
  const hasHikmahText = useMemo(
    () => Boolean((ayahs[0]?.tafsirShortId || '').trim()),
    [ayahs]
  );
  const estimatedDurationSec = useMemo(() => {
    if (ayahs.length === 0) return 0;
    const rate = config.playbackRate || 1;
    const repeat = config.ayahRepeatCount === 2 || config.ayahRepeatCount === 3 ? config.ayahRepeatCount : 1;
    const pause = typeof config.ayahPauseSec === 'number' ? config.ayahPauseSec : 0.5;
    const rawAyah = ayahs.reduce((sum, a) => sum + Math.max(4, a.arabic.length * 0.145), 0);
    const totalSegments = ayahs.length * repeat;
    const pausesSec = Math.max(0, totalSegments - 1) * pause;
    const extraCardsSec =
      (config.showIntro ? 2.1 : 0) +
      (config.showHook ? 2.1 : 0) +
      (config.showHikmahCard && hasHikmahText ? 2.9 : 0) +
      (config.showOutro ? 2.1 : 0);
    return Math.max(4, Math.round((rawAyah * repeat) / rate + pausesSec + extraCardsSec));
  }, [
    ayahs,
    hasHikmahText,
    config.playbackRate,
    config.ayahRepeatCount,
    config.ayahPauseSec,
    config.showIntro,
    config.showHook,
    config.showHikmahCard,
    config.showOutro,
  ]);

  const handleSavePreset = () => {
    const trimmed = presetNameInput.trim();
    const defaultLabel = `${getTemplateById(config.templateId).name} · ${selectedReciter.name.split(' ')[0]}`;
    const nextPreset = createStylePresetFromConfig(trimmed || defaultLabel, config);
    const nextList = [nextPreset, ...stylePresets].slice(0, 20);
    setStylePresets(nextList);
    saveStylePresets(nextList);
    setPresetNameInput('');
    const noteCustom =
      config.background.kind === 'photo' || config.background.kind === 'video'
        ? ' (latar pakai foto tema)'
        : '';
    onNotify(`Preset "${nextPreset.name}" disimpan${noteCustom}`);
  };

  const handleApplyPreset = (preset: StylePreset) => {
    onChangeConfig({
      templateId: preset.templateId,
      reciterId: preset.reciterId,
      background: {
        kind: preset.background.kind,
        presetId: preset.background.presetId,
        gradientId: preset.background.gradientId,
        customVideoMuted: true,
      },
      scrimOpacity: preset.scrimOpacity,
      arabicSize: preset.arabicSize,
      translationSize: preset.translationSize,
      showTranslation: preset.showTranslation,
      showTransliteration: preset.showTransliteration,
      showReference: preset.showReference,
      showArabic: preset.showArabic,
      languageMode: preset.languageMode,
      highlightStyle: preset.highlightStyle,
      accountHandle: preset.accountHandle,
      handlePosition: preset.handlePosition,
      socialPlatforms: Array.isArray(preset.socialPlatforms) ? [...preset.socialPlatforms] : [],
      playbackRate: preset.playbackRate,
      quality: preset.quality,
      aspectRatio: preset.aspectRatio || '9:16',
      textPosition: preset.textPosition || 'center',
      textOffsetY: typeof preset.textOffsetY === 'number' ? preset.textOffsetY : 0,
      ambientSound: preset.ambientSound || 'none',
      ambientVolume: typeof preset.ambientVolume === 'number' ? preset.ambientVolume : 0.16,
      ayahPauseSec:
        typeof preset.ayahPauseSec === 'number' ? preset.ayahPauseSec : config.ayahPauseSec,
      ayahRepeatCount:
        preset.ayahRepeatCount === 2 || preset.ayahRepeatCount === 3
          ? preset.ayahRepeatCount
          : 1,
      showIntro: Boolean(preset.showIntro),
      showOutro: Boolean(preset.showOutro),
      outroText: typeof preset.outroText === 'string' ? preset.outroText : 'Semoga bermanfaat',
      transitionStyle: preset.transitionStyle || 'slide-up',
      slowZoomBg: typeof preset.slowZoomBg === 'boolean' ? preset.slowZoomBg : true,
      progressBarPosition: preset.progressBarPosition ?? config.progressBarPosition ?? 'bottom',
      cornerOrnament:
        typeof preset.cornerOrnament === 'boolean' ? preset.cornerOrnament : config.cornerOrnament ?? true,
      splitLongAyah:
        typeof preset.splitLongAyah === 'boolean' ? preset.splitLongAyah : config.splitLongAyah ?? true,
      showHook: typeof preset.showHook === 'boolean' ? preset.showHook : Boolean(config.showHook),
      showHikmahCard:
        typeof preset.showHikmahCard === 'boolean'
          ? preset.showHikmahCard
          : Boolean(config.showHikmahCard),
      ambientEffect: preset.ambientEffect ?? config.ambientEffect ?? 'dust',
      bgMotion: preset.bgMotion ?? config.bgMotion ?? (preset.slowZoomBg === false ? 'none' : 'zoom-in'),
      audioSyncOffsetSec:
        typeof preset.audioSyncOffsetSec === 'number'
          ? preset.audioSyncOffsetSec
          : reciterSyncOffsets?.[preset.reciterId] ?? config.audioSyncOffsetSec ?? 0,
      arabicFont: preset.arabicFont ?? config.arabicFont ?? 'amiri',
      frameStyleOverride: preset.frameStyleOverride ?? config.frameStyleOverride ?? 'auto',
      bgFilter: preset.bgFilter ?? config.bgFilter ?? 'none',
      normalizeAudio:
        typeof preset.normalizeAudio === 'boolean'
          ? preset.normalizeAudio
          : config.normalizeAudio !== false,
      quoteCardMode:
        typeof preset.quoteCardMode === 'boolean'
          ? preset.quoteCardMode
          : Boolean(config.quoteCardMode),
      watermarkOpacity:
        typeof preset.watermarkOpacity === 'number'
          ? preset.watermarkOpacity
          : config.watermarkOpacity ?? 0.78,
      watermarkSize:
        typeof preset.watermarkSize === 'number' ? preset.watermarkSize : config.watermarkSize ?? 84,
      watermarkCorner: preset.watermarkCorner ?? config.watermarkCorner ?? 'top-right',
      highlightKeywords:
        typeof preset.highlightKeywords === 'boolean'
          ? preset.highlightKeywords
          : config.highlightKeywords !== false,
      introOutroDurationSec:
        typeof preset.introOutroDurationSec === 'number'
          ? preset.introOutroDurationSec
          : config.introOutroDurationSec ?? 2.1,
      outroPreset: preset.outroPreset ?? config.outroPreset ?? 'custom',
    });
    onNotify(`Preset "${preset.name}" diterapkan`);
  };

  const handleCopyPresetCode = async (preset: StylePreset) => {
    try {
      const code = encodeStylePresetCode(preset);
      await navigator.clipboard.writeText(code);
      onNotify(`Kode preset "${preset.name}" disalin`);
    } catch {
      onNotify('Gagal menyalin kode preset');
    }
  };

  const handleImportPresetCode = () => {
    try {
      const imported = decodeStylePresetCode(presetCodeInput);
      const nextList = [imported, ...stylePresets].slice(0, 20);
      setStylePresets(nextList);
      saveStylePresets(nextList);
      setPresetCodeInput('');
      setShowPresetCodeBox(false);
      handleApplyPreset(imported);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Kode preset tidak valid.');
    }
  };

  const handleSaveCoverPng = async () => {
    if (ayahs.length === 0 || savingCover) return;
    setSavingCover(true);
    try {
      const rangeLabel =
        ayahs.length > 1
          ? `${ayahs[0].ayahNumber}–${ayahs[ayahs.length - 1].ayahNumber}`
          : `${ayahs[0].ayahNumber}`;
      const dataUrl = await renderCoverPngDataUrl({
        ayah: ayahs[Math.min(previewIdx, ayahs.length - 1)] ?? ayahs[0],
        config,
        rangeLabel,
      });
      const fileName = `reel-quran-${ayahs[0].surahNumber}-${ayahs[0].ayahNumber}-cover.png`;
      const res = await saveImageDataUrlToDevice({ dataUrl, fileName });
      onNotify(res.message);
    } catch {
      onNotify('Gagal membuat sampul PNG');
    } finally {
      setSavingCover(false);
    }
  };

  const handleExportSrt = () => {
    if (ayahs.length === 0) return;
    const srt = buildSrtContent({ ayahs, languageMode: config.languageMode });
    const fileName = `reel-quran-${ayahs[0].surahNumber}-${ayahs[0].ayahNumber}${
      ayahs.length > 1 ? `-${ayahs[ayahs.length - 1].ayahNumber}` : ''
    }.srt`;
    downloadSrtFile(fileName, srt);
    onNotify('File subtitle .srt diunduh (siap impor ke CapCut / VN)');
  };

  const handleUploadWatermark = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar logo (PNG/JPG/WebP)');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      if (!raw) return;
      const img = new Image();
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const cCtx = c.getContext('2d');
        cCtx?.drawImage(img, 0, 0, c.width, c.height);
        const compressed = c.toDataURL('image/png');
        onChangeConfig({ watermarkDataUrl: compressed });
        onNotify('Watermark logo dipasang');
      };
      img.onerror = () => onNotify('Gagal membaca gambar logo');
      img.src = raw;
    };
    reader.readAsDataURL(file);
  };

  const handleDeletePreset = (id: string) => {
    const nextList = stylePresets.filter((p) => p.id !== id);
    setStylePresets(nextList);
    saveStylePresets(nextList);
    onNotify('Preset favorit dihapus');
  };

  const stopAmbientPreview = useCallback(() => {
    try {
      ambientSrcRef.current?.stop();
    } catch {
      // Ignore
    }
    ambientSrcRef.current = null;
    ambientGainRef.current = null;
    if (ambientCtxRef.current) {
      void ambientCtxRef.current.close().catch(() => {});
      ambientCtxRef.current = null;
    }
  }, []);

  const startAmbientPreview = useCallback(
    (soundId: AmbientSoundId, uiVolume: number) => {
      stopAmbientPreview();
      if (soundId === 'none') return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const buf = createAmbientAudioBuffer(ctx, soundId, 16);
        if (!buf) {
          void ctx.close().catch(() => {});
          return;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = getEffectiveAmbientGain(soundId, uiVolume);
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        ambientCtxRef.current = ctx;
        ambientSrcRef.current = src;
        ambientGainRef.current = gain;
      } catch {
        // Safe fallback if device blocks AudioContext
      }
    },
    [stopAmbientPreview]
  );

  // Draw current canvas frame helper (reads latest configRef so RAF preview stays reactive)
  const renderCurrentCanvasFrame = useCallback(
    (progressVal: number, idxVal: number, phaseOverride?: RenderPhase) => {
      const canvas = canvasRef.current;
      const list = ayahsRef.current;
      if (!canvas || list.length === 0) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const safeIdx = Math.max(0, Math.min(list.length - 1, idxVal));
      const phase = phaseOverride ?? previewPhaseRef.current;
      const rangeLabel =
        list.length > 1
          ? `${list[0].ayahNumber}–${list[list.length - 1].ayahNumber}`
          : `${list[0].ayahNumber}`;

      drawReelFrame(ctx, canvas.width, canvas.height, configRef.current, {
        phase,
        ayah: list[safeIdx],
        ayahIndex: safeIdx,
        totalAyahs: list.length,
        rangeLabel,
        progress: progressVal,
        overallProgress: (safeIdx + progressVal) / Math.max(1, list.length),
        fadeAlpha: 1,
        bgMedia: bgMediaRef.current,
        watermarkImg: watermarkImgRef.current,
      });
    },
    []
  );

  const stopPreview = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    repeatCursorRef.current = 0;
    stopAmbientPreview();
    const el = audioElRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    if (bgMediaRef.current instanceof HTMLVideoElement) {
      bgMediaRef.current.pause();
    }
    setIsPreviewPlaying(false);
    setIsLoadingPreviewAudio(false);
    previewProgressRef.current = 0.28;
    renderCurrentCanvasFrame(0.28, previewIdxRef.current, previewPhaseRef.current);
  }, [stopAmbientPreview, renderCurrentCanvasFrame]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (pauseTimerRef.current !== null) window.clearTimeout(pauseTimerRef.current);
      stopAmbientPreview();
      audioElRef.current?.pause();
      if (audioBlobUrlRef.current) URL.revokeObjectURL(audioBlobUrlRef.current);
      if (customVideoUrlRef.current) URL.revokeObjectURL(customVideoUrlRef.current);
    };
  }, [stopAmbientPreview]);

  // Sync ambient volume live while previewing
  useEffect(() => {
    if (ambientGainRef.current) {
      ambientGainRef.current.gain.value = getEffectiveAmbientGain(
        config.ambientSound,
        config.ambientVolume
      );
    }
  }, [config.ambientSound, config.ambientVolume]);

  // Sync playbackRate live if user adjusts speed while previewing
  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = config.playbackRate || 1;
    }
  }, [config.playbackRate]);

  // Reset preview index when ayah range changes
  useEffect(() => {
    stopPreview();
    setPreviewIdx(0);
  }, [config.surahNumber, config.startAyah, config.endAyah, config.reciterId, isCustomQueue, stopPreview]);

  // If intro/hook/hikmah/outro is toggled off while previewing that phase, snap back to ayah
  useEffect(() => {
    if (previewPhase === 'intro' && !config.showIntro) setPreviewPhase('ayah');
    if (previewPhase === 'hook' && !config.showHook) setPreviewPhase('ayah');
    if (previewPhase === 'hikmah' && (!config.showHikmahCard || !hasHikmahText)) {
      setPreviewPhase('ayah');
    }
    if (previewPhase === 'outro' && !config.showOutro) setPreviewPhase('ayah');
  }, [config.showIntro, config.showHook, config.showHikmahCard, config.showOutro, hasHikmahText, previewPhase]);

  // Load background image or video element whenever background config changes
  useEffect(() => {
    let cancelled = false;

    const finishLoad = (media: HTMLImageElement | HTMLVideoElement | null) => {
      if (cancelled) return;
      if (bgMediaRef.current instanceof HTMLVideoElement) {
        bgMediaRef.current.pause();
      }
      bgMediaRef.current = media;
      renderCurrentCanvasFrame(previewProgressRef.current, previewIdxRef.current);
    };

    if (config.background.kind === 'gradient') {
      finishLoad(null);
      return;
    }

    if (config.background.kind === 'photo' && config.background.customUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => finishLoad(img);
      img.onerror = () => finishLoad(null);
      img.src = config.background.customUrl;
      return () => {
        cancelled = true;
      };
    }

    if (config.background.kind === 'video' && config.background.customUrl) {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = config.background.customVideoMuted !== false;
      video.playsInline = true;
      video.preload = 'auto';
      video.onloadeddata = () => {
        video.currentTime = 0.05;
        if (isPlayingRef.current) void video.play().catch(() => {});
        finishLoad(video);
      };
      video.onerror = () => finishLoad(null);
      video.src = config.background.customUrl;
      return () => {
        cancelled = true;
        video.pause();
      };
    }

    const preset =
      REEL_BACKDROPS[config.background.presetId % REEL_BACKDROPS.length] ?? REEL_BACKDROPS[0];
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => finishLoad(img);
    img.onerror = () => finishLoad(null);
    img.src = preset.src;
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    config.background.kind,
    config.background.presetId,
    config.background.gradientId,
    config.background.customUrl,
    config.background.customVideoMuted,
  ]);

  // Wait for custom Arabic & display fonts once on mount (instead of on every slider/frame)
  useEffect(() => {
    let active = true;
    document.fonts?.ready
      .then(() => {
        if (active) setFontsVersion((v) => v + 1);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Load optional PNG watermark image into memory for instant live preview
  useEffect(() => {
    if (!config.watermarkDataUrl) {
      watermarkImgRef.current = null;
      renderCurrentCanvasFrame(previewProgressRef.current, previewIdx, previewPhase);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      watermarkImgRef.current = img;
      renderCurrentCanvasFrame(previewProgressRef.current, previewIdx, previewPhase);
    };
    img.onerror = () => {
      if (!cancelled) watermarkImgRef.current = null;
    };
    img.src = config.watermarkDataUrl;
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.watermarkDataUrl]);

  // Re-render preview frame instantly on setting change or font ready
  useEffect(() => {
    renderCurrentCanvasFrame(previewProgressRef.current, previewIdx, previewPhase);
  }, [renderCurrentCanvasFrame, previewIdx, previewPhase, ayahs, config, fontsVersion]);

  // Play a specific ayah inside preview with real cached audio & live word highlight animation
  const playPreviewSegment = useCallback(
    async (index: number) => {
      const list = ayahsRef.current;
      const target = list[index];
      if (!target) {
        stopPreview();
        return;
      }

      setPreviewIdx(index);
      setIsLoadingPreviewAudio(true);

      try {
        const blob = await fetchAndCacheAudioBlob(
          config.reciterId,
          target.surahNumber,
          target.ayahNumber
        );
        // Decode & cache silence-trimmed voiced-energy envelope in parallel so preview matches MP4 export
        speechAnalysisRef.current = null;
        void analyzeAudioBlobCached(
          config.reciterId,
          target.surahNumber,
          target.ayahNumber,
          blob
        ).then((analysis) => {
          if (previewIdxRef.current === index && analysis) {
            speechAnalysisRef.current = analysis;
          }
        });
        if (audioBlobUrlRef.current) {
          URL.revokeObjectURL(audioBlobUrlRef.current);
        }
        const blobUrl = URL.createObjectURL(blob);
        audioBlobUrlRef.current = blobUrl;

        let el = audioElRef.current;
        if (!el) {
          el = new Audio();
          el.preload = 'auto';
          audioElRef.current = el;
        }
        el.src = blobUrl;
        el.playbackRate = config.playbackRate || 1;

        el.onended = () => {
          const maxRepeat =
            configRef.current.ayahRepeatCount === 2 || configRef.current.ayahRepeatCount === 3
              ? configRef.current.ayahRepeatCount
              : 1;
          const pauseMs = Math.max(
            0,
            Math.round((configRef.current.ayahPauseSec ?? 0.5) * 1000)
          );

          if (repeatCursorRef.current + 1 < maxRepeat) {
            repeatCursorRef.current += 1;
            pauseTimerRef.current = window.setTimeout(() => {
              pauseTimerRef.current = null;
              if (isPlayingRef.current) {
                void playPreviewSegment(previewIdxRef.current);
              }
            }, pauseMs);
            return;
          }

          repeatCursorRef.current = 0;
          if (previewIdxRef.current < ayahsRef.current.length - 1) {
            pauseTimerRef.current = window.setTimeout(() => {
              pauseTimerRef.current = null;
              if (isPlayingRef.current) {
                void playPreviewSegment(previewIdxRef.current + 1);
              }
            }, pauseMs);
          } else {
            stopPreview();
          }
        };

        if (bgMediaRef.current instanceof HTMLVideoElement) {
          void bgMediaRef.current.play().catch(() => {});
        }

        await el.play();
        if (!ambientSrcRef.current && configRef.current.ambientSound !== 'none') {
          startAmbientPreview(configRef.current.ambientSound, configRef.current.ambientVolume);
        }
        setIsLoadingPreviewAudio(false);
        setIsPreviewPlaying(true);

        const loop = () => {
          const audioEl = audioElRef.current;
          if (!audioEl || audioEl.paused) return;
          const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : 1;
          const prog = mapAudioTimeToSyncedProgress(
            audioEl.currentTime,
            dur,
            speechAnalysisRef.current,
            configRef.current.audioSyncOffsetSec ?? 0
          );
          previewProgressRef.current = prog;
          renderCurrentCanvasFrame(prog, previewIdxRef.current, 'ayah');
          rafRef.current = requestAnimationFrame(loop);
        };
        cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(loop);
      } catch {
        setIsLoadingPreviewAudio(false);
        setIsPreviewPlaying(false);
        onNotify('Gagal memuat audio qari. Periksa koneksi internet untuk audio baru.');
      }
    },
    [
      config.reciterId,
      config.playbackRate,
      onNotify,
      renderCurrentCanvasFrame,
      startAmbientPreview,
      stopPreview,
    ]
  );

  const togglePreview = () => {
    if (isPreviewPlaying) {
      stopPreview();
    } else if (ayahs.length > 0) {
      setPreviewPhase('ayah');
      repeatCursorRef.current = 0;
      void playPreviewSegment(previewIdx);
    }
  };

  const handleUploadPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeConfig({
          background: {
            ...config.background,
            kind: 'photo',
            customUrl: reader.result,
            customName: file.name,
          },
        });
        onNotify('Foto latar siap digunakan');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadVideo = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      onNotify('Pilih file video (MP4 atau WebM).');
      return;
    }
    if (customVideoUrlRef.current) {
      URL.revokeObjectURL(customVideoUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customVideoUrlRef.current = url;
    onChangeConfig({
      background: {
        ...config.background,
        kind: 'video',
        customUrl: url,
        customName: file.name,
        customVideoMuted: true,
      },
    });
    onNotify('Video latar siap diputar berulang');
  };

  const handleSurahChange = (surahNumber: number, startAyah?: number, endAyah?: number) => {
    const meta = getSurahMeta(surahNumber);
    const nextStart = startAyah ?? 1;
    const nextEnd = endAyah ?? Math.min(meta.ayahCount, 1);
    if (config.autoMatchTheme !== false) {
      const rec = getAyahThemeRecommendation(
        surahNumber,
        nextStart,
        getCuratedMoodForAyah(surahNumber, nextStart)
      );
      const isCustomMedia =
        config.background.kind === 'photo' || config.background.kind === 'video';
      onChangeConfig({
        surahNumber,
        startAyah: nextStart,
        endAyah: nextEnd,
        templateId: rec.templateId,
        scrimOpacity: rec.scrimOpacity,
        ambientSound: rec.ambientSound,
        transitionStyle: rec.transitionStyle,
        highlightStyle: rec.highlightStyle,
        cornerOrnament: rec.cornerOrnament,
        progressBarPosition: rec.progressBarPosition,
        ambientEffect: rec.ambientEffect,
        bgMotion: rec.bgMotion,
        slowZoomBg: rec.bgMotion !== 'none',
        ...(rec.reciterId
          ? {
              reciterId: rec.reciterId,
              audioSyncOffsetSec: reciterSyncOffsets?.[rec.reciterId] ?? 0,
            }
          : {}),
        ...(rec.arabicFont ? { arabicFont: rec.arabicFont } : {}),
        ...(rec.frameStyleOverride ? { frameStyleOverride: rec.frameStyleOverride } : {}),
        ...(rec.bgFilter ? { bgFilter: rec.bgFilter } : {}),
        ...(typeof rec.playbackRate === 'number' ? { playbackRate: rec.playbackRate } : {}),
        background: isCustomMedia
          ? config.background
          : {
              ...config.background,
              kind: 'preset',
              presetId: rec.backdropId,
              gradientId: rec.gradientId,
            },
      });
      if (isPreviewPlaying) {
        startAmbientPreview(rec.ambientSound, config.ambientVolume);
      }
    } else {
      onChangeConfig({
        surahNumber,
        startAyah: nextStart,
        endAyah: nextEnd,
      });
    }
  };

  // Keep draft text fields in sync whenever config changes outside the active input
  useEffect(() => {
    if (editingField !== 'start') {
      setStartAyahText(String(config.startAyah));
    }
  }, [config.startAyah, editingField]);

  useEffect(() => {
    if (editingField !== 'end') {
      setEndAyahText(String(config.endAyah));
    }
  }, [config.endAyah, editingField]);

  const applyStartAyah = (start: number, matchTheme: boolean) => {
    const maxAyah = surahMeta.ayahCount;
    const clampedStart = Math.max(1, Math.min(maxAyah, start));
    const maxEnd = Math.min(maxAyah, clampedStart + 9);
    const nextEnd = Math.max(clampedStart, Math.min(maxEnd, config.endAyah));
    if (matchTheme && config.autoMatchTheme !== false) {
      const mood = getCuratedMoodForAyah(config.surahNumber, clampedStart);
      if (mood) {
        const rec = getAyahThemeRecommendation(config.surahNumber, clampedStart, mood);
        const isCustomMedia =
          config.background.kind === 'photo' || config.background.kind === 'video';
        onChangeConfig({
          startAyah: clampedStart,
          endAyah: nextEnd,
          templateId: rec.templateId,
          scrimOpacity: rec.scrimOpacity,
          ambientSound: rec.ambientSound,
          transitionStyle: rec.transitionStyle,
          highlightStyle: rec.highlightStyle,
          cornerOrnament: rec.cornerOrnament,
          progressBarPosition: rec.progressBarPosition,
          ambientEffect: rec.ambientEffect,
          bgMotion: rec.bgMotion,
          slowZoomBg: rec.bgMotion !== 'none',
          ...(rec.reciterId
            ? {
                reciterId: rec.reciterId,
                audioSyncOffsetSec: reciterSyncOffsets?.[rec.reciterId] ?? 0,
              }
            : {}),
          ...(rec.arabicFont ? { arabicFont: rec.arabicFont } : {}),
          ...(rec.frameStyleOverride ? { frameStyleOverride: rec.frameStyleOverride } : {}),
          ...(rec.bgFilter ? { bgFilter: rec.bgFilter } : {}),
          ...(typeof rec.playbackRate === 'number' ? { playbackRate: rec.playbackRate } : {}),
          background: isCustomMedia
            ? config.background
            : {
                ...config.background,
                kind: 'preset',
                presetId: rec.backdropId,
                gradientId: rec.gradientId,
              },
        });
        if (isPreviewPlaying) {
          startAmbientPreview(rec.ambientSound, config.ambientVolume);
        }
        return clampedStart;
      }
    }
    onChangeConfig({
      startAyah: clampedStart,
      endAyah: nextEnd,
    });
    return clampedStart;
  };

  const handleStartAyahChange = (start: number) => {
    const committed = applyStartAyah(start, true);
    setStartAyahText(String(committed));
  };

  const handleEndAyahChange = (end: number) => {
    const maxAyah = surahMeta.ayahCount;
    const maxAllowed = Math.min(maxAyah, config.startAyah + 9);
    const clamped = Math.max(config.startAyah, Math.min(maxAllowed, end));
    onChangeConfig({ endAyah: clamped });
    setEndAyahText(String(clamped));
  };

  const maxAllowedEnd = Math.min(surahMeta.ayahCount, config.startAyah + 9);

  const handleStartInputChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 3);
    setStartAyahText(digits);
    if (!digits) return;
    const parsed = parseInt(digits, 10);
    if (parsed >= 1 && parsed <= surahMeta.ayahCount) {
      applyStartAyah(parsed, false);
    }
  };

  const commitStartInput = () => {
    setEditingField(null);
    const parsed = parseInt(startAyahText, 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      setStartAyahText(String(config.startAyah));
      return;
    }
    const committed = applyStartAyah(parsed, true);
    setStartAyahText(String(committed));
  };

  const handleEndInputChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 3);
    setEndAyahText(digits);
    if (!digits) return;
    const parsed = parseInt(digits, 10);
    if (parsed >= config.startAyah && parsed <= maxAllowedEnd) {
      onChangeConfig({ endAyah: parsed });
    }
  };

  const commitEndInput = () => {
    setEditingField(null);
    const parsed = parseInt(endAyahText, 10);
    if (!Number.isFinite(parsed)) {
      setEndAyahText(String(config.endAyah));
      return;
    }
    const clamped = Math.max(config.startAyah, Math.min(maxAllowedEnd, parsed));
    onChangeConfig({ endAyah: clamped });
    setEndAyahText(String(clamped));
  };

  const startDraftNum = startAyahText ? parseInt(startAyahText, 10) : NaN;
  const endDraftNum = endAyahText ? parseInt(endAyahText, 10) : NaN;
  const endDraftOutOfRange =
    editingField === 'end' &&
    endAyahText !== '' &&
    (!Number.isFinite(endDraftNum) || endDraftNum < config.startAyah || endDraftNum > maxAllowedEnd);
  const startDraftOutOfRange =
    editingField === 'start' &&
    startAyahText !== '' &&
    (!Number.isFinite(startDraftNum) || startDraftNum < 1 || startDraftNum > surahMeta.ayahCount);

  const rangeCount = config.endAyah - config.startAyah + 1;

  return (
    <div className="h-full flex flex-col lg:flex-row bg-[#F6F4EF] dark:bg-[#061312] text-[#14201D] dark:text-[#F3EFE6] overflow-y-auto lg:overflow-hidden animate-view-enter">
      {/* Left / Top: Live Preview Stage */}
      <section className="shrink-0 lg:flex-1 flex flex-col items-center justify-center px-4 pt-4 pb-3 lg:p-6 gap-3.5 bg-[radial-gradient(ellipse_at_top,_rgba(229,198,112,0.12),_transparent_62%)] bg-[#ECEAE2]/75 dark:bg-[#040E0D] border-b lg:border-b-0 lg:border-r border-[#14201D]/10 dark:border-white/8">
        <div
          className={`relative w-full rounded-2xl overflow-hidden bg-[#031B1A] ambient-stage border border-black/15 dark:border-[#E5C670]/22 transition-[aspect-ratio,max-width] duration-300 ${
            config.aspectRatio === '1:1'
              ? 'max-w-[260px] sm:max-w-[300px] lg:max-w-[360px] xl:max-w-[390px] aspect-square'
              : config.aspectRatio === '4:5'
                ? 'max-w-[250px] sm:max-w-[290px] lg:max-w-[345px] xl:max-w-[375px] aspect-[4/5]'
                : 'max-w-[235px] sm:max-w-[270px] lg:max-w-[330px] xl:max-w-[360px] aspect-[9/16]'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={previewDims.width}
            height={previewDims.height}
            className="h-full w-full block"
          />

          {/* Preview-only Safe Zone guide for IG Reels / TikTok / YouTube Shorts */}
          {safeZoneGuide !== 'none' && !loadingAyahs && !ayahsError && (() => {
            const spec =
              safeZoneGuide === 'tiktok'
                ? { label: 'TikTok', topH: '10%', rightW: '17%', rightB: '24%', rightH: '46%', bottomH: '24%' }
                : safeZoneGuide === 'shorts'
                  ? { label: 'Shorts', topH: '9%', rightW: '16%', rightB: '20%', rightH: '44%', bottomH: '20%' }
                  : { label: 'Reels', topH: '11%', rightW: '15%', rightB: '22%', rightH: '40%', bottomH: '22%' };
            return (
              <div
                className="absolute inset-0 pointer-events-none select-none"
                aria-hidden="true"
              >
                {/* Top UI zone */}
                <div
                  style={{ height: spec.topH }}
                  className="absolute inset-x-0 top-0 bg-black/38 border-b border-dashed border-[#E5C670]/85 flex items-center justify-center"
                >
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-[#E5C670]">
                    Header {spec.label}
                  </span>
                </div>
                {/* Right action rail (like/comment/share) */}
                <div
                  style={{ width: spec.rightW, bottom: spec.rightB, height: spec.rightH }}
                  className="absolute right-0 bg-black/38 border-l border-t border-b border-dashed border-[#E5C670]/85 flex flex-col items-center justify-center gap-2.5"
                >
                  <span className="h-4 w-4 rounded-full border border-[#E5C670]/75" />
                  <span className="h-4 w-4 rounded-full border border-[#E5C670]/75" />
                  <span className="h-4 w-4 rounded-full border border-[#E5C670]/75" />
                  <span className="text-[7px] font-semibold uppercase tracking-wider text-[#E5C670]">
                    Ikon
                  </span>
                </div>
                {/* Bottom caption & handle zone */}
                <div
                  style={{ height: spec.bottomH }}
                  className="absolute inset-x-0 bottom-0 bg-black/38 border-t border-dashed border-[#E5C670]/85 flex flex-col items-center justify-center px-3 text-center gap-0.5"
                >
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-[#E5C670]">
                    Area Caption {spec.label}
                  </span>
                  <span className="text-[8px] text-white/75">
                    Hanya panduan pratinjau (tidak ikut diekspor)
                  </span>
                </div>
              </div>
            );
          })()}

          {loadingAyahs && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white">
              <Loader2 className="h-6 w-6 animate-spin text-[#E5C670]" />
              <span className="text-xs">Memuat ayat...</span>
            </div>
          )}

          {!loadingAyahs && ayahsError && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center p-5 text-center text-white gap-3">
              <p className="text-xs leading-relaxed text-amber-200">{ayahsError}</p>
              <button
                type="button"
                onClick={onRetryLoadAyahs}
                className="min-h-[38px] px-4 rounded-lg bg-[#E5C670] text-[#051B19] text-xs font-semibold cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}
        </div>

        {/* Optional preview phase switch (only shown when Intro, Hook, Hikmah, or Outro is enabled) */}
        {(config.showIntro || config.showHook || (config.showHikmahCard && hasHikmahText) || config.showOutro) && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8 flex-wrap justify-center">
            {config.showIntro && (
              <button
                type="button"
                onClick={() => {
                  stopPreview();
                  setPreviewPhase('intro');
                }}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                  previewPhase === 'intro'
                    ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                    : 'opacity-65'
                }`}
              >
                Intro
              </button>
            )}
            {config.showHook && (
              <button
                type="button"
                onClick={() => {
                  stopPreview();
                  setPreviewPhase('hook');
                }}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                  previewPhase === 'hook'
                    ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                    : 'opacity-65'
                }`}
              >
                Hook
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopPreview();
                setPreviewPhase('ayah');
              }}
              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                previewPhase === 'ayah'
                  ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                  : 'opacity-65'
              }`}
            >
              Ayat
            </button>
            {config.showHikmahCard && hasHikmahText && (
              <button
                type="button"
                onClick={() => {
                  stopPreview();
                  setPreviewPhase('hikmah');
                }}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                  previewPhase === 'hikmah'
                    ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                    : 'opacity-65'
                }`}
              >
                Hikmah
              </button>
            )}
            {config.showOutro && (
              <button
                type="button"
                onClick={() => {
                  stopPreview();
                  setPreviewPhase('outro');
                }}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                  previewPhase === 'outro'
                    ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                    : 'opacity-65'
                }`}
              >
                Outro
              </button>
            )}
          </div>
        )}

        {/* Lightweight preview scrubber (0-100%) to inspect motion, atmosphere, and long-ayah split */}
        {ayahs.length > 0 && previewPhase === 'ayah' && !isPreviewPlaying && (
          <div className="w-full max-w-[330px] xl:max-w-[360px] flex items-center gap-2.5 px-1">
            <span className="text-[10px] opacity-55 tabular-nums w-8 shrink-0">
              {scrubValue}%
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={scrubValue}
              aria-label="Geser posisi pratinjau efek dan sorot kata"
              onChange={(e) => {
                const v = Number(e.target.value);
                setScrubValue(v);
                const prog = v / 100;
                previewProgressRef.current = prog;
                renderCurrentCanvasFrame(prog, previewIdxRef.current, 'ayah');
              }}
              className="flex-1 h-1.5 accent-[#E5C670] cursor-pointer"
            />
          </div>
        )}

        {/* Preview-only Safe Zone platform picker (visible when guide is active) */}
        {safeZoneGuide !== 'none' && (
          <div className="w-full max-w-[330px] xl:max-w-[360px] flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#14201D]/6 dark:bg-white/6">
            <span className="text-[10px] font-semibold opacity-70 whitespace-nowrap">
              Area Aman
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'none', label: 'Mati' },
                  { id: 'reels', label: 'Reels' },
                  { id: 'tiktok', label: 'TikTok' },
                  { id: 'shorts', label: 'Shorts' },
                ] as { id: SafeZoneGuide; label: string }[]
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSafeZoneGuide(g.id)}
                  className={`min-h-[26px] px-2 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                    safeZoneGuide === g.id
                      ? 'bg-[#E5C670] text-[#051B19]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Preview Controls + Primary Create Video CTA */}
        <div className="w-full max-w-[330px] xl:max-w-[360px] flex items-center gap-2">
          <button
            type="button"
            disabled={loadingAyahs || ayahs.length === 0 || isLoadingPreviewAudio}
            onClick={togglePreview}
            className="min-h-[46px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D2220] text-xs font-semibold hover:bg-[#F9F8F4] dark:hover:bg-[#132E2B] disabled:opacity-50 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            {isLoadingPreviewAudio ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#E5C670]" />
            ) : isPreviewPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            <span>{isPreviewPlaying ? 'Jeda' : 'Pratinjau'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setSafeZoneGuide((prev) =>
                prev === 'none'
                  ? 'reels'
                  : prev === 'reels'
                    ? 'tiktok'
                    : prev === 'tiktok'
                      ? 'shorts'
                      : 'none'
              )
            }
            aria-pressed={safeZoneGuide !== 'none'}
            aria-label="Panduan area aman IG Reels, TikTok, dan YouTube Shorts"
            title="Area Aman Medsos (Pratinjau saja)"
            className={`min-h-[46px] min-w-[44px] px-2.5 inline-flex items-center justify-center rounded-xl border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              safeZoneGuide !== 'none'
                ? 'border-[#E5C670] bg-[#E5C670]/18 text-[#8A6623] dark:text-[#E5C670]'
                : 'border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D2220] opacity-80 hover:opacity-100'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={loadingAyahs || ayahs.length === 0 || savingCover}
            onClick={() => void handleSaveCoverPng()}
            aria-label="Simpan sampul PNG"
            title="Simpan Sampul PNG"
            className="min-h-[46px] min-w-[42px] px-2 inline-flex items-center justify-center rounded-xl border border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D2220] opacity-85 hover:opacity-100 hover:border-[#E5C670] transition-colors cursor-pointer shrink-0 disabled:opacity-45"
          >
            {savingCover ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#E5C670]" />
            ) : (
              <ImageIcon className="h-4 w-4 text-[#9A7426] dark:text-[#E5C670]" />
            )}
          </button>

          <button
            type="button"
            disabled={loadingAyahs || ayahs.length === 0}
            onClick={() => {
              stopPreview();
              onOpenCarousel();
            }}
            aria-label="Ekspor paket gambar slide"
            title="Ekspor Slide Gambar (JPG/PNG)"
            className="min-h-[46px] min-w-[42px] px-2 inline-flex items-center justify-center rounded-xl border border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D2220] opacity-85 hover:opacity-100 hover:border-[#E5C670] transition-colors cursor-pointer shrink-0 disabled:opacity-45"
          >
            <Images className="h-4 w-4 text-[#9A7426] dark:text-[#E5C670]" />
          </button>

          <button
            type="button"
            disabled={loadingAyahs || ayahs.length === 0 || isSelectionLocked}
            onClick={() => {
              stopPreview();
              onGenerateVideo();
            }}
            className={`flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap ${
              isSelectionLocked
                ? 'bg-[#14201D]/12 dark:bg-white/10 text-[#14201D]/70 dark:text-[#F3EFE6]/70'
                : 'btn-gold-primary'
            }`}
          >
            {isSelectionLocked ? (
              <>
                <Lock className="h-4 w-4 shrink-0" />
                <span>Sudah dibuat</span>
              </>
            ) : (
              <>
                <Film className="h-4 w-4 shrink-0" />
                <span>Buat video</span>
              </>
            )}
          </button>
        </div>

        {isSelectionLocked && (
          <div className="w-full max-w-[340px] rounded-xl bg-emerald-600/12 dark:bg-emerald-500/14 border border-emerald-700/25 dark:border-emerald-400/30 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-emerald-900 dark:text-emerald-200">
            <span className="min-w-0 truncate">
              Sudah dibuat video ({usedInSelection.map((a) => `${a.surahNameLatin} ${a.ayahNumber}`).slice(0, 2).join(', ')}
              {usedInSelection.length > 2 ? ` +${usedInSelection.length - 2}` : ''})
            </span>
            <button
              type="button"
              onClick={onGoToTema}
              className="shrink-0 font-semibold underline cursor-pointer whitespace-nowrap"
            >
              Pilih lain
            </button>
          </div>
        )}

        <p className="text-[11px] text-[#14201D]/60 dark:text-[#F3EFE6]/60 text-center tabular-nums">
          {config.aspectRatio} ({config.quality}) ·{' '}
          {isCustomQueue
            ? `${ayahs.length} ayat gabungan`
            : `${surahMeta.nameLatin} ${config.startAyah}${
                config.endAyah !== config.startAyah ? `–${config.endAyah}` : ''
              }`}
          {config.ayahRepeatCount > 1 ? ` ×${config.ayahRepeatCount}` : ''}
          {estimatedDurationSec > 0 ? ` · ~${estimatedDurationSec} dtk` : ''} · {selectedReciter.name}
        </p>
      </section>

      {/* Right / Bottom: Editor Controls */}
      <section className="flex-1 lg:max-w-[480px] xl:max-w-[520px] flex flex-col lg:h-full lg:overflow-hidden bg-[#F6F4EF] dark:bg-[#081615]">
        {/* Editor Tab Bar */}
        <div className="shrink-0 grid grid-cols-4 border-b border-[#14201D]/10 dark:border-white/8 bg-[#F6F4EF] dark:bg-[#081615] px-2 pt-2">
          {(
            [
              { id: 'ayat', label: 'Ayat', icon: Square },
              { id: 'template', label: 'Template', icon: SlidersHorizontal },
              { id: 'latar', label: 'Latar', icon: ImageIcon },
              { id: 'teks', label: 'Teks & Suara', icon: Type },
            ] as { id: StudioTab; label: string; icon: typeof Square }[]
          ).map((t) => {
            const Icon = t.icon;
            const active = editorTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setEditorTab(t.id)}
                className={`min-h-[46px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#E5C670] text-[#9A7426] dark:text-[#E5C670] font-semibold'
                    : 'border-transparent text-[#14201D]/60 dark:text-[#F3EFE6]/60 hover:text-[#14201D] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Panel Content */}
        <div
          key={editorTab}
          className="flex-1 lg:overflow-y-auto p-4 sm:p-6 pb-24 lg:pb-8 space-y-5 animate-view-enter"
        >
          {editorTab === 'ayat' && (
            <>
              {isCustomQueue && (
                <div className="rounded-2xl bg-[#E5C670]/14 border border-[#E5C670]/50 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#8A6623] dark:text-[#E5C670]">
                      Mode Gabungan Favorit ({ayahs.length} ayat)
                    </p>
                    <p className="text-[11px] opacity-75">
                      Menampilkan ayat pilihan khusus (boleh beda surah / tidak berurutan).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClearCustomQueue}
                    className="shrink-0 min-h-[34px] px-3 rounded-lg bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 text-[11px] font-semibold cursor-pointer"
                  >
                    Kembali ke Surah
                  </button>
                </div>
              )}

              {/* 1-Click Smart Auto-Prepare & Moment Presets */}
              <div className="surface-card rounded-2xl bg-gradient-to-br from-[#06322E] to-[#0B4640] text-[#F3EFE6] border border-[#E5C670]/35 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sparkles className="h-4 w-4 text-[#E5C670] shrink-0" />
                    <p className="text-xs font-semibold truncate">Siapkan Otomatis 1 Klik</p>
                  </div>
                  {onPickFreshRandomAyah && (
                    <button
                      type="button"
                      onClick={onPickFreshRandomAyah}
                      className="inline-flex items-center gap-1 min-h-[28px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold cursor-pointer shrink-0"
                    >
                      <Shuffle className="h-3 w-3 text-[#E5C670]" />
                      <span>Acak Baru</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-[#F3EFE6]/78">
                  Pilih otomatis ayat segar, tema, template, qari, font Arab, bingkai, filter warna, efek, dan suara alam yang selaras.
                </p>
                {onAutoPrepareVideo && (
                  <button
                    type="button"
                    onClick={() => onAutoPrepareVideo()}
                    className="w-full min-h-[40px] rounded-xl btn-gold-primary text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Pilih Otomatis Ayat + Tema + Qari</span>
                  </button>
                )}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {MOMENT_PRESETS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onAutoPrepareVideo?.(m.id)}
                      className="min-h-[28px] px-2.5 rounded-lg bg-white/10 hover:bg-[#E5C670] hover:text-[#041C1A] text-[10px] font-semibold transition-colors cursor-pointer"
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {onToggleAutoPickFullStack && (
                  <label className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[10px] text-[#F3EFE6]/85 cursor-pointer">
                    <span>Otomatis selaraskan qari, font &amp; gaya saat ganti ayat</span>
                    <input
                      type="checkbox"
                      checked={autoPickFullStack !== false}
                      onChange={(e) => onToggleAutoPickFullStack(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#E5C670] cursor-pointer"
                    />
                  </label>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="studio-surah-select"
                    className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75"
                  >
                    Pilih Surah
                  </label>
                  <span
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 text-[11px] text-[#14201D]/55 dark:text-[#F3EFE6]/55 tabular-nums"
                  >
                    <bdi dir="rtl" className="font-arabic text-xs leading-none">
                      {surahMeta.nameArabic}
                    </bdi>
                    <span>·</span>
                    <span>{surahMeta.ayahCount} ayat</span>
                  </span>
                </div>

                {/* Searchable surah filter (supports alternate names like Asy-Syarh / Al-Masad) */}
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#14201D]/45 dark:text-[#F3EFE6]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={surahQuery}
                    onChange={(e) => setSurahQuery(e.target.value)}
                    placeholder="Cari nama/nomor surah (mis. Insyirah, Asy-Syarh, 94)..."
                    aria-label="Cari surah"
                    className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 pl-9 pr-9 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50 transition-shadow"
                  />
                  {surahQuery && (
                    <button
                      type="button"
                      onClick={() => setSurahQuery('')}
                      aria-label="Hapus pencarian surah"
                      className="h-7 w-7 absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-lg text-[#14201D]/50 dark:text-[#F3EFE6]/50 hover:bg-[#14201D]/8 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {surahQuery.trim() && filteredSurahs.length > 0 && filteredSurahs.length <= 6 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {filteredSurahs.map((s) => (
                      <button
                        key={s.number}
                        type="button"
                        onClick={() => {
                          handleSurahChange(s.number);
                          setSurahQuery('');
                        }}
                        className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                          s.number === config.surahNumber
                            ? 'bg-[#E5C670]/20 border-[#E5C670] text-[#8A6623] dark:text-[#E5C670]'
                            : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12 hover:border-[#E5C670]'
                        }`}
                      >
                        {s.number}. {s.nameLatin}
                      </button>
                    ))}
                  </div>
                )}

                {surahQuery.trim() && filteredSurahs.length === 0 && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 px-1">
                    Tidak ada surah yang cocok dengan &ldquo;{surahQuery.trim()}&rdquo;.
                  </p>
                )}

                <select
                  id="studio-surah-select"
                  value={config.surahNumber}
                  onChange={(e) => handleSurahChange(Number(e.target.value))}
                  className="w-full min-h-[46px] rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
                >
                  {(filteredSurahs.some((s) => s.number === config.surahNumber)
                    ? filteredSurahs
                    : [surahMeta, ...filteredSurahs]
                  ).map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {s.nameLatin} — {s.meaningId} ({s.ayahCount} ayat)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="start-ayah-input"
                    className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75 flex items-center justify-between"
                  >
                    <span>Ayat Mulai</span>
                    <span className="text-[10px] font-normal opacity-55 tabular-nums">
                      1–{surahMeta.ayahCount}
                    </span>
                  </label>
                  <div className="flex items-stretch rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 overflow-hidden focus-within:ring-2 focus-within:ring-[#E5C670]/50">
                    <button
                      type="button"
                      disabled={config.startAyah <= 1}
                      onClick={() => handleStartAyahChange(config.startAyah - 1)}
                      aria-label="Kurangi ayat mulai"
                      className="min-w-[38px] min-h-[44px] flex items-center justify-center border-r border-[#14201D]/10 dark:border-white/10 hover:bg-[#14201D]/5 dark:hover:bg-white/6 disabled:opacity-35 cursor-pointer shrink-0"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      id="start-ayah-input"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      value={startAyahText}
                      onFocus={(e) => {
                        setEditingField('start');
                        e.currentTarget.select();
                      }}
                      onChange={(e) => handleStartInputChange(e.target.value)}
                      onBlur={commitStartInput}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      className="w-full min-w-0 min-h-[44px] bg-transparent px-2 text-center text-sm font-semibold tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={config.startAyah >= surahMeta.ayahCount}
                      onClick={() => handleStartAyahChange(config.startAyah + 1)}
                      aria-label="Tambah ayat mulai"
                      className="min-w-[38px] min-h-[44px] flex items-center justify-center border-l border-[#14201D]/10 dark:border-white/10 hover:bg-[#14201D]/5 dark:hover:bg-white/6 disabled:opacity-35 cursor-pointer shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {startDraftOutOfRange && (
                    <p className="text-[10px] text-amber-700 dark:text-amber-300 tabular-nums">
                      Masukkan angka 1–{surahMeta.ayahCount}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="end-ayah-input"
                    className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75 flex items-center justify-between"
                  >
                    <span>Ayat Selesai</span>
                    <span className="text-[10px] font-normal opacity-55 tabular-nums">
                      {config.startAyah}–{maxAllowedEnd}
                    </span>
                  </label>
                  <div className="flex items-stretch rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 overflow-hidden focus-within:ring-2 focus-within:ring-[#E5C670]/50">
                    <button
                      type="button"
                      disabled={config.endAyah <= config.startAyah}
                      onClick={() => handleEndAyahChange(config.endAyah - 1)}
                      aria-label="Kurangi ayat selesai"
                      className="min-w-[38px] min-h-[44px] flex items-center justify-center border-r border-[#14201D]/10 dark:border-white/10 hover:bg-[#14201D]/5 dark:hover:bg-white/6 disabled:opacity-35 cursor-pointer shrink-0"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      id="end-ayah-input"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      value={endAyahText}
                      onFocus={(e) => {
                        setEditingField('end');
                        e.currentTarget.select();
                      }}
                      onChange={(e) => handleEndInputChange(e.target.value)}
                      onBlur={commitEndInput}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      className="w-full min-w-0 min-h-[44px] bg-transparent px-2 text-center text-sm font-semibold tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={config.endAyah >= maxAllowedEnd}
                      onClick={() => handleEndAyahChange(config.endAyah + 1)}
                      aria-label="Tambah ayat selesai"
                      className="min-w-[38px] min-h-[44px] flex items-center justify-center border-l border-[#14201D]/10 dark:border-white/10 hover:bg-[#14201D]/5 dark:hover:bg-white/6 disabled:opacity-35 cursor-pointer shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {endDraftOutOfRange && (
                    <p className="text-[10px] text-amber-700 dark:text-amber-300 tabular-nums">
                      Rentang {config.startAyah}–{maxAllowedEnd}
                    </p>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#14201D]/60 dark:text-[#F3EFE6]/60 tabular-nums -mt-2">
                {rangeCount} ayat dipilih (maksimal 10 ayat berurutan).
              </p>
              {activePassage && (
                isPartialPassage ? (
                  <div className="rounded-xl bg-amber-500/12 border border-amber-500/40 px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 truncate tabular-nums">
                        Satu makna utuh: {activePassage.title} ({activePassage.startAyah}–{activePassage.endAyah})
                      </p>
                      <p className="text-[10.5px] opacity-80 line-clamp-2">
                        {activePassage.reflectionId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleSurahChange(
                          activePassage.surahNumber,
                          activePassage.startAyah,
                          activePassage.endAyah
                        )
                      }
                      className="shrink-0 min-h-[34px] px-3 rounded-lg bg-amber-600 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap tabular-nums"
                    >
                      Lengkapi {activePassage.endAyah - activePassage.startAyah + 1} ayat
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#E5C670]/10 dark:bg-[#0D201E] border border-[#E5C670]/30 px-3.5 py-2.5 space-y-0.5">
                    <p className="text-[11px] font-semibold text-[#8A6623] dark:text-[#E5C670]">
                      Makna Utuh · {activePassage.title}
                    </p>
                    <p className="text-[11px] opacity-75 leading-relaxed">
                      {activePassage.reflectionId}
                    </p>
                  </div>
                )
              )}
              {(rangeCount >= 8 || estimatedDurationSec > 90) && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 -mt-1">
                  Perkiraan durasi ~{estimatedDurationSec} dtk.
                  {config.quality === '1080p'
                    ? ' Untuk 8–10 ayat di HP, pertimbangkan 720p agar render lebih cepat dan ukuran file hemat.'
                    : ' Pastikan layar HP tetap menyala saat membuat video panjang.'}
                </p>
              )}

              {/* 1-tap Surah-Adaptive Theme Shortcut */}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#0D201E] border border-[#E5C670]/35 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-8 w-8 rounded-lg shrink-0 border border-white/20"
                    style={{ background: recommendedTemplate.previewBg }}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold truncate">
                      Cocok untuk {surahMeta.nameLatin}: {recommendedTemplate.name}
                    </p>
                    <p className="text-[10px] opacity-65 truncate">{surahThemeRec.themeLabel}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={applySurahTheme}
                  className="shrink-0 min-h-[34px] px-3 rounded-lg bg-[#E5C670]/18 hover:bg-[#E5C670]/30 text-[#8A6623] dark:text-[#E5C670] text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
                >
                  {isUsingRecommendedTheme ? 'Dipakai' : 'Sesuaikan'}
                </button>
              </div>

              {/* Quick Picks */}
              <div className="space-y-2 pt-2 border-t border-[#14201D]/8 dark:border-white/8">
                <p className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75">
                  Pilihan Populer
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PICKS.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => handleSurahChange(q.surah, q.start, q.end)}
                      className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#0D201E] border border-[#14201D]/10 dark:border-white/10 text-xs font-medium hover:border-[#E5C670] transition-colors cursor-pointer"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preview of selected ayahs list with bookmark & remove buttons */}
              {ayahs.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#14201D]/8 dark:border-white/8">
                  <p className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75">
                    Urutan Ayat di Video &amp; Slide
                  </p>
                  <div className="divide-y divide-[#14201D]/8 dark:divide-white/8 rounded-2xl border border-[#14201D]/10 dark:border-white/10 bg-white dark:bg-[#0D201E] overflow-hidden">
                    {ayahs.map((a, idx) => {
                      const isSaved = bookmarkedIds.has(`${a.surahNumber}:${a.ayahNumber}`);
                      return (
                        <div
                          key={a.id}
                          className={`flex items-start gap-2 px-4 py-3 transition-colors ${
                            previewIdx === idx
                              ? 'bg-[#E5C670]/14'
                              : 'hover:bg-[#14201D]/3 dark:hover:bg-white/4'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewIdx(idx);
                              renderCurrentCanvasFrame(0.28, idx);
                            }}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <p className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C670] tabular-nums">
                              {a.surahNameLatin} : {a.ayahNumber}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed opacity-80 line-clamp-2">
                              {a.translationId}
                            </p>
                          </button>
                          <div className="flex items-center gap-1 shrink-0 pt-0.5">
                            <button
                              type="button"
                              onClick={() => onToggleBookmark(a)}
                              aria-label={isSaved ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                              className={`h-8 w-8 flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                                isSaved
                                  ? 'bg-[#E5C670]/22 text-[#9A7426] dark:text-[#E5C670]'
                                  : 'opacity-45 hover:opacity-100 hover:bg-[#14201D]/8 dark:hover:bg-white/8'
                              }`}
                            >
                              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                            </button>
                            {isCustomQueue && (
                              <button
                                type="button"
                                onClick={() => onRemoveFromCustomQueue(a.id)}
                                aria-label="Keluarkan dari daftar gabungan"
                                className="h-8 w-8 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {editorTab === 'template' && (
            <div className="space-y-4">
              {/* Surah Theme Recommendation Card */}
              <div className="surface-card rounded-2xl bg-white dark:bg-[#0D201E] border border-[#E5C670]/45 p-4 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className="h-12 w-12 rounded-xl shrink-0 border border-white/20 flex items-center justify-center"
                    style={{ background: recommendedTemplate.previewBg }}
                  >
                    <Palette
                      className="h-5 w-5"
                      style={{ color: recommendedTemplate.accentColor }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-[#9A7426] dark:text-[#E5C670]">
                      Rekomendasi Otomatis · QS. {surahMeta.nameLatin} ({config.startAyah}
                      {config.endAyah > config.startAyah ? `–${config.endAyah}` : ''})
                    </p>
                    <p className="text-sm font-semibold mt-0.5">{surahThemeRec.themeLabel}</p>
                    <p className="text-xs opacity-70 mt-1 leading-relaxed">
                      {surahThemeRec.reason}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2 text-[10px] font-medium opacity-80">
                      <span className="px-2 py-0.5 rounded-md bg-[#14201D]/6 dark:bg-white/8">
                        Template: {recommendedTemplate.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#14201D]/6 dark:bg-white/8">
                        Suara: {getAmbientSoundLabel(surahThemeRec.ambientSound)}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#14201D]/6 dark:bg-white/8">
                        Efek:{' '}
                        {AMBIENT_EFFECT_OPTIONS.find((e) => e.id === surahThemeRec.ambientEffect)
                          ?.label ?? 'Cahaya'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#14201D]/6 dark:bg-white/8">
                        Gerak:{' '}
                        {BG_MOTION_OPTIONS.find((m) => m.id === surahThemeRec.bgMotion)?.label ??
                          'Zoom Masuk'}
                      </span>
                      {surahThemeRec.reciterId && (
                        <span className="px-2 py-0.5 rounded-md bg-[#14201D]/6 dark:bg-white/8">
                          Qari: {getReciterById(surahThemeRec.reciterId).name.split(' ')[0]}
                        </span>
                      )}
                      {surahThemeRec.arabicFont && (
                        <span className="px-2 py-0.5 rounded-md bg-[#14201D]/6 dark:bg-white/8">
                          Khat:{' '}
                          {ARABIC_FONT_OPTIONS.find((f) => f.id === surahThemeRec.arabicFont)
                            ?.label ?? 'Amiri'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={applySurahTheme}
                  className="w-full min-h-[40px] rounded-xl btn-gold-primary text-xs font-semibold cursor-pointer"
                >
                  {isUsingRecommendedTheme
                    ? `Aktif: ${recommendedTemplate.name} + Paket Efek Otomatis`
                    : `Otomatiskan Semua Efek (${recommendedTemplate.name})`}
                </button>
                <div className="pt-2 border-t border-[#14201D]/8 dark:border-white/8">
                  <SmallToggle
                    label="Otomatis sesuaikan efek, qari, khat, bingkai & suara sesuai isi surah"
                    checked={config.autoMatchTheme !== false}
                    onChange={(v) => onChangeConfig({ autoMatchTheme: v })}
                  />
                </div>
              </div>

              {/* Saved Favorite Style Presets */}
              <div className="surface-card rounded-2xl bg-white dark:bg-[#0D201E] border border-[#14201D]/10 dark:border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bookmark className="h-4 w-4 text-[#9A7426] dark:text-[#E5C670]" />
                    <p className="text-xs font-semibold">Preset Tampilan Favorit</p>
                  </div>
                  <span className="text-[11px] opacity-55 tabular-nums">
                    {stylePresets.length} tersimpan
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={presetNameInput}
                    onChange={(e) => setPresetNameInput(e.target.value)}
                    placeholder="Nama preset (mis. Konten Pagi)..."
                    className="flex-1 min-h-[40px] rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/12 dark:border-white/12 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
                  />
                  <button
                    type="button"
                    onClick={handleSavePreset}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#E5C670]/20 hover:bg-[#E5C670]/35 text-[#8A6623] dark:text-[#E5C670] text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                  >
                    Simpan
                  </button>
                </div>
                {stylePresets.length === 0 ? (
                  <p className="text-[11px] opacity-60">
                    Simpan kombinasi template, latar, qari, ukuran teks, ikon medsos, intro/outro untuk dipakai ulang 1 ketuk.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {stylePresets.map((preset) => {
                      const pTpl = getTemplateById(preset.templateId);
                      return (
                        <div
                          key={preset.id}
                          className="flex items-center gap-2 rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/8 dark:border-white/8 px-3 py-2"
                        >
                          <span
                            className="h-7 w-7 rounded-lg shrink-0 border border-white/15"
                            style={{ background: pTpl.previewBg }}
                          />
                          <button
                            type="button"
                            onClick={() => handleApplyPreset(preset)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <p className="text-xs font-semibold truncate">{preset.name}</p>
                            <p className="text-[10px] opacity-60 truncate">
                              {pTpl.name} · {getReciterById(preset.reciterId).name.split(' ')[0]}
                              {preset.showIntro || preset.showOutro ? ' · Intro/Outro' : ''}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyPreset(preset)}
                            className="min-h-[30px] px-2.5 rounded-lg bg-[#E5C670]/18 text-[#8A6623] dark:text-[#E5C670] text-[11px] font-semibold cursor-pointer shrink-0"
                          >
                            Pakai
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyPresetCode(preset)}
                            aria-label={`Salin kode preset ${preset.name}`}
                            title="Salin kode preset"
                            className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 cursor-pointer shrink-0"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePreset(preset.id)}
                            aria-label={`Hapus preset ${preset.name}`}
                            className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="pt-2 border-t border-[#14201D]/8 dark:border-white/8 space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowPresetCodeBox((v) => !v)}
                    className="text-[11px] font-medium text-[#9A7426] dark:text-[#E5C670] underline cursor-pointer"
                  >
                    {showPresetCodeBox ? 'Tutup impor kode preset' : 'Impor preset dari kode (RQ1:...)'}
                  </button>
                  {showPresetCodeBox && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={presetCodeInput}
                        onChange={(e) => setPresetCodeInput(e.target.value)}
                        placeholder="Tempel kode RQ1:..."
                        className="flex-1 min-h-[36px] rounded-xl bg-[#F6F4EF] dark:bg-[#061312] border border-[#14201D]/12 dark:border-white/12 px-2.5 text-[11px] font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleImportPresetCode}
                        className="min-h-[36px] px-3 rounded-xl bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        Impor
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs text-[#14201D]/65 dark:text-[#F3EFE6]/65">
                Atau pilih manual salah satu dari {VIDEO_TEMPLATES.length} template di bawah ini:
              </p>
              <div className="grid grid-cols-2 gap-3">
                {VIDEO_TEMPLATES.map((tpl) => {
                  const selected = config.templateId === tpl.id;
                  const isMatch = tpl.id === surahThemeRec.templateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          templateId: tpl.id,
                          scrimOpacity: tpl.defaultScrim,
                        })
                      }
                      className={`surface-card text-left rounded-2xl p-2 border transition-all cursor-pointer ${
                        selected
                          ? 'border-[#E5C670] ring-2 ring-[#E5C670]/35 bg-white dark:bg-[#0D201E]'
                          : 'border-[#14201D]/10 dark:border-white/10 bg-white/70 dark:bg-[#0C1D1B] hover:border-[#E5C670]/50'
                      }`}
                    >
                      <div
                        className="h-24 w-full rounded-xl flex flex-col items-center justify-center p-2 text-center relative overflow-hidden"
                        style={{ background: tpl.previewBg }}
                      >
                        {tpl.frameStyle === 'mihrab' && (
                          <div
                            className="absolute inset-2.5 rounded-t-full border-2 pointer-events-none"
                            style={{ borderColor: tpl.accentColor, opacity: 0.55 }}
                          />
                        )}
                        <span
                          className="font-arabic text-base"
                          style={{ color: tpl.arabicColor }}
                        >
                          بِسْمِ اللَّهِ
                        </span>
                        <span
                          className="text-[10px] mt-1"
                          style={{ color: tpl.accentColor }}
                        >
                          {tpl.themeTag}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <p className="text-xs font-semibold truncate">{tpl.name}</p>
                        {isMatch && (
                          <span className="text-[9px] font-semibold text-[#9A7426] dark:text-[#E5C670] shrink-0">
                            Cocok
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] opacity-60 line-clamp-2 leading-snug">
                        {tpl.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {editorTab === 'latar' && (
            <div className="space-y-5">
              {/* Custom Upload Photo or Video */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75">
                  Latar dari Galeri HP / Komputer
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadPhoto(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/*"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadVideo(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl border border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D201E] text-xs font-medium hover:border-[#E5C670] cursor-pointer"
                  >
                    <Upload className="h-4 w-4 text-[#9A7426] dark:text-[#E5C670]" />
                    <span>Unggah Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl border border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D201E] text-xs font-medium hover:border-[#E5C670] cursor-pointer"
                  >
                    <Video className="h-4 w-4 text-[#9A7426] dark:text-[#E5C670]" />
                    <span>Unggah Video</span>
                  </button>
                </div>
                {(config.background.kind === 'photo' || config.background.kind === 'video') &&
                  config.background.customName && (
                    <div className="flex items-center justify-between text-xs text-[#9A7426] dark:text-[#E5C670] pt-1">
                      <span className="truncate">Aktif: {config.background.customName}</span>
                      {config.background.kind === 'video' && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeConfig({
                              background: {
                                ...config.background,
                                customVideoMuted: !config.background.customVideoMuted,
                              },
                            })
                          }
                          className="underline shrink-0 ml-2 cursor-pointer"
                        >
                          {config.background.customVideoMuted !== false
                            ? 'Suara latar: Mati'
                            : 'Suara latar: Aktif'}
                        </button>
                      )}
                    </div>
                  )}
              </div>

              {/* Built-in Vertical Photos */}
              <div className="space-y-2 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75">
                    Foto Latar Tema ({REEL_BACKDROPS.length})
                  </p>
                  <span className="text-[11px] opacity-55">Rasio 9:16 siap pakai</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {REEL_BACKDROPS.map((b) => {
                    const selected =
                      config.background.kind === 'preset' &&
                      config.background.presetId === b.id;
                    const isRec = b.id === surahThemeRec.backdropId;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            background: {
                              ...config.background,
                              kind: 'preset',
                              presetId: b.id,
                            },
                          })
                        }
                        aria-label={`${b.label} — ${b.themeHint}`}
                        className={`group relative aspect-[9/16] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                          selected
                            ? 'border-[#E5C670] ring-2 ring-[#E5C670]/30 scale-[1.02]'
                            : 'border-transparent opacity-85 hover:opacity-100'
                        }`}
                        style={{ background: b.fallbackGradient }}
                      >
                        <img
                          src={b.src}
                          alt={b.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-1.5 pt-5 pb-1.5 text-left">
                          <p className="text-[10px] font-semibold text-white leading-tight truncate">
                            {b.label}
                          </p>
                          <p className="text-[9px] text-[#E5C670] leading-tight truncate">
                            {isRec ? 'Cocok surah ini' : b.themeHint}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Curated Gradients */}
              <div className="space-y-2 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <p className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75">
                  Warna Gradasi Polos
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {GRADIENT_BACKGROUNDS.map((g) => {
                    const selected =
                      config.background.kind === 'gradient' &&
                      config.background.gradientId === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            background: {
                              ...config.background,
                              kind: 'gradient',
                              gradientId: g.id,
                            },
                          })
                        }
                        className={`h-14 rounded-xl border-2 text-[11px] font-medium flex items-end p-2 transition-all cursor-pointer ${
                          selected ? 'border-[#E5C670]' : 'border-transparent'
                        } ${g.id === 'perkamen' ? 'text-[#2B2218]' : 'text-white'}`}
                        style={{
                          background: `linear-gradient(180deg, ${g.stops[0]} 0%, ${g.stops[1]} 55%, ${g.stops[2]} 100%)`,
                        }}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrim opacity slider */}
              <div className="space-y-2 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {getTemplateById(config.templateId).isLightSurface
                      ? 'Ketebalan Lapisan Terang'
                      : 'Kegelapan Lapisan Latar'}
                  </span>
                  <span className="tabular-nums opacity-70">
                    {Math.round(config.scrimOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={0.9}
                  step={0.05}
                  value={config.scrimOpacity}
                  onChange={(e) => onChangeConfig({ scrimOpacity: Number(e.target.value) })}
                  className="w-full accent-[#E5C670] cursor-pointer"
                />
              </div>
            </div>
          )}

          {editorTab === 'teks' && (
            <div className="space-y-5">
              {/* Qari */}
              <div className="space-y-1.5">
                <label
                  htmlFor="studio-reciter"
                  className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75"
                >
                  Suara Qari
                </label>
                <select
                  id="studio-reciter"
                  value={config.reciterId}
                  onChange={(e) => {
                    const nextReciterId = e.target.value;
                    const savedOffset = reciterSyncOffsets?.[nextReciterId];
                    onChangeConfig({
                      reciterId: nextReciterId,
                      ...(typeof savedOffset === 'number'
                        ? { audioSyncOffsetSec: savedOffset }
                        : { audioSyncOffsetSec: 0 }),
                    });
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
                >
                  {RECITERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.style})
                    </option>
                  ))}
                </select>
                {typeof reciterSyncOffsets?.[config.reciterId] === 'number' &&
                  reciterSyncOffsets[config.reciterId] !== 0 && (
                    <p className="text-[10px] text-[#9A7426] dark:text-[#E5C670] tabular-nums">
                      Kalibrasi tersimpan untuk qari ini:{' '}
                      {reciterSyncOffsets[config.reciterId] >= 0 ? '+' : ''}
                      {reciterSyncOffsets[config.reciterId].toFixed(1)}d
                    </p>
                  )}
              </div>

              {/* Word Highlight (Perkiraan) */}
              <div className="space-y-2 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75">
                    Sorot kata (perkiraan)
                  </span>
                  <span className="text-[11px] opacity-55">Mengikuti durasi suara</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                  {HIGHLIGHT_OPTIONS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onChangeConfig({ highlightStyle: h.id })}
                      className={`min-h-[38px] rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        config.highlightStyle === h.id
                          ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670] shadow-xs'
                          : 'text-[#14201D]/65 dark:text-[#F3EFE6]/65'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Account Handle & Social Footer Bar */}
              <div className="space-y-2.5 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="account-handle"
                    className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75"
                  >
                    Nama Akun &amp; Ikon Medsos
                  </label>
                  <span className="text-[11px] opacity-55">
                    {config.handlePosition === 'top' ? 'Di atas video' : 'Paling bawah video'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    id="account-handle"
                    type="text"
                    value={config.accountHandle}
                    onChange={(e) => onChangeConfig({ accountHandle: e.target.value })}
                    placeholder="@namaakun"
                    className="flex-1 min-h-[42px] rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
                  />
                  <div className="flex p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8 shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ handlePosition: 'bottom' })}
                      className={`px-2.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                        config.handlePosition !== 'top'
                          ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                          : 'opacity-65'
                      }`}
                    >
                      Bawah
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ handlePosition: 'top' })}
                      className={`px-2.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                        config.handlePosition === 'top'
                          ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                          : 'opacity-65'
                      }`}
                    >
                      Atas
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] opacity-60">
                    Tampilkan ikon platform di sebelah nama akun:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SOCIAL_PLATFORM_OPTIONS.map((p) => {
                      const active = (config.socialPlatforms ?? []).includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleSocialPlatform(p.id)}
                          aria-pressed={active}
                          className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#E5C670]/20 border-[#E5C670] text-[#8A6623] dark:text-[#E5C670]'
                              : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12 opacity-65 hover:opacity-100'
                          }`}
                        >
                          {p.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Language & Visibility Toggles */}
              <div className="space-y-3 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Bahasa Terjemahan</span>
                  <div className="flex p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                    {(
                      [
                        { id: 'id', label: 'ID' },
                        { id: 'en', label: 'EN' },
                        { id: 'both', label: 'ID+EN' },
                      ] as { id: LanguageMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeConfig({ languageMode: m.id })}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                          config.languageMode === m.id
                            ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                            : 'opacity-65'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <SmallToggle
                    label="Teks Arab"
                    checked={config.showArabic}
                    onChange={(v) => onChangeConfig({ showArabic: v })}
                  />
                  <SmallToggle
                    label="Terjemahan"
                    checked={config.showTranslation}
                    onChange={(v) => onChangeConfig({ showTranslation: v })}
                  />
                  <SmallToggle
                    label="Transliterasi"
                    checked={config.showTransliteration}
                    onChange={(v) => onChangeConfig({ showTransliteration: v })}
                  />
                  <SmallToggle
                    label="Nama Surah"
                    checked={config.showReference}
                    onChange={(v) => onChangeConfig({ showReference: v })}
                  />
                  <div className="col-span-2">
                    <SmallToggle
                      label="Sorot Kata Kunci di Terjemahan (emas lembut)"
                      checked={config.highlightKeywords !== false}
                      onChange={(v) => onChangeConfig({ highlightKeywords: v })}
                    />
                  </div>
                </div>
              </div>

              {/* Font Sizes */}
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">Ukuran Arab</span>
                    <span className="tabular-nums opacity-65">{config.arabicSize}</span>
                  </div>
                  <input
                    type="range"
                    min={46}
                    max={92}
                    step={2}
                    value={config.arabicSize}
                    onChange={(e) => onChangeConfig({ arabicSize: Number(e.target.value) })}
                    className="w-full accent-[#E5C670] cursor-pointer"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">Ukuran Arti</span>
                    <span className="tabular-nums opacity-65">{config.translationSize}</span>
                  </div>
                  <input
                    type="range"
                    min={24}
                    max={44}
                    step={2}
                    value={config.translationSize}
                    onChange={(e) => onChangeConfig({ translationSize: Number(e.target.value) })}
                    className="w-full accent-[#E5C670] cursor-pointer"
                  />
                </div>
              </div>

              {/* Text Vertical Position & Fine Offset */}
              <div className="space-y-2.5 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Posisi Teks di Layar</span>
                  <div className="flex p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                    {(
                      [
                        { id: 'top', label: 'Atas' },
                        { id: 'center', label: 'Tengah' },
                        { id: 'bottom', label: 'Bawah' },
                      ] as { id: TextPosition; label: string }[]
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => onChangeConfig({ textPosition: pos.id })}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                          config.textPosition === pos.id
                            ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                            : 'opacity-65'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="opacity-70">Geser Halus Vertikal</span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums opacity-70">{config.textOffsetY}px</span>
                      {config.textOffsetY !== 0 && (
                        <button
                          type="button"
                          onClick={() => onChangeConfig({ textOffsetY: 0 })}
                          className="inline-flex items-center gap-1 text-[#9A7426] dark:text-[#E5C670] font-medium cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={10}
                    value={config.textOffsetY}
                    onChange={(e) => onChangeConfig({ textOffsetY: Number(e.target.value) })}
                    className="w-full accent-[#E5C670] cursor-pointer"
                  />
                </div>
              </div>

              {/* Aspect Ratio Format */}
              <div className="space-y-2 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Format Rasio Video &amp; Slide</span>
                  <span className="text-[11px] opacity-55">
                    {config.aspectRatio === '9:16'
                      ? 'Reels / TikTok / Shorts'
                      : config.aspectRatio === '4:5'
                        ? 'Feed Instagram'
                        : 'Kotak WA / FB'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                  {(
                    [
                      { id: '9:16', label: '9:16 Vertikal' },
                      { id: '4:5', label: '4:5 Feed' },
                      { id: '1:1', label: '1:1 Kotak' },
                    ] as { id: AspectRatioId; label: string }[]
                  ).map((ar) => (
                    <button
                      key={ar.id}
                      type="button"
                      onClick={() => onChangeConfig({ aspectRatio: ar.id })}
                      className={`min-h-[38px] rounded-lg text-xs font-medium cursor-pointer tabular-nums ${
                        config.aspectRatio === ar.id
                          ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670] shadow-xs'
                          : 'opacity-65'
                      }`}
                    >
                      {ar.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Ambient Nature Sound */}
              <div className="space-y-2.5 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <Volume2 className="h-3.5 w-3.5 text-[#9A7426] dark:text-[#E5C670]" />
                    <span>Suara Latar Tenang (Opsional)</span>
                  </span>
                  <span className="text-[11px] opacity-55">Offline · Sangat Pelan</span>
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                  {AMBIENT_SOUND_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onChangeConfig({ ambientSound: opt.id });
                        if (isPreviewPlaying) {
                          startAmbientPreview(opt.id, config.ambientVolume);
                        }
                      }}
                      className={`min-h-[36px] rounded-lg text-xs font-medium cursor-pointer ${
                        config.ambientSound === opt.id
                          ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670] shadow-xs'
                          : 'opacity-65'
                      }`}
                    >
                      {opt.short}
                    </button>
                  ))}
                </div>
                {config.ambientSound !== 'none' && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] opacity-70">
                      <span>Volume suara alam (tetap di bawah qari)</span>
                      <span className="tabular-nums">{Math.round(config.ambientVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.35}
                      step={0.02}
                      value={config.ambientVolume}
                      onChange={(e) => onChangeConfig({ ambientVolume: Number(e.target.value) })}
                      className="w-full accent-[#E5C670] cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Quality & Speed */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold">Resolusi Video</span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                    {(['720p', '1080p'] as VideoQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onChangeConfig({ quality: q })}
                        className={`min-h-[36px] rounded-lg text-xs font-medium tabular-nums cursor-pointer ${
                          config.quality === q
                            ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                            : 'opacity-65'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold">Kecepatan Bacaan</span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                    {[0.9, 1, 1.15].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => onChangeConfig({ playbackRate: r })}
                        className={`min-h-[36px] rounded-lg text-xs font-medium tabular-nums cursor-pointer ${
                          config.playbackRate === r
                            ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                            : 'opacity-65'
                        }`}
                      >
                        {r}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Calm Pause & Ayah Repeat */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold">Jeda Antar Ayat</span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                    {(
                      [
                        { val: 0.3, label: '0,3d' },
                        { val: 0.5, label: '0,5d' },
                        { val: 1, label: '1d' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => onChangeConfig({ ayahPauseSec: opt.val })}
                        className={`min-h-[36px] rounded-lg text-xs font-medium tabular-nums cursor-pointer ${
                          config.ayahPauseSec === opt.val
                            ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                            : 'opacity-65'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold">Ulang Tiap Ayat</span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                    {([1, 2, 3] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onChangeConfig({ ayahRepeatCount: cnt })}
                        className={`min-h-[36px] rounded-lg text-xs font-medium tabular-nums cursor-pointer ${
                          config.ayahRepeatCount === cnt
                            ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670]'
                            : 'opacity-65'
                        }`}
                      >
                        {cnt}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Optional Intro, Hook, Hikmah & Outro Cards */}
              <div className="space-y-2.5 pt-3 border-t border-[#14201D]/8 dark:border-white/8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#14201D]/75 dark:text-[#F3EFE6]/75">
                    Kartu Pembuka, Hook, Hikmah &amp; Penutup
                  </span>
                  <span className="text-[11px] opacity-55">Opsional · ±2–3 dtk</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <SmallToggle
                    label="Intro Basmalah"
                    checked={config.showIntro}
                    onChange={(v) => {
                      onChangeConfig({ showIntro: v });
                      if (v) {
                        stopPreview();
                        setPreviewPhase('intro');
                      }
                    }}
                  />
                  <SmallToggle
                    label="Kalimat Hook"
                    checked={Boolean(config.showHook)}
                    onChange={(v) => {
                      onChangeConfig({ showHook: v });
                      if (v) {
                        stopPreview();
                        setPreviewPhase('hook');
                      }
                    }}
                  />
                  <SmallToggle
                    label="Kartu Hikmah"
                    checked={Boolean(config.showHikmahCard)}
                    onChange={(v) => {
                      onChangeConfig({ showHikmahCard: v });
                      if (v && hasHikmahText) {
                        stopPreview();
                        setPreviewPhase('hikmah');
                      }
                    }}
                  />
                  <SmallToggle
                    label="Outro Penutup"
                    checked={config.showOutro}
                    onChange={(v) => {
                      onChangeConfig({ showOutro: v });
                      if (v) {
                        stopPreview();
                        setPreviewPhase('outro');
                      }
                    }}
                  />
                </div>
                {config.showHook && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="hook-text-input"
                        className="text-[11px] font-medium opacity-70"
                      >
                        Kalimat pembuka (Hook)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeConfig({
                            hookText: getThemeHookSuggestion(activeAyahMood ?? ayahs[0]?.mood),
                          });
                          stopPreview();
                          setPreviewPhase('hook');
                        }}
                        className="text-[11px] font-semibold text-[#9A7426] dark:text-[#E5C670] hover:underline cursor-pointer"
                      >
                        Saran Tema
                      </button>
                    </div>
                    <input
                      id="hook-text-input"
                      type="text"
                      value={config.hookText ?? ''}
                      onChange={(e) => onChangeConfig({ hookText: e.target.value })}
                      placeholder={getThemeHookSuggestion(activeAyahMood ?? ayahs[0]?.mood)}
                      maxLength={85}
                      className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 px-3.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
                    />
                  </div>
                )}
                {config.showHikmahCard && (
                  <p className="text-[11px] opacity-65 px-0.5">
                    {hasHikmahText
                      ? 'Menampilkan ringkasan hikmah/tafsir ayat sebelum penutup.'
                      : 'Ayat pilihan ini belum memiliki ringkasan hikmah singkat, sehingga kartu akan dilewati otomatis.'}
                  </p>
                )}
                {config.showOutro && (
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <span className="text-[11px] font-medium opacity-70">Gaya penutup</span>
                      <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#14201D]/6 dark:bg-white/8">
                        {(
                          [
                            { id: 'custom', label: 'Teks' },
                            { id: 'doa', label: 'Doa' },
                            { id: 'simpan', label: 'Simpan' },
                            { id: 'renungan', label: 'Renung' },
                            { id: 'lanjut', label: 'Lanjut' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              onChangeConfig({ outroPreset: opt.id });
                              stopPreview();
                              setPreviewPhase('outro');
                            }}
                            className={`min-h-[32px] rounded-lg text-[10px] font-semibold cursor-pointer ${
                              (config.outroPreset ?? 'custom') === opt.id
                                ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670] shadow-xs'
                                : 'opacity-65'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {(config.outroPreset ?? 'custom') === 'custom' && (
                      <div className="space-y-1">
                        <label
                          htmlFor="outro-text-input"
                          className="text-[11px] font-medium opacity-70"
                        >
                          Kalimat penutup outro
                        </label>
                        <input
                          id="outro-text-input"
                          type="text"
                          value={config.outroText}
                          onChange={(e) => onChangeConfig({ outroText: e.target.value })}
                          placeholder="Semoga bermanfaat"
                          maxLength={60}
                          className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/12 dark:border-white/12 px-3.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5C670]/50"
                        />
                      </div>
                    )}
                  </div>
                )}
                {(config.showIntro || config.showHook || config.showHikmahCard || config.showOutro) && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-medium opacity-70">Durasi kartu</span>
                    <div className="flex gap-1 p-0.5 rounded-lg bg-[#14201D]/6 dark:bg-white/8">
                      {[1.5, 2.1, 3, 4].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => onChangeConfig({ introOutroDurationSec: sec })}
                          className={`min-h-[30px] px-2 rounded-md text-[10px] font-semibold tabular-nums cursor-pointer ${
                            Math.abs((config.introOutroDurationSec ?? 2.1) - sec) < 0.15
                              ? 'bg-white dark:bg-[#16312E] text-[#14201D] dark:text-[#E5C670] shadow-xs'
                              : 'opacity-65'
                          }`}
                        >
                          {String(sec).replace('.', ',')}d
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Collapsible Efek Lanjutan (Atmosphere, Motion, Transition, Progress Bar, Ornaments) */}
              <div className="pt-3 border-t border-[#14201D]/10 dark:border-white/8">
                <button
                  type="button"
                  onClick={() => setShowAdvancedEffects((v) => !v)}
                  className="w-full min-h-[42px] px-3.5 flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/10 dark:border-white/10 text-xs font-semibold cursor-pointer hover:border-[#E5C670]/50 transition-colors"
                >
                  <span>Efek Lanjutan (Atmosfer, Transisi, Ornamen)</span>
                  {showAdvancedEffects ? (
                    <ChevronUp className="h-4 w-4 opacity-70 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 opacity-70 shrink-0" />
                  )}
                </button>

                {showAdvancedEffects && (
                  <div className="mt-3 space-y-4">
                    {/* Efek Atmosfer */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium opacity-70">Efek Atmosfer</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {AMBIENT_EFFECT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeConfig({ ambientEffect: opt.id })}
                            className={`min-h-[34px] px-2 rounded-xl text-[10px] font-semibold border cursor-pointer transition-colors ${
                              (config.ambientEffect ?? 'dust') === opt.id
                                ? 'bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] border-transparent'
                                : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Penyesuaian Sinkronisasi Sorot Kata */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-medium opacity-70">
                          Geser Waktu Sorot Kata (per qari)
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold tabular-nums">
                            {(config.audioSyncOffsetSec ?? 0) >= 0 ? '+' : ''}
                            {(config.audioSyncOffsetSec ?? 0).toFixed(1)}d
                          </span>
                          {(config.audioSyncOffsetSec ?? 0) !== 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                onChangeConfig({ audioSyncOffsetSec: 0 });
                                onSaveReciterSyncOffset?.(config.reciterId, 0);
                              }}
                              className="text-[10px] text-[#9A7426] dark:text-[#E5C670] underline cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        type="range"
                        min={-0.8}
                        max={0.8}
                        step={0.1}
                        value={config.audioSyncOffsetSec ?? 0}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          onChangeConfig({ audioSyncOffsetSec: val });
                          onSaveReciterSyncOffset?.(config.reciterId, val);
                        }}
                        aria-label="Penyesuaian waktu sorot kata terhadap suara qari"
                        className="w-full accent-[#E5C670] cursor-pointer"
                      />
                      <p className="text-[10px] opacity-55">
                        Tersimpan otomatis khusus untuk {selectedReciter.name}. Kiri = lebih cepat, kanan = lebih lambat.
                      </p>
                    </div>

                    {/* Gerak Latar Foto */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium opacity-70">Gerak Latar Foto</span>
                      <div className="grid grid-cols-4 gap-1">
                        {BG_MOTION_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              onChangeConfig({
                                bgMotion: opt.id,
                                slowZoomBg: opt.id !== 'none',
                              })
                            }
                            className={`min-h-[34px] px-1 rounded-xl text-[10px] font-semibold border cursor-pointer transition-colors ${
                              (config.bgMotion ?? (config.slowZoomBg === false ? 'none' : 'zoom-in')) ===
                              opt.id
                                ? 'bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] border-transparent'
                                : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Transisi Antar Ayat */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium opacity-70">Transisi Antar Ayat</span>
                      <div className="grid grid-cols-4 gap-1">
                        {TRANSITION_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeConfig({ transitionStyle: opt.id })}
                            className={`min-h-[36px] px-1 rounded-xl text-[10px] font-semibold border cursor-pointer transition-colors ${
                              (config.transitionStyle ?? 'slide-up') === opt.id
                                ? 'bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] border-transparent'
                                : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Garis Progres, Ornamen Sudut & Ayat Panjang */}
                    <div className="space-y-2">
                      <span className="text-[11px] font-medium opacity-70">
                        Posisi garis progres durasi video
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'none', label: 'Mati' },
                            { id: 'bottom', label: 'Bawah' },
                            { id: 'top', label: 'Atas' },
                          ] as { id: ProgressBarPosition; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeConfig({ progressBarPosition: opt.id })}
                            className={`min-h-[36px] rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                              (config.progressBarPosition ?? 'bottom') === opt.id
                                ? 'bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] border-transparent'
                                : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <SmallToggle
                          label="Ornamen Sudut"
                          checked={config.cornerOrnament !== false}
                          onChange={(v) => onChangeConfig({ cornerOrnament: v })}
                        />
                        <SmallToggle
                          label="Pecah Ayat Panjang"
                          checked={config.splitLongAyah !== false}
                          onChange={(v) => onChangeConfig({ splitLongAyah: v })}
                        />
                        <SmallToggle
                          label="Normalisasi Volume"
                          checked={config.normalizeAudio !== false}
                          onChange={(v) => onChangeConfig({ normalizeAudio: v })}
                        />
                        <SmallToggle
                          label="Mode Quote (Sorot Arti)"
                          checked={Boolean(config.quoteCardMode)}
                          onChange={(v) => onChangeConfig({ quoteCardMode: v })}
                        />
                        <SmallToggle
                          label="Render Aman (Android)"
                          checked={Boolean(config.safeRenderMode)}
                          onChange={(v) => onChangeConfig({ safeRenderMode: v })}
                        />
                      </div>
                    </div>

                    {/* Gaya Kaligrafi Arab */}
                    <div className="space-y-1.5 pt-2 border-t border-[#14201D]/8 dark:border-white/8">
                      <span className="text-[11px] font-medium opacity-70">Gaya Kaligrafi Arab</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {ARABIC_FONT_OPTIONS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => onChangeConfig({ arabicFont: f.id })}
                            className={`min-h-[36px] px-2 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
                              (config.arabicFont ?? 'amiri') === f.id
                                ? 'bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] border-transparent'
                                : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Gaya Bingkai Islami */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium opacity-70">Bingkai Islami</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {FRAME_STYLE_OPTIONS.map((fr) => (
                          <button
                            key={fr.id}
                            type="button"
                            onClick={() => onChangeConfig({ frameStyleOverride: fr.id })}
                            className={`min-h-[34px] px-2 rounded-xl text-[10px] font-semibold border cursor-pointer transition-colors ${
                              (config.frameStyleOverride ?? 'auto') === fr.id
                                ? 'bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] border-transparent'
                                : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12'
                            }`}
                          >
                            {fr.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Filter Warna Latar */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium opacity-70">Filter Warna Latar</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {BG_FILTER_OPTIONS.map((fl) => (
                          <button
                            key={fl.id}
                            type="button"
                            onClick={() => onChangeConfig({ bgFilter: fl.id })}
                            className={`min-h-[34px] px-2 rounded-xl text-[10px] font-semibold border cursor-pointer transition-colors ${
                              (config.bgFilter ?? 'none') === fl.id
                                ? 'bg-[#042A27] text-white dark:bg-[#E5C670] dark:text-[#041C1A] border-transparent'
                                : 'bg-white dark:bg-[#0D201E] border-[#14201D]/12 dark:border-white/12'
                            }`}
                          >
                            {fl.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Watermark Logo PNG */}
                    <div className="space-y-2 pt-2 border-t border-[#14201D]/8 dark:border-white/8">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium opacity-70">Watermark Logo (PNG)</span>
                        {config.watermarkDataUrl && (
                          <button
                            type="button"
                            onClick={() => onChangeConfig({ watermarkDataUrl: undefined })}
                            className="text-[10px] text-red-500 font-semibold cursor-pointer"
                          >
                            Hapus Logo
                          </button>
                        )}
                      </div>
                      <input
                        ref={watermarkInputRef}
                        type="file"
                        accept="image/png,image/webp,image/jpeg"
                        className="hidden"
                        onChange={(e) => {
                          handleUploadWatermark(e.target.files?.[0] ?? null);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => watermarkInputRef.current?.click()}
                        className="w-full min-h-[38px] rounded-xl border border-dashed border-[#14201D]/20 dark:border-white/20 text-[11px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer hover:border-[#E5C670]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>{config.watermarkDataUrl ? 'Ganti Logo Watermark' : 'Unggah Logo Transparan'}</span>
                      </button>
                      {config.watermarkDataUrl && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <label className="text-[10px] space-y-1">
                              <span className="opacity-65">Ukuran: {config.watermarkSize ?? 84}px</span>
                              <input
                                type="range"
                                min={48}
                                max={140}
                                value={config.watermarkSize ?? 84}
                                onChange={(e) => onChangeConfig({ watermarkSize: Number(e.target.value) })}
                                className="w-full accent-[#E5C670]"
                              />
                            </label>
                            <label className="text-[10px] space-y-1">
                              <span className="opacity-65">Transparansi: {Math.round((config.watermarkOpacity ?? 0.78) * 100)}%</span>
                              <input
                                type="range"
                                min={0.25}
                                max={1}
                                step={0.05}
                                value={config.watermarkOpacity ?? 0.78}
                                onChange={(e) => onChangeConfig({ watermarkOpacity: Number(e.target.value) })}
                                className="w-full accent-[#E5C670]"
                              />
                            </label>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {(
                              [
                                { id: 'top-left', label: 'Kiri Atas' },
                                { id: 'top-right', label: 'Kanan Atas' },
                                { id: 'bottom-left', label: 'Kiri Bawah' },
                                { id: 'bottom-right', label: 'Kanan Bawah' },
                              ] as { id: WatermarkCorner; label: string }[]
                            ).map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => onChangeConfig({ watermarkCorner: c.id })}
                                className={`min-h-[30px] rounded-lg text-[9px] font-semibold border cursor-pointer ${
                                  (config.watermarkCorner ?? 'top-right') === c.id
                                    ? 'bg-[#E5C670]/22 border-[#E5C670] text-[#8A6623] dark:text-[#E5C670]'
                                    : 'border-[#14201D]/12 dark:border-white/12 opacity-70'
                                }`}
                              >
                                {c.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Alat Cepat: Uji Render 3d & Ekspor Subtitle .SRT */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#14201D]/8 dark:border-white/8">
                      <button
                        type="button"
                        disabled={ayahs.length === 0}
                        onClick={handleExportSrt}
                        className="min-h-[38px] rounded-xl border border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D201E] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#9A7426] dark:text-[#E5C670]" />
                        <span>Ekspor .SRT</span>
                      </button>
                      {onTestRender3s && (
                        <button
                          type="button"
                          disabled={loadingAyahs || ayahs.length === 0}
                          onClick={() => {
                            stopPreview();
                            onTestRender3s();
                          }}
                          className="min-h-[38px] rounded-xl border border-[#14201D]/15 dark:border-white/15 bg-white dark:bg-[#0D201E] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-[#9A7426] dark:text-[#E5C670]" />
                          <span>Uji Render 3d</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function SmallToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="min-h-[42px] px-3 flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#0D201E] border border-[#14201D]/10 dark:border-white/10 text-xs font-medium cursor-pointer"
    >
      <span>{label}</span>
      <span
        className={`h-4 w-7 rounded-full relative transition-colors ${
          checked ? 'bg-[#E5C670]' : 'bg-[#14201D]/20 dark:bg-white/20'
        }`}
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-3.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}
