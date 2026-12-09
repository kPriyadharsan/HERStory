import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import {
  destroyCloudinaryAsset,
  fetchCloudinaryVideoResource,
  getCloudinaryCredentials,
  isCloudinaryConfigured,
  signCloudinaryUpload,
  verifyCloudinaryResponseSignature,
} from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { Asset } from '../models/Asset.js';
import { Experience } from '../models/Experience.js';
import { ApiError } from '../utils/ApiError.js';
import {
  CHAPTER_ACCENT_COLORS,
  CHAPTER_PETAL_DEFAULTS,
  buildDefaultExperienceDocument,
} from '../utils/defaultExperience.js';
import { assertValidObjectId } from '../utils/validators.js';
import { serializeAsset } from './mediaService.js';

const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_VIDEO_FORMATS = new Set(['mp4', 'webm']);

const CINEMATIC_CHAPTER_SEEDS = [
  {
    id: 'ch-1',
    title: 'DAWN',
    navLabel: 'Dawn',
    caption: 'First light across quiet air before the day begins.',
    microSpecs: ['DAWN LIGHT', 'STILLNESS', 'CHAPTER I'],
    transitionType: 'bloom-dissolve',
  },
  {
    id: 'ch-2',
    title: 'BREEZE',
    navLabel: 'Breeze',
    caption: 'Movement in crosswind and drifting petals across the frame.',
    microSpecs: ['CROSSWIND', 'MOTION', 'CHAPTER II'],
    transitionType: 'smash-cut',
  },
  {
    id: 'ch-3',
    title: 'GAZE',
    navLabel: 'Gaze',
    caption: 'Golden-hour presence held still at the heart of the film.',
    microSpecs: ['GOLDEN HOUR', 'CENTERPIECE', 'CHAPTER III'],
    transitionType: 'eyelid-shutter',
    showOverlayDisplayText: true,
    overlayDisplayText: 'HER',
  },
  {
    id: 'ch-4',
    title: 'TIDE',
    navLabel: 'Tide',
    caption: 'Quiet intensity and measured rhythm before the closing act.',
    microSpecs: ['LOW LIGHT', 'INTERLUDE', 'CHAPTER IV'],
    transitionType: 'slice-wipe',
  },
  {
    id: 'ch-5',
    title: 'BLOOM',
    navLabel: 'Bloom',
    caption: 'Closing twilight settling into a five-frame keepsake.',
    microSpecs: ['TWILIGHT', 'FINALE', 'CHAPTER V'],
    transitionType: 'band-docking',
  },
];

export function buildCinematicTemplateChapters() {
  return CINEMATIC_CHAPTER_SEEDS.map((seed, idx) => ({
    id: seed.id,
    title: seed.title,
    navLabel: seed.navLabel,
    caption: seed.caption,
    microSpecs: [...seed.microSpecs],
    accentColor: CHAPTER_ACCENT_COLORS[idx] || '#F5E027',
    mediaType: 'video',
    primaryMedia: {
      assetId: `placeholder-ch-${idx + 1}`,
      kind: 'video',
      format: 'mp4',
      url: '',
      alt: `Chapter ${idx + 1} — ${seed.title}`,
      objectFit: 'cover',
      objectPosition: 'center',
      cropScale: 1,
      posterAssetId: '',
      posterUrl: '',
    },
    heroPreviewMedia: null,
    posterMedia: null,
    objectFit: 'cover',
    objectPosition: 'center',
    transitionType: seed.transitionType,
    showOverlayDisplayText: Boolean(seed.showOverlayDisplayText),
    overlayDisplayText: seed.overlayDisplayText || '',
    overlayDisplayPosition: 'bottom-center',
    calloutMode: 'sequential',
    callouts: [],
    gallery: [],
    animation: {
      zoomScale: 1.06,
      duration: 8,
      kenBurns: false,
      textReveal: true,
    },
    petals: { ...CHAPTER_PETAL_DEFAULTS[idx] },
    particles: null,
  }));
}

function sanitizeFolderSegment(input, fallback = 'chapter') {
  const normalized = String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || fallback;
}

async function resolveAdminExperienceDoc(user, experienceId = '') {
  const isPersistedAdmin = user?.role === 'admin';

  if (experienceId) {
    assertValidObjectId(experienceId, 'experience ID');
    const exp = await Experience.findById(experienceId);
    if (!exp) {
      throw new ApiError(404, 'Experience not found.', 'EXPERIENCE_NOT_FOUND');
    }
    if (!isPersistedAdmin && exp.ownerId.toString() !== user.id.toString()) {
      throw new ApiError(
        403,
        'You do not have permission to configure this experience.',
        'FORBIDDEN_MEDIA_ACCESS'
      );
    }
    return exp;
  }

  const filter = isPersistedAdmin ? {} : { ownerId: user.id };
  const existing = await Experience.findOne(filter).sort({ updatedAt: -1 });
  if (existing) {
    return existing;
  }

  const uniqueSlug = `her-cinematic-${crypto.randomBytes(3).toString('hex')}`;
  const initialDoc = buildDefaultExperienceDocument({
    ownerId: user.id,
    title: 'HER · Cinematic Experience',
    slug: uniqueSlug,
    overrides: {
      branding: {
        brandWordmark: 'HER',
        loaderText: 'HER',
        loaderSubtitle: 'AN EDITORIAL FILM IN FIVE CHAPTERS',
        metaDescription: 'Five-chapter cinematic editorial film.',
      },
      hero: {
        enabled: true,
        layout: 'horizontal-bands',
        expandedBandRatio: 0.58,
        displayTitleAlign: 'right-offset',
        displayTitle: 'HER',
        subtitle: 'Five chapters in motion',
        enterLabel: 'Enter Experience',
        scrollHintText: 'SCROLL TO BEGIN',
        bandEnterHint: 'ENTER CHAPTER',
      },
      chapters: buildCinematicTemplateChapters(),
    },
  });

  return Experience.create(initialDoc);
}

export async function getAdminExperienceWorkspace({ user, experienceId = '' }) {
  const isPersistedAdmin = user?.role === 'admin';
  const filter = isPersistedAdmin ? {} : { ownerId: user.id };

  const activeDoc = await resolveAdminExperienceDoc(user, experienceId);
  const [experiences, assets] = await Promise.all([
    Experience.find(filter)
      .select('_id title slug status updatedAt chapters.id chapters.title')
      .sort({ updatedAt: -1 })
      .lean(),
    Asset.find({ experienceId: activeDoc._id }).sort({ createdAt: -1 }).lean(),
  ]);

  return {
    experience: activeDoc.toObject(),
    experiences: experiences.map((item) => ({
      id: item._id.toString(),
      title: item.title,
      slug: item.slug,
      status: item.status,
      chapterCount: Array.isArray(item.chapters) ? item.chapters.length : 0,
      updatedAt: item.updatedAt,
    })),
    assets: assets.map(serializeAsset),
    limits: {
      maxVideoBytes: env.adminUploadLimits.maxVideoBytes,
      maxVideoDurationSeconds: env.adminUploadLimits.maxVideoDurationSeconds,
      allowedFormats: ['mp4', 'webm'],
    },
  };
}

export async function requestAdminChapterVideoSignature({
  user,
  experienceId,
  chapterId,
  mimeType,
  fileSize,
  originalFilename = '',
}) {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured on the server.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  const experience = await resolveAdminExperienceDoc(user, experienceId);
  const cleanChapterId = String(chapterId || '').trim();
  const chapterIndex = (experience.chapters || []).findIndex(
    (ch) => ch.id === cleanChapterId
  );

  if (chapterIndex === -1) {
    throw new ApiError(
      400,
      'Requested chapter does not exist in this experience.',
      'CHAPTER_NOT_FOUND'
    );
  }

  const chapter = experience.chapters[chapterIndex];
  const normalizedMime = typeof mimeType === 'string' ? mimeType.trim().toLowerCase() : '';
  if (!ALLOWED_VIDEO_MIMES.has(normalizedMime)) {
    throw new ApiError(
      400,
      `Unsupported video MIME type "${normalizedMime || 'unknown'}". Allowed: video/mp4, video/webm.`,
      'UNSUPPORTED_MIME_TYPE'
    );
  }

  const maxBytes = env.adminUploadLimits.maxVideoBytes;
  if (typeof fileSize !== 'number' || !Number.isFinite(fileSize) || fileSize < 1) {
    throw new ApiError(400, 'Valid video fileSize is required.', 'INVALID_FILE_SIZE');
  }
  if (fileSize > maxBytes) {
    throw new ApiError(
      413,
      `Video exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`,
      'FILE_TOO_LARGE'
    );
  }

  const chapterSegment = sanitizeFolderSegment(
    chapter.title || chapter.navLabel || chapter.id,
    `chapter-${chapterIndex + 1}`
  );
  const folder = `ourstory/experiences/${experience._id.toString()}/chapters/${chapterSegment}`;
  const uniqueId = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}`;
  const fullPublicId = `${folder}/${uniqueId}`;
  const timestamp = Math.floor(Date.now() / 1000);

  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const signature = signCloudinaryUpload(
    {
      folder,
      public_id: uniqueId,
      timestamp,
    },
    apiSecret
  );

  const uploadToken = jwt.sign(
    {
      purpose: 'admin_chapter_video_upload',
      sub: user.id.toString(),
      experienceId: experience._id.toString(),
      chapterId: cleanChapterId,
      folder,
      publicId: fullPublicId,
      mimeType: normalizedMime,
      originalFilename: String(originalFilename || '').slice(0, 240),
    },
    env.jwtSecret,
    { expiresIn: '15m' }
  );

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    uploadPublicId: uniqueId,
    publicId: fullPublicId,
    resourceType: 'video',
    experienceId: experience._id.toString(),
    chapterId: cleanChapterId,
    maxBytes,
    maxDurationSeconds: env.adminUploadLimits.maxVideoDurationSeconds,
    uploadToken,
  };
}

function isAssetReferencedElsewhere(experienceDoc, assetId, publicId, excludeChapterId) {
  const matchesRef = (ref) => {
    if (!ref || typeof ref !== 'object') return false;
    const refAssetId = ref.assetId ? String(ref.assetId) : '';
    return refAssetId === String(assetId) || (publicId && refAssetId === publicId);
  };

  for (const ch of experienceDoc.chapters || []) {
    if (ch.id !== excludeChapterId && matchesRef(ch.primaryMedia)) return true;
    if (matchesRef(ch.heroPreviewMedia)) return true;
    if (matchesRef(ch.posterMedia)) return true;
    if (Array.isArray(ch.gallery) && ch.gallery.some(matchesRef)) return true;
  }
  if (Array.isArray(experienceDoc.gallery) && experienceDoc.gallery.some(matchesRef)) {
    return true;
  }
  if (matchesRef(experienceDoc.ending?.finalMedia)) return true;
  return false;
}

export async function registerAdminChapterVideo(
  { user, uploadToken, cloudinaryResult },
  {
    verifyRemoteResource = fetchCloudinaryVideoResource,
    destroyRemote = destroyCloudinaryAsset,
  } = {}
) {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary credentials are not configured on the server.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  if (!uploadToken || typeof uploadToken !== 'string') {
    throw new ApiError(400, 'Signed uploadToken is required.', 'MISSING_UPLOAD_TOKEN');
  }

  let intent;
  try {
    intent = jwt.verify(uploadToken, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Upload authorization token is invalid or expired.', 'INVALID_UPLOAD_TOKEN');
  }

  if (
    intent?.purpose !== 'admin_chapter_video_upload' ||
    intent?.sub !== user.id.toString()
  ) {
    throw new ApiError(403, 'Upload authorization does not belong to current admin session.', 'FORBIDDEN_MEDIA_ACCESS');
  }

  if (!cloudinaryResult || typeof cloudinaryResult !== 'object') {
    throw new ApiError(400, 'Cloudinary upload result payload is required.', 'INVALID_UPLOAD_RESULT');
  }

  const clientPublicId = String(cloudinaryResult.public_id || '').trim();
  const clientVersion = Number(cloudinaryResult.version);
  const clientSignature = String(cloudinaryResult.signature || '').trim();
  const clientSecureUrl = String(cloudinaryResult.secure_url || '').trim();

  if (!clientPublicId || clientPublicId !== intent.publicId) {
    throw new ApiError(
      403,
      'Uploaded public_id does not match authorized upload target.',
      'PUBLIC_ID_MISMATCH'
    );
  }

  if (!Number.isFinite(clientVersion) || clientVersion <= 0) {
    throw new ApiError(400, 'Cloudinary upload version is missing or invalid.', 'INVALID_CLOUDINARY_VERSION');
  }

  const { cloudName, apiSecret } = getCloudinaryCredentials();
  const expectedPrefix = `https://res.cloudinary.com/${cloudName}/`;
  if (!clientSecureUrl.startsWith(expectedPrefix)) {
    throw new ApiError(
      400,
      'Uploaded secure_url does not match configured Cloudinary account.',
      'INVALID_CLOUDINARY_URL'
    );
  }

  const signatureValid = verifyCloudinaryResponseSignature(
    {
      publicId: clientPublicId,
      version: Math.floor(clientVersion),
      signature: clientSignature,
    },
    apiSecret
  );
  if (!signatureValid) {
    throw new ApiError(403, 'Cloudinary response signature verification failed.', 'INVALID_CLOUDINARY_SIGNATURE');
  }

  // Retrieve & verify authoritative resource metadata via Cloudinary Admin API
  const remoteResource = await verifyRemoteResource(clientPublicId);
  if (!remoteResource || remoteResource.public_id !== intent.publicId) {
    throw new ApiError(
      403,
      'Cloudinary resource lookup did not match expected public_id.',
      'PUBLIC_ID_MISMATCH'
    );
  }

  const resourceType = String(remoteResource.resource_type || '').trim().toLowerCase();
  if (resourceType !== 'video') {
    throw new ApiError(
      400,
      `Uploaded Cloudinary resource_type "${resourceType || 'unknown'}" must be "video".`,
      'RESOURCE_TYPE_MISMATCH'
    );
  }

  const format = String(remoteResource.format || '').trim().toLowerCase();
  if (!ALLOWED_VIDEO_FORMATS.has(format)) {
    await destroyRemote(clientPublicId, 'video').catch(() => {});
    throw new ApiError(
      400,
      `Uploaded format "${format || 'unknown'}" is not allowed. Must be MP4 or WebM.`,
      'UNSUPPORTED_MEDIA_FORMAT'
    );
  }

  const bytes = Number(remoteResource.bytes);
  const maxBytes = env.adminUploadLimits.maxVideoBytes;
  if (!Number.isFinite(bytes) || bytes < 1 || bytes > maxBytes) {
    await destroyRemote(clientPublicId, 'video').catch(() => {});
    throw new ApiError(
      400,
      `Uploaded video size exceeds configured ${Math.round(maxBytes / (1024 * 1024))} MB limit.`,
      'INVALID_FILE_SIZE'
    );
  }

  const duration =
    typeof remoteResource.duration === 'number' && Number.isFinite(remoteResource.duration)
      ? remoteResource.duration
      : typeof cloudinaryResult.duration === 'number' && Number.isFinite(cloudinaryResult.duration)
        ? cloudinaryResult.duration
        : null;

  const maxDuration = env.adminUploadLimits.maxVideoDurationSeconds;
  if (duration !== null && duration > maxDuration) {
    await destroyRemote(clientPublicId, 'video').catch(() => {});
    throw new ApiError(
      400,
      `Video duration (${duration.toFixed(1)}s) exceeds maximum allowed ${maxDuration}s limit.`,
      'VIDEO_DURATION_EXCEEDED'
    );
  }

  const secureUrl = String(remoteResource.secure_url || clientSecureUrl).trim();
  if (!secureUrl.startsWith(expectedPrefix)) {
    throw new ApiError(400, 'Verified Cloudinary URL does not match configured cloud.', 'INVALID_CLOUDINARY_URL');
  }

  const experience = await resolveAdminExperienceDoc(user, intent.experienceId);
  const chapterIndex = (experience.chapters || []).findIndex(
    (ch) => ch.id === intent.chapterId
  );
  if (chapterIndex === -1) {
    throw new ApiError(404, 'Target chapter no longer exists.', 'CHAPTER_NOT_FOUND');
  }

  const chapter = experience.chapters[chapterIndex];
  const previousAssetId =
    chapter.primaryMedia?.assetId && !chapter.primaryMedia.assetId.startsWith('placeholder-')
      ? String(chapter.primaryMedia.assetId)
      : '';

  const width =
    typeof remoteResource.width === 'number' && Number.isFinite(remoteResource.width)
      ? remoteResource.width
      : typeof cloudinaryResult.width === 'number'
        ? cloudinaryResult.width
        : null;
  const height =
    typeof remoteResource.height === 'number' && Number.isFinite(remoteResource.height)
      ? remoteResource.height
      : typeof cloudinaryResult.height === 'number'
        ? cloudinaryResult.height
        : null;

  const cloudinaryAssetId = String(
    remoteResource.asset_id || cloudinaryResult.asset_id || ''
  ).trim();
  const originalFilename = String(
    cloudinaryResult.original_filename ||
      remoteResource.original_filename ||
      intent.originalFilename ||
      clientPublicId.split('/').pop() ||
      'chapter-video'
  ).slice(0, 240);

  let assetDoc = await Asset.findOne({
    experienceId: experience._id,
    publicId: clientPublicId,
  });
  let isNewAsset = false;

  if (!assetDoc) {
    isNewAsset = true;
    try {
      assetDoc = await Asset.create({
        ownerId: experience.ownerId,
        experienceId: experience._id,
        provider: 'cloudinary',
        cloudinaryAssetId,
        publicId: clientPublicId,
        secureUrl,
        resourceType: 'video',
        format,
        originalFilename,
        mimeType: intent.mimeType,
        fileSize: bytes,
        width,
        height,
        duration,
        version: Math.floor(Number(remoteResource.version || clientVersion)),
        folder: intent.folder,
        chapterId: intent.chapterId,
      });
    } catch (err) {
      if (err?.code === 11000) {
        assetDoc = await Asset.findOne({
          experienceId: experience._id,
          publicId: clientPublicId,
        });
        isNewAsset = false;
      } else {
        throw err;
      }
    }
  }

  chapter.mediaType =
    Array.isArray(chapter.gallery) && chapter.gallery.length > 0
      ? 'video_gallery'
      : 'video';
  chapter.primaryMedia = {
    ...(chapter.primaryMedia?.toObject ? chapter.primaryMedia.toObject() : chapter.primaryMedia || {}),
    assetId: assetDoc._id.toString(),
    kind: 'video',
    format,
    url: secureUrl,
    alt: chapter.primaryMedia?.alt || `${chapter.title} video`,
    objectFit: chapter.primaryMedia?.objectFit || chapter.objectFit || 'cover',
    objectPosition:
      chapter.primaryMedia?.objectPosition || chapter.objectPosition || 'center',
    cropScale: chapter.primaryMedia?.cropScale || 1,
    posterAssetId: '',
    posterUrl: '',
  };
  chapter.posterMedia = null;

  try {
    await experience.save();
  } catch (err) {
    if (isNewAsset && assetDoc) {
      await assetDoc.deleteOne().catch(() => {});
    }
    throw err;
  }

  let oldAssetDeleted = false;
  if (previousAssetId && previousAssetId !== assetDoc._id.toString()) {
    const oldAsset = await Asset.findById(previousAssetId);
    if (
      oldAsset &&
      oldAsset.experienceId.toString() === experience._id.toString() &&
      !isAssetReferencedElsewhere(experience, oldAsset._id, oldAsset.publicId, chapter.id)
    ) {
      if (oldAsset.provider === 'cloudinary' && oldAsset.publicId && isCloudinaryConfigured()) {
        try {
          await destroyRemote(oldAsset.publicId, oldAsset.resourceType);
        } catch (err) {
          console.warn('[admin-media] Old Cloudinary asset cleanup warning:', err.message);
        }
      }
      await oldAsset.deleteOne();
      oldAssetDeleted = true;
    }
  }

  return {
    experience: experience.toObject(),
    asset: serializeAsset(assetDoc),
    replacedAssetId: previousAssetId || null,
    oldAssetDeleted,
  };
}

export async function deleteAdminChapterVideo(
  { user, experienceId, chapterId },
  { destroyRemote = destroyCloudinaryAsset } = {}
) {
  const experience = await resolveAdminExperienceDoc(user, experienceId);
  const cleanChapterId = String(chapterId || '').trim();
  const chapterIndex = (experience.chapters || []).findIndex(
    (ch) => ch.id === cleanChapterId
  );

  if (chapterIndex === -1) {
    throw new ApiError(404, 'Requested chapter not found.', 'CHAPTER_NOT_FOUND');
  }

  const chapter = experience.chapters[chapterIndex];
  const currentAssetId =
    chapter.primaryMedia?.assetId && !chapter.primaryMedia.assetId.startsWith('placeholder-')
      ? String(chapter.primaryMedia.assetId)
      : '';

  let assetDoc = null;
  if (currentAssetId) {
    assetDoc = await Asset.findById(currentAssetId).catch(() => null);
  }
  if (!assetDoc && chapter.primaryMedia?.url) {
    assetDoc = await Asset.findOne({
      experienceId: experience._id,
      secureUrl: chapter.primaryMedia.url,
    });
  }

  let cloudinaryDeleted = false;
  let shouldDeleteAssetDoc = false;

  if (assetDoc) {
    const referencedElsewhere = isAssetReferencedElsewhere(
      experience,
      assetDoc._id,
      assetDoc.publicId,
      chapter.id
    );
    shouldDeleteAssetDoc = !referencedElsewhere;

    if (!referencedElsewhere && assetDoc.provider === 'cloudinary' && assetDoc.publicId) {
      await destroyRemote(assetDoc.publicId, assetDoc.resourceType || 'video');
      cloudinaryDeleted = true;
    }
  }

  chapter.mediaType =
    Array.isArray(chapter.gallery) && chapter.gallery.length > 0
      ? 'video_gallery'
      : 'video';
  chapter.primaryMedia = {
    assetId: `placeholder-ch-${chapterIndex + 1}`,
    kind: 'video',
    format: 'mp4',
    url: '',
    alt: `${chapter.title} placeholder`,
    objectFit: chapter.primaryMedia?.objectFit || chapter.objectFit || 'cover',
    objectPosition:
      chapter.primaryMedia?.objectPosition || chapter.objectPosition || 'center',
    cropScale: chapter.primaryMedia?.cropScale || 1,
    posterAssetId: '',
    posterUrl: '',
  };
  chapter.posterMedia = null;

  await experience.save();

  if (assetDoc && shouldDeleteAssetDoc) {
    await assetDoc.deleteOne();
  }

  return {
    experience: experience.toObject(),
    chapterId: chapter.id,
    deletedAssetId: assetDoc?._id?.toString() || null,
    cloudinaryDeleted,
  };
}
