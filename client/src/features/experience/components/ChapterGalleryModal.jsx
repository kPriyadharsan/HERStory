import { useEffect, useState } from 'react';
import { cn } from '../../../utils/cn.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';

export function ChapterGalleryModal({
  isOpen = false,
  chapter,
  gallery = [],
  assetRegistry = {},
  accentColor = '#F5E027',
  closeLabel = 'CLOSE',
  onClose,
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
    }
  }, [isOpen, chapter?.id]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose?.();
      } else if (event.key === 'ArrowRight' && gallery.length > 1) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setActiveIndex((prev) => (prev + 1) % gallery.length);
      } else if (event.key === 'ArrowLeft' && gallery.length > 1) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [gallery.length, isOpen, onClose]);

  if (!isOpen || !Array.isArray(gallery) || gallery.length === 0) {
    return null;
  }

  const safeIndex = Math.min(activeIndex, gallery.length - 1);
  const activeItem = gallery[safeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${chapter?.title || 'Chapter'} gallery`}
      data-testid="chapter-gallery-modal"
      className="fixed inset-0 z-50 bg-[#080808]/95 backdrop-blur-lg flex flex-col p-4 sm:p-8"
    >
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="font-display text-2xl leading-none"
            style={{ color: accentColor }}
          >
            {chapter?.romanNumeral}
          </span>
          <div className="min-w-0">
            <p className="font-ui text-xs uppercase tracking-[0.2em] text-[#F5F3EE] truncate">
              {chapter?.title} · Gallery
            </p>
            <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
              Frame {safeIndex + 1} of {gallery.length}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.2em] text-[#F5F3EE] hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)] transition-colors cursor-pointer"
        >
          {closeLabel}
        </button>
      </div>

      <div className="flex-1 min-h-0 py-5 flex items-center justify-center relative">
        <div className="relative w-full h-full max-w-5xl border border-white/10 bg-[#0D0D0F] overflow-hidden">
          <MediaRenderer
            media={activeItem}
            assetRegistry={assetRegistry}
            objectFit="contain"
            objectPosition="center"
            controls={activeItem?.kind === 'video'}
            chapterNumber={safeIndex + 1}
            chapterLabel={activeItem?.caption || chapter?.title}
          />
        </div>
      </div>

      <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <p className="font-serif-editorial italic text-base sm:text-lg text-[#F5F3EE]/90">
          {activeItem?.caption || 'Editorial gallery frame.'}
        </p>

        <div className="flex items-center gap-2 overflow-x-auto">
          {gallery.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + gallery.length) % gallery.length)
                }
                className="px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-white/40 cursor-pointer"
              >
                Prev
              </button>
              {gallery.map((item, idx) => (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  style={{
                    borderColor: idx === safeIndex ? accentColor : 'rgba(255,255,255,0.14)',
                    color: idx === safeIndex ? accentColor : '#8E8C88',
                  }}
                  className={cn(
                    'w-8 h-8 border font-ui text-[10px] flex items-center justify-center cursor-pointer transition-colors'
                  )}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % gallery.length)}
                style={{ backgroundColor: accentColor }}
                className="px-3 py-1.5 font-ui text-[10px] uppercase tracking-[0.18em] text-[#080808] font-semibold cursor-pointer"
              >
                Next
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default ChapterGalleryModal;
