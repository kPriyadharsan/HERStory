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
      enum: ['cloudinary', 'external', 'placeholder'],
      default: 'cloudinary',
    },
    publicId: {
      type: String,
      required: [true, 'Asset publicId is required.'],
      trim: true,
    },
    secureUrl: {
      type: String,
      required: [true, 'Asset secureUrl is required.'],
      trim: true,
    },
    posterUrl: {
      type: String,
      trim: true,
      default: '',
    },
    resourceType: {
      type: String,
      enum: ['image', 'video', 'audio', 'raw'],
      required: [true, 'Resource type is required.'],
    },
    mimeType: {
      type: String,
      trim: true,
      default: '',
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
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

assetSchema.index({ ownerId: 1, experienceId: 1, createdAt: -1 });
assetSchema.index({ publicId: 1 });

export const Asset = mongoose.models.Asset || mongoose.model('Asset', assetSchema);
