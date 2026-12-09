import mongoose from 'mongoose';

const mediaUploadChunkSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MediaUploadSession',
      required: true,
      index: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    data: {
      type: Buffer,
      required: true,
    },
    bytes: {
      type: Number,
      required: true,
      min: 1,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 2 * 60 * 60 * 1000),
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    versionKey: false,
  }
);

mediaUploadChunkSchema.index({ sessionId: 1, chunkIndex: 1 }, { unique: true });

export const MediaUploadChunk =
  mongoose.models.MediaUploadChunk ||
  mongoose.model('MediaUploadChunk', mediaUploadChunkSchema);
