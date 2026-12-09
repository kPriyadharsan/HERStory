import {
  PETAL_DENSITIES,
  PETAL_STYLES,
} from '../../experience/experienceSchema.js';

const MOTION_TOGGLES = [
  {
    key: 'floatingPetals',
    title: 'Floating Petals',
    desc: 'Drift subtle organic petals across chapter scenes and the end card.',
  },
  {
    key: 'particleEffects',
    title: 'Particle Atmosphere',
    desc: 'Master toggle for Canvas 2D ambient particles.',
  },
  {
    key: 'chapterCaptionAnimations',
    title: 'Caption Reveal',
    desc: 'Animated left-to-right editorial reveal for chapter subtitles.',
  },
  {
    key: 'textReveals',
    title: 'Display Text Reveals',
    desc: 'Animated GSAP entrances for oversized overlay typography.',
  },
  {
    key: 'imageZoom',
    title: 'Cinematic Image Zoom',
    desc: 'Subtle Ken Burns drift on still photography chapters.',
  },
  {
    key: 'floatingCallouts',
    title: 'Spatial Callouts',
    desc: 'Floating detail annotations anchored to scene subjects.',
  },
  {
    key: 'cinematicTransitions',
    title: 'Chapter Transitions',
    desc: 'Enable bloom, smash cut, eyelid shutter, slice wipe, and docking.',
  },
];

export function AnimationsEditorPanel({ experience, onPatchSection }) {
  const effects = experience.effects || {};

  return (
    <div className="space-y-8 max-w-4xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          06 · Animations &amp; Atmosphere
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          Motion &amp; Particle Controls
        </h2>
        <p className="font-ui text-xs text-[#8E8C88]">
          Shape the pacing, petal atmosphere, and visual motion across the experience.
        </p>
      </header>

      {/* Visual Segmented Controls for Petals */}
      <div className="border border-white/12 bg-[#0D0D0F] p-5 space-y-5">
        <div className="space-y-2">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] block">
            Petal Silhouette
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {PETAL_STYLES.map((style) => {
              const active = effects.petalStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => onPatchSection('effects', { petalStyle: style })}
                  className={`py-2.5 px-3 border font-ui text-xs uppercase tracking-[0.16em] cursor-pointer transition-colors ${
                    active
                      ? 'border-[#F5E027] bg-[#F5E027]/12 text-[#F5E027]'
                      : 'border-white/12 bg-[#080808] text-[#F5F3EE]/80 hover:border-white/30'
                  }`}
                >
                  {style}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] block">
            Particle Density
          </span>
          <div className="grid grid-cols-3 gap-2">
            {PETAL_DENSITIES.map((density) => {
              const active = effects.petalDensity === density;
              return (
                <button
                  key={density}
                  type="button"
                  onClick={() => onPatchSection('effects', { petalDensity: density })}
                  className={`py-2.5 px-3 border font-ui text-xs uppercase tracking-[0.16em] cursor-pointer transition-colors ${
                    active
                      ? 'border-[#F5E027] bg-[#F5E027]/12 text-[#F5E027]'
                      : 'border-white/12 bg-[#080808] text-[#F5F3EE]/80 hover:border-white/30'
                  }`}
                >
                  {density}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Clean Editorial Toggle Grid */}
      <div className="divide-y divide-white/10 border border-white/12 bg-[#0D0D0F]">
        {MOTION_TOGGLES.map((item) => {
          const checked = Boolean(effects[item.key]);
          return (
            <label
              key={item.key}
              className="p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.02]"
            >
              <div className="space-y-0.5">
                <p className="font-ui text-xs uppercase tracking-[0.18em] text-[#F5F3EE]">
                  {item.title}
                </p>
                <p className="font-ui text-xs text-[#8E8C88]">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onPatchSection('effects', { [item.key]: !checked })}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  checked ? 'bg-[#F5E027]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-[#080808] transition-transform ${
                    checked ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export default AnimationsEditorPanel;
