import { apiClient } from './apiClient.js';

const EXTENSION_MIME_FALLBACK = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
};

const MIME_TO_CATEGORY = {
  'image/jpeg': 'image',
  'image/jpg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'video/mp4': 'video',
  'video/webm': 'video',
  'audio/mpeg': 'audio',
  'audio/mp3': 'audio',
  'audio/wav': 'audio',
  'audio/x-wav': 'audio',
  'audio/aac': 'audio',
  'audio/mp4': 'audio',
  'audio/x-m4a': 'audio',
};

const DEFAULT_CLOUDINARY_TIMEOUT_MS = 180000;

function createMediaError(message, code = 'CLOUDINARY_UPLOAD_ERROR', status = 0, details = null) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  error.details = details;
  return error;
}

function mapCloudinaryHttpError(status, parsed) {
  const cloudMsg = parsed?.error?.message || '';
  if (status === 401 || status === 403) {
    return createMediaError(
      cloudMsg || 'Cloudinary upload authorization expired or rejected. Please try again.',
      'CLOUDINARY_AUTH_ERROR',
      status
    );
  }
  if (status === 413) {
    return createMediaError(
      cloudMsg || 'File size exceeds Cloudinary upload limits.',
      'CLOUDINARY_FILE_TOO_LARGE',
      413
    );
  }
  if (status === 420 || status === 429) {
    return createMediaError(
      cloudMsg || 'Cloudinary upload rate limit reached. Wait a moment and retry.',
      'CLOUDINARY_RATE_LIMIT',
      status
    );
  }
  if (status === 400) {
    return createMediaError(
      cloudMsg || 'Cloudinary rejected the file format or upload parameters.',
      'CLOUDINARY_BAD_REQUEST',
      400
    );
  }
  return createMediaError(
    cloudMsg || `Cloudinary upload failed with HTTP status ${status}.`,
    'CLOUDINARY_UPLOAD_FAILED',
    status
  );
}

export function resolveUploadDescriptor(file) {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    throw createMediaError(
      'Selected file is empty or unreadable (0 bytes).',
      'EMPTY_FILE',
      400
    );
  }

  let mimeType = typeof file?.type === 'string' ? file.type.trim().toLowerCase() : '';
  if (!MIME_TO_CATEGORY[mimeType]) {
    const ext = file?.name?.split('.').pop()?.toLowerCase() || '';
    mimeType = EXTENSION_MIME_FALLBACK[ext] || mimeType;
  }

  const mediaCategory = MIME_TO_CATEGORY[mimeType] || null;
  if (!mediaCategory) {
    throw createMediaError(
      `Unsupported file format "${mimeType || file?.name}". Allowed: JPG, PNG, WEBP, MP4, WebM, MP3, WAV, AAC.`,
      'UNSUPPORTED_MIME_TYPE',
      400
    );
  }

  return { mimeType, mediaCategory };
}

function uploadDirectToCloudinary({
  cloudName,
  resourceType,
  apiKey,
  timestamp,
  signature,
  folder,
  publicId,
  uploadPublicId,
  file,
  onProgress,
  signal,
  timeoutMs = DEFAULT_CLOUDINARY_TIMEOUT_MS,
}) {
  return new Promise((resolve, reject) => {
    if (!cloudName || !resourceType || !apiKey || !signature || !(uploadPublicId || publicId)) {
      reject(
        createMediaError(
          'Incomplete signed upload authorization received from server.',
          'INVALID_UPLOAD_AUTH',
          500
        )
      );
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('signature', signature);
    formData.append('folder', folder);
    formData.append('public_id', uploadPublicId || publicId);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`);
    xhr.timeout = timeoutMs;

    const handleExternalAbort = () => {
      xhr.abort();
    };
    if (signal) {
      if (signal.aborted) {
        reject(createMediaError('Upload to Cloudinary was cancelled.', 'CLOUDINARY_ABORTED', 0));
        return;
      }
      signal.addEventListener('abort', handleExternalAbort, { once: true });
    }

    const cleanup = () => {
      if (signal) {
        signal.removeEventListener('abort', handleExternalAbort);
      }
    };

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.min(92, Math.round((event.loaded / event.total) * 90));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      cleanup();
      let parsed = null;
      try {
        parsed = JSON.parse(xhr.responseText || '{}');
      } catch {
        reject(
          createMediaError(
            `Unexpected non-JSON response from Cloudinary (HTTP ${xhr.status}).`,
            'CLOUDINARY_INVALID_RESPONSE',
            xhr.status
          )
        );
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        if (!parsed?.public_id || !parsed?.signature || !parsed?.secure_url || !parsed?.version) {
          reject(
            createMediaError(
              'Cloudinary upload response was missing required verification metadata.',
              'CLOUDINARY_INCOMPLETE_RESULT',
              502
            )
          );
          return;
        }
        resolve(parsed);
      } else {
        reject(mapCloudinaryHttpError(xhr.status, parsed));
      }
    };

    xhr.ontimeout = () => {
      cleanup();
      reject(
        createMediaError(
          'Direct upload to Cloudinary timed out. Check your internet connection or try a smaller file.',
          'CLOUDINARY_TIMEOUT',
          408
        )
      );
    };

    xhr.onabort = () => {
      cleanup();
      reject(createMediaError('Upload to Cloudinary was cancelled.', 'CLOUDINARY_ABORTED', 0));
    };

    xhr.onerror = () => {
      cleanup();
      reject(
        createMediaError(
          'Network or CORS error during direct upload to Cloudinary. Check connectivity and Cloudinary origin settings.',
          'CLOUDINARY_NETWORK_ERROR',
          0
        )
      );
    };

    xhr.send(formData);
  });
}

export async function requestUploadSignature({
  experienceId,
  mediaCategory,
  mimeType,
  fileSize,
  originalFilename,
}) {
  const response = await apiClient.post('/media/signature', {
    experienceId,
    mediaCategory,
    mimeType,
    fileSize,
    originalFilename,
  });
  return response.data;
}

export async function registerUploadedAsset({ uploadToken, cloudinaryResult }) {
  const response = await apiClient.post('/media/register', {
    uploadToken,
    cloudinaryResult,
  });
  return response.data.asset;
}

export async function replaceMediaAsset({ assetId, uploadToken, cloudinaryResult }) {
  const response = await apiClient.post(`/media/${assetId}/replace`, {
    uploadToken,
    cloudinaryResult,
  });
  return response.data;
}

export async function listExperienceAssets(experienceId) {
  const response = await apiClient.get(`/media/experience/${experienceId}`);
  return response.data.assets || [];
}

export async function getMediaAsset(assetId) {
  const response = await apiClient.get(`/media/${assetId}`);
  return response.data.asset;
}

export async function deleteExperienceAsset(assetId, { force = false } = {}) {
  const response = await apiClient.delete(
    `/media/${assetId}${force ? '?force=true' : ''}`
  );
  return response.data;
}

/**
 * Complete browser-to-Cloudinary direct signed upload flow (Steps 1–11).
 * Never proxies binary files through Express and never uses Base64.
 */
export async function uploadFileToExperience({
  experienceId,
  file,
  replaceAssetId = null,
  onProgress,
  signal,
}) {
  if (!experienceId || !file) {
    throw createMediaError('Experience ID and file are required.', 'INVALID_UPLOAD_REQUEST', 400);
  }

  const { mimeType, mediaCategory } = resolveUploadDescriptor(file);
  onProgress?.(4);

  // Step 2–5: Request backend signed upload authorization
  const auth = await requestUploadSignature({
    experienceId,
    mediaCategory,
    mimeType,
    fileSize: file.size,
    originalFilename: file.name,
  });

  if (auth?.maxBytes && file.size > auth.maxBytes) {
    throw createMediaError(
      `File exceeds maximum ${mediaCategory} upload limit (${Math.round(auth.maxBytes / (1024 * 1024))} MB).`,
      'FILE_TOO_LARGE',
      413
    );
  }

  onProgress?.(10);

  // Step 6–7: Direct FormData upload to Cloudinary
  const cloudinaryResult = await uploadDirectToCloudinary({
    cloudName: auth.cloudName,
    resourceType: auth.resourceType,
    apiKey: auth.apiKey,
    timestamp: auth.timestamp,
    signature: auth.signature,
    folder: auth.folder,
    publicId: auth.publicId,
    uploadPublicId: auth.uploadPublicId,
    file,
    onProgress,
    signal,
  });

  onProgress?.(95);

  // Step 8–11: Register (or safely replace) verified Cloudinary asset in MongoDB
  if (replaceAssetId) {
    const replaceResult = await replaceMediaAsset({
      assetId: replaceAssetId,
      uploadToken: auth.uploadToken,
      cloudinaryResult,
    });
    onProgress?.(100);
    return replaceResult;
  }

  const asset = await registerUploadedAsset({
    uploadToken: auth.uploadToken,
    cloudinaryResult,
  });
  onProgress?.(100);
  return asset;
}
