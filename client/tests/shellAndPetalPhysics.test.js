import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

describe('Global Shell, Preloader & Persistent PetalCanvas Verification', () => {
  let vite;
  let defaultExpMod;
  let headerMod;
  let preloaderMod;
  let globalStageMod;
  let chapterStageMod;
  let endCardMod;
  let transitionMod;
  let allLooksMod;
  let heroBandsMod;
  let bottomHintMod;
  let controllerMod;
  let calloutLayerMod;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });

    defaultExpMod = await vite.ssrLoadModule('/src/data/defaultExperience.js');
    headerMod = await vite.ssrLoadModule('/src/features/experience/components/PersistentHeader.jsx');
    preloaderMod = await vite.ssrLoadModule('/src/features/experience/components/PreloaderScreen.jsx');
    globalStageMod = await vite.ssrLoadModule('/src/features/experience/components/GlobalStage.jsx');
    chapterStageMod = await vite.ssrLoadModule('/src/features/experience/components/ChapterStage.jsx');
    endCardMod = await vite.ssrLoadModule('/src/features/experience/components/EndCardStage.jsx');
    transitionMod = await vite.ssrLoadModule('/src/features/experience/components/TransitionDirector.jsx');
    allLooksMod = await vite.ssrLoadModule('/src/features/experience/components/AllLooksOverlay.jsx');
    heroBandsMod = await vite.ssrLoadModule('/src/features/experience/components/HeroAccordionBands.jsx');
    bottomHintMod = await vite.ssrLoadModule('/src/features/experience/components/BottomHintBar.jsx');
    controllerMod = await vite.ssrLoadModule('/src/hooks/useExperienceController.js');
    calloutLayerMod = await vite.ssrLoadModule('/src/features/experience/components/SpatialCalloutLayer.jsx');
  });

  after(async () => {
    if (vite) {
      await vite.close();
    }
  });

  it('renders 48px PersistentHeader with permanently yellow BrandWordmark, per-chapter accent nav, borderless ALL LOOKS, and pill MENU with SVG icon', () => {
    const exp = defaultExpMod.buildDefaultExperience();
    const html = renderToStaticMarkup(
      createElement(headerMod.PersistentHeader, {
        experience: exp,
        activeChapterIndex: 1,
      })
    );

    assert.ok(html.includes('h-[48px]'));
    assert.ok(html.includes('bg-[#080808]'));
    assert.ok(!html.includes('rounded-full transition-all duration-300'));
    assert.ok(html.includes('var(--exp-accent, #F5E027)'));
    assert.ok(html.includes('color:#E898A8') || html.includes('color: #E898A8'));
    assert.ok(html.includes('h-[1.5px]'));
    assert.ok(html.includes('ALL LOOKS'));
    assert.ok(html.includes('MENU'));
    assert.ok(html.includes('rounded-full border'));
    assert.ok(html.includes('<svg'));
  });

  it('renders pure obsidian PreloaderScreen with condensed yellow wordmark and ultra-thin 1px bar', () => {
    const exp = defaultExpMod.HER_EDITORIAL_PRESET;
    const html = renderToStaticMarkup(
      createElement(preloaderMod.PreloaderScreen, {
        experience: exp,
        isVisible: true,
        progress: 64,
      })
    );

    assert.ok(html.includes('bg-[#080808]'));
    assert.ok(!html.includes('radial-gradient'));
    assert.ok(html.includes('w-40'));
    assert.ok(html.includes('h-px'));
    assert.ok(html.includes('HER'));
    assert.ok(html.includes('64%'));
  });

  it('mounts PetalCanvas once inside GlobalStage (standalone & embedded) and removes duplicate PetalCanvas from ChapterStage & EndCardStage', () => {
    const exp = defaultExpMod.buildDefaultExperience();

    const standaloneHtml = renderToStaticMarkup(
      createElement(globalStageMod.GlobalStage, {
        experience: exp,
        chapters: exp.chapters,
        stage: 'chapter',
        activeChapterIndex: 1,
        embedded: false,
      })
    );
    assert.ok(standaloneHtml.includes('mt-[48px]'));
    assert.ok(standaloneHtml.includes('h-[calc(100vh-48px)]'));
    assert.equal(standaloneHtml.match(/data-testid="petal-canvas"/g)?.length, 1);
    assert.ok(standaloneHtml.includes('fixed top-[48px]'));

    const embeddedHtml = renderToStaticMarkup(
      createElement(globalStageMod.GlobalStage, {
        experience: exp,
        chapters: exp.chapters,
        stage: 'ending',
        embedded: true,
      })
    );
    assert.ok(embeddedHtml.includes('h-[calc(100%-48px)]'));
    assert.equal(embeddedHtml.match(/data-testid="petal-canvas"/g)?.length, 1);
    assert.ok(embeddedHtml.includes('absolute inset-0'));

    const chHtml = renderToStaticMarkup(
      createElement(chapterStageMod.ChapterStage, {
        experience: exp,
        chapters: exp.chapters,
        chapter: exp.chapters[0],
        chapterIndex: 0,
      })
    );
    assert.equal(chHtml.includes('data-testid="petal-canvas"'), false);

    const endHtml = renderToStaticMarkup(
      createElement(endCardMod.EndCardStage, {
        experience: exp,
        chapters: exp.chapters,
      })
    );
    assert.equal(endHtml.includes('data-testid="petal-canvas"'), false);
  });

  it('uses 48px top offsets on TransitionDirector and AllLooksOverlay', () => {
    const exp = defaultExpMod.buildDefaultExperience();

    const transitionHtml = renderToStaticMarkup(
      createElement(transitionMod.TransitionDirector, {
        transition: {
          id: 1,
          type: 'crossfade',
          fromStage: 'hero',
          toStage: 'chapter',
          toChapter: exp.chapters[0],
        },
        experience: exp,
        chapters: exp.chapters,
      })
    );
    assert.ok(transitionHtml.includes('top-[48px]'));

    const allLooksHtml = renderToStaticMarkup(
      createElement(allLooksMod.AllLooksOverlay, {
        isOpen: true,
        experience: exp,
        chapters: exp.chapters,
      })
    );
    assert.ok(allLooksHtml.includes('pt-[48px]'));
  });

  it('renders HeroAccordionBands with zero-gap bands, right-offset yellow display typography, and 3-column centered BottomHintBar', () => {
    const exp = defaultExpMod.HER_EDITORIAL_PRESET;

    const heroHtml = renderToStaticMarkup(
      createElement(heroBandsMod.HeroAccordionBands, {
        experience: exp,
        chapters: exp.chapters,
      })
    );
    assert.ok(heroHtml.includes('gap-0'));
    assert.ok(heroHtml.includes('sm:left-[55%]'));
    assert.ok(heroHtml.includes('text-[clamp(4.2rem,15vw,13.5rem)]'));
    assert.ok(heroHtml.includes('leading-[0.80]'));
    assert.ok(heroHtml.includes('drop-shadow-[0_2px_12px_rgba(0,0,0,0.22)]'));
    assert.ok(heroHtml.includes('data-testid="hero-bottom-hint-bar"'));
    assert.ok(heroHtml.includes('grid-cols-[1fr_auto_1fr]'));
    assert.ok(heroHtml.includes('01 — 05'));

    const centeredExp = {
      ...exp,
      hero: { ...exp.hero, displayTitleAlign: 'center' },
    };
    const centeredHtml = renderToStaticMarkup(
      createElement(heroBandsMod.HeroAccordionBands, {
        experience: centeredExp,
        chapters: centeredExp.chapters,
      })
    );
    assert.equal(centeredHtml.includes('sm:left-[55%]'), false);
    assert.ok(centeredHtml.includes('inset-x-6 text-center'));

    const hintHtml = renderToStaticMarkup(
      createElement(bottomHintMod.BottomHintBar, {
        hintText: 'SCROLL TO BEGIN',
        subtitleText: 'IV · TIDE',
        totalChapters: 5,
      })
    );
    assert.ok(hintHtml.includes('h-[34px]'));
    assert.ok(hintHtml.includes('IV · TIDE'));
    assert.ok(hintHtml.includes('SCROLL TO BEGIN'));
    assert.ok(hintHtml.includes('01 — 05'));
    assert.ok(hintHtml.includes('<svg'));
    assert.equal(typeof controllerMod.useExperienceController, 'function');
  });

  it('renders ChapterStage letterbox split, solid ChapterHud with microSpecs, Chapter III bottom-center overlay with right-shifted caption, and SpatialCalloutLayer modes', () => {
    const exp = defaultExpMod.HER_EDITORIAL_PRESET;

    // Chapter I: normal letterbox + microSpecs + no gallery badge when gallery empty
    const ch1Html = renderToStaticMarkup(
      createElement(chapterStageMod.ChapterStage, {
        experience: exp,
        chapters: exp.chapters,
        chapter: exp.chapters[0],
        chapterIndex: 0,
      })
    );
    assert.ok(ch1Html.includes('data-testid="chapter-media-stage"'));
    assert.ok(ch1Html.includes('data-testid="chapter-hud"'));
    assert.ok(ch1Html.includes('IVORY ORGANZA · SUNRISE LIGHT · JASMINE'));
    assert.ok(ch1Html.includes('font-serif-editorial text-3xl sm:text-[38px]'));
    assert.ok(ch1Html.includes('bg-white/[0.12]'));
    assert.equal(ch1Html.includes('GALLERY ('), false);
    assert.equal(ch1Html.includes('lg:col-start-2 lg:col-span-2 lg:items-end lg:text-right'), false);

    // Chapter III: bottom-center overlay + right-shifted caption + gallery badge
    const ch3WithGallery = {
      ...exp.chapters[2],
      gallery: [
        {
          id: 'gal-test-1',
          kind: 'image',
          format: 'jpg',
          url: 'https://res.cloudinary.com/demo/image/upload/v1/gal-1.jpg',
          alt: 'Look III companion I',
        },
        {
          id: 'gal-test-2',
          kind: 'image',
          format: 'jpg',
          url: 'https://res.cloudinary.com/demo/image/upload/v1/gal-2.jpg',
          alt: 'Look III companion II',
        },
      ],
    };
    const ch3Html = renderToStaticMarkup(
      createElement(chapterStageMod.ChapterStage, {
        experience: exp,
        chapters: exp.chapters,
        chapter: ch3WithGallery,
        chapterIndex: 2,
      })
    );
    assert.ok(ch3Html.includes('data-testid="chapter-display-overlay"'));
    assert.ok(ch3Html.includes('translate-y-[10%]'));
    assert.ok(ch3Html.includes('leading-[0.76]'));
    assert.ok(ch3Html.includes('lg:col-start-2 lg:col-span-2 lg:items-end lg:text-right'));
    assert.ok(ch3Html.includes('GALLERY (2)'));

    // SpatialCalloutLayer simultaneous & timed modes with refined pill styling
    const simHtml = renderToStaticMarkup(
      createElement(calloutLayerMod.SpatialCalloutLayer, {
        callouts: exp.chapters[1].callouts,
        calloutMode: 'simultaneous',
        enabled: true,
      })
    );
    assert.equal(simHtml.match(/data-spatial-callout/g)?.length, 3);
    assert.ok(simHtml.includes('w-[22px]'));
    assert.ok(simHtml.includes('bg-[#0A0A0C]/75'));

    const timedHtml = renderToStaticMarkup(
      createElement(calloutLayerMod.SpatialCalloutLayer, {
        callouts: exp.chapters[1].callouts,
        calloutMode: 'timed',
        currentTime: 3.5,
        enabled: true,
      })
    );
    assert.equal(timedHtml.match(/data-spatial-callout/g)?.length, 1);
    assert.ok(timedHtml.includes('Rose Drift'));

    // Sequential mode starts hidden during the 1.2s initial delay
    const seqInitialHtml = renderToStaticMarkup(
      createElement(calloutLayerMod.SpatialCalloutLayer, {
        callouts: exp.chapters[1].callouts,
        calloutMode: 'sequential',
        enabled: true,
      })
    );
    assert.equal(seqInitialHtml, '');
  });

  it('renders upgraded TransitionDirector (z-[40], clean smash-cut, slice-wipe canvases, band-docking) and split-screen EndCardStage with 5-card revisit strip', () => {
    const exp = defaultExpMod.HER_EDITORIAL_PRESET;

    // TransitionDirector: smash-cut without white flash or duplicate smashLabel
    const smashHtml = renderToStaticMarkup(
      createElement(transitionMod.TransitionDirector, {
        transition: {
          id: 10,
          type: 'smash-cut',
          fromStage: 'chapter',
          fromChapter: exp.chapters[1],
          toStage: 'chapter',
          toChapter: exp.chapters[2],
        },
        chapters: exp.chapters,
      })
    );
    assert.ok(smashHtml.includes('z-[40]'));
    assert.equal(smashHtml.includes('TIMELESS'), false);
    assert.equal(smashHtml.includes('bg-[#F5F3EE]'), false);

    // TransitionDirector: slice-wipe renders 5 slices with live-frame canvases
    const sliceHtml = renderToStaticMarkup(
      createElement(transitionMod.TransitionDirector, {
        transition: {
          id: 11,
          type: 'slice-wipe',
          fromStage: 'chapter',
          fromChapter: exp.chapters[3],
          toStage: 'chapter',
          toChapter: exp.chapters[4],
        },
        chapters: exp.chapters,
      })
    );
    assert.equal(sliceHtml.match(/<canvas/g)?.length, 5);
    assert.ok(sliceHtml.includes('height:20.2%'));

    // TransitionDirector: band-docking renders 5 flush staircase bands
    const dockHtml = renderToStaticMarkup(
      createElement(transitionMod.TransitionDirector, {
        transition: {
          id: 12,
          type: 'band-docking',
          fromStage: 'chapter',
          fromChapter: exp.chapters[4],
          toStage: 'ending',
        },
        chapters: exp.chapters,
      })
    );
    assert.ok(dockHtml.includes('gap-0'));
    assert.equal(dockHtml.match(/relative flex-1 min-h-0 overflow-hidden bg-\[#0D0D0F\]/g)?.length, 5);

    // EndCardStage: docking transition hides real dock target until handoff
    const endDockingHtml = renderToStaticMarkup(
      createElement(endCardMod.EndCardStage, {
        experience: exp,
        chapters: exp.chapters,
        isDockingTransition: true,
      })
    );
    assert.ok(endDockingHtml.includes('data-endcard-dock-target'));
    assert.ok(endDockingHtml.includes('opacity:0'));

    // EndCardStage: settled render shows 2-line headline, Play triangle CTA, 5-card revisit strip, and back link
    const endHtml = renderToStaticMarkup(
      createElement(endCardMod.EndCardStage, {
        experience: exp,
        chapters: exp.chapters,
        isDockingTransition: false,
      })
    );
    assert.ok(endHtml.includes('Five looks.'));
    assert.ok(endHtml.includes('One '));
    assert.ok(endHtml.includes('her.'));
    assert.ok(endHtml.includes('<polygon points="0,0 10,6 0,12"'));
    assert.ok(endHtml.includes('REVISIT A LOOK'));
    assert.equal(endHtml.match(/data-end-revisit-card/g)?.length, 5);
    assert.ok(endHtml.includes('aspect-[16/10]'));
    assert.ok(endHtml.includes('Back to Start'));
  });
});
