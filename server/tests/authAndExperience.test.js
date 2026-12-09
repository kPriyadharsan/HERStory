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
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (cookie) {
    headers.Cookie = cookie;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  const setCookie = res.headers.get('set-cookie') || '';
  return { status: res.status, json, setCookie };
}

describe('Task 07 Backend Auth, Models & Experience API Acceptance Suite', () => {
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
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('registers, logs in, isolates ownership, updates independently, rejects invalid/unauthorized requests, and invalidates session on logout', async () => {
    // 1. Register User A
    const regA = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Creator Alpha',
        email: 'alpha@example.com',
        password: 'StrongPassword123!',
      },
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.json.success, true);
    assert.equal(regA.json.data.user.email, 'alpha@example.com');
    assert.equal(regA.json.data.user.passwordHash, undefined);
    assert.match(regA.setCookie, /HttpOnly/i);
    assert.match(regA.setCookie, /ourstory_token=/);

    const cookieA = extractCookieValue(regA.setCookie, 'ourstory_token');
    assert.ok(cookieA.startsWith('ourstory_token='));

    // Unauthenticated /me rejected
    const unauthMe = await requestJson(baseUrl, '/api/auth/me');
    assert.equal(unauthMe.status, 401);

    // Authenticated /me succeeds
    const authMe = await requestJson(baseUrl, '/api/auth/me', { cookie: cookieA });
    assert.equal(authMe.status, 200);
    assert.equal(authMe.json.data.user.email, 'alpha@example.com');

    // 2. Log in User A
    const loginA = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        email: 'alpha@example.com',
        password: 'StrongPassword123!',
      },
    });
    assert.equal(loginA.status, 200);
    const loginCookieA = extractCookieValue(loginA.setCookie, 'ourstory_token');
    assert.ok(loginCookieA);

    // Wrong password rejected
    const badLogin = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'alpha@example.com', password: 'WrongPassword!' },
    });
    assert.equal(badLogin.status, 401);

    // 3. Create two independent experiences
    const create1 = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie: loginCookieA,
      body: { title: 'First Anniversary', slug: 'first-anniversary' },
    });
    assert.equal(create1.status, 201);
    const exp1 = create1.json.data.experience;
    assert.equal(exp1.chapters.length, 5);

    const create2 = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie: loginCookieA,
      body: { title: 'Summer Travel Reel', slug: 'summer-travel-reel' },
    });
    assert.equal(create2.status, 201);
    const exp2 = create2.json.data.experience;
    assert.notEqual(exp1._id, exp2._id);

    // 4. Retrieve independently & list
    const listA = await requestJson(baseUrl, '/api/experiences', { cookie: loginCookieA });
    assert.equal(listA.status, 200);
    assert.equal(listA.json.data.experiences.length, 2);

    const get1 = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, { cookie: loginCookieA });
    const get2 = await requestJson(baseUrl, `/api/experiences/${exp2._id}`, { cookie: loginCookieA });
    assert.equal(get1.status, 200);
    assert.equal(get2.status, 200);
    assert.equal(get1.json.data.experience.title, 'First Anniversary');
    assert.equal(get2.json.data.experience.title, 'Summer Travel Reel');

    // 5. Update Experience 1 & verify Experience 2 is unaffected
    const updatedChapters = [...exp1.chapters];
    updatedChapters[0] = {
      ...updatedChapters[0],
      title: 'Updated Chapter One',
      caption: 'Custom editorial caption.',
    };
    const update1 = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, {
      method: 'PUT',
      cookie: loginCookieA,
      body: {
        title: 'First Anniversary Revised',
        chapters: updatedChapters,
        ending: { headline: 'Always ours', accentWord: 'ours' },
      },
    });
    assert.equal(update1.status, 200);
    assert.equal(update1.json.data.experience.title, 'First Anniversary Revised');
    assert.equal(update1.json.data.experience.chapters[0].title, 'Updated Chapter One');

    const get2After = await requestJson(baseUrl, `/api/experiences/${exp2._id}`, { cookie: loginCookieA });
    assert.equal(get2After.status, 200);
    assert.equal(get2After.json.data.experience.title, 'Summer Travel Reel');
    assert.equal(get2After.json.data.experience.chapters[0].title, 'Opening Frame');

    // 6. Unauthorized cross-user access rejected
    const regB = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Creator Beta',
        email: 'beta@example.com',
        password: 'AnotherPassword123!',
      },
    });
    assert.equal(regB.status, 201);
    const cookieB = extractCookieValue(regB.setCookie, 'ourstory_token');

    const listB = await requestJson(baseUrl, '/api/experiences', { cookie: cookieB });
    assert.equal(listB.status, 200);
    assert.equal(listB.json.data.experiences.length, 0);

    const bGetA = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, { cookie: cookieB });
    assert.equal(bGetA.status, 403);

    const bUpdateA = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, {
      method: 'PUT',
      cookie: cookieB,
      body: { title: 'Hijacked' },
    });
    assert.equal(bUpdateA.status, 403);

    const bDeleteA = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, {
      method: 'DELETE',
      cookie: cookieB,
    });
    assert.equal(bDeleteA.status, 403);

    // 7. Validation checks: invalid ObjectId, base64 blocked, invalid chapter count
    const invalidId = await requestJson(baseUrl, '/api/experiences/not-a-valid-id', {
      cookie: loginCookieA,
    });
    assert.equal(invalidId.status, 400);

    const base64Reject = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, {
      method: 'PUT',
      cookie: loginCookieA,
      body: {
        music: { url: 'data:audio/mp3;base64,SUQzAw==' },
      },
    });
    assert.equal(base64Reject.status, 400);

    const emptyChaptersReject = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, {
      method: 'PUT',
      cookie: loginCookieA,
      body: { chapters: [] },
    });
    assert.equal(emptyChaptersReject.status, 400);

    // 8. Asset model creation & cleanup
    const asset = await Asset.create({
      ownerId: authMe.json.data.user.id,
      experienceId: exp1._id,
      provider: 'cloudinary',
      cloudinaryAssetId: 'cld-asset-sample-1',
      publicId: `ourstory/${authMe.json.data.user.id}/${exp1._id}/images/sample-img`,
      secureUrl: `https://res.cloudinary.com/demo/image/upload/v1/ourstory/${authMe.json.data.user.id}/${exp1._id}/images/sample-img.jpg`,
      originalFilename: 'sample-img.jpg',
      resourceType: 'image',
      mimeType: 'image/jpeg',
      format: 'jpg',
      width: 1920,
      height: 1080,
      fileSize: 102400,
    });
    assert.ok(asset._id);

    // Delete exp1 also cleans up its Asset records
    const del1 = await requestJson(baseUrl, `/api/experiences/${exp1._id}`, {
      method: 'DELETE',
      cookie: loginCookieA,
    });
    assert.equal(del1.status, 200);
    assert.equal(await Asset.countDocuments({ experienceId: exp1._id }), 0);

    // 9. Logout invalidates the authenticated session (even if old cookie is replayed!)
    const logoutRes = await requestJson(baseUrl, '/api/auth/logout', {
      method: 'POST',
      cookie: loginCookieA,
    });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.json.data.loggedOut, true);

    const replayAfterLogout = await requestJson(baseUrl, '/api/auth/me', {
      cookie: loginCookieA,
    });
    assert.equal(replayAfterLogout.status, 401);

    const replayExpAfterLogout = await requestJson(baseUrl, '/api/experiences', {
      cookie: loginCookieA,
    });
    assert.equal(replayExpAfterLogout.status, 401);
  });
});
