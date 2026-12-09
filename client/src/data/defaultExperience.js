import { createBaseExperience, createMediaRef } from '../features/experience/experienceDefaults.js';
import {
  ASSET_KINDS,
  MEDIA_TYPES,
  SIGNATURE_TRANSITION_SEQUENCE,
} from '../features/experience/experienceSchema.js';

function buildDefaultChapters() {
  return [
    {
      id: 'default-ch-1',
      title: 'Opening Frame',
      navLabel: 'Prologue',
      caption: 'Begin with a quiet still or motion frame that sets the atmosphere of your story.',
      mediaType: MEDIA_TYPES.IMAGE,
      primaryMedia: createMediaRef({
        assetId: 'placeholder-ch-1',
        kind: ASSET_KINDS.IMAGE,
        format: 'jpg',
        url: '',
        alt: 'Chapter I opening frame placeholder',
        objectFit: 'cover',
        objectPosition: 'center',
      }),
      transitionType: SIGNATURE_TRANSITION_SEQUENCE[0],
      showOverlayDisplayText: false,
      overlayDisplayText: '',
      callouts: [
        {
          id: 'default-callout-1-1',
          label: 'Opening Detail',
          detail: 'Anchor a brief memory note anywhere across the frame.',
          xPercent: 28,
          yPercent: 42,
        },
      ],
      gallery: [],
      animation: {
        zoomScale: 1.08,
        duration: 9,
        kenBurns: true,
        textReveal: true,
      },
    },
    {
      id: 'default-ch-2',
      title: 'In Motion',
      navLabel: 'Momentum',
      caption: 'Pair a looping clip with a concise editorial reflection on a shared turning point.',
      mediaType: MEDIA_TYPES.VIDEO,
      primaryMedia: createMediaRef({
        assetId: 'placeholder-ch-2',
        kind: ASSET_KINDS.VIDEO,
        format: 'mp4',
        url: '',
        alt: 'Chapter II motion sequence placeholder',
        objectFit: 'cover',
        objectPosition: 'center',
        posterAssetId: 'placeholder-ch-2-poster',
        posterUrl: '',
      }),
      posterMedia: createMediaRef({
        assetId: 'placeholder-ch-2-poster',
        kind: ASSET_KINDS.IMAGE,
        format: 'jpg',
        url: '',
        alt: 'Chapter II poster frame placeholder',
        objectFit: 'cover',
        objectPosition: 'center',
      }),
      transitionType: SIGNATURE_TRANSITION_SEQUENCE[1],
      showOverlayDisplayText: false,
      overlayDisplayText: '',
      callouts: [],
      gallery: [],
      animation: {
        zoomScale: 1.04,
        duration: 8,
        kenBurns: false,
        textReveal: true,
      },
    },
    {
      id: 'default-ch-3',
      title: 'The Centerpiece',
      navLabel: 'Centerpiece',
      caption: 'Use oversized display typography and a secondary gallery to spotlight a milestone.',
      mediaType: MEDIA_TYPES.IMAGE_GALLERY,
      primaryMedia: createMediaRef({
        assetId: 'placeholder-ch-3',
        kind: ASSET_KINDS.IMAGE,
        format: 'jpg',
        url: '',
        alt: 'Chapter III centerpiece placeholder',
        objectFit: 'cover',
        objectPosition: '50% 25%',
      }),
      transitionType: SIGNATURE_TRANSITION_SEQUENCE[2],
      showOverlayDisplayText: true,
      overlayDisplayText: 'TIMELESS',
      callouts: [
        {
          id: 'default-callout-3-1',
          label: 'Milestone Marker',
          detail: 'Highlight a texture, place, or moment worth lingering on.',
          xPercent: 64,
          yPercent: 36,
        },
      ],
      gallery: [
        {
          id: 'default-gal-3-1',
          assetId: 'placeholder-ch-3-gal-1',
          kind: ASSET_KINDS.IMAGE,
          format: 'jpg',
          url: '',
          caption: 'Optional gallery frame I — replace with a supporting photograph.',
          alt: 'Chapter III gallery frame I placeholder',
        },
        {
          id: 'default-gal-3-2',
          assetId: 'placeholder-ch-3-gal-2',
          kind: ASSET_KINDS.IMAGE,
          format: 'jpg',
          url: '',
          caption: 'Optional gallery frame II — add behind-the-scenes stills or portraits.',
          alt: 'Chapter III gallery frame II placeholder',
        },
      ],
      animation: {
        zoomScale: 1.1,
        duration: 10,
        kenBurns: true,
        textReveal: true,
      },
    },
    {
      id: 'default-ch-4',
      title: 'Quiet Interlude',
      navLabel: 'Interlude',
      caption: 'Slow the pacing with a portrait or detail study before the closing arc.',
      mediaType: MEDIA_TYPES.IMAGE,
      primaryMedia: createMediaRef({
        assetId: 'placeholder-ch-4',
        kind: ASSET_KINDS.IMAGE,
        format: 'jpg',
        url: '',
        alt: 'Chapter IV quiet interlude placeholder',
        objectFit: 'cover',
        objectPosition: 'center',
      }),
      transitionType: SIGNATURE_TRANSITION_SEQUENCE[3],
      showOverlayDisplayText: false,
      overlayDisplayText: '',
      callouts: [
        {
          id: 'default-callout-4-1',
          label: 'Editorial Note',
          detail: 'Add coordinates, a date, or a whispered aside.',
          xPercent: 45,
          yPercent: 62,
        },
      ],
      gallery: [],
      animation: {
        zoomScale: 1.07,
        duration: 8,
        kenBurns: true,
        textReveal: true,
      },
    },
    {
      id: 'default-ch-5',
      title: 'Closing Horizon',
      navLabel: 'Finale',
      caption: 'Dock all chapters into the closing dedication card as the final scene settles.',
      mediaType: MEDIA_TYPES.VIDEO_GALLERY,
      primaryMedia: createMediaRef({
        assetId: 'placeholder-ch-5',
        kind: ASSET_KINDS.VIDEO,
        format: 'mp4',
        url: '',
        alt: 'Chapter V closing horizon placeholder',
        objectFit: 'cover',
        objectPosition: 'center',
        posterAssetId: 'placeholder-ch-5-poster',
        posterUrl: '',
      }),
      posterMedia: createMediaRef({
        assetId: 'placeholder-ch-5-poster',
        kind: ASSET_KINDS.IMAGE,
        format: 'jpg',
        url: '',
        alt: 'Chapter V poster frame placeholder',
        objectFit: 'cover',
        objectPosition: 'center',
      }),
      transitionType: SIGNATURE_TRANSITION_SEQUENCE[4],
      showOverlayDisplayText: false,
      overlayDisplayText: '',
      callouts: [],
      gallery: [
        {
          id: 'default-gal-5-1',
          assetId: 'placeholder-ch-5-gal-1',
          kind: ASSET_KINDS.IMAGE,
          format: 'jpg',
          url: '',
          caption: 'Closing keepsake frame — customize or remove anytime.',
          alt: 'Chapter V gallery frame I placeholder',
        },
      ],
      animation: {
        zoomScale: 1.06,
        duration: 9,
        kenBurns: true,
        textReveal: true,
      },
    },
  ];
}

function buildDefaultExperience(overrides = {}) {
  return createBaseExperience({
    id: 'default-experience',
    title: 'Untitled Editorial Story',
    brandWordmark: 'OURSTORY',
    recipientName: 'Partner Name',
    introduction:
      'A customizable five-chapter visual experience ready for your own photographs, clips, music, and dedication.',
    preloader: {
      enabled: true,
      wordmark: 'OURSTORY',
      subtitle: 'FIVE CHAPTERS · CURATED FOR YOU',
      minDurationMs: 1100,
      maxWaitMs: 3200,
    },
    hero: {
      enabled: true,
      layout: 'horizontal-bands',
      expandedBandRatio: 0.56,
      displayTitle: 'OUR STORY',
      subtitle: 'Five replaceable chapters crafted for your own memories',
      enterLabel: 'Enter Experience',
      scrollHintText: 'SCROLL TO BEGIN',
      bandEnterHint: 'ENTER CHAPTER',
    },
    audio: {
      enabled: false,
      assetId: 'placeholder-audio-theme',
      url: '',
      title: 'Ambient Soundtrack Placeholder',
      format: 'mp3',
      volume: 0.65,
      loop: true,
    },
    ending: {
      headline: 'Until our next',
      accentWord: 'chapter',
      message:
        'Replace this placeholder letter with your own words—an anniversary tribute, birthday note, or shared memory.',
      primaryCtaText: 'Replay Story',
      secondaryCtaText: 'All Chapters',
      secondaryCtaMode: 'chapters',
      secondaryCtaUrl: '',
      letterTitle: 'A Keepsake Note',
      letterBody:
        'Use this space for an extended personal letter, surprise message, or dedication revealed on demand.',
      backToStartLabel: 'Back to Start',
      showDockedThumbnails: true,
    },
    publishing: {
      slug: 'our-story-template',
      status: 'draft',
      isPublic: false,
      passcodeProtected: false,
    },
    chapters: buildDefaultChapters(),
    ...overrides,
  });
}

export const DEFAULT_EXPERIENCE = buildDefaultExperience();

/**
 * Returns a fresh clone of the 5-chapter default experience,
 * optionally merged with top-level overrides.
 */
export function createDefaultExperience(overrides = {}) {
  const fresh = buildDefaultExperience();
  if (!overrides || typeof overrides !== 'object') {
    return fresh;
  }
  return createBaseExperience({
    ...fresh,
    ...overrides,
    theme: { ...fresh.theme, ...(overrides.theme || {}) },
    navigation: { ...fresh.navigation, ...(overrides.navigation || {}) },
    preloader: { ...fresh.preloader, ...(overrides.preloader || {}) },
    hero: { ...fresh.hero, ...(overrides.hero || {}) },
    effects: { ...fresh.effects, ...(overrides.effects || {}) },
    audio: { ...fresh.audio, ...(overrides.audio || {}) },
    ending: { ...fresh.ending, ...(overrides.ending || {}) },
    publishing: { ...fresh.publishing, ...(overrides.publishing || {}) },
    chapters: Array.isArray(overrides.chapters) ? overrides.chapters : fresh.chapters,
  });
}
