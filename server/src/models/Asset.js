import mongoose from 'mongoose';

const assetSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required.'],
      index: true,
    },
    experienceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Experience',
      required: [true, 'Experience ID is required.'],
      index: true,
    },
    provider: {
      type: String,
      enum: ['gridfs'],
      default: 'gridfs',
    },
    gridfsFileId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'GridFS file ID is required.'],
      index: true,
    },
    filename: {
      type: String,
      required: [true, 'Filename is required.'],
      trim: true,
      maxlength: 255,
    },
    resourceType: {
      type: String,
      enum: ['image', 'video', 'audio'],
      required: [true, 'Resource type is required.'],
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required.'],
      trim: true,
      lowercase: true,
    },
    format: {
      type: String,
      required: [true, 'Format is required.'],
      trim: true,
      lowercase: true,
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
    bytes: {
      type: Number,
      required: [true, 'Byte length is required.'],
      min: 1,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

assetSchema.index({ ownerId: 1, experienceId: 1, createdAt: -1 });

export const Asset = mongoose.models.Asset || mongoose.model('Asset', assetSchema);
