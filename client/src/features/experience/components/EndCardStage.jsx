import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../../utils/cn.js';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { getHeroPreviewMedia, resolveEffectSettings, resolveThemeSettings } from '../experienceUtils.js';
import { PetalCanvas } from './PetalCanvas.jsx';

function renderEditorialHeadline(headline = '', accentWord = '', accentColor = '#F5E027') {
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
      {cleanHeadline}{' '}
      <em style={{ color: accentColor }} className="italic font-normal">
        {cleanAccent}
      </em>
    </>
  );
}

export function EndCardStage({
  experience,
  chapters = [],
  assetRegistry = {},
  onReplay,
  onBackToStart,
  onSelectChapter,
  onOpenAllLooks,
}) {
  const rootRef = useRef(null);
  const [isLetterOpen, setIsLetterOpen] = useState(false);

  const themeSettings = useMemo(
    () => resolveThemeSettings(experience, null),
    [experience]
  );
  const resolvedEffects = useMemo(
    () => resolveEffectSettings(experience, null),
    [experience]
  );

  const ending = useMemo(() => experience?.ending || {}, [experience]);
  const showDockedThumbnails = ending.showDockedThumbnails !== false;
  const accentColor = themeSettings.accentColor || '#F5E027';

  const primaryCtaText = ending.primaryCtaText || 'Replay Story';
  const secondaryCtaText = ending.secondaryCtaText || 'Browse Chapters';
  const secondaryCtaMode = ending.secondaryCtaMode || 'chapters';
  const secondaryCtaUrl = ending.secondaryCtaUrl || '';
  const backToStartLabel = ending.backToStartLabel || 'Back to Start';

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
      gsap.fromTo(
        '[data-end-thumb]',
        { x: -18, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );

      gsap.fromTo(
        '[data-end-reveal]',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.09,
          ease: 'power3.out',
          delay: 0.1,
          clearProps: 'transform',
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [chapters.length]);

  const handleSecondaryCta = () => {
    if (secondaryCtaMode === 'letter') {
      setIsLetterOpen(true);
    } else if (secondaryCtaMode === 'external' && secondaryCtaUrl) {
      window.open(secondaryCtaUrl, '_blank', 'noopener,noreferrer');
    } else {
      onOpenAllLooks?.();
    }
  };

  const buttonShapeClass =
    themeSettings.buttonStyle === 'sharp-minimal'
      ? 'rounded-none'
      : themeSettings.buttonStyle === 'editorial-underline'
        ? 'rounded-none border-t-0 border-x-0'
        : 'rounded-full';

  return (
    <section
      ref={rootRef}
      aria-label="Story ending dedication"
      data-testid="end-card-stage"
      style={themeSettings.cssVariables}
      className="relative w-full h-full overflow-y-auto lg:overflow-hidden bg-[#080808] text-[#F5F3EE]"
    >
      {/* Subtle background petals */}
      <PetalCanvas
        {...resolvedEffects.particles}
        opacity={Math.min(0.45, resolvedEffects.particles.opacity ?? 0.45)}
      />

      <div className="relative z-10 h-full max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-12 py-6 lg:py-10 flex flex-col lg:flex-row items-stretch gap-8 lg:gap-14">
        {/* Left: Dynamic Vertical Chapter Thumbnail Stack */}
        {showDockedThumbnails && chapters.length > 0 ? (
          <aside
            aria-label="Chapter thumbnails"
            data-testid="end-card-thumbnails"
            className="w-full lg:w-[290px] xl:w-[320px] shrink-0 flex flex-col justify-center min-h-0"
          >
            <div
              className={cn(
                'grid gap-2.5 h-full max-h-[680px]',
                chapters.length > 6
                  ? 'grid-cols-2 lg:grid-cols-2 lg:overflow-y-auto pr-1'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-1'
              )}
            >
              {chapters.map((chapter, idx) => (
                <button
                  key={chapter.id || idx}
                  type="button"
                  data-end-thumb
                  onClick={() => onSelectChapter?.(idx)}
                  className="group relative min-h-[76px] lg:min-h-0 flex-1 overflow-hidden border border-white/12 hover:border-[var(--exp-accent,#F5E027)] bg-[#0D0D0F] text-left cursor-pointer transition-colors"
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
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080808]/85 via-[#080808]/30 to-transparent flex items-end justify-between px-3 py-2">
                    <div className="min-w-0">
                      <span
                        style={{ color: accentColor }}
                        className="font-display text-sm tracking-wider mr-2"
                      >
                        {chapter.romanNumeral}
                      </span>
                      <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] truncate">
                        {chapter.navLabel || chapter.title}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </aside>
        ) : null}

        {/* Right: Editorial Finale Typography, Message, CTAs & Chapter Links */}
        <div className="flex-1 min-w-0 flex flex-col justify-between py-2 lg:py-6">
          <div className="my-auto max-w-2xl space-y-6">
            <p
              data-end-reveal
              className="font-ui text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#8E8C88]"
            >
              {experience?.recipientName
                ? `${experience.brandWordmark || 'OURSTORY'} · For ${experience.recipientName}`
                : experience?.brandWordmark || 'FINALE'}
            </p>

            <h1
              data-end-reveal
              style={{ fontFamily: 'var(--exp-caption-font, var(--font-serif))' }}
              className="font-serif-editorial text-4xl sm:text-6xl xl:text-7xl leading-[1.04] tracking-tight text-[#F5F3EE]"
            >
              {renderEditorialHeadline(
                ending.headline,
                ending.accentWord,
                accentColor
              )}
            </h1>

            {ending.message ? (
              <p
                data-end-reveal
                className="font-ui text-sm sm:text-base text-[#8E8C88] leading-relaxed max-w-xl"
              >
                {ending.message}
              </p>
            ) : null}

            {ending.finalMedia && (ending.finalMedia.url || ending.finalMedia.assetId) ? (
              <div
                data-end-reveal
                className="w-full max-w-sm aspect-video border border-white/15 bg-[#0D0D0F] overflow-hidden"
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

            {/* Primary & Secondary CTAs + Back to start */}
            <div
              data-end-reveal
              className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4"
            >
              <button
                type="button"
                onClick={onReplay}
                style={{ backgroundColor: accentColor }}
                className={cn(
                  'px-6 py-3 font-ui text-[11px] uppercase tracking-[0.2em] text-[#080808] font-semibold hover:opacity-90 transition-opacity cursor-pointer',
                  buttonShapeClass
                )}
              >
                {primaryCtaText}
              </button>

              {secondaryCtaMode !== 'none' && secondaryCtaText ? (
                <button
                  type="button"
                  onClick={handleSecondaryCta}
                  className={cn(
                    'px-6 py-3 border border-white/18 bg-[#0D0D0F]/80 font-ui text-[11px] uppercase tracking-[0.2em] text-[#F5F3EE] hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)] transition-colors cursor-pointer',
                    buttonShapeClass
                  )}
                >
                  {secondaryCtaText}
                </button>
              ) : null}

              <button
                type="button"
                onClick={onBackToStart}
                className="px-2 py-2 font-ui text-[10px] uppercase tracking-[0.22em] text-[#8E8C88] hover:text-[#F5F3EE] transition-colors cursor-pointer"
              >
                ← {backToStartLabel}
              </button>
            </div>
          </div>

          {/* Bottom Revisit Chapter Cards Strip */}
          {chapters.length > 0 ? (
            <div
              data-end-reveal
              className="border-t border-white/10 pt-4 mt-8 flex flex-wrap items-center gap-x-5 gap-y-2"
            >
              <span className="font-ui text-[10px] uppercase tracking-[0.22em] text-[#8E8C88] mr-1">
                Revisit
              </span>
              {chapters.map((chapter, idx) => (
                <button
                  key={chapter.id || idx}
                  type="button"
                  onClick={() => onSelectChapter?.(idx)}
                  className="inline-flex items-center gap-1.5 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE]/80 hover:text-[var(--exp-accent,#F5E027)] transition-colors cursor-pointer"
                >
                  <span style={{ color: accentColor }}>{chapter.romanNumeral}</span>
                  <span className="opacity-45">·</span>
                  <span>{chapter.navLabel || chapter.title}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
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
