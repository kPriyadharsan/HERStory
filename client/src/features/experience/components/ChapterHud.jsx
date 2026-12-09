import { useEffect, useRef } from 'react';
import { cn } from '../../../utils/cn.js';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';

function padTwo(num) {
  return String(num).padStart(2, '0');
}

export function ChapterHud({
  chapter,
  chapterIndex = 0,
  chapters = [],
  accentColor = '#F5E027',
  textReveal = true,
  captionAnimation = true,
  overviewLabel = 'OVERVIEW',
  galleryCount = 0,
  onOpenGallery,
  onSelectChapter,
  onPrev,
  onNext,
  onSelectHero,
}) {
  const captionRef = useRef(null);
  const totalChapters = chapters.length;
  const shouldAnimateCaption = Boolean(textReveal && captionAnimation && !prefersReducedMotion());

  useEffect(() => {
    if (!shouldAnimateCaption || !captionRef.current) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        captionRef.current,
        {
          clipPath: 'inset(0 100% 0 0)',
          opacity: 0.2,
          x: -10,
        },
        {
          clipPath: 'inset(0 0% 0 0)',
          opacity: 1,
          x: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'clipPath,transform',
        }
      );
    }, captionRef);

    return () => ctx.revert();
  }, [chapter?.id, chapter?.caption, shouldAnimateCaption]);

  if (!chapter) return null;

  return (
    <div
      data-testid="chapter-hud"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20"
    >
      <div className="pointer-events-auto bg-gradient-to-t from-[#080808]/95 via-[#080808]/75 to-transparent pt-10 pb-4 sm:pb-6 px-4 sm:px-7 border-t border-white/5">
        <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] items-end gap-4">
          {/* Left: Roman numeral, Chapter title, Chapter index */}
          <div className="flex items-end gap-3.5 min-w-0">
            <span
              className="font-display text-3xl sm:text-5xl leading-none tracking-tight shrink-0"
              style={{ color: accentColor }}
            >
              {chapter.romanNumeral}
            </span>

            <div className="min-w-0 space-y-0.5 pb-0.5">
              <p className="font-ui text-xs sm:text-sm uppercase tracking-[0.2em] text-[#F5F3EE] truncate">
                {chapter.title}
              </p>
              <p className="font-ui text-[10px] uppercase tracking-[0.22em] text-[#8E8C88]">
                {padTwo(chapterIndex + 1)} / {padTwo(totalChapters)}
              </p>
            </div>
          </div>

          {/* Center: Editorial italic caption with left-to-right reveal */}
          <div className="min-w-0 lg:text-center lg:px-4">
            {chapter.caption ? (
              <p
                ref={captionRef}
                data-testid="chapter-caption"
                style={{ fontFamily: 'var(--exp-caption-font, var(--font-serif))' }}
                className="font-serif-editorial italic text-base sm:text-xl text-[#F5F3EE]/95 leading-snug"
              >
                {chapter.caption}
              </p>
            ) : null}
          </div>

          {/* Right: Progress segments, optional gallery trigger & controls */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0">
            {/* Chapter progress segments */}
            <div
              role="navigation"
              aria-label="Chapter progress"
              className="flex items-center gap-1.5"
            >
              {chapters.map((ch, idx) => {
                const isActive = idx === chapterIndex;
                const isCompleted = idx < chapterIndex;
                return (
                  <button
                    key={ch.id || idx}
                    type="button"
                    onClick={() => onSelectChapter?.(idx)}
                    aria-label={`Jump to chapter ${ch.romanNumeral}: ${ch.title}`}
                    aria-current={isActive ? 'step' : undefined}
                    className="group py-2 px-0.5 cursor-pointer focus:outline-none"
                  >
                    <span
                      style={{
                        backgroundColor: isActive
                          ? accentColor
                          : isCompleted
                            ? 'rgba(245, 243, 238, 0.55)'
                            : 'rgba(245, 243, 238, 0.18)',
                      }}
                      className={cn(
                        'block h-[2px] transition-all duration-300',
                        isActive ? 'w-7 sm:w-9' : 'w-3.5 sm:w-5 group-hover:bg-[#F5F3EE]/70'
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {galleryCount > 0 && typeof onOpenGallery === 'function' ? (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  style={{
                    borderColor: `${accentColor}66`,
                    color: accentColor,
                  }}
                  className="px-3 py-1.5 border bg-[#080808]/80 font-ui text-[10px] uppercase tracking-[0.18em] hover:bg-[#0D0D0F] transition-colors cursor-pointer"
                >
                  Gallery ({galleryCount})
                </button>
              ) : null}

              <button
                type="button"
                onClick={onSelectHero}
                className="px-2.5 py-1.5 border border-white/15 bg-[#080808]/75 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] hover:border-white/40 transition-colors cursor-pointer"
              >
                {overviewLabel}
              </button>

              <button
                type="button"
                disabled={chapterIndex <= 0}
                onClick={onPrev}
                className="px-2.5 py-1.5 border border-white/15 bg-[#080808]/75 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] hover:border-white/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Prev
              </button>

              <button
                type="button"
                disabled={!onNext}
                onClick={onNext}
                style={{ backgroundColor: accentColor }}
                className="px-3.5 py-1.5 font-ui text-[10px] uppercase tracking-[0.16em] text-[#080808] font-semibold disabled:opacity-35 disabled:cursor-not-allowed hover:opacity-90 transition-opacity cursor-pointer"
              >
                {chapterIndex >= totalChapters - 1 ? 'Finale' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChapterHud;
