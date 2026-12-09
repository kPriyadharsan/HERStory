import { cn } from '../../../utils/cn.js';
import { toRomanNumeral } from '../experienceUtils.js';

/**
 * Single-row desktop chapter selector for the PersistentHeader center slot.
 * Hidden on mobile (< md); chapter navigation lives inside MenuDrawer on mobile.
 * Gracefully scales spacing and horizontal scroll safety for 1..10 chapters.
 */
export function ChapterNavigation({
  chapters = [],
  activeChapterIndex = null,
  showRomanNumerals = true,
  onSelectChapter,
  className = '',
}) {
  if (!Array.isArray(chapters) || chapters.length === 0) {
    return null;
  }

  const isDense = chapters.length >= 8;

  return (
    <nav
      aria-label="Chapter navigation"
      className={cn(
        'hidden md:flex items-center w-full min-w-0 overflow-x-auto',
        '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className
      )}
    >
      <div
        className={cn(
          'mx-auto flex items-center flex-nowrap h-[48px]',
          isDense ? 'gap-0.5 lg:gap-1.5' : 'gap-1.5 lg:gap-3'
        )}
      >
        {chapters.map((chapter, idx) => {
          const isActive = activeChapterIndex === idx;
          const numeral = chapter?.romanNumeral || toRomanNumeral(idx + 1);
          const label = chapter?.navLabel || chapter?.title || numeral || `${idx + 1}`;
          const chapterAccent = chapter?.accentColor || '#F5E027';

          return (
            <button
              key={chapter?.id || `nav-ch-${idx}`}
              type="button"
              onClick={() => onSelectChapter?.(idx)}
              aria-current={isActive ? 'step' : undefined}
              style={isActive ? { color: chapterAccent } : undefined}
              className={cn(
                'group relative h-full inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap',
                'font-ui text-[10px] tracking-[0.16em] uppercase transition-colors duration-200 cursor-pointer select-none',
                'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]',
                isDense ? 'px-2' : 'px-2.5 lg:px-3',
                !isActive && 'text-[#F5F3EE]/40 hover:text-[#F5F3EE]/80'
              )}
            >
              {showRomanNumerals && numeral ? <span>{numeral}</span> : null}
              <span>{label}</span>

              <span
                aria-hidden="true"
                style={{ backgroundColor: chapterAccent }}
                className={cn(
                  'absolute bottom-0 left-2 right-2 h-[1.5px] transition-all duration-300 origin-center',
                  isActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                )}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default ChapterNavigation;
