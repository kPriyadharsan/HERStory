import { useEffect } from 'react';
import { ChapterStage } from './ChapterStage.jsx';
import { EndCardStage } from './EndCardStage.jsx';
import { HeroAccordionBands } from './HeroAccordionBands.jsx';
import { TransitionDirector } from './TransitionDirector.jsx';

export function GlobalStage({
  experience,
  chapters = [],
  stage = 'hero',
  activeChapterIndex = null,
  themeSettings,
  assetRegistry = {},
  animateHeroEntrance = true,
  overlaysOpen = false,
  embedded = false,
  compactViewport = false,
  activeTransition = null,
  onTransitionMidpoint,
  onTransitionComplete,
  onHeroBandEnter,
  onSelectChapter,
  onNextChapter,
  onPrevChapter,
  onSelectHero,
  onReplay,
  onOpenAllLooks,
  children,
}) {
  useEffect(() => {
    if (embedded || typeof document === 'undefined') return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflowX = document.documentElement.style.overflowX;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflowX = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflowX = previousHtmlOverflowX;
    };
  }, [embedded]);

  const hasValidChapter =
    Number.isInteger(activeChapterIndex) &&
    activeChapterIndex >= 0 &&
    activeChapterIndex < chapters.length;

  const resolvedStage =
    stage === 'ending'
      ? 'ending'
      : stage === 'chapter' || hasValidChapter
        ? 'chapter'
        : 'hero';

  const activeChapter =
    resolvedStage === 'chapter' && hasValidChapter
      ? chapters[activeChapterIndex]
      : null;

  const cssVars = themeSettings?.cssVariables || {};
  const isTransitioning = Boolean(activeTransition);

  return (
    <main
      style={{
        ...cssVars,
        backgroundColor: 'var(--exp-bg, #080808)',
        color: 'var(--exp-text-primary, #F5F3EE)',
      }}
      className={[
        'relative mt-[52px] w-full overflow-hidden select-none',
        embedded ? 'h-[calc(100%-52px)]' : 'h-[calc(100vh-52px)]',
      ].join(' ')}
    >
      {resolvedStage === 'hero' ? (
        <HeroAccordionBands
          experience={experience}
          chapters={chapters}
          assetRegistry={assetRegistry}
          animateEntrance={animateHeroEntrance}
          overlaysOpen={overlaysOpen || isTransitioning}
          forceTouchMode={compactViewport}
          onEnterChapter={onHeroBandEnter || onSelectChapter}
          onOpenAllLooks={onOpenAllLooks}
        />
      ) : resolvedStage === 'ending' ? (
        <EndCardStage
          experience={experience}
          chapters={chapters}
          assetRegistry={assetRegistry}
          onReplay={onReplay}
          onBackToStart={onSelectHero}
          onSelectChapter={onSelectChapter}
          onOpenAllLooks={onOpenAllLooks}
        />
      ) : activeChapter ? (
        <ChapterStage
          experience={experience}
          chapters={chapters}
          chapter={activeChapter}
          chapterIndex={activeChapterIndex}
          assetRegistry={assetRegistry}
          overlaysOpen={overlaysOpen}
          isTransitioning={isTransitioning}
          onSelectChapter={onSelectChapter}
          onNextChapter={onNextChapter}
          onPrevChapter={onPrevChapter}
          onSelectHero={onSelectHero || (() => onSelectChapter?.(null))}
        />
      ) : null}

      {activeTransition ? (
        <TransitionDirector
          transition={activeTransition}
          experience={experience}
          chapters={chapters}
          assetRegistry={assetRegistry}
          accentColor={themeSettings?.accentColor || '#F5E027'}
          onMidpoint={onTransitionMidpoint}
          onComplete={onTransitionComplete}
        />
      ) : null}

      {children}
    </main>
  );
}

export default GlobalStage;
