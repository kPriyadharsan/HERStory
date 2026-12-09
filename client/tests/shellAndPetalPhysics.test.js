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
});
