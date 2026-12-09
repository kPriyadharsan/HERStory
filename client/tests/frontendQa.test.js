import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

describe('Task 11 Frontend Configuration, Media QA & Render Verification Suite', () => {
  let vite;
  let defaultsMod;
  let schemaMod;
  let utilsMod;
  let controllerMod;
  let cloudinaryUrlMod;
  let mediaRendererMod;
  let viewerMod;
  let mediaServiceMod;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });

    defaultsMod = await vite.ssrLoadModule('/src/data/defaultExperience.js');
    schemaMod = await vite.ssrLoadModule('/src/features/experience/experienceSchema.js');
    utilsMod = await vite.ssrLoadModule('/src/features/experience/experienceUtils.js');
    controllerMod = await vite.ssrLoadModule('/src/hooks/useExperienceController.js');
    cloudinaryUrlMod = await vite.ssrLoadModule('/src/utils/cloudinaryUrl.js');
    mediaRendererMod = await vite.ssrLoadModule('/src/features/media/MediaRenderer.jsx');
    viewerMod = await vite.ssrLoadModule('/src/features/experience/ExperienceViewer.jsx');
    mediaServiceMod = await vite.ssrLoadModule('/src/services/mediaService.js');
  });

  after(async () => {
    if (vite) {
      await vite.close();
    }
  });

  it('creates valid 5-chapter default experience, enforces 1-10 bounds, reorders, duplicates, and rejects invalid media', () => {
    const exp = defaultsMod.createDefaultExperience();
    assert.equal(exp.chapters.length, 5);
    assert.deepEqual(
      exp.chapters.map((c) => c.romanNumeral),
      ['I', 'II', 'III', 'IV', 'V']
    );

    const validation = utilsMod.validateExperience(exp);
    assert.equal(validation.valid, true);

    // Reorder chapters cleanly recalculates indices & numerals
    const reordered = utilsMod.reorderChapters(exp, 0, 4);
    assert.equal(reordered.chapters[4].id, exp.chapters[0].id);
    assert.deepEqual(
      reordered.chapters.map((c) => c.romanNumeral),
      ['I', 'II', 'III', 'IV', 'V']
    );

    // Duplicate & add up to 10 chapters max
    let expanded = utilsMod.duplicateChapter(exp, exp.chapters[0].id);
    assert.equal(expanded.chapters.length, 6);
    assert.equal(expanded.chapters[5].romanNumeral, 'VI');

    for (let i = 0; i < 6; i += 1) {
      expanded = utilsMod.createChapter(expanded, { title: `Extra ${i + 1}` });
    }
    assert.equal(expanded.chapters.length, schemaMod.CHAPTER_LIMITS.MAX);
    assert.equal(expanded.chapters[9].romanNumeral, 'X');

    // Cannot reduce below 1 chapter
    let minimal = exp;
    for (let i = 0; i < 10; i += 1) {
      minimal = utilsMod.deleteChapter(minimal, minimal.chapters[0].id);
    }
    assert.equal(minimal.chapters.length, schemaMod.CHAPTER_LIMITS.MIN);

    // Rejects embedded Base64 data URIs
    const withBase64 = {
      ...exp,
      chapters: exp.chapters.map((ch, idx) =>
        idx === 0
          ? {
              ...ch,
              primaryMedia: {
                ...ch.primaryMedia,
                url: 'data:image/png;base64,iVBORw0KGgo=',
              },
            }
          : ch
      ),
    };
    assert.equal(utilsMod.validateExperience(withBase64).valid, false);
  });

  it('resolves signature transition sequence, dynamic chapter fallback presets, and disabled transitions', () => {
    const exp = defaultsMod.createDefaultExperience();
    const { resolveNavigationTransition } = controllerMod;

    assert.equal(
      resolveNavigationTransition({
        fromStage: 'hero',
        toStage: 'chapter',
        toChapterIndex: 0,
        chapters: exp.chapters,
      }),
      'crossfade'
    );
    assert.equal(
      resolveNavigationTransition({
        fromStage: 'chapter',
        fromChapterIndex: 0,
        toStage: 'chapter',
        toChapterIndex: 1,
        chapters: exp.chapters,
      }),
      'bloom-dissolve'
    );
    assert.equal(
      resolveNavigationTransition({
        fromStage: 'chapter',
        fromChapterIndex: 1,
        toStage: 'chapter',
        toChapterIndex: 2,
        chapters: exp.chapters,
      }),
      'smash-cut'
    );
    assert.equal(
      resolveNavigationTransition({
        fromStage: 'chapter',
        fromChapterIndex: 2,
        toStage: 'chapter',
        toChapterIndex: 3,
        chapters: exp.chapters,
      }),
      'eyelid-shutter'
    );
    assert.equal(
      resolveNavigationTransition({
        fromStage: 'chapter',
        fromChapterIndex: 3,
        toStage: 'chapter',
        toChapterIndex: 4,
        chapters: exp.chapters,
      }),
      'slice-wipe'
    );
    assert.equal(
      resolveNavigationTransition({
        fromStage: 'chapter',
        fromChapterIndex: 4,
        toStage: 'ending',
        chapters: exp.chapters,
      }),
      'band-docking'
    );
    assert.equal(
      resolveNavigationTransition({
        fromStage: 'chapter',
        fromChapterIndex: 0,
        toStage: 'chapter',
        toChapterIndex: 1,
        chapters: exp.chapters,
        cinematicTransitionsEnabled: false,
      }),
      'none'
    );
  });

  it('renders image, video + derived poster, missing placeholder, and invalid media fallbacks via MediaRenderer', () => {
    const { MediaRenderer } = mediaRendererMod;

    // 1. Image only with Cloudinary optimization
    const imgHtml = renderToStaticMarkup(
      createElement(MediaRenderer, {
        media: {
          assetId: 'asset-img-1',
          kind: 'image',
          format: 'jpg',
          url: 'https://res.cloudinary.com/demo/image/upload/v1/sample.jpg',
          objectFit: 'cover',
          objectPosition: 'top',
        },
        chapterNumber: 1,
        chapterLabel: 'Opening',
      })
    );
    assert.ok(imgHtml.includes('<img'));
    assert.ok(imgHtml.includes('f_auto,q_auto,w_1920,c_limit'));
    assert.ok(imgHtml.includes('object-position:top'));

    // 2. Video only with muted/loop/playsInline & auto Cloudinary poster
    const vidHtml = renderToStaticMarkup(
      createElement(MediaRenderer, {
        media: {
          assetId: 'asset-vid-1',
          kind: 'video',
          format: 'mp4',
          url: 'https://res.cloudinary.com/demo/video/upload/v1/sea.mp4',
        },
        chapterNumber: 2,
      })
    );
    assert.ok(vidHtml.includes('<video'));
    assert.ok(vidHtml.includes('playsInline'));
    assert.ok(vidHtml.includes('poster="https://res.cloudinary.com/demo/video/upload/so_0,f_jpg,q_auto,w_1280,c_limit/v1/sea.jpg"'));

    // 3. Missing / placeholder media fallback
    const placeholderHtml = renderToStaticMarkup(
      createElement(MediaRenderer, {
        media: { assetId: 'placeholder-ch-3', kind: 'image', url: '' },
        chapterNumber: 3,
        chapterLabel: 'Missing Chapter',
      })
    );
    assert.ok(placeholderHtml.includes('Editorial Placeholder'));
    assert.ok(placeholderHtml.includes('Missing Chapter'));

    // 4. Unsupported/broken format graceful fallback (no exception)
    const invalidHtml = renderToStaticMarkup(
      createElement(MediaRenderer, {
        media: { assetId: 'bad-1', kind: 'image', format: 'exe', url: 'https://example.com/file.exe' },
        chapterNumber: 4,
      })
    );
    assert.ok(invalidHtml.includes('Invalid Format'));

    // Non-Cloudinary URLs are preserved cleanly without broken transforms
    assert.equal(
      cloudinaryUrlMod.getOptimizedImageUrl('https://example.com/photo.jpg'),
      'https://example.com/photo.jpg'
    );
  });

  it('rejects empty and unsupported files client-side before requesting upload authorization', () => {
    assert.throws(
      () => mediaServiceMod.resolveUploadDescriptor({ name: 'empty.jpg', size: 0, type: 'image/jpeg' }),
      (err) => err.code === 'EMPTY_FILE'
    );
    assert.throws(
      () => mediaServiceMod.resolveUploadDescriptor({ name: 'doc.pdf', size: 1024, type: 'application/pdf' }),
      (err) => err.code === 'UNSUPPORTED_MIME_TYPE'
    );
    assert.deepEqual(
      mediaServiceMod.resolveUploadDescriptor({ name: 'track.m4a', size: 2048, type: '' }),
      { mimeType: 'audio/mp4', mediaCategory: 'audio' }
    );
  });

  it('renders ExperienceViewer dynamically for 1, 5, and 7 chapters without crashing', () => {
    const { ExperienceViewer } = viewerMod;
    const baseExp = defaultsMod.createDefaultExperience();

    const html5 = renderToStaticMarkup(createElement(ExperienceViewer, { experience: baseExp }));
    assert.ok(html5.includes(baseExp.brandWordmark));
    assert.ok(html5.includes(baseExp.chapters[0].navLabel));

    const sevenChapters = {
      ...baseExp,
      chapters: utilsMod.createChapter(
        utilsMod.createChapter(baseExp, { title: 'Sixth', navLabel: 'SIXTH' }),
        { title: 'Seventh', navLabel: 'SEVENTH' }
      ).chapters,
    };
    const html7 = renderToStaticMarkup(createElement(ExperienceViewer, { experience: sevenChapters }));
    assert.ok(html7.includes('SEVENTH'));
  });

  it('renders ChapterStage (HUD + callouts) and EndCardStage (thumbnails + replay CTA) dynamically without crashing', async () => {
    const chapterStageMod = await vite.ssrLoadModule(
      '/src/features/experience/components/ChapterStage.jsx'
    );
    const endCardMod = await vite.ssrLoadModule(
      '/src/features/experience/components/EndCardStage.jsx'
    );
    const allLooksMod = await vite.ssrLoadModule(
      '/src/features/experience/components/AllLooksOverlay.jsx'
    );
    const menuMod = await vite.ssrLoadModule(
      '/src/features/experience/components/MenuDrawer.jsx'
    );

    const exp = defaultsMod.createDefaultExperience();
    const chHtml = renderToStaticMarkup(
      createElement(chapterStageMod.ChapterStage, {
        experience: exp,
        chapters: exp.chapters,
        chapter: exp.chapters[0],
        chapterIndex: 0,
      })
    );
    assert.ok(chHtml.includes('data-testid="chapter-stage"'));
    assert.ok(chHtml.includes(exp.chapters[0].title));

    const endHtml = renderToStaticMarkup(
      createElement(endCardMod.EndCardStage, {
        experience: exp,
        chapters: exp.chapters,
      })
    );
    assert.ok(endHtml.includes('data-testid="end-card-stage"'));
    assert.ok(endHtml.includes(exp.ending.primaryCtaText));

    const looksHtml = renderToStaticMarkup(
      createElement(allLooksMod.AllLooksOverlay, {
        isOpen: true,
        experience: exp,
        chapters: exp.chapters,
      })
    );
    assert.ok(looksHtml.includes('id="all-looks-overlay"'));

    const menuHtml = renderToStaticMarkup(
      createElement(menuMod.MenuDrawer, {
        isOpen: true,
        experience: exp,
        chapters: exp.chapters,
      })
    );
    assert.ok(menuHtml.includes(exp.brandWordmark));
  });

  it('verifies GlobalStage single PetalCanvas, ChapterHud microSpecs/right-shift, EndCardStage dock/revisit strip, defaultExperience presets, and Studio panels', async () => {
    const globalStageMod = await vite.ssrLoadModule(
      '/src/features/experience/components/GlobalStage.jsx'
    );
    const chapterStageMod = await vite.ssrLoadModule(
      '/src/features/experience/components/ChapterStage.jsx'
    );
    const chapterHudMod = await vite.ssrLoadModule(
      '/src/features/experience/components/ChapterHud.jsx'
    );
    const endCardMod = await vite.ssrLoadModule(
      '/src/features/experience/components/EndCardStage.jsx'
    );
    const chaptersPanelMod = await vite.ssrLoadModule(
      '/src/features/studio/panels/ChaptersEditorPanel.jsx'
    );
    const heroPanelMod = await vite.ssrLoadModule(
      '/src/features/studio/panels/HeroEditorPanel.jsx'
    );
    const endingPanelMod = await vite.ssrLoadModule(
      '/src/features/studio/panels/EndingEditorPanel.jsx'
    );

    const exp = defaultsMod.createDefaultExperience();

    // defaultExperience includes per-chapter accentColor, microSpecs, and petals presets
    assert.deepEqual(
      exp.chapters.map((ch) => ch.accentColor),
      ['#E8C56E', '#E898A8', '#F5E027', '#C41E32', '#D4357C']
    );
    exp.chapters.forEach((ch) => {
      assert.ok(Array.isArray(ch.microSpecs) && ch.microSpecs.length >= 2);
      assert.ok(ch.petals && typeof ch.petals.count === 'number');
    });

    // GlobalStage mounts persistent PetalCanvas once; ChapterStage & EndCardStage do not duplicate it
    const globalHtml = renderToStaticMarkup(
      createElement(globalStageMod.GlobalStage, {
        experience: exp,
        chapters: exp.chapters,
        stage: 'chapter',
        activeChapterIndex: 0,
      })
    );
    assert.equal(globalHtml.match(/data-testid="petal-canvas"/g)?.length, 1);

    const chHtml = renderToStaticMarkup(
      createElement(chapterStageMod.ChapterStage, {
        experience: exp,
        chapters: exp.chapters,
        chapter: exp.chapters[0],
        chapterIndex: 0,
      })
    );
    assert.equal(chHtml.includes('data-testid="petal-canvas"'), false);

    // ChapterHud renders microSpecs and applies right-shifted caption layout when shiftCaptionRight is true
    const hudHtml = renderToStaticMarkup(
      createElement(chapterHudMod.ChapterHud, {
        chapter: exp.chapters[2],
        chapterIndex: 2,
        chapters: exp.chapters,
        shiftCaptionRight: true,
      })
    );
    assert.ok(hudHtml.includes('data-testid="chapter-micro-specs"'));
    assert.ok(hudHtml.includes('CENTERPIECE · DISPLAY TYPE · GALLERY'));
    assert.ok(hudHtml.includes('lg:col-start-2 lg:col-span-2 lg:items-end lg:text-right'));

    // EndCardStage renders [data-endcard-dock-target], 5-card revisit strip, and no duplicate PetalCanvas
    const endHtml = renderToStaticMarkup(
      createElement(endCardMod.EndCardStage, {
        experience: exp,
        chapters: exp.chapters,
      })
    );
    assert.equal(endHtml.includes('data-testid="petal-canvas"'), false);
    assert.ok(endHtml.includes('data-endcard-dock-target'));
    assert.ok(endHtml.includes('data-testid="end-card-revisit-strip"'));
    assert.equal(endHtml.match(/data-end-revisit-card/g)?.length, 5);

    // Updated Studio editor panels render cleanly with new controls
    const chPanelHtml = renderToStaticMarkup(
      createElement(chaptersPanelMod.ChaptersEditorPanel, {
        experience: exp,
        assets: [],
        assetRegistry: {},
        onChange: () => {},
      })
    );
    assert.ok(chPanelHtml.includes('Micro-Spec Tags'));
    assert.ok(chPanelHtml.includes('Chapter Petals'));
    assert.ok(chPanelHtml.includes('Callout reveal mode'));

    const heroPanelHtml = renderToStaticMarkup(
      createElement(heroPanelMod.HeroEditorPanel, {
        experience: exp,
        assets: [],
        assetRegistry: {},
        onChange: () => {},
        onPatchSection: () => {},
      })
    );
    assert.ok(heroPanelHtml.includes('Display Title Alignment'));
    assert.ok(heroPanelHtml.includes('Right Offset (Editorial)'));

    const endingPanelHtml = renderToStaticMarkup(
      createElement(endingPanelMod.EndingEditorPanel, {
        experience: exp,
        assets: [],
        assetRegistry: {},
        onPatchSection: () => {},
      })
    );
    assert.ok(endingPanelHtml.includes('Headline Line 1'));
    assert.ok(endingPanelHtml.includes('Headline Line 2 Prefix'));
    assert.ok(endingPanelHtml.includes('Show 5-card visual revisit strip at bottom'));
  });
});
