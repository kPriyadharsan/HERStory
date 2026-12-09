import assert from 'node:assert/strict';
import http from 'node:http';
import { after, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import {
  connectDatabase,
  getDatabaseStatus,
  isPlaceholderUri,
  redactMongoUri,
} from '../src/config/db.js';

describe('MongoDB Connection Configuration, Redaction & Startup Readiness Suite', () => {
  after(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });

  it('redacts credentials safely and rejects missing, placeholder, or malformed URIs', async () => {
    const redacted = redactMongoUri(
      'Error connecting to mongodb+srv://alice:s3cr3tPass@herstory.aqiydin.mongodb.net/ourstory'
    );
    assert.equal(redacted.includes('s3cr3tPass'), false);
    assert.equal(redacted.includes('alice'), false);
    assert.ok(redacted.includes('mongodb+srv://<redacted>@herstory.aqiydin.mongodb.net/ourstory'));

    assert.equal(isPlaceholderUri(''), true);
    assert.equal(
      isPlaceholderUri('mongodb+srv://<username>:<password>@<cluster-url>/ourstory'),
      true
    );
    assert.equal(
      isPlaceholderUri('mongodb+srv://user:pass@cluster.mongodb.net/ourstory'),
      false
    );

    await assert.rejects(
      () => connectDatabase('mongodb+srv://<username>:<password>@<cluster-url>/ourstory'),
      /placeholder/i
    );
    await assert.rejects(
      () => connectDatabase('https://not-mongo.example.com'),
      /mongodb:\/\//i
    );
    await assert.rejects(
      () => connectDatabase('mongodb+srv://user:p@ssword@herstory.aqiydin.mongodb.net/ourstory'),
      /unencoded "@"/i
    );
    await assert.rejects(
      () => connectDatabase('mongodb+srv://user:pass/word@herstory.aqiydin.mongodb.net/ourstory'),
      /unencoded reserved/i
    );
  });

  it('reports degraded /api/health and blocks DB-dependent routes when MongoDB is disconnected', async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    const dbStatus = getDatabaseStatus();
    assert.equal(dbStatus.connected, false);
    assert.equal(dbStatus.state, 'disconnected');

    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    try {
      const healthRes = await fetch(`${baseUrl}/api/health`);
      const healthJson = await healthRes.json();
      assert.equal(healthRes.status, 503);
      assert.equal(healthJson.success, false);
      assert.equal(healthJson.data.status, 'degraded');
      assert.equal(healthJson.data.database.connected, false);
      assert.ok(healthJson.data.timestamp);
      assert.equal(JSON.stringify(healthJson).includes('mongodb'), false);

      const authRes = await fetch(`${baseUrl}/api/auth/me`);
      const authJson = await authRes.json();
      assert.equal(authRes.status, 503);
      assert.equal(authJson.error.code, 'DATABASE_UNAVAILABLE');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
