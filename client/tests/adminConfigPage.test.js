import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_SRC_DIR = path.resolve(THIS_DIR, '../src');

describe('Admin Configuration Service & Preset Cleanliness Suite', () => {
  let vite;
  let adminServiceMod;
  let defaultsMod;
  let layoutShellMod;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });

    adminServiceMod = await vite.ssrLoadModule('/src/services/adminService.js');
    defaultsMod = await vite.ssrLoadModule('/src/data/defaultExperience.js');
    layoutShellMod = await vite.ssrLoadModule('/src/components/LayoutShell.jsx');
  });

  after(async () => {
    if (vite) {
      await vite.close();
    }
  });

  it('has zero hardcoded local /media/ URLs in default experience or editorial preset', () => {
    const serializedDefault = JSON.stringify(defaultsMod.DEFAULT_EXPERIENCE);
    const serializedPreset = JSON.stringify(defaultsMod.HER_EDITORIAL_PRESET);
    assert.equal(serializedDefault.includes('/media/'), false);
    assert.equal(serializedPreset.includes('/media/'), false);
  });

  it('validates allowed admin video formats (MP4/WebM) and size limits cleanly', () => {
    assert.deepEqual(
      adminServiceMod.validateAdminVideoFile(
        { name: 'dawn.mp4', type: 'video/mp4', size: 1024 * 1024 },
        { maxVideoBytes: 20 * 1024 * 1024 }
      ),
      { mimeType: 'video/mp4', fileSize: 1024 * 1024 }
    );

    assert.deepEqual(
      adminServiceMod.validateAdminVideoFile(
        { name: 'breeze.webm', type: '', size: 512000 },
        { maxVideoBytes: 20 * 1024 * 1024 }
      ),
      { mimeType: 'video/webm', fileSize: 512000 }
    );

    assert.throws(
      () => adminServiceMod.validateAdminVideoFile({ name: 'still.jpg', type: 'image/jpeg', size: 1024 }),
      /Unsupported video format/
    );

    assert.throws(
      () =>
        adminServiceMod.validateAdminVideoFile(
          { name: 'heavy.mp4', type: 'video/mp4', size: 22 * 1024 * 1024 },
          { maxVideoBytes: 20 * 1024 * 1024 }
        ),
      /exceeds 20 MB limit/
    );
  });

  it('resolves assigned Cloudinary chapter video descriptors and generates poster thumbnails', () => {
    const emptyDesc = adminServiceMod.resolveAdminVideoDescriptor(
      {
        id: 'ch-1',
        title: 'DAWN',
        primaryMedia: { assetId: 'placeholder-ch-1', url: '' },
      },
      []
    );
    assert.equal(emptyDesc.hasVideo, false);
    assert.equal(emptyDesc.posterUrl, '');

    const secureUrl =
      'https://res.cloudinary.com/demo-cloud/video/upload/v1700000000/ourstory/experiences/e1/chapters/dawn/clip.mp4';
    const assignedDesc = adminServiceMod.resolveAdminVideoDescriptor(
      {
        id: 'ch-1',
        title: 'DAWN',
        primaryMedia: { assetId: 'asset-1', kind: 'video', format: 'mp4', url: secureUrl },
      },
      [
        {
          id: 'asset-1',
          publicId: 'ourstory/experiences/e1/chapters/dawn/clip',
          secureUrl,
          originalFilename: 'dawn-look.mp4',
          format: 'mp4',
          bytes: 2097152,
          duration: 7.5,
          width: 1920,
          height: 1080,
        },
      ]
    );

    assert.equal(assignedDesc.hasVideo, true);
    assert.equal(assignedDesc.filename, 'dawn-look.mp4');
    assert.equal(assignedDesc.duration, 7.5);
    assert.equal(assignedDesc.fileSize, 2097152);
    assert.ok(assignedDesc.posterUrl.includes('/video/upload/so_0,f_jpg,q_auto/'));
    assert.ok(assignedDesc.posterUrl.endsWith('.jpg'));
  });

  it('recognizes both dev override and persisted admin capabilities safely', () => {
    assert.equal(adminServiceMod.isUserAdminAllowed(null), false);
    assert.equal(adminServiceMod.isUserAdminAllowed({ role: 'user' }), false);
    assert.equal(
      adminServiceMod.isUserAdminAllowed({ role: 'user', adminAccess: { allowed: true } }),
      true
    );
    assert.equal(adminServiceMod.isUserAdminAllowed({ role: 'admin' }), true);
  });

  it('ensures every lazy-loaded page in App.jsx provides a default export and LayoutShell renders cleanly', () => {
    const appSource = fs.readFileSync(path.join(CLIENT_SRC_DIR, 'App.jsx'), 'utf8');
    const lazyImportMatches = [...appSource.matchAll(/lazy\(\(\)\s*=>\s*import\(['"]([^'"]+)['"]\)\)/g)];
    assert.ok(lazyImportMatches.length >= 10, 'Expected all route pages loaded via React.lazy');

    for (const match of lazyImportMatches) {
      const relPath = match[1];
      const absPath = path.resolve(CLIENT_SRC_DIR, relPath);
      assert.ok(fs.existsSync(absPath), `Missing lazy target ${relPath}`);
      const pageSource = fs.readFileSync(absPath, 'utf8');
      assert.match(
        pageSource,
        /\bexport\s+default\b/,
        `Lazy-loaded module ${relPath} must provide a default export`
      );
    }

    const shellHtml = renderToStaticMarkup(
      createElement(layoutShellMod.LayoutShell, null, createElement('div', null, 'Studio Ready'))
    );
    assert.ok(shellHtml.includes('OURSTORY STUDIO'));
    assert.ok(shellHtml.includes('Studio Ready'));
  });
});
