import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_EXPERIENCE } from '../../data/defaultExperience.js';
import { useAssetPreloader } from '../../hooks/useAssetPreloader.js';
import { useAudioPlayer } from '../../hooks/useAudioPlayer.js';
import { useExperienceController } from '../../hooks/useExperienceController.js';
import { AllLooksOverlay } from './components/AllLooksOverlay.jsx';
import { GlobalStage } from './components/GlobalStage.jsx';
import { MenuDrawer } from './components/MenuDrawer.jsx';
import { PersistentHeader } from './components/PersistentHeader.jsx';
import { PreloaderScreen } from './components/PreloaderScreen.jsx';
import { resolveThemeSettings } from './experienceUtils.js';

export function ExperienceViewer({
  experience: propExperience,
  assetRegistry: propAssetRegistry,
  embedded = false,
  compactViewport = false,
}) {
  const experience = useMemo(
    () => propExperience || DEFAULT_EXPERIENCE,
    [propExperience]
  );

  const assetRegistry = useMemo(
    () => propAssetRegistry || {},
    [propAssetRegistry]
  );

  const chapters = useMemo(
    () => (Array.isArray(experience?.chapters) ? experience.chapters : []),
    [experience]
  );

  const heroEnterRef = useRef(null);

  const handleHeroEnterViaBands = useCallback((targetIndex) => {
    if (typeof heroEnterRef.current === 'function') {
      return heroEnterRef.current(targetIndex);
    }
    return false;
  }, []);

  const {
    stage,
    activeChapterIndex,
    activeTransition,
    isTransitioning,
    goToHero,
    goToChapter,
    goToEnding,
    goToNext,
    goToPrev,
    replayStory,
    handleTransitionMidpoint,
    handleTransitionComplete,
  } = useExperienceController({
    experience,
    chapters,
    onHeroEnter: handleHeroEnterViaBands,
  });

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAllLooksOpen, setIsAllLooksOpen] = useState(false);
  const [showPreloader, setShowPreloader] = useState(
    () => experience?.preloader?.enabled !== false
  );

  const { progress, isReady, restart } = useAssetPreloader(experience, {
    assetRegistry,
    enabled: experience?.preloader?.enabled !== false,
  });

  const audioState = useAudioPlayer(experience?.audio, assetRegistry);

  const activeChapter =
    stage === 'chapter' &&
    Number.isInteger(activeChapterIndex) &&
    activeChapterIndex >= 0 &&
    activeChapterIndex < chapters.length
      ? chapters[activeChapterIndex]
      : null;

  const themeSettings = useMemo(
    () => resolveThemeSettings(experience, activeChapter),
    [experience, activeChapter]
  );

  const handleSelectHero = useCallback(() => {
    setIsAllLooksOpen(false);
    setIsMenuOpen(false);
    goToHero();
  }, [goToHero]);

  const handleHeroBandEnter = useCallback(
    (nextIndex) => {
      goToChapter(nextIndex, { alreadySwapped: true });
    },
    [goToChapter]
  );

  const handleSelectChapter = useCallback(
    (nextIndex) => {
      if (nextIndex === null) {
        goToHero();
        return;
      }
      if (stage === 'hero' && handleHeroEnterViaBands(nextIndex)) {
        return;
      }
      goToChapter(nextIndex);
    },
    [goToChapter, goToHero, handleHeroEnterViaBands, stage]
  );

  const handleToggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const handleToggleAllLooks = useCallback(() => {
    setIsAllLooksOpen((prev) => {
      const next = !prev;
      if (next) {
        setIsMenuOpen(false);
      }
      return next;
    });
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIsMenuOpen(false);
    setIsAllLooksOpen(false);
    goToHero({ transitionType: 'none' });
    setShowPreloader(true);
    restart();
  }, [goToHero, restart]);

  const handlePreloaderExitComplete = useCallback(() => {
    setShowPreloader(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') {
        return;
      }

      if (event.key === 'Escape') {
        if (isMenuOpen || isAllLooksOpen) {
          event.preventDefault();
          setIsMenuOpen(false);
          setIsAllLooksOpen(false);
        }
        return;
      }

      if (
        isMenuOpen ||
        isAllLooksOpen ||
        showPreloader ||
        isTransitioning ||
        chapters.length === 0
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goToNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goToPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    chapters.length,
    goToNext,
    goToPrev,
    isAllLooksOpen,
    isMenuOpen,
    isTransitioning,
    showPreloader,
  ]);

  return (
    <div
      style={{
        ...themeSettings.cssVariables,
        backgroundColor: 'var(--exp-bg, #080808)',
        color: 'var(--exp-text-primary, #F5F3EE)',
        ...(embedded ? { transform: 'translateZ(0)' } : {}),
      }}
      className={[
        'relative w-full overflow-hidden',
        embedded ? 'h-full' : 'min-h-screen',
      ].join(' ')}
    >
      <PersistentHeader
        experience={experience}
        activeChapterIndex={activeChapterIndex}
        audioState={audioState}
        compactViewport={compactViewport}
        isMenuOpen={isMenuOpen}
        isAllLooksOpen={isAllLooksOpen}
        onSelectHero={handleSelectHero}
        onSelectChapter={handleSelectChapter}
        onToggleMenu={handleToggleMenu}
        onToggleAllLooks={handleToggleAllLooks}
      />

      <GlobalStage
        experience={experience}
        chapters={chapters}
        stage={stage}
        activeChapterIndex={activeChapterIndex}
        themeSettings={themeSettings}
        assetRegistry={assetRegistry}
        animateHeroEntrance={!showPreloader}
        overlaysOpen={isMenuOpen || isAllLooksOpen || showPreloader}
        embedded={embedded}
        compactViewport={compactViewport}
        activeTransition={activeTransition}
        heroEnterRef={heroEnterRef}
        onTransitionMidpoint={handleTransitionMidpoint}
        onTransitionComplete={handleTransitionComplete}
        onHeroBandEnter={handleHeroBandEnter}
        onSelectChapter={handleSelectChapter}
        onNextChapter={goToNext}
        onPrevChapter={goToPrev}
        onSelectHero={handleSelectHero}
        onReplay={replayStory}
        onOpenAllLooks={() => setIsAllLooksOpen(true)}
      >
        <AllLooksOverlay
          isOpen={isAllLooksOpen}
          experience={experience}
          chapters={chapters}
          activeChapterIndex={activeChapterIndex}
          assetRegistry={assetRegistry}
          onClose={() => setIsAllLooksOpen(false)}
          onSelectChapter={handleSelectChapter}
        />
      </GlobalStage>

      <MenuDrawer
        isOpen={isMenuOpen}
        experience={experience}
        chapters={chapters}
        activeChapterIndex={activeChapterIndex}
        audioState={audioState}
        onClose={() => setIsMenuOpen(false)}
        onSelectHero={handleSelectHero}
        onSelectChapter={handleSelectChapter}
        onSelectEnding={() => goToEnding()}
        onOpenAllLooks={() => setIsAllLooksOpen(true)}
        onReplayIntro={handleReplayIntro}
      />

      {showPreloader ? (
        <PreloaderScreen
          experience={experience}
          isVisible={!isReady}
          progress={progress}
          onExitComplete={handlePreloaderExitComplete}
        />
      ) : null}
    </div>
  );
}

export default ExperienceViewer;
