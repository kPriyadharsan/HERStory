import { useEffect, useRef, useState } from 'react';
import { cn } from '../../../utils/cn.js';
import { configureGsap, gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { getHeroPreviewMedia, toRomanNumeral } from '../experienceUtils.js';

/**
 * Full-viewport editorial contact-sheet grid overlay (`z-[35]`, nested cleanly
 * beneath PersistentHeader `z-40` and MenuDrawer `z-50`).
 * Renders all configured chapters (1..N) using MediaRenderer + getHeroPreviewMedia.
 */
export function AllLooksOverlay({
  isOpen = false,
  experience,
  chapters = [],
  activeChapterIndex = null,
  assetRegistry = {},
  onClose,
  onSelectChapter,
}) {
  const [isRendered, setIsRendered] = useState(isOpen);
  const overlayRef = useRef(null);

  if (isOpen && !isRendered) {
    setIsRendered(true);
  }
  if (!isOpen && isRendered && prefersReducedMotion()) {
    setIsRendered(false);
  }

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isRendered) {
      return undefined;
    }

    configureGsap();
    const reduced = prefersReducedMotion();
    const overlayEl = overlayRef.current;
    if (!overlayEl) {
      return undefined;
    }

    gsap.killTweensOf(overlayEl);

    if (isOpen) {
      if (reduced) {
        gsap.set(overlayEl, { opacity: 1, y: 0 });
        return undefined;
      }

      const cards = overlayEl.querySelectorAll('[data-look-card]');
      gsap.killTweensOf(cards);

      const tl = gsap.timeline();
      tl.fromTo(
        overlayEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: 'power2.out' },
        0
      );

      if (cards.length > 0) {
        tl.fromTo(
          cards,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.045,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0.08
        );
      }

      return () => {
        tl.kill();
      };
    }

    if (reduced) {
      return undefined;
    }

    const exitTween = gsap.to(overlayEl, {
      opacity: 0,
      duration: 0.25,
      ease: 'power2.in',
      onComplete: () => {
        setIsRendered(false);
      },
    });

    return () => {
      exitTween.kill();
    };
  }, [isOpen, isRendered]);

  if (!isRendered) {
    return null;
  }

  const navConfig = experience?.navigation || {};
  const showRomanNumerals = navConfig.showRomanNumerals !== false;
  const allLooksLabel = navConfig.allLooksLabel || 'ALL LOOKS';
  const closeLabel = navConfig.closeLabel || 'CLOSE';
  const chapterList = Array.isArray(chapters) ? chapters : [];

  const handleCardSelect = (idx) => {
    onSelectChapter?.(idx);
    onClose?.();
  };

  return (
    <section
      ref={overlayRef}
      id="all-looks-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={allLooksLabel}
      style={{
        backgroundColor: 'color-mix(in srgb, var(--exp-bg, #080808) 97%, transparent)',
        color: 'var(--exp-text-primary, #F5F3EE)',
      }}
      className="fixed inset-0 pt-[48px] z-[35] backdrop-blur-md flex flex-col overflow-hidden"
    >
      {/* Editorial contact-sheet sub-header */}
      <div className="shrink-0 border-b border-white/10">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2
              style={{ color: 'var(--exp-accent, #F5E027)' }}
              className="font-display text-2xl sm:text-3xl uppercase tracking-wider leading-none"
            >
              {allLooksLabel}
            </h2>
            {experience?.title ? (
              <span
                style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
                className="font-serif-editorial italic text-base sm:text-lg truncate"
              >
                {experience.title}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onClose?.()}
            style={{
              color: 'var(--exp-text-primary, #F5F3EE)',
              borderColor: 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
            }}
            className={cn(
              'shrink-0 inline-flex items-center gap-2 px-3 py-1.5 border',
              'font-ui text-[10px] uppercase tracking-[0.18em]',
              'transition-colors duration-200 cursor-pointer',
              'hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)]',
              'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
            )}
          >
            <span aria-hidden="true" className="text-sm leading-none">
              ×
            </span>
            <span>{closeLabel}</span>
          </button>
        </div>
      </div>

      {/* Scrollable contact-sheet grid */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {chapterList.map((chapter, idx) => {
              const isActive = activeChapterIndex === idx;
              const numeral = chapter?.romanNumeral || toRomanNumeral(idx + 1) || `${idx + 1}`;
              const label = chapter?.navLabel || chapter?.title || numeral;
              const previewMedia = getHeroPreviewMedia(chapter);

              return (
                <button
                  key={chapter?.id || `look-ch-${idx}`}
                  data-look-card
                  type="button"
                  onClick={() => handleCardSelect(idx)}
                  aria-current={isActive ? 'step' : undefined}
                  style={{
                    backgroundColor: 'var(--exp-surface, #0D0D0F)',
                    borderColor: isActive
                      ? 'var(--exp-accent, #F5E027)'
                      : 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
                  }}
                  className={cn(
                    'group text-left border overflow-hidden flex flex-col',
                    'transition-colors duration-200 cursor-pointer',
                    'hover:border-[var(--exp-accent,#F5E027)]',
                    'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
                  )}
                >
                  {/* Contact-sheet media frame */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/10">
                    <MediaRenderer
                      media={previewMedia}
                      poster={chapter?.posterMedia}
                      assetRegistry={assetRegistry}
                      chapterNumber={chapter?.chapterNumber || idx + 1}
                      chapterLabel={label}
                      enableZoom
                      className="w-full h-full"
                    />

                    {showRomanNumerals ? (
                      <span
                        style={{
                          backgroundColor: isActive
                            ? 'var(--exp-accent, #F5E027)'
                            : 'rgba(8, 8, 8, 0.85)',
                          color: isActive
                            ? 'var(--exp-bg, #080808)'
                            : 'var(--exp-text-primary, #F5F3EE)',
                          borderColor: isActive
                            ? 'var(--exp-accent, #F5E027)'
                            : 'rgba(255, 255, 255, 0.15)',
                        }}
                        className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 border font-display text-xs tracking-wider leading-none"
                      >
                        {numeral}
                      </span>
                    ) : null}
                  </div>

                  {/* Card metadata footer */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span
                        style={{
                          color: isActive
                            ? 'var(--exp-accent, #F5E027)'
                            : 'var(--exp-text-primary, #F5F3EE)',
                        }}
                        className="font-display text-lg uppercase tracking-wide leading-tight truncate transition-colors duration-200 group-hover:text-[var(--exp-accent,#F5E027)]"
                      >
                        {label}
                      </span>

                      {isActive ? (
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: 'var(--exp-accent, #F5E027)' }}
                          className="w-2 h-2 rounded-full shrink-0"
                        />
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                      <span
                        style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
                        className="font-ui text-[10px] uppercase tracking-[0.18em] truncate"
                      >
                        {chapter?.transitionType || ''}
                      </span>

                      {chapter?.title && chapter?.navLabel && chapter.title !== chapter.navLabel ? (
                        <span
                          style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
                          className="font-serif-editorial italic text-xs truncate max-w-[55%]"
                        >
                          {chapter.title}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AllLooksOverlay;
