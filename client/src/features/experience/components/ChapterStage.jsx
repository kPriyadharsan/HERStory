import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { resolveMediaAsset } from '../../media/mediaUtils.js';
import { MEDIA_TYPES } from '../experienceSchema.js';
import { resolveEffectSettings, resolveThemeSettings } from '../experienceUtils.js';
import { ChapterGalleryModal } from './ChapterGalleryModal.jsx';
import { ChapterHud } from './ChapterHud.jsx';
import { SpatialCalloutLayer } from './SpatialCalloutLayer.jsx';

function computeRenderedMediaBounds(containerWidth, containerHeight, naturalSize, objectFit) {
  if (!containerWidth || !containerHeight) {
    return null;
  }

  if (
    objectFit !== 'contain' ||
    !naturalSize?.width ||
    !naturalSize?.height
  ) {
    return {
      left: 0,
      top: 0,
      width: containerWidth,
      height: containerHeight,
    };
  }

  const containerRatio = containerWidth / containerHeight;
  const mediaRatio = naturalSize.width / naturalSize.height;

  if (mediaRatio > containerRatio) {
    const fittedHeight = containerWidth / mediaRatio;
    return {
      left: 0,
      top: (containerHeight - fittedHeight) / 2,
      width: containerWidth,
      height: fittedHeight,
    };
  }

  const fittedWidth = containerHeight * mediaRatio;
  return {
    left: (containerWidth - fittedWidth) / 2,
    top: 0,
    width: fittedWidth,
    height: containerHeight,
  };
}

export function ChapterStage({
  experience,
  chapters = [],
  chapter,
  chapterIndex = 0,
  assetRegistry = {},
  overlaysOpen = false,
  isTransitioning = false,
  onSelectChapter,
  onNextChapter,
  onPrevChapter,
  onSelectHero,
}) {
  const stageRef = useRef(null);
  const mediaStageRef = useRef(null);
  const mediaZoomRef = useRef(null);
  const overlayTitleRef = useRef(null);
  const wheelCooldownRef = useRef(0);
  const touchStartYRef = useRef(null);

  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [naturalSize, setNaturalSize] = useState(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [chapterClock, setChapterClock] = useState(0);

  const themeSettings = useMemo(
    () => resolveThemeSettings(experience, chapter),
    [experience, chapter]
  );
  const resolvedEffects = useMemo(
    () => resolveEffectSettings(experience, chapter),
    [experience, chapter]
  );

  const primaryResolved = useMemo(
    () => resolveMediaAsset(chapter?.primaryMedia, assetRegistry),
    [chapter?.primaryMedia, assetRegistry]
  );

  const effectiveObjectFit =
    chapter?.primaryMedia?.objectFit || chapter?.objectFit || 'cover';
  const effectiveObjectPosition =
    chapter?.primaryMedia?.objectPosition || chapter?.objectPosition || 'center';
  const effectiveCropScale =
    typeof chapter?.primaryMedia?.cropScale === 'number'
      ? chapter.primaryMedia.cropScale
      : 1;

  const isVideoChapter = primaryResolved.kind === 'video' && primaryResolved.resolved;
  const galleryItems = useMemo(
    () => (Array.isArray(chapter?.gallery) ? chapter.gallery : []),
    [chapter?.gallery]
  );
  const showGalleryButton =
    galleryItems.length > 0 ||
    chapter?.mediaType === MEDIA_TYPES.IMAGE_GALLERY ||
    chapter?.mediaType === MEDIA_TYPES.VIDEO_GALLERY;

  const overlayDisplayText =
    chapter?.overlayDisplayText || experience?.brandWordmark || '';
  const hasOverlayDisplay = Boolean(chapter?.showOverlayDisplayText && overlayDisplayText);
  const isBottomCenterOverlay = chapter?.overlayDisplayPosition !== 'center';

  // Reset gallery & elapsed timer on chapter switch
  useEffect(() => {
    setIsGalleryOpen(false);
    setNaturalSize(null);
    setChapterClock(0);
  }, [chapter?.id]);

  // Measure Top Media Stage container for accurate media-relative spatial callout coordinates
  useEffect(() => {
    const el = mediaStageRef.current;
    if (!el || typeof window === 'undefined') return undefined;

    const updateSize = () => {
      setContainerSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Subtle clock for timed spatial callouts on image/placeholder chapters
  useEffect(() => {
    if (isVideoChapter || typeof window === 'undefined') {
      return undefined;
    }

    const startMs = performance.now();
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setChapterClock((performance.now() - startMs) / 1000);
    }, 250);

    return () => window.clearInterval(timer);
  }, [chapter?.id, isVideoChapter]);

  // Subtle Ken Burns zoom for image chapters & overlay display text reveal
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      if (!isVideoChapter && resolvedEffects.kenBurns && mediaZoomRef.current) {
        gsap.fromTo(
          mediaZoomRef.current,
          { scale: 1 },
          {
            scale: resolvedEffects.zoomScale || 1.08,
            duration: resolvedEffects.duration || 8,
            ease: 'none',
          }
        );
      }

      if (hasOverlayDisplay && resolvedEffects.textReveal && overlayTitleRef.current) {
        if (isBottomCenterOverlay) {
          gsap.fromTo(
            overlayTitleRef.current,
            { yPercent: 55, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.6,
              ease: 'expo.out',
            }
          );
        } else {
          gsap.fromTo(
            overlayTitleRef.current,
            { opacity: 0, y: 20, scale: 0.96 },
            {
              opacity: 0.88,
              y: 0,
              scale: 1,
              duration: 0.8,
              ease: 'power3.out',
            }
          );
        }
      }
    }, stageRef);

    return () => ctx.revert();
  }, [
    chapter?.id,
    hasOverlayDisplay,
    isBottomCenterOverlay,
    isVideoChapter,
    resolvedEffects.duration,
    resolvedEffects.kenBurns,
    resolvedEffects.textReveal,
    resolvedEffects.zoomScale,
  ]);

  // Intelligent next-chapter media preparation without interrupting active video
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const nextChapter = chapters[chapterIndex + 1];
    if (!nextChapter) return undefined;

    const timer = window.setTimeout(() => {
      const nextPrimary = resolveMediaAsset(nextChapter.primaryMedia, assetRegistry);
      const nextPoster = resolveMediaAsset(nextChapter.posterMedia, assetRegistry);

      if (nextPoster.resolved && nextPoster.url) {
        const posterImg = new window.Image();
        posterImg.src = nextPoster.url;
      }

      if (nextPrimary.resolved && nextPrimary.url && nextPrimary.kind === 'image') {
        const img = new window.Image();
        img.src = nextPrimary.url;
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [assetRegistry, chapterIndex, chapters]);

  // Wheel & touch swipe navigation between chapters / end card (protected by isTransitioning)
  useEffect(() => {
    if (typeof window === 'undefined' || overlaysOpen || isGalleryOpen || isTransitioning) {
      return undefined;
    }

    const handleWheel = (event) => {
      if (isTransitioning || overlaysOpen || isGalleryOpen) return;
      const now = Date.now();
      if (now - wheelCooldownRef.current < 450) return;

      if (event.deltaY > 36) {
        wheelCooldownRef.current = now;
        onNextChapter?.();
      } else if (event.deltaY < -36) {
        wheelCooldownRef.current = now;
        onPrevChapter?.();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [isGalleryOpen, isTransitioning, onNextChapter, onPrevChapter, overlaysOpen]);

  const mediaBounds = useMemo(
    () =>
      computeRenderedMediaBounds(
        containerSize.width,
        containerSize.height,
        naturalSize,
        effectiveObjectFit
      ),
    [containerSize.height, containerSize.width, effectiveObjectFit, naturalSize]
  );

  if (!chapter) return null;

  return (
    <section
      ref={stageRef}
      aria-label={`Chapter ${chapter.romanNumeral}: ${chapter.title}`}
      data-testid="chapter-stage"
      style={themeSettings.cssVariables}
      onTouchStart={(event) => {
        if (event.touches?.length === 1) {
          touchStartYRef.current = event.touches[0].clientY;
        }
      }}
      onTouchEnd={(event) => {
        if (isTransitioning || overlaysOpen || isGalleryOpen || touchStartYRef.current === null) {
          touchStartYRef.current = null;
          return;
        }
        const endY = event.changedTouches?.[0]?.clientY;
        if (typeof endY === 'number') {
          const deltaY = touchStartYRef.current - endY;
          if (deltaY > 52) {
            onNextChapter?.();
          } else if (deltaY < -52) {
            onPrevChapter?.();
          }
        }
        touchStartYRef.current = null;
      }}
      className="h-full w-full flex flex-col bg-[#080808] overflow-hidden"
    >
      {/* Top Media Stage (Cinema letterbox upper frame) */}
      <div
        ref={mediaStageRef}
        data-testid="chapter-media-stage"
        className="flex-1 min-h-0 relative overflow-hidden bg-[#080808]"
      >
        <div
          ref={mediaZoomRef}
          style={{ transformOrigin: effectiveObjectPosition }}
          className="absolute inset-0 will-change-transform"
        >
          <MediaRenderer
            media={chapter.primaryMedia}
            poster={chapter.posterMedia}
            assetRegistry={assetRegistry}
            objectFit={effectiveObjectFit}
            objectPosition={effectiveObjectPosition}
            cropScale={effectiveCropScale}
            shouldPlay={!overlaysOpen && !isGalleryOpen}
            preloadMode="auto"
            autoPlay
            loop
            muted
            chapterNumber={chapter.chapterNumber || chapterIndex + 1}
            chapterLabel={chapter.title}
            onMediaDimensions={setNaturalSize}
            onTimeUpdate={setChapterClock}
          />
        </div>

        {/* Subtle top vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#080808]/60 to-transparent z-10"
        />

        {/* Optional Editorial Display Overlay (bottom-center default or centered) */}
        {hasOverlayDisplay ? (
          isBottomCenterOverlay ? (
            <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-[10%] z-20 px-4">
              <span
                ref={overlayTitleRef}
                data-testid="chapter-display-overlay"
                style={{
                  color: themeSettings.accentColor,
                  fontFamily: 'var(--exp-heading-font, var(--font-display))',
                }}
                className="block font-display uppercase text-[clamp(5.2rem,14.5vw,12.5rem)] leading-[0.76] tracking-[0.02em] text-[#F5E027] select-none whitespace-nowrap drop-shadow-[0_4px_20px_rgba(0,0,0,0.4)]"
              >
                {overlayDisplayText}
              </span>
            </div>
          ) : (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-6">
              <span
                ref={overlayTitleRef}
                data-testid="chapter-display-overlay"
                style={{
                  color: themeSettings.accentColor,
                  fontFamily: 'var(--exp-heading-font, var(--font-display))',
                }}
                className="font-display text-5xl sm:text-7xl md:text-9xl uppercase tracking-tight text-center drop-shadow-[0_10px_30px_rgba(0,0,0,0.6)] select-none"
              >
                {overlayDisplayText}
              </span>
            </div>
          )
        ) : null}

        {/* Floating Spatial Callouts pinned to rendered media bounds */}
        <SpatialCalloutLayer
          callouts={chapter.callouts}
          calloutMode={chapter.calloutMode || 'sequential'}
          enabled={resolvedEffects.floatingCallouts}
          currentTime={chapterClock}
          accentColor={themeSettings.accentColor}
          mediaBounds={mediaBounds}
        />
      </div>

      {/* Bottom Solid Cinema HUD */}
      <ChapterHud
        chapter={chapter}
        chapterIndex={chapterIndex}
        chapters={chapters}
        accentColor={themeSettings.accentColor}
        textReveal={resolvedEffects.textReveal}
        captionAnimation={resolvedEffects.chapterCaptionAnimations}
        shiftCaptionRight={hasOverlayDisplay && isBottomCenterOverlay}
        overviewLabel={experience?.navigation?.overviewLabel || 'OVERVIEW'}
        galleryCount={showGalleryButton ? galleryItems.length : 0}
        onOpenGallery={() => setIsGalleryOpen(true)}
        onSelectChapter={onSelectChapter}
        onPrev={() => {
          if (typeof onPrevChapter === 'function') {
            onPrevChapter();
          } else if (chapterIndex > 0) {
            onSelectChapter?.(chapterIndex - 1);
          }
        }}
        onNext={() => {
          if (typeof onNextChapter === 'function') {
            onNextChapter();
          } else if (chapterIndex < chapters.length - 1) {
            onSelectChapter?.(chapterIndex + 1);
          }
        }}
        onSelectHero={onSelectHero}
      />

      {/* Optional Chapter Gallery Lightbox */}
      <ChapterGalleryModal
        isOpen={isGalleryOpen}
        chapter={chapter}
        gallery={galleryItems}
        assetRegistry={assetRegistry}
        accentColor={themeSettings.accentColor}
        closeLabel={experience?.navigation?.closeLabel || 'CLOSE'}
        onClose={() => setIsGalleryOpen(false)}
      />
    </section>
  );
}

export default ChapterStage;
