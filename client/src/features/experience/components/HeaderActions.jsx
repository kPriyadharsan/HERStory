import { cn } from '../../../utils/cn.js';
import { MusicPlayerControl } from './MusicPlayerControl.jsx';

/**
 * Right-side header action controls (`ALL LOOKS` borderless text button + optional
 * discreet Audio toggle on desktop, plus pill `MENU` button with 2-bar `=` SVG icon).
 */
export function HeaderActions({
  allLooksLabel = 'ALL LOOKS',
  menuLabel = 'MENU',
  closeLabel = 'CLOSE',
  soundOnLabel = 'SOUND ON',
  soundOffLabel = 'SOUND OFF',
  showMenuButton = true,
  showAudioToggle = true,
  compactViewport = false,
  audioState = null,
  isAllLooksOpen = false,
  isMenuOpen = false,
  onToggleAllLooks,
  onToggleMenu,
  className = '',
}) {
  const resolvedAllLooksText = isAllLooksOpen
    ? closeLabel || 'CLOSE'
    : allLooksLabel || 'ALL LOOKS';
  const resolvedMenuText = isMenuOpen
    ? closeLabel || 'CLOSE'
    : menuLabel || 'MENU';

  return (
    <div className={cn('flex items-center gap-3 sm:gap-4 shrink-0', className)}>
      {showAudioToggle && audioState?.isEnabled && !compactViewport ? (
        <MusicPlayerControl
          audioState={audioState}
          soundOnLabel={soundOnLabel}
          soundOffLabel={soundOffLabel}
          className="hidden md:inline-flex"
        />
      ) : null}

      {!compactViewport ? (
        <button
          type="button"
          onClick={onToggleAllLooks}
          aria-expanded={isAllLooksOpen}
          aria-controls="all-looks-overlay"
          style={isAllLooksOpen ? { color: '#F5E027' } : undefined}
          className={cn(
            'hidden md:inline-flex items-center py-1',
            'font-ui text-[10px] uppercase tracking-[0.18em] whitespace-nowrap',
            'transition-colors duration-200 cursor-pointer select-none',
            !isAllLooksOpen && 'text-[#F5F3EE]/65 hover:text-[#F5F3EE]',
            'focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F5E027]'
          )}
        >
          <span>{resolvedAllLooksText}</span>
        </button>
      ) : null}

      {showMenuButton ? (
        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={isMenuOpen}
          aria-controls="experience-menu-drawer"
          className={cn(
            'rounded-full border px-3.5 py-1 inline-flex items-center gap-2',
            'font-ui text-[10px] uppercase tracking-[0.18em] whitespace-nowrap',
            'transition-colors duration-200 cursor-pointer select-none',
            isMenuOpen
              ? 'bg-[#F5E027] text-[#080808] border-[#F5E027]'
              : 'border-white/30 text-[#F5F3EE] hover:border-white/60',
            'focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F5E027]'
          )}
        >
          <span>{resolvedMenuText}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 14 8"
            className="w-3 h-2 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            {isMenuOpen ? (
              <>
                <line x1="2" y1="1" x2="12" y2="7" />
                <line x1="2" y1="7" x2="12" y2="1" />
              </>
            ) : (
              <>
                <line x1="1" y1="2" x2="13" y2="2" />
                <line x1="1" y1="6" x2="13" y2="6" />
              </>
            )}
          </svg>
        </button>
      ) : null}
    </div>
  );
}

export default HeaderActions;
