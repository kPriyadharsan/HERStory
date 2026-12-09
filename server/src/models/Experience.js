import mongoose from 'mongoose';

const BASE64_DATA_URI_REGEX = /^data:(?:[^;]+)?(?:;[^,]+)*;base64,/i;
const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const rejectBase64Validator = {
  validator(value) {
    return typeof value !== 'string' || !BASE64_DATA_URI_REGEX.test(value.trim());
  },
  message: 'Embedded base64 media payloads are not allowed.',
};

const hexColorValidator = {
  validator(value) {
    return !value || HEX_COLOR_REGEX.test(value);
  },
  message: 'Must be a valid hex color (#RGB or #RRGGBB).',
};

const mediaRefSchema = new mongoose.Schema(
  {
    assetId: { type: String, trim: true, default: '' },
    kind: { type: String, enum: ['image', 'video', 'audio'], default: 'image' },
    format: { type: String, trim: true, lowercase: true, default: 'jpg' },
    url: { type: String, trim: true, default: '', validate: rejectBase64Validator },
    alt: { type: String, trim: true, maxlength: 180, default: '' },
    objectFit: { type: String, enum: ['cover', 'contain', 'fill'], default: 'cover' },
    objectPosition: { type: String, trim: true, default: 'center' },
    cropScale: { type: Number, min: 1, max: 2, default: 1 },
    posterAssetId: { type: String, trim: true, default: '' },
    posterUrl: { type: String, trim: true, default: '', validate: rejectBase64Validator },
  },
  { _id: false }
);

const calloutSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true, maxlength: 48 },
    text: { type: String, trim: true, maxlength: 48, default: '' },
    detail: { type: String, trim: true, maxlength: 180, default: '' },
    xPercent: { type: Number, min: 0, max: 100, default: 50 },
    yPercent: { type: Number, min: 0, max: 100, default: 50 },
    startTime: { type: Number, min: 0, default: null },
    endTime: { type: Number, min: 0, default: null },
    showAnchorDot: { type: Boolean, default: true },
    showConnectingLine: { type: Boolean, default: true },
    align: { type: String, enum: ['right', 'left', 'top', 'bottom'], default: 'right' },
  },
  { _id: false }
);

const galleryItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    assetId: { type: String, trim: true, default: '' },
    kind: { type: String, enum: ['image', 'video'], default: 'image' },
    format: { type: String, trim: true, lowercase: true, default: 'jpg' },
    url: { type: String, trim: true, default: '', validate: rejectBase64Validator },
    caption: { type: String, trim: true, maxlength: 220, default: '' },
    alt: { type: String, trim: true, maxlength: 180, default: '' },
  },
  { _id: false }
);

const chapterPetalsSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: null },
    count: { type: Number, min: 0, max: 80, default: null },
    windX: { type: Number, min: -10, max: 10, default: null },
    windY: { type: Number, min: -10, max: 10, default: null },
    speed: { type: Number, min: 0.1, max: 5, default: null },
    color: { type: String, default: null, validate: hexColorValidator },
  },
  { _id: false }
);

const chapterSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    navLabel: { type: String, trim: true, maxlength: 32, default: '' },
    caption: { type: String, trim: true, maxlength: 260, default: '' },
    microSpecs: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => !arr || arr.length <= 4,
        message: 'Each chapter supports at most 4 micro-spec tags.',
      },
    },
    accentColor: { type: String, default: null, validate: hexColorValidator },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'image_gallery', 'video_gallery'],
      default: 'image',
    },
    primaryMedia: { type: mediaRefSchema, required: true },
    heroPreviewMedia: { type: mediaRefSchema, default: null },
    posterMedia: { type: mediaRefSchema, default: null },
    objectFit: { type: String, enum: ['cover', 'contain', 'fill'], default: 'cover' },
    objectPosition: { type: String, trim: true, default: 'center' },
    transitionType: {
      type: String,
      enum: [
        'expanding-band',
        'bloom-dissolve',
        'smash-cut',
        'eyelid-shutter',
        'slice-wipe',
        'band-docking',
        'crossfade',
        'zoom',
        'none',
      ],
      default: 'bloom-dissolve',
    },
    showOverlayDisplayText: { type: Boolean, default: false },
    overlayDisplayText: { type: String, trim: true, maxlength: 24, default: '' },
    overlayDisplayPosition: {
      type: String,
      enum: ['bottom-center', 'center'],
      default: 'bottom-center',
    },
    calloutMode: {
      type: String,
      enum: ['sequential', 'simultaneous', 'timed'],
      default: 'sequential',
    },
    callouts: {
      type: [calloutSchema],
      default: [],
      validate: {
        validator: (arr) => !arr || arr.length <= 4,
        message: 'Each chapter supports at most 4 spatial callouts.',
      },
    },
    gallery: {
      type: [galleryItemSchema],
      default: [],
      validate: {
        validator: (arr) => !arr || arr.length <= 12,
        message: 'Each chapter gallery supports at most 12 items.',
      },
    },
    animation: {
      zoomScale: { type: Number, min: 1, max: 1.5, default: 1.08 },
      duration: { type: Number, min: 1, max: 30, default: 8 },
      kenBurns: { type: Boolean, default: true },
      textReveal: { type: Boolean, default: true },
    },
    petals: { type: chapterPetalsSchema, default: null },
    particles: {
      enabled: { type: Boolean, default: null },
      count: { type: Number, min: 0, max: 80, default: null },
      speed: { type: Number, min: 0.1, max: 5, default: null },
      direction: {
        type: String,
        enum: ['down-left', 'down-right', 'down', 'drift', 'up', null],
        default: null,
      },
      color: { type: String, default: null, validate: hexColorValidator },
      opacity: { type: Number, min: 0, max: 1, default: null },
      blur: { type: Number, min: 0, max: 12, default: null },
      style: {
        type: String,
        enum: ['rose', 'jasmine', 'blossom', 'gold', 'none', null],
        default: null,
      },
    },
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required.'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Experience title is required.'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters.'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [SLUG_REGEX, 'Slug must use lowercase letters, numbers, and hyphens only.'],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
    },
    recipient: {
      name: { type: String, trim: true, maxlength: 80, default: 'Partner Name' },
      introduction: { type: String, trim: true, maxlength: 500, default: '' },
    },
    branding: {
      brandWordmark: { type: String, trim: true, maxlength: 24, default: 'OURSTORY' },
      loaderText: { type: String, trim: true, maxlength: 28, default: 'OURSTORY' },
      loaderSubtitle: {
        type: String,
        trim: true,
        maxlength: 120,
        default: 'AN EDITORIAL FILM IN CHAPTERS',
      },
      metaDescription: { type: String, trim: true, maxlength: 200, default: '' },
    },
    theme: {
      mainBackground: { type: String, default: '#080808', validate: hexColorValidator },
      surfaceColor: { type: String, default: '#0D0D0F', validate: hexColorValidator },
      accentColor: { type: String, default: '#F5E027', validate: hexColorValidator },
      headingFont: { type: String, enum: ['Anton', 'Oswald'], default: 'Anton' },
      captionFont: { type: String, enum: ['Cormorant Garamond'], default: 'Cormorant Garamond' },
      interfaceFont: { type: String, enum: ['Inter'], default: 'Inter' },
      petalColor: { type: String, default: '#F5E027', validate: hexColorValidator },
      textPrimary: { type: String, default: '#F5F3EE', validate: hexColorValidator },
      textSecondary: { type: String, default: '#8E8C88', validate: hexColorValidator },
      buttonStyle: {
        type: String,
        enum: ['pill-solid', 'pill-outline', 'editorial-underline', 'sharp-minimal'],
        default: 'pill-solid',
      },
    },
    navigation: {
      enabled: { type: Boolean, default: true },
      showRomanNumerals: { type: Boolean, default: true },
      showAudioToggle: { type: Boolean, default: true },
      showMenuButton: { type: Boolean, default: true },
      itemsFromChapters: { type: Boolean, default: true },
      overviewLabel: { type: String, trim: true, maxlength: 24, default: 'OVERVIEW' },
      allLooksLabel: { type: String, trim: true, maxlength: 24, default: 'ALL LOOKS' },
      menuLabel: { type: String, trim: true, maxlength: 24, default: 'MENU' },
      closeLabel: { type: String, trim: true, maxlength: 24, default: 'CLOSE' },
      soundOnLabel: { type: String, trim: true, maxlength: 24, default: 'SOUND ON' },
      soundOffLabel: { type: String, trim: true, maxlength: 24, default: 'SOUND OFF' },
    },
    preloader: {
      enabled: { type: Boolean, default: true },
      wordmark: { type: String, trim: true, maxlength: 28, default: '' },
      subtitle: {
        type: String,
        trim: true,
        maxlength: 120,
        default: 'AN EDITORIAL FILM IN CHAPTERS',
      },
      minDurationMs: { type: Number, min: 0, max: 10000, default: 1100 },
      maxWaitMs: { type: Number, min: 500, max: 30000, default: 3200 },
    },
    hero: {
      enabled: { type: Boolean, default: true },
      layout: { type: String, enum: ['horizontal-bands'], default: 'horizontal-bands' },
      expandedBandRatio: { type: Number, min: 0.2, max: 0.85, default: 0.58 },
      displayTitleAlign: {
        type: String,
        enum: ['right-offset', 'center'],
        default: 'right-offset',
      },
      displayTitle: { type: String, trim: true, maxlength: 36, default: 'OUR STORY' },
      subtitle: { type: String, trim: true, maxlength: 180, default: '' },
      enterLabel: { type: String, trim: true, maxlength: 40, default: 'Enter Experience' },
      scrollHintText: { type: String, trim: true, maxlength: 48, default: 'SCROLL TO BEGIN' },
      bandEnterHint: { type: String, trim: true, maxlength: 40, default: 'ENTER CHAPTER' },
    },
    chapters: {
      type: [chapterSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 10,
        message: 'An experience must contain between 1 and 10 chapters.',
      },
    },
    gallery: {
      type: [galleryItemSchema],
      default: [],
      validate: {
        validator: (arr) => !arr || arr.length <= 24,
        message: 'Top-level gallery supports at most 24 items.',
      },
    },
    music: {
      enabled: { type: Boolean, default: false },
      assetId: { type: String, trim: true, default: '' },
      url: { type: String, trim: true, default: '', validate: rejectBase64Validator },
      title: { type: String, trim: true, maxlength: 100, default: 'Ambient Score' },
      format: { type: String, enum: ['mp3', 'wav', 'aac'], default: 'mp3' },
      volume: { type: Number, min: 0, max: 1, default: 0.65 },
      loop: { type: Boolean, default: true },
    },
    effects: {
      floatingPetals: { type: Boolean, default: true },
      particleEffects: { type: Boolean, default: true },
      textReveals: { type: Boolean, default: true },
      imageZoom: { type: Boolean, default: true },
      floatingCallouts: { type: Boolean, default: true },
      cinematicTransitions: { type: Boolean, default: true },
      chapterCaptionAnimations: { type: Boolean, default: true },
      petalStyle: {
        type: String,
        enum: ['rose', 'jasmine', 'blossom', 'gold', 'none'],
        default: 'rose',
      },
      petalDensity: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium',
      },
    },
    ending: {
      headline: { type: String, trim: true, maxlength: 140, default: 'Until our next' },
      headlineLine1: { type: String, trim: true, maxlength: 140, default: '' },
      headlineLine2Prefix: { type: String, maxlength: 80, default: '' },
      accentWord: { type: String, trim: true, maxlength: 40, default: 'chapter' },
      message: { type: String, trim: true, maxlength: 1500, default: '' },
      primaryCtaText: { type: String, trim: true, maxlength: 48, default: 'Replay Story' },
      secondaryCtaText: { type: String, trim: true, maxlength: 48, default: 'All Chapters' },
      secondaryCtaMode: {
        type: String,
        enum: ['chapters', 'letter', 'external', 'none'],
        default: 'chapters',
      },
      secondaryCtaUrl: { type: String, trim: true, maxlength: 400, default: '' },
      letterTitle: { type: String, trim: true, maxlength: 100, default: 'A Personal Note' },
      letterBody: { type: String, trim: true, maxlength: 4000, default: '' },
      backToStartLabel: { type: String, trim: true, maxlength: 40, default: 'Back to Start' },
      showDockedThumbnails: { type: Boolean, default: true },
      showRevisitThumbnails: { type: Boolean, default: true },
      digitals: { type: [mediaRefSchema], default: [] },
      finalMedia: { type: mediaRefSchema, default: null },
    },
    privacy: {
      visibility: {
        type: String,
        enum: ['draft', 'unlisted', 'public'],
        default: 'draft',
      },
      isPublic: { type: Boolean, default: false },
      passcodeProtected: { type: Boolean, default: false },
      passcodeHash: { type: String, default: null, select: false },
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

experienceSchema.index({ ownerId: 1, updatedAt: -1 });
experienceSchema.index({ status: 1, slug: 1 });

export const Experience =
  mongoose.models.Experience || mongoose.model('Experience', experienceSchema);
