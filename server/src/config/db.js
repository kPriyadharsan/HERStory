import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const isPlaceholderUri = (uri) =>
  !uri || uri.includes('<username>') || uri.includes('<cluster>');

export async function connectDatabase() {
  if (isPlaceholderUri(env.mongodbUri)) {
    if (env.isProduction) {
      throw new Error('MONGODB_URI must be configured in production.');
    }
    console.warn(
      '[db] MONGODB_URI is not configured. Running in degraded mode without a database connection.'
    );
    return false;
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    console.log('[db] Connected to MongoDB.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected.');
  });

  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 5000,
  });

  return true;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  if (isPlaceholderUri(env.mongodbUri)) {
    return {
      configured: false,
      state: 'unconfigured',
      readyState: 0,
    };
  }

  const readyState = mongoose.connection.readyState;
  return {
    configured: true,
    state: READY_STATE_LABELS[readyState] || 'unknown',
    readyState,
  };
}
