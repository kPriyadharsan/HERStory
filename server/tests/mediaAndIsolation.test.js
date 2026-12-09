import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Asset } from '../src/models/Asset.js';
import { Experience } from '../src/models/Experience.js';
import { MediaUploadChunk } from '../src/models/MediaUploadChunk.js';
import { MediaUploadSession } from '../src/models/MediaUploadSession.js';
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

async function requestStream(baseUrl, path, { cookie, range } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (range) headers.Range = range;

  const res = await fetch(`${baseUrl}${path}`, { headers });
  const arrayBuffer = await res.arrayBuffer();
  return {
    status: res.status,
    headers: res.headers,
    buffer: Buffer.from(arrayBuffer),
  };
}

describe('Task 09 GridFS Base64 Upload, Streaming Range, Isolation & Persistence Suite', () => {
  let mongod;
  let server;
  let baseUrl;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([
      User.init(),
      Experience.init(),
      Asset.init(),
      MediaUploadSession.init(),
      MediaUploadChunk.init(),
    ]);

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

  it('stores 5 images, 2 chunked videos, and 1 audio in GridFS, streams with Range 206, enforces cross-user isolation, supports replace/delete, and persists across reloads', async () => {
    // 1. Register User A & User B
    const regA = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'User A', email: 'usera@example.com', password: 'PasswordA123!' },
    });
    const regB = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: { name: 'User B', email: 'userb@example.com', password: 'PasswordB123!' },
    });
    assert.equal(regA.status, 201);
    assert.equal(regB.status, 201);

    const cookieA = extractCookieValue(regA.setCookie, 'ourstory_token');
    const cookieB = extractCookieValue(regB.setCookie, 'ourstory_token');

    // Create independent experiences
    const expARes = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie: cookieA,
      body: { title: 'User A Story', slug: 'user-a-story' },
    });
    const expBRes = await requestJson(baseUrl, '/api/experiences', {
      method: 'POST',
      cookie: cookieB,
      body: { title: 'User B Story', slug: 'user-b-story' },
    });
    const expA = expARes.json.data.experience;
    const expB = expBRes.json.data.experience;

    // 2. User A uploads 5 images via Base64
    const imageBuffers = [];
    const imageAssets = [];
    for (let i = 0; i < 5; i += 1) {
      const rawBuf = Buffer.from(`IMAGE_BINARY_PAYLOAD_CHAPTER_${i + 1}_XYZ`, 'utf8');
      imageBuffers.push(rawBuf);
      const res = await requestJson(baseUrl, '/api/media/upload', {
        method: 'POST',
        cookie: cookieA,
        body: {
          experienceId: expA._id,
          filename: `chapter-${i + 1}.png`,
          mimeType: 'image/png',
          base64Data: `data:image/png;base64,${rawBuf.toString('base64')}`,
          width: 1920,
          height: 1080,
        },
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.data.asset.provider, 'gridfs');
      assert.equal(res.json.data.asset.bytes, rawBuf.length);
      imageAssets.push(res.json.data.asset);
    }

    // 3. User A uploads 2 videos via chunked Base64 upload
    const videoAssets = [];
    const videoBuffers = [];
    for (let v = 0; v < 2; v += 1) {
      const fullVideo = Buffer.from(
        `VIDEO_${v + 1}_HEADER_` + '0123456789ABCDEF'.repeat(40) + `_END_${v + 1}`,
        'utf8'
      );
      videoBuffers.push(fullVideo);
      const chunkCount = 3;
      const chunkLen = Math.ceil(fullVideo.length / chunkCount);

      const init = await requestJson(baseUrl, '/api/media/uploads/init', {
        method: 'POST',
        cookie: cookieA,
        body: {
          experienceId: expA._id,
          filename: `clip-${v + 1}.mp4`,
          mimeType: 'video/mp4',
          totalChunks: chunkCount,
          totalBytes: fullVideo.length,
          width: 1280,
          height: 720,
          duration: 8.5,
        },
      });
      assert.equal(init.status, 201);
      const uploadId = init.json.data.uploadId;

      for (let c = 0; c < chunkCount; c += 1) {
        const slice = fullVideo.subarray(c * chunkLen, (c + 1) * chunkLen);
        const chunkRes = await requestJson(baseUrl, '/api/media/uploads/chunk', {
          method: 'POST',
          cookie: cookieA,
          body: {
            uploadId,
            chunkIndex: c,
            base64Chunk: slice.toString('base64'),
          },
        });
        assert.equal(chunkRes.status, 200);
      }

      const done = await requestJson(baseUrl, '/api/media/uploads/complete', {
        method: 'POST',
        cookie: cookieA,
        body: { uploadId },
      });
      assert.equal(done.status, 201);
      assert.equal(done.json.data.asset.resourceType, 'video');
      assert.equal(done.json.data.asset.bytes, fullVideo.length);
      assert.equal(done.json.data.asset.duration, 8.5);
      videoAssets.push(done.json.data.asset);
    }

    // 4. User A uploads 1 audio file
    const audioBuf = Buffer.from('ID3_AUDIO_STREAM_BYTES_0123456789', 'utf8');
    const audioRes = await requestJson(baseUrl, '/api/media/upload', {
      method: 'POST',
      cookie: cookieA,
      body: {
        experienceId: expA._id,
        filename: 'theme-score.mp3',
        mimeType: 'audio/mpeg',
        base64Data: audioBuf.toString('base64'),
        duration: 142,
      },
    });
    assert.equal(audioRes.status, 201);
    const audioAsset = audioRes.json.data.asset;
    assert.equal(audioAsset.resourceType, 'audio');
    assert.equal(audioAsset.duration, 142);

    // 5. User B uploads different media to Experience B
    const bImgBuf = Buffer.from('USER_B_PRIVATE_IMAGE', 'utf8');
    const bImgRes = await requestJson(baseUrl, '/api/media/upload', {
      method: 'POST',
      cookie: cookieB,
      body: {
        experienceId: expB._id,
        filename: 'user-b.webp',
        mimeType: 'image/webp',
        base64Data: bImgBuf.toString('base64'),
      },
    });
    assert.equal(bImgRes.status, 201);
    const assetB = bImgRes.json.data.asset;

    // Verify all 9 binaries actually reside in GridFS media.files
    const gridFilesCount = await mongoose.connection.db
      .collection('media.files')
      .countDocuments();
    assert.equal(gridFilesCount, 9);

    // Verify temporary chunks cleaned up
    assert.equal(await MediaUploadChunk.countDocuments(), 0);
    assert.equal(await MediaUploadSession.countDocuments(), 0);

    // 6. Reject invalid MIME type and invalid Base64
    const badMime = await requestJson(baseUrl, '/api/media/upload', {
      method: 'POST',
      cookie: cookieA,
      body: {
        experienceId: expA._id,
        filename: 'malware.exe',
        mimeType: 'application/x-msdownload',
        base64Data: Buffer.from('MZ').toString('base64'),
      },
    });
    assert.equal(badMime.status, 400);

    const badBase64 = await requestJson(baseUrl, '/api/media/upload', {
      method: 'POST',
      cookie: cookieA,
      body: {
        experienceId: expA._id,
        filename: 'broken.png',
        mimeType: 'image/png',
        base64Data: 'not!valid!base64!',
      },
    });
    assert.equal(badBase64.status, 400);

    // 7. Stream & verify exact decoded bytes for image, video seeking (206), and audio
    const imgStream = await requestStream(baseUrl, imageAssets[0].streamUrl, {
      cookie: cookieA,
    });
    assert.equal(imgStream.status, 200);
    assert.equal(imgStream.headers.get('content-type'), 'image/png');
    assert.deepEqual(imgStream.buffer, imageBuffers[0]);

    const videoSeek = await requestStream(baseUrl, videoAssets[0].streamUrl, {
      cookie: cookieA,
      range: 'bytes=10-49',
    });
    assert.equal(videoSeek.status, 206);
    assert.equal(videoSeek.headers.get('accept-ranges'), 'bytes');
    assert.equal(
      videoSeek.headers.get('content-range'),
      `bytes 10-49/${videoBuffers[0].length}`
    );
    assert.deepEqual(videoSeek.buffer, videoBuffers[0].subarray(10, 50));

    const audioStream = await requestStream(baseUrl, audioAsset.streamUrl, {
      cookie: cookieA,
    });
    assert.equal(audioStream.status, 200);
    assert.deepEqual(audioStream.buffer, audioBuf);

    // 8. Cross-user isolation: User B cannot access/list/delete User A's private media
    const unauthStream = await requestStream(baseUrl, imageAssets[0].streamUrl);
    assert.equal(unauthStream.status, 401);

    const userBStreamA = await requestStream(baseUrl, imageAssets[0].streamUrl, {
      cookie: cookieB,
    });
    assert.equal(userBStreamA.status, 403);

    const userBListA = await requestJson(
      baseUrl,
      `/api/media/assets?experienceId=${expA._id}`,
      { cookie: cookieB }
    );
    assert.equal(userBListA.status, 403);

    const userBDeleteA = await requestJson(
      baseUrl,
      `/api/media/assets/${imageAssets[0]._id}`,
      { method: 'DELETE', cookie: cookieB }
    );
    assert.equal(userBDeleteA.status, 403);

    // 9. Customize User A's chapters & theme referencing Asset IDs + persist across reload
    const updatedChaptersA = expA.chapters.map((ch, idx) => ({
      ...ch,
      title: `Custom A ${idx + 1}`,
      accentColor: '#E5B969',
      primaryMedia: {
        ...ch.primaryMedia,
        assetId: idx === 1 ? videoAssets[0]._id : imageAssets[idx]._id,
        kind: idx === 1 ? 'video' : 'image',
        format: idx === 1 ? 'mp4' : 'png',
        url: idx === 1 ? videoAssets[0].streamUrl : imageAssets[idx].streamUrl,
      },
    }));

    const saveA = await requestJson(baseUrl, `/api/experiences/${expA._id}`, {
      method: 'PUT',
      cookie: cookieA,
      body: {
        theme: { accentColor: '#E5B969' },
        music: {
          enabled: true,
          assetId: audioAsset._id,
          url: audioAsset.streamUrl,
          title: 'Theme Score',
          format: 'mp3',
        },
        chapters: updatedChaptersA,
        ending: {
          headline: 'Forever ours',
          finalMedia: {
            assetId: imageAssets[4]._id,
            kind: 'image',
            format: 'png',
            url: imageAssets[4].streamUrl,
          },
        },
      },
    });
    assert.equal(saveA.status, 200);

    // Reload Experience A & B independently
    const reloadA = await requestJson(baseUrl, `/api/experiences/${expA._id}`, {
      cookie: cookieA,
    });
    const reloadB = await requestJson(baseUrl, `/api/experiences/${expB._id}`, {
      cookie: cookieB,
    });
    assert.equal(reloadA.json.data.experience.chapters[0].title, 'Custom A 1');
    assert.equal(
      reloadA.json.data.experience.chapters[1].primaryMedia.assetId,
      videoAssets[0]._id
    );
    assert.equal(reloadA.json.data.experience.music.assetId, audioAsset._id);
    assert.equal(
      reloadA.json.data.experience.ending.finalMedia.assetId,
      imageAssets[4]._id
    );
    assert.equal(reloadB.json.data.experience.chapters[0].title, 'Opening Frame');

    // 10. Media replacement updates GridFS binary and removes old GridFS file
    const replacementBuf = Buffer.from('REPLACED_IMAGE_BYTES_NEW_VERSION', 'utf8');
    const oldGridId = imageAssets[0].gridfsFileId;
    const replaceRes = await requestJson(baseUrl, '/api/media/upload', {
      method: 'POST',
      cookie: cookieA,
      body: {
        experienceId: expA._id,
        filename: 'chapter-1-v2.webp',
        mimeType: 'image/webp',
        base64Data: replacementBuf.toString('base64'),
        replaceAssetId: imageAssets[0]._id,
      },
    });
    assert.equal(replaceRes.status, 201);
    assert.equal(replaceRes.json.data.asset._id, imageAssets[0]._id);
    assert.notEqual(replaceRes.json.data.asset.gridfsFileId, oldGridId);

    const oldGridExists = await mongoose.connection.db
      .collection('media.files')
      .countDocuments({ _id: new mongoose.Types.ObjectId(oldGridId) });
    assert.equal(oldGridExists, 0);

    const replacedStream = await requestStream(baseUrl, imageAssets[0].streamUrl, {
      cookie: cookieA,
    });
    assert.equal(replacedStream.status, 200);
    assert.deepEqual(replacedStream.buffer, replacementBuf);

    // 11. Media deletion removes Asset doc & GridFS file
    const deleteAssetRes = await requestJson(
      baseUrl,
      `/api/media/assets/${imageAssets[2]._id}`,
      { method: 'DELETE', cookie: cookieA }
    );
    assert.equal(deleteAssetRes.status, 200);
    assert.equal(await Asset.countDocuments({ _id: imageAssets[2]._id }), 0);

    const deletedStream = await requestStream(baseUrl, imageAssets[2].streamUrl, {
      cookie: cookieA,
    });
    assert.equal(deletedStream.status, 404);
  });
});
