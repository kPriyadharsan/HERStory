import {
  createDefaultAudio,
  createDefaultChapter,
  createDefaultEffects,
  createDefaultEnding,
  createDefaultHero,
  createDefaultNavigation,
  createDefaultPreloader,
  createDefaultTheme,
} from '../features/experience/experienceDefaults.js';
import { calculateChapterIndices } from '../features/experience/experienceUtils.js';
import { getVideoPosterUrl } from './cloudinaryUrl.js';

export function fromApiExperience(doc) {
  if (!doc || typeof doc !== 'object') return null;

  const rawChapters =
    Array.isArray(doc.chapters) && doc.chapters.length > 0
      ? doc.chapters.map((ch, idx) => createDefaultChapter(ch, idx))
      : [createDefaultChapter({}, 0)];

  const brandWordmark = doc.branding?.brandWordmark || doc.brandWordmark || 'OURSTORY';
  const musicSource = doc.music || doc.audio || {};

  return {
    id: doc._id || doc.id || '',
    title: doc.title || 'Untitled Editorial Story',
    brandWordmark,
    recipientName: doc.recipient?.name ?? doc.recipientName ?? '',
    introduction: doc.recipient?.introduction ?? doc.introduction ?? '',
    metaDescription: doc.branding?.metaDescription || '',
    theme: createDefaultTheme(doc.theme),
    navigation: createDefaultNavigation(doc.navigation),
    preloader: createDefaultPreloader({
      ...(doc.preloader || {}),
      wordmark: doc.preloader?.wordmark || doc.branding?.loaderText || brandWordmark,
      subtitle:
        doc.preloader?.subtitle ||
        doc.branding?.loaderSubtitle ||
        'AN EDITORIAL FILM IN CHAPTERS',
    }),
    hero: createDefaultHero(doc.hero),
    chapters: calculateChapterIndices(rawChapters),
    gallery: Array.isArray(doc.gallery) ? doc.gallery : [],
    effects: createDefaultEffects(doc.effects),
    audio: createDefaultAudio(musicSource),
    ending: createDefaultEnding(doc.ending),
    publishing: {
      slug: doc.slug || doc.publishing?.slug || 'our-story',
      status: doc.status || doc.publishing?.status || 'draft',
      visibility:
        doc.privacy?.visibility ||
        (doc.status === 'published'
          ? doc.privacy?.isPublic
            ? 'public'
            : 'unlisted'
          : 'draft'),
      isPublic: Boolean(doc.privacy?.isPublic ?? doc.publishing?.isPublic),
      passcodeProtected: Boolean(
        doc.privacy?.passcodeProtected ?? doc.publishing?.passcodeProtected
      ),
      newPasscode: '',
    },
    publishedAt: doc.publishedAt || null,
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
  };
}

function cleanMediaRefForApi(ref) {
  if (!ref || typeof ref !== 'object') return null;
  return {
    assetId: ref.assetId || '',
    kind: ref.kind || 'image',
    format: ref.format || (ref.kind === 'video' ? 'mp4' : 'jpg'),
    url: ref.url || '',
    alt: ref.alt || '',
    objectFit: ref.objectFit || 'cover',
    objectPosition: ref.objectPosition || 'center',
    cropScale: typeof ref.cropScale === 'number' ? ref.cropScale : 1,
    posterAssetId: ref.posterAssetId || '',
    posterUrl: ref.posterUrl || '',
  };
}

export function toApiExperiencePayload(exp) {
  const publishing = exp?.publishing || {};
  const resolvedVisibility =
    publishing.status === 'published'
      ? publishing.visibility === 'public'
        ? 'public'
        : 'unlisted'
      : 'draft';

  const privacy = {
    visibility: resolvedVisibility,
    isPublic: resolvedVisibility === 'public',
    passcodeProtected: Boolean(publishing.passcodeProtected),
  };

  if (typeof publishing.newPasscode === 'string' && publishing.newPasscode.trim()) {
    privacy.passcode = publishing.newPasscode.trim();
  }

  return {
    title: exp.title || 'Untitled Editorial Story',
    slug: publishing.slug,
    status: publishing.status === 'published' ? 'published' : 'draft',
    recipient: {
      name: exp.recipientName || '',
      introduction: exp.introduction || '',
    },
    branding: {
      brandWordmark: exp.brandWordmark || 'OURSTORY',
      loaderText: exp.preloader?.wordmark || exp.brandWordmark || 'OURSTORY',
      loaderSubtitle: exp.preloader?.subtitle || 'AN EDITORIAL FILM IN CHAPTERS',
      metaDescription: exp.metaDescription || '',
    },
    theme: exp.theme,
    navigation: exp.navigation,
    preloader: exp.preloader,
    hero: exp.hero,
    chapters: (exp.chapters || []).map((ch) => ({
      id: ch.id,
      title: ch.title,
      navLabel: ch.navLabel,
      caption: ch.caption,
      microSpecs: Array.isArray(ch.microSpecs) ? ch.microSpecs : [],
      accentColor: ch.accentColor ?? null,
      mediaType: ch.mediaType,
      primaryMedia: cleanMediaRefForApi(ch.primaryMedia),
      heroPreviewMedia: cleanMediaRefForApi(ch.heroPreviewMedia),
      posterMedia: cleanMediaRefForApi(ch.posterMedia),
      objectFit: ch.objectFit || 'cover',
      objectPosition: ch.objectPosition || 'center',
      transitionType: ch.transitionType || 'bloom-dissolve',
      showOverlayDisplayText: Boolean(ch.showOverlayDisplayText),
      overlayDisplayText: ch.overlayDisplayText || '',
      overlayDisplayPosition: ch.overlayDisplayPosition || 'bottom-center',
      calloutMode: ch.calloutMode || 'sequential',
      callouts: Array.isArray(ch.callouts) ? ch.callouts : [],
      gallery: Array.isArray(ch.gallery) ? ch.gallery : [],
      animation: ch.animation,
      petals: ch.petals || null,
      particles: ch.particles || null,
    })),
    gallery: Array.isArray(exp.gallery) ? exp.gallery : [],
    music: exp.audio,
    effects: exp.effects,
    ending: {
      ...(exp.ending || {}),
      digitals: Array.isArray(exp.ending?.digitals)
        ? exp.ending.digitals.map(cleanMediaRefForApi).filter(Boolean)
        : [],
      finalMedia: cleanMediaRefForApi(exp.ending?.finalMedia),
    },
    privacy,
  };
}

export function buildAssetRegistryFromAssets(assets = []) {
  const registry = {};
  if (!Array.isArray(assets)) return registry;

  for (const asset of assets) {
    const assetId = asset?._id || asset?.id;
    const url = asset?.secureUrl || asset?.streamUrl || '';
    if (!assetId || !url) continue;

    const entry = {
      url,
      posterUrl: asset.resourceType === 'video' ? getVideoPosterUrl(url) : '',
      kind: asset.resourceType || 'image',
      format: asset.format || '',
      filename: asset.originalFilename || asset.filename || '',
      bytes: asset.fileSize || asset.bytes || 0,
      duration: asset.duration || null,
    };

    registry[assetId] = entry;
    if (asset.publicId) {
      registry[asset.publicId] = entry;
    }
  }

  return registry;
}
