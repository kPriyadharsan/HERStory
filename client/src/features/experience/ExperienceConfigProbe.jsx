import { useMemo, useState } from 'react';
import { MediaRenderer } from '../media/MediaRenderer.jsx';
import { validateMediaRef } from '../media/mediaUtils.js';
import {
  ASSET_KINDS,
  BUTTON_STYLES,
  CHAPTER_LIMITS,
  CHAPTER_TRANSITIONS,
  FONT_OPTIONS,
  MEDIA_TYPES,
  OBJECT_FIT_OPTIONS,
  OBJECT_POSITION_OPTIONS,
  SUPPORTED_MEDIA_FORMATS,
  TRANSITION_TYPES,
} from './experienceSchema.js';
import {
  createChapter,
  deleteChapter,
  duplicateChapter,
  getHeroPreviewMedia,
  reorderChapters,
  resolveEffectSettings,
  resolveThemeSettings,
  updateChapter,
  validateExperience,
} from './experienceUtils.js';

const EFFECT_TOGGLE_KEYS = [
  { key: 'floatingPetals', label: 'Floating Petals' },
  { key: 'particleEffects', label: 'Particles' },
  { key: 'textReveals', label: 'Text Reveals' },
  { key: 'imageZoom', label: 'Image Zoom' },
  { key: 'floatingCallouts', label: 'Spatial Callouts' },
  { key: 'cinematicTransitions', label: 'Transitions' },
  { key: 'chapterCaptionAnimations', label: 'Caption Motion' },
];

export function ExperienceConfigProbe({
  experience,
  assetRegistry = {},
  onChange,
  onReset,
  onGenerateSampleMedia,
  onUploadChapterFile,
  onToggleSampleRegistry,
  sampleRegistryActive = false,
}) {
  const [selectedChapterId, setSelectedChapterId] = useState(
    () => experience?.chapters?.[0]?.id || ''
  );
  const [hoveredHeroId, setHoveredHeroId] = useState(null);

  const chapters = useMemo(
    () => (Array.isArray(experience?.chapters) ? experience.chapters : []),
    [experience]
  );

  const activeChapter = useMemo(() => {
    if (!chapters.length) return null;
    return chapters.find((ch) => ch.id === selectedChapterId) || chapters[0];
  }, [chapters, selectedChapterId]);

  const validation = useMemo(() => validateExperience(experience), [experience]);
  const resolvedTheme = useMemo(
    () => resolveThemeSettings(experience, activeChapter),
    [experience, activeChapter]
  );
  const resolvedEffects = useMemo(
    () => resolveEffectSettings(experience, activeChapter),
    [experience, activeChapter]
  );

  const activeMediaValidation = useMemo(
    () => validateMediaRef(activeChapter?.primaryMedia),
    [activeChapter]
  );

  const emitChange = (nextExperience) => {
    if (typeof onChange === 'function' && nextExperience) {
      onChange(nextExperience);
    }
  };

  const patchTopLevel = (patch) => {
    emitChange({
      ...experience,
      ...patch,
    });
  };

  const patchNested = (section, patch) => {
    emitChange({
      ...experience,
      [section]: {
        ...(experience?.[section] || {}),
        ...patch,
      },
    });
  };

  const handleAddChapter = () => {
    const next = createChapter(experience, {
      title: `Chapter ${chapters.length + 1} Memory`,
      navLabel: `Scene ${chapters.length + 1}`,
      caption: 'Newly added dynamic chapter rendered without source code changes.',
      transitionType: CHAPTER_TRANSITIONS[chapters.length % CHAPTER_TRANSITIONS.length],
    });
    if (next !== experience) {
      const added = next.chapters[next.chapters.length - 1];
      if (added) {
        setSelectedChapterId(added.id);
      }
      emitChange(next);
    }
  };

  const handleDuplicateChapter = (chapterId) => {
    const next = duplicateChapter(experience, chapterId);
    if (next !== experience) {
      const sourceIndex = chapters.findIndex((c) => c.id === chapterId);
      const duplicated = next.chapters[sourceIndex + 1];
      if (duplicated) {
        setSelectedChapterId(duplicated.id);
      }
      emitChange(next);
    }
  };

  const handleDeleteChapter = (chapterId) => {
    const next = deleteChapter(experience, chapterId);
    if (next !== experience) {
      if (activeChapter?.id === chapterId) {
        setSelectedChapterId(next.chapters[0]?.id || '');
      }
      emitChange(next);
    }
  };

  const handleReorderChapter = (fromIndex, toIndex) => {
    const next = reorderChapters(experience, fromIndex, toIndex);
    if (next !== experience) {
      emitChange(next);
    }
  };

  const handleUpdateActiveChapter = (patch) => {
    if (!activeChapter) return;
    emitChange(updateChapter(experience, activeChapter.id, patch));
  };

  const handleBindLocalBlob = async () => {
    if (!activeChapter || typeof onGenerateSampleMedia !== 'function') return;
    const blobUrl = await onGenerateSampleMedia(activeChapter);
    if (blobUrl) {
      handleUpdateActiveChapter({
        mediaType: MEDIA_TYPES.IMAGE,
        primaryMedia: {
          kind: ASSET_KINDS.IMAGE,
          format: 'png',
          url: blobUrl,
          alt: `${activeChapter.title} local generated test image`,
        },
      });
    }
  };

  if (!experience) {
    return (
      <div className="p-8 border border-[#F5F3EE]/12 bg-[#0D0D0F] text-[#F5F3EE]">
        No experience configuration loaded.
      </div>
    );
  }

  const activeMediaKind = activeChapter?.primaryMedia?.kind || ASSET_KINDS.IMAGE;
  const availableFormats =
    SUPPORTED_MEDIA_FORMATS[activeMediaKind] || SUPPORTED_MEDIA_FORMATS.image;

  return (
    <div
      style={resolvedTheme.cssVariables}
      className="space-y-8 text-[#F5F3EE]"
    >
      {/* Top Acceptance Probe Header & Validation Status */}
      <section className="border border-[#F5F3EE]/12 bg-[#0D0D0F] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] uppercase tracking-[0.24em] text-[#8E8C88]">
                Config &amp; Media Acceptance Probe
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] border ${
                  validation.valid
                    ? 'border-[#F5E027]/45 bg-[#F5E027]/10 text-[#F5E027]'
                    : 'border-red-400/50 bg-red-500/10 text-red-300'
                }`}
              >
                {validation.valid
                  ? 'Valid Experience'
                  : `${validation.errors.length} Validation Issue${validation.errors.length === 1 ? '' : 's'}`}
              </span>
              <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] border border-[#F5F3EE]/15 text-[#F5F3EE]/80">
                {chapters.length} / {CHAPTER_LIMITS.MAX} Chapters
              </span>
            </div>
            <h1
              className="font-display text-3xl sm:text-4xl uppercase tracking-wide leading-none"
              style={{ color: resolvedTheme.accentColor }}
            >
              {experience.title || 'Untitled Experience'}
            </h1>
            <p className="font-serif-editorial italic text-lg text-[#F5F3EE]/80">
              Dedicated to {experience.recipientName || 'Recipient'} · Slug:{' '}
              <span className="font-mono text-xs not-italic text-[#8E8C88]">
                /s/{experience.publishing?.slug || 'unset'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleAddChapter}
              disabled={chapters.length >= CHAPTER_LIMITS.MAX}
              className="px-3.5 py-2 text-xs uppercase tracking-[0.16em] bg-[#F5E027] text-[#080808] font-semibold disabled:opacity-35 disabled:cursor-not-allowed hover:opacity-90 transition-opacity cursor-pointer"
            >
              + Add Chapter
            </button>
            {typeof onToggleSampleRegistry === 'function' ? (
              <button
                type="button"
                onClick={onToggleSampleRegistry}
                className={`px-3.5 py-2 text-xs uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
                  sampleRegistryActive
                    ? 'border-[#F5E027] text-[#F5E027] bg-[#F5E027]/10'
                    : 'border-[#F5F3EE]/20 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027]'
                }`}
              >
                {sampleRegistryActive ? 'Clear Asset Registry' : 'Bind Sample Registry'}
              </button>
            ) : null}
            {typeof onReset === 'function' ? (
              <button
                type="button"
                onClick={onReset}
                className="px-3.5 py-2 text-xs uppercase tracking-[0.16em] border border-[#F5F3EE]/20 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors cursor-pointer"
              >
                Reset 5-Chapter Default
              </button>
            ) : null}
          </div>
        </div>

        {!validation.valid && validation.errors.length > 0 ? (
          <div className="border border-red-400/35 bg-red-950/25 p-3.5 space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.18em] text-red-300 font-medium">
              Schema Validation Errors
            </p>
            <ul className="list-disc list-inside text-xs text-red-200/90 space-y-0.5">
              {validation.errors.map((err, index) => (
                <li key={`${err}-${index}`}>{err}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Live Navigation Bar Preview */}
      {experience.navigation?.enabled !== false ? (
        <section className="border border-[#F5F3EE]/12 bg-[#080808] px-5 py-3.5 space-y-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#8E8C88]">
            <span>Resolved Navigation Preview</span>
            <span>
              Items: {chapters.length} · Roman Numerals:{' '}
              {experience.navigation?.showRomanNumerals ? 'ON' : 'OFF'}
            </span>
          </div>
          <nav
            aria-label="Preview experience navigation"
            className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F5F3EE]/10 pt-3"
          >
            <span
              className="font-display text-xl tracking-wider uppercase"
              style={{ color: resolvedTheme.accentColor }}
            >
              {experience.brandWordmark || 'OURSTORY'}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {chapters.map((chapter) => {
                const isActive = activeChapter?.id === chapter.id;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => setSelectedChapterId(chapter.id)}
                    className={`px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#F5E027] text-[#080808] bg-[#F5E027] font-medium'
                        : 'border-[#F5F3EE]/15 text-[#F5F3EE]/80 hover:border-[#F5F3EE]/40'
                    }`}
                  >
                    {experience.navigation?.showRomanNumerals !== false
                      ? `${chapter.romanNumeral} · `
                      : ''}
                    {chapter.navLabel || chapter.title}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em]">
              {experience.navigation?.showAudioToggle ? (
                <span className="px-2 py-1 border border-[#F5F3EE]/15 text-[#8E8C88]">
                  Sound: {experience.audio?.enabled ? 'ON' : 'MUTED'}
                </span>
              ) : null}
              {experience.navigation?.showMenuButton ? (
                <span className="px-2 py-1 border border-[#F5F3EE]/15 text-[#F5F3EE]/80">
                  Menu
                </span>
              ) : null}
            </div>
          </nav>
        </section>
      ) : null}

      {/* Hero Preview Strip (Dynamic 1..N Bands) */}
      <section className="border border-[#F5F3EE]/12 bg-[#0D0D0F] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#8E8C88]">
              Hero Preview Strip ({chapters.length} Dynamic Bands)
            </p>
            <div className="flex items-baseline gap-3">
              <h2
                className="font-display text-2xl uppercase tracking-wide"
                style={{ color: resolvedTheme.accentColor }}
              >
                {experience.hero?.displayTitle || experience.title}
              </h2>
              <span className="font-serif-editorial italic text-sm text-[#8E8C88]">
                {experience.hero?.subtitle}
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] border border-[#F5F3EE]/15 text-[#F5F3EE]/80 self-start sm:self-auto">
            CTA: {experience.hero?.enterLabel || 'Enter Experience'}
          </span>
        </div>

        <div className="flex flex-col gap-1.5 bg-[#080808] p-2 border border-[#F5F3EE]/10">
          {chapters.map((chapter) => {
            const heroMedia = getHeroPreviewMedia(chapter);
            const isSelected = activeChapter?.id === chapter.id;
            const isHovered = hoveredHeroId === chapter.id;
            return (
              <div
                key={chapter.id}
                onMouseEnter={() => setHoveredHeroId(chapter.id)}
                onMouseLeave={() => setHoveredHeroId(null)}
                onClick={() => setSelectedChapterId(chapter.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedChapterId(chapter.id);
                  }
                }}
                className={`relative w-full overflow-hidden border transition-all duration-300 cursor-pointer ${
                  isHovered || isSelected ? 'h-28' : 'h-16'
                } ${
                  isSelected
                    ? 'border-[#F5E027]'
                    : 'border-[#F5F3EE]/12 hover:border-[#F5F3EE]/35'
                }`}
              >
                <MediaRenderer
                  media={heroMedia}
                  poster={chapter.posterMedia}
                  assetRegistry={assetRegistry}
                  chapterNumber={chapter.chapterNumber}
                  chapterLabel={chapter.navLabel || chapter.title}
                  enableZoom={resolvedEffects.kenBurns}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#080808]/85 via-[#080808]/35 to-transparent pointer-events-none flex items-center justify-between px-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="font-display text-xl tracking-wider"
                      style={{ color: resolvedTheme.accentColor }}
                    >
                      {chapter.romanNumeral}
                    </span>
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-[#F5F3EE]">
                        {chapter.title}
                      </p>
                      <p className="text-[11px] font-serif-editorial italic text-[#F5F3EE]/70">
                        {chapter.transitionType}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                    {chapter.mediaType}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Grid: Left = Global Config/Tokens/Effects, Right = Live Chapter Editor & Stage */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Experience Metadata, Theme Tokens, Effects Toggles */}
        <div className="xl:col-span-5 space-y-6">
          {/* Metadata Editor */}
          <section className="border border-[#F5F3EE]/12 bg-[#0D0D0F] p-5 space-y-4">
            <h3 className="text-xs uppercase tracking-[0.2em] text-[#F5E027]">
              Experience Metadata (Live)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                  Experience Title
                </span>
                <input
                  type="text"
                  value={experience.title || ''}
                  onChange={(e) => patchTopLevel({ title: e.target.value })}
                  className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                  Recipient Name
                </span>
                <input
                  type="text"
                  value={experience.recipientName || ''}
                  onChange={(e) => patchTopLevel({ recipientName: e.target.value })}
                  className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                  Brand Wordmark
                </span>
                <input
                  type="text"
                  value={experience.brandWordmark || ''}
                  onChange={(e) => patchTopLevel({ brandWordmark: e.target.value })}
                  className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                  Publishing Slug
                </span>
                <input
                  type="text"
                  value={experience.publishing?.slug || ''}
                  onChange={(e) =>
                    patchNested('publishing', { slug: e.target.value })
                  }
                  className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-sm font-mono text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>
            </div>
          </section>

          {/* Theme Tokens & CSS Variables */}
          <section className="border border-[#F5F3EE]/12 bg-[#0D0D0F] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-[0.2em] text-[#F5E027]">
                Resolved Theme Tokens
              </h3>
              <span className="text-[10px] uppercase tracking-[0.15em] text-[#8E8C88]">
                {activeChapter?.accentColor ? 'Chapter Override Active' : 'Base Theme'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                ['mainBackground', 'Background'],
                ['surfaceColor', 'Surface'],
                ['accentColor', 'Accent'],
                ['textPrimary', 'Text Primary'],
                ['textSecondary', 'Text Muted'],
                ['petalColor', 'Petal Color'],
              ].map(([tokenKey, label]) => (
                <label
                  key={tokenKey}
                  className="bg-[#080808] border border-[#F5F3EE]/12 p-2.5 space-y-1.5 block"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#8E8C88]">
                      {label}
                    </span>
                    <span
                      className="w-3.5 h-3.5 border border-[#F5F3EE]/25 shrink-0"
                      style={{ backgroundColor: resolvedTheme[tokenKey] }}
                    />
                  </div>
                  <input
                    type="text"
                    value={experience.theme?.[tokenKey] || ''}
                    onChange={(e) =>
                      patchNested('theme', { [tokenKey]: e.target.value })
                    }
                    className="w-full bg-transparent text-xs font-mono text-[#F5F3EE] focus:outline-none border-b border-[#F5F3EE]/15 focus:border-[#F5E027] pb-0.5"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                  Heading Font
                </span>
                <select
                  value={resolvedTheme.headingFont}
                  onChange={(e) =>
                    patchNested('theme', { headingFont: e.target.value })
                  }
                  className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-2.5 py-2 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                >
                  {FONT_OPTIONS.display.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                  Button Style
                </span>
                <select
                  value={resolvedTheme.buttonStyle}
                  onChange={(e) =>
                    patchNested('theme', { buttonStyle: e.target.value })
                  }
                  className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-2.5 py-2 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                >
                  {BUTTON_STYLES.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="bg-[#080808] border border-[#F5F3EE]/10 p-3 space-y-1">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
                Resolved CSS Variables
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono text-[#F5F3EE]/75">
                {Object.entries(resolvedTheme.cssVariables).map(([varName, val]) => (
                  <div key={varName} className="truncate">
                    <span className="text-[#8E8C88]">{varName}:</span> {val}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Effects Toggles */}
          <section className="border border-[#F5F3EE]/12 bg-[#0D0D0F] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-[0.2em] text-[#F5E027]">
                Effects &amp; Motion Toggles
              </h3>
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#8E8C88]">
                Ken Burns: {resolvedEffects.kenBurns ? 'ACTIVE' : 'OFF'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {EFFECT_TOGGLE_KEYS.map(({ key, label }) => {
                const enabled = Boolean(experience.effects?.[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => patchNested('effects', { [key]: !enabled })}
                    className={`flex items-center justify-between px-3 py-2 text-xs border transition-colors cursor-pointer ${
                      enabled
                        ? 'border-[#F5E027]/45 bg-[#F5E027]/10 text-[#F5F3EE]'
                        : 'border-[#F5F3EE]/12 bg-[#080808] text-[#8E8C88]'
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`text-[10px] uppercase tracking-wider ${
                        enabled ? 'text-[#F5E027]' : 'text-[#8E8C88]'
                      }`}
                    >
                      {enabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Active Chapter Media Editor + Dynamic Chapters List */}
        <div className="xl:col-span-7 space-y-6">
          {/* Active Chapter Stage & Inspector */}
          {activeChapter ? (
            <section className="border border-[#F5F3EE]/12 bg-[#0D0D0F] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span
                    className="font-display text-3xl leading-none"
                    style={{ color: resolvedTheme.accentColor }}
                  >
                    {activeChapter.romanNumeral}
                  </span>
                  <div>
                    <h3 className="text-sm uppercase tracking-[0.16em] text-[#F5F3EE]">
                      {activeChapter.title}
                    </h3>
                    <p className="text-[11px] text-[#8E8C88]">
                      Index {activeChapter.index} · Chapter {activeChapter.chapterNumber} of{' '}
                      {chapters.length} · Transition: {activeChapter.transitionType}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDuplicateChapter(activeChapter.id)}
                    disabled={chapters.length >= CHAPTER_LIMITS.MAX}
                    className="px-2.5 py-1.5 text-[11px] uppercase tracking-[0.14em] border border-[#F5F3EE]/20 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] disabled:opacity-35 cursor-pointer"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteChapter(activeChapter.id)}
                    disabled={chapters.length <= CHAPTER_LIMITS.MIN}
                    className="px-2.5 py-1.5 text-[11px] uppercase tracking-[0.14em] border border-red-400/35 text-red-300 hover:bg-red-500/10 disabled:opacity-35 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Live Stage Preview via MediaRenderer */}
              <div className="relative aspect-video w-full border border-[#F5F3EE]/12 overflow-hidden bg-[#080808]">
                <MediaRenderer
                  media={activeChapter.primaryMedia}
                  poster={activeChapter.posterMedia}
                  assetRegistry={assetRegistry}
                  chapterNumber={activeChapter.chapterNumber}
                  chapterLabel={activeChapter.title}
                  enableZoom={resolvedEffects.kenBurns}
                  controls={activeChapter.primaryMedia?.kind === 'video'}
                />

                {/* Editorial Overlay Preview */}
                {activeChapter.showOverlayDisplayText &&
                activeChapter.overlayDisplayText ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span
                      className="font-display text-4xl sm:text-6xl uppercase tracking-tight opacity-85 drop-shadow"
                      style={{ color: resolvedTheme.accentColor }}
                    >
                      {activeChapter.overlayDisplayText}
                    </span>
                  </div>
                ) : null}

                {resolvedEffects.floatingCallouts &&
                Array.isArray(activeChapter.callouts)
                  ? activeChapter.callouts.map((callout) => (
                      <div
                        key={callout.id}
                        style={{
                          left: `${callout.xPercent}%`,
                          top: `${callout.yPercent}%`,
                        }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 border border-[#F5E027]/60 bg-[#080808]/85 text-[10px] uppercase tracking-[0.14em] text-[#F5E027]"
                      >
                        {callout.label}
                      </div>
                    ))
                  : null}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#080808]/90 via-[#080808]/45 to-transparent p-4 flex items-end justify-between gap-4">
                  <div>
                    <span
                      className="font-display text-xl"
                      style={{ color: resolvedTheme.accentColor }}
                    >
                      {activeChapter.romanNumeral}
                    </span>
                    <p className="text-xs uppercase tracking-[0.16em] text-[#F5F3EE]">
                      {activeChapter.title}
                    </p>
                  </div>
                  <p className="font-serif-editorial italic text-sm sm:text-base text-[#F5F3EE]/90 text-right max-w-md">
                    {activeChapter.caption}
                  </p>
                </div>
              </div>

              {/* Live Chapter Copy & Media Reference Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                    Chapter Title
                  </span>
                  <input
                    type="text"
                    value={activeChapter.title || ''}
                    onChange={(e) =>
                      handleUpdateActiveChapter({ title: e.target.value })
                    }
                    className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                    Nav Label
                  </span>
                  <input
                    type="text"
                    value={activeChapter.navLabel || ''}
                    onChange={(e) =>
                      handleUpdateActiveChapter({ navLabel: e.target.value })
                    }
                    className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                  />
                </label>

                <label className="sm:col-span-2 block space-y-1">
                  <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                    Editorial Caption
                  </span>
                  <textarea
                    rows={2}
                    value={activeChapter.caption || ''}
                    onChange={(e) =>
                      handleUpdateActiveChapter({ caption: e.target.value })
                    }
                    className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-sm font-serif-editorial italic text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                    Media Type
                  </span>
                  <select
                    value={activeChapter.mediaType}
                    onChange={(e) =>
                      handleUpdateActiveChapter({ mediaType: e.target.value })
                    }
                    className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-2.5 py-2 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                  >
                    {Object.values(MEDIA_TYPES).map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                    Transition Out
                  </span>
                  <select
                    value={activeChapter.transitionType}
                    onChange={(e) =>
                      handleUpdateActiveChapter({ transitionType: e.target.value })
                    }
                    className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-2.5 py-2 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                  >
                    {TRANSITION_TYPES.map((transition) => (
                      <option key={transition} value={transition}>
                        {transition}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Media Reference Swapper */}
              <div className="border-t border-[#F5F3EE]/10 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-[0.18em] text-[#F5E027]">
                    Media Asset Reference
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {typeof onUploadChapterFile === 'function' ? (
                      <label className="px-2.5 py-1 text-[10px] uppercase tracking-[0.15em] border border-[#F5E027] bg-[#F5E027]/15 text-[#F5E027] hover:bg-[#F5E027]/25 cursor-pointer">
                        Upload Preview File
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              onUploadChapterFile(activeChapter, file);
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    ) : null}
                    {typeof onGenerateSampleMedia === 'function' ? (
                      <button
                        type="button"
                        onClick={handleBindLocalBlob}
                        className="px-2.5 py-1 text-[10px] uppercase tracking-[0.15em] border border-[#F5E027]/50 text-[#F5E027] hover:bg-[#F5E027]/10 cursor-pointer"
                      >
                        Render Local Test Image
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateActiveChapter({
                          primaryMedia: {
                            url: '',
                            assetId: `placeholder-ch-${activeChapter.chapterNumber}`,
                          },
                        })
                      }
                      className="px-2.5 py-1 text-[10px] uppercase tracking-[0.15em] border border-[#F5F3EE]/20 text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
                    >
                      Revert to Placeholder
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateActiveChapter({
                          primaryMedia: {
                            url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk',
                          },
                        })
                      }
                      className="px-2.5 py-1 text-[10px] uppercase tracking-[0.15em] border border-red-400/35 text-red-300 hover:bg-red-500/10 cursor-pointer"
                    >
                      Test Base64 Block
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                      Asset ID
                    </span>
                    <input
                      type="text"
                      value={activeChapter.primaryMedia?.assetId || ''}
                      onChange={(e) =>
                        handleUpdateActiveChapter({
                          primaryMedia: { assetId: e.target.value },
                        })
                      }
                      className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-xs font-mono text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                      Kind
                    </span>
                    <select
                      value={activeMediaKind}
                      onChange={(e) => {
                        const nextKind = e.target.value;
                        const nextDefaultFormat =
                          SUPPORTED_MEDIA_FORMATS[nextKind]?.[0] || 'jpg';
                        handleUpdateActiveChapter({
                          primaryMedia: {
                            kind: nextKind,
                            format: nextDefaultFormat,
                          },
                        });
                      }}
                      className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-2.5 py-2 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                    >
                      <option value={ASSET_KINDS.IMAGE}>image</option>
                      <option value={ASSET_KINDS.VIDEO}>video</option>
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                      Format
                    </span>
                    <select
                      value={activeChapter.primaryMedia?.format || availableFormats[0]}
                      onChange={(e) =>
                        handleUpdateActiveChapter({
                          primaryMedia: { format: e.target.value },
                        })
                      }
                      className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-2.5 py-2 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                    >
                      {availableFormats.map((fmt) => (
                        <option key={fmt} value={fmt}>
                          {fmt}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="sm:col-span-3 block space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                      Media URL (HTTPS or Registry-Resolved; base64 blocked)
                    </span>
                    <input
                      type="text"
                      placeholder="https://example.com/memory.jpg or .mp4"
                      value={activeChapter.primaryMedia?.url || ''}
                      onChange={(e) =>
                        handleUpdateActiveChapter({
                          primaryMedia: { url: e.target.value },
                        })
                      }
                      className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-xs font-mono text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                      Object Fit
                    </span>
                    <select
                      value={activeChapter.primaryMedia?.objectFit || 'cover'}
                      onChange={(e) =>
                        handleUpdateActiveChapter({
                          objectFit: e.target.value,
                          primaryMedia: { objectFit: e.target.value },
                        })
                      }
                      className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-2.5 py-2 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                    >
                      {OBJECT_FIT_OPTIONS.map((fit) => (
                        <option key={fit} value={fit}>
                          {fit}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                      Object Position
                    </span>
                    <select
                      value={activeChapter.primaryMedia?.objectPosition || 'center'}
                      onChange={(e) =>
                        handleUpdateActiveChapter({
                          objectPosition: e.target.value,
                          primaryMedia: { objectPosition: e.target.value },
                        })
                      }
                      className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-2.5 py-2 text-xs text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                    >
                      {OBJECT_POSITION_OPTIONS.map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                      Crop Scale ({(activeChapter.primaryMedia?.cropScale || 1).toFixed(2)}x)
                    </span>
                    <input
                      type="range"
                      min="1"
                      max="1.6"
                      step="0.05"
                      value={activeChapter.primaryMedia?.cropScale || 1}
                      onChange={(e) => {
                        const scale = Number(e.target.value);
                        handleUpdateActiveChapter({
                          primaryMedia: { cropScale: scale },
                        });
                      }}
                      className="w-full accent-[#F5E027] mt-2"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] uppercase tracking-[0.15em] text-[#8E8C88]">
                      Chapter Accent Override
                    </span>
                    <input
                      type="text"
                      placeholder="#F5E027 (optional)"
                      value={activeChapter.accentColor || ''}
                      onChange={(e) =>
                        handleUpdateActiveChapter({
                          accentColor: e.target.value || null,
                        })
                      }
                      className="w-full bg-[#080808] border border-[#F5F3EE]/18 px-3 py-2 text-xs font-mono text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                    />
                  </label>
                </div>

                {!activeMediaValidation.valid ? (
                  <p className="text-xs text-red-300">
                    MediaRef check: {activeMediaValidation.errors.join(' ')}
                  </p>
                ) : null}
              </div>

              {/* Optional Gallery Preview */}
              {Array.isArray(activeChapter.gallery) &&
              activeChapter.gallery.length > 0 ? (
                <div className="border-t border-[#F5F3EE]/10 pt-4 space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#8E8C88]">
                    Chapter Gallery ({activeChapter.gallery.length} Items)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {activeChapter.gallery.map((item, idx) => (
                      <div key={item.id} className="space-y-1">
                        <div className="aspect-[4/3] border border-[#F5F3EE]/12 overflow-hidden">
                          <MediaRenderer
                            media={item}
                            assetRegistry={assetRegistry}
                            chapterNumber={activeChapter.chapterNumber}
                            chapterLabel={`Gallery ${idx + 1}`}
                          />
                        </div>
                        <p className="text-[11px] text-[#8E8C88] truncate">
                          {item.caption || item.assetId}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          {/* All Dynamic Chapters Grid (Reorder, Duplicate, Delete, Select) */}
          <section className="border border-[#F5F3EE]/12 bg-[#0D0D0F] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-[0.2em] text-[#F5E027]">
                All Dynamic Chapters ({chapters.length})
              </h3>
              <span className="text-[11px] text-[#8E8C88]">
                Roman numerals recalculate automatically on add/reorder/delete
              </span>
            </div>

            <div className="space-y-3">
              {chapters.map((chapter, idx) => {
                const isSelected = activeChapter?.id === chapter.id;
                return (
                  <div
                    key={chapter.id}
                    className={`border p-3 bg-[#080808] flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                      isSelected ? 'border-[#F5E027]' : 'border-[#F5F3EE]/12'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedChapterId(chapter.id)}
                      className="w-28 h-18 shrink-0 overflow-hidden border border-[#F5F3EE]/12 cursor-pointer"
                    >
                      <MediaRenderer
                        media={chapter.primaryMedia}
                        poster={chapter.posterMedia}
                        assetRegistry={assetRegistry}
                        chapterNumber={chapter.chapterNumber}
                        chapterLabel={chapter.navLabel}
                      />
                    </button>

                    <div
                      onClick={() => setSelectedChapterId(chapter.id)}
                      className="flex-1 min-w-0 cursor-pointer space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="font-display text-lg leading-none"
                          style={{ color: resolvedTheme.accentColor }}
                        >
                          {chapter.romanNumeral}
                        </span>
                        <span className="text-sm font-medium text-[#F5F3EE] truncate">
                          {chapter.title}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-[#F5F3EE]/15 text-[#8E8C88]">
                          {chapter.transitionType}
                        </span>
                      </div>
                      <p className="text-xs font-serif-editorial italic text-[#8E8C88] truncate">
                        {chapter.caption}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${chapter.title} up`}
                        disabled={idx === 0}
                        onClick={() => handleReorderChapter(idx, idx - 1)}
                        className="px-2 py-1 text-[11px] border border-[#F5F3EE]/18 text-[#F5F3EE] hover:border-[#F5E027] disabled:opacity-30 cursor-pointer"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${chapter.title} down`}
                        disabled={idx === chapters.length - 1}
                        onClick={() => handleReorderChapter(idx, idx + 1)}
                        className="px-2 py-1 text-[11px] border border-[#F5F3EE]/18 text-[#F5F3EE] hover:border-[#F5E027] disabled:opacity-30 cursor-pointer"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        disabled={chapters.length >= CHAPTER_LIMITS.MAX}
                        onClick={() => handleDuplicateChapter(chapter.id)}
                        className="px-2 py-1 text-[10px] uppercase tracking-wider border border-[#F5F3EE]/18 text-[#F5F3EE] hover:border-[#F5E027] disabled:opacity-30 cursor-pointer"
                      >
                        Dup
                      </button>
                      <button
                        type="button"
                        disabled={chapters.length <= CHAPTER_LIMITS.MIN}
                        onClick={() => handleDeleteChapter(chapter.id)}
                        className="px-2 py-1 text-[10px] uppercase tracking-wider border border-red-400/35 text-red-300 hover:bg-red-500/10 disabled:opacity-30 cursor-pointer"
                      >
                        Del
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Ending Config Preview */}
      <section className="border border-[#F5F3EE]/12 bg-[#0D0D0F] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs uppercase tracking-[0.2em] text-[#F5E027]">
            Ending Card Configuration Preview
          </h3>
          <span className="text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
            Docked Thumbnails:{' '}
            {experience.ending?.showDockedThumbnails ? 'ENABLED' : 'HIDDEN'} · Mode:{' '}
            {experience.ending?.secondaryCtaMode || 'chapters'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-[#080808] border border-[#F5F3EE]/10 p-5">
          {experience.ending?.showDockedThumbnails ? (
            <div className="md:col-span-4 grid grid-cols-5 md:grid-cols-2 gap-2 content-start">
              {chapters.map((chapter) => (
                <div
                  key={chapter.id}
                  onClick={() => setSelectedChapterId(chapter.id)}
                  className="aspect-[4/3] border border-[#F5F3EE]/15 overflow-hidden cursor-pointer hover:border-[#F5E027] transition-colors"
                >
                  <MediaRenderer
                    media={getHeroPreviewMedia(chapter)}
                    poster={chapter.posterMedia}
                    assetRegistry={assetRegistry}
                    chapterNumber={chapter.chapterNumber}
                    chapterLabel={chapter.romanNumeral}
                  />
                </div>
              ))}
            </div>
          ) : null}

          <div
            className={`${
              experience.ending?.showDockedThumbnails
                ? 'md:col-span-8'
                : 'md:col-span-12'
            } flex flex-col justify-center space-y-4`}
          >
            <h4 className="font-display text-3xl sm:text-4xl uppercase tracking-tight leading-none text-[#F5F3EE]">
              {experience.ending?.headline || 'Until our next'}{' '}
              <span
                className="font-serif-editorial italic lowercase font-normal"
                style={{ color: resolvedTheme.accentColor }}
              >
                {experience.ending?.accentWord || 'chapter'}
              </span>
            </h4>
            <p className="font-serif-editorial italic text-lg text-[#F5F3EE]/85 leading-relaxed max-w-xl">
              {experience.ending?.message}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span
                className="px-4 py-2 text-xs uppercase tracking-[0.18em] font-semibold text-[#080808]"
                style={{ backgroundColor: resolvedTheme.accentColor }}
              >
                {experience.ending?.primaryCtaText || 'Replay Story'}
              </span>
              {experience.ending?.secondaryCtaMode !== 'none' ? (
                <span className="px-4 py-2 text-xs uppercase tracking-[0.18em] border border-[#F5F3EE]/25 text-[#F5F3EE]">
                  {experience.ending?.secondaryCtaText || 'All Chapters'}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
