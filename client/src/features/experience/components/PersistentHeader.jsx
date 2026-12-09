import { cn } from '../../../utils/cn.js';
import { BrandWordmark } from './BrandWordmark.jsx';
import { ChapterNavigation } from './ChapterNavigation.jsx';
import { HeaderActions } from './HeaderActions.jsx';

/**
 * Fixed 48px persistent solid matte obsidian header bar (`z-40`) with
 * BrandWordmark (left), desktop ChapterNavigation (center), and HeaderActions (right).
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
        backgroundColor: 'var(--exp-bg, #080808)',
        color: 'var(--exp-text-primary, #F5F3EE)',
      }}
      className={cn(
        'fixed top-0 left-0 right-0 h-[48px] z-40',
        'bg-[#080808] border-b border-white/[0.08]',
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
