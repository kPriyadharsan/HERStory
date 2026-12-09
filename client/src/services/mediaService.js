import { apiClient } from './apiClient.js';

export async function requestUploadSignature({ experienceId, resourceType = 'auto' }) {
  const response = await apiClient.post('/media/signature', {
    experienceId,
    resourceType,
  });
  return response.data;
}

export async function listExperienceAssets(experienceId) {
  const response = await apiClient.get('/media/assets', {
    params: { experienceId },
  });
  return response.data.assets;
}

export async function registerAssetRecord(payload) {
  const response = await apiClient.post('/media/assets', payload);
  return response.data.asset;
}

export async function deleteExperienceAsset(assetId) {
  const response = await apiClient.delete(`/media/assets/${assetId}`);
  return response.data;
}

function uploadFormDataWithProgress(url, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(
            new Error(parsed?.error?.message || `Cloudinary upload failed (${xhr.status}).`)
          );
        }
      } catch {
        reject(new Error('Invalid response from media upload provider.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during media upload.'));
    xhr.send(formData);
  });
}

function derivePosterUrlForVideo(secureUrl) {
  if (!secureUrl || typeof secureUrl !== 'string') return '';
  if (!secureUrl.includes('/video/upload/')) return '';
  return secureUrl
    .replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto/')
    .replace(/\.[a-z0-9]+$/i, '.jpg');
}

export async function uploadFileToExperience({
  experienceId,
  file,
  kindHint = 'image',
  onProgress,
}) {
  if (!experienceId || !file) {
    throw new Error('Experience ID and file are required for upload.');
  }

  const isAudio =
    kindHint === 'audio' ||
    file.type.startsWith('audio/') ||
    /\.(mp3|wav|aac|m4a)$/i.test(file.name);
  const isVideo =
    !isAudio &&
    (kindHint === 'video' ||
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov)$/i.test(file.name));

  // Cloudinary uses 'video' resource_type for audio and video files
  const cloudinaryResourceType = isAudio || isVideo ? 'video' : 'image';

  const sig = await requestUploadSignature({
    experienceId,
    resourceType: cloudinaryResourceType,
  });

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sig.apiKey);
  formData.append('timestamp', String(sig.timestamp));
  formData.append('signature', sig.signature);
  formData.append('folder', sig.folder);

  const uploadUrl = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${cloudinaryResourceType}/upload`;
  const cloudResult = await uploadFormDataWithProgress(uploadUrl, formData, onProgress);

  const normalizedResourceType = isAudio
    ? 'audio'
    : isVideo
      ? 'video'
      : 'image';

  const posterUrl =
    normalizedResourceType === 'video'
      ? derivePosterUrlForVideo(cloudResult.secure_url)
      : '';

  const asset = await registerAssetRecord({
    experienceId,
    provider: 'cloudinary',
    publicId: cloudResult.public_id,
    secureUrl: cloudResult.secure_url,
    posterUrl,
    resourceType: normalizedResourceType,
    mimeType: file.type || `${normalizedResourceType}/${cloudResult.format || ''}`,
    width: typeof cloudResult.width === 'number' ? cloudResult.width : null,
    height: typeof cloudResult.height === 'number' ? cloudResult.height : null,
    duration: typeof cloudResult.duration === 'number' ? cloudResult.duration : null,
    bytes: typeof cloudResult.bytes === 'number' ? cloudResult.bytes : file.size,
  });

  return asset;
}
