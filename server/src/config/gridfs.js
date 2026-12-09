import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export const MEDIA_BUCKET_NAME = 'media';

export function getGridFSBucket() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new ApiError(
      503,
      'Database connection is not ready for GridFS media operations.',
      'DATABASE_UNAVAILABLE'
    );
  }

  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: MEDIA_BUCKET_NAME,
  });
}

export function writeBufferToGridFS({
  buffer,
  filename,
  contentType,
  metadata = {},
}) {
  return new Promise((resolve, reject) => {
    const bucket = getGridFSBucket();
    const uploadStream = bucket.openUploadStream(filename, {
      contentType,
      metadata,
    });

    uploadStream.on('error', (err) => reject(err));
    uploadStream.on('finish', () => resolve(uploadStream.id));
    uploadStream.end(buffer);
  });
}

export async function deleteGridFSFile(fileId) {
  if (!fileId) return;
  try {
    const bucket = getGridFSBucket();
    const objectId =
      typeof fileId === 'string' ? new mongoose.Types.ObjectId(fileId) : fileId;
    await bucket.delete(objectId);
  } catch (err) {
    // Ignore missing file errors so asset cleanup remains idempotent
    if (!String(err?.message || '').toLowerCase().includes('file not found')) {
      throw err;
    }
  }
}
