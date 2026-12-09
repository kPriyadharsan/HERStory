import { useEffect, useMemo } from 'react';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { getHeroPreviewMedia, resolveEffectSettings } from '../experienceUtils.js';

export function GlobalStage({
  experience,
  chapters = [],
  activeChapterIndex = null,
  themeSettings,
  assetRegistry = {},
  onSelectChapter,
  onOpenAllLooks,
  children,
}) {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflowX = document.documentElement.style.overflowX;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflowX = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflowX = previousHtmlOverflowX;
    };
  }, []);

  const hasValidChapter =
    Number.isInteger(activeChapterIndex) &&
    activeChapterIndex >= 0 &&
    activeChapterIndex < chapters.length;

  const activeChapter = hasValidChapter ? chapters[activeChapterIndex] : null;
  const resolvedEffects = useMemo(
    () => resolveEffectSettings(experience, activeChapter),
    [experience, activeChapter]
  );

  const cssVars = themeSettings?.cssVariables || {};

  return (
    <main
      style={{
        ...cssVars,
        backgroundColor: 'var(--exp-bg, #080808)',
        color: 'var(--exp-text-primary, #F5F3EE)',
      }}
      className="relative h-[calc(100vh-52px)] mt-[52px] w-full overflow-hidden select-none"
    >
      {!activeChapter ? (
        <section
          aria-label="Experience overview stage"
          className="relative w-full h-full flex flex-col justify-between p-4 sm:p-8 overflow-hidden"
        >
          {/* Ambient dynamic chapter preview bands */}
          <div className="flex-1 flex flex-col gap-1.5 min-h-0">
            {chapters.map((chapter, idx) => {
              const previewMedia = getHeroPreviewMedia(chapter);
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => onSelectChapter?.(idx)}
                  className="group relative flex-1 min-h-0 w-full overflow-hidden border border-white/10 hover:border-[var(--exp-accent,#F5E027)] transition-all duration-300 hover:flex-[1.8] text-left cursor-pointer"
                >
                  <MediaRenderer
                    media={previewMedia}
                    poster={chapter.posterMedia}
                    assetRegistry={assetRegistry}
                    chapterNumber={chapter.chapterNumber || idx + 1}
                    chapterLabel={chapter.navLabel || chapter.title}
                    enableZoom={resolvedEffects.kenBurns}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080808]/85 via-[#080808]/35 to-transparent flex items-center justify-between px-4 sm:px-6">
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      <span
                        className="font-display text-xl sm:text-3xl tracking-wider shrink-0"
                        style={{ color: 'var(--exp-accent, #F5E027)' }}
                      >
                        {chapter.romanNumeral}
                      </span>
                      <div className="min-w-0">
                        <p className="font-ui text-xs sm:text-sm uppercase tracking-[0.18em] text-[#F5F3EE] truncate">
                          {chapter.title}
                        </p>
                        <p className="font-serif-editorial italic text-xs sm:text-sm text-[#8E8C88] truncate hidden sm:block">
                          {chapter.caption}
                        </p>
                      </div>
                    </div>
                    <span className="font-ui text-[10px] uppercase tracking-[0.2em] text-[#8E8C88] group-hover:text-[var(--exp-accent,#F5E027)] transition-colors shrink-0">
                      {chapter.navLabel || chapter.transitionType}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom editorial hero headline & controls */}
          <div className="pt-4 sm:pt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-white/10 mt-4 shrink-0">
            <div className="space-y-1 min-w-0">
              <p
                className="font-ui text-[10px] uppercase tracking-[0.24em]"
                style={{ color: 'var(--exp-text-secondary, #8E8C88)' }}
              >
                {experience?.recipientName
                  ? `Curated for ${experience.recipientName}`
                  : 'Editorial Experience'}
              </p>
              <h1
                className="font-display text-3xl sm:text-5xl uppercase tracking-tight leading-none truncate"
                style={{ color: 'var(--exp-accent, #F5E027)' }}
              >
                {experience?.hero?.displayTitle || experience?.title || 'OUR STORY'}
              </h1>
              {experience?.hero?.subtitle ? (
                <p className="font-serif-editorial italic text-sm sm:text-base text-[#F5F3EE]/80 truncate">
                  {experience.hero.subtitle}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {typeof onOpenAllLooks === 'function' ? (
                <button
                  type="button"
                  onClick={onOpenAllLooks}
                  className="px-4 py-2 font-ui text-[11px] uppercase tracking-[0.18em] border border-white/15 text-[#F5F3EE] hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)] transition-colors cursor-pointer"
                >
                  {experience?.navigation?.allLooksLabel || 'ALL LOOKS'}
                </button>
              ) : null}
              {chapters.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onSelectChapter?.(0)}
                  style={{ backgroundColor: 'var(--exp-accent, #F5E027)' }}
                  className="px-5 py-2 font-ui text-[11px] uppercase tracking-[0.18em] text-[#080808] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {experience?.hero?.enterLabel || 'Enter Experience'}
                </button>
              ) : null}
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-label={`Chapter ${activeChapter.romanNumeral}: ${activeChapter.title}`}
          className="relative w-full h-full overflow-hidden"
        >
          <MediaRenderer
            media={activeChapter.primaryMedia}
            poster={activeChapter.posterMedia}
            assetRegistry={assetRegistry}
            chapterNumber={activeChapter.chapterNumber || activeChapterIndex + 1}
            chapterLabel={activeChapter.title}
            enableZoom={resolvedEffects.kenBurns}
          />

          {/* Top & bottom editorial legibility vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#080808]/75 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#080808]/90 via-[#080808]/45 to-transparent"
          />

          {activeChapter.showOverlayDisplayText && activeChapter.overlayDisplayText ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
              <span
                className="font-display text-5xl sm:text-7xl md:text-8xl uppercase tracking-tight opacity-85 text-center"
                style={{ color: 'var(--exp-accent, #F5E027)' }}
              >
                {activeChapter.overlayDisplayText}
              </span>
            </div>
          ) : null}

          {resolvedEffects.floatingCallouts && Array.isArray(activeChapter.callouts)
            ? activeChapter.callouts.map((callout) => (
                <div
                  key={callout.id}
                  style={{
                    left: `${callout.xPercent}%`,
                    top: `${callout.yPercent}%`,
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 border border-[var(--exp-accent,#F5E027)]/60 bg-[#080808]/85 text-[10px] font-ui uppercase tracking-[0.16em] text-[var(--exp-accent,#F5E027)]"
                >
                  {callout.label}
                </div>
              ))
            : null}

          {/* Bottom chapter info & stage controls */}
          <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <div className="flex items-center gap-3">
                <span
                  className="font-display text-3xl sm:text-4xl leading-none"
                  style={{ color: 'var(--exp-accent, #F5E027)' }}
                >
                  {activeChapter.romanNumeral}
                </span>
                <div>
                  <p className="font-ui text-xs sm:text-sm uppercase tracking-[0.2em] text-[#F5F3EE]">
                    {activeChapter.title}
                  </p>
                  <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                    Chapter {activeChapterIndex + 1} of {chapters.length} ·{' '}
                    {activeChapter.transitionType}
                  </p>
                </div>
              </div>
              {activeChapter.caption ? (
                <p className="font-serif-editorial italic text-base sm:text-xl text-[#F5F3EE]/90 leading-snug pt-1">
                  {activeChapter.caption}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSelectChapter?.(null)}
                className="px-3 py-2 font-ui text-[11px] uppercase tracking-[0.16em] border border-white/15 bg-[#080808]/75 text-[#F5F3EE] hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)] transition-colors cursor-pointer"
              >
                {experience?.navigation?.overviewLabel || 'OVERVIEW'}
              </button>
              <button
                type="button"
                disabled={activeChapterIndex <= 0}
                onClick={() => onSelectChapter?.(activeChapterIndex - 1)}
                className="px-3 py-2 font-ui text-[11px] uppercase tracking-[0.16em] border border-white/15 bg-[#080808]/75 text-[#F5F3EE] hover:border-[var(--exp-accent,#F5E027)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={activeChapterIndex >= chapters.length - 1}
                onClick={() => onSelectChapter?.(activeChapterIndex + 1)}
                style={{ backgroundColor: 'var(--exp-accent, #F5E027)' }}
                className="px-4 py-2 font-ui text-[11px] uppercase tracking-[0.16em] text-[#080808] font-semibold disabled:opacity-35 disabled:cursor-not-allowed hover:opacity-90 transition-opacity cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      )}

      {children}
    </main>
  );
}
