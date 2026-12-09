import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Asset } from '../src/models/Asset.js';
import { Experience } from '../src/models/Experience.js';
import { User } from '../src/models/User.js';

function extractCookieValue(setCookieHeader, cookieName) {
  if (!setCookieHeader) return '';
  const match = new RegExp(`${cookieName}=([^;]+)`).exec(setCookieHeader);
  return match ? `${cookieName}=${match[1]}` : '';
}

async function requestJson(baseUrl, path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return {
    status: res.status,
    headers: res.headers,
    json: await res.json(),
    setCookie: res.headers.get('set-cookie') || '',
  };
}

describe('Task 10 Live Preview, Draft Saving, Publishing & Public /e/:slug Flow', () => {
  let mongod;
  let server;
  let baseUrl;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([User.init(), Experience.init(), Asset.init()]);

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('validates mandatory media on publish, avoids slug collisions, serves unlisted noindex & public pages unauthenticated, reflects updates, and unpublishes cleanly', async () => {
    const regA = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Darshan', email: 'darshan@example.com', password: 'StrongPassword1!' },
    });
    assert.equal(regA.status, 201);
    const cookieA = extractCookieValue(regA.setCookie, 'ourstory_token');

    // Create draft experience
    const createRes = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie: cookieA,
      body: { title: 'Darshan Special Story', slug: 'darshan-special-story' },
    });
    assert.equal(createRes.status, 201);
    const exp = createRes.json.data.experience;
    assert.equal(exp.status, 'draft');

    // 1. Publishing without uploaded media must fail validation
    const failPub = await requestJson(baseUrl, `/api/experiences/${exp._id}/publish`, {
      method: 'POST',
      cookie: cookieA,
      body: { visibility: 'unlisted' },
    });
    assert.equal(failPub.status, 400);
    assert.equal(failPub.json.error.code, 'PUBLISH_VALIDATION_FAILED');

    // 2. Upload 5 GridFS media assets and customize all 5 chapters + save as draft
    const uploadedAssets = [];
    for (let i = 0; i < 5; i += 1) {
      const buf = Buffer.from(`CHAPTER_${i + 1}_MEDIA_BYTES`, 'utf8');
      const up = await requestJson(baseUrl, '/api/media/upload', {
        method: 'POST',
        cookie: cookieA,
        body: {
          experienceId: exp._id,
          filename: `scene-${i + 1}.jpg`,
          mimeType: 'image/jpeg',
          base64Data: buf.toString('base64'),
        },
      });
      assert.equal(up.status, 201);
      uploadedAssets.push(up.json.data.asset);
    }

    const customChapters = exp.chapters.map((ch, idx) => ({
      ...ch,
      title: `Chapter ${idx + 1} Custom`,
      navLabel: `Act ${idx + 1}`,
      caption: `Personalized caption ${idx + 1}`,
      primaryMedia: {
        ...ch.primaryMedia,
        assetId: uploadedAssets[idx]._id,
        kind: 'image',
        format: 'jpg',
        url: uploadedAssets[idx].streamUrl,
      },
    }));

    const draftSave = await requestJson(baseUrl, `/api/experiences/${exp._id}`, {
      method: 'PUT',
      cookie: cookieA,
      body: {
        title: 'Darshan Special Story',
        theme: { accentColor: '#E5B969' },
        chapters: customChapters,
      },
    });
    assert.equal(draftSave.status, 200);
    assert.equal(draftSave.json.data.experience.status, 'draft');

    // 3. Draft is accessible to owner preview, NOT accessible on public endpoint
    const ownerPreview = await requestJson(baseUrl, `/api/experiences/${exp._id}`, {
      cookie: cookieA,
    });
    assert.equal(ownerPreview.status, 200);

    const draftPublic = await requestJson(
      baseUrl,
      '/api/public/experiences/darshan-special-story'
    );
    assert.equal(draftPublic.status, 404);

    // 4. Publish as unlisted
    const pubRes = await requestJson(baseUrl, `/api/experiences/${exp._id}/publish`, {
      method: 'POST',
      cookie: cookieA,
      body: { slug: 'darshan-special-story', visibility: 'unlisted' },
    });
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.json.data.sharePath, '/e/darshan-special-story');
    assert.equal(pubRes.json.data.experience.status, 'published');
    assert.equal(pubRes.json.data.experience.privacy.visibility, 'unlisted');
    assert.ok(pubRes.json.data.experience.publishedAt);

    // 5. Unauthenticated recipient fetches published unlisted story + X-Robots-Tag noindex + streams media
    const unauthPublic = await requestJson(
      baseUrl,
      '/api/public/experiences/darshan-special-story'
    );
    assert.equal(unauthPublic.status, 200);
    assert.equal(unauthPublic.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(unauthPublic.json.data.experience.chapters[0].title, 'Chapter 1 Custom');

    const unauthMedia = await fetch(`${baseUrl}${uploadedAssets[0].streamUrl}`);
    assert.equal(unauthMedia.status, 200);

    // 6. Second user publishing with colliding slug receives automatic unique suffix
    const regB = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Other', email: 'other@example.com', password: 'StrongPassword2!' },
    });
    const cookieB = extractCookieValue(regB.setCookie, 'ourstory_token');

    const expBRes = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie: cookieB,
      body: { title: 'Another Story' },
    });
    const expB = expBRes.json.data.experience;
    const upB = await requestJson(baseUrl, '/api/media/upload', {
      method: 'POST',
      cookie: cookieB,
      body: {
        experienceId: expB._id,
        filename: 'b.jpg',
        mimeType: 'image/jpeg',
        base64Data: Buffer.from('B_IMG').toString('base64'),
      },
    });
    await requestJson(baseUrl, `/api/experiences/${expB._id}`, {
      method: 'PUT',
      cookie: cookieB,
      body: {
        chapters: [
          {
            ...expB.chapters[0],
            primaryMedia: {
              ...expB.chapters[0].primaryMedia,
              assetId: upB.json.data.asset._id,
              url: upB.json.data.asset.streamUrl,
            },
          },
        ],
      },
    });

    const pubB = await requestJson(baseUrl, `/api/experiences/${expB._id}/publish`, {
      method: 'POST',
      cookie: cookieB,
      body: { slug: 'darshan-special-story', visibility: 'public' },
    });
    assert.equal(pubB.status, 200);
    assert.notEqual(pubB.json.data.experience.slug, 'darshan-special-story');
    assert.ok(pubB.json.data.experience.slug.startsWith('darshan-special-story-'));

    // 7. Edit published Experience A, save, and confirm public page reflects updated content
    const modifiedChapters = [...customChapters];
    modifiedChapters[0] = {
      ...modifiedChapters[0],
      title: 'Updated After Publish',
      caption: 'Freshly saved editorial line.',
    };
    const editSaved = await requestJson(baseUrl, `/api/experiences/${exp._id}`, {
      method: 'PUT',
      cookie: cookieA,
      body: { chapters: modifiedChapters },
    });
    assert.equal(editSaved.status, 200);

    const updatedPublic = await requestJson(
      baseUrl,
      '/api/public/experiences/darshan-special-story'
    );
    assert.equal(updatedPublic.status, 200);
    assert.equal(
      updatedPublic.json.data.experience.chapters[0].title,
      'Updated After Publish'
    );

    // 8. Unpublish returns experience to draft and revokes public & unauthenticated media access
    const unpubRes = await requestJson(baseUrl, `/api/experiences/${exp._id}/unpublish`, {
      method: 'POST',
      cookie: cookieA,
    });
    assert.equal(unpubRes.status, 200);
    assert.equal(unpubRes.json.data.experience.status, 'draft');

    const afterUnpub = await requestJson(
      baseUrl,
      '/api/public/experiences/darshan-special-story'
    );
    assert.equal(afterUnpub.status, 404);

    const mediaAfterUnpub = await fetch(`${baseUrl}${uploadedAssets[0].streamUrl}`);
    assert.equal(mediaAfterUnpub.status, 401);
  });
});
