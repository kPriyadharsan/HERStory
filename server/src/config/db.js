import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const DEFAULT_DB_NAME = 'ourstory';
const MONGO_SCHEME_REGEX = /^mongodb(?:\+srv)?:\/\//i;
const PLACEHOLDER_TOKENS = [
  '<username>',
  '<password>',
  '<cluster>',
  '<cluster-url>',
];

let listenersRegistered = false;

export function isPlaceholderUri(uri) {
  if (!uri || typeof uri !== 'string') return true;
  const trimmed = uri.trim();
  if (!trimmed) return true;
  return PLACEHOLDER_TOKENS.some((token) => trimmed.includes(token));
}

export function redactMongoUri(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/(mongodb(?:\+srv)?:\/\/)([^/@\s]+@)/gi, '$1<redacted>@');
}

function parseMongoUriMetadata(uri) {
  const trimmed = uri.trim();
  if (!MONGO_SCHEME_REGEX.test(trimmed)) {
    throw new Error(
      'MONGODB_URI must start with "mongodb://" or "mongodb+srv://".'
    );
  }

  const withoutScheme = trimmed.replace(MONGO_SCHEME_REGEX, '');
  const queryIdx = withoutScheme.indexOf('?');
  const hashIdx = withoutScheme.indexOf('#');
  const firstDelimiterAfterAuthority = [queryIdx, hashIdx]
    .filter((i) => i !== -1)
    .reduce((min, i) => Math.min(min, i), withoutScheme.length);

  if (withoutScheme.slice(firstDelimiterAfterAuthority).includes('@')) {
    throw new Error(
      'MONGODB_URI password contains unencoded reserved characters (?, #). URL-encode the password.'
    );
  }

  const beforeQuery = withoutScheme.slice(0, firstDelimiterAfterAuthority);
  const firstSlash = beforeQuery.indexOf('/');
  const lastAtBeforeQuery = beforeQuery.lastIndexOf('@');

  if (firstSlash !== -1 && lastAtBeforeQuery > firstSlash) {
    throw new Error(
      'MONGODB_URI password contains unencoded reserved characters (:, /, ?, #, [, ]). URL-encode the password.'
    );
  }

  const authorityEnd = firstSlash !== -1 ? firstSlash : beforeQuery.length;
  const authority = beforeQuery.slice(0, authorityEnd);
  const atIndices = [];
  for (let i = 0; i < authority.length; i += 1) {
    if (authority[i] === '@') atIndices.push(i);
  }

  if (atIndices.length > 1) {
    throw new Error(
      'MONGODB_URI contains an unencoded "@" inside credentials. URL-encode special password characters (e.g. "@" -> "%40").'
    );
  }

  const hostPart =
    atIndices.length === 1 ? authority.slice(atIndices[0] + 1) : authority;
  if (!hostPart) {
    throw new Error('MONGODB_URI is missing the cluster hostname.');
  }

  if (atIndices.length === 1) {
    const userInfo = authority.slice(0, atIndices[0]);
    const colonIdx = userInfo.indexOf(':');
    if (colonIdx <= 0 || colonIdx === userInfo.length - 1) {
      throw new Error(
        'MONGODB_URI credentials must include both username and password.'
      );
    }
    const rawPass = userInfo.slice(colonIdx + 1);
    if (/^['"]|['"]$/.test(rawPass) || /\s/.test(rawPass)) {
      throw new Error(
        'MONGODB_URI password contains quotes or whitespace. Remove wrapping quotes and URL-encode spaces.'
      );
    }
    if (/[:/?#[\]]/.test(rawPass)) {
      throw new Error(
        'MONGODB_URI password contains unencoded reserved characters (:, /, ?, #, [, ]). URL-encode the password.'
      );
    }
  }

  const rest = withoutScheme.slice(authorityEnd);
  const pathOnly = rest.split('?')[0].replace(/^\/+/, '').trim();

  return {
    host: hostPart,
    databaseName: pathOnly || '',
  };
}

function classifyMongoError(err) {
  const safeMessage = redactMongoUri(err?.message || 'Unknown database error');
  const code = err?.code;
  const codeName = err?.codeName || '';

  if (
    code === 8000 ||
    codeName === 'AtlasError' ||
    /bad auth|authentication failed/i.test(safeMessage)
  ) {
    return {
      safeMessage,
      hint: 'MongoDB authentication failed. Verify the Atlas Database Access username/password (not your Atlas account login), ensure special password characters are URL-encoded, and verify user permissions.',
    };
  }

  if (/querySrv|ENOTFOUND|EAI_AGAIN/i.test(safeMessage)) {
    return {
      safeMessage,
      hint: 'DNS/SRV lookup failed for the MongoDB cluster hostname. Verify the cluster URL in MONGODB_URI and local DNS connectivity.',
    };
  }

  if (
    err?.name === 'MongoServerSelectionError' ||
    /ETIMEDOUT|ECONNREFUSED|IP|whitelist|allowlist/i.test(safeMessage)
  ) {
    return {
      safeMessage,
      hint: 'Unable to reach MongoDB servers. Verify Atlas Network Access IP allowlist (e.g. your current IP or 0.0.0.0/0 for dev) and confirm the cluster is active.',
    };
  }

  return {
    safeMessage,
    hint: 'Check MONGODB_URI formatting and MongoDB Atlas cluster availability.',
  };
}

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log(
      `[db] Connected to MongoDB (database: ${mongoose.connection.name || DEFAULT_DB_NAME}).`
    );
  });

  mongoose.connection.on('reconnected', () => {
    console.log('[db] Reconnected to MongoDB.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', redactMongoUri(err?.message || String(err)));
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected.');
  });
}

export async function connectDatabase(uriOverride = '') {
  const uri = (uriOverride || env.mongodbUri || '').trim();

  if (isPlaceholderUri(uri)) {
    throw new Error(
      'MONGODB_URI is missing or still contains placeholder tokens in server/.env.'
    );
  }

  const { host, databaseName } = parseMongoUriMetadata(uri);

  mongoose.set('strictQuery', true);
  registerConnectionListeners();

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      ...(databaseName ? {} : { dbName: DEFAULT_DB_NAME }),
    });
    console.log(
      `[db] MongoDB connection verified (host: ${host}, database: ${mongoose.connection.name || databaseName || DEFAULT_DB_NAME}).`
    );
    return true;
  } catch (err) {
    const { safeMessage, hint } = classifyMongoError(err);
    console.error(`[db] Failed to connect to MongoDB (host: ${host}): ${safeMessage}`);
    console.error(`[db] Diagnostic hint: ${hint}`);
    throw new Error(`MongoDB connection failed: ${safeMessage}`);
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;

  if (readyState === 0 && isPlaceholderUri(env.mongodbUri)) {
    return {
      configured: false,
      connected: false,
      state: 'unconfigured',
      readyState: 0,
    };
  }

  return {
    configured: true,
    connected: readyState === 1,
    state: READY_STATE_LABELS[readyState] || 'unknown',
    readyState,
  };
}
