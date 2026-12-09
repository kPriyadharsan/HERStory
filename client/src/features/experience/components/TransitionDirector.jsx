import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { getHeroPreviewMedia } from '../experienceUtils.js';

const SLICE_COUNT = 5;
const STAIRCASE_WIDTHS_5 = ['34%', '48%', '66%', '84%', '100%'];

function getStaircaseWidth(index, total) {
  if (total === 5 && STAIRCASE_WIDTHS_5[index]) {
    return STAIRCASE_WIDTHS_5[index];
  }
  if (total <= 1) return '100%';
  return `${Math.round(34 + (66 * index) / (total - 1))}%`;
}

function captureOutgoingMediaCanvas() {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return null;
  }

  const stageEl =
    document.querySelector('[data-testid="chapter-media-stage"]') ||
    document.querySelector('[data-testid="chapter-stage"]');
  if (!stageEl) return null;

  const rect = stageEl.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width || window.innerWidth));
  const height = Math.max(1, Math.round(rect.height || window.innerHeight));

  const videoEl = stageEl.querySelector('video');
  const imgEl = stageEl.querySelector('img');
  const sourceEl =
    videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0
      ? videoEl
      : imgEl && imgEl.complete && imgEl.naturalWidth > 0
        ? imgEl
        : null;

  if (!sourceEl) return null;

  const srcW = sourceEl.videoWidth || sourceEl.naturalWidth;
  const srcH = sourceEl.videoHeight || sourceEl.naturalHeight;
  if (!srcW || !srcH) return null;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Match object-fit: cover crop geometry
    const containerRatio = width / height;
    const mediaRatio = srcW / srcH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (mediaRatio > containerRatio) {
      sw = srcH * containerRatio;
      sx = (srcW - sw) / 2;
    } else {
      sh = srcW / containerRatio;
      sy = (srcH - sh) / 2;
    }

    ctx.drawImage(sourceEl, sx, sy, sw, sh, 0, 0, width, height);
    // Test CORS readability before slicing
    ctx.getImageData(0, 0, 1, 1);
    return canvas;
  } catch {
    return null;
  }
}

function resolveSliceFallbackMedia(chapter) {
  if (!chapter) return null;
  if (chapter.posterMedia && (chapter.posterMedia.url || chapter.posterMedia.assetId)) {
    return chapter.posterMedia;
  }
  if (chapter.primaryMedia?.posterUrl) {
    return {
      assetId: chapter.primaryMedia.posterAssetId || '',
      kind: 'image',
      format: 'jpg',
      url: chapter.primaryMedia.posterUrl,
      objectFit: chapter.primaryMedia.objectFit || chapter.objectFit || 'cover',
      objectPosition: chapter.primaryMedia.objectPosition || chapter.objectPosition || 'center',
      cropScale: chapter.primaryMedia.cropScale || 1,
    };
  }
  return chapter.primaryMedia || null;
}

export function TransitionDirector({
  transition,
  chapters = [],
  assetRegistry = {},
  onMidpoint,
  onComplete,
}) {
  const rootRef = useRef(null);
  const bloomRef = useRef(null);
  const topShutterRef = useRef(null);
  const bottomShutterRef = useRef(null);
  const fadeRef = useRef(null);
  const zoomRef = useRef(null);
  const sliceRefs = useRef([]);
  const sliceCanvasRefs = useRef([]);
  const dockBackdropRef = useRef(null);
  const dockWrapRef = useRef(null);
  const dockBandRefs = useRef([]);

  const midpointRef = useRef(onMidpoint);
  const completeRef = useRef(onComplete);
  midpointRef.current = onMidpoint;
  completeRef.current = onComplete;

  const transitionId = transition?.id;
  const transitionType = transition?.type;

  sliceRefs.current = sliceRefs.current.slice(0, SLICE_COUNT);
  sliceCanvasRefs.current = sliceCanvasRefs.current.slice(0, SLICE_COUNT);
  dockBandRefs.current = dockBandRefs.current.slice(0, chapters.length);

  useEffect(() => {
    if (!transitionId || !transitionType || !rootRef.current) {
      return undefined;
    }

    let midpointFired = false;
    let rafId1 = null;
    let rafId2 = null;
    let morphTl = null;
    let cancelled = false;

    const triggerMidpoint = () => {
      if (!midpointFired) {
        midpointFired = true;
        midpointRef.current?.();
      }
    };

    const finishTransition = () => {
      if (!cancelled) {
        triggerMidpoint();
        completeRef.current?.();
      }
    };

    if (prefersReducedMotion()) {
      finishTransition();
      return undefined;
    }

    // For slice-wipe, capture the live outgoing video/image frame BEFORE mounting Chapter V
    if (transitionType === 'slice-wipe') {
      const snapshotCanvas = captureOutgoingMediaCanvas();
      if (snapshotCanvas) {
        const sliceW = snapshotCanvas.width;
        const sliceH = Math.max(1, Math.round(snapshotCanvas.height / SLICE_COUNT));
        sliceCanvasRefs.current.forEach((sliceCanvas, idx) => {
          if (!sliceCanvas) return;
          try {
            sliceCanvas.width = sliceW;
            sliceCanvas.height = sliceH;
            const sCtx = sliceCanvas.getContext('2d');
            if (!sCtx) return;
            const sy = Math.round((idx * snapshotCanvas.height) / SLICE_COUNT);
            const sh = Math.max(1, Math.round(snapshotCanvas.height / SLICE_COUNT));
            sCtx.drawImage(snapshotCanvas, 0, sy, sliceW, sh, 0, 0, sliceW, sliceH);
            sliceCanvas.style.opacity = '1';
          } catch {
            // Fall back silently to poster/image layer
          }
        });
      }
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          if (transitionType !== 'band-docking') {
            finishTransition();
          }
        },
      });

      switch (transitionType) {
        case 'bloom-dissolve': {
          tl.fromTo(
            bloomRef.current,
            { opacity: 0 },
            {
              opacity: 0.96,
              duration: 0.42,
              ease: 'power2.in',
              onComplete: triggerMidpoint,
            }
          ).to(bloomRef.current, {
            opacity: 0,
            duration: 0.55,
            ease: 'power2.out',
          });
          break;
        }

        case 'smash-cut': {
          triggerMidpoint();
          tl.to({}, { duration: 0.62 });
          break;
        }

        case 'eyelid-shutter': {
          tl.fromTo(
            [topShutterRef.current, bottomShutterRef.current],
            { height: '0%' },
            {
              height: '51%',
              duration: 0.48,
              ease: 'power3.inOut',
              onComplete: triggerMidpoint,
            }
          ).to(
            [topShutterRef.current, bottomShutterRef.current],
            {
              height: '0%',
              duration: 0.55,
              ease: 'power3.inOut',
            },
            '+=0.08'
          );
          break;
        }

        case 'slice-wipe': {
          triggerMidpoint();
          const slices = sliceRefs.current.filter(Boolean);
          slices.forEach((sliceEl, idx) => {
            const exitX = idx % 2 === 0 ? -105 : 105;
            tl.to(
              sliceEl,
              {
                xPercent: exitX,
                duration: 0.72,
                ease: 'power3.inOut',
              },
              idx * 0.055
            );
          });
          break;
        }

        case 'band-docking': {
          const bands = dockBandRefs.current.filter(Boolean);
          if (bands.length === 0) {
            finishTransition();
            break;
          }

          if (dockBackdropRef.current) {
            tl.fromTo(
              dockBackdropRef.current,
              { opacity: 0 },
              { opacity: 1, duration: 0.35, ease: 'power2.out' },
              0
            );
          }

          // Beat 1 (0.0–1.05s): Staircase cascade from left
          bands.forEach((bandEl, idx) => {
            const targetWidth = getStaircaseWidth(idx, bands.length);
            tl.fromTo(
              bandEl,
              { xPercent: -100, width: targetWidth, opacity: 1 },
              {
                xPercent: 0,
                width: targetWidth,
                duration: 0.65,
                ease: 'expo.out',
              },
              idx * 0.1
            );
          });

          // Beat 2 & 3 (1.05s+): Mount EndCard underneath, measure [data-endcard-dock-target], dock-morph
          tl.call(
            () => {
              triggerMidpoint();

              const startMorphAfterMount = () => {
                if (cancelled) return;
                const rootEl = rootRef.current;
                const dockWrapEl = dockWrapRef.current;
                if (!rootEl || !dockWrapEl) {
                  finishTransition();
                  return;
                }

                const rootRect = rootEl.getBoundingClientRect();
                const targetEl = document.querySelector('[data-endcard-dock-target]');
                const isDesktop =
                  typeof window !== 'undefined' && window.innerWidth >= 1024;

                let targetRect = null;
                if (targetEl) {
                  const r = targetEl.getBoundingClientRect();
                  if (r.width > 10 && r.height > 10) {
                    targetRect = {
                      x: r.left - rootRect.left,
                      y: r.top - rootRect.top,
                      width: r.width,
                      height: r.height,
                    };
                  }
                }

                if (!targetRect) {
                  targetRect = isDesktop
                    ? {
                        x: Math.round(rootRect.width * 0.05),
                        y: Math.round(rootRect.height * 0.09),
                        width: Math.min(310, Math.max(240, Math.round(rootRect.width * 0.23))),
                        height: Math.round(rootRect.height * 0.82),
                      }
                    : {
                        x: 24,
                        y: 24,
                        width: Math.max(120, rootRect.width - 48),
                        height: 150,
                      };
                }

                morphTl = gsap.timeline({
                  onComplete: finishTransition,
                });

                if (dockBackdropRef.current) {
                  morphTl.to(
                    dockBackdropRef.current,
                    {
                      opacity: 0,
                      duration: 0.65,
                      ease: 'power2.inOut',
                    },
                    0
                  );
                }

                morphTl
                  .to(
                    dockWrapEl,
                    {
                      x: targetRect.x,
                      y: targetRect.y,
                      width: targetRect.width,
                      height: targetRect.height,
                      duration: 0.85,
                      ease: 'expo.inOut',
                    },
                    0
                  )
                  .to(
                    bands,
                    {
                      width: '100%',
                      duration: 0.85,
                      ease: 'expo.inOut',
                    },
                    0
                  );

                if (targetEl) {
                  morphTl.to(
                    targetEl,
                    {
                      opacity: 1,
                      duration: 0.18,
                      ease: 'power2.out',
                    },
                    0.85
                  );
                }

                morphTl.to(
                  rootEl,
                  {
                    opacity: 0,
                    duration: 0.18,
                    ease: 'power2.out',
                  },
                  0.85
                );
              };

              if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
                rafId1 = window.requestAnimationFrame(() => {
                  rafId2 = window.requestAnimationFrame(startMorphAfterMount);
                });
              } else {
                startMorphAfterMount();
              }
            },
            [],
            1.05
          );
          break;
        }

        case 'zoom': {
          tl.fromTo(
            zoomRef.current,
            { opacity: 0, scale: 0.92 },
            {
              opacity: 1,
              scale: 1.03,
              duration: 0.32,
              ease: 'power2.in',
              onComplete: triggerMidpoint,
            }
          ).to(zoomRef.current, {
            opacity: 0,
            scale: 1.1,
            duration: 0.42,
            ease: 'power2.out',
          });
          break;
        }

        case 'crossfade':
        default: {
          tl.fromTo(
            fadeRef.current,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.28,
              ease: 'power2.inOut',
              onComplete: triggerMidpoint,
            }
          ).to(fadeRef.current, {
            opacity: 0,
            duration: 0.36,
            ease: 'power2.out',
          });
          break;
        }
      }
    }, rootRef);

    return () => {
      cancelled = true;
      if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        if (rafId1 !== null) window.cancelAnimationFrame(rafId1);
        if (rafId2 !== null) window.cancelAnimationFrame(rafId2);
      }
      if (morphTl) {
        morphTl.kill();
      }
      ctx.revert();
    };
  }, [transitionId, transitionType]);

  if (!transition) {
    return null;
  }

  const outgoingChapter = transition.fromChapter;
  const sliceFallbackMedia = resolveSliceFallbackMedia(outgoingChapter);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-testid="transition-director"
      data-transition-type={transition.type}
      className="fixed top-[48px] inset-x-0 bottom-0 z-[40] pointer-events-auto overflow-hidden"
    >
      {transition.type === 'bloom-dissolve' ? (
        <div
          ref={bloomRef}
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #FFFFFF 0%, #FFFDF4 45%, #F8EED6 100%)',
          }}
          className="absolute inset-0 opacity-0"
        />
      ) : null}

      {transition.type === 'eyelid-shutter' ? (
        <>
          <div
            ref={topShutterRef}
            className="absolute top-0 inset-x-0 bg-[#080808]"
          />
          <div
            ref={bottomShutterRef}
            className="absolute bottom-0 inset-x-0 bg-[#080808]"
          />
        </>
      ) : null}

      {transition.type === 'slice-wipe' ? (
        <div className="absolute inset-0">
          {Array.from({ length: SLICE_COUNT }, (_, idx) => (
            <div
              key={idx}
              ref={(el) => {
                sliceRefs.current[idx] = el;
              }}
              style={{
                top: `${idx * 20}%`,
                height: '20.2%',
              }}
              className="absolute inset-x-0 overflow-hidden bg-[#080808]"
            >
              <div
                style={{
                  height: `${SLICE_COUNT * 100}%`,
                  transform: `translateY(-${idx * 20}%)`,
                }}
                className="relative w-full"
              >
                <MediaRenderer
                  media={sliceFallbackMedia}
                  poster={outgoingChapter?.posterMedia}
                  assetRegistry={assetRegistry}
                  shouldPlay={false}
                  preloadMode="none"
                  objectFit={outgoingChapter?.objectFit || 'cover'}
                  objectPosition={outgoingChapter?.objectPosition || 'center'}
                  chapterNumber={outgoingChapter?.chapterNumber || idx + 1}
                  chapterLabel={outgoingChapter?.title || ''}
                />
              </div>

              <canvas
                ref={(el) => {
                  sliceCanvasRefs.current[idx] = el;
                }}
                className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"
              />
            </div>
          ))}
        </div>
      ) : null}

      {transition.type === 'band-docking' ? (
        <div className="absolute inset-0">
          <div
            ref={dockBackdropRef}
            className="absolute inset-0 bg-[#080808] opacity-0 pointer-events-none"
          />
          <div
            ref={dockWrapRef}
            className="relative w-full h-full flex flex-col gap-0 overflow-hidden"
          >
            {chapters.map((chapter, idx) => (
              <div
                key={chapter.id || idx}
                ref={(el) => {
                  dockBandRefs.current[idx] = el;
                }}
                className="relative flex-1 min-h-0 overflow-hidden bg-[#0D0D0F]"
              >
                <MediaRenderer
                  media={getHeroPreviewMedia(chapter)}
                  poster={chapter.posterMedia}
                  assetRegistry={assetRegistry}
                  shouldPlay={false}
                  preloadMode="none"
                  objectFit={chapter.objectFit || 'cover'}
                  objectPosition={chapter.objectPosition || 'center'}
                  chapterNumber={chapter.chapterNumber || idx + 1}
                  chapterLabel={chapter.navLabel || chapter.title}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {transition.type === 'zoom' ? (
        <div
          ref={zoomRef}
          className="absolute inset-0 bg-[#080808] opacity-0"
        />
      ) : null}

      {transition.type === 'crossfade' ? (
        <div
          ref={fadeRef}
          className="absolute inset-0 bg-[#080808] opacity-0"
        />
      ) : null}
    </div>
  );
}

export default TransitionDirector;
