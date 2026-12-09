import { Copy, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CALLOUT_MODES,
  CHAPTER_LIMITS,
  CHAPTER_TRANSITIONS,
  HEX_COLOR_REGEX,
  MAX_MICRO_SPECS_PER_CHAPTER,
  MEDIA_TYPES,
  OBJECT_FIT_OPTIONS,
  OBJECT_POSITION_OPTIONS,
  OVERLAY_DISPLAY_POSITIONS,
} from '../../experience/experienceSchema.js';
import {
  createChapter,
  deleteChapter,
  duplicateChapter,
  reorderChapters,
  updateChapter,
} from '../../experience/experienceUtils.js';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { MediaUploadControl } from '../MediaUploadControl.jsx';

const PETAL_INTENSITY_PRESETS = [
  { key: 'off', label: 'Off', config: { enabled: false, count: 0, windX: 0, windY: 0.4, speed: 0.5 } },
  { key: 'gentle', label: 'Gentle', config: { enabled: true, count: 14, windX: -0.45, windY: 0.7, speed: 0.85 } },
  { key: 'breeze', label: 'Breeze', config: { enabled: true, count: 24, windX: -1.1, windY: 0.6, speed: 1.05 } },
  { key: 'dense', label: 'Dense', config: { enabled: true, count: 42, windX: -2.6, windY: 0.35, speed: 1.45 } },
];

function resolvePetalPresetKey(petals) {
  if (!petals || petals.enabled === false || petals.count === 0) return 'off';
  const count = typeof petals.count === 'number' ? petals.count : 14;
  if (count >= 32) return 'dense';
  if (count >= 20) return 'breeze';
  return 'gentle';
}

export function ChaptersEditorPanel({
  experience,
  assets,
  assetRegistry,
  onChange,
  onAssetUploaded,
  onAssetReplaced,
  onDeleteAsset,
}) {
  const chapters = experience.chapters || [];
  const [selectedId, setSelectedId] = useState(() => chapters[0]?.id || '');
  const [dragIndex, setDragIndex] = useState(null);

  const activeChapter =
    chapters.find((ch) => ch.id === selectedId) || chapters[0] || null;

  const activeChapterId = activeChapter?.id || '';
  const [microSpecsDraft, setMicroSpecsDraft] = useState(() =>
    Array.isArray(activeChapter?.microSpecs) ? activeChapter.microSpecs.join(', ') : ''
  );

  useEffect(() => {
    const target = chapters.find((ch) => ch.id === activeChapterId);
    setMicroSpecsDraft(
      Array.isArray(target?.microSpecs) ? target.microSpecs.join(', ') : ''
    );
    // Sync draft only when switching selected chapter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapterId]);

  const patchChapter = (patch) => {
    if (!activeChapter) return;
    onChange((prev) => updateChapter(prev, activeChapter.id, patch));
  };

  const handleAddChapter = () => {
    onChange((prev) => {
      const next = createChapter(prev, {
        title: `Chapter ${prev.chapters.length + 1}`,
        navLabel: `Scene ${prev.chapters.length + 1}`,
      });
      const added = next.chapters[next.chapters.length - 1];
      if (added) setSelectedId(added.id);
      return next;
    });
  };

  const handleDuplicate = (chapterId) => {
    onChange((prev) => {
      const idx = prev.chapters.findIndex((c) => c.id === chapterId);
      const next = duplicateChapter(prev, chapterId);
      const cloned = next.chapters[idx + 1];
      if (cloned) setSelectedId(cloned.id);
      return next;
    });
  };

  const handleDelete = (chapterId) => {
    onChange((prev) => {
      const next = deleteChapter(prev, chapterId);
      if (next !== prev && activeChapter?.id === chapterId) {
        setSelectedId(next.chapters[0]?.id || '');
      }
      return next;
    });
  };

  const handleDropOn = (targetIndex) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    onChange((prev) => reorderChapters(prev, dragIndex, targetIndex));
    setDragIndex(null);
  };

  const handleAddCallout = () => {
    if (!activeChapter || (activeChapter.callouts?.length || 0) >= 4) return;
    const nextCallouts = [
      ...(activeChapter.callouts || []),
      {
        id: `callout-${Date.now().toString(36)}`,
        label: 'Detail Note',
        detail: '',
        xPercent: 50,
        yPercent: 50,
        startTime: null,
        endTime: null,
        showAnchorDot: true,
        showConnectingLine: true,
        align: 'right',
      },
    ];
    patchChapter({ callouts: nextCallouts });
  };

  const handleUpdateCallout = (calloutId, patch) => {
    const nextCallouts = (activeChapter.callouts || []).map((c) =>
      c.id === calloutId ? { ...c, ...patch } : c
    );
    patchChapter({ callouts: nextCallouts });
  };

  const handleDeleteCallout = (calloutId) => {
    patchChapter({
      callouts: (activeChapter.callouts || []).filter((c) => c.id !== calloutId),
    });
  };

  const handleAddMultipleGalleryItems = (mediaList) => {
    if (!activeChapter || !mediaList?.length) return;
    const stamp = Date.now().toString(36);
    const additions = mediaList.map((media, idx) => ({
      id: `gal-${stamp}-${idx}`,
      assetId: media.assetId || '',
      kind: media.kind === 'video' ? 'video' : 'image',
      format: media.format || 'jpg',
      url: media.url || '',
      caption: '',
      alt: activeChapter.title || 'Gallery frame',
    }));
    const nextGallery = [...(activeChapter.gallery || []), ...additions].slice(0, 12);
    const nextMediaType =
      activeChapter.mediaType === MEDIA_TYPES.VIDEO
        ? MEDIA_TYPES.VIDEO_GALLERY
        : activeChapter.mediaType === MEDIA_TYPES.IMAGE
          ? MEDIA_TYPES.IMAGE_GALLERY
          : activeChapter.mediaType;

    patchChapter({ gallery: nextGallery, mediaType: nextMediaType });
  };

  const handleAddGalleryItem = (media) => handleAddMultipleGalleryItems([media]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
            03 · Story Chapters ({chapters.length}/{CHAPTER_LIMITS.MAX})
          </p>
          <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
            Chapter Sequence &amp; Choreography
          </h2>
        </div>

        <button
          type="button"
          disabled={chapters.length >= CHAPTER_LIMITS.MAX}
          onClick={handleAddChapter}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F5E027] text-[#080808] font-ui text-[11px] uppercase tracking-[0.18em] font-semibold disabled:opacity-35 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Chapter</span>
        </button>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-[270px_minmax(0,1fr)] gap-6 items-start">
        {/* Draggable Chapter Stack */}
        <div className="space-y-2">
          <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Drag to reorder (1–10 chapters)
          </p>
          {chapters.map((chapter, idx) => {
            const isActive = activeChapter?.id === chapter.id;
            return (
              <div
                key={chapter.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOn(idx)}
                onClick={() => setSelectedId(chapter.id)}
                className={`p-3 border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  isActive
                    ? 'border-[#F5E027] bg-[#F5E027]/8'
                    : 'border-white/12 bg-[#0D0D0F] hover:border-white/30'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <GripVertical className="w-3.5 h-3.5 text-[#8E8C88] shrink-0 cursor-grab" />
                  <span className="font-display text-lg text-[#F5E027] shrink-0">
                    {chapter.romanNumeral}
                  </span>
                  <div className="min-w-0">
                    <p className="font-ui text-xs text-[#F5F3EE] truncate">
                      {chapter.title}
                    </p>
                    <p className="font-ui text-[9px] uppercase tracking-[0.16em] text-[#8E8C88] truncate">
                      {chapter.transitionType}
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={chapters.length >= CHAPTER_LIMITS.MAX}
                    onClick={() => handleDuplicate(chapter.id)}
                    title="Duplicate chapter"
                    className="p-1 text-[#8E8C88] hover:text-[#F5E027] disabled:opacity-30 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={chapters.length <= CHAPTER_LIMITS.MIN}
                    onClick={() => handleDelete(chapter.id)}
                    title="Delete chapter"
                    className="p-1 text-[#8E8C88] hover:text-red-300 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Chapter Form */}
        {activeChapter ? (
          <div className="border border-white/12 bg-[#0D0D0F] p-5 sm:p-6 space-y-6">
            {/* Live Frame Preview */}
            <div className="relative aspect-video w-full bg-[#080808] border border-white/10 overflow-hidden">
              <MediaRenderer
                media={activeChapter.primaryMedia}
                poster={activeChapter.posterMedia}
                assetRegistry={assetRegistry}
                objectFit={activeChapter.primaryMedia?.objectFit || activeChapter.objectFit}
                objectPosition={
                  activeChapter.primaryMedia?.objectPosition || activeChapter.objectPosition
                }
                cropScale={activeChapter.primaryMedia?.cropScale || 1}
                shouldPlay={false}
                preloadMode="metadata"
                chapterNumber={activeChapter.chapterNumber}
                chapterLabel={activeChapter.title}
              />
              {activeChapter.showOverlayDisplayText && activeChapter.overlayDisplayText ? (
                <div
                  className={`pointer-events-none absolute z-10 ${
                    activeChapter.overlayDisplayPosition === 'center'
                      ? 'inset-0 flex items-center justify-center'
                      : 'bottom-0 left-1/2 -translate-x-1/2 translate-y-[10%]'
                  }`}
                >
                  <span
                    style={{
                      color:
                        activeChapter.accentColor ||
                        experience.theme?.accentColor ||
                        '#F5E027',
                    }}
                    className="font-display text-5xl uppercase opacity-90 whitespace-nowrap"
                  >
                    {activeChapter.overlayDisplayText}
                  </span>
                </div>
              ) : null}
            </div>

            {/* Chapter Copy */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                  Chapter Title
                </span>
                <input
                  type="text"
                  value={activeChapter.title || ''}
                  onChange={(e) => patchChapter({ title: e.target.value })}
                  className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                  Navbar Short Label
                </span>
                <input
                  type="text"
                  value={activeChapter.navLabel || ''}
                  onChange={(e) => patchChapter({ navLabel: e.target.value })}
                  className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <label className="sm:col-span-2 block space-y-1">
                <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                  Editorial Caption
                </span>
                <textarea
                  rows={2}
                  value={activeChapter.caption || ''}
                  onChange={(e) => patchChapter({ caption: e.target.value })}
                  className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-base font-serif-editorial italic text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <label className="sm:col-span-2 block space-y-1">
                <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                  Micro-Spec Tags (comma-separated, up to {MAX_MICRO_SPECS_PER_CHAPTER})
                </span>
                <input
                  type="text"
                  value={microSpecsDraft}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setMicroSpecsDraft(nextVal);
                    const parsed = nextVal
                      .split(',')
                      .map((item) => item.trim().toUpperCase())
                      .filter(Boolean)
                      .slice(0, MAX_MICRO_SPECS_PER_CHAPTER);
                    patchChapter({ microSpecs: parsed });
                  }}
                  onBlur={() => {
                    const normalized = microSpecsDraft
                      .split(',')
                      .map((item) => item.trim().toUpperCase())
                      .filter(Boolean)
                      .slice(0, MAX_MICRO_SPECS_PER_CHAPTER);
                    setMicroSpecsDraft(normalized.join(', '));
                  }}
                  placeholder="IVORY ORGANZA, SUNRISE LIGHT, JASMINE"
                  className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs uppercase tracking-[0.18em] text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>
            </div>

            {/* Primary Media Upload & Placement */}
            <div className="border-t border-white/10 pt-5 space-y-4">
              <MediaUploadControl
                experienceId={experience.id}
                label="Primary Chapter Media (Photo or Looping Video)"
                kindHint="visual"
                currentMedia={activeChapter.primaryMedia}
                assets={assets}
                onAssetCreated={onAssetUploaded}
                onAssetReplaced={onAssetReplaced}
                onDeleteAsset={onDeleteAsset}
                onApplyMedia={(media) =>
                  patchChapter({
                    mediaType:
                      media.kind === 'video'
                        ? activeChapter.gallery?.length
                          ? MEDIA_TYPES.VIDEO_GALLERY
                          : MEDIA_TYPES.VIDEO
                        : activeChapter.gallery?.length
                          ? MEDIA_TYPES.IMAGE_GALLERY
                          : MEDIA_TYPES.IMAGE,
                    primaryMedia: {
                      ...(activeChapter.primaryMedia || {}),
                      ...media,
                    },
                  })
                }
                onClear={() =>
                  patchChapter({
                    primaryMedia: {
                      ...(activeChapter.primaryMedia || {}),
                      assetId: `placeholder-ch-${activeChapter.chapterNumber}`,
                      url: '',
                    },
                  })
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <label className="block space-y-1">
                  <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
                    Object Fit
                  </span>
                  <select
                    value={activeChapter.primaryMedia?.objectFit || 'cover'}
                    onChange={(e) =>
                      patchChapter({
                        objectFit: e.target.value,
                        primaryMedia: {
                          ...(activeChapter.primaryMedia || {}),
                          objectFit: e.target.value,
                        },
                      })
                    }
                    className="w-full bg-[#080808] border border-white/15 px-2.5 py-2 text-xs text-[#F5F3EE]"
                  >
                    {OBJECT_FIT_OPTIONS.map((fit) => (
                      <option key={fit} value={fit}>
                        {fit}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
                    Object Position
                  </span>
                  <select
                    value={activeChapter.primaryMedia?.objectPosition || 'center'}
                    onChange={(e) =>
                      patchChapter({
                        objectPosition: e.target.value,
                        primaryMedia: {
                          ...(activeChapter.primaryMedia || {}),
                          objectPosition: e.target.value,
                        },
                      })
                    }
                    className="w-full bg-[#080808] border border-white/15 px-2.5 py-2 text-xs text-[#F5F3EE]"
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
                    Transition Out
                  </span>
                  <select
                    value={activeChapter.transitionType || 'bloom-dissolve'}
                    onChange={(e) => patchChapter({ transitionType: e.target.value })}
                    className="w-full bg-[#080808] border border-white/15 px-2.5 py-2 text-xs text-[#F5F3EE]"
                  >
                    {CHAPTER_TRANSITIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1">
                  <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88] block">
                    Chapter Accent
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Chapter accent swatch"
                      value={
                        HEX_COLOR_REGEX.test(activeChapter.accentColor || '')
                          ? activeChapter.accentColor
                          : experience.theme?.accentColor || '#F5E027'
                      }
                      onChange={(e) => patchChapter({ accentColor: e.target.value })}
                      className="w-9 h-9 bg-transparent border border-white/15 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      maxLength={7}
                      aria-label="Chapter accent hex"
                      value={activeChapter.accentColor || ''}
                      onChange={(e) => {
                        const nextHex = e.target.value.trim();
                        patchChapter({ accentColor: nextHex || null });
                      }}
                      placeholder={experience.theme?.accentColor || '#F5E027'}
                      className="w-24 bg-[#080808] border border-white/15 px-2 py-1.5 font-mono text-xs uppercase text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                    />
                    {activeChapter.accentColor ? (
                      <button
                        type="button"
                        onClick={() => patchChapter({ accentColor: null })}
                        className="text-[10px] uppercase tracking-wider text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
                      >
                        Reset
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Optional Overlay Word & Position */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[#F5F3EE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeChapter.showOverlayDisplayText)}
                    onChange={(e) =>
                      patchChapter({ showOverlayDisplayText: e.target.checked })
                    }
                    className="accent-[#F5E027]"
                  />
                  <span>Show Giant Display Word</span>
                </label>

                {activeChapter.showOverlayDisplayText ? (
                  <>
                    <input
                      type="text"
                      maxLength={24}
                      value={activeChapter.overlayDisplayText || ''}
                      onChange={(e) =>
                        patchChapter({ overlayDisplayText: e.target.value })
                      }
                      placeholder="TIMELESS"
                      className="bg-[#080808] border border-white/15 px-3 py-1.5 text-xs font-display uppercase tracking-wider text-[#F5E027]"
                    />
                    <select
                      aria-label="Overlay display position"
                      value={activeChapter.overlayDisplayPosition || 'bottom-center'}
                      onChange={(e) =>
                        patchChapter({ overlayDisplayPosition: e.target.value })
                      }
                      className="bg-[#080808] border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F3EE]"
                    >
                      {OVERLAY_DISPLAY_POSITIONS.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos === 'bottom-center' ? 'Bottom Center' : 'Center'}
                        </option>
                      ))}
                    </select>
                  </>
                ) : null}
              </div>

              {/* Per-Chapter Petal Atmosphere */}
              <div className="border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#F5F3EE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeChapter.petals?.enabled !== false && (activeChapter.petals?.count ?? 14) > 0}
                    onChange={(e) => {
                      const nextEnabled = e.target.checked;
                      const currentPetals = activeChapter.petals || {};
                      patchChapter({
                        petals: {
                          ...PETAL_INTENSITY_PRESETS[nextEnabled ? 1 : 0].config,
                          color: currentPetals.color ?? null,
                          ...(nextEnabled && (currentPetals.count ?? 0) > 0
                            ? {
                                count: currentPetals.count,
                                windX: currentPetals.windX ?? -0.5,
                                windY: currentPetals.windY ?? 0.7,
                                speed: currentPetals.speed ?? 0.9,
                              }
                            : {}),
                          enabled: nextEnabled,
                        },
                      });
                    }}
                    className="accent-[#F5E027]"
                  />
                  <span>Chapter Petals</span>
                </label>

                <div className="flex items-center gap-1.5">
                  {PETAL_INTENSITY_PRESETS.map((preset) => {
                    const activeKey = resolvePetalPresetKey(activeChapter.petals);
                    const isActive = activeKey === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() =>
                          patchChapter({
                            petals: {
                              ...preset.config,
                              color: activeChapter.petals?.color ?? null,
                            },
                          })
                        }
                        className={`px-2.5 py-1 border font-ui text-[10px] uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                          isActive
                            ? 'border-[#F5E027] bg-[#F5E027]/12 text-[#F5E027]'
                            : 'border-white/12 bg-[#080808] text-[#8E8C88] hover:text-[#F5F3EE]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Spatial Callouts */}
            <div className="border-t border-white/10 pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-ui text-xs uppercase tracking-[0.18em] text-[#F5F3EE]">
                    Spatial Callouts ({activeChapter.callouts?.length || 0}/4)
                  </span>
                  <select
                    aria-label="Callout reveal mode"
                    value={activeChapter.calloutMode || 'sequential'}
                    onChange={(e) => patchChapter({ calloutMode: e.target.value })}
                    className="bg-[#080808] border border-white/15 px-2.5 py-1 text-[11px] text-[#F5F3EE]"
                  >
                    {CALLOUT_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode === 'sequential'
                          ? 'Sequential'
                          : mode === 'simultaneous'
                            ? 'Simultaneous'
                            : 'Timed'}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={(activeChapter.callouts?.length || 0) >= 4}
                  onClick={handleAddCallout}
                  className="px-2.5 py-1 border border-[#F5E027]/50 text-[#F5E027] font-ui text-[10px] uppercase tracking-[0.16em] disabled:opacity-35 cursor-pointer"
                >
                  + Add Callout
                </button>
              </div>

              {(activeChapter.callouts || []).map((callout) => (
                <div
                  key={callout.id}
                  className="p-3 bg-[#080808] border border-white/10 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-center"
                >
                  <input
                    type="text"
                    value={callout.label || ''}
                    onChange={(e) =>
                      handleUpdateCallout(callout.id, { label: e.target.value })
                    }
                    placeholder="Label"
                    className="sm:col-span-2 bg-[#0D0D0F] border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F3EE]"
                  />
                  <input
                    type="text"
                    value={callout.detail || ''}
                    onChange={(e) =>
                      handleUpdateCallout(callout.id, { detail: e.target.value })
                    }
                    placeholder="Detail note on tap/hover"
                    className="sm:col-span-2 bg-[#0D0D0F] border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F3EE]"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={callout.xPercent}
                      onChange={(e) =>
                        handleUpdateCallout(callout.id, {
                          xPercent: Number(e.target.value),
                        })
                      }
                      title="X %"
                      className="w-14 bg-[#0D0D0F] border border-white/15 px-2 py-1.5 text-xs text-[#F5F3EE]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={callout.yPercent}
                      onChange={(e) =>
                        handleUpdateCallout(callout.id, {
                          yPercent: Number(e.target.value),
                        })
                      }
                      title="Y %"
                      className="w-14 bg-[#0D0D0F] border border-white/15 px-2 py-1.5 text-xs text-[#F5F3EE]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleDeleteCallout(callout.id)}
                      className="p-1.5 text-[#8E8C88] hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Chapter Gallery Items */}
            <div className="border-t border-white/10 pt-5 space-y-3">
              <MediaUploadControl
                experienceId={experience.id}
                label={`Chapter Gallery (${activeChapter.gallery?.length || 0}/12)`}
                kindHint="visual"
                multiple
                assets={assets}
                onAssetCreated={onAssetUploaded}
                onAssetReplaced={onAssetReplaced}
                onDeleteAsset={onDeleteAsset}
                onApplyMedia={handleAddGalleryItem}
                onApplyMultipleMedia={handleAddMultipleGalleryItems}
              />

              {(activeChapter.gallery || []).length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeChapter.gallery.map((item) => (
                    <div
                      key={item.id}
                      className="border border-white/10 bg-[#080808] p-2.5 flex items-center gap-3"
                    >
                      <div className="w-20 aspect-video shrink-0 overflow-hidden bg-[#0D0D0F]">
                        <MediaRenderer
                          media={item}
                          assetRegistry={assetRegistry}
                          shouldPlay={false}
                          preloadMode="none"
                        />
                      </div>
                      <input
                        type="text"
                        value={item.caption || ''}
                        onChange={(e) =>
                          patchChapter({
                            gallery: activeChapter.gallery.map((g) =>
                              g.id === item.id ? { ...g, caption: e.target.value } : g
                            ),
                          })
                        }
                        placeholder="Frame caption..."
                        className="flex-1 min-w-0 bg-[#0D0D0F] border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F3EE]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          patchChapter({
                            gallery: activeChapter.gallery.filter((g) => g.id !== item.id),
                          })
                        }
                        className="p-1.5 text-[#8E8C88] hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default ChaptersEditorPanel;
