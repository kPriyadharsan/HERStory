import { useEffect, useRef, useState } from 'react';
import { cn } from '../../../utils/cn.js';
import { configureGsap, gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';
import { toRomanNumeral } from '../experienceUtils.js';
import { MusicPlayerControl } from './MusicPlayerControl.jsx';

/**
 * Full-viewport / editorial side drawer (`z-50`) with GSAP entrance & exit,
 * Escape key dismissal, configured experience intro, primary actions, and
 * full clickable chapter index (1..N).
 */
export function MenuDrawer({
  isOpen = false,
  experience,
  chapters = [],
  activeChapterIndex = null,
  audioState = null,
  onClose,
  onSelectHero,
  onSelectChapter,
  onSelectEnding,
  onOpenAllLooks,
  onReplayIntro,
}) {
  const [isRendered, setIsRendered] = useState(isOpen);
  const rootRef = useRef(null);
  const backdropRef = useRef(null);
  const panelRef = useRef(null);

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
    const backdropEl = backdropRef.current;
    const panelEl = panelRef.current;
    const rootEl = rootRef.current;

    if (!backdropEl || !panelEl || !rootEl) {
      return undefined;
    }

    gsap.killTweensOf([backdropEl, panelEl]);

    if (isOpen) {
      if (reduced) {
        gsap.set(backdropEl, { opacity: 1 });
        gsap.set(panelEl, { xPercent: 0, opacity: 1 });
        return undefined;
      }

      const items = rootEl.querySelectorAll('[data-drawer-item]');
      gsap.killTweensOf(items);

      const tl = gsap.timeline();
      tl.fromTo(
        backdropEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: 'power2.out' },
        0
      ).fromTo(
        panelEl,
        { xPercent: 100, opacity: 0.9 },
        { xPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' },
        0
      );

      if (items.length > 0) {
        tl.fromTo(
          items,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.35,
            stagger: 0.03,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          },
          0.12
        );
      }

      return () => {
        tl.kill();
      };
    }

    if (reduced) {
      return undefined;
    }

    const exitTl = gsap.timeline({
      onComplete: () => {
        setIsRendered(false);
      },
    });

    exitTl
      .to(panelEl, {
        xPercent: 100,
        opacity: 0.85,
        duration: 0.3,
        ease: 'power3.in',
      })
      .to(
        backdropEl,
        {
          opacity: 0,
          duration: 0.25,
          ease: 'power2.in',
        },
        0.05
      );

    return () => {
      exitTl.kill();
    };
  }, [isOpen, isRendered]);

  if (!isRendered) {
    return null;
  }

  const navConfig = experience?.navigation || {};
  const showRomanNumerals = navConfig.showRomanNumerals !== false;
  const overviewLabel = navConfig.overviewLabel || 'OVERVIEW';
  const allLooksLabel = navConfig.allLooksLabel || 'ALL LOOKS';
  const closeLabel = navConfig.closeLabel || 'CLOSE';
  const replayLabel = experience?.preloader?.replayLabel || 'REPLAY INTRO';
  const brandWordmark = experience?.brandWordmark || 'OURSTORY';
  const chapterList = Array.isArray(chapters) ? chapters : [];

  const handleSelectHero = () => {
    onSelectHero?.();
    onClose?.();
  };

  const handleOpenAllLooks = () => {
    onOpenAllLooks?.();
    onClose?.();
  };

  const handleReplayIntro = () => {
    onReplayIntro?.();
    onClose?.();
  };

  const handleSelectEnding = () => {
    onSelectEnding?.();
    onClose?.();
  };

  const handleSelectChapter = (idx) => {
    onSelectChapter?.(idx);
    onClose?.();
  };

  return (
    <div
      ref={rootRef}
      id="experience-menu-drawer"
      role="dialog"
      aria-modal="true"
      aria-label={navConfig.menuLabel || 'Menu'}
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        ref={backdropRef}
        aria-hidden="true"
        onClick={() => onClose?.()}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm cursor-pointer"
      />

      <aside
        ref={panelRef}
        style={{
          backgroundColor: 'var(--exp-surface, #0D0D0F)',
          color: 'var(--exp-text-primary, #F5F3EE)',
          borderColor: 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
        }}
        className="relative z-10 w-full max-w-xl h-full border-l border-white/10 flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Drawer top bar */}
        <div className="h-[52px] shrink-0 px-6 sm:px-8 border-b border-white/10 flex items-center justify-between gap-4">
          <span
            style={{ color: 'var(--exp-accent, #F5E027)' }}
            className="font-display text-base uppercase tracking-[0.18em] leading-none"
          >
            {brandWordmark}
          </span>

          <button
            type="button"
            onClick={() => onClose?.()}
            style={{
              color: 'var(--exp-text-primary, #F5F3EE)',
              borderColor: 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
            }}
            className={cn(
              'inline-flex items-center gap-2 px-3 py-1.5 border',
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

        {/* Scrollable drawer content */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-7 space-y-8">
          {/* Experience Identity & Intro */}
          <div data-drawer-item className="space-y-3 border-b border-white/10 pb-6">
            {experience?.recipientName ? (
              <p
                style={{ color: 'var(--exp-accent, #F5E027)' }}
                className="font-ui text-[11px] uppercase tracking-[0.22em]"
              >
                {experience.recipientName}
              </p>
            ) : null}

            {experience?.title ? (
              <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide leading-[0.95]">
                {experience.title}
              </h2>
            ) : null}

            {experience?.introduction ? (
              <p
                style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
                className="font-serif-editorial italic text-lg sm:text-xl leading-relaxed"
              >
                {experience.introduction}
              </p>
            ) : null}
          </div>

          {/* Primary Actions */}
          <div data-drawer-item className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={handleSelectHero}
              style={{
                borderColor:
                  activeChapterIndex === null
                    ? 'var(--exp-accent, #F5E027)'
                    : 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
                color:
                  activeChapterIndex === null
                    ? 'var(--exp-accent, #F5E027)'
                    : 'var(--exp-text-primary, #F5F3EE)',
                backgroundColor:
                  activeChapterIndex === null ? 'rgba(245, 224, 39, 0.06)' : 'transparent',
              }}
              className={cn(
                'px-3.5 py-2.5 border text-center font-ui text-[11px] uppercase tracking-[0.18em]',
                'transition-colors duration-200 cursor-pointer',
                'hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)]',
                'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
              )}
            >
              {overviewLabel}
            </button>

            <button
              type="button"
              onClick={handleOpenAllLooks}
              style={{
                borderColor: 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
                color: 'var(--exp-text-primary, #F5F3EE)',
              }}
              className={cn(
                'px-3.5 py-2.5 border text-center font-ui text-[11px] uppercase tracking-[0.18em]',
                'transition-colors duration-200 cursor-pointer',
                'hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)]',
                'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
              )}
            >
              {allLooksLabel}
            </button>

            <button
              type="button"
              onClick={handleReplayIntro}
              style={{
                borderColor: 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
                color: 'var(--exp-text-primary, #F5F3EE)',
              }}
              className={cn(
                'px-3.5 py-2.5 border text-center font-ui text-[11px] uppercase tracking-[0.18em]',
                'transition-colors duration-200 cursor-pointer',
                'hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)]',
                'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
              )}
            >
              {replayLabel}
            </button>

            {typeof onSelectEnding === 'function' ? (
              <button
                type="button"
                onClick={handleSelectEnding}
                style={{
                  borderColor: 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
                  color: 'var(--exp-text-primary, #F5F3EE)',
                }}
                className={cn(
                  'px-3.5 py-2.5 border text-center font-ui text-[11px] uppercase tracking-[0.18em]',
                  'transition-colors duration-200 cursor-pointer',
                  'hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)]',
                  'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
                )}
              >
                Finale
              </button>
            ) : null}
          </div>

          {/* Chapter List */}
          <div className="space-y-2">
            {chapterList.map((chapter, idx) => {
              const isActive = activeChapterIndex === idx;
              const numeral = chapter?.romanNumeral || toRomanNumeral(idx + 1) || `${idx + 1}`;
              const title = chapter?.title || chapter?.navLabel || numeral;
              const navSubtitle =
                chapter?.navLabel && chapter?.title && chapter.navLabel !== chapter.title
                  ? chapter.navLabel
                  : null;

              return (
                <button
                  key={chapter?.id || `drawer-ch-${idx}`}
                  data-drawer-item
                  type="button"
                  onClick={() => handleSelectChapter(idx)}
                  aria-current={isActive ? 'step' : undefined}
                  style={{
                    borderColor: isActive
                      ? 'var(--exp-accent, #F5E027)'
                      : 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
                    backgroundColor: isActive
                      ? 'rgba(245, 224, 39, 0.06)'
                      : 'rgba(8, 8, 8, 0.45)',
                  }}
                  className={cn(
                    'group w-full text-left p-4 border transition-colors duration-200 cursor-pointer',
                    'hover:border-[var(--exp-accent,#F5E027)]',
                    'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
                  )}
                >
                  <div className="flex items-start gap-4">
                    {showRomanNumerals ? (
                      <span
                        style={{
                          color: isActive
                            ? 'var(--exp-accent, #F5E027)'
                            : 'var(--exp-text-secondary, #8E8C88)',
                        }}
                        className="font-display text-xl sm:text-2xl leading-none tracking-wider shrink-0 pt-0.5 transition-colors duration-200 group-hover:text-[var(--exp-accent,#F5E027)]"
                      >
                        {numeral}
                      </span>
                    ) : null}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{
                            color: isActive
                              ? 'var(--exp-accent, #F5E027)'
                              : 'var(--exp-text-primary, #F5F3EE)',
                          }}
                          className="font-display text-lg uppercase tracking-wide leading-tight truncate transition-colors duration-200 group-hover:text-[var(--exp-accent,#F5E027)]"
                        >
                          {title}
                        </span>

                        {navSubtitle ? (
                          <span
                            style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
                            className="font-ui text-[10px] uppercase tracking-[0.16em] shrink-0"
                          >
                            {navSubtitle}
                          </span>
                        ) : null}
                      </div>

                      {chapter?.caption ? (
                        <p
                          style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
                          className="font-serif-editorial italic text-sm sm:text-base leading-snug line-clamp-2"
                        >
                          {chapter.caption}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Drawer footer */}
        <div className="shrink-0 px-6 sm:px-8 py-4 border-t border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
              className="font-ui text-[10px] uppercase tracking-[0.2em]"
            >
              {chapterList.length > 0 ? `${chapterList.length} / ${chapterList.length}` : ''}
            </span>
            {navConfig.showAudioToggle !== false && audioState?.isEnabled ? (
              <MusicPlayerControl
                audioState={audioState}
                soundOnLabel={navConfig.soundOnLabel || 'SOUND ON'}
                soundOffLabel={navConfig.soundOffLabel || 'SOUND OFF'}
              />
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onClose?.()}
            style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
            className="font-ui text-[10px] uppercase tracking-[0.2em] hover:text-[var(--exp-accent,#F5E027)] transition-colors duration-200 cursor-pointer"
          >
            {closeLabel}
          </button>
        </div>
      </aside>
    </div>
  );
}

export default MenuDrawer;
