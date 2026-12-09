import { DESIGN_TOKENS } from '../../data/designTokens.js';
import { extractFormatFromUrl, inferMediaKind } from '../media/mediaUtils.js';
import {
  ASSET_KINDS,
  BUTTON_STYLES,
  CALLOUT_MODES,
  CHAPTER_ACCENT_COLORS,
  CHAPTER_LIMITS,
  CHAPTER_PETAL_DEFAULTS,
  CHAPTER_TRANSITIONS,
  HERO_DISPLAY_TITLE_ALIGNS,
  MAX_MICRO_SPECS_PER_CHAPTER,
  MEDIA_TYPES,
  OVERLAY_DISPLAY_POSITIONS,
  ROMAN_NUMERALS,
} from './experienceSchema.js';

/**
 * Generates a unique identifier using crypto.randomUUID when available,
 * falling back to a timestamp + pseudo-random suffix.
 */
export function generateId(prefix = 'id') {
  const safePrefix = typeof prefix === 'string' && prefix.trim() ? prefix.trim() : 'id';
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `${safePrefix}-${globalThis.crypto.randomUUID()}`;
  }
  const timePart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${safePrefix}-${timePart}-${randomPart}`;
}

export function createMediaRef(overrides = {}) {
  const source =
    typeof overrides === 'string'
      ? { url: overrides }
      : overrides && typeof overrides === 'object'
        ? overrides
        : {};
  const url = typeof source.url === 'string' ? source.url : '';
  const inferredKind = inferMediaKind(url);
  const kind = source.kind || inferredKind || ASSET_KINDS.IMAGE;
  const inferredFormat = extractFormatFromUrl(url);
  const defaultFormat =
    kind === ASSET_KINDS.VIDEO ? 'mp4' : kind === ASSET_KINDS.AUDIO ? 'mp3' : 'jpg';

  return {
    assetId: source.assetId ?? '',
    kind,
    format: source.format ?? (inferredFormat || defaultFormat),
    url,
    alt: source.alt ?? '',
    objectFit: source.objectFit ?? 'cover',
    objectPosition: source.objectPosition ?? 'center',
    cropScale:
      typeof source.cropScale === 'number' && Number.isFinite(source.cropScale)
        ? Math.max(1, Math.min(2, source.cropScale))
        : 1,
    posterAssetId: source.posterAssetId ?? '',
    posterUrl: source.posterUrl ?? '',
  };
}

export function createDefaultTheme(overrides = {}) {
  return {
    mainBackground: DESIGN_TOKENS.colors.obsidian,
    surfaceColor: DESIGN_TOKENS.colors.surface,
    accentColor: DESIGN_TOKENS.colors.accentYellow,
    headingFont: DESIGN_TOKENS.fonts.display[0],
    captionFont: DESIGN_TOKENS.fonts.serif[0],
    interfaceFont: DESIGN_TOKENS.fonts.sans[0],
    petalColor: DESIGN_TOKENS.colors.accentYellow,
    textPrimary: DESIGN_TOKENS.colors.textPrimary,
    textSecondary: DESIGN_TOKENS.colors.textSecondary,
    buttonStyle: BUTTON_STYLES[0],
    ...(overrides && typeof overrides === 'object' ? overrides : {}),
  };
}

export function createDefaultNavigation(overrides = {}) {
  return {
    enabled: true,
    showRomanNumerals: true,
    showAudioToggle: true,
    showMenuButton: true,
    itemsFromChapters: true,
    overviewLabel: 'OVERVIEW',
    allLooksLabel: 'ALL LOOKS',
    menuLabel: 'MENU',
    closeLabel: 'CLOSE',
    soundOnLabel: 'SOUND ON',
    soundOffLabel: 'SOUND OFF',
    ...(overrides && typeof overrides === 'object' ? overrides : {}),
  };
}

export function createDefaultPreloader(overrides = {}) {
  return {
    enabled: true,
    wordmark: '',
    subtitle: 'AN EDITORIAL FILM IN CHAPTERS',
    minDurationMs: 1100,
    maxWaitMs: 3200,
    ...(overrides && typeof overrides === 'object' ? overrides : {}),
  };
}

export function createDefaultHero(overrides = {}) {
  const source = overrides && typeof overrides === 'object' ? overrides : {};
  return {
    enabled: true,
    layout: 'horizontal-bands',
    displayTitle: 'OUR STORY',
    subtitle: 'An interactive editorial film in chapters',
    enterLabel: 'Enter Experience',
    scrollHintText: 'SCROLL TO BEGIN',
    bandEnterHint: 'ENTER CHAPTER',
    ...source,
    expandedBandRatio:
      typeof source.expandedBandRatio === 'number' && Number.isFinite(source.expandedBandRatio)
        ? source.expandedBandRatio
        : 0.58,
    displayTitleAlign: HERO_DISPLAY_TITLE_ALIGNS.includes(source.displayTitleAlign)
      ? source.displayTitleAlign
      : 'right-offset',
  };
}

export function createDefaultEffects(overrides = {}) {
  return {
    floatingPetals: true,
    particleEffects: true,
    textReveals: true,
    imageZoom: true,
    floatingCallouts: true,
    cinematicTransitions: true,
    chapterCaptionAnimations: true,
    petalStyle: 'rose',
    petalDensity: 'medium',
    ...(overrides && typeof overrides === 'object' ? overrides : {}),
  };
}

export function createDefaultAudio(overrides = {}) {
  return {
    enabled: false,
    assetId: '',
    url: '',
    title: 'Ambient Score',
    format: 'mp3',
    volume: 0.65,
    loop: true,
    ...(overrides && typeof overrides === 'object' ? overrides : {}),
  };
}

export function createDefaultEnding(overrides = {}) {
  const source = overrides && typeof overrides === 'object' ? overrides : {};
  const headline = source.headline ?? 'Until the next';
  const headlineLine1 =
    typeof source.headlineLine1 === 'string' && source.headlineLine1.trim() !== ''
      ? source.headlineLine1
      : headline;
  const headlineLine2Prefix =
    typeof source.headlineLine2Prefix === 'string' ? source.headlineLine2Prefix : '';
  const digitals = Array.isArray(source.digitals)
    ? source.digitals.map((item) => createMediaRef(item))
    : [];

  return {
    accentWord: 'chapter',
    message:
      'Replace this dedication with a personal note that stays with your recipient after the final frame.',
    primaryCtaText: 'Replay Story',
    secondaryCtaText: 'Browse Chapters',
    secondaryCtaMode: 'chapters',
    secondaryCtaUrl: '',
    letterTitle: 'A Personal Note',
    letterBody: '',
    backToStartLabel: 'Back to Start',
    showDockedThumbnails: true,
    finalMedia: null,
    ...source,
    headline,
    headlineLine1,
    headlineLine2Prefix,
    showRevisitThumbnails: source.showRevisitThumbnails !== false,
    digitals,
  };
}

export function createDefaultPublishing(overrides = {}) {
  return {
    slug: 'our-story',
    status: 'draft',
    visibility: 'draft',
    isPublic: false,
    passcodeProtected: false,
    ...(overrides && typeof overrides === 'object' ? overrides : {}),
  };
}

function normalizeCallout(callout = {}) {
  const startTime =
    typeof callout.startTime === 'number' && Number.isFinite(callout.startTime) && callout.startTime >= 0
      ? callout.startTime
      : null;
  const endTime =
    typeof callout.endTime === 'number' && Number.isFinite(callout.endTime) && callout.endTime >= 0
      ? callout.endTime
      : null;

  return {
    id: callout.id || generateId('callout'),
    label: callout.label ?? callout.text ?? 'Detail Note',
    detail: callout.detail ?? '',
    xPercent: typeof callout.xPercent === 'number' ? callout.xPercent : 50,
    yPercent: typeof callout.yPercent === 'number' ? callout.yPercent : 50,
    startTime,
    endTime,
    showAnchorDot: callout.showAnchorDot !== false,
    showConnectingLine: callout.showConnectingLine !== false,
    align: callout.align || 'right',
  };
}

function normalizeGalleryItem(item = {}) {
  const kind = item.kind === ASSET_KINDS.VIDEO ? ASSET_KINDS.VIDEO : ASSET_KINDS.IMAGE;
  return {
    id: item.id || generateId('gal'),
    assetId: item.assetId ?? '',
    kind,
    format: item.format ?? (kind === ASSET_KINDS.VIDEO ? 'mp4' : 'jpg'),
    url: item.url ?? '',
    caption: item.caption ?? '',
    alt: item.alt ?? '',
  };
}

export function createDefaultChapterPetals(overrides = {}, index = 0) {
  const safeIndex = Number.isInteger(index) ? Math.max(0, index) : 0;
  const preset = CHAPTER_PETAL_DEFAULTS[safeIndex % CHAPTER_PETAL_DEFAULTS.length];
  const source = overrides && typeof overrides === 'object' ? overrides : {};

  return {
    enabled: typeof source.enabled === 'boolean' ? source.enabled : preset.enabled,
    count:
      typeof source.count === 'number' && Number.isFinite(source.count)
        ? Math.max(0, Math.min(80, Math.round(source.count)))
        : preset.count,
    windX:
      typeof source.windX === 'number' && Number.isFinite(source.windX)
        ? Math.max(-10, Math.min(10, source.windX))
        : preset.windX,
    windY:
      typeof source.windY === 'number' && Number.isFinite(source.windY)
        ? Math.max(-10, Math.min(10, source.windY))
        : preset.windY,
    speed:
      typeof source.speed === 'number' && Number.isFinite(source.speed)
        ? Math.max(0.1, Math.min(5, source.speed))
        : preset.speed,
    color: source.color !== undefined ? source.color : preset.color,
  };
}

function normalizeMicroSpecs(microSpecs) {
  if (!Array.isArray(microSpecs)) return [];
  return microSpecs
    .map((spec) => (typeof spec === 'string' ? spec.trim().toUpperCase() : ''))
    .filter(Boolean)
    .slice(0, MAX_MICRO_SPECS_PER_CHAPTER);
}

export function createDefaultChapter(overrides = {}, index = 0) {
  const source = overrides && typeof overrides === 'object' ? overrides : {};
  const numericIndex = Number.isInteger(index) ? index : Number.isInteger(source.index) ? source.index : 0;
  const safeIndex = Math.max(0, Math.min(CHAPTER_LIMITS.MAX - 1, numericIndex));
  const chapterNumber = safeIndex + 1;
  const romanNumeral = ROMAN_NUMERALS[safeIndex] || 'I';

  const mediaType = source.mediaType ?? MEDIA_TYPES.IMAGE;
  const isVideoPrimary =
    mediaType === MEDIA_TYPES.VIDEO || mediaType === MEDIA_TYPES.VIDEO_GALLERY;

  const objectFit = source.objectFit ?? 'cover';
  const objectPosition = source.objectPosition ?? 'center';
  const defaultAccentColor =
    CHAPTER_ACCENT_COLORS[safeIndex % CHAPTER_ACCENT_COLORS.length] || null;

  const primaryMedia = createMediaRef({
    kind: isVideoPrimary ? ASSET_KINDS.VIDEO : ASSET_KINDS.IMAGE,
    format: isVideoPrimary ? 'mp4' : 'jpg',
    assetId: `placeholder-ch-${chapterNumber}`,
    objectFit,
    objectPosition,
    alt: source.title ? `${source.title} scene media` : `Chapter ${romanNumeral} scene media`,
    ...(source.primaryMedia || {}),
  });

  const heroPreviewMedia = source.heroPreviewMedia
    ? createMediaRef({
        objectFit,
        objectPosition,
        ...source.heroPreviewMedia,
      })
    : null;

  const posterMedia = source.posterMedia
    ? createMediaRef({
        kind: ASSET_KINDS.IMAGE,
        format: 'jpg',
        objectFit,
        objectPosition,
        ...source.posterMedia,
      })
    : null;

  const defaultTransition = CHAPTER_TRANSITIONS[safeIndex % CHAPTER_TRANSITIONS.length];

  return {
    id: source.id || generateId('ch'),
    index: safeIndex,
    chapterNumber,
    romanNumeral,
    title: source.title ?? `Chapter ${romanNumeral}`,
    navLabel: source.navLabel ?? `Scene ${romanNumeral}`,
    caption: source.caption ?? 'Add a short editorial caption for this chapter.',
    microSpecs: normalizeMicroSpecs(source.microSpecs),
    accentColor: source.accentColor !== undefined ? source.accentColor : defaultAccentColor,
    mediaType,
    primaryMedia,
    heroPreviewMedia,
    posterMedia,
    objectFit,
    objectPosition,
    transitionType: source.transitionType ?? defaultTransition,
    showOverlayDisplayText: Boolean(source.showOverlayDisplayText),
    overlayDisplayText: source.overlayDisplayText ?? '',
    overlayDisplayPosition: OVERLAY_DISPLAY_POSITIONS.includes(source.overlayDisplayPosition)
      ? source.overlayDisplayPosition
      : 'bottom-center',
    calloutMode: CALLOUT_MODES.includes(source.calloutMode) ? source.calloutMode : 'sequential',
    callouts: Array.isArray(source.callouts) ? source.callouts.map(normalizeCallout) : [],
    gallery: Array.isArray(source.gallery) ? source.gallery.map(normalizeGalleryItem) : [],
    animation: {
      zoomScale: 1.08,
      duration: 8,
      kenBurns: true,
      textReveal: true,
      ...(source.animation && typeof source.animation === 'object' ? source.animation : {}),
    },
    petals: createDefaultChapterPetals(source.petals, safeIndex),
    particles:
      source.particles && typeof source.particles === 'object'
        ? { ...source.particles }
        : null,
  };
}

export function createBaseExperience(overrides = {}) {
  const source = overrides && typeof overrides === 'object' ? overrides : {};
  const rawChapters =
    Array.isArray(source.chapters) && source.chapters.length > 0
      ? source.chapters.slice(0, CHAPTER_LIMITS.MAX)
      : [{}];

  const chapters = rawChapters.map((chapter, idx) => createDefaultChapter(chapter, idx));

  return {
    id: source.id || generateId('exp'),
    title: source.title ?? 'Untitled Experience',
    brandWordmark: source.brandWordmark ?? 'OURSTORY',
    recipientName: source.recipientName ?? 'Recipient',
    introduction:
      source.introduction ??
      'An editorial chapter-by-chapter story built with replaceable media and typography.',
    theme: createDefaultTheme(source.theme),
    navigation: createDefaultNavigation(source.navigation),
    preloader: createDefaultPreloader(source.preloader),
    hero: createDefaultHero(source.hero),
    chapters,
    effects: createDefaultEffects(source.effects),
    audio: createDefaultAudio(source.audio),
    ending: createDefaultEnding(source.ending),
    publishing: createDefaultPublishing(source.publishing),
  };
}
