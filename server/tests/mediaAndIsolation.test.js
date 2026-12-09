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

const TEST_CLOUD_NAME = 'test-ourstory-cloud';
const TEST_API_KEY = 'test-api-key';
const TEST_API_SECRET = 'test-api-secret-for-unit-tests';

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

function buildSimulatedCloudinaryResult(
  authData,
  { format, bytes, width, height, duration, originalFilename } = {}
) {
  const version = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryUpload(
    { public_id: authData.publicId, version },
    TEST_API_SECRET
  );
  const ext = format || 'jpg';
  return {
    asset_id: `cld-${Math.random().toString(36).slice(2, 12)}`,
    public_id: authData.publicId,
    version,
    signature,
    resource_type: authData.resourceType,
    format: ext,
    bytes: bytes || 245760,
    width: width ?? null,
    height: height ?? null,
    duration: duration ?? null,
    original_filename: originalFilename || 'uploaded-file',
    secure_url: `https://res.cloudinary.com/${TEST_CLOUD_NAME}/${authData.resourceType}/upload/v${version}/${authData.publicId}.${ext}`,
  };
}

async function signedUploadFlow(
  baseUrl,
  cookie,
  { experienceId, mediaCategory, mimeType, originalFilename, fileSize, format, width, height, duration }
) {
  const sigRes = await requestJson(baseUrl, '/api/media/signature', {
    method: 'POST',
    cookie,
    body: { experienceId, mediaCategory, mimeType, originalFilename, fileSize },
  });
  assert.equal(sigRes.status, 200);
  const authData = sigRes.json.data;

  const cloudinaryResult = buildSimulatedCloudinaryResult(authData, {
    format,
    bytes: fileSize,
    width,
    height,
    duration,
    originalFilename,
  });

  const regRes = await requestJson(baseUrl, '/api/media/register', {
    method: 'POST',
    cookie,
    body: {
      uploadToken: authData.uploadToken,
      cloudinaryResult,
    },
  });
  return { sigRes, regRes, authData, cloudinaryResult };
}

describe('Cloudinary Signed Upload, Metadata Persistence, Security Isolation & Lifecycle Suite', () => {
  let mongod;
  let server;
  let baseUrl;
  let originalDestroy;
  const destroyedCalls = [];

  before(async () => {
    configureCloudinary({
      cloudName: TEST_CLOUD_NAME,
      apiKey: TEST_API_KEY,
      apiSecret: TEST_API_SECRET,
    });

    originalDestroy = cloudinary.uploader.destroy;
    cloudinary.uploader.destroy = async (publicId, options) => {
      destroyedCalls.push({ publicId, options });
      return { result: 'ok' };
    };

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

  it('passes Tests A-F: signed image/video/audio uploads, per-experience isolation, security checks, safe replacement, and reference-checked deletion', async () => {
    // Setup User A & User B
    const regA = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Creator A', email: 'creatora@example.com', password: 'PasswordA123!' },
    });
    const regB = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Creator B', email: 'creatorb@example.com', password: 'PasswordB123!' },
    });
    assert.equal(regA.status, 201);
    assert.equal(regB.status, 201);

    const cookieA = extractCookieValue(regA.setCookie, 'ourstory_token');
    const cookieB = extractCookieValue(regB.setCookie, 'ourstory_token');

    // User A creates two independent experiences; User B creates one experience
    const expA1 = (
      await requestJson(baseUrl, '/api/experiences', {
        method: 'POST',
        cookie: cookieA,
        body: { title: 'Experience One', slug: 'experience-one' },
      })
    ).json.data.experience;

    const expA2 = (
      await requestJson(baseUrl, '/api/experiences', {
        method: 'POST',
        cookie: cookieA,
        body: { title: 'Experience Two', slug: 'experience-two' },
      })
    ).json.data.experience;

    const expB1 = (
      await requestJson(baseUrl, '/api/experiences', {
        method: 'POST',
        cookie: cookieB,
        body: { title: 'User B Story', slug: 'user-b-story' },
      })
    ).json.data.experience;

    // TEST A: Image upload, Cloudinary folder structure & MongoDB metadata + chapter association
    const imgFlow = await signedUploadFlow(baseUrl, cookieA, {
      experienceId: expA1._id,
      mediaCategory: 'image',
      mimeType: 'image/jpeg',
      originalFilename: 'sunset-walk.jpg',
      fileSize: 512000,
      format: 'jpg',
      width: 1920,
      height: 1080,
    });
    assert.equal(imgFlow.regRes.status, 201);
    const imgAsset = imgFlow.regRes.json.data.asset;
    assert.equal(imgAsset.provider, 'cloudinary');
    assert.equal(imgAsset.resourceType, 'image');
    assert.equal(imgAsset.originalFilename, 'sunset-walk.jpg');
    assert.equal(imgAsset.fileSize, 512000);
    assert.ok(imgAsset.folder.includes(`/ourstory/${expA1.ownerId}/${expA1._id}/images`.slice(1)));
    assert.equal(imgFlow.authData.resourceType, 'image');

    // Assign image to chapter 1 and verify persistence on reload
    const updatedChaptersA1 = expA1.chapters.map((ch, idx) =>
      idx === 0
        ? {
            ...ch,
            primaryMedia: {
              ...ch.primaryMedia,
              assetId: imgAsset._id,
              kind: 'image',
              format: 'jpg',
              url: imgAsset.secureUrl,
            },
          }
        : ch
    );
    const saveChRes = await requestJson(baseUrl, `/api/experiences/${expA1._id}`, {
      method: 'PUT',
      cookie: cookieA,
      body: { chapters: updatedChaptersA1 },
    });
    assert.equal(saveChRes.status, 200);
    assert.equal(saveChRes.json.data.experience.chapters[0].primaryMedia.assetId, imgAsset._id);

    // TEST B: Video upload -> resourceType = video with duration & metadata
    const vidFlow = await signedUploadFlow(baseUrl, cookieA, {
      experienceId: expA1._id,
      mediaCategory: 'video',
      mimeType: 'video/mp4',
      originalFilename: 'ocean-tide.mp4',
      fileSize: 4096000,
      format: 'mp4',
      width: 1920,
      height: 1080,
      duration: 14.8,
    });
    assert.equal(vidFlow.regRes.status, 201);
    const vidAsset = vidFlow.regRes.json.data.asset;
    assert.equal(vidFlow.authData.resourceType, 'video');
    assert.equal(vidAsset.resourceType, 'video');
    assert.equal(vidAsset.duration, 14.8);

    // TEST C: Audio upload -> Cloudinary resourceType = 'video', Asset.resourceType = 'audio'
    const audFlow = await signedUploadFlow(baseUrl, cookieA, {
      experienceId: expA1._id,
      mediaCategory: 'audio',
      mimeType: 'audio/mpeg',
      originalFilename: 'nocturne.mp3',
      fileSize: 1024000,
      format: 'mp3',
      duration: 184.2,
    });
    assert.equal(audFlow.regRes.status, 201);
    const audAsset = audFlow.regRes.json.data.asset;
    assert.equal(audFlow.authData.resourceType, 'video');
    assert.equal(audFlow.authData.mediaCategory, 'audio');
    assert.ok(audFlow.authData.folder.endsWith('/audio'));
    assert.equal(audAsset.resourceType, 'audio');
    assert.equal(audAsset.format, 'mp3');

    // TEST D: Multiple experiences keep completely separate media libraries
    const imgExpA2 = await signedUploadFlow(baseUrl, cookieA, {
      experienceId: expA2._id,
      mediaCategory: 'image',
      mimeType: 'image/png',
      originalFilename: 'exp2-cover.png',
      fileSize: 220000,
      format: 'png',
      width: 1200,
      height: 800,
    });
    assert.equal(imgExpA2.regRes.status, 201);

    const listA1 = await requestJson(baseUrl, `/api/media/experience/${expA1._id}`, {
      cookie: cookieA,
    });
    const listA2 = await requestJson(baseUrl, `/api/media/experience/${expA2._id}`, {
      cookie: cookieA,
    });
    assert.equal(listA1.json.data.assets.length, 3);
    assert.equal(listA2.json.data.assets.length, 1);
    assert.equal(listA2.json.data.assets[0].originalFilename, 'exp2-cover.png');

    // TEST E: Security checks
    // 1. User B cannot get upload signature for User A's experience
    const unauthSig = await requestJson(baseUrl, '/api/media/signature', {
      method: 'POST',
      cookie: cookieB,
      body: {
        experienceId: expA1._id,
        mediaCategory: 'image',
        mimeType: 'image/jpeg',
        originalFilename: 'hack.jpg',
        fileSize: 1000,
      },
    });
    assert.equal(unauthSig.status, 403);

    // 2. User B cannot list, inspect, replace, or delete User A's assets
    const unauthList = await requestJson(baseUrl, `/api/media/experience/${expA1._id}`, {
      cookie: cookieB,
    });
    assert.equal(unauthList.status, 403);

    const unauthGet = await requestJson(baseUrl, `/api/media/${imgAsset._id}`, {
      cookie: cookieB,
    });
    assert.equal(unauthGet.status, 403);

    const unauthDel = await requestJson(baseUrl, `/api/media/${imgAsset._id}`, {
      method: 'DELETE',
      cookie: cookieB,
    });
    assert.equal(unauthDel.status, 403);

    // 3. Spoofed Cloudinary response signature is rejected
    const sigCheck = await requestJson(baseUrl, '/api/media/signature', {
      method: 'POST',
      cookie: cookieA,
      body: {
        experienceId: expA1._id,
        mediaCategory: 'image',
        mimeType: 'image/jpeg',
        originalFilename: 'spoof.jpg',
        fileSize: 12000,
      },
    });
    const forgedResult = buildSimulatedCloudinaryResult(sigCheck.json.data, { format: 'jpg' });
    forgedResult.signature = '0000000000000000000000000000000000000000';
    const spoofRes = await requestJson(baseUrl, '/api/media/register', {
      method: 'POST',
      cookie: cookieA,
      body: {
        uploadToken: sigCheck.json.data.uploadToken,
        cloudinaryResult: forgedResult,
      },
    });
    assert.equal(spoofRes.status, 403);
    assert.equal(spoofRes.json.error.code, 'INVALID_CLOUDINARY_SIGNATURE');

    // 4. Tampered public_id or external URL is rejected
    const tamperedPublicId = buildSimulatedCloudinaryResult(sigCheck.json.data, { format: 'jpg' });
    tamperedPublicId.public_id = `ourstory/${expB1.ownerId}/evil`;
    const publicIdReject = await requestJson(baseUrl, '/api/media/register', {
      method: 'POST',
      cookie: cookieA,
      body: {
        uploadToken: sigCheck.json.data.uploadToken,
        cloudinaryResult: tamperedPublicId,
      },
    });
    assert.equal(publicIdReject.status, 403);
    assert.equal(publicIdReject.json.error.code, 'PUBLIC_ID_MISMATCH');

    const evilUrlResult = buildSimulatedCloudinaryResult(sigCheck.json.data, { format: 'jpg' });
    evilUrlResult.secure_url = 'https://evil.example.com/payload.jpg';
    const urlReject = await requestJson(baseUrl, '/api/media/register', {
      method: 'POST',
      cookie: cookieA,
      body: {
        uploadToken: sigCheck.json.data.uploadToken,
        cloudinaryResult: evilUrlResult,
      },
    });
    assert.equal(urlReject.status, 400);
    assert.equal(urlReject.json.error.code, 'INVALID_CLOUDINARY_URL');

    // TEST F: Safe Replacement & Reference-Checked Deletion
    // Attempting to delete referenced imgAsset without ?force=true returns 409 ASSET_IN_USE
    const refDeleteBlocked = await requestJson(baseUrl, `/api/media/${imgAsset._id}`, {
      method: 'DELETE',
      cookie: cookieA,
    });
    assert.equal(refDeleteBlocked.status, 409);
    assert.equal(refDeleteBlocked.json.error.code, 'ASSET_IN_USE');
    assert.ok(Array.isArray(refDeleteBlocked.json.error.details.references));

    // Replacement with invalid/spoofed upload preserves existing imgAsset and chapter link
    const repSig = await requestJson(baseUrl, '/api/media/signature', {
      method: 'POST',
      cookie: cookieA,
      body: {
        experienceId: expA1._id,
        mediaCategory: 'image',
        mimeType: 'image/webp',
        originalFilename: 'replacement.webp',
        fileSize: 420000,
      },
    });
    assert.equal(repSig.status, 200);
    const badRep = buildSimulatedCloudinaryResult(repSig.json.data, { format: 'webp' });
    badRep.signature = 'invalid-signature-value';
    const badRepRes = await requestJson(baseUrl, `/api/media/${imgAsset._id}/replace`, {
      method: 'POST',
      cookie: cookieA,
      body: {
        uploadToken: repSig.json.data.uploadToken,
        cloudinaryResult: badRep,
      },
    });
    assert.equal(badRepRes.status, 403);
    assert.ok(await Asset.findById(imgAsset._id));

    // Valid replacement updates Chapter 1 reference and destroys old unreferenced asset
    const goodRep = buildSimulatedCloudinaryResult(repSig.json.data, {
      format: 'webp',
      bytes: 420000,
      width: 1920,
      height: 1080,
    });
    const goodRepRes = await requestJson(baseUrl, `/api/media/${imgAsset._id}/replace`, {
      method: 'POST',
      cookie: cookieA,
      body: {
        uploadToken: repSig.json.data.uploadToken,
        cloudinaryResult: goodRep,
      },
    });
    assert.equal(goodRepRes.status, 200);
    const newImgAsset = goodRepRes.json.data.asset;
    assert.notEqual(newImgAsset._id, imgAsset._id);
    assert.equal(goodRepRes.json.data.oldAssetDeleted, true);
    assert.equal(await Asset.findById(imgAsset._id), null);

    const reloadedExpA1 = await requestJson(baseUrl, `/api/experiences/${expA1._id}`, {
      cookie: cookieA,
    });
    assert.equal(reloadedExpA1.json.data.experience.chapters[0].primaryMedia.assetId, newImgAsset._id);
    assert.equal(
      reloadedExpA1.json.data.experience.chapters[0].primaryMedia.url,
      newImgAsset.secureUrl
    );

    // Force-deleting the newly referenced asset unlinks Chapter 1 cleanly and destroys Cloudinary asset
    const forceDelRes = await requestJson(baseUrl, `/api/media/${newImgAsset._id}?force=true`, {
      method: 'DELETE',
      cookie: cookieA,
    });
    assert.equal(forceDelRes.status, 200);
    assert.equal(forceDelRes.json.data.deleted, true);
    assert.ok(destroyedCalls.some((call) => call.publicId === imgAsset.publicId));
    assert.ok(destroyedCalls.some((call) => call.publicId === newImgAsset.publicId));
  });

  it('normalizes Cloudinary errors, rejects invalid sizes/mimes/versions/resourceTypes, and preserves MongoDB state when remote destroy fails', async () => {
    const regErrUser = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'Err Tester', email: 'errtester@example.com', password: 'PasswordErr123!' },
    });
    assert.equal(regErrUser.status, 201);
    const cookie = extractCookieValue(regErrUser.setCookie, 'ourstory_token');

    const exp = (
      await requestJson(baseUrl, '/api/experiences', {
        method: 'POST',
        cookie,
        body: { title: 'Resilience Story', slug: 'resilience-story' },
      })
    ).json.data.experience;

    // 1. Oversized file & unsupported MIME rejected at /signature
    const hugeRes = await requestJson(baseUrl, '/api/media/signature', {
      method: 'POST',
      cookie,
      body: {
        experienceId: exp._id,
        mediaCategory: 'image',
        mimeType: 'image/jpeg',
        originalFilename: 'huge.jpg',
        fileSize: 999 * 1024 * 1024,
      },
    });
    assert.equal(hugeRes.status, 413);
    assert.equal(hugeRes.json.error.code, 'FILE_TOO_LARGE');

    const badMimeRes = await requestJson(baseUrl, '/api/media/signature', {
      method: 'POST',
      cookie,
      body: {
        experienceId: exp._id,
        mediaCategory: 'image',
        mimeType: 'application/x-msdownload',
        originalFilename: 'evil.exe',
        fileSize: 1024,
      },
    });
    assert.equal(badMimeRes.status, 400);
    assert.equal(badMimeRes.json.error.code, 'UNSUPPORTED_MIME_TYPE');

    // 2. Register rejects invalid version and mismatched resource_type cleanly
    const sigRes = await requestJson(baseUrl, '/api/media/signature', {
      method: 'POST',
      cookie,
      body: {
        experienceId: exp._id,
        mediaCategory: 'image',
        mimeType: 'image/jpeg',
        originalFilename: 'valid.jpg',
        fileSize: 20480,
      },
    });
    assert.equal(sigRes.status, 200);
    const auth = sigRes.json.data;

    const badVersionResult = buildSimulatedCloudinaryResult(auth, { format: 'jpg', bytes: 20480 });
    badVersionResult.version = 'not-a-number';
    const badVerRes = await requestJson(baseUrl, '/api/media/register', {
      method: 'POST',
      cookie,
      body: { uploadToken: auth.uploadToken, cloudinaryResult: badVersionResult },
    });
    assert.equal(badVerRes.status, 400);
    assert.equal(badVerRes.json.error.code, 'INVALID_CLOUDINARY_VERSION');

    const badRtResult = buildSimulatedCloudinaryResult(auth, { format: 'jpg', bytes: 20480 });
    badRtResult.resource_type = 'raw';
    const badRtRes = await requestJson(baseUrl, '/api/media/register', {
      method: 'POST',
      cookie,
      body: { uploadToken: auth.uploadToken, cloudinaryResult: badRtResult },
    });
    assert.equal(badRtRes.status, 400);
    assert.equal(badRtRes.json.error.code, 'RESOURCE_TYPE_MISMATCH');

    // 3. Valid registration + idempotent duplicate retry
    const goodResult = buildSimulatedCloudinaryResult(auth, {
      format: 'jpg',
      bytes: 20480,
      originalFilename: 'valid.jpg',
    });
    const reg1 = await requestJson(baseUrl, '/api/media/register', {
      method: 'POST',
      cookie,
      body: { uploadToken: auth.uploadToken, cloudinaryResult: goodResult },
    });
    assert.equal(reg1.status, 201);
    const reg2 = await requestJson(baseUrl, '/api/media/register', {
      method: 'POST',
      cookie,
      body: { uploadToken: auth.uploadToken, cloudinaryResult: goodResult },
    });
    assert.equal(reg2.status, 201);
    assert.equal(reg2.json.data.asset._id, reg1.json.data.asset._id);

    const savedAssetId = reg1.json.data.asset._id;
    await requestJson(baseUrl, `/api/experiences/${exp._id}`, {
      method: 'PUT',
      cookie,
      body: {
        chapters: exp.chapters.map((ch, idx) =>
          idx === 0
            ? {
                ...ch,
                primaryMedia: {
                  ...ch.primaryMedia,
                  assetId: savedAssetId,
                  url: reg1.json.data.asset.secureUrl,
                },
              }
            : ch
        ),
      },
    });

    // 4. Remote Cloudinary destroy error (e.g. 401/429/ETIMEDOUT) normalizes cleanly and keeps DB intact
    const savedDestroy = cloudinary.uploader.destroy;
    try {
      cloudinary.uploader.destroy = async () => {
        const sdkErr = { error: { message: 'Invalid Signature / Credentials', http_code: 401 } };
        throw sdkErr;
      };
      const authFailDel = await requestJson(baseUrl, `/api/media/${savedAssetId}?force=true`, {
        method: 'DELETE',
        cookie,
      });
      assert.equal(authFailDel.status, 502);
      assert.equal(authFailDel.json.error.code, 'CLOUDINARY_AUTH_ERROR');
      assert.ok(await Asset.findById(savedAssetId));

      const stillLinkedExp = await requestJson(baseUrl, `/api/experiences/${exp._id}`, {
        cookie,
      });
      assert.equal(
        stillLinkedExp.json.data.experience.chapters[0].primaryMedia.assetId,
        savedAssetId
      );

      cloudinary.uploader.destroy = async () => {
        const netErr = new Error('connect ETIMEDOUT');
        netErr.code = 'ETIMEDOUT';
        throw netErr;
      };
      const timeoutDel = await requestJson(baseUrl, `/api/media/${savedAssetId}?force=true`, {
        method: 'DELETE',
        cookie,
      });
      assert.equal(timeoutDel.status, 503);
      assert.equal(timeoutDel.json.error.code, 'CLOUDINARY_UNREACHABLE');
    } finally {
      cloudinary.uploader.destroy = savedDestroy;
    }

    // 5. Missing Cloudinary configuration yields 503 CLOUDINARY_NOT_CONFIGURED
    const prevCreds = cloudinary.config();
    try {
      cloudinary.config({ cloud_name: '', api_key: '', api_secret: '' });
      const unconfiguredRes = await requestJson(baseUrl, '/api/media/signature', {
        method: 'POST',
        cookie,
        body: {
          experienceId: exp._id,
          mediaCategory: 'image',
          mimeType: 'image/jpeg',
          originalFilename: 'x.jpg',
          fileSize: 1024,
        },
      });
      assert.equal(unconfiguredRes.status, 503);
      assert.equal(unconfiguredRes.json.error.code, 'CLOUDINARY_NOT_CONFIGURED');
    } finally {
      cloudinary.config(prevCreds);
    }
  });
});
