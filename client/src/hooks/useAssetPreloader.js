import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getHeroPreviewMedia } from '../features/experience/experienceUtils.js';
import { resolveMediaAsset } from '../features/media/mediaUtils.js';
import { getVideoPosterUrl } from '../utils/cloudinaryUrl.js';

const DEFAULT_MIN_DURATION_MS = 1100;
const DEFAULT_MAX_WAIT_MS = 3200;
const PER_VIDEO_TIMEOUT_MS = 3000;

function addTargetFromRef(mediaRef, assetRegistry, seen, targets) {
  if (!mediaRef) return;
  const resolved = resolveMediaAsset(mediaRef, assetRegistry);

  if (resolved.resolved && resolved.url && !resolved.isPlaceholder) {
    const kind = resolved.kind === 'video' ? 'video' : 'image';
    const key = `${kind}:${resolved.url}`;
    if (!seen.has(key)) {
      seen.add(key);
      targets.push({ key, kind, url: resolved.url });
    }
  }

  const derivedPoster =
    resolved.posterUrl ||
    (resolved.kind === 'video' ? getVideoPosterUrl(resolved.url) : '');

  if (derivedPoster) {
    const posterKey = `image:${derivedPoster}`;
    if (!seen.has(posterKey)) {
      seen.add(posterKey);
      targets.push({ key: posterKey, kind: 'image', url: derivedPoster });
    }
  }
}

function collectPreloadTargets(experience, assetRegistry) {
  const chapters = Array.isArray(experience?.chapters) ? experience.chapters : [];
  const seen = new Set();
  const targets = [];

  for (const chapter of chapters) {
    addTargetFromRef(getHeroPreviewMedia(chapter), assetRegistry, seen, targets);
    if (chapter?.primaryMedia) {
      addTargetFromRef(chapter.primaryMedia, assetRegistry, seen, targets);
    }
  }

  return targets;
}

/**
 * Preloads critical hero/opening assets for an experience while guaranteeing:
 * - Placeholder assets (`placeholder-*` or empty URLs) never block readiness.
 * - Minimum smooth progress duration (`minDurationMs`) for editorial reveal pacing.
 * - Maximum wait cap (`maxWaitMs`) so slow or large videos never hang the loader.
 */
export function useAssetPreloader(experience, { assetRegistry = {}, enabled = true } = {}) {
  const preloaderConfig = experience?.preloader || {};
  const preloaderEnabled = Boolean(enabled && preloaderConfig.enabled !== false);

  const minDurationMs =
    typeof preloaderConfig.minDurationMs === 'number' &&
    Number.isFinite(preloaderConfig.minDurationMs) &&
    preloaderConfig.minDurationMs >= 0
      ? preloaderConfig.minDurationMs
      : DEFAULT_MIN_DURATION_MS;

  const rawMaxWaitMs =
    typeof preloaderConfig.maxWaitMs === 'number' &&
    Number.isFinite(preloaderConfig.maxWaitMs) &&
    preloaderConfig.maxWaitMs >= 500
      ? preloaderConfig.maxWaitMs
      : DEFAULT_MAX_WAIT_MS;

  const maxWaitMs = Math.max(minDurationMs, rawMaxWaitMs);

  const targets = useMemo(
    () => collectPreloadTargets(experience, assetRegistry),
    [experience, assetRegistry]
  );

  const targetsKey = useMemo(
    () => targets.map((item) => item.key).join('|'),
    [targets]
  );

  const targetsRef = useRef(targets);
  targetsRef.current = targets;

  const [progress, setProgress] = useState(preloaderEnabled ? 0 : 100);
  const [isReady, setIsReady] = useState(!preloaderEnabled);
  const [timedOut, setTimedOut] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const restart = useCallback(() => {
    setProgress(0);
    setIsReady(false);
    setTimedOut(false);
    setReplayKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!preloaderEnabled) {
      setProgress(100);
      setIsReady(true);
      setTimedOut(false);
      return undefined;
    }

    if (typeof window === 'undefined' || typeof document === 'undefined') {
      setProgress(100);
      setIsReady(true);
      setTimedOut(false);
      return undefined;
    }

    let cancelled = false;
    const activeTargets = targetsRef.current;
    const totalAssets = activeTargets.length;
    let settledAssets = 0;
    let allAssetsSettled = totalAssets === 0;
    let hasTimedOut = false;
    let completed = false;
    let rafId = null;
    let capTimerId = null;
    const cleanups = [];

    const startTime =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();

    const getNow = () =>
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();

    const finish = (didTimeout = false) => {
      if (cancelled || completed) return;
      completed = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (capTimerId !== null) {
        clearTimeout(capTimerId);
        capTimerId = null;
      }
      setTimedOut(didTimeout);
      setProgress(100);
      setIsReady(true);
    };

    const markAssetSettled = () => {
      if (cancelled || completed) return;
      settledAssets += 1;
      if (settledAssets >= totalAssets) {
        allAssetsSettled = true;
      }
    };

    setProgress(0);
    setIsReady(false);
    setTimedOut(false);

    for (const target of activeTargets) {
      let assetDone = false;
      const settleOnce = () => {
        if (assetDone) return;
        assetDone = true;
        markAssetSettled();
      };

      if (target.kind === 'video') {
        const video = document.createElement('video');
        video.preload = 'auto';
        video.muted = true;
        video.playsInline = true;

        const videoTimeout = setTimeout(
          settleOnce,
          Math.min(maxWaitMs, PER_VIDEO_TIMEOUT_MS)
        );

        const onLoaded = () => {
          clearTimeout(videoTimeout);
          settleOnce();
        };

        video.addEventListener('canplay', onLoaded, { once: true });
        video.addEventListener('loadeddata', onLoaded, { once: true });
        video.addEventListener('error', onLoaded, { once: true });
        video.src = target.url;
        if (typeof video.load === 'function') {
          try {
            video.load();
          } catch {
            onLoaded();
          }
        }

        cleanups.push(() => {
          clearTimeout(videoTimeout);
          video.removeEventListener('canplay', onLoaded);
          video.removeEventListener('loadeddata', onLoaded);
          video.removeEventListener('error', onLoaded);
          video.removeAttribute('src');
          if (typeof video.load === 'function') {
            try {
              video.load();
            } catch {
              // Ignore teardown errors
            }
          }
        });
      } else {
        const img = new window.Image();
        img.onload = settleOnce;
        img.onerror = settleOnce;
        img.src = target.url;

        cleanups.push(() => {
          img.onload = null;
          img.onerror = null;
        });
      }
    }

    capTimerId = setTimeout(() => {
      if (cancelled || completed) return;
      hasTimedOut = !allAssetsSettled;
      finish(hasTimedOut);
    }, maxWaitMs);

    const tick = () => {
      if (cancelled || completed) return;
      const elapsed = Math.max(0, getNow() - startTime);
      const timeRatio = minDurationMs > 0 ? Math.min(1, elapsed / minDurationMs) : 1;
      const assetRatio = totalAssets > 0 ? Math.min(1, settledAssets / totalAssets) : 1;

      if ((allAssetsSettled || hasTimedOut) && timeRatio >= 1) {
        finish(hasTimedOut);
        return;
      }

      const nextProgress = allAssetsSettled
        ? Math.round(timeRatio * 100)
        : Math.min(95, Math.round((0.65 * timeRatio + 0.35 * assetRatio) * 100));

      setProgress((prev) => (nextProgress > prev ? nextProgress : prev));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      if (capTimerId !== null) {
        clearTimeout(capTimerId);
      }
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, [preloaderEnabled, minDurationMs, maxWaitMs, targetsKey, replayKey]);

  return {
    progress,
    isReady,
    timedOut,
    replayKey,
    restart,
  };
}
