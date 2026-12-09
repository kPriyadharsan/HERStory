import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import {
  cloudinary,
  configureCloudinary,
  signCloudinaryUpload,
} from '../src/config/cloudinary.js';
import { Asset } from '../src/models/Asset.js';
import { Experience } from '../src/models/Experience.js';
import { User } from '../src/models/User.js';

const TEST_CLOUD_NAME = 'qa-cloud';
const TEST_API_KEY = 'qa-key';
const TEST_API_SECRET = 'qa-secret';

function extractCookieValue(setCookieHeader, cookieName) {
  if (!setCookieHeader) return '';
  const match = new RegExp(`${cookieName}=([^;]+)`).exec(setCookieHeader);
  return match ? `${cookieName}=${match[1]}` : '';
}

async function requestJson(baseUrl, path, { method = 'GET', body, cookie, headers: extraHeaders = {} } = {}) {
  const headers = { ...extraHeaders };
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

async function registerSignedMedia(baseUrl, cookie, experienceId, category, mimeType, filename, format) {
  const sig = await requestJson(baseUrl, '/api/media/signature', {
    method: 'POST',
    cookie,
    body: {
      experienceId,
      mediaCategory: category,
      mimeType,
      originalFilename: filename,
      fileSize: 64000,
    },
  });
  assert.equal(sig.status, 200);
  const auth = sig.json.data;
  const version = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryUpload({ public_id: auth.publicId, version }, TEST_API_SECRET);

  const reg = await requestJson(baseUrl, '/api/media/register', {
    method: 'POST',
    cookie,
    body: {
      uploadToken: auth.uploadToken,
      cloudinaryResult: {
        asset_id: `qa-${Math.random().toString(36).slice(2, 10)}`,
        public_id: auth.publicId,
        version,
        signature,
        resource_type: auth.resourceType,
        format,
        bytes: 64000,
        original_filename: filename,
        secure_url: `https://res.cloudinary.com/${TEST_CLOUD_NAME}/${auth.resourceType}/upload/v${version}/${auth.publicId}.${format}`,
      },
    },
  });
  assert.equal(reg.status, 201);
  return reg.json.data.asset;
}

describe('Task 11 Backend Security, Health, CORS & Complete Release Checklist QA', () => {
  let mongod;
  let server;
  let baseUrl;
  let originalDestroy;

  before(async () => {
    configureCloudinary({
      cloudName: TEST_CLOUD_NAME,
      apiKey: TEST_API_KEY,
      apiSecret: TEST_API_SECRET,
    });
    originalDestroy = cloudinary.uploader.destroy;
    cloudinary.uploader.destroy = async () => ({ result: 'ok' });

    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([User.init(), Experience.init(), Asset.init()]);

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    cloudinary.uploader.destroy = originalDestroy;
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('verifies /api/health, Helmet/CORS/rate-limit headers, and HTTP-only auth cookies', async () => {
    const health = await requestJson(baseUrl, '/api/health', {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(health.status, 200);
    assert.equal(health.json.data.status, 'ok');
    assert.equal(health.json.data.database.state, 'connected');
    assert.equal(health.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.equal(health.headers.get('access-control-allow-credentials'), 'true');
    assert.ok(health.headers.get('x-content-type-options'));
    assert.ok(health.headers.get('ratelimit-limit'));

    const disallowedCors = await requestJson(baseUrl, '/api/health', {
      headers: { Origin: 'https://untrusted-origin.example.com' },
    });
    assert.equal(disallowedCors.status, 403);
    assert.equal(disallowedCors.json.error.code, 'CORS_FORBIDDEN');
  });

  it('executes Steps 1-14 end-to-end: register, login, create, upload image/video/audio, edit chapters/theme/animations, save, preview, publish & public view', async () => {
    // 1-2. Register & Login
    const reg = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'QA Creator', email: 'qacreator@example.com', password: 'StrongPassword9!' },
    });
    assert.equal(reg.status, 201);
    assert.match(reg.setCookie, /HttpOnly/i);

    const login = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'qacreator@example.com', password: 'StrongPassword9!' },
    });
    assert.equal(login.status, 200);
    const cookie = extractCookieValue(login.setCookie, 'ourstory_token');

    // 3. Create experience
    const createRes = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie,
      body: { title: 'QA Full Journey', recipientName: 'My Partner', slug: 'qa-full-journey' },
    });
    assert.equal(createRes.status, 201);
    const exp = createRes.json.data.experience;

    // 4. Upload photo, video, and audio via signed Cloudinary registration
    const imgAsset = await registerSignedMedia(baseUrl, cookie, exp._id, 'image', 'image/jpeg', 'cover.jpg', 'jpg');
    const vidAsset = await registerSignedMedia(baseUrl, cookie, exp._id, 'video', 'video/mp4', 'motion.mp4', 'mp4');
    const audAsset = await registerSignedMedia(baseUrl, cookie, exp._id, 'audio', 'audio/mpeg', 'score.mp3', 'mp3');

    // 5-8 & 10. Edit chapters (mixed photo + video), customize theme, audio, and animations, and save
    const customChapters = exp.chapters.map((ch, idx) => ({
      ...ch,
      title: `QA Act ${idx + 1}`,
      caption: `Customized moment ${idx + 1}`,
      primaryMedia:
        idx === 1
          ? { ...ch.primaryMedia, assetId: vidAsset._id, kind: 'video', format: 'mp4', url: vidAsset.secureUrl }
          : { ...ch.primaryMedia, assetId: imgAsset._id, kind: 'image', format: 'jpg', url: imgAsset.secureUrl },
    }));

    const saveRes = await requestJson(baseUrl, `/api/experiences/${exp._id}`, {
      method: 'PUT',
      cookie,
      body: {
        theme: { accentColor: '#E8C547', buttonStyle: 'editorial-underline' },
        effects: { petalsEnabled: true, particleCount: 18, kenBurnsEnabled: true, cinematicTransitions: true },
        music: { enabled: true, assetId: audAsset._id, url: audAsset.secureUrl, format: 'mp3', title: 'QA Nocturne' },
        chapters: customChapters,
      },
    });
    assert.equal(saveRes.status, 200);

    // 9. Owner preview retrieval
    const previewRes = await requestJson(baseUrl, `/api/experiences/${exp._id}`, { cookie });
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.json.data.experience.music.title, 'QA Nocturne');

    // 11-12. Publish & retrieve share path
    const pubRes = await requestJson(baseUrl, `/api/experiences/${exp._id}/publish`, {
      method: 'POST',
      cookie,
      body: { slug: 'qa-full-journey', visibility: 'unlisted' },
    });
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.json.data.sharePath, '/e/qa-full-journey');

    // 13-14. Unauthenticated recipient opens shared experience endpoint cleanly
    const publicRes = await requestJson(baseUrl, '/api/public/experiences/qa-full-journey');
    assert.equal(publicRes.status, 200);
    const pubExp = publicRes.json.data.experience;
    assert.equal(pubExp.theme.accentColor, '#E8C547');
    assert.equal(pubExp.chapters[1].primaryMedia.kind, 'video');
    assert.equal(pubExp.music.enabled, true);
    assert.equal(pubExp.ownerId, undefined);
  });
});
