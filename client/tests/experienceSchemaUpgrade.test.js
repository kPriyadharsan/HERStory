import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

describe('Experience Schema Upgrade, HER Preset, Backward Compatibility & Local Media', () => {
  let vite;
  let schemaMod;
  let defaultsMod;
  let defaultExpMod;
  let utilsMod;
  let adapterMod;
  let mediaUtilsMod;
  let mediaRendererMod;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });

    schemaMod = await vite.ssrLoadModule('/src/features/experience/experienceSchema.js');
    defaultsMod = await vite.ssrLoadModule('/src/features/experience/experienceDefaults.js');
    defaultExpMod = await vite.ssrLoadModule('/src/data/defaultExperience.js');
    utilsMod = await vite.ssrLoadModule('/src/features/experience/experienceUtils.js');
    adapterMod = await vite.ssrLoadModule('/src/utils/experienceAdapter.js');
    mediaUtilsMod = await vite.ssrLoadModule('/src/features/media/mediaUtils.js');
    mediaRendererMod = await vite.ssrLoadModule('/src/features/media/MediaRenderer.jsx');
  });

  after(async () => {
    if (vite) {
      await vite.close();
    }
  });

  it('populates per-chapter accentColor, microSpecs, overlayDisplayPosition, calloutMode, petals, and sequential callouts on buildDefaultExperience()', () => {
    const exp = defaultExpMod.buildDefaultExperience();
    assert.equal(utilsMod.validateExperience(exp).valid, true);

    const expectedAccents = ['#E8C56E', '#E898A8', '#F5E027', '#C41E32', '#D4357C'];
    assert.deepEqual(
      exp.chapters.map((ch) => ch.accentColor),
      expectedAccents
    );

    const expectedPetals = [
      { enabled: true, count: 14, windX: -0.5, windY: 0.7, speed: 0.9, color: null },
      { enabled: true, count: 42, windX: -2.6, windY: 0.35, speed: 1.45, color: null },
      { enabled: true, count: 16, windX: -0.35, windY: 0.85, speed: 0.85, color: null },
      { enabled: false, count: 0, windX: 0, windY: 0.4, speed: 0.5, color: null },
      { enabled: true, count: 12, windX: -0.4, windY: 0.65, speed: 0.8, color: null },
    ];
    assert.deepEqual(
      exp.chapters.map((ch) => ch.petals),
      expectedPetals
    );

    exp.chapters.forEach((ch) => {
      assert.equal(ch.overlayDisplayPosition, 'bottom-center');
      assert.equal(ch.calloutMode, 'sequential');
      assert.ok(Array.isArray(ch.microSpecs));
      assert.ok(ch.microSpecs.length >= 2 && ch.microSpecs.length <= 4);
    });

    assert.equal(exp.chapters[1].callouts.length, 3);
    assert.equal(exp.chapters[2].callouts.length, 3);
    assert.ok(exp.chapters[3].callouts.length >= 1 && exp.chapters[3].callouts.length <= 2);
    assert.ok(exp.chapters[4].callouts.length >= 1 && exp.chapters[4].callouts.length <= 2);

    assert.equal(exp.hero.displayTitleAlign, 'right-offset');
    assert.equal(exp.hero.expandedBandRatio, 0.58);

    assert.equal(exp.ending.headlineLine1, exp.ending.headline);
    assert.equal(exp.ending.headlineLine2Prefix, '');
    assert.equal(exp.ending.accentWord, 'chapter');
    assert.equal(exp.ending.showRevisitThumbnails, true);
    assert.deepEqual(exp.ending.digitals, []);
  });

  it('exports a valid HER_EDITORIAL_PRESET matching the 5-look structure', () => {
    const preset = defaultExpMod.HER_EDITORIAL_PRESET;
    assert.ok(preset);
    assert.equal(utilsMod.validateExperience(preset).valid, true);
    assert.equal(preset.chapters.length, 5);
    assert.equal(preset.hero.displayTitle, 'HER');
    assert.equal(preset.hero.displayTitleAlign, 'right-offset');
    assert.equal(preset.hero.expandedBandRatio, 0.58);
    assert.deepEqual(preset.chapters[0].microSpecs, ['IVORY ORGANZA', 'SUNRISE LIGHT', 'JASMINE']);
    assert.equal(preset.chapters[2].overlayDisplayPosition, 'bottom-center');
    assert.equal(preset.chapters[2].showOverlayDisplayText, true);
    assert.equal(preset.chapters[3].petals.enabled, false);
    assert.equal(preset.ending.headlineLine1, 'Five looks.');
    assert.equal(preset.ending.headlineLine2Prefix, 'One ');
    assert.equal(preset.ending.accentWord, 'her.');
    assert.equal(preset.ending.showRevisitThumbnails, true);
    assert.equal(preset.ending.digitals.length, 5);
  });

  it('remains 100% backward-compatible with legacy MongoDB Experience documents missing new fields', () => {
    const legacyDoc = {
      _id: 'legacy-exp-1',
      title: 'Legacy Anniversary',
      slug: 'legacy-anniversary',
      hero: {
        enabled: true,
        layout: 'horizontal-bands',
        expandedBandRatio: 0.56,
        displayTitle: 'LEGACY',
      },
      chapters: [
        {
          id: 'leg-ch-1',
          title: 'Old Chapter I',
          navLabel: 'I',
          caption: 'Legacy caption',
          accentColor: null,
          mediaType: 'image',
          primaryMedia: { assetId: 'a1', kind: 'image', format: 'jpg', url: 'https://example.com/1.jpg' },
          particles: { enabled: true, count: 10, color: '#F5E027' },
        },
      ],
      ending: {
        headline: 'Always ours',
        accentWord: 'ours',
      },
    };

    const adapted = adapterMod.fromApiExperience(legacyDoc);
    assert.equal(adapted.hero.displayTitleAlign, 'right-offset');
    assert.equal(adapted.ending.headlineLine1, 'Always ours');
    assert.equal(adapted.ending.headlineLine2Prefix, '');
    assert.equal(adapted.ending.showRevisitThumbnails, true);
    assert.deepEqual(adapted.ending.digitals, []);
    assert.equal(adapted.chapters[0].accentColor, null);
    assert.deepEqual(adapted.chapters[0].microSpecs, []);
    assert.equal(adapted.chapters[0].overlayDisplayPosition, 'bottom-center');
    assert.equal(adapted.chapters[0].calloutMode, 'sequential');
    assert.deepEqual(adapted.chapters[0].petals, schemaMod.CHAPTER_PETAL_DEFAULTS[0]);

    const resolved = utilsMod.resolveEffectSettings(adapted, adapted.chapters[0]);
    assert.equal(resolved.particles.count, 10);
    assert.equal(resolved.particles.enabled, true);
    assert.equal(utilsMod.validateExperience(adapted).valid, true);

    // Round-trip payload preserves new fields and explicit null accentColor
    const payload = adapterMod.toApiExperiencePayload(adapted);
    assert.equal(payload.chapters[0].accentColor, null);
    assert.equal(payload.chapters[0].calloutMode, 'sequential');
    assert.equal(payload.chapters[0].overlayDisplayPosition, 'bottom-center');
    assert.ok(payload.chapters[0].petals);
  });

  it('resolves local static paths cleanly alongside Cloudinary URLs without rewriting local paths', () => {
    assert.equal(mediaUtilsMod.isLocalMediaPath('/media/dawn.mp4'), true);
    assert.equal(mediaUtilsMod.isLocalMediaPath('./media/look.jpg'), true);
    assert.equal(
      mediaUtilsMod.isLocalMediaPath('https://res.cloudinary.com/demo/video/upload/v1/sea.mp4'),
      false
    );

    const ref = defaultsMod.createMediaRef({ url: '/media/dawn.mp4' });
    assert.equal(ref.kind, 'video');
    assert.equal(ref.format, 'mp4');

    const resolvedLocal = mediaUtilsMod.resolveMediaAsset({ url: '/media/dawn.mp4' });
    assert.equal(resolvedLocal.resolved, true);
    assert.equal(resolvedLocal.isLocal, true);
    assert.equal(resolvedLocal.kind, 'video');
    assert.equal(resolvedLocal.url, '/media/dawn.mp4');

    const localVideoHtml = renderToStaticMarkup(
      createElement(mediaRendererMod.MediaRenderer, {
        media: { url: '/media/dawn.mp4', posterUrl: '/media/dawn-poster.jpg' },
        chapterNumber: 1,
      })
    );
    assert.ok(localVideoHtml.includes('<video'));
    assert.ok(localVideoHtml.includes('src="/media/dawn.mp4"'));
    assert.ok(localVideoHtml.includes('poster="/media/dawn-poster.jpg"'));
    assert.equal(localVideoHtml.includes('res.cloudinary.com'), false);

    const localImageHtml = renderToStaticMarkup(
      createElement(mediaRendererMod.MediaRenderer, {
        media: { url: '/media/saffron.jpg' },
        thumbnail: true,
        chapterNumber: 3,
      })
    );
    assert.ok(localImageHtml.includes('<img'));
    assert.ok(localImageHtml.includes('src="/media/saffron.jpg"'));
    assert.equal(localImageHtml.includes('f_auto'), false);
  });
});
