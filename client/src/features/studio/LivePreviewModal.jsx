import { Maximize2, Monitor, RotateCcw, Smartphone, Tablet, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ExperienceViewer } from '../experience/ExperienceViewer.jsx';

const VIEWPORT_PRESETS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor },
  { id: 'tablet', label: 'Tablet', icon: Tablet },
  { id: 'mobile', label: 'Mobile', icon: Smartphone },
  { id: 'fullscreen', label: 'Full Screen', icon: Maximize2 },
];

export function LivePreviewModal({
  isOpen = false,
  experience,
  assetRegistry = {},
  onClose,
}) {
  const [viewport, setViewport] = useState('desktop');
  const [replaySeed, setReplaySeed] = useState(0);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !experience) return null;

  const isFullscreen = viewport === 'fullscreen';
  const isMobile = viewport === 'mobile';
  const isTablet = viewport === 'tablet';

  const frameStyleClass = isFullscreen
    ? 'w-full h-full'
    : isMobile
      ? 'w-[390px] max-w-full h-[min(844px,100%)] border border-white/20 shadow-2xl'
      : isTablet
        ? 'w-[768px] max-w-full h-[min(1024px,100%)] border border-white/20 shadow-2xl'
        : 'w-full max-w-[1440px] h-full border border-white/15';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live Experience Preview"
      data-testid="live-preview-modal"
      className="fixed inset-0 z-50 bg-[#080808]/96 flex flex-col"
    >
      {/* Preview Toolbar (hidden in fullscreen unless hovered/exited via floating pill) */}
      {!isFullscreen ? (
        <header className="h-[52px] shrink-0 border-b border-white/10 bg-[#0D0D0F] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2 py-0.5 border border-[#F5E027]/50 bg-[#F5E027]/10 font-ui text-[9px] uppercase tracking-[0.2em] text-[#F5E027] shrink-0">
              Live Draft Preview
            </span>
            <span className="font-serif-editorial text-lg text-[#F5F3EE] truncate">
              {experience.title}
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-[#080808] border border-white/12 p-1">
            {VIEWPORT_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const active = viewport === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setViewport(preset.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-ui text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F5E027] text-[#080808] font-semibold'
                      : 'text-[#8E8C88] hover:text-[#F5F3EE]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{preset.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReplaySeed((s) => s + 1)}
              title="Restart preview"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Restart</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>
          </div>
        </header>
      ) : null}

      {/* Real ExperienceShellPage Viewport */}
      <div
        className={`flex-1 min-h-0 flex items-center justify-center overflow-hidden ${
          isFullscreen ? 'p-0' : 'p-4 sm:p-6 bg-[#050506]'
        }`}
      >
        <div
          data-preview-viewport={viewport}
          className={`relative overflow-hidden bg-[#080808] ${frameStyleClass}`}
        >
          <ExperienceViewer
            key={`${experience.id}-${replaySeed}`}
            experience={experience}
            assetRegistry={assetRegistry}
            embedded={!isFullscreen}
            compactViewport={isMobile}
          />

          {isFullscreen ? (
            <div className="fixed bottom-12 right-4 z-[70] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className="px-3.5 py-2 border border-white/20 bg-[#080808]/90 backdrop-blur-md font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] cursor-pointer"
              >
                Exit Fullscreen
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 bg-[#F5E027] font-ui text-[10px] uppercase tracking-[0.18em] text-[#080808] font-semibold cursor-pointer"
              >
                Back to Editor
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default LivePreviewModal;
