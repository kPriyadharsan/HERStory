import { useCallback, useRef, useState } from 'react';
import { CHAPTER_TRANSITIONS } from '../features/experience/experienceSchema.js';
import { prefersReducedMotion } from '../utils/gsapConfig.js';

function sanitizeChapterTransition(type, fallbackIndex = 0) {
  if (!type || type === 'band-docking' || type === 'expanding-band') {
    return CHAPTER_TRANSITIONS[fallbackIndex % 5] || 'crossfade';
  }
  return type;
}

/**
 * Pure transition resolver connecting stage navigation to configured chapter presets.
 */
export function resolveNavigationTransition({
  fromStage,
  fromChapterIndex = null,
  toStage,
  toChapterIndex = null,
  chapters = [],
  cinematicTransitionsEnabled = true,
  overrideTransition = null,
}) {
  if (fromStage === toStage) {
    if (fromStage !== 'chapter' || fromChapterIndex === toChapterIndex) {
      return null;
    }
  }

  if (!cinematicTransitionsEnabled) {
    return 'none';
  }

  if (overrideTransition) {
    return overrideTransition;
  }

  if (toStage === 'ending') {
    return fromStage === 'chapter' ? 'band-docking' : 'crossfade';
  }

  if (fromStage === 'hero' && toStage === 'chapter') {
    return 'crossfade';
  }

  if (fromStage === 'chapter' && toStage === 'chapter') {
    const isForward =
      Number.isInteger(fromChapterIndex) &&
      Number.isInteger(toChapterIndex) &&
      toChapterIndex === fromChapterIndex + 1;

    const isBackward =
      Number.isInteger(fromChapterIndex) &&
      Number.isInteger(toChapterIndex) &&
      toChapterIndex === fromChapterIndex - 1;

    if (isForward) {
      return sanitizeChapterTransition(
        chapters[fromChapterIndex]?.transitionType,
        fromChapterIndex
      );
    }

    if (isBackward) {
      return sanitizeChapterTransition(
        chapters[toChapterIndex]?.transitionType,
        toChapterIndex
      );
    }

    return 'crossfade';
  }

  return 'crossfade';
}

export function useExperienceController({ experience, chapters = [], onHeroEnter = null }) {
  const [viewState, setViewState] = useState({
    stage: 'hero',
    chapterIndex: null,
  });
  const [activeTransition, setActiveTransition] = useState(null);

  const viewStateRef = useRef(viewState);
  viewStateRef.current = viewState;

  const onHeroEnterRef = useRef(onHeroEnter);
  onHeroEnterRef.current = onHeroEnter;

  const isTransitioningRef = useRef(false);
  const transitionIdRef = useRef(0);

  const cinematicTransitionsEnabled =
    experience?.effects?.cinematicTransitions !== false;

  const commitTarget = useCallback(
    (targetStage, targetChapterIndex) => {
      const nextChapterIndex =
        targetStage === 'chapter' &&
        Number.isInteger(targetChapterIndex) &&
        targetChapterIndex >= 0 &&
        targetChapterIndex < chapters.length
          ? targetChapterIndex
          : null;

      const nextState = {
        stage: targetStage,
        chapterIndex: nextChapterIndex,
      };
      viewStateRef.current = nextState;
      setViewState(nextState);
    },
    [chapters.length]
  );

  const navigateTo = useCallback(
    ({
      stage: toStage,
      chapterIndex: toChapterIndex = null,
      transitionType: overrideTransition = null,
      alreadySwapped = false,
    }) => {
      if (isTransitioningRef.current) {
        return false;
      }

      const current = viewStateRef.current;

      if (toStage === 'chapter') {
        if (
          !Number.isInteger(toChapterIndex) ||
          toChapterIndex < 0 ||
          toChapterIndex >= chapters.length
        ) {
          return false;
        }
      }

      const resolvedType = resolveNavigationTransition({
        fromStage: current.stage,
        fromChapterIndex: current.chapterIndex,
        toStage,
        toChapterIndex,
        chapters,
        cinematicTransitionsEnabled,
        overrideTransition,
      });

      if (resolvedType === null) {
        return false;
      }

      if (alreadySwapped || resolvedType === 'none' || prefersReducedMotion()) {
        commitTarget(toStage, toChapterIndex);
        return true;
      }

      isTransitioningRef.current = true;
      transitionIdRef.current += 1;

      const fromChapter =
        current.stage === 'chapter' && Number.isInteger(current.chapterIndex)
          ? chapters[current.chapterIndex] || null
          : null;
      const toChapter =
        toStage === 'chapter' && Number.isInteger(toChapterIndex)
          ? chapters[toChapterIndex] || null
          : null;

      setActiveTransition({
        id: transitionIdRef.current,
        type: resolvedType,
        fromStage: current.stage,
        fromChapterIndex: current.chapterIndex,
        fromChapter,
        toStage,
        toChapterIndex,
        toChapter,
      });

      return true;
    },
    [chapters, cinematicTransitionsEnabled, commitTarget]
  );

  const handleTransitionMidpoint = useCallback(() => {
    setActiveTransition((current) => {
      if (current) {
        commitTarget(current.toStage, current.toChapterIndex);
      }
      return current;
    });
  }, [commitTarget]);

  const handleTransitionComplete = useCallback(() => {
    isTransitioningRef.current = false;
    setActiveTransition(null);
  }, []);

  const goToHero = useCallback(
    (opts = {}) => navigateTo({ stage: 'hero', chapterIndex: null, ...opts }),
    [navigateTo]
  );

  const goToChapter = useCallback(
    (index, opts = {}) => navigateTo({ stage: 'chapter', chapterIndex: index, ...opts }),
    [navigateTo]
  );

  const goToEnding = useCallback(
    (opts = {}) => navigateTo({ stage: 'ending', chapterIndex: null, ...opts }),
    [navigateTo]
  );

  const goToNext = useCallback(() => {
    const current = viewStateRef.current;
    if (chapters.length === 0) return false;

    if (current.stage === 'hero') {
      if (typeof onHeroEnterRef.current === 'function' && onHeroEnterRef.current()) {
        return true;
      }
      return navigateTo({ stage: 'chapter', chapterIndex: 0 });
    }
    if (current.stage === 'chapter') {
      const idx = current.chapterIndex ?? 0;
      if (idx < chapters.length - 1) {
        return navigateTo({ stage: 'chapter', chapterIndex: idx + 1 });
      }
      return navigateTo({ stage: 'ending', chapterIndex: null });
    }
    return false;
  }, [chapters.length, navigateTo]);

  const goToPrev = useCallback(() => {
    const current = viewStateRef.current;
    if (current.stage === 'ending') {
      if (chapters.length > 0) {
        return navigateTo({
          stage: 'chapter',
          chapterIndex: chapters.length - 1,
          transitionType: 'crossfade',
        });
      }
      return navigateTo({ stage: 'hero', chapterIndex: null });
    }
    if (current.stage === 'chapter') {
      const idx = current.chapterIndex ?? 0;
      if (idx > 0) {
        return navigateTo({ stage: 'chapter', chapterIndex: idx - 1 });
      }
      return navigateTo({ stage: 'hero', chapterIndex: null });
    }
    return false;
  }, [chapters.length, navigateTo]);

  const replayStory = useCallback(() => {
    if (chapters.length > 0) {
      return navigateTo({
        stage: 'chapter',
        chapterIndex: 0,
        transitionType: 'crossfade',
      });
    }
    return navigateTo({ stage: 'hero', chapterIndex: null });
  }, [chapters.length, navigateTo]);

  return {
    stage: viewState.stage,
    activeChapterIndex: viewState.stage === 'chapter' ? viewState.chapterIndex : null,
    activeTransition,
    isTransitioning: Boolean(activeTransition),
    isTransitioningRef,
    navigateTo,
    goToHero,
    goToChapter,
    goToEnding,
    goToNext,
    goToPrev,
    replayStory,
    handleTransitionMidpoint,
    handleTransitionComplete,
  };
}

export default useExperienceController;
