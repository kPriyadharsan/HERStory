import { cn } from '../../../utils/cn.js';
import { MusicPlayerControl } from './MusicPlayerControl.jsx';

/**
 * Right-side header action controls (`ALL LOOKS` + optional discreet Audio toggle on desktop,
 * plus `MENU` on all viewports). On mobile (< md), `ALL LOOKS` and desktop audio text are moved
 * cleanly into MenuDrawer so mobile shows BrandWordmark + MENU.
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
    <div className={cn('flex items-center gap-2 sm:gap-3 shrink-0', className)}>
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
          style={{
            color: isAllLooksOpen
              ? 'var(--exp-accent, #F5E027)'
              : 'var(--exp-text-primary, #F5F3EE)',
            borderColor: isAllLooksOpen
              ? 'var(--exp-accent, #F5E027)'
              : 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
          }}
          className={cn(
            'hidden md:inline-flex items-center gap-2 px-3 py-1.5 border',
            'font-ui text-[10px] uppercase tracking-[0.18em] whitespace-nowrap',
            'transition-colors duration-200 cursor-pointer select-none',
            'hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)]',
            'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
          )}
        >
          <span
            aria-hidden="true"
            className="grid grid-cols-2 gap-[2px] w-2.5 h-2.5"
          >
            <span className="bg-current opacity-85" />
            <span className="bg-current opacity-50" />
            <span className="bg-current opacity-50" />
            <span className="bg-current opacity-85" />
          </span>
          <span>{resolvedAllLooksText}</span>
        </button>
      ) : null}

      {showMenuButton ? (
        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={isMenuOpen}
          aria-controls="experience-menu-drawer"
          style={{
            color: isMenuOpen
              ? 'var(--exp-bg, #080808)'
              : 'var(--exp-text-primary, #F5F3EE)',
            backgroundColor: isMenuOpen
              ? 'var(--exp-accent, #F5E027)'
              : 'transparent',
            borderColor: isMenuOpen
              ? 'var(--exp-accent, #F5E027)'
              : 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
          }}
          className={cn(
            'inline-flex items-center gap-2 px-3 py-1.5 border',
            'font-ui text-[10px] uppercase tracking-[0.18em] whitespace-nowrap',
            'transition-colors duration-200 cursor-pointer select-none',
            !isMenuOpen && 'hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)]',
            'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]'
          )}
        >
          <span aria-hidden="true" className="flex flex-col justify-center gap-[3px] w-3 h-2.5">
            <span
              className={cn(
                'block h-[1.5px] w-full bg-current transition-transform duration-200',
                isMenuOpen && 'translate-y-[2.25px] rotate-45'
              )}
            />
            <span
              className={cn(
                'block h-[1.5px] w-full bg-current transition-transform duration-200',
                isMenuOpen && '-translate-y-[2.25px] -rotate-45'
              )}
            />
          </span>
          <span>{resolvedMenuText}</span>
        </button>
      ) : null}
    </div>
  );
}

export default HeaderActions;
