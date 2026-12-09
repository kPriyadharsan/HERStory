import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';
import { resolveEffectSettings, resolveThemeSettings } from '../experienceUtils.js';
import { BottomHintBar } from './BottomHintBar.jsx';
import { HeroBand } from './HeroBand.jsx';

function computeExpandedFlexGrow(totalBands, expandedRatio) {
  if (totalBands <= 1) return 1;
  const clampedRatio = Math.max(0.28, Math.min(0.8, expandedRatio || 0.58));
  return (clampedRatio * (totalBands - 1)) / (1 - clampedRatio);
}

export function HeroAccordionBands({
  experience,
  chapters = [],
  assetRegistry = {},
  animateEntrance = true,
  overlaysOpen = false,
  forceTouchMode = false,
  heroEnterRef = null,
  onEnterChapter,
  onOpenAllLooks,
  onExitingChange,
}) {
  const [activeBandIndex, setActiveBandIndex] = useState(null);
  const [enteringIndex, setEnteringIndex] = useState(null);
  const [isTouchMode, setIsTouchMode] = useState(() => {
    if (forceTouchMode) return true;
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(hover: none), (pointer: coarse)').matches;
  });

  const containerRef = useRef(null);
  const bandRefs = useRef([]);
  const wordmarkRefs = useRef([]);
  const bottomBarRef = useRef(null);
  const isEnteringRef = useRef(false);
  const activeBandIndexRef = useRef(activeBandIndex);
  activeBandIndexRef.current = activeBandIndex;
  const isTouchModeRef = useRef(isTouchMode || forceTouchMode);

  useEffect(() => {
    const nextTouch =
      forceTouchMode ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(hover: none), (pointer: coarse)').matches);
    isTouchModeRef.current = Boolean(nextTouch);
    setIsTouchMode(Boolean(nextTouch));
  }, [forceTouchMode]);

  const touchStartYRef = useRef(null);
  const wheelAccumulatorRef = useRef(0);

  const heroConfig = useMemo(() => experience?.hero || {}, [experience]);
  const displayTitle =
    heroConfig.displayTitle || experience?.brandWordmark || experience?.title || 'OUR STORY';
  const displayTitleAlign = heroConfig.displayTitleAlign || 'right-offset';
  const scrollHintText = heroConfig.scrollHintText || 'SCROLL TO BEGIN';
  const bandEnterHint = heroConfig.bandEnterHint || 'ENTER CHAPTER';
  const expandedRatio = heroConfig.expandedBandRatio ?? 0.58;

  const baseTheme = useMemo(() => resolveThemeSettings(experience, null), [experience]);
  const baseEffects = useMemo(() => resolveEffectSettings(experience, null), [experience]);

  // Keep refs array trimmed cleanly when dynamic chapters count changes (1..10)
  bandRefs.current = bandRefs.current.slice(0, chapters.length);
  wordmarkRefs.current = wordmarkRefs.current.slice(0, chapters.length);

  useEffect(() => {
    if (activeBandIndex !== null && activeBandIndex >= chapters.length) {
      setActiveBandIndex(null);
    }
  }, [activeBandIndex, chapters.length]);

  // Reset entry lock if hero remounts or chapters list changes cleanly
  useEffect(() => {
    isEnteringRef.current = false;
    setEnteringIndex(null);
    onExitingChange?.(false);
  }, [chapters, onExitingChange]);

  // Alternating staggered horizontal GSAP entrance (zero-gap bands)
  useEffect(() => {
    if (!animateEntrance || chapters.length === 0 || !containerRef.current) {
      return undefined;
    }

    const bands = bandRefs.current.filter(Boolean);
    if (bands.length === 0) return undefined;

    if (prefersReducedMotion()) {
      gsap.set(bands, { xPercent: 0, opacity: 1 });
      return undefined;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      bands.forEach((bandEl, idx) => {
        const fromX = idx % 2 === 0 ? -100 : 100;
        tl.fromTo(
          bandEl,
          { xPercent: fromX, opacity: 0 },
          {
            xPercent: 0,
            opacity: 1,
            duration: 0.9,
            ease: 'expo.out',
            clearProps: 'transform',
          },
          idx * 0.09
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, [animateEntrance, chapters.length]);

  // Smooth GSAP accordion flexGrow + active wordmark reveal
  useEffect(() => {
    if (isEnteringRef.current || chapters.length === 0) {
      return undefined;
    }

    const bands = bandRefs.current.filter(Boolean);
    const wordmarks = wordmarkRefs.current.filter(Boolean);
    if (bands.length === 0) return undefined;

    const expandedFlex = computeExpandedFlexGrow(chapters.length, expandedRatio);
    const duration = prefersReducedMotion() ? 0 : 0.55;

    const ctx = gsap.context(() => {
      bands.forEach((bandEl, idx) => {
        const targetFlex =
          activeBandIndex === null
            ? 1
            : activeBandIndex === idx
              ? expandedFlex
              : 1;

        gsap.to(bandEl, {
          flexGrow: targetFlex,
          duration,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });

      wordmarks.forEach((markEl, idx) => {
        const isTarget = activeBandIndex === idx;
        gsap.to(markEl, {
          opacity: isTarget ? 1 : 0,
          scale: isTarget ? 1 : 0.96,
          duration: prefersReducedMotion() ? 0 : isTarget ? 0.4 : 0.25,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, [activeBandIndex, chapters.length, expandedRatio]);

  const triggerEnterChapter = useCallback(
    (targetIdx, { force = false } = {}) => {
      if (isEnteringRef.current || (!force && overlaysOpen) || chapters.length === 0) {
        return false;
      }

      const safeIndex =
        Number.isInteger(targetIdx) && targetIdx >= 0 && targetIdx < chapters.length
          ? targetIdx
          : 0;

      isEnteringRef.current = true;
      setEnteringIndex(safeIndex);
      setActiveBandIndex(safeIndex);
      onExitingChange?.(true);

      if (prefersReducedMotion()) {
        isEnteringRef.current = false;
        onExitingChange?.(false);
        onEnterChapter?.(safeIndex);
        return true;
      }

      const bands = bandRefs.current.filter(Boolean);
      const wordmarks = wordmarkRefs.current.filter(Boolean);

      gsap.killTweensOf([...bands, ...wordmarks, bottomBarRef.current].filter(Boolean));

      const tl = gsap.timeline({
        onComplete: () => {
          isEnteringRef.current = false;
          onExitingChange?.(false);
          onEnterChapter?.(safeIndex);
        },
      });

      let siblingOrder = 0;
      bands.forEach((bandEl, idx) => {
        if (idx === safeIndex) {
          tl.to(
            bandEl,
            {
              flexGrow: 16,
              opacity: 1,
              duration: 0.85,
              ease: 'expo.inOut',
            },
            0
          );
        } else {
          const slideOutX = idx % 2 === 0 ? -105 : 105;
          const staggerDelay = siblingOrder * 0.04;
          siblingOrder += 1;

          tl.to(
            bandEl,
            {
              flexGrow: 0.0001,
              duration: 0.85,
              ease: 'expo.inOut',
            },
            0
          ).to(
            bandEl,
            {
              xPercent: slideOutX,
              duration: 0.72,
              ease: 'power3.inOut',
            },
            staggerDelay
          );
        }
      });

      if (wordmarks.length > 0) {
        tl.to(
          wordmarks,
          {
            opacity: 0,
            duration: 0.25,
            ease: 'power2.out',
          },
          0
        );
      }

      if (bottomBarRef.current) {
        tl.to(
          bottomBarRef.current,
          {
            opacity: 0,
            y: 8,
            duration: 0.25,
            ease: 'power2.out',
          },
          0
        );
      }

      return true;
    },
    [chapters.length, onEnterChapter, onExitingChange, overlaysOpen]
  );

  useEffect(() => {
    if (!heroEnterRef) return undefined;
    heroEnterRef.current = (targetIndex) =>
      triggerEnterChapter(targetIndex ?? activeBandIndexRef.current ?? 0, { force: true });
    return () => {
      heroEnterRef.current = null;
    };
  }, [heroEnterRef, triggerEnterChapter]);

  const handleBandHover = useCallback(
    (index) => {
      if (isEnteringRef.current || isTouchModeRef.current || overlaysOpen) return;
      setActiveBandIndex(index);
    },
    [overlaysOpen]
  );

  const handleBandFocus = useCallback(
    (index) => {
      if (isEnteringRef.current || overlaysOpen) return;
      setActiveBandIndex(index);
    },
    [overlaysOpen]
  );

  const handleBandClick = useCallback(
    (index) => {
      if (isEnteringRef.current || overlaysOpen) return;

      if (isTouchModeRef.current && activeBandIndex !== index) {
        setActiveBandIndex(index);
        return;
      }

      triggerEnterChapter(index);
    },
    [activeBandIndex, overlaysOpen, triggerEnterChapter]
  );

  // Wheel scroll-to-begin + keyboard vertical navigation on Hero stage
  useEffect(() => {
    if (typeof window === 'undefined' || overlaysOpen || chapters.length === 0) {
      return undefined;
    }

    const handleWheel = (event) => {
      if (isEnteringRef.current) return;
      if (event.deltaY > 18) {
        wheelAccumulatorRef.current += event.deltaY;
        if (wheelAccumulatorRef.current >= 45) {
          wheelAccumulatorRef.current = 0;
          triggerEnterChapter(activeBandIndex ?? 0);
        }
      } else {
        wheelAccumulatorRef.current = 0;
      }
    };

    const handleKeyDown = (event) => {
      if (isEnteringRef.current) return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (activeBandIndex === chapters.length - 1) {
          triggerEnterChapter(activeBandIndex);
        } else {
          setActiveBandIndex((prev) =>
            prev === null ? 0 : Math.min(chapters.length - 1, prev + 1)
          );
        }
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveBandIndex((prev) =>
          prev === null ? chapters.length - 1 : Math.max(0, prev - 1)
        );
      } else if (event.key === 'Enter' || event.key === ' ') {
        // Avoid double-triggering if a band button itself has focus and handles onKeyDown
        if (event.target?.hasAttribute?.('data-hero-band')) {
          return;
        }
        event.preventDefault();
        triggerEnterChapter(activeBandIndex ?? 0);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeBandIndex, chapters.length, overlaysOpen, triggerEnterChapter]);

  const handleTouchStart = (event) => {
    if (!isTouchModeRef.current) {
      isTouchModeRef.current = true;
      setIsTouchMode(true);
    }
    if (event.touches?.length === 1) {
      touchStartYRef.current = event.touches[0].clientY;
    }
  };

  const handleTouchEnd = (event) => {
    if (isEnteringRef.current || overlaysOpen || touchStartYRef.current === null) {
      touchStartYRef.current = null;
      return;
    }
    const endY = event.changedTouches?.[0]?.clientY;
    if (typeof endY === 'number') {
      const deltaY = touchStartYRef.current - endY;
      if (deltaY > 48) {
        triggerEnterChapter(activeBandIndex ?? 0);
      }
    }
    touchStartYRef.current = null;
  };

  const activeChapter =
    activeBandIndex !== null && chapters[activeBandIndex] ? chapters[activeBandIndex] : null;
  const activeSubtitle = activeChapter
    ? `${activeChapter.romanNumeral} · ${activeChapter.navLabel || activeChapter.title}`
    : heroConfig.subtitle ||
      (experience?.recipientName ? `Curated for ${experience.recipientName}` : '');

  if (chapters.length === 0) {
    return (
      <section className="w-full h-full flex flex-col items-center justify-center p-8 text-center gap-4">
        <p className="font-display text-4xl uppercase text-[#F5E027]">{displayTitle}</p>
        <p className="font-serif-editorial italic text-lg text-[#8E8C88]">
          Add at least one chapter to render hero bands.
        </p>
        {typeof onOpenAllLooks === 'function' ? (
          <button
            type="button"
            onClick={onOpenAllLooks}
            className="px-4 py-2 text-xs uppercase tracking-[0.18em] border border-white/15"
          >
            Open Looks
          </button>
        ) : null}
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      aria-label="Hero chapter accordion"
      onMouseLeave={() => {
        if (!isEnteringRef.current && !isTouchModeRef.current) {
          setActiveBandIndex(null);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full h-full flex flex-col overflow-hidden bg-[#080808]"
    >
      <div className="flex-1 min-h-0 w-full flex flex-col gap-0">
        {chapters.map((chapter, idx) => {
          const chapterTheme = resolveThemeSettings(experience, chapter);
          const isExpanded = activeBandIndex === idx;
          return (
            <HeroBand
              key={chapter.id || idx}
              chapter={chapter}
              index={idx}
              totalBands={chapters.length}
              isExpanded={isExpanded}
              isAnyExpanded={activeBandIndex !== null}
              isEntering={enteringIndex !== null}
              isSelectedForEntry={enteringIndex === idx}
              isTouchMode={isTouchMode}
              overlaysOpen={overlaysOpen}
              displayTitle={displayTitle}
              displayTitleAlign={displayTitleAlign}
              bandEnterHint={bandEnterHint}
              accentColor={chapterTheme.accentColor || baseTheme.accentColor}
              assetRegistry={assetRegistry}
              enableZoom={baseEffects.imageZoom}
              bandRef={(el) => {
                bandRefs.current[idx] = el;
              }}
              wordmarkRef={(el) => {
                wordmarkRefs.current[idx] = el;
              }}
              onMouseEnter={handleBandHover}
              onFocus={handleBandFocus}
              onClick={handleBandClick}
            />
          );
        })}
      </div>

      <BottomHintBar
        hintText={scrollHintText}
        subtitleText={activeSubtitle}
        totalChapters={chapters.length}
        barRef={bottomBarRef}
        onTriggerBegin={() => triggerEnterChapter(activeBandIndex ?? 0)}
      />
    </section>
  );
}
