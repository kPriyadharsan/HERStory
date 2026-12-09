import { SECONDARY_CTA_MODES } from '../../experience/experienceSchema.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { MediaUploadControl } from '../MediaUploadControl.jsx';

export function EndingEditorPanel({
  experience,
  assets = [],
  assetRegistry = {},
  onPatchSection,
  onAssetUploaded,
  onAssetReplaced,
  onDeleteAsset,
}) {
  const ending = experience.ending || {};

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          08 · Ending Screen
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          Dedication, Letter &amp; Replay CTAs
        </h2>
      </header>

      <div className="border border-white/12 bg-[#0D0D0F] p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                Headline Line 1
              </span>
              <input
                type="text"
                maxLength={140}
                value={ending.headlineLine1 ?? ending.headline ?? ''}
                onChange={(e) =>
                  onPatchSection('ending', {
                    headlineLine1: e.target.value,
                    headline: e.target.value,
                  })
                }
                placeholder="Five looks."
                className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-sm text-[#F5F3EE]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                Headline Line 2 Prefix
              </span>
              <input
                type="text"
                maxLength={80}
                value={ending.headlineLine2Prefix || ''}
                onChange={(e) =>
                  onPatchSection('ending', { headlineLine2Prefix: e.target.value })
                }
                placeholder="One "
                className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-sm text-[#F5F3EE]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                Italic Accent Word
              </span>
              <input
                type="text"
                maxLength={40}
                value={ending.accentWord || ''}
                onChange={(e) => onPatchSection('ending', { accentWord: e.target.value })}
                placeholder="her."
                className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-sm font-serif-editorial italic text-[#F5E027]"
              />
            </label>
          </div>

          <label className="sm:col-span-2 block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
              Dedication Description
            </span>
            <textarea
              rows={3}
              maxLength={1500}
              value={ending.message || ''}
              onChange={(e) => onPatchSection('ending', { message: e.target.value })}
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-sm text-[#F5F3EE]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
              Primary Replay Button Text
            </span>
            <input
              type="text"
              maxLength={48}
              value={ending.primaryCtaText || ''}
              onChange={(e) =>
                onPatchSection('ending', { primaryCtaText: e.target.value })
              }
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs uppercase tracking-wider text-[#F5F3EE]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
              Back to Start Label
            </span>
            <input
              type="text"
              maxLength={40}
              value={ending.backToStartLabel || ''}
              onChange={(e) =>
                onPatchSection('ending', { backToStartLabel: e.target.value })
              }
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs uppercase tracking-wider text-[#F5F3EE]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
              Secondary Button Text
            </span>
            <input
              type="text"
              maxLength={48}
              value={ending.secondaryCtaText || ''}
              onChange={(e) =>
                onPatchSection('ending', { secondaryCtaText: e.target.value })
              }
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs uppercase tracking-wider text-[#F5F3EE]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
              Secondary Button Action
            </span>
            <select
              value={ending.secondaryCtaMode || 'chapters'}
              onChange={(e) =>
                onPatchSection('ending', { secondaryCtaMode: e.target.value })
              }
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs text-[#F5F3EE]"
            >
              {SECONDARY_CTA_MODES.map((m) => (
                <option key={m} value={m}>
                  {m === 'chapters'
                    ? 'Open All Looks / Chapters'
                    : m === 'letter'
                      ? 'Open Letter / Surprise Modal'
                      : m === 'external'
                        ? 'Open External Link'
                        : 'Hidden'}
                </option>
              ))}
            </select>
          </label>

          {ending.secondaryCtaMode === 'external' ? (
            <label className="sm:col-span-2 block space-y-1.5">
              <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                External Link URL
              </span>
              <input
                type="url"
                value={ending.secondaryCtaUrl || ''}
                onChange={(e) =>
                  onPatchSection('ending', { secondaryCtaUrl: e.target.value })
                }
                placeholder="https://..."
                className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs font-mono text-[#F5F3EE]"
              />
            </label>
          ) : null}

          {ending.secondaryCtaMode === 'letter' ? (
            <>
              <label className="sm:col-span-2 block space-y-1.5">
                <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                  Letter Modal Title
                </span>
                <input
                  type="text"
                  maxLength={100}
                  value={ending.letterTitle || ''}
                  onChange={(e) =>
                    onPatchSection('ending', { letterTitle: e.target.value })
                  }
                  className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-sm text-[#F5F3EE]"
                />
              </label>

              <label className="sm:col-span-2 block space-y-1.5">
                <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                  Letter Content
                </span>
                <textarea
                  rows={5}
                  maxLength={4000}
                  value={ending.letterBody || ''}
                  onChange={(e) =>
                    onPatchSection('ending', { letterBody: e.target.value })
                  }
                  placeholder="Write the full surprise note or dedication letter revealed when clicking the secondary CTA..."
                  className="w-full bg-[#080808] border border-white/15 px-3 py-3 text-base font-serif-editorial text-[#F5F3EE]"
                />
              </label>
            </>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <label className="inline-flex items-center gap-2 text-xs text-[#F5F3EE] cursor-pointer">
            <input
              type="checkbox"
              checked={ending.showDockedThumbnails !== false}
              onChange={(e) =>
                onPatchSection('ending', { showDockedThumbnails: e.target.checked })
              }
              className="accent-[#F5E027]"
            />
            <span>Show vertical chapter thumbnail column on the left</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-[#F5F3EE] cursor-pointer">
            <input
              type="checkbox"
              checked={ending.showRevisitThumbnails !== false}
              onChange={(e) =>
                onPatchSection('ending', { showRevisitThumbnails: e.target.checked })
              }
              className="accent-[#F5E027]"
            />
            <span>Show 5-card visual revisit strip at bottom</span>
          </label>
        </div>

        {/* Final Gallery / Keepsake Media */}
        <div className="border-t border-white/10 pt-5 space-y-4">
          <MediaUploadControl
            experienceId={experience.id}
            label="Final Keepsake Media (Optional Closing Frame)"
            kindHint="visual"
            currentMedia={ending.finalMedia}
            assets={assets}
            onAssetCreated={onAssetUploaded}
            onAssetReplaced={onAssetReplaced}
            onDeleteAsset={onDeleteAsset}
            onApplyMedia={(media) =>
              onPatchSection('ending', {
                finalMedia: {
                  ...(ending.finalMedia || {}),
                  ...media,
                  objectFit: 'cover',
                  objectPosition: 'center',
                },
              })
            }
            onClear={() => onPatchSection('ending', { finalMedia: null })}
          />

          {ending.finalMedia?.url || ending.finalMedia?.assetId ? (
            <div className="w-56 aspect-video bg-[#080808] border border-white/15 overflow-hidden">
              <MediaRenderer
                media={ending.finalMedia}
                assetRegistry={assetRegistry}
                shouldPlay={false}
                preloadMode="metadata"
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default EndingEditorPanel;
