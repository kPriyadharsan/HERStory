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
      enum: ['cloudinary', 'gridfs'],
      default: 'cloudinary',
    },
    cloudinaryAssetId: {
      type: String,
      trim: true,
      default: '',
    },
    publicId: {
      type: String,
      trim: true,
      default: '',
    },
    secureUrl: {
      type: String,
      trim: true,
      default: '',
    },
    // Optional legacy reference kept strictly for dry-run / non-destructive migration
    gridfsFileId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    resourceType: {
      type: String,
      enum: ['image', 'video', 'audio'],
      required: [true, 'Resource type is required.'],
    },
    format: {
      type: String,
      required: [true, 'Format is required.'],
      trim: true,
      lowercase: true,
    },
    originalFilename: {
      type: String,
      trim: true,
      maxlength: 255,
      default: '',
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required.'],
      trim: true,
      lowercase: true,
    },
    fileSize: {
      type: Number,
      required: [true, 'File size is required.'],
      min: 1,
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
    version: {
      type: Number,
      default: null,
    },
    folder: {
      type: String,
      trim: true,
      default: '',
    },
    chapterId: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

assetSchema.index({ ownerId: 1, experienceId: 1, createdAt: -1 });
assetSchema.index({ experienceId: 1, publicId: 1 });
assetSchema.index({ experienceId: 1, chapterId: 1 });
assetSchema.index({ publicId: 1 }, { sparse: true });

export const Asset = mongoose.models.Asset || mongoose.model('Asset', assetSchema);
