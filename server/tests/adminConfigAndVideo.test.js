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
import { env } from '../src/config/env.js';
import { hasAdminAccess } from '../src/middleware/authMiddleware.js';
import { Asset } from '../src/models/Asset.js';
import { Experience } from '../src/models/Experience.js';
import { User } from '../src/models/User.js';

const TEST_CLOUD_NAME = 'test-ourstory-cloud';
const TEST_API_KEY = 'test-api-key';
const TEST_API_SECRET = 'test-api-secret-for-admin-tests';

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

function buildSimulatedCloudinaryVideoResult(
  authData,
  { format = 'mp4', bytes = 1572864, duration = 6.4, width = 1920, height = 1080 } = {}
) {
  const version = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryUpload(
    { public_id: authData.publicId, version },
    TEST_API_SECRET
  );
  return {
    asset_id: `cld-vid-${Math.random().toString(36).slice(2, 10)}`,
    public_id: authData.publicId,
    version,
    signature,
    resource_type: 'video',
    format,
    bytes,
    duration,
    width,
    height,
    secure_url: `https://res.cloudinary.com/${TEST_CLOUD_NAME}/video/upload/v${version}/${authData.publicId}.${format}`,
  };
}

describe('Admin Configuration, Direct Video Upload & Role Authorization', () => {
  let mongod;
  let server;
  let baseUrl;
  let originalEnvSnapshot;
  let origPing;
  let origResource;
  let origDestroy;
  let destroyedPublicIds = [];
  let remoteResources = new Map();
  let pingResult = { status: 'ok', rate_limit_allowed: 500, rate_limit_remaining: 499 };

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri(), { dbName: 'ourstory_admin_test' });

    configureCloudinary({
      cloudName: TEST_CLOUD_NAME,
      apiKey: TEST_API_KEY,
      apiSecret: TEST_API_SECRET,
    });

    originalEnvSnapshot = {
      devAdminAccess: env.devAdminAccess,
      isProduction: env.isProduction,
      nodeEnv: env.nodeEnv,
      maxBytes: env.adminUploadLimits.maxVideoBytes,
      maxDuration: env.adminUploadLimits.maxVideoDurationSeconds,
    };

    origPing = cloudinary.api.ping;
    origResource = cloudinary.api.resource;
    origDestroy = cloudinary.uploader.destroy;

    cloudinary.api.ping = async () => {
      if (pingResult instanceof Error) {
        throw pingResult;
      }
      return pingResult;
    };

    cloudinary.api.resource = async (publicId, options = {}) => {
      if (options?.resource_type !== 'video') {
        throw new Error('Expected video resource_type');
      }
      const entry = remoteResources.get(publicId);
      if (!entry) {
        const err = new Error('Resource not found');
        err.http_code = 404;
        throw err;
      }
      return entry;
    };

    cloudinary.uploader.destroy = async (publicId) => {
      destroyedPublicIds.push(publicId);
      return { result: 'ok' };
    };

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    cloudinary.api.ping = origPing;
    cloudinary.api.resource = origResource;
    cloudinary.uploader.destroy = origDestroy;
    env.devAdminAccess = originalEnvSnapshot.devAdminAccess;
    env.isProduction = originalEnvSnapshot.isProduction;
    env.nodeEnv = originalEnvSnapshot.nodeEnv;
    env.adminUploadLimits.maxVideoBytes = originalEnvSnapshot.maxBytes;
    env.adminUploadLimits.maxVideoDurationSeconds = originalEnvSnapshot.maxDuration;

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('rejects unauthenticated requests to all admin endpoints', async () => {
    const endpoints = [
      ['/api/admin/system-status', 'GET'],
      ['/api/admin/experience', 'GET'],
      ['/api/admin/media/video-signature', 'POST'],
      ['/api/admin/media/register-video', 'POST'],
      ['/api/admin/media/video', 'DELETE'],
    ];

    for (const [path, method] of endpoints) {
      const res = await requestJson(baseUrl, path, { method });
      assert.equal(res.status, 401, `Expected 401 on ${method} ${path}`);
    }
  });

  it('enforces persisted admin role vs development-only DEV_ADMIN_ACCESS override', async () => {
    env.nodeEnv = 'development';
    env.isProduction = false;
    env.devAdminAccess = true;

    const regRes = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Creator User',
        email: 'creator-admin-test@example.com',
        password: 'Password123!',
      },
    });
    assert.equal(regRes.status, 201);
    const cookie = extractCookieValue(regRes.setCookie, 'ourstory_token');
    const userId = regRes.json.data.user.id;
    assert.equal(regRes.json.data.user.role, 'user');
    assert.equal(regRes.json.data.user.adminAccess.allowed, true);
    assert.equal(regRes.json.data.user.adminAccess.mode, 'dev-override');

    // Allowed when DEV_ADMIN_ACCESS=true & non-production
    const okStatus = await requestJson(baseUrl, '/api/admin/system-status', { cookie });
    assert.equal(okStatus.status, 200);
    assert.equal(okStatus.json.data.server, 'connected');
    assert.equal(okStatus.json.data.mongodb, 'connected');
    assert.equal(okStatus.json.data.cloudinary, 'connected');
    assert.equal(okStatus.json.data.details.adminAccessMode, 'dev-override');

    // Denied when DEV_ADMIN_ACCESS=false for standard user
    env.devAdminAccess = false;
    const deniedStatus = await requestJson(baseUrl, '/api/admin/system-status', { cookie });
    assert.equal(deniedStatus.status, 403);
    assert.equal(deniedStatus.json.error.code, 'ADMIN_ACCESS_REQUIRED');

    // Production guard: DEV_ADMIN_ACCESS cannot bypass role in production
    env.isProduction = true;
    env.nodeEnv = 'production';
    env.devAdminAccess = true;
    assert.equal(hasAdminAccess({ role: 'user' }), false);
    const prodDenied = await requestJson(baseUrl, '/api/admin/experience', { cookie });
    assert.equal(prodDenied.status, 403);

    // Promote user to persisted admin role -> allowed in production
    await User.findByIdAndUpdate(userId, { role: 'admin' });
    const freshLogin = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        email: 'creator-admin-test@example.com',
        password: 'Password123!',
      },
    });
    assert.equal(freshLogin.status, 200);
    const adminCookie = extractCookieValue(freshLogin.setCookie, 'ourstory_token');
    const prodAllowed = await requestJson(baseUrl, '/api/admin/system-status', {
      cookie: adminCookie,
    });
    assert.equal(prodAllowed.status, 200);
    assert.equal(prodAllowed.json.data.details.adminAccessMode, 'persisted-admin');

    // Restore non-production dev mode for remaining workflow tests
    env.nodeEnv = 'test';
    env.isProduction = false;
    env.devAdminAccess = true;
    await User.findByIdAndUpdate(userId, { role: 'user' });
  });

  it('initializes 5 default chapters, signs direct upload, verifies with Cloudinary, replaces, and deletes cleanly', async () => {
    env.nodeEnv = 'test';
    env.isProduction = false;
    env.devAdminAccess = true;
    destroyedPublicIds = [];
    remoteResources.clear();

    const loginRes = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        email: 'creator-admin-test@example.com',
        password: 'Password123!',
      },
    });
    assert.equal(loginRes.status, 200);
    const cookie = extractCookieValue(loginRes.setCookie, 'ourstory_token');

    // 1. Fetch admin experience -> auto-initializes 5 empty-placeholder chapters (no local /media/)
    const workspaceRes = await requestJson(baseUrl, '/api/admin/experience', { cookie });
    assert.equal(workspaceRes.status, 200);
    const { experience } = workspaceRes.json.data;
    assert.equal(experience.chapters.length, 5);
    assert.deepEqual(
      experience.chapters.map((c) => c.title),
      ['DAWN', 'BREEZE', 'GAZE', 'TIDE', 'BLOOM']
    );
    for (const ch of experience.chapters) {
      assert.equal(ch.primaryMedia.url, '');
    }

    // 2. Reject invalid file format or oversized file before signing
    const badMime = await requestJson(baseUrl, '/api/admin/media/video-signature', {
      method: 'POST',
      cookie,
      body: {
        experienceId: experience._id,
        chapterId: 'ch-1',
        mimeType: 'image/jpeg',
        fileSize: 50000,
      },
    });
    assert.equal(badMime.status, 400);

    const oversized = await requestJson(baseUrl, '/api/admin/media/video-signature', {
      method: 'POST',
      cookie,
      body: {
        experienceId: experience._id,
        chapterId: 'ch-1',
        mimeType: 'video/mp4',
        fileSize: 25 * 1024 * 1024,
      },
    });
    assert.equal(oversized.status, 413);

    // 3. Request valid direct Cloudinary upload signature for Chapter I (DAWN)
    const sigRes = await requestJson(baseUrl, '/api/admin/media/video-signature', {
      method: 'POST',
      cookie,
      body: {
        experienceId: experience._id,
        chapterId: 'ch-1',
        mimeType: 'video/mp4',
        fileSize: 1572864,
        originalFilename: 'dawn-look.mp4',
      },
    });
    assert.equal(sigRes.status, 200);
    const sigData = sigRes.json.data;
    assert.equal(sigData.resourceType, 'video');
    assert.ok(sigData.folder.endsWith(`/experiences/${experience._id}/chapters/dawn`));
    assert.equal(sigData.publicId, `${sigData.folder}/${sigData.uploadPublicId}`);
    assert.ok(sigData.signature);
    assert.ok(sigData.uploadToken);

    // 4. Reject spoofed duration > 15s from authoritative Cloudinary resource check
    const tooLongSig = await requestJson(baseUrl, '/api/admin/media/video-signature', {
      method: 'POST',
      cookie,
      body: {
        experienceId: experience._id,
        chapterId: 'ch-1',
        mimeType: 'video/mp4',
        fileSize: 1024000,
        originalFilename: 'long.mp4',
      },
    });
    const tooLongResult = buildSimulatedCloudinaryVideoResult(tooLongSig.json.data, {
      duration: 24.5,
    });
    remoteResources.set(tooLongSig.json.data.publicId, {
      ...tooLongResult,
      bytes: 1024000,
      duration: 24.5,
    });
    const longRegRes = await requestJson(baseUrl, '/api/admin/media/register-video', {
      method: 'POST',
      cookie,
      body: {
        uploadToken: tooLongSig.json.data.uploadToken,
        cloudinaryResult: tooLongResult,
      },
    });
    assert.equal(longRegRes.status, 400);
    assert.equal(longRegRes.json.error.code, 'VIDEO_DURATION_EXCEEDED');

    // 5. Register valid video for Chapter I
    const validResult = buildSimulatedCloudinaryVideoResult(sigData, {
      format: 'mp4',
      bytes: 1572864,
      duration: 6.4,
    });
    remoteResources.set(sigData.publicId, validResult);

    const regRes = await requestJson(baseUrl, '/api/admin/media/register-video', {
      method: 'POST',
      cookie,
      body: {
        uploadToken: sigData.uploadToken,
        cloudinaryResult: validResult,
      },
    });
    assert.equal(regRes.status, 201);
    const firstAsset = regRes.json.data.asset;
    assert.equal(firstAsset.chapterId, 'ch-1');
    assert.equal(firstAsset.resourceType, 'video');
    assert.equal(firstAsset.secureUrl, validResult.secure_url);
    assert.equal(regRes.json.data.experience.chapters[0].primaryMedia.url, validResult.secure_url);

    // Verify persistence in MongoDB
    const savedAsset = await Asset.findById(firstAsset.id).lean();
    assert.ok(savedAsset);
    assert.equal(savedAsset.chapterId, 'ch-1');
    const savedExp = await Experience.findById(experience._id).lean();
    assert.equal(savedExp.chapters[0].primaryMedia.assetId, firstAsset.id);

    // 6. Replace Chapter I video -> cleans up old Cloudinary asset & preserves working replacement
    const replaceSig = await requestJson(baseUrl, '/api/admin/media/video-signature', {
      method: 'POST',
      cookie,
      body: {
        experienceId: experience._id,
        chapterId: 'ch-1',
        mimeType: 'video/webm',
        fileSize: 950000,
        originalFilename: 'dawn-look-v2.webm',
      },
    });
    assert.equal(replaceSig.status, 200);
    const replaceResult = buildSimulatedCloudinaryVideoResult(replaceSig.json.data, {
      format: 'webm',
      bytes: 950000,
      duration: 8.2,
    });
    remoteResources.set(replaceSig.json.data.publicId, replaceResult);

    const replaceReg = await requestJson(baseUrl, '/api/admin/media/register-video', {
      method: 'POST',
      cookie,
      body: {
        uploadToken: replaceSig.json.data.uploadToken,
        cloudinaryResult: replaceResult,
      },
    });
    assert.equal(replaceReg.status, 201);
    assert.equal(replaceReg.json.data.oldAssetDeleted, true);
    assert.ok(destroyedPublicIds.includes(firstAsset.publicId));
    assert.equal(await Asset.findById(firstAsset.id), null);
    assert.equal(
      replaceReg.json.data.experience.chapters[0].primaryMedia.url,
      replaceResult.secure_url
    );

    // 7. Failed replacement preserves existing video
    const badReplaceRes = await requestJson(baseUrl, '/api/admin/media/register-video', {
      method: 'POST',
      cookie,
      body: {
        uploadToken: replaceSig.json.data.uploadToken,
        cloudinaryResult: {
          ...replaceResult,
          signature: 'invalid-tampered-signature',
        },
      },
    });
    assert.equal(badReplaceRes.status, 403);
    const afterFailedExp = await Experience.findById(experience._id).lean();
    assert.equal(afterFailedExp.chapters[0].primaryMedia.url, replaceResult.secure_url);

    // 8. Delete Chapter I video cleanly
    const deleteRes = await requestJson(baseUrl, '/api/admin/media/video', {
      method: 'DELETE',
      cookie,
      body: {
        experienceId: experience._id,
        chapterId: 'ch-1',
      },
    });
    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.json.data.cloudinaryDeleted, true);
    assert.ok(destroyedPublicIds.includes(replaceResult.public_id));
    assert.equal(deleteRes.json.data.experience.chapters[0].primaryMedia.url, '');
    assert.equal(await Asset.findById(replaceReg.json.data.asset.id), null);
  });

  it('reports Cloudinary disconnected state accurately when account ping fails', async () => {
    env.nodeEnv = 'test';
    env.isProduction = false;
    env.devAdminAccess = true;

    const loginRes = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        email: 'creator-admin-test@example.com',
        password: 'Password123!',
      },
    });
    const cookie = extractCookieValue(loginRes.setCookie, 'ourstory_token');

    pingResult = new Error('Invalid Cloudinary credentials');
    const errStatus = await requestJson(baseUrl, '/api/admin/system-status', { cookie });
    assert.equal(errStatus.status, 200);
    assert.equal(errStatus.json.data.server, 'connected');
    assert.equal(errStatus.json.data.mongodb, 'connected');
    assert.equal(errStatus.json.data.cloudinary, 'error');
    assert.match(errStatus.json.data.details.cloudinaryMessage, /Invalid Cloudinary/);

    pingResult = { status: 'ok', rate_limit_allowed: 500, rate_limit_remaining: 499 };
  });
});
