import { apiClient } from './apiClient.js';

const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_VIDEO_EXTENSIONS = new Set(['mp4', 'webm']);

export const DEFAULT_ADMIN_VIDEO_LIMITS = Object.freeze({
  maxVideoBytes: 20 * 1024 * 1024,
  maxVideoDurationSeconds: 15,
  allowedFormats: ['mp4', 'webm'],
});

export function isUserAdminAllowed(user) {
  if (!user) return false;
  return Boolean(user?.adminAccess?.allowed || user?.role === 'admin');
}

export function formatBytesCompact(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDurationCompact(seconds) {
  const num = Number(seconds);
  if (!Number.isFinite(num) || num <= 0) return '—';
  return `${num.toFixed(1)}s`;
}

/**
 * Derives a frame poster JPG URL from a Cloudinary video delivery URL when no explicit posterUrl is set.
 */
export function getCloudinaryVideoThumbnailUrl(videoUrl) {
  if (typeof videoUrl !== 'string' || !videoUrl.trim()) return '';
  const trimmed = videoUrl.trim();
  if (!trimmed.includes('res.cloudinary.com') || !trimmed.includes('/video/upload/')) {
    return '';
  }
  const withoutQuery = trimmed.split(/[?#]/)[0];
  return withoutQuery
    .replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto/')
    .replace(/\.(mp4|webm|mov|m4v)$/i, '.jpg');
}

/**
 * Resolves display metadata for an admin chapter panel from normalized chapter + asset map.
 */
export function resolveAdminVideoDescriptor(chapter, assets = []) {
  const primary = chapter?.primaryMedia || {};
  const assetId =
    typeof primary.assetId === 'string' && !primary.assetId.startsWith('placeholder-')
      ? primary.assetId.trim()
      : '';

  const matchedAsset = Array.isArray(assets)
    ? assets.find(
        (item) =>
          (assetId && (item.id === assetId || item._id === assetId || item.publicId === assetId)) ||
          (primary.url && item.secureUrl === primary.url)
      ) || null
    : null;

  const url = (matchedAsset?.secureUrl || primary.url || '').trim();
  const hasVideo = Boolean(url);
  const posterUrl =
    (primary.posterUrl || getCloudinaryVideoThumbnailUrl(url) || '').trim();

  const fallbackNameFromUrl = url ? url.split('/').pop()?.split(/[?#]/)[0] || '' : '';

  return {
    hasVideo,
    url,
    posterUrl,
    assetId: matchedAsset?.id || assetId,
    publicId: matchedAsset?.publicId || '',
    cloudinaryAssetId: matchedAsset?.cloudinaryAssetId || '',
    filename: matchedAsset?.originalFilename || fallbackNameFromUrl,
    format: matchedAsset?.format || primary.format || '',
    fileSize: matchedAsset?.bytes ?? null,
    duration: matchedAsset?.duration ?? null,
    width: matchedAsset?.width ?? null,
    height: matchedAsset?.height ?? null,
    createdAt: matchedAsset?.createdAt || null,
  };
}

export function inferVideoMimeType(file) {
  if (!file) return '';
  const direct = typeof file.type === 'string' ? file.type.trim().toLowerCase() : '';
  if (ALLOWED_VIDEO_MIMES.has(direct)) return direct;

  const ext = String(file.name || '').split('.').pop()?.trim().toLowerCase() || '';
  if (ext === 'mp4') return 'video/mp4';
  if (ext === 'webm') return 'video/webm';
  return direct;
}

export function validateAdminVideoFile(file, limits = DEFAULT_ADMIN_VIDEO_LIMITS) {
  if (!file) {
    throw new Error('Select a video file to upload.');
  }

  const ext = String(file.name || '').split('.').pop()?.trim().toLowerCase() || '';
  const mimeType = inferVideoMimeType(file);
  if (!ALLOWED_VIDEO_MIMES.has(mimeType) && !ALLOWED_VIDEO_EXTENSIONS.has(ext)) {
    throw new Error('Unsupported video format. Allowed formats: MP4 and WebM.');
  }

  const maxBytes = limits?.maxVideoBytes || DEFAULT_ADMIN_VIDEO_LIMITS.maxVideoBytes;
  if (!Number.isFinite(file.size) || file.size <= 0) {
    throw new Error('Selected video file is empty.');
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    throw new Error(`Video exceeds ${maxMb} MB limit (${formatBytesCompact(file.size)}).`);
  }

  return {
    mimeType: mimeType || (ext === 'webm' ? 'video/webm' : 'video/mp4'),
    fileSize: file.size,
  };
}

/**
 * Probes local video metadata duration via object URL (no Base64 conversion).
 * Falls back cleanly if the browser cannot decode metadata locally; server still enforces duration.
 */
export function probeVideoDurationSeconds(file, timeoutMs = 4000) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !URL?.createObjectURL) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);
    let settled = false;

    const cleanup = (value) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve(value);
    };

    const timer = window.setTimeout(() => cleanup(null), timeoutMs);
    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => {
      const duration = Number(video.duration);
      cleanup(Number.isFinite(duration) && duration > 0 ? duration : null);
    };
    video.onerror = () => cleanup(null);
    video.src = objectUrl;
  });
}

export async function fetchAdminSystemStatus() {
  const response = await apiClient.get('/admin/system-status');
  return response.data;
}

export async function fetchAdminExperience(experienceId = '') {
  const response = await apiClient.get('/admin/experience', {
    params: experienceId ? { experienceId } : undefined,
  });
  return response.data;
}

export async function requestAdminVideoSignature({
  experienceId,
  chapterId,
  mimeType,
  fileSize,
  originalFilename,
}) {
  const response = await apiClient.post('/admin/media/video-signature', {
    experienceId,
    chapterId,
    mimeType,
    fileSize,
    originalFilename,
  });
  return response.data;
}

export async function registerAdminChapterVideo({ uploadToken, cloudinaryResult }) {
  const response = await apiClient.post('/admin/media/register-video', {
    uploadToken,
    cloudinaryResult,
  });
  return response.data;
}

export async function deleteAdminChapterVideo({ experienceId, chapterId }) {
  const response = await apiClient.delete('/admin/media/video', {
    data: { experienceId, chapterId },
  });
  return response.data;
}

/**
 * Performs a direct signed XHR POST from the browser to Cloudinary's video upload API.
 */
export function uploadVideoDirectToCloudinary({ signaturePayload, file, onProgress }) {
  return new Promise((resolve, reject) => {
    const endpoint = `https://api.cloudinary.com/v1_1/${signaturePayload.cloudName}/video/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signaturePayload.apiKey);
    formData.append('timestamp', String(signaturePayload.timestamp));
    formData.append('signature', signaturePayload.signature);
    formData.append('folder', signaturePayload.folder);
    formData.append(
      'public_id',
      signaturePayload.uploadPublicId || signaturePayload.publicId
    );

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(90, Math.max(4, Math.round((event.loaded / event.total) * 90)));
        onProgress(pct);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error('Invalid JSON response returned by Cloudinary.'));
        }
      } else {
        let message = 'Cloudinary direct video upload failed.';
        try {
          const parsed = JSON.parse(xhr.responseText);
          message = parsed?.error?.message || message;
        } catch {
          // ignore malformed error body
        }
        reject(new Error(message));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error while uploading directly to Cloudinary.'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Video upload was cancelled.'));
    });

    xhr.send(formData);
  });
}

/**
 * Full direct upload flow:
 * validate -> request signature -> upload browser-to-Cloudinary -> verify & register in MongoDB.
 */
export async function uploadAdminChapterVideo({
  experienceId,
  chapterId,
  file,
  limits = DEFAULT_ADMIN_VIDEO_LIMITS,
  onProgress,
  onStage,
}) {
  const { mimeType, fileSize } = validateAdminVideoFile(file, limits);
  onProgress?.(2);
  onStage?.('Checking video metadata...');

  const maxDuration =
    limits?.maxVideoDurationSeconds || DEFAULT_ADMIN_VIDEO_LIMITS.maxVideoDurationSeconds;
  const detectedDuration = await probeVideoDurationSeconds(file);
  if (detectedDuration !== null && detectedDuration > maxDuration + 0.5) {
    throw new Error(
      `Video duration (${detectedDuration.toFixed(1)}s) exceeds the ${maxDuration}s limit.`
    );
  }

  onStage?.('Signing Cloudinary upload...');
  onProgress?.(5);
  const signaturePayload = await requestAdminVideoSignature({
    experienceId,
    chapterId,
    mimeType,
    fileSize,
    originalFilename: file.name,
  });

  onStage?.('Uploading directly to Cloudinary...');
  const cloudinaryResult = await uploadVideoDirectToCloudinary({
    signaturePayload,
    file,
    onProgress,
  });

  onStage?.('Verifying with Cloudinary & saving to MongoDB...');
  onProgress?.(95);
  const registered = await registerAdminChapterVideo({
    uploadToken: signaturePayload.uploadToken,
    cloudinaryResult,
  });

  onProgress?.(100);
  onStage?.('Upload complete');
  return registered;
}
