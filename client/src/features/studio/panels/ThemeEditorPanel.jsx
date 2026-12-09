import { BUTTON_STYLES, FONT_OPTIONS } from '../../experience/experienceSchema.js';
import { updateChapter } from '../../experience/experienceUtils.js';

const THEME_PRESETS = [
  {
    name: 'Obsidian & Gold',
    theme: {
      mainBackground: '#080808',
      surfaceColor: '#0D0D0F',
      accentColor: '#F5E027',
      petalColor: '#F5E027',
      textPrimary: '#F5F3EE',
      textSecondary: '#8E8C88',
    },
  },
  {
    name: 'Midnight Rose',
    theme: {
      mainBackground: '#0A0709',
      surfaceColor: '#140E12',
      accentColor: '#E8909C',
      petalColor: '#E8909C',
      textPrimary: '#F7F1F3',
      textSecondary: '#9D8C93',
    },
  },
  {
    name: 'Ivory & Amber',
    theme: {
      mainBackground: '#0B0A08',
      surfaceColor: '#13110D',
      accentColor: '#E5B969',
      petalColor: '#E5B969',
      textPrimary: '#FAF6EE',
      textSecondary: '#9B9283',
    },
  },
  {
    name: 'Cobalt Dusk',
    theme: {
      mainBackground: '#07090E',
      surfaceColor: '#0D111A',
      accentColor: '#7CC6FE',
      petalColor: '#D6ECFF',
      textPrimary: '#F1F5FA',
      textSecondary: '#8492A6',
    },
  },
];

export function ThemeEditorPanel({ experience, onChange, onPatchSection }) {
  const theme = experience.theme || {};
  const chapters = experience.chapters || [];

  const colorFields = [
    { key: 'accentColor', label: 'Accent Color' },
    { key: 'mainBackground', label: 'Canvas Background' },
    { key: 'surfaceColor', label: 'Navigation Surface' },
    { key: 'petalColor', label: 'Petal Color' },
    { key: 'textPrimary', label: 'Primary Text' },
    { key: 'textSecondary', label: 'Secondary Text' },
  ];

  return (
    <div className="space-y-8 max-w-4xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          07 · Theme &amp; Typography
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          Palette, Fonts &amp; Chapter Accents
        </h2>
      </header>

      {/* Curated Editorial Presets */}
      <div className="space-y-3">
        <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] block">
          Curated Presets
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => onPatchSection('theme', preset.theme)}
              className="p-3.5 border border-white/12 bg-[#0D0D0F] hover:border-[#F5E027] text-left space-y-2.5 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: preset.theme.mainBackground }}
                  className="w-5 h-5 border border-white/25"
                />
                <span
                  style={{ backgroundColor: preset.theme.accentColor }}
                  className="w-5 h-5 border border-white/25"
                />
                <span
                  style={{ backgroundColor: preset.theme.textPrimary }}
                  className="w-5 h-5 border border-white/25"
                />
              </div>
              <p className="font-ui text-xs text-[#F5F3EE]">{preset.name}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Color Tokens */}
      <div className="border border-white/12 bg-[#0D0D0F] p-5 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {colorFields.map((field) => (
            <label key={field.key} className="block space-y-1.5">
              <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
                {field.label}
              </span>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={theme[field.key] || '#080808'}
                  onChange={(e) => onPatchSection('theme', { [field.key]: e.target.value })}
                  className="w-10 h-9 bg-transparent border border-white/15 cursor-pointer"
                />
                <span className="font-mono text-xs text-[#F5F3EE]">
                  {theme[field.key]}
                </span>
              </div>
            </label>
          ))}
        </div>

        {/* Typography & Button Style */}
        <div className="border-t border-white/10 pt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
              Heading Font
            </span>
            <select
              value={theme.headingFont || 'Anton'}
              onChange={(e) => onPatchSection('theme', { headingFont: e.target.value })}
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs text-[#F5F3EE]"
            >
              {FONT_OPTIONS.display.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
              Caption Font
            </span>
            <select
              value={theme.captionFont || 'Cormorant Garamond'}
              onChange={(e) => onPatchSection('theme', { captionFont: e.target.value })}
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs text-[#F5F3EE]"
            >
              {FONT_OPTIONS.caption.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
              Interface Font
            </span>
            <select
              value={theme.interfaceFont || 'Inter'}
              onChange={(e) => onPatchSection('theme', { interfaceFont: e.target.value })}
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs text-[#F5F3EE]"
            >
              {FONT_OPTIONS.interface.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88]">
              Button Style
            </span>
            <select
              value={theme.buttonStyle || 'pill-solid'}
              onChange={(e) => onPatchSection('theme', { buttonStyle: e.target.value })}
              className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs text-[#F5F3EE]"
            >
              {BUTTON_STYLES.map((style) => (
                <option key={style} value={style}>
                  {style}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Chapter-Specific Accent Colors */}
      <div className="border border-white/12 bg-[#0D0D0F] p-5 space-y-3">
        <p className="font-ui text-xs uppercase tracking-[0.18em] text-[#F5F3EE]">
          Chapter-Specific Accent Overrides
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {chapters.map((ch) => (
            <div
              key={ch.id}
              className="p-3 bg-[#080808] border border-white/10 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-display text-lg text-[#F5E027]">
                  {ch.romanNumeral}
                </span>
                <span className="font-ui text-xs text-[#F5F3EE] truncate">
                  {ch.title}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="color"
                  value={ch.accentColor || theme.accentColor || '#F5E027'}
                  onChange={(e) =>
                    onChange((prev) =>
                      updateChapter(prev, ch.id, { accentColor: e.target.value })
                    )
                  }
                  className="w-8 h-8 bg-transparent border border-white/15 cursor-pointer"
                />
                {ch.accentColor ? (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) =>
                        updateChapter(prev, ch.id, { accentColor: null })
                      )
                    }
                    className="text-[10px] uppercase tracking-wider text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ThemeEditorPanel;
