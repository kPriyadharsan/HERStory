import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../../utils/cn.js';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { getHeroPreviewMedia, resolveThemeSettings } from '../experienceUtils.js';

function renderSingleLineHeadline(headline = '', accentWord = '', accentColor = '#F5E027') {
  const cleanHeadline = typeof headline === 'string' ? headline.trim() : '';
  const cleanAccent = typeof accentWord === 'string' ? accentWord.trim() : '';

  if (!cleanHeadline && !cleanAccent) {
    return null;
  }

  if (!cleanAccent) {
    return <span>{cleanHeadline}</span>;
  }

  const lowerHead = cleanHeadline.toLowerCase();
  const lowerAccent = cleanAccent.toLowerCase();
  const matchIdx = lowerHead.indexOf(lowerAccent);

  if (matchIdx !== -1) {
    const before = cleanHeadline.slice(0, matchIdx);
    const matched = cleanHeadline.slice(matchIdx, matchIdx + cleanAccent.length);
    const after = cleanHeadline.slice(matchIdx + cleanAccent.length);
    return (
      <>
        {before}
        <em style={{ color: accentColor }} className="italic font-normal">
          {matched}
        </em>
        {after}
      </>
    );
  }

  return (
    <>
      <span className="block">{cleanHeadline}</span>
      <span className="block">
        <em style={{ color: accentColor }} className="italic font-normal">
          {cleanAccent}
        </em>
      </span>
    </>
  );
}

function renderTwoLineEditorialHeadline(ending, accentColor = '#F5E027') {
  const headline = typeof ending?.headline === 'string' ? ending.headline.trim() : '';
  const line1 =
    typeof ending?.headlineLine1 === 'string' && ending.headlineLine1.trim() !== ''
      ? ending.headlineLine1.trim()
      : headline;
  const line2Prefix =
    typeof ending?.headlineLine2Prefix === 'string' ? ending.headlineLine2Prefix : '';
  const accentWord =
    typeof ending?.accentWord === 'string' ? ending.accentWord.trim() : '';

  if (!line1 && !line2Prefix && !accentWord) {
    return null;
  }

  // Backward-compatible single-string highlight when legacy headline already embeds accentWord
  if (
    !line2Prefix &&
    accentWord &&
    line1.toLowerCase().includes(accentWord.toLowerCase())
  ) {
    return renderSingleLineHeadline(line1, accentWord, accentColor);
  }

  return (
    <>
      {line1 ? <span className="block">{line1}</span> : null}
      {line2Prefix || accentWord ? (
        <span className="block">
          {line2Prefix}
          {accentWord ? (
            <em style={{ color: accentColor }} className="italic font-normal">
              {accentWord}
            </em>
          ) : null}
        </span>
      ) : null}
    </>
  );
}

export function EndCardStage({
  experience,
  chapters = [],
  assetRegistry = {},
  isDockingTransition = false,
  onReplay,
  onBackToStart,
  onSelectChapter,
  onOpenAllLooks,
}) {
  const rootRef = useRef(null);
  const headlineRef = useRef(null);
  const [isLetterOpen, setIsLetterOpen] = useState(false);

  const themeSettings = useMemo(
    () => resolveThemeSettings(experience, null),
    [experience]
  );

  const ending = useMemo(() => experience?.ending || {}, [experience]);
  const showDockedThumbnails = ending.showDockedThumbnails !== false;
  const showRevisitThumbnails = ending.showRevisitThumbnails !== false;
  const accentColor = themeSettings.accentColor || '#F5E027';

  const primaryCtaText = ending.primaryCtaText || 'Replay Story';
  const secondaryCtaText = ending.secondaryCtaText || 'Browse Chapters';
  const secondaryCtaMode = ending.secondaryCtaMode || 'chapters';
  const secondaryCtaUrl = ending.secondaryCtaUrl || '';
  const backToStartLabel = ending.backToStartLabel || 'BACK TO THE START';

  useEffect(() => {
    if (!isLetterOpen || typeof window === 'undefined') return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setIsLetterOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [isLetterOpen]);

  useEffect(() => {
    if (prefersReducedMotion() || !rootRef.current) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      if (!isDockingTransition) {
        gsap.fromTo(
          '[data-end-thumb]',
          { x: -16, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform',
          }
        );
      }

      if (headlineRef.current) {
        gsap.fromTo(
          headlineRef.current,
          { clipPath: 'inset(0 100% 0 0)', opacity: 0.2 },
          {
            clipPath: 'inset(0 0% 0 0)',
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            delay: isDockingTransition ? 0.25 : 0.08,
            clearProps: 'clipPath',
          }
        );
      }

      gsap.fromTo(
        '[data-end-reveal]',
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          delay: isDockingTransition ? 0.3 : 0.14,
          clearProps: 'transform',
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [chapters.length, isDockingTransition]);

  const handleSecondaryCta = () => {
    if (secondaryCtaMode === 'letter') {
      setIsLetterOpen(true);
    } else if (secondaryCtaMode === 'external' && secondaryCtaUrl) {
      window.open(secondaryCtaUrl, '_blank', 'noopener,noreferrer');
    } else {
      onOpenAllLooks?.();
    }
  };

  return (
    <section
      ref={rootRef}
      aria-label="Story ending dedication"
      data-testid="end-card-stage"
      style={themeSettings.cssVariables}
      className="relative w-full h-full overflow-y-auto lg:overflow-hidden bg-[#080808] text-[#F5F3EE]"
    >
      <div className="relative z-10 max-w-[1440px] mx-auto h-full px-6 sm:px-10 lg:px-16 py-6 lg:py-8 flex flex-col lg:flex-row items-center gap-8 lg:gap-20">
        {/* Left Docked Column: Flush, edge-to-edge, borderless visual strips */}
        {showDockedThumbnails && chapters.length > 0 ? (
          <aside
            aria-label="Chapter thumbnails"
            data-testid="end-card-thumbnails"
            data-endcard-dock-target
            style={isDockingTransition ? { opacity: 0 } : undefined}
            className="w-full h-[140px] sm:h-[180px] lg:w-[23%] lg:min-w-[240px] lg:max-w-[310px] lg:h-[82%] shrink-0 flex flex-row lg:flex-col gap-0 overflow-hidden"
          >
            {chapters.map((chapter, idx) => (
              <button
                key={chapter.id || idx}
                type="button"
                data-end-thumb
                aria-label={`Jump to chapter ${chapter.romanNumeral}: ${chapter.navLabel || chapter.title}`}
                onClick={() => onSelectChapter?.(idx)}
                className="flex-1 min-w-0 min-h-0 relative overflow-hidden group cursor-pointer bg-[#0D0D0F] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F5E027]"
              >
                <div className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-105 group-hover:brightness-110">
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
              </button>
            ))}
          </aside>
        ) : null}

        {/* Right Editorial Content Column */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-center max-w-2xl">
          <p
            data-end-reveal
            className="font-ui text-[10px] uppercase tracking-[0.26em] text-[#8E8C88] mb-3"
          >
            {experience?.recipientName
              ? `${experience.brandWordmark || 'OURSTORY'} · For ${experience.recipientName}`
              : experience?.brandWordmark || 'FINALE'}
          </p>

          <h1
            ref={headlineRef}
            data-testid="end-card-headline"
            style={{ fontFamily: 'var(--exp-caption-font, var(--font-serif))' }}
            className="font-serif-editorial text-[clamp(2.6rem,4.6vw,4.2rem)] leading-[1.06] tracking-[-0.02em] text-[#F5F3EE]"
          >
            {renderTwoLineEditorialHeadline(ending, accentColor)}
          </h1>

          {ending.message ? (
            <p
              data-end-reveal
              className="font-ui text-xs sm:text-[13px] leading-relaxed text-[#8E8C88] max-w-md mt-4"
            >
              {ending.message}
            </p>
          ) : null}

          {ending.finalMedia && (ending.finalMedia.url || ending.finalMedia.assetId) ? (
            <div
              data-end-reveal
              className="w-full max-w-sm aspect-video border border-white/15 bg-[#0D0D0F] overflow-hidden mt-5"
            >
              <MediaRenderer
                media={ending.finalMedia}
                assetRegistry={assetRegistry}
                objectFit={ending.finalMedia.objectFit || 'cover'}
                objectPosition={ending.finalMedia.objectPosition || 'center'}
                chapterLabel={ending.headline || experience?.title}
              />
            </div>
          ) : null}

          {/* CTA Pill Row */}
          <div
            data-end-reveal
            className="mt-6 flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={onReplay}
              style={{ backgroundColor: accentColor }}
              className={cn(
                'rounded-full bg-[#F5E027] text-[#080808] font-ui text-[10px] font-semibold uppercase tracking-[0.18em]',
                'px-5 py-2.5 inline-flex items-center gap-2 hover:brightness-105 transition cursor-pointer'
              )}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 10 12"
                className="w-2 h-2.5 fill-current shrink-0"
              >
                <polygon points="0,0 10,6 0,12" />
              </svg>
              <span>{primaryCtaText}</span>
            </button>

            {secondaryCtaMode !== 'none' && secondaryCtaText ? (
              <button
                type="button"
                onClick={handleSecondaryCta}
                className="rounded-full border border-white/30 text-[#F5F3EE] font-ui text-[10px] uppercase tracking-[0.18em] px-5 py-2.5 hover:border-white/70 transition-colors cursor-pointer"
              >
                {secondaryCtaText}
              </button>
            ) : null}
          </div>

          {/* 5-Card Horizontal Visual Revisit Strip */}
          {showRevisitThumbnails && chapters.length > 0 ? (
            <div
              data-end-reveal
              data-testid="end-card-revisit-strip"
              className="mt-9 pt-5 border-t border-white/[0.08]"
            >
              <p className="font-ui text-[9px] uppercase tracking-[0.22em] text-white/40 mb-3">
                REVISIT A LOOK
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {chapters.map((chapter, idx) => (
                  <button
                    key={chapter.id || idx}
                    type="button"
                    data-end-revisit-card
                    onClick={() => onSelectChapter?.(idx)}
                    className="group text-left cursor-pointer focus:outline-none"
                  >
                    <div className="aspect-[16/10] w-full rounded-[2px] overflow-hidden border border-white/10 group-hover:border-[#F5E027]/70 bg-[#0D0D0F] transition-colors">
                      <MediaRenderer
                        media={getHeroPreviewMedia(chapter)}
                        poster={chapter.posterMedia}
                        assetRegistry={assetRegistry}
                        shouldPlay={false}
                        preloadMode="none"
                        thumbnail
                        objectFit={chapter.objectFit || 'cover'}
                        objectPosition={chapter.objectPosition || 'center'}
                        chapterNumber={chapter.chapterNumber || idx + 1}
                        chapterLabel={chapter.navLabel || chapter.title}
                      />
                    </div>
                    <p className="font-ui text-[9px] uppercase tracking-[0.16em] text-white/55 group-hover:text-[#F5F3EE] mt-1.5 truncate transition-colors">
                      {chapter.romanNumeral} {chapter.navLabel || chapter.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Bottom-Right Utility Link */}
        <button
          type="button"
          onClick={onBackToStart}
          className="self-end lg:self-auto lg:absolute lg:bottom-6 lg:right-16 font-ui text-[9px] uppercase tracking-[0.22em] text-white/45 hover:text-white transition-colors cursor-pointer"
        >
          {backToStartLabel}
        </button>
      </div>

      {/* Optional Letter / Surprise Modal for Secondary CTA */}
      {isLetterOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ending.letterTitle || 'Personal Letter'}
          data-testid="ending-letter-modal"
          className="fixed inset-0 z-50 bg-[#080808]/92 backdrop-blur-md flex items-center justify-center p-6"
        >
          <div className="max-w-xl w-full border border-white/15 bg-[#0D0D0F] p-7 sm:p-10 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p
                  style={{ color: accentColor }}
                  className="font-ui text-[10px] uppercase tracking-[0.24em]"
                >
                  {experience?.brandWordmark || 'OURSTORY'}
                </p>
                <h2 className="font-serif-editorial italic text-3xl text-[#F5F3EE] mt-1">
                  {ending.letterTitle || 'A Personal Note'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsLetterOpen(false)}
                className="px-3 py-1 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)] cursor-pointer"
              >
                {experience?.navigation?.closeLabel || 'CLOSE'}
              </button>
            </div>
            <p className="font-serif-editorial text-xl text-[#F5F3EE]/90 leading-relaxed whitespace-pre-line">
              {ending.letterBody || ending.message}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default EndCardStage;
