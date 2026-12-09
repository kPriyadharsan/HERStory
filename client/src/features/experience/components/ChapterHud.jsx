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
  shiftCaptionRight = false,
  galleryCount = 0,
  onOpenGallery,
  onSelectChapter,
  onPrev,
  onNext,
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
        },
        {
          clipPath: 'inset(0 0% 0 0)',
          opacity: 1,
          duration: 0.95,
          ease: 'power2.out',
          clearProps: 'clipPath',
        }
      );
    }, captionRef);

    return () => ctx.revert();
  }, [chapter?.id, chapter?.caption, shouldAnimateCaption]);

  if (!chapter) return null;

  const microSpecs = Array.isArray(chapter.microSpecs)
    ? chapter.microSpecs.filter((tag) => typeof tag === 'string' && tag.trim() !== '')
    : [];

  return (
    <div
      data-testid="chapter-hud"
      className="shrink-0 bg-[#080808] border-t border-white/[0.08] px-5 sm:px-7 py-3.5 sm:py-4 z-20"
    >
      <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] items-center gap-4">
        {/* Left Zone: Editorial serif Roman numeral beside uppercase title & muted index */}
        <div className="flex items-center gap-3.5 min-w-0">
          <span
            className="font-serif-editorial text-3xl sm:text-[38px] font-normal leading-none shrink-0"
            style={{ color: accentColor }}
          >
            {chapter.romanNumeral}
          </span>

          <div className="min-w-0 space-y-1">
            <p className="font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-[#F5F3EE] truncate">
              {chapter.title}
            </p>
            <p className="font-ui text-[9px] tracking-[0.22em] text-white/40 tabular-nums">
              {padTwo(chapterIndex + 1)} / {padTwo(totalChapters)}
            </p>
          </div>
        </div>

        {/* Center Zone (or Right-Aligned when shiftCaptionRight is true) */}
        <div
          data-testid="chapter-hud-caption-zone"
          className={cn(
            'min-w-0 flex flex-col',
            shiftCaptionRight
              ? 'lg:col-start-2 lg:col-span-2 lg:items-end lg:text-right'
              : 'lg:items-center lg:text-center lg:px-4'
          )}
        >
          {chapter.caption ? (
            <p
              ref={captionRef}
              data-testid="chapter-caption"
              style={{ fontFamily: 'var(--exp-caption-font, var(--font-serif))' }}
              className="font-serif-editorial italic text-[17px] sm:text-[20px] leading-snug text-[#F5F3EE]/95"
            >
              {chapter.caption}
            </p>
          ) : null}

          {microSpecs.length > 0 ? (
            <>
              <div className="h-px w-full max-w-[360px] bg-white/[0.12] my-1.5" />
              <p
                data-testid="chapter-micro-specs"
                className="font-ui text-[9px] uppercase tracking-[0.22em] text-white/40 truncate max-w-full"
              >
                {microSpecs.join(' · ')}
              </p>
            </>
          ) : null}
        </div>

        {/* Right Zone: Step ticks, optional Gallery badge, and understated prev/next chevrons */}
        <div
          className={cn(
            'flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0',
            shiftCaptionRight && 'lg:col-start-3 lg:row-start-2'
          )}
        >
          {/* Subtle clickable chapter step ticks */}
          <div
            role="navigation"
            aria-label="Chapter progress"
            className="flex items-center gap-1.5"
          >
            {chapters.map((ch, idx) => {
              const isActive = idx === chapterIndex;
              const isCompleted = idx < chapterIndex;
              const tickColor = ch?.accentColor || accentColor;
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
                        ? tickColor
                        : isCompleted
                          ? 'rgba(245, 243, 238, 0.45)'
                          : 'rgba(245, 243, 238, 0.16)',
                    }}
                    className={cn(
                      'block h-[2px] transition-all duration-300',
                      isActive ? 'w-7 sm:w-8' : 'w-3 sm:w-4 group-hover:bg-[#F5F3EE]/65'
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
                className="px-2.5 py-1 border bg-transparent font-ui text-[9px] uppercase tracking-[0.18em] hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                GALLERY ({galleryCount})
              </button>
            ) : null}

            <button
              type="button"
              disabled={chapterIndex <= 0}
              onClick={onPrev}
              aria-label="Previous chapter"
              className="w-7 h-7 inline-flex items-center justify-center border border-white/15 bg-transparent text-[#F5F3EE]/75 hover:border-white/40 hover:text-[#F5F3EE] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 8 12"
                className="w-2 h-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6.5 1.5L1.5 6l5 4.5" />
              </svg>
            </button>

            <button
              type="button"
              disabled={!onNext}
              onClick={onNext}
              aria-label={chapterIndex >= totalChapters - 1 ? 'Continue to finale' : 'Next chapter'}
              style={{ borderColor: `${accentColor}80`, color: accentColor }}
              className="w-7 h-7 inline-flex items-center justify-center border bg-transparent hover:bg-white/[0.05] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 8 12"
                className="w-2 h-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M1.5 1.5L6.5 6l-5 4.5" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChapterHud;
