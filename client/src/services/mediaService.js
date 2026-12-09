import { buildMediaStreamUrl } from '../utils/experienceAdapter.js';
import { apiClient } from './apiClient.js';

const CHUNK_SIZE_BYTES = 768 * 1024; // ~768 KB binary -> ~1.02 MB Base64 per HTTP chunk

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

const SUPPORTED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/mp4',
  'audio/x-m4a',
]);

function resolveFileMimeType(file) {
  if (file?.type && SUPPORTED_MIMES.has(file.type.toLowerCase())) {
    return file.type.toLowerCase();
  }
  const ext = file?.name?.split('.').pop()?.toLowerCase() || '';
  return EXTENSION_MIME_FALLBACK[ext] || file?.type || '';
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file as Base64.'));
    reader.readAsDataURL(blob);
  });
}

export function extractMediaMetadata(file, mimeType) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof URL?.createObjectURL !== 'function') {
      resolve({ width: null, height: null, duration: null });
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    let settled = false;
    const finish = (meta) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      resolve(meta);
    };

    const timeout = window.setTimeout(() => {
      finish({ width: null, height: null, duration: null });
    }, 1500);

    if (mimeType.startsWith('image/')) {
      const img = new window.Image();
      img.onload = () => {
        window.clearTimeout(timeout);
        finish({
          width: img.naturalWidth || null,
          height: img.naturalHeight || null,
          duration: null,
        });
      };
      img.onerror = () => {
        window.clearTimeout(timeout);
        finish({ width: null, height: null, duration: null });
      };
      img.src = objectUrl;
      return;
    }

    if (mimeType.startsWith('video/')) {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        finish({
          width: video.videoWidth || null,
          height: video.videoHeight || null,
          duration: Number.isFinite(video.duration) ? Math.round(video.duration * 10) / 10 : null,
        });
      };
      video.onerror = () => {
        window.clearTimeout(timeout);
        finish({ width: null, height: null, duration: null });
      };
      video.src = objectUrl;
      return;
    }

    if (mimeType.startsWith('audio/')) {
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        finish({
          width: null,
          height: null,
          duration: Number.isFinite(audio.duration) ? Math.round(audio.duration * 10) / 10 : null,
        });
      };
      audio.onerror = () => {
        window.clearTimeout(timeout);
        finish({ width: null, height: null, duration: null });
      };
      audio.src = objectUrl;
      return;
    }

    window.clearTimeout(timeout);
    finish({ width: null, height: null, duration: null });
  });
}

function hydrateAsset(asset) {
  if (!asset) return asset;
  const id = asset._id || asset.id;
  return {
    ...asset,
    id,
    _id: id,
    streamUrl: buildMediaStreamUrl(id),
  };
}

export async function listExperienceAssets(experienceId) {
  const response = await apiClient.get('/media/assets', {
    params: { experienceId },
  });
  return (response.data.assets || []).map(hydrateAsset);
}

export async function deleteExperienceAsset(assetId) {
  const response = await apiClient.delete(`/media/assets/${assetId}`);
  return response.data;
}

export async function uploadFileToExperience({
  experienceId,
  file,
  replaceAssetId = null,
  onProgress,
}) {
  if (!experienceId || !file) {
    throw new Error('Experience ID and file are required.');
  }

  const mimeType = resolveFileMimeType(file);
  if (!SUPPORTED_MIMES.has(mimeType)) {
    throw new Error(
      `Unsupported file type "${mimeType || file.name}". Supported: JPG, PNG, WEBP, MP4, WebM, MP3, WAV, AAC.`
    );
  }

  onProgress?.(5);
  const metadata = await extractMediaMetadata(file, mimeType);

  // Small files upload in a single Base64 request
  if (file.size <= CHUNK_SIZE_BYTES) {
    const base64Data = await blobToBase64(file);
    onProgress?.(45);
    const response = await apiClient.post('/media/upload', {
      experienceId,
      filename: file.name,
      mimeType,
      base64Data,
      width: metadata.width,
      height: metadata.height,
      duration: metadata.duration,
      replaceAssetId,
    });
    onProgress?.(100);
    return hydrateAsset(response.data.asset);
  }

  // Large files / videos stream via chunked Base64 upload into MongoDB GridFS
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
  const initRes = await apiClient.post('/media/uploads/init', {
    experienceId,
    filename: file.name,
    mimeType,
    totalChunks,
    totalBytes: file.size,
    width: metadata.width,
    height: metadata.height,
    duration: metadata.duration,
    replaceAssetId,
  });

  const uploadId = initRes.data.uploadId;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
    const start = chunkIndex * CHUNK_SIZE_BYTES;
    const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
    const slice = file.slice(start, end);
    const base64Chunk = await blobToBase64(slice);

    await apiClient.post('/media/uploads/chunk', {
      uploadId,
      chunkIndex,
      base64Chunk,
    });

    const pct = Math.min(92, Math.round(10 + ((chunkIndex + 1) / totalChunks) * 82));
    onProgress?.(pct);
  }

  const completeRes = await apiClient.post('/media/uploads/complete', { uploadId });
  onProgress?.(100);
  return hydrateAsset(completeRes.data.asset);
}
