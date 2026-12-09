import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  HERO_DISPLAY_TITLE_ALIGNS,
  OBJECT_POSITION_OPTIONS,
} from '../../experience/experienceSchema.js';
import { getHeroPreviewMedia, reorderChapters, updateChapter } from '../../experience/experienceUtils.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { MediaUploadControl } from '../MediaUploadControl.jsx';

export function HeroEditorPanel({
  experience,
  assets,
  assetRegistry,
  onChange,
  onPatchSection,
  onAssetUploaded,
  onAssetReplaced,
  onDeleteAsset,
}) {
  const hero = experience.hero || {};
  const chapters = experience.chapters || [];

  const handleUpdateBandMedia = (chapter, mediaPatch) => {
    const baseMedia = getHeroPreviewMedia(chapter) || chapter.primaryMedia || {};
    onChange((prev) =>
      updateChapter(prev, chapter.id, {
        heroPreviewMedia: {
          ...baseMedia,
          ...mediaPatch,
        },
      })
    );
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          02 · Hero Accordion
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          Horizontal Bands &amp; Opening Reveal
        </h2>
        <p className="font-ui text-xs text-[#8E8C88]">
          Configure the opening accordion typography, hint bar, and each band&apos;s preview crop.
        </p>
      </header>

      {/* Hero Typography & Hints */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Hero Display Wordmark
          </span>
          <input
            type="text"
            maxLength={36}
            value={hero.displayTitle || ''}
            onChange={(e) => onPatchSection('hero', { displayTitle: e.target.value })}
            className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-sm font-display uppercase tracking-wider text-[#F5E027] focus:outline-none focus:border-[#F5E027]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Bottom Hint Text
          </span>
          <input
            type="text"
            maxLength={48}
            value={hero.scrollHintText || ''}
            onChange={(e) => onPatchSection('hero', { scrollHintText: e.target.value })}
            placeholder="SCROLL TO BEGIN"
            className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Band Hover CTA Label
          </span>
          <input
            type="text"
            maxLength={40}
            value={hero.bandEnterHint || ''}
            onChange={(e) => onPatchSection('hero', { bandEnterHint: e.target.value })}
            placeholder="ENTER CHAPTER"
            className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Expanded Band Height ({Math.round((hero.expandedBandRatio ?? 0.58) * 100)}%)
          </span>
          <input
            type="range"
            min="0.35"
            max="0.75"
            step="0.02"
            value={hero.expandedBandRatio ?? 0.58}
            onChange={(e) =>
              onPatchSection('hero', { expandedBandRatio: Number(e.target.value) })
            }
            className="w-full accent-[#F5E027] mt-2"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Display Title Alignment
          </span>
          <select
            aria-label="Hero display title alignment"
            value={hero.displayTitleAlign || 'right-offset'}
            onChange={(e) =>
              onPatchSection('hero', { displayTitleAlign: e.target.value })
            }
            className="w-full bg-[#0D0D0F] border border-white/15 px-3 py-2.5 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          >
            {HERO_DISPLAY_TITLE_ALIGNS.map((align) => (
              <option key={align} value={align}>
                {align === 'right-offset' ? 'Right Offset (Editorial)' : 'Centered'}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Per-Band Media & Reordering */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-ui text-xs uppercase tracking-[0.2em] text-[#F5F3EE]">
            Hero Band Strips ({chapters.length})
          </h3>
          <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
            Reordering bands updates chapter order
          </span>
        </div>

        <div className="space-y-3">
          {chapters.map((chapter, idx) => {
            const previewMedia = getHeroPreviewMedia(chapter);
            return (
              <div
                key={chapter.id}
                className="border border-white/12 bg-[#0D0D0F] p-4 grid grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] gap-4 items-center"
              >
                <div className="aspect-video w-full bg-[#080808] border border-white/10 overflow-hidden">
                  <MediaRenderer
                    media={previewMedia}
                    poster={chapter.posterMedia}
                    assetRegistry={assetRegistry}
                    shouldPlay={false}
                    preloadMode="none"
                    objectFit={previewMedia?.objectFit || chapter.objectFit || 'cover'}
                    objectPosition={
                      previewMedia?.objectPosition || chapter.objectPosition || 'center'
                    }
                    cropScale={previewMedia?.cropScale || 1}
                    chapterNumber={idx + 1}
                    chapterLabel={chapter.navLabel || chapter.title}
                  />
                </div>

                <div className="space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-display text-xl text-[#F5E027]">
                        {chapter.romanNumeral}
                      </span>
                      <span className="font-ui text-xs uppercase tracking-[0.18em] text-[#F5F3EE] truncate">
                        {chapter.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          onChange((prev) => reorderChapters(prev, idx, idx - 1))
                        }
                        aria-label="Move band up"
                        className="p-1.5 border border-white/15 text-[#F5F3EE] disabled:opacity-30 hover:border-[#F5E027] cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === chapters.length - 1}
                        onClick={() =>
                          onChange((prev) => reorderChapters(prev, idx, idx + 1))
                        }
                        aria-label="Move band down"
                        className="p-1.5 border border-white/15 text-[#F5F3EE] disabled:opacity-30 hover:border-[#F5E027] cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <MediaUploadControl
                    experienceId={experience.id}
                    label="Band Preview Media (uses Primary if cleared)"
                    kindHint="visual"
                    currentMedia={chapter.heroPreviewMedia}
                    assets={assets}
                    onAssetCreated={onAssetUploaded}
                    onAssetReplaced={onAssetReplaced}
                    onDeleteAsset={onDeleteAsset}
                    onApplyMedia={(media) => handleUpdateBandMedia(chapter, media)}
                    onClear={() =>
                      onChange((prev) =>
                        updateChapter(prev, chapter.id, { heroPreviewMedia: null })
                      )
                    }
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
                        Crop Focus Position
                      </span>
                      <select
                        value={previewMedia?.objectPosition || 'center'}
                        onChange={(e) =>
                          handleUpdateBandMedia(chapter, { objectPosition: e.target.value })
                        }
                        className="w-full bg-[#080808] border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                      >
                        {OBJECT_POSITION_OPTIONS.map((pos) => (
                          <option key={pos} value={pos}>
                            {pos}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
                        Band Crop Scale ({(previewMedia?.cropScale || 1).toFixed(2)}x)
                      </span>
                      <input
                        type="range"
                        min="1"
                        max="1.6"
                        step="0.05"
                        value={previewMedia?.cropScale || 1}
                        onChange={(e) =>
                          handleUpdateBandMedia(chapter, {
                            cropScale: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#F5E027] mt-1.5"
                      />
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default HeroEditorPanel;
