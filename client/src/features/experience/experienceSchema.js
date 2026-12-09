/**
 * Core schema constants and structural descriptors for OurStory Studio experiences.
 * Plain JavaScript ESM only.
 */

export const CHAPTER_LIMITS = Object.freeze({
  MIN: 1,
  MAX: 10,
  DEFAULT: 5,
});

export const MEDIA_TYPES = Object.freeze({
  IMAGE: 'image',
  VIDEO: 'video',
  IMAGE_GALLERY: 'image_gallery',
  VIDEO_GALLERY: 'video_gallery',
});

export const ASSET_KINDS = Object.freeze({
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
});

export const SUPPORTED_MEDIA_FORMATS = Object.freeze({
  image: Object.freeze(['jpg', 'jpeg', 'png', 'webp']),
  video: Object.freeze(['mp4', 'webm']),
  audio: Object.freeze(['mp3', 'wav', 'aac']),
});

export const TRANSITION_TYPES = Object.freeze([
  'expanding-band',
  'bloom-dissolve',
  'smash-cut',
  'eyelid-shutter',
  'slice-wipe',
  'band-docking',
  'crossfade',
  'zoom',
  'none',
]);

export const CHAPTER_TRANSITIONS = Object.freeze([
  'bloom-dissolve',
  'smash-cut',
  'eyelid-shutter',
  'slice-wipe',
  'crossfade',
  'zoom',
  'none',
]);

export const SIGNATURE_TRANSITION_SEQUENCE = Object.freeze([
  'bloom-dissolve',
  'smash-cut',
  'eyelid-shutter',
  'slice-wipe',
  'band-docking',
]);

export const OBJECT_FIT_OPTIONS = Object.freeze(['cover', 'contain', 'fill']);

export const OBJECT_POSITION_OPTIONS = Object.freeze([
  'center',
  'top',
  'bottom',
  'left',
  'right',
  '50% 25%',
  '50% 75%',
]);

export const BUTTON_STYLES = Object.freeze([
  'pill-solid',
  'pill-outline',
  'editorial-underline',
  'sharp-minimal',
]);

export const FONT_OPTIONS = Object.freeze({
  display: Object.freeze(['Anton', 'Oswald']),
  caption: Object.freeze(['Cormorant Garamond']),
  interface: Object.freeze(['Inter']),
});

export const ROMAN_NUMERALS = Object.freeze([
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
]);

export const PETAL_STYLES = Object.freeze(['rose', 'jasmine', 'blossom', 'gold', 'none']);

export const PETAL_DENSITIES = Object.freeze(['low', 'medium', 'high']);

export const PARTICLE_DIRECTIONS = Object.freeze([
  'down-left',
  'down-right',
  'down',
  'drift',
  'up',
]);

export const CALLOUT_ALIGNMENTS = Object.freeze(['right', 'left', 'top', 'bottom']);

export const CALLOUT_MODES = Object.freeze(['sequential', 'simultaneous', 'timed']);

export const OVERLAY_DISPLAY_POSITIONS = Object.freeze(['bottom-center', 'center']);

export const HERO_DISPLAY_TITLE_ALIGNS = Object.freeze(['right-offset', 'center']);

export const CHAPTER_ACCENT_COLORS = Object.freeze([
  '#E8C56E',
  '#E898A8',
  '#F5E027',
  '#C41E32',
  '#D4357C',
]);

export const CHAPTER_PETAL_DEFAULTS = Object.freeze([
  Object.freeze({ enabled: true, count: 14, windX: -0.5, windY: 0.7, speed: 0.9, color: null }),
  Object.freeze({ enabled: true, count: 42, windX: -2.6, windY: 0.35, speed: 1.45, color: null }),
  Object.freeze({ enabled: true, count: 16, windX: -0.35, windY: 0.85, speed: 0.85, color: null }),
  Object.freeze({ enabled: false, count: 0, windX: 0, windY: 0.4, speed: 0.5, color: null }),
  Object.freeze({ enabled: true, count: 12, windX: -0.4, windY: 0.65, speed: 0.8, color: null }),
]);

export const HERO_LAYOUTS = Object.freeze(['horizontal-bands']);

export const PUBLISHING_STATUSES = Object.freeze(['draft', 'published']);

export const VISIBILITY_MODES = Object.freeze(['draft', 'unlisted', 'public']);

export const SECONDARY_CTA_MODES = Object.freeze(['chapters', 'letter', 'external', 'none']);

export const RESERVED_SLUGS = Object.freeze([
  'api',
  'admin',
  'dashboard',
  'engine-test',
  'login',
  'preview',
  'register',
  'studio',
]);

export const MAX_GALLERY_ITEMS = 12;
export const MAX_CALLOUTS_PER_CHAPTER = 4;
export const MAX_MICRO_SPECS_PER_CHAPTER = 4;

export const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const BASE64_DATA_URI_REGEX = /^data:(?:[^;]+)?(?:;[^,]+)*;base64,/i;

export const MEDIA_REF_SCHEMA = Object.freeze({
  assetId: { type: 'string', required: false, default: '' },
  kind: { type: 'enum', values: Object.values(ASSET_KINDS), default: ASSET_KINDS.IMAGE },
  format: { type: 'string', required: false, default: 'jpg' },
  url: { type: 'string', required: false, default: '' },
  alt: { type: 'string', required: false, default: '' },
  objectFit: { type: 'enum', values: OBJECT_FIT_OPTIONS, default: 'cover' },
  objectPosition: { type: 'enum', values: OBJECT_POSITION_OPTIONS, default: 'center' },
  cropScale: { type: 'number', min: 1, max: 2, default: 1 },
  posterAssetId: { type: 'string', required: false, default: '' },
  posterUrl: { type: 'string', required: false, default: '' },
});

export const CALLOUT_SCHEMA = Object.freeze({
  id: { type: 'string', required: true },
  label: { type: 'string', required: true },
  text: { type: 'string', required: false, default: '' },
  detail: { type: 'string', required: false, default: '' },
  xPercent: { type: 'number', min: 0, max: 100, default: 50 },
  yPercent: { type: 'number', min: 0, max: 100, default: 50 },
  startTime: { type: 'number', min: 0, required: false, nullable: true, default: null },
  endTime: { type: 'number', min: 0, required: false, nullable: true, default: null },
  showAnchorDot: { type: 'boolean', default: true },
  showConnectingLine: { type: 'boolean', default: true },
  align: { type: 'enum', values: CALLOUT_ALIGNMENTS, default: 'right' },
});

export const CHAPTER_PARTICLES_SCHEMA = Object.freeze({
  enabled: { type: 'boolean', required: false, nullable: true, default: null },
  count: { type: 'number', min: 0, max: 80, required: false, nullable: true, default: null },
  speed: { type: 'number', min: 0.1, max: 5, required: false, nullable: true, default: null },
  direction: { type: 'enum', values: PARTICLE_DIRECTIONS, required: false, nullable: true, default: null },
  color: { type: 'hexColor', required: false, nullable: true, default: null },
  opacity: { type: 'number', min: 0, max: 1, required: false, nullable: true, default: null },
  blur: { type: 'number', min: 0, max: 12, required: false, nullable: true, default: null },
  style: { type: 'enum', values: PETAL_STYLES, required: false, nullable: true, default: null },
});

export const CHAPTER_PETALS_SCHEMA = Object.freeze({
  enabled: { type: 'boolean', required: false, default: true },
  count: { type: 'number', min: 0, max: 80, required: false, default: 14 },
  windX: { type: 'number', min: -10, max: 10, required: false, default: -0.5 },
  windY: { type: 'number', min: -10, max: 10, required: false, default: 0.7 },
  speed: { type: 'number', min: 0.1, max: 5, required: false, default: 0.9 },
  color: { type: 'hexColor', required: false, nullable: true, default: null },
});

export const GALLERY_ITEM_SCHEMA = Object.freeze({
  id: { type: 'string', required: true },
  assetId: { type: 'string', required: false, default: '' },
  kind: { type: 'enum', values: [ASSET_KINDS.IMAGE, ASSET_KINDS.VIDEO], default: ASSET_KINDS.IMAGE },
  format: { type: 'string', required: false, default: 'jpg' },
  url: { type: 'string', required: false, default: '' },
  caption: { type: 'string', required: false, default: '' },
  alt: { type: 'string', required: false, default: '' },
});

export const CHAPTER_ANIMATION_SCHEMA = Object.freeze({
  zoomScale: { type: 'number', min: 1, max: 1.5, default: 1.08 },
  duration: { type: 'number', min: 1, max: 30, default: 8 },
  kenBurns: { type: 'boolean', default: true },
  textReveal: { type: 'boolean', default: true },
});

export const CHAPTER_SCHEMA = Object.freeze({
  id: { type: 'string', required: true },
  index: { type: 'number', min: 0, max: CHAPTER_LIMITS.MAX - 1, required: true },
  chapterNumber: { type: 'number', min: CHAPTER_LIMITS.MIN, max: CHAPTER_LIMITS.MAX, required: true },
  romanNumeral: { type: 'enum', values: ROMAN_NUMERALS, required: true },
  title: { type: 'string', required: true },
  navLabel: { type: 'string', required: true },
  caption: { type: 'string', required: false, default: '' },
  microSpecs: {
    type: 'array',
    itemType: 'string',
    maxItems: MAX_MICRO_SPECS_PER_CHAPTER,
    required: false,
    default: [],
  },
  accentColor: { type: 'hexColor', required: false, nullable: true, default: null },
  mediaType: { type: 'enum', values: Object.values(MEDIA_TYPES), default: MEDIA_TYPES.IMAGE },
  primaryMedia: { type: 'object', schema: MEDIA_REF_SCHEMA, required: true },
  heroPreviewMedia: { type: 'object', schema: MEDIA_REF_SCHEMA, required: false, nullable: true, default: null },
  posterMedia: { type: 'object', schema: MEDIA_REF_SCHEMA, required: false, nullable: true, default: null },
  objectFit: { type: 'enum', values: OBJECT_FIT_OPTIONS, default: 'cover' },
  objectPosition: { type: 'enum', values: OBJECT_POSITION_OPTIONS, default: 'center' },
  transitionType: { type: 'enum', values: TRANSITION_TYPES, default: 'bloom-dissolve' },
  showOverlayDisplayText: { type: 'boolean', default: false },
  overlayDisplayText: { type: 'string', required: false, default: '' },
  overlayDisplayPosition: {
    type: 'enum',
    values: OVERLAY_DISPLAY_POSITIONS,
    required: false,
    default: 'bottom-center',
  },
  calloutMode: {
    type: 'enum',
    values: CALLOUT_MODES,
    required: false,
    default: 'sequential',
  },
  callouts: { type: 'array', itemSchema: CALLOUT_SCHEMA, maxItems: MAX_CALLOUTS_PER_CHAPTER, default: [] },
  gallery: { type: 'array', itemSchema: GALLERY_ITEM_SCHEMA, maxItems: MAX_GALLERY_ITEMS, default: [] },
  animation: { type: 'object', schema: CHAPTER_ANIMATION_SCHEMA, required: true },
  petals: { type: 'object', schema: CHAPTER_PETALS_SCHEMA, required: false, nullable: true, default: null },
  particles: { type: 'object', schema: CHAPTER_PARTICLES_SCHEMA, required: false, nullable: true, default: null },
});

export const EXPERIENCE_SCHEMA = Object.freeze({
  id: { type: 'string', required: true },
  title: { type: 'string', required: true },
  brandWordmark: { type: 'string', required: false, default: 'OURSTORY' },
  recipientName: { type: 'string', required: false, default: '' },
  introduction: { type: 'string', required: false, default: '' },
  theme: Object.freeze({
    mainBackground: { type: 'hexColor', required: true, default: '#080808' },
    surfaceColor: { type: 'hexColor', required: true, default: '#0D0D0F' },
    accentColor: { type: 'hexColor', required: true, default: '#F5E027' },
    headingFont: { type: 'enum', values: FONT_OPTIONS.display, default: 'Anton' },
    captionFont: { type: 'enum', values: FONT_OPTIONS.caption, default: 'Cormorant Garamond' },
    interfaceFont: { type: 'enum', values: FONT_OPTIONS.interface, default: 'Inter' },
    petalColor: { type: 'hexColor', required: true, default: '#F5E027' },
    textPrimary: { type: 'hexColor', required: true, default: '#F5F3EE' },
    textSecondary: { type: 'hexColor', required: true, default: '#8E8C88' },
    buttonStyle: { type: 'enum', values: BUTTON_STYLES, default: 'pill-solid' },
  }),
  navigation: Object.freeze({
    enabled: { type: 'boolean', default: true },
    showRomanNumerals: { type: 'boolean', default: true },
    showAudioToggle: { type: 'boolean', default: true },
    showMenuButton: { type: 'boolean', default: true },
    itemsFromChapters: { type: 'boolean', default: true },
    overviewLabel: { type: 'string', required: false, default: 'OVERVIEW' },
    allLooksLabel: { type: 'string', required: false, default: 'ALL LOOKS' },
    menuLabel: { type: 'string', required: false, default: 'MENU' },
    closeLabel: { type: 'string', required: false, default: 'CLOSE' },
    soundOnLabel: { type: 'string', required: false, default: 'SOUND ON' },
    soundOffLabel: { type: 'string', required: false, default: 'SOUND OFF' },
  }),
  preloader: Object.freeze({
    enabled: { type: 'boolean', default: true },
    wordmark: { type: 'string', required: false, default: '' },
    subtitle: { type: 'string', required: false, default: 'AN EDITORIAL FILM IN CHAPTERS' },
    minDurationMs: { type: 'number', min: 0, max: 10000, default: 1100 },
    maxWaitMs: { type: 'number', min: 500, max: 30000, default: 3200 },
  }),
  hero: Object.freeze({
    enabled: { type: 'boolean', default: true },
    layout: { type: 'enum', values: HERO_LAYOUTS, default: 'horizontal-bands' },
    expandedBandRatio: { type: 'number', min: 0.2, max: 0.85, default: 0.58 },
    displayTitleAlign: {
      type: 'enum',
      values: HERO_DISPLAY_TITLE_ALIGNS,
      required: false,
      default: 'right-offset',
    },
    displayTitle: { type: 'string', required: false, default: 'OUR STORY' },
    subtitle: { type: 'string', required: false, default: '' },
    enterLabel: { type: 'string', required: false, default: 'Enter Experience' },
    scrollHintText: { type: 'string', required: false, default: 'SCROLL TO BEGIN' },
    bandEnterHint: { type: 'string', required: false, default: 'ENTER CHAPTER' },
  }),
  chapters: Object.freeze({
    type: 'array',
    minItems: CHAPTER_LIMITS.MIN,
    maxItems: CHAPTER_LIMITS.MAX,
    itemSchema: CHAPTER_SCHEMA,
  }),
  effects: Object.freeze({
    floatingPetals: { type: 'boolean', default: true },
    particleEffects: { type: 'boolean', default: true },
    textReveals: { type: 'boolean', default: true },
    imageZoom: { type: 'boolean', default: true },
    floatingCallouts: { type: 'boolean', default: true },
    cinematicTransitions: { type: 'boolean', default: true },
    chapterCaptionAnimations: { type: 'boolean', default: true },
    petalStyle: { type: 'enum', values: PETAL_STYLES, default: 'rose' },
    petalDensity: { type: 'enum', values: PETAL_DENSITIES, default: 'medium' },
  }),
  audio: Object.freeze({
    enabled: { type: 'boolean', default: false },
    assetId: { type: 'string', required: false, default: '' },
    url: { type: 'string', required: false, default: '' },
    title: { type: 'string', required: false, default: '' },
    format: { type: 'enum', values: SUPPORTED_MEDIA_FORMATS.audio, default: 'mp3' },
    volume: { type: 'number', min: 0, max: 1, default: 0.65 },
    loop: { type: 'boolean', default: true },
  }),
  ending: Object.freeze({
    headline: { type: 'string', required: false, default: 'Until the next' },
    headlineLine1: { type: 'string', required: false, default: '' },
    headlineLine2Prefix: { type: 'string', required: false, default: '' },
    accentWord: { type: 'string', required: false, default: 'chapter' },
    message: { type: 'string', required: false, default: '' },
    primaryCtaText: { type: 'string', required: false, default: 'Replay Story' },
    secondaryCtaText: { type: 'string', required: false, default: 'Explore Chapters' },
    secondaryCtaMode: { type: 'enum', values: SECONDARY_CTA_MODES, default: 'chapters' },
    secondaryCtaUrl: { type: 'string', required: false, default: '' },
    letterTitle: { type: 'string', required: false, default: 'A Personal Note' },
    letterBody: { type: 'string', required: false, default: '' },
    backToStartLabel: { type: 'string', required: false, default: 'Back to Start' },
    showDockedThumbnails: { type: 'boolean', default: true },
    showRevisitThumbnails: { type: 'boolean', default: true },
    digitals: { type: 'array', itemSchema: MEDIA_REF_SCHEMA, required: false, default: [] },
    finalMedia: { type: 'object', schema: MEDIA_REF_SCHEMA, required: false, nullable: true, default: null },
  }),
  publishing: Object.freeze({
    slug: { type: 'string', required: true },
    status: { type: 'enum', values: PUBLISHING_STATUSES, default: 'draft' },
    visibility: { type: 'enum', values: VISIBILITY_MODES, default: 'draft' },
    isPublic: { type: 'boolean', default: false },
    passcodeProtected: { type: 'boolean', default: false },
  }),
});
