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
    json: await res.json(),
    setCookie: res.headers.get('set-cookie') || '',
  };
}

describe('Task 09 Media Isolation, Chapter/Theme Persistence & Public Delivery Suite', () => {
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

  it('keeps assets, chapter names, theme colors, and publish status strictly isolated between two experiences and persisted across reloads', async () => {
    const reg = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Studio Tester',
        email: 'studio@example.com',
        password: 'StudioPassword123!',
      },
    });
    assert.equal(reg.status, 201);
    const cookie = extractCookieValue(reg.setCookie, 'ourstory_token');

    // Create Experience 1 & Experience 2
    const c1 = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie,
      body: { title: 'Kyoto Autumn', slug: 'kyoto-autumn' },
    });
    const c2 = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie,
      body: { title: 'Coastal Weekend', slug: 'coastal-weekend' },
    });
    assert.equal(c1.status, 201);
    assert.equal(c2.status, 201);

    const exp1 = c1.json.data.experience;
    const exp2 = c2.json.data.experience;

    // Upload/register different media to Experience 1 and Experience 2
    const a1 = await requestJson(baseUrl, '/api/media/assets', {
      method: 'POST',
      cookie,
      body: {
        experienceId: exp1._id,
        publicId: 'ourstory/u/exp1/kyoto-1',
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/kyoto-1.jpg',
        resourceType: 'image',
        mimeType: 'image/jpeg',
      },
    });
    const a2 = await requestJson(baseUrl, '/api/media/assets', {
      method: 'POST',
      cookie,
      body: {
        experienceId: exp2._id,
        publicId: 'ourstory/u/exp2/coast-1',
        secureUrl: 'https://res.cloudinary.com/demo/video/upload/coast-1.mp4',
        posterUrl: 'https://res.cloudinary.com/demo/video/upload/so_0,f_jpg/coast-1.jpg',
        resourceType: 'video',
        mimeType: 'video/mp4',
      },
    });
    assert.equal(a1.status, 201);
    assert.equal(a2.status, 201);

    // Verify per-experience asset libraries never mix
    const listAssets1 = await requestJson(baseUrl, `/api/media/assets?experienceId=${exp1._id}`, { cookie });
    const listAssets2 = await requestJson(baseUrl, `/api/media/assets?experienceId=${exp2._id}`, { cookie });
    assert.equal(listAssets1.json.data.assets.length, 1);
    assert.equal(listAssets1.json.data.assets[0].publicId, 'ourstory/u/exp1/kyoto-1');
    assert.equal(listAssets2.json.data.assets.length, 1);
    assert.equal(listAssets2.json.data.assets[0].publicId, 'ourstory/u/exp2/coast-1');

    // Edit chapter names, colors, and media on Experience 1 & publish it
    const ch1List = exp1.chapters.slice(0, 3); // Change chapter count to 3 (not forced to 5)
    ch1List[0] = {
      ...ch1List[0],
      title: 'Bamboo Morning',
      navLabel: 'Bamboo',
      accentColor: '#E5B969',
      primaryMedia: {
        ...ch1List[0].primaryMedia,
        assetId: a1.json.data.asset.publicId,
        url: a1.json.data.asset.secureUrl,
      },
    };

    const upd1 = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, {
      method: 'PUT',
      cookie,
      body: {
        status: 'published',
        theme: { accentColor: '#E5B969', mainBackground: '#0B0A08' },
        chapters: ch1List,
      },
    });
    assert.equal(upd1.status, 200);

    // Edit Experience 2 independently
    const ch2List = [...exp2.chapters];
    ch2List[0] = {
      ...ch2List[0],
      title: 'Ocean Tide',
      navLabel: 'Ocean',
      accentColor: '#7CC6FE',
      primaryMedia: {
        ...ch2List[0].primaryMedia,
        kind: 'video',
        format: 'mp4',
        assetId: a2.json.data.asset.publicId,
        url: a2.json.data.asset.secureUrl,
        posterUrl: a2.json.data.asset.posterUrl,
      },
    };
    const upd2 = await requestJson(baseUrl, `/api/experiences/${exp2._id}`, {
      method: 'PUT',
      cookie,
      body: {
        theme: { accentColor: '#7CC6FE' },
        chapters: ch2List,
      },
    });
    assert.equal(upd2.status, 200);

    // Simulate page refresh: re-fetch both independently
    const reload1 = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, { cookie });
    const reload2 = await requestJson(baseUrl, `/api/experiences/${exp2._id}`, { cookie });

    assert.equal(reload1.json.data.experience.chapters.length, 3);
    assert.equal(reload1.json.data.experience.chapters[0].title, 'Bamboo Morning');
    assert.equal(reload1.json.data.experience.theme.accentColor, '#E5B969');
    assert.equal(
      reload1.json.data.experience.chapters[0].primaryMedia.url,
      'https://res.cloudinary.com/demo/image/upload/kyoto-1.jpg'
    );

    assert.equal(reload2.json.data.experience.chapters.length, 5);
    assert.equal(reload2.json.data.experience.chapters[0].title, 'Ocean Tide');
    assert.equal(reload2.json.data.experience.theme.accentColor, '#7CC6FE');
    assert.equal(
      reload2.json.data.experience.chapters[0].primaryMedia.url,
      'https://res.cloudinary.com/demo/video/upload/coast-1.mp4'
    );

    // Public viewer route serves published Experience 1 without cookie, rejects draft Experience 2
    const pub1 = await requestJson(baseUrl, '/api/public/experiences/kyoto-autumn');
    assert.equal(pub1.status, 200);
    assert.equal(pub1.json.data.experience.title, 'Kyoto Autumn');
    assert.equal(pub1.json.data.experience.ownerId, undefined);

    const pub2 = await requestJson(baseUrl, '/api/public/experiences/coastal-weekend');
    assert.equal(pub2.status, 404);
  });
});
