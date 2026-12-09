import { useEffect, useMemo, useState } from 'react';
import { resolveEffectSettings } from '../experienceUtils.js';
import { ChapterStage } from './ChapterStage.jsx';
import { EndCardStage } from './EndCardStage.jsx';
import { HeroAccordionBands } from './HeroAccordionBands.jsx';
import { PetalCanvas } from './PetalCanvas.jsx';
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
  heroEnterRef = null,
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
  const [isHeroExiting, setIsHeroExiting] = useState(false);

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

  useEffect(() => {
    if (resolvedStage !== 'hero') {
      setIsHeroExiting(false);
    }
  }, [resolvedStage]);

  const activeChapter =
    resolvedStage === 'chapter' && hasValidChapter
      ? chapters[activeChapterIndex]
      : null;

  const petalConfig = useMemo(() => {
    const effectsConfig = experience?.effects || {};
    const masterEnabled =
      effectsConfig.floatingPetals !== false &&
      effectsConfig.particleEffects !== false &&
      effectsConfig.petalStyle !== 'none';
    const baseStyle = effectsConfig.petalStyle || 'rose';

    const targetStage = activeTransition?.toStage || resolvedStage;
    const targetChapter =
      targetStage === 'chapter'
        ? activeTransition?.toStage === 'chapter'
          ? activeTransition.toChapter
          : activeChapter
        : null;

    if (!masterEnabled) {
      return {
        enabled: false,
        count: 0,
        windX: -0.4,
        windY: 0.6,
        speed: 0.8,
        style: 'none',
        color: null,
        opacity: 0.78,
        blur: 0,
      };
    }

    if (targetStage === 'hero') {
      const heroTransitioningOut = isHeroExiting || activeTransition?.fromStage === 'hero';
      return {
        enabled: true,
        count: heroTransitioningOut ? 14 : 0,
        windX: -0.5,
        windY: 0.7,
        speed: 0.9,
        style: baseStyle,
        color: null,
        opacity: 0.78,
        blur: 0,
      };
    }

    if (targetStage === 'ending') {
      return {
        enabled: true,
        count: 16,
        windX: -0.4,
        windY: 0.55,
        speed: 0.85,
        style: baseStyle,
        color: null,
        opacity: 0.65,
        blur: 0,
      };
    }

    if (targetChapter) {
      const resolvedEffects = resolveEffectSettings(experience, targetChapter);
      const explicitColor =
        targetChapter.particles?.color ||
        targetChapter.petals?.color ||
        (experience?.theme?.petalColor && experience.theme.petalColor !== '#F5E027'
          ? experience.theme.petalColor
          : null);

      return {
        enabled: resolvedEffects.particles.enabled,
        count: resolvedEffects.particles.count,
        windX: resolvedEffects.petals.windX,
        windY: resolvedEffects.petals.windY,
        speed: resolvedEffects.particles.speed,
        style: resolvedEffects.particles.style,
        color: explicitColor,
        opacity: resolvedEffects.particles.opacity,
        blur: resolvedEffects.particles.blur,
      };
    }

    return {
      enabled: true,
      count: 0,
      windX: -0.5,
      windY: 0.7,
      speed: 0.9,
      style: baseStyle,
      color: null,
      opacity: 0.78,
      blur: 0,
    };
  }, [activeChapter, activeTransition, experience, isHeroExiting, resolvedStage]);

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
        'relative mt-[48px] w-full overflow-hidden select-none',
        embedded ? 'h-[calc(100%-48px)]' : 'h-[calc(100vh-48px)]',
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
          heroEnterRef={heroEnterRef}
          onEnterChapter={onHeroBandEnter || onSelectChapter}
          onOpenAllLooks={onOpenAllLooks}
          onExitingChange={setIsHeroExiting}
        />
      ) : resolvedStage === 'ending' ? (
        <EndCardStage
          experience={experience}
          chapters={chapters}
          assetRegistry={assetRegistry}
          isDockingTransition={activeTransition?.type === 'band-docking'}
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

      <PetalCanvas
        {...petalConfig}
        className={
          embedded
            ? 'absolute inset-0 w-full h-full z-[35]'
            : 'fixed top-[48px] inset-x-0 bottom-0 w-full h-[calc(100vh-48px)] z-[35]'
        }
      />

      {children}
    </main>
  );
}

export default GlobalStage;
