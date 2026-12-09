import { useEffect, useRef } from 'react';
import { gsap } from '../../../utils/gsapConfig.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { getHeroPreviewMedia } from '../experienceUtils.js';

const SLICE_COUNT = 5;

export function TransitionDirector({
  transition,
  experience,
  chapters = [],
  assetRegistry = {},
  accentColor = '#F5E027',
  onMidpoint,
  onComplete,
}) {
  const rootRef = useRef(null);
  const bloomRef = useRef(null);
  const topShutterRef = useRef(null);
  const bottomShutterRef = useRef(null);
  const smashFlashRef = useRef(null);
  const smashWordRef = useRef(null);
  const fadeRef = useRef(null);
  const zoomRef = useRef(null);
  const sliceRefs = useRef([]);
  const dockWrapRef = useRef(null);
  const dockBandRefs = useRef([]);

  const midpointRef = useRef(onMidpoint);
  const completeRef = useRef(onComplete);
  midpointRef.current = onMidpoint;
  completeRef.current = onComplete;

  const transitionId = transition?.id;
  const transitionType = transition?.type;

  sliceRefs.current = sliceRefs.current.slice(0, SLICE_COUNT);
  dockBandRefs.current = dockBandRefs.current.slice(0, chapters.length);

  useEffect(() => {
    if (!transitionId || !transitionType || !rootRef.current) {
      return undefined;
    }

    let midpointFired = false;
    const triggerMidpoint = () => {
      if (!midpointFired) {
        midpointFired = true;
        midpointRef.current?.();
      }
    };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          triggerMidpoint();
          completeRef.current?.();
        },
      });

      switch (transitionType) {
        case 'bloom-dissolve': {
          tl.fromTo(
            bloomRef.current,
            { opacity: 0, scale: 0.98 },
            {
              opacity: 1,
              scale: 1.03,
              duration: 0.42,
              ease: 'power2.in',
              onComplete: triggerMidpoint,
            }
          ).to(bloomRef.current, {
            opacity: 0,
            scale: 1,
            duration: 0.58,
            ease: 'power2.out',
          });
          break;
        }

        case 'smash-cut': {
          triggerMidpoint();
          if (smashFlashRef.current) {
            tl.fromTo(
              smashFlashRef.current,
              { opacity: 0.45 },
              { opacity: 0, duration: 0.16, ease: 'power2.out' },
              0
            );
          }
          if (smashWordRef.current) {
            tl.fromTo(
              smashWordRef.current,
              { y: 72, opacity: 0, scale: 0.96 },
              { y: 0, opacity: 0.92, scale: 1, duration: 0.52, ease: 'expo.out' },
              0.02
            ).to(
              smashWordRef.current,
              { opacity: 0, y: -18, duration: 0.35, ease: 'power2.in' },
              0.68
            );
          } else {
            tl.to({}, { duration: 0.28 });
          }
          break;
        }

        case 'eyelid-shutter': {
          tl.fromTo(
            [topShutterRef.current, bottomShutterRef.current],
            { height: '0%' },
            {
              height: '51%',
              duration: 0.4,
              ease: 'power3.inOut',
              onComplete: triggerMidpoint,
            }
          ).to(
            [topShutterRef.current, bottomShutterRef.current],
            {
              height: '0%',
              duration: 0.48,
              ease: 'power3.inOut',
            },
            '+=0.06'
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
                duration: 0.68,
                ease: 'power3.inOut',
              },
              0.05 + idx * 0.055
            );
          });
          break;
        }

        case 'band-docking': {
          const bands = dockBandRefs.current.filter(Boolean);
          if (bands.length === 0) {
            triggerMidpoint();
            break;
          }

          // Phase 1: Reassemble full-width horizontal bands across the stage
          bands.forEach((bandEl, idx) => {
            tl.fromTo(
              bandEl,
              { xPercent: idx % 2 === 0 ? -18 : 18, opacity: 0 },
              {
                xPercent: 0,
                opacity: 1,
                duration: 0.36,
                ease: 'power3.out',
              },
              idx * 0.035
            );
          });

          // Swap EndCardStage beneath while bands cover stage
          tl.call(triggerMidpoint, [], '+=0.05');

          // Phase 2: Dock the reassembled stack into the left vertical column
          if (dockWrapRef.current) {
            const isDesktop =
              typeof window !== 'undefined' && window.innerWidth >= 1024;
            tl.to(dockWrapRef.current, {
              width: isDesktop ? '290px' : '100%',
              height: isDesktop ? '72%' : '32%',
              x: isDesktop ? 36 : 0,
              y: isDesktop ? 48 : 16,
              padding: isDesktop ? '12px' : '16px',
              gap: '8px',
              duration: 0.65,
              ease: 'power3.inOut',
            }).to(rootRef.current, {
              opacity: 0,
              duration: 0.25,
              ease: 'power2.out',
            });
          }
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
      ctx.revert();
    };
  }, [transitionId, transitionType]);

  if (!transition) {
    return null;
  }

  const smashLabel =
    transition.toChapter?.overlayDisplayText ||
    transition.toChapter?.navLabel ||
    experience?.brandWordmark ||
    '';

  const outgoingChapter = transition.fromChapter;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-testid="transition-director"
      data-transition-type={transition.type}
      className="fixed top-[48px] inset-x-0 bottom-0 z-30 pointer-events-auto overflow-hidden"
    >
      {transition.type === 'bloom-dissolve' ? (
        <div
          ref={bloomRef}
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #FFFDF7 0%, #FAF3DE 55%, #F5EBD0 100%)',
          }}
          className="absolute inset-0 opacity-0"
        />
      ) : null}

      {transition.type === 'smash-cut' ? (
        <>
          <div
            ref={smashFlashRef}
            className="absolute inset-0 bg-[#F5F3EE] pointer-events-none opacity-0"
          />
          {smashLabel ? (
            <div className="absolute inset-0 flex items-end justify-center pb-24 sm:pb-28 px-6 pointer-events-none">
              <span
                ref={smashWordRef}
                style={{
                  color: accentColor,
                  fontFamily: 'var(--exp-heading-font, var(--font-display))',
                }}
                className="font-display text-5xl sm:text-7xl md:text-9xl uppercase tracking-tight leading-none text-center drop-shadow-[0_12px_36px_rgba(0,0,0,0.75)]"
              >
                {smashLabel}
              </span>
            </div>
          ) : null}
        </>
      ) : null}

      {transition.type === 'eyelid-shutter' ? (
        <>
          <div
            ref={topShutterRef}
            className="absolute top-0 inset-x-0 bg-[#080808] border-b border-white/10"
          />
          <div
            ref={bottomShutterRef}
            className="absolute bottom-0 inset-x-0 bg-[#080808] border-t border-white/10"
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
                top: `${idx * (100 / SLICE_COUNT)}%`,
                height: `${100 / SLICE_COUNT + 0.4}%`,
              }}
              className="absolute inset-x-0 overflow-hidden bg-[#080808] border-b border-white/5"
            >
              <div
                style={{
                  height: `${SLICE_COUNT * 100}%`,
                  transform: `translateY(-${idx * (100 / SLICE_COUNT)}%)`,
                }}
                className="relative w-full"
              >
                <MediaRenderer
                  media={outgoingChapter?.primaryMedia}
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
            </div>
          ))}
        </div>
      ) : null}

      {transition.type === 'band-docking' ? (
        <div className="absolute inset-0 bg-[#080808]/90">
          <div
            ref={dockWrapRef}
            className="w-full h-full flex flex-col overflow-hidden"
          >
            {chapters.map((chapter, idx) => (
              <div
                key={chapter.id || idx}
                ref={(el) => {
                  dockBandRefs.current[idx] = el;
                }}
                className="relative flex-1 min-h-0 w-full overflow-hidden border border-white/10 bg-[#0D0D0F]"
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
