import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Asset } from '../src/models/Asset.js';
import { Experience } from '../src/models/Experience.js';
import { User } from '../src/models/User.js';
import {
  CHAPTER_ACCENT_COLORS,
  CHAPTER_PETAL_DEFAULTS,
  HER_EDITORIAL_PRESET,
} from '../src/utils/defaultExperience.js';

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

describe('Server Experience Schema Upgrade & Backward Compatibility Suite', () => {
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

  it('persists new chapter, hero, and ending schema fields and exports synced HER_EDITORIAL_PRESET', async () => {
    const reg = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Editorial Creator',
        email: 'editorial@example.com',
        password: 'StrongPassword123!',
      },
    });
    assert.equal(reg.status, 201);
    const cookie = extractCookieValue(reg.setCookie, 'ourstory_token');

    const createRes = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie,
      body: { title: 'HER Story', slug: 'her-story-test' },
    });
    assert.equal(createRes.status, 201);
    const exp = createRes.json.data.experience;

    assert.equal(exp.hero.displayTitleAlign, 'right-offset');
    assert.equal(exp.hero.expandedBandRatio, 0.58);
    assert.equal(exp.ending.headlineLine1, 'Until our next');
    assert.equal(exp.ending.showRevisitThumbnails, true);
    assert.deepEqual(exp.ending.digitals, []);

    assert.deepEqual(
      exp.chapters.map((c) => c.accentColor),
      CHAPTER_ACCENT_COLORS
    );
    assert.equal(exp.chapters[1].callouts.length, 3);
    assert.equal(exp.chapters[2].callouts.length, 3);
    assert.ok(exp.chapters[3].callouts.length >= 1 && exp.chapters[3].callouts.length <= 2);
    assert.ok(exp.chapters[4].callouts.length >= 1 && exp.chapters[4].callouts.length <= 2);

    exp.chapters.forEach((ch, idx) => {
      assert.equal(ch.overlayDisplayPosition, 'bottom-center');
      assert.equal(ch.calloutMode, 'sequential');
      assert.ok(Array.isArray(ch.microSpecs) && ch.microSpecs.length >= 2);
      assert.equal(ch.petals.enabled, CHAPTER_PETAL_DEFAULTS[idx].enabled);
      assert.equal(ch.petals.count, CHAPTER_PETAL_DEFAULTS[idx].count);
      assert.equal(ch.petals.windX, CHAPTER_PETAL_DEFAULTS[idx].windX);
      assert.equal(ch.petals.windY, CHAPTER_PETAL_DEFAULTS[idx].windY);
      assert.equal(ch.petals.speed, CHAPTER_PETAL_DEFAULTS[idx].speed);
    });

    // Update with HER preset ending + digitals + cleared placeholder media (no local media defaults)
    const updateRes = await requestJson(baseUrl, `/api/experiences/${exp._id}`, {
      method: 'PUT',
      cookie,
      body: {
        hero: HER_EDITORIAL_PRESET.hero,
        ending: HER_EDITORIAL_PRESET.ending,
        chapters: HER_EDITORIAL_PRESET.chapters,
      },
    });
    assert.equal(updateRes.status, 200);
    const updated = updateRes.json.data.experience;
    assert.equal(updated.ending.headlineLine1, 'Five looks.');
    assert.equal(updated.ending.headlineLine2Prefix, 'One ');
    assert.equal(updated.ending.accentWord, 'her.');
    assert.equal(updated.ending.digitals.length, 5);
    assert.equal(updated.chapters[0].primaryMedia.url, '');
    assert.deepEqual(updated.chapters[0].microSpecs, ['IVORY ORGANZA', 'SUNRISE LIGHT', 'JASMINE']);
    assert.equal(updated.chapters[3].petals.enabled, false);
  });
});
