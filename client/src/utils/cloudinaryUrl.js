export function isCloudinaryUrl(url) {
  return (
    typeof url === 'string' &&
    url.includes('res.cloudinary.com/') &&
    url.includes('/upload/')
  );
}

export function injectCloudinaryTransform(url, transform) {
  if (!isCloudinaryUrl(url) || !transform) return url || '';
  const marker = '/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const prefix = url.slice(0, idx + marker.length);
  const rest = url.slice(idx + marker.length);

  // Avoid double-injecting if the segment right after /upload/ already contains transforms (e.g. f_auto, q_auto)
  const firstSegment = rest.split('/')[0] || '';
  if (!/^v\d+$/.test(firstSegment) && firstSegment.includes('_')) {
    return url;
  }

  return `${prefix}${transform}/${rest}`;
}

export function getOptimizedImageUrl(
  url,
  { width = 1920, quality = 'auto', format = 'auto', crop = 'limit' } = {}
) {
  if (!isCloudinaryUrl(url)) return url || '';
  const parts = [`f_${format}`, `q_${quality}`];
  if (width) parts.push(`w_${width}`, `c_${crop}`);
  return injectCloudinaryTransform(url, parts.join(','));
}

export function getOptimizedVideoUrl(
  url,
  { width = 1920, quality = 'auto' } = {}
) {
  if (!isCloudinaryUrl(url)) return url || '';
  const parts = ['f_auto', `q_${quality}`, 'vc_auto'];
  if (width) parts.push(`w_${width}`, 'c_limit');
  return injectCloudinaryTransform(url, parts.join(','));
}

export function getVideoPosterUrl(url, { width = 1280 } = {}) {
  if (!isCloudinaryUrl(url)) return '';
  const parts = ['so_0', 'f_jpg', 'q_auto'];
  if (width) parts.push(`w_${width}`, 'c_limit');
  const transformed = injectCloudinaryTransform(url, parts.join(','));
  return transformed.replace(/\.[a-z0-9]+(\?.*)?$/i, '.jpg$1');
}

export function getThumbnailUrl(url, resourceType = 'image', { width = 480 } = {}) {
  if (!isCloudinaryUrl(url)) return url || '';
  if (resourceType === 'video') {
    const transformed = injectCloudinaryTransform(
      url,
      `so_0,f_jpg,q_auto,w_${width},c_fill`
    );
    return transformed.replace(/\.[a-z0-9]+(\?.*)?$/i, '.jpg$1');
  }
  if (resourceType === 'image') {
    return injectCloudinaryTransform(url, `f_auto,q_auto,w_${width},c_fill`);
  }
  return url;
}

export function getAudioDeliveryUrl(url) {
  return url || '';
}
