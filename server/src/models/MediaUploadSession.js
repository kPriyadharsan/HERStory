import mongoose from 'mongoose';

const mediaUploadSessionSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    experienceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Experience',
      required: true,
      index: true,
    },
    replaceAssetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      default: null,
    },
    filename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    resourceType: {
      type: String,
      enum: ['image', 'video', 'audio'],
      required: true,
    },
    format: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    totalChunks: {
      type: Number,
      required: true,
      min: 1,
      max: 500,
    },
    totalBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    receivedChunks: {
      type: [Number],
      default: [],
    },
    width: {
      type: Number,
      default: null,
    },
    height: {
      type: Number,
      default: null,
    },
    duration: {
      type: Number,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 2 * 60 * 60 * 1000),
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const MediaUploadSession =
  mongoose.models.MediaUploadSession ||
  mongoose.model('MediaUploadSession', mediaUploadSessionSchema);
