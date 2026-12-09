import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { getHeroPreviewMedia } from '../experienceUtils.js';

export function HeroBand({
  chapter,
  index,
  totalBands,
  isExpanded,
  isAnyExpanded,
  isEntering,
  isSelectedForEntry,
  isTouchMode,
  overlaysOpen,
  displayTitle,
  displayTitleAlign = 'right-offset',
  bandEnterHint,
  accentColor,
  assetRegistry,
  enableZoom,
  bandRef,
  wordmarkRef,
  onMouseEnter,
  onFocus,
  onClick,
}) {
  const previewMedia = getHeroPreviewMedia(chapter);
  const posterMedia =
    chapter?.posterMedia ||
    (previewMedia !== chapter?.primaryMedia ? chapter?.primaryMedia : null);

  const objectFit =
    previewMedia?.objectFit || chapter?.objectFit || 'cover';
  const objectPosition =
    previewMedia?.objectPosition || chapter?.objectPosition || 'center';
  const cropScale =
    typeof previewMedia?.cropScale === 'number' ? previewMedia.cropScale : 1;

  // On desktop: preserve the 5-strip looping preview motion while resting, and
  // pause non-active bands if focused/entering/overlays open.
  // On touch devices: play only the actively tapped band to avoid loading all videos at once.
  const shouldPlayVideo =
    !overlaysOpen &&
    !isEntering &&
    (isTouchMode ? isExpanded : !isAnyExpanded || isExpanded);

  const preloadMode = isTouchMode && !isExpanded ? 'none' : 'metadata';
  const isCenteredTitle = displayTitleAlign === 'center';

  return (
    <div
      ref={bandRef}
      role="button"
      tabIndex={isEntering ? -1 : 0}
      aria-label={`Chapter ${chapter.romanNumeral}: ${chapter.title}. ${
        isTouchMode && !isExpanded
          ? 'Tap to preview band'
          : bandEnterHint || 'Enter chapter'
      }`}
      aria-pressed={isExpanded}
      data-hero-band
      data-band-index={index}
      onMouseEnter={() => onMouseEnter?.(index)}
      onFocus={() => onFocus?.(index)}
      onClick={(event) => onClick?.(index, event)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick?.(index, event);
        }
      }}
      style={{
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: '0%',
      }}
      className={[
        'group relative w-full min-h-0 overflow-hidden border-b border-white/[0.08] last:border-b-0 text-left cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]',
        isEntering && !isSelectedForEntry ? 'pointer-events-none' : '',
      ].join(' ')}
    >
      <div className="absolute inset-0">
        <MediaRenderer
          media={previewMedia}
          poster={posterMedia}
          assetRegistry={assetRegistry}
          objectFit={objectFit}
          objectPosition={objectPosition}
          cropScale={cropScale}
          shouldPlay={shouldPlayVideo}
          preloadMode={preloadMode}
          muted
          loop
          autoPlay
          enableZoom={enableZoom && isExpanded}
          chapterNumber={chapter.chapterNumber || index + 1}
          chapterLabel={chapter.navLabel || chapter.title}
        />
      </div>

      {/* Editorial legibility scrim */}
      <div
        aria-hidden="true"
        className={[
          'pointer-events-none absolute inset-0 transition-opacity duration-500',
          isExpanded
            ? 'bg-gradient-to-r from-[#080808]/75 via-[#080808]/20 to-[#080808]/45 opacity-100'
            : 'bg-gradient-to-r from-[#080808]/88 via-[#080808]/45 to-[#080808]/65 opacity-95',
        ].join(' ')}
      />

      {/* Active band oversized yellow display wordmark */}
      <div
        ref={wordmarkRef}
        aria-hidden={!isExpanded}
        style={{
          opacity: 0,
          transform: 'scale(0.96)',
          fontFamily: 'var(--exp-heading-font, var(--font-display))',
        }}
        className={[
          'pointer-events-none absolute top-1/2 -translate-y-1/2 select-none',
          isCenteredTitle
            ? 'inset-x-6 text-center'
            : 'left-4 right-4 text-center sm:left-[55%] sm:right-6 sm:text-left',
        ].join(' ')}
      >
        <span className="block font-display uppercase text-[clamp(4.2rem,15vw,13.5rem)] leading-[0.80] tracking-[0.01em] text-[#F5E027] drop-shadow-[0_2px_12px_rgba(0,0,0,0.22)]">
          {displayTitle}
        </span>
      </div>

      {/* Band metadata row */}
      <div className="pointer-events-none relative z-10 h-full w-full px-4 sm:px-7 py-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <span
            className="font-display text-lg sm:text-2xl tracking-wider shrink-0 transition-transform duration-300"
            style={{ color: accentColor }}
          >
            {chapter.romanNumeral}
          </span>

          <div className="min-w-0">
            <p className="font-ui text-[11px] sm:text-xs uppercase tracking-[0.2em] text-[#F5F3EE] truncate">
              {chapter.navLabel || chapter.title}
            </p>
            {isExpanded && chapter.caption ? (
              <p className="font-serif-editorial italic text-xs sm:text-sm text-[#F5F3EE]/85 truncate max-w-md hidden sm:block">
                {chapter.caption}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {totalBands > 1 && isExpanded ? (
            <span
              style={{ color: accentColor }}
              className="font-ui text-[10px] uppercase tracking-[0.22em] px-2.5 py-1 border border-white/15 bg-[#080808]/75"
            >
              {isTouchMode ? 'TAP AGAIN · ' : ''}
              {bandEnterHint || 'ENTER CHAPTER'}
            </span>
          ) : (
            <span className="font-ui text-[10px] uppercase tracking-[0.2em] text-[#8E8C88] group-hover:text-[#F5F3EE] transition-colors hidden sm:inline">
              {chapter.title}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
