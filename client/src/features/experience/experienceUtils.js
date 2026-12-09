import {
  ASSET_KINDS,
  BASE64_DATA_URI_REGEX,
  CHAPTER_LIMITS,
  HEX_COLOR_REGEX,
  MEDIA_TYPES,
  RESERVED_SLUGS,
  ROMAN_NUMERALS,
  SLUG_REGEX,
  SUPPORTED_MEDIA_FORMATS,
  TRANSITION_TYPES,
} from './experienceSchema.js';
import {
  createDefaultChapter,
  createDefaultEffects,
  createDefaultTheme,
  createMediaRef,
  generateId,
} from './experienceDefaults.js';

/**
 * Converts a chapter number (1..10) to its Roman numeral ('I'..'X').
 * Returns '' for out-of-range or non-integer inputs.
 */
export function toRomanNumeral(num) {
  if (!Number.isInteger(num) || num < CHAPTER_LIMITS.MIN || num > CHAPTER_LIMITS.MAX) {
    return '';
  }
  return ROMAN_NUMERALS[num - 1] || '';
}

/**
 * Returns a new chapters array with synchronized 0-based index,
 * 1-based chapterNumber, and romanNumeral.
 */
export function calculateChapterIndices(chapters) {
  if (!Array.isArray(chapters)) {
    return [];
  }

  return chapters.map((chapter, idx) => {
    const chapterNumber = idx + 1;
    return {
      ...chapter,
      index: idx,
      chapterNumber,
      romanNumeral: toRomanNumeral(chapterNumber),
    };
  });
}

/**
 * Adds a new chapter to the experience while enforcing CHAPTER_LIMITS.MAX (10).
 * Returns the original experience unchanged if already at max capacity.
 */
export function createChapter(experience, chapterOverrides = {}, insertAtIndex) {
  if (!experience || !Array.isArray(experience.chapters)) {
    return experience;
  }
  if (experience.chapters.length >= CHAPTER_LIMITS.MAX) {
    return experience;
  }

  const targetIndex = Number.isInteger(insertAtIndex)
    ? Math.max(0, Math.min(experience.chapters.length, insertAtIndex))
    : experience.chapters.length;

  const newChapter = createDefaultChapter(chapterOverrides, targetIndex);
  const nextChapters = [...experience.chapters];
  nextChapters.splice(targetIndex, 0, newChapter);

  return {
    ...experience,
    chapters: calculateChapterIndices(nextChapters),
  };
}

/**
 * Deletes a chapter by ID while enforcing CHAPTER_LIMITS.MIN (1).
 * Returns the original experience unchanged if at minimum or ID is not found.
 */
export function deleteChapter(experience, chapterId) {
  if (!experience || !Array.isArray(experience.chapters)) {
    return experience;
  }
  if (experience.chapters.length <= CHAPTER_LIMITS.MIN) {
    return experience;
  }

  const nextChapters = experience.chapters.filter((chapter) => chapter.id !== chapterId);
  if (nextChapters.length === experience.chapters.length) {
    return experience;
  }

  return {
    ...experience,
    chapters: calculateChapterIndices(nextChapters),
  };
}

/**
 * Moves a chapter from `fromIndex` to `toIndex` and recalculates indices/numerals.
 */
export function reorderChapters(experience, fromIndex, toIndex) {
  if (!experience || !Array.isArray(experience.chapters)) {
    return experience;
  }
  const len = experience.chapters.length;
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= len ||
    toIndex >= len ||
    fromIndex === toIndex
  ) {
    return experience;
  }

  const nextChapters = [...experience.chapters];
  const [moved] = nextChapters.splice(fromIndex, 1);
  nextChapters.splice(toIndex, 0, moved);

  return {
    ...experience,
    chapters: calculateChapterIndices(nextChapters),
  };
}

/**
 * Clones an existing chapter with fresh unique IDs for the chapter,
 * its callouts, and its gallery items. Enforces CHAPTER_LIMITS.MAX (10).
 */
export function duplicateChapter(experience, chapterId) {
  if (!experience || !Array.isArray(experience.chapters)) {
    return experience;
  }
  if (experience.chapters.length >= CHAPTER_LIMITS.MAX) {
    return experience;
  }

  const sourceIndex = experience.chapters.findIndex((chapter) => chapter.id === chapterId);
  if (sourceIndex === -1) {
    return experience;
  }

  const source = experience.chapters[sourceIndex];
  const baseTitle = typeof source.title === 'string' && source.title.trim() ? source.title.trim() : 'Chapter';
  const clonedChapter = {
    ...source,
    id: generateId('ch'),
    title: baseTitle.endsWith('(Copy)') ? baseTitle : `${baseTitle} (Copy)`,
    primaryMedia: source.primaryMedia ? { ...source.primaryMedia } : createMediaRef(),
    heroPreviewMedia: source.heroPreviewMedia ? { ...source.heroPreviewMedia } : null,
    posterMedia: source.posterMedia ? { ...source.posterMedia } : null,
    callouts: Array.isArray(source.callouts)
      ? source.callouts.map((callout) => ({ ...callout, id: generateId('callout') }))
      : [],
    gallery: Array.isArray(source.gallery)
      ? source.gallery.map((item) => ({ ...item, id: generateId('gal') }))
      : [],
    animation: source.animation ? { ...source.animation } : { zoomScale: 1.08, duration: 8, kenBurns: true, textReveal: true },
  };

  const nextChapters = [...experience.chapters];
  nextChapters.splice(sourceIndex + 1, 0, clonedChapter);

  return {
    ...experience,
    chapters: calculateChapterIndices(nextChapters),
  };
}

function mergeOptionalMediaRef(existing, patched) {
  if (patched === null) {
    return null;
  }
  if (patched === undefined) {
    return existing ?? null;
  }
  if (typeof patched === 'object') {
    return createMediaRef({ ...(existing || {}), ...patched });
  }
  return existing ?? null;
}

/**
 * Applies a partial patch to the matching chapter and recalculates indices.
 */
export function updateChapter(experience, chapterId, patch) {
  if (!experience || !Array.isArray(experience.chapters) || !patch || typeof patch !== 'object') {
    return experience;
  }

  let updated = false;
  const nextChapters = experience.chapters.map((chapter) => {
    if (chapter.id !== chapterId) {
      return chapter;
    }
    updated = true;

    const mergedPrimaryMedia =
      patch.primaryMedia && typeof patch.primaryMedia === 'object'
        ? createMediaRef({ ...(chapter.primaryMedia || {}), ...patch.primaryMedia })
        : chapter.primaryMedia;

    const mergedAnimation =
      patch.animation && typeof patch.animation === 'object'
        ? { ...(chapter.animation || {}), ...patch.animation }
        : chapter.animation;

    return {
      ...chapter,
      ...patch,
      id: chapter.id,
      primaryMedia: mergedPrimaryMedia,
      heroPreviewMedia: mergeOptionalMediaRef(chapter.heroPreviewMedia, patch.heroPreviewMedia),
      posterMedia: mergeOptionalMediaRef(chapter.posterMedia, patch.posterMedia),
      animation: mergedAnimation,
    };
  });

  if (!updated) {
    return experience;
  }

  return {
    ...experience,
    chapters: calculateChapterIndices(nextChapters),
  };
}

function isEmbeddedBase64(value) {
  return typeof value === 'string' && BASE64_DATA_URI_REGEX.test(value.trim());
}

function validateMediaRefField(ref, fieldPath, errors, fieldErrors) {
  if (!ref || typeof ref !== 'object') {
    return;
  }

  if (isEmbeddedBase64(ref.url)) {
    const msg = `${fieldPath}.url must not contain embedded base64 data.`;
    errors.push(msg);
    fieldErrors[`${fieldPath}.url`] = msg;
  }

  if (isEmbeddedBase64(ref.posterUrl)) {
    const msg = `${fieldPath}.posterUrl must not contain embedded base64 data.`;
    errors.push(msg);
    fieldErrors[`${fieldPath}.posterUrl`] = msg;
  }

  if (ref.kind && !Object.values(ASSET_KINDS).includes(ref.kind)) {
    const msg = `${fieldPath}.kind "${ref.kind}" is not supported.`;
    errors.push(msg);
    fieldErrors[`${fieldPath}.kind`] = msg;
    return;
  }

  const kind = ref.kind || ASSET_KINDS.IMAGE;
  if (typeof ref.format === 'string' && ref.format.trim() !== '') {
    const normalizedFormat = ref.format.trim().toLowerCase().replace(/^\./, '');
    const allowedFormats = SUPPORTED_MEDIA_FORMATS[kind] || [];
    if (!allowedFormats.includes(normalizedFormat)) {
      const msg = `${fieldPath}.format "${ref.format}" is not supported for ${kind}.`;
      errors.push(msg);
      fieldErrors[`${fieldPath}.format`] = msg;
    }
  }
}

/**
 * Validates an entire Experience object.
 * Returns { valid: boolean, errors: string[], fieldErrors: Record<string, string> }.
 */
export function validateExperience(experience) {
  const errors = [];
  const fieldErrors = {};

  const addError = (field, message) => {
    errors.push(message);
    if (!fieldErrors[field]) {
      fieldErrors[field] = message;
    }
  };

  if (!experience || typeof experience !== 'object') {
    addError('experience', 'Experience payload must be an object.');
    return { valid: false, errors, fieldErrors };
  }

  if (typeof experience.title !== 'string' || experience.title.trim() === '') {
    addError('title', 'Experience title is required.');
  }

  const slug = experience.publishing?.slug;
  if (typeof slug !== 'string' || slug.trim() === '') {
    addError('publishing.slug', 'Publishing slug is required.');
  } else {
    const trimmedSlug = slug.trim();
    if (!SLUG_REGEX.test(trimmedSlug)) {
      addError(
        'publishing.slug',
        'Slug must use lowercase letters, numbers, and single hyphens only.'
      );
    } else if (RESERVED_SLUGS.includes(trimmedSlug)) {
      addError('publishing.slug', `Slug "${trimmedSlug}" is reserved.`);
    }
  }

  const theme = experience.theme || {};
  const hexThemeKeys = [
    'mainBackground',
    'surfaceColor',
    'accentColor',
    'petalColor',
    'textPrimary',
    'textSecondary',
  ];
  for (const key of hexThemeKeys) {
    const colorValue = theme[key];
    if (typeof colorValue !== 'string' || !HEX_COLOR_REGEX.test(colorValue.trim())) {
      addError(`theme.${key}`, `Theme color "${key}" must be a valid hex color.`);
    }
  }

  if (!Array.isArray(experience.chapters)) {
    addError('chapters', 'Chapters must be an array.');
  } else if (
    experience.chapters.length < CHAPTER_LIMITS.MIN ||
    experience.chapters.length > CHAPTER_LIMITS.MAX
  ) {
    addError(
      'chapters',
      `Experience must contain between ${CHAPTER_LIMITS.MIN} and ${CHAPTER_LIMITS.MAX} chapters.`
    );
  } else {
    const validMediaTypes = Object.values(MEDIA_TYPES);
    experience.chapters.forEach((chapter, idx) => {
      const prefix = `chapters.${idx}`;
      if (!chapter || typeof chapter !== 'object') {
        addError(prefix, `Chapter ${idx + 1} must be an object.`);
        return;
      }

      if (typeof chapter.title !== 'string' || chapter.title.trim() === '') {
        addError(`${prefix}.title`, `Chapter ${idx + 1} title is required.`);
      }

      if (!validMediaTypes.includes(chapter.mediaType)) {
        addError(
          `${prefix}.mediaType`,
          `Chapter ${idx + 1} has invalid mediaType "${chapter.mediaType}".`
        );
      }

      if (chapter.transitionType && !TRANSITION_TYPES.includes(chapter.transitionType)) {
        addError(
          `${prefix}.transitionType`,
          `Chapter ${idx + 1} has unsupported transitionType "${chapter.transitionType}".`
        );
      }

      if (
        chapter.accentColor !== null &&
        chapter.accentColor !== undefined &&
        chapter.accentColor !== '' &&
        (typeof chapter.accentColor !== 'string' || !HEX_COLOR_REGEX.test(chapter.accentColor.trim()))
      ) {
        addError(
          `${prefix}.accentColor`,
          `Chapter ${idx + 1} accentColor override must be a valid hex color.`
        );
      }

      validateMediaRefField(chapter.primaryMedia, `${prefix}.primaryMedia`, errors, fieldErrors);
      validateMediaRefField(
        chapter.heroPreviewMedia,
        `${prefix}.heroPreviewMedia`,
        errors,
        fieldErrors
      );
      validateMediaRefField(chapter.posterMedia, `${prefix}.posterMedia`, errors, fieldErrors);

      if (Array.isArray(chapter.gallery)) {
        chapter.gallery.forEach((item, gIdx) => {
          validateMediaRefField(item, `${prefix}.gallery.${gIdx}`, errors, fieldErrors);
        });
      }

      if (Array.isArray(chapter.callouts)) {
        chapter.callouts.forEach((callout, cIdx) => {
          const calloutPrefix = `${prefix}.callouts.${cIdx}`;
          if (!callout || typeof callout !== 'object') {
            addError(calloutPrefix, `Chapter ${idx + 1} callout ${cIdx + 1} is invalid.`);
            return;
          }
          if (typeof callout.label !== 'string' || callout.label.trim() === '') {
            addError(
              `${calloutPrefix}.label`,
              `Chapter ${idx + 1} callout ${cIdx + 1} label is required.`
            );
          }
          if (
            typeof callout.xPercent !== 'number' ||
            !Number.isFinite(callout.xPercent) ||
            callout.xPercent < 0 ||
            callout.xPercent > 100
          ) {
            addError(
              `${calloutPrefix}.xPercent`,
              `Chapter ${idx + 1} callout ${cIdx + 1} xPercent must be between 0 and 100.`
            );
          }
          if (
            typeof callout.yPercent !== 'number' ||
            !Number.isFinite(callout.yPercent) ||
            callout.yPercent < 0 ||
            callout.yPercent > 100
          ) {
            addError(
              `${calloutPrefix}.yPercent`,
              `Chapter ${idx + 1} callout ${cIdx + 1} yPercent must be between 0 and 100.`
            );
          }
          if (
            callout.startTime !== null &&
            callout.startTime !== undefined &&
            (typeof callout.startTime !== 'number' ||
              !Number.isFinite(callout.startTime) ||
              callout.startTime < 0)
          ) {
            addError(
              `${calloutPrefix}.startTime`,
              `Chapter ${idx + 1} callout ${cIdx + 1} startTime must be >= 0.`
            );
          }
          if (
            callout.endTime !== null &&
            callout.endTime !== undefined &&
            (typeof callout.endTime !== 'number' ||
              !Number.isFinite(callout.endTime) ||
              callout.endTime < 0)
          ) {
            addError(
              `${calloutPrefix}.endTime`,
              `Chapter ${idx + 1} callout ${cIdx + 1} endTime must be >= 0.`
            );
          }
        });
      }

      if (
        chapter.particles &&
        typeof chapter.particles === 'object' &&
        typeof chapter.particles.color === 'string' &&
        chapter.particles.color.trim() !== '' &&
        !HEX_COLOR_REGEX.test(chapter.particles.color.trim())
      ) {
        addError(
          `${prefix}.particles.color`,
          `Chapter ${idx + 1} particles color must be a valid hex color.`
        );
      }
    });
  }

  const audio = experience.audio;
  if (audio && typeof audio === 'object') {
    if (isEmbeddedBase64(audio.url)) {
      addError('audio.url', 'Audio url must not contain embedded base64 data.');
    }
    if (typeof audio.format === 'string' && audio.format.trim() !== '') {
      const normalizedAudioFormat = audio.format.trim().toLowerCase().replace(/^\./, '');
      if (!SUPPORTED_MEDIA_FORMATS.audio.includes(normalizedAudioFormat)) {
        addError('audio.format', `Audio format "${audio.format}" is not supported.`);
      }
    }
    if (
      audio.volume !== undefined &&
      (typeof audio.volume !== 'number' || !Number.isFinite(audio.volume) || audio.volume < 0 || audio.volume > 1)
    ) {
      addError('audio.volume', 'Audio volume must be a number between 0 and 1.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    fieldErrors,
  };
}

function hasPopulatedMediaRef(ref) {
  if (!ref || typeof ref !== 'object') {
    return false;
  }
  const hasUrl = typeof ref.url === 'string' && ref.url.trim() !== '';
  const hasAssetId = typeof ref.assetId === 'string' && ref.assetId.trim() !== '';
  return hasUrl || hasAssetId;
}

/**
 * Resolves the media reference to show in the Hero accordion band for a chapter:
 * heroPreviewMedia if populated -> else posterMedia if populated -> else primaryMedia.
 */
export function getHeroPreviewMedia(chapter) {
  if (!chapter || typeof chapter !== 'object') {
    return null;
  }
  if (hasPopulatedMediaRef(chapter.heroPreviewMedia)) {
    return chapter.heroPreviewMedia;
  }
  if (hasPopulatedMediaRef(chapter.posterMedia)) {
    return chapter.posterMedia;
  }
  return chapter.primaryMedia || null;
}

/**
 * Merges experience.theme with optional chapter.accentColor override and
 * returns resolved tokens alongside a cssVariables map.
 */
export function resolveThemeSettings(experience, chapter = null) {
  const baseTheme = createDefaultTheme(experience?.theme);
  const chapterAccent =
    typeof chapter?.accentColor === 'string' && chapter.accentColor.trim() !== ''
      ? chapter.accentColor.trim()
      : null;

  const resolved = {
    ...baseTheme,
    accentColor: chapterAccent || baseTheme.accentColor,
  };

  return {
    ...resolved,
    cssVariables: {
      '--exp-bg': resolved.mainBackground,
      '--exp-surface': resolved.surfaceColor,
      '--exp-accent': resolved.accentColor,
      '--exp-heading-font': resolved.headingFont,
      '--exp-caption-font': resolved.captionFont,
      '--exp-ui-font': resolved.interfaceFont,
      '--exp-petal-color': resolved.petalColor,
      '--exp-text-primary': resolved.textPrimary,
      '--exp-text-secondary': resolved.textSecondary,
      '--exp-button-style': resolved.buttonStyle,
    },
  };
}

const DENSITY_TO_PARTICLE_COUNT = {
  low: 14,
  medium: 26,
  high: 42,
};

/**
 * Merges experience.effects + theme.petalColor + chapter.animation + chapter.particles.
 */
export function resolveEffectSettings(experience, chapter = null) {
  const effects = createDefaultEffects(experience?.effects);
  const theme = createDefaultTheme(experience?.theme);
  const chapterAnim =
    chapter?.animation && typeof chapter.animation === 'object' ? chapter.animation : {};
  const chapterParticles =
    chapter?.particles && typeof chapter.particles === 'object' ? chapter.particles : {};

  const zoomScale =
    typeof chapterAnim.zoomScale === 'number' && Number.isFinite(chapterAnim.zoomScale)
      ? chapterAnim.zoomScale
      : 1.08;
  const duration =
    typeof chapterAnim.duration === 'number' && Number.isFinite(chapterAnim.duration)
      ? chapterAnim.duration
      : 8;
  const rawKenBurns = chapterAnim.kenBurns !== undefined ? Boolean(chapterAnim.kenBurns) : true;
  const rawTextReveal =
    chapterAnim.textReveal !== undefined ? Boolean(chapterAnim.textReveal) : true;

  const kenBurns = Boolean(effects.imageZoom && rawKenBurns);
  const textReveal = Boolean(effects.textReveals && rawTextReveal);

  const defaultCount = DENSITY_TO_PARTICLE_COUNT[effects.petalDensity] || 26;
  const rawCount =
    typeof chapterParticles.count === 'number' && Number.isFinite(chapterParticles.count)
      ? chapterParticles.count
      : defaultCount;
  const rawSpeed =
    typeof chapterParticles.speed === 'number' && Number.isFinite(chapterParticles.speed)
      ? chapterParticles.speed
      : 1;
  const rawOpacity =
    typeof chapterParticles.opacity === 'number' && Number.isFinite(chapterParticles.opacity)
      ? chapterParticles.opacity
      : 0.72;
  const rawBlur =
    typeof chapterParticles.blur === 'number' && Number.isFinite(chapterParticles.blur)
      ? chapterParticles.blur
      : 0;

  const style = chapterParticles.style || effects.petalStyle || 'rose';
  const particlesEnabled =
    style !== 'none' &&
    (chapterParticles.enabled !== undefined && chapterParticles.enabled !== null
      ? Boolean(chapterParticles.enabled)
      : Boolean(effects.floatingPetals && effects.particleEffects));

  const particles = {
    enabled: particlesEnabled,
    count: Math.max(0, Math.min(80, Math.round(rawCount))),
    speed: Math.max(0.1, Math.min(5, rawSpeed)),
    direction: chapterParticles.direction || 'down-left',
    color:
      typeof chapterParticles.color === 'string' && chapterParticles.color.trim()
        ? chapterParticles.color.trim()
        : theme.petalColor,
    opacity: Math.max(0, Math.min(1, rawOpacity)),
    blur: Math.max(0, Math.min(12, rawBlur)),
    style,
  };

  return {
    ...effects,
    zoomScale,
    duration,
    kenBurns,
    textReveal,
    particles,
    animation: {
      zoomScale,
      duration,
      kenBurns,
      textReveal,
    },
  };
}
