export const SUPPORTED_MEDIA_FORMATS = Object.freeze({
  image: ['jpg', 'jpeg', 'png', 'webp'],
  video: ['mp4', 'webm'],
  audio: ['mp3', 'wav', 'aac'],
});

const FORMAT_TO_KIND = Object.freeze({
  jpg: 'image',
  jpeg: 'image',
  png: 'image',
  webp: 'image',
  mp4: 'video',
  webm: 'video',
  mp3: 'audio',
  wav: 'audio',
  aac: 'audio',
});

const VALID_KINDS = new Set(['image', 'video', 'audio']);
const PLACEHOLDER_PREFIX = 'placeholder-';
const DATA_URI_PATTERN = /^\s*data:/i;
const BASE64_DATA_URI_PATTERN = /^\s*data:[^;]*;base64,/i;
const URL_SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * Checks whether a value is a local static path (e.g. "/media/dawn.mp4", "./assets/still.jpg")
 * rather than a remote URL, protocol-relative URL, or data URI.
 */
export function isLocalMediaPath(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || DATA_URI_PATTERN.test(trimmed) || trimmed.startsWith('//')) {
    return false;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
    return true;
  }
  return !URL_SCHEME_PATTERN.test(trimmed);
}

/**
 * Checks whether a value is a data URI / embedded base64 payload.
 * Stored experience assets must reference external URLs or asset registry IDs.
 */
export function isBase64DataUri(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return BASE64_DATA_URI_PATTERN.test(trimmed) || DATA_URI_PATTERN.test(trimmed);
}

/**
 * Normalizes a file format or extension string (e.g. ".JPG" -> "jpg").
 */
export function normalizeFormat(format) {
  if (typeof format !== 'string') return '';
  return format.trim().toLowerCase().replace(/^\./, '');
}

/**
 * Extracts a lowercase file extension from a URL or path, ignoring query/hash.
 */
export function extractFormatFromUrl(url) {
  if (typeof url !== 'string' || !url.trim() || isBase64DataUri(url)) {
    return '';
  }

  const cleanPath = url.trim().split(/[?#]/)[0];
  const lastSegment = cleanPath.split('/').pop() || '';
  const dotIndex = lastSegment.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === lastSegment.length - 1) {
    return '';
  }

  return normalizeFormat(lastSegment.slice(dotIndex + 1));
}

/**
 * Checks whether a format is supported for the given media kind.
 */
export function isSupportedMediaFormat(kind, format) {
  const normalizedKind = typeof kind === 'string' ? kind.trim().toLowerCase() : '';
  const normalizedFormat = normalizeFormat(format);

  if (!VALID_KINDS.has(normalizedKind) || !normalizedFormat) {
    return false;
  }

  return SUPPORTED_MEDIA_FORMATS[normalizedKind].includes(normalizedFormat);
}

/**
 * Checks whether an assetId represents an unresolved starter placeholder.
 */
export function isPlaceholderAssetId(assetId) {
  return typeof assetId === 'string' && assetId.trim().toLowerCase().startsWith(PLACEHOLDER_PREFIX);
}

/**
 * Infers media kind ('image' | 'video' | 'audio' | null) from a mediaRef or URL.
 */
export function inferMediaKind(mediaRef) {
  if (!mediaRef) return null;

  if (typeof mediaRef === 'string') {
    const ext = extractFormatFromUrl(mediaRef);
    return FORMAT_TO_KIND[ext] || null;
  }

  if (typeof mediaRef !== 'object') return null;

  const explicitKind =
    typeof mediaRef.kind === 'string' ? mediaRef.kind.trim().toLowerCase() : '';
  if (VALID_KINDS.has(explicitKind)) {
    return explicitKind;
  }

  const explicitMediaType =
    typeof mediaRef.mediaType === 'string' ? mediaRef.mediaType.trim().toLowerCase() : '';
  if (explicitMediaType === 'video' || explicitMediaType === 'video_gallery') {
    return 'video';
  }
  if (explicitMediaType === 'image' || explicitMediaType === 'image_gallery') {
    return 'image';
  }

  const explicitFormat = normalizeFormat(mediaRef.format);
  if (explicitFormat && FORMAT_TO_KIND[explicitFormat]) {
    return FORMAT_TO_KIND[explicitFormat];
  }

  const urlFormat = extractFormatFromUrl(mediaRef.url);
  if (urlFormat && FORMAT_TO_KIND[urlFormat]) {
    return FORMAT_TO_KIND[urlFormat];
  }

  return null;
}

/**
 * Validates a media reference object or URL against OurStory Studio constraints.
 */
export function validateMediaRef(mediaRef) {
  const errors = [];

  if (!mediaRef) {
    return {
      valid: true,
      errors,
      kind: null,
      format: null,
      isPlaceholder: false,
    };
  }

  if (typeof mediaRef === 'string') {
    if (isBase64DataUri(mediaRef)) {
      errors.push('Embedded base64/data URIs are not permitted as stored media assets.');
    }
    const format = extractFormatFromUrl(mediaRef) || null;
    const kind = format ? FORMAT_TO_KIND[format] || null : null;
    if (format && kind && !isSupportedMediaFormat(kind, format)) {
      errors.push(`Unsupported media format "${format}".`);
    }
    return {
      valid: errors.length === 0,
      errors,
      kind,
      format,
      isPlaceholder: false,
    };
  }

  if (typeof mediaRef !== 'object') {
    return {
      valid: false,
      errors: ['Media reference must be an object or URL string.'],
      kind: null,
      format: null,
      isPlaceholder: false,
    };
  }

  const assetId = typeof mediaRef.assetId === 'string' ? mediaRef.assetId.trim() : '';
  const url = typeof mediaRef.url === 'string' ? mediaRef.url.trim() : '';
  const posterUrl = typeof mediaRef.posterUrl === 'string' ? mediaRef.posterUrl.trim() : '';
  const isPlaceholder = isPlaceholderAssetId(assetId) && !url;

  if (isBase64DataUri(url)) {
    errors.push('Embedded base64/data URIs are not permitted in mediaRef.url.');
  }

  if (isBase64DataUri(posterUrl)) {
    errors.push('Embedded base64/data URIs are not permitted in mediaRef.posterUrl.');
  }

  const kind = inferMediaKind(mediaRef);
  const explicitFormat = normalizeFormat(mediaRef.format);
  const urlFormat = extractFormatFromUrl(url);
  const format = explicitFormat || urlFormat || null;

  if (mediaRef.kind && !VALID_KINDS.has(String(mediaRef.kind).trim().toLowerCase())) {
    errors.push(`Unsupported media kind "${mediaRef.kind}".`);
  }

  if (format) {
    if (kind && !isSupportedMediaFormat(kind, format)) {
      errors.push(
        `Format "${format}" is not supported for "${kind}" media. Allowed: ${SUPPORTED_MEDIA_FORMATS[kind].join(', ')}.`
      );
    } else if (!kind && !FORMAT_TO_KIND[format]) {
      errors.push(`Unsupported media format "${format}".`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    kind,
    format,
    isPlaceholder,
  };
}

/**
 * Resolves a mediaRef against an optional assetRegistry map (`assetId -> { url, posterUrl, kind, format }`)
 * or direct `mediaRef.url`, rejecting base64 data URIs and identifying placeholder assets cleanly.
 */
export function resolveMediaAsset(mediaRef, assetRegistry = {}) {
  const registry = assetRegistry && typeof assetRegistry === 'object' ? assetRegistry : {};

  if (!mediaRef) {
    return {
      resolved: false,
      status: 'missing',
      isPlaceholder: false,
      isBase64: false,
      isLocal: false,
      assetId: '',
      kind: null,
      format: null,
      url: '',
      posterAssetId: '',
      posterUrl: '',
      alt: '',
      objectFit: 'cover',
      objectPosition: 'center',
      error: null,
    };
  }

  const normalizedRef =
    typeof mediaRef === 'string'
      ? { url: mediaRef }
      : typeof mediaRef === 'object'
        ? mediaRef
        : {};

  const assetId = typeof normalizedRef.assetId === 'string' ? normalizedRef.assetId.trim() : '';
  const registryEntry = assetId && registry[assetId] ? registry[assetId] : null;
  const rawUrl =
    (registryEntry && typeof registryEntry.url === 'string' && registryEntry.url.trim()) ||
    (typeof normalizedRef.url === 'string' && normalizedRef.url.trim()) ||
    '';

  const posterAssetId =
    typeof normalizedRef.posterAssetId === 'string' ? normalizedRef.posterAssetId.trim() : '';
  const posterEntry = posterAssetId && registry[posterAssetId] ? registry[posterAssetId] : null;
  const rawPosterUrl =
    (posterEntry && typeof posterEntry.url === 'string' && posterEntry.url.trim()) ||
    (registryEntry && typeof registryEntry.posterUrl === 'string' && registryEntry.posterUrl.trim()) ||
    (typeof normalizedRef.posterUrl === 'string' && normalizedRef.posterUrl.trim()) ||
    '';

  const kind =
    inferMediaKind({
      kind: registryEntry?.kind || normalizedRef.kind,
      format: registryEntry?.format || normalizedRef.format,
      url: rawUrl,
      mediaType: normalizedRef.mediaType,
    }) || null;

  const format =
    normalizeFormat(registryEntry?.format || normalizedRef.format) ||
    extractFormatFromUrl(rawUrl) ||
    null;

  const objectFit = normalizedRef.objectFit || 'cover';
  const objectPosition = normalizedRef.objectPosition || 'center';
  const alt = typeof normalizedRef.alt === 'string' ? normalizedRef.alt : '';

  if (isBase64DataUri(rawUrl) || isBase64DataUri(rawPosterUrl)) {
    return {
      resolved: false,
      status: 'invalid',
      isPlaceholder: false,
      isBase64: true,
      isLocal: false,
      assetId,
      kind,
      format,
      url: '',
      posterAssetId,
      posterUrl: '',
      alt,
      objectFit,
      objectPosition,
      error: 'Embedded base64 data URIs are rejected by the media resolver.',
    };
  }

  const safePosterUrl = rawPosterUrl && !isBase64DataUri(rawPosterUrl) ? rawPosterUrl : '';

  if (!rawUrl) {
    const placeholder = isPlaceholderAssetId(assetId);
    return {
      resolved: false,
      status: placeholder ? 'placeholder' : 'missing',
      isPlaceholder: placeholder,
      isBase64: false,
      isLocal: false,
      assetId,
      kind,
      format,
      url: '',
      posterAssetId,
      posterUrl: safePosterUrl,
      alt,
      objectFit,
      objectPosition,
      error: null,
    };
  }

  if (format && kind && !isSupportedMediaFormat(kind, format)) {
    return {
      resolved: false,
      status: 'invalid',
      isPlaceholder: false,
      isBase64: false,
      isLocal: isLocalMediaPath(rawUrl),
      assetId,
      kind,
      format,
      url: '',
      posterAssetId,
      posterUrl: safePosterUrl,
      alt,
      objectFit,
      objectPosition,
      error: `Unsupported ${kind} format "${format}".`,
    };
  }

  return {
    resolved: true,
    status: 'resolved',
    isPlaceholder: false,
    isBase64: false,
    isLocal: isLocalMediaPath(rawUrl),
    assetId,
    kind: kind || 'image',
    format,
    url: rawUrl,
    posterAssetId,
    posterUrl: safePosterUrl,
    alt,
    objectFit,
    objectPosition,
    error: null,
  };
}
