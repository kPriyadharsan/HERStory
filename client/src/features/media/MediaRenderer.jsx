import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getOptimizedImageUrl,
  getOptimizedVideoUrl,
  getThumbnailUrl,
  getVideoPosterUrl,
  isCloudinaryUrl,
} from '../../utils/cloudinaryUrl.js';
import { cn } from '../../utils/cn.js';
import { isLocalMediaPath, resolveMediaAsset } from './mediaUtils.js';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function formatChapterNumeral(chapterNumber) {
  if (typeof chapterNumber === 'number' && Number.isInteger(chapterNumber)) {
    if (chapterNumber >= 1 && chapterNumber <= ROMAN_NUMERALS.length) {
      return ROMAN_NUMERALS[chapterNumber - 1];
    }
    return String(chapterNumber);
  }
  if (typeof chapterNumber === 'string' && chapterNumber.trim()) {
    return chapterNumber.trim();
  }
  return '';
}

function getPlaceholderStatusText(resolved, hasLoadError) {
  if (hasLoadError) return 'Media Unavailable';
  if (resolved.isBase64) return 'Base64 Blocked';
  if (resolved.status === 'invalid') return 'Invalid Format';
  if (resolved.kind === 'audio') return 'Audio Asset';
  if (resolved.isPlaceholder) return 'Editorial Placeholder';
  return 'Awaiting Media';
}

export function MediaRenderer({
  media,
  poster,
  assetRegistry = {},
  className = '',
  objectFit,
  objectPosition,
  cropScale,
  autoPlay = true,
  shouldPlay = true,
  preloadMode = 'metadata',
  thumbnail = false,
  loop = true,
  muted = true,
  controls = false,
  enableZoom = false,
  chapterLabel = '',
  chapterNumber,
  onMediaError,
  onMediaDimensions,
  onTimeUpdate,
}) {
  const [erroredUrl, setErroredUrl] = useState('');
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const videoRef = useRef(null);

  const resolved = useMemo(
    () => resolveMediaAsset(media, assetRegistry),
    [media, assetRegistry]
  );

  const resolvedPoster = useMemo(() => {
    if (!poster) return null;
    return resolveMediaAsset(poster, assetRegistry);
  }, [poster, assetRegistry]);

  const effectiveObjectFit = objectFit || resolved.objectFit || 'cover';
  const effectiveObjectPosition = objectPosition || resolved.objectPosition || 'center';
  const rawCrop =
    typeof cropScale === 'number'
      ? cropScale
      : typeof media?.cropScale === 'number'
        ? media.cropScale
        : 1;
  const effectiveCropScale = Number.isFinite(rawCrop)
    ? Math.max(1, Math.min(2, rawCrop))
    : 1;
  const effectivePosterUrl =
    (resolvedPoster && resolvedPoster.resolved && resolvedPoster.url) ||
    resolved.posterUrl ||
    (resolved.kind === 'video' && isCloudinaryUrl(resolved.url)
      ? getVideoPosterUrl(resolved.url)
      : '') ||
    '';

  const deliveryUrl = useMemo(() => {
    if (!resolved.url) return '';
    if (resolved.isLocal || isLocalMediaPath(resolved.url) || !isCloudinaryUrl(resolved.url)) {
      return resolved.url;
    }
    if (thumbnail) {
      return getThumbnailUrl(resolved.url, resolved.kind);
    }
    if (resolved.kind === 'video') {
      return getOptimizedVideoUrl(resolved.url);
    }
    if (resolved.kind === 'image') {
      return getOptimizedImageUrl(resolved.url);
    }
    return resolved.url;
  }, [resolved.isLocal, resolved.kind, resolved.url, thumbnail]);

  const hasLoadError = Boolean(deliveryUrl && erroredUrl === deliveryUrl);
  const canRenderVisualMedia =
    resolved.resolved &&
    !hasLoadError &&
    (resolved.kind === 'image' || resolved.kind === 'video');

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || resolved.kind !== 'video' || !canRenderVisualMedia) {
      setAutoplayBlocked(false);
      return undefined;
    }

    const syncPlayback = () => {
      const hidden = typeof document !== 'undefined' && document.hidden;
      if (shouldPlay && autoPlay && !hidden) {
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => setAutoplayBlocked(false))
            .catch((err) => {
              if (err?.name === 'NotAllowedError') {
                setAutoplayBlocked(true);
              }
            });
        }
      } else {
        videoEl.pause();
      }
    };

    syncPlayback();

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', syncPlayback);
      return () => document.removeEventListener('visibilitychange', syncPlayback);
    }
    return undefined;
  }, [autoPlay, canRenderVisualMedia, resolved.kind, deliveryUrl, shouldPlay]);

  const numeral = formatChapterNumeral(chapterNumber);
  const statusText = getPlaceholderStatusText(resolved, hasLoadError);

  const handleElementError = () => {
    if (deliveryUrl) {
      setErroredUrl(deliveryUrl);
    }
    if (typeof onMediaError === 'function') {
      onMediaError({
        assetId: resolved.assetId,
        url: resolved.url,
        kind: resolved.kind,
        reason: 'load-error',
      });
    }
  };

  const needsCredentials =
    Boolean(deliveryUrl) &&
    deliveryUrl.startsWith('http') &&
    deliveryUrl.includes('/media/');

  const mediaStyle = {
    objectFit: effectiveObjectFit,
    objectPosition: effectiveObjectPosition,
    transformOrigin: effectiveObjectPosition,
    ...(effectiveCropScale > 1 ? { transform: `scale(${effectiveCropScale})` } : {}),
  };

  if (!canRenderVisualMedia) {
    return (
      <div
        role="img"
        aria-label={
          chapterLabel
            ? `${chapterLabel} ${statusText}`
            : resolved.alt || 'OurStory editorial media placeholder'
        }
        className={cn(
          'relative w-full h-full overflow-hidden bg-[#0D0D0F] border border-[#F5F3EE]/12 flex items-center justify-center select-none',
          className
        )}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(245,224,39,0.09),rgba(13,13,15,0.4)_55%,rgba(8,8,8,0.96)_100%)]"
        />

        {/* Subtle editorial frame crosshairs */}
        <span
          aria-hidden="true"
          className="absolute top-3 left-3 w-3 h-3 border-t border-l border-[#F5E027]/45"
        />
        <span
          aria-hidden="true"
          className="absolute top-3 right-3 w-3 h-3 border-t border-r border-[#F5E027]/45"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-3 left-3 w-3 h-3 border-b border-l border-[#F5E027]/45"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-3 w-3 h-3 border-b border-r border-[#F5E027]/45"
        />

        <div className="relative z-10 flex flex-col items-center justify-center text-center px-5 py-4 max-w-sm gap-2">
          <div className="flex items-center gap-2">
            {numeral ? (
              <span className="font-display text-2xl sm:text-3xl tracking-wider text-[#F5E027] leading-none">
                {numeral}
              </span>
            ) : null}
            {numeral && chapterLabel ? (
              <span className="text-[#F5F3EE]/30 text-xs">·</span>
            ) : null}
            {chapterLabel ? (
              <span className="font-serif-editorial italic text-base sm:text-lg text-[#F5F3EE]/90 truncate max-w-[220px]">
                {chapterLabel}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] border border-[#F5E027]/35 bg-[#080808]/80 text-[#F5E027]">
              {statusText}
            </span>
            {resolved.assetId ? (
              <span className="px-2 py-0.5 text-[10px] font-mono tracking-wide border border-[#F5F3EE]/15 bg-[#080808]/80 text-[#8E8C88]">
                {resolved.assetId}
              </span>
            ) : null}
            {resolved.kind ? (
              <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] border border-[#F5F3EE]/12 bg-[#080808]/60 text-[#F5F3EE]/70">
                {resolved.kind}
              </span>
            ) : null}
          </div>

          {resolved.error || hasLoadError ? (
            <p className="text-[11px] text-[#8E8C88] leading-snug">
              {hasLoadError
                ? 'Source failed to load or decode.'
                : resolved.error}
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative w-full h-full overflow-hidden bg-[#080808]',
        className
      )}
    >
      {resolved.kind === 'video' ? (
        <video
          ref={videoRef}
          key={deliveryUrl}
          src={deliveryUrl}
          poster={effectivePosterUrl || undefined}
          crossOrigin={needsCredentials ? 'use-credentials' : undefined}
          autoPlay={autoPlay && shouldPlay}
          loop={loop}
          muted={muted}
          controls={controls}
          playsInline
          preload={preloadMode}
          onLoadedMetadata={(event) => {
            const el = event.currentTarget;
            if (typeof onMediaDimensions === 'function' && el.videoWidth && el.videoHeight) {
              onMediaDimensions({ width: el.videoWidth, height: el.videoHeight });
            }
          }}
          onTimeUpdate={(event) => {
            if (typeof onTimeUpdate === 'function') {
              onTimeUpdate(event.currentTarget.currentTime);
            }
          }}
          onError={handleElementError}
          style={mediaStyle}
          className={cn(
            'w-full h-full block transition-transform duration-700 ease-out motion-reduce:transition-none',
            enableZoom && 'hover:scale-105 motion-reduce:hover:scale-100'
          )}
        />
      ) : (
        <img
          key={deliveryUrl}
          src={deliveryUrl}
          alt={resolved.alt || chapterLabel || 'OurStory visual chapter'}
          crossOrigin={needsCredentials ? 'use-credentials' : undefined}
          loading="lazy"
          decoding="async"
          onLoad={(event) => {
            const el = event.currentTarget;
            if (typeof onMediaDimensions === 'function' && el.naturalWidth && el.naturalHeight) {
              onMediaDimensions({ width: el.naturalWidth, height: el.naturalHeight });
            }
          }}
          onError={handleElementError}
          style={mediaStyle}
          className={cn(
            'w-full h-full block transition-transform duration-700 ease-out motion-reduce:transition-none',
            enableZoom && 'hover:scale-105 motion-reduce:hover:scale-100'
          )}
        />
      )}

      {resolved.kind === 'video' && autoplayBlocked && !controls ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            videoRef.current?.play().then(() => setAutoplayBlocked(false)).catch(() => {});
          }}
          className="absolute bottom-4 right-4 z-20 px-3 py-1.5 bg-[#080808]/85 backdrop-blur-sm border border-[#F5E027]/60 text-[10px] font-ui uppercase tracking-[0.18em] text-[#F5E027] cursor-pointer"
        >
          Tap to Play
        </button>
      ) : null}
    </div>
  );
}
