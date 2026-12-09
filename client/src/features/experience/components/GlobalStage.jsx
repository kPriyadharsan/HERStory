import { useEffect } from 'react';
import { ChapterStage } from './ChapterStage.jsx';
import { HeroAccordionBands } from './HeroAccordionBands.jsx';

export function GlobalStage({
  experience,
  chapters = [],
  activeChapterIndex = null,
  themeSettings,
  assetRegistry = {},
  animateHeroEntrance = true,
  overlaysOpen = false,
  onSelectChapter,
  onSelectHero,
  onOpenAllLooks,
  children,
}) {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflowX = document.documentElement.style.overflowX;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflowX = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflowX = previousHtmlOverflowX;
    };
  }, []);

  const hasValidChapter =
    Number.isInteger(activeChapterIndex) &&
    activeChapterIndex >= 0 &&
    activeChapterIndex < chapters.length;

  const activeChapter = hasValidChapter ? chapters[activeChapterIndex] : null;
  const cssVars = themeSettings?.cssVariables || {};

  return (
    <main
      style={{
        ...cssVars,
        backgroundColor: 'var(--exp-bg, #080808)',
        color: 'var(--exp-text-primary, #F5F3EE)',
      }}
      className="relative h-[calc(100vh-52px)] mt-[52px] w-full overflow-hidden select-none"
    >
      {!activeChapter ? (
        <HeroAccordionBands
          experience={experience}
          chapters={chapters}
          assetRegistry={assetRegistry}
          animateEntrance={animateHeroEntrance}
          overlaysOpen={overlaysOpen}
          onEnterChapter={onSelectChapter}
          onOpenAllLooks={onOpenAllLooks}
        />
      ) : (
        <ChapterStage
          experience={experience}
          chapters={chapters}
          chapter={activeChapter}
          chapterIndex={activeChapterIndex}
          assetRegistry={assetRegistry}
          overlaysOpen={overlaysOpen}
          onSelectChapter={onSelectChapter}
          onSelectHero={onSelectHero || (() => onSelectChapter?.(null))}
        />
      )}

      {children}
    </main>
  );
}
