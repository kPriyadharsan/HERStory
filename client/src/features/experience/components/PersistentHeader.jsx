import { cn } from '../../../utils/cn.js';
import { BrandWordmark } from './BrandWordmark.jsx';
import { ChapterNavigation } from './ChapterNavigation.jsx';
import { HeaderActions } from './HeaderActions.jsx';

/**
 * Fixed 52px persistent obsidian header bar (`z-40`) with BrandWordmark (left),
 * desktop ChapterNavigation (center), and HeaderActions (right).
 */
export function PersistentHeader({
  experience,
  activeChapterIndex = null,
  audioState = null,
  isMenuOpen = false,
  isAllLooksOpen = false,
  compactViewport = false,
  onSelectHero,
  onSelectChapter,
  onToggleMenu,
  onToggleAllLooks,
  className = '',
}) {
  const navConfig = experience?.navigation || {};
  if (navConfig.enabled === false) {
    return null;
  }

  const chapters =
    navConfig.itemsFromChapters !== false && Array.isArray(experience?.chapters)
      ? experience.chapters
      : [];

  return (
    <header
      style={{
        backgroundColor: 'color-mix(in srgb, var(--exp-surface, #0D0D0F) 95%, transparent)',
        color: 'var(--exp-text-primary, #F5F3EE)',
      }}
      className={cn(
        'fixed top-0 left-0 right-0 h-[52px] z-40',
        'bg-[#0D0D0F]/95 backdrop-blur-md border-b border-white/10',
        className
      )}
    >
      <div
        className={cn(
          'h-full max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-3',
          !compactViewport && 'md:grid md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-4'
        )}
      >
        <BrandWordmark
          label={experience?.brandWordmark || 'OURSTORY'}
          onClick={onSelectHero}
          isActive={activeChapterIndex === null}
        />

        {!compactViewport ? (
          <div className="hidden md:flex min-w-0 justify-center">
            <ChapterNavigation
              chapters={chapters}
              activeChapterIndex={activeChapterIndex}
              showRomanNumerals={navConfig.showRomanNumerals !== false}
              onSelectChapter={onSelectChapter}
            />
          </div>
        ) : null}

        <HeaderActions
          allLooksLabel={navConfig.allLooksLabel || 'ALL LOOKS'}
          menuLabel={navConfig.menuLabel || 'MENU'}
          closeLabel={navConfig.closeLabel || 'CLOSE'}
          soundOnLabel={navConfig.soundOnLabel || 'SOUND ON'}
          soundOffLabel={navConfig.soundOffLabel || 'SOUND OFF'}
          showMenuButton={navConfig.showMenuButton !== false}
          showAudioToggle={navConfig.showAudioToggle !== false}
          compactViewport={compactViewport}
          audioState={audioState}
          isAllLooksOpen={isAllLooksOpen}
          isMenuOpen={isMenuOpen}
          onToggleAllLooks={onToggleAllLooks}
          onToggleMenu={onToggleMenu}
        />
      </div>
    </header>
  );
}

export default PersistentHeader;
