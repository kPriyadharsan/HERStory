/**
 * Optional non-destructive migration utility: transfers legacy MongoDB GridFS
 * assets into Cloudinary and updates Asset + Experience references.
 *
 * Usage:
 *   node src/scripts/migrateGridfsToCloudinary.js --dry-run
 *   node src/scripts/migrateGridfsToCloudinary.js
 */
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { getGridFSBucket } from '../config/gridfs.js';
import { Asset } from '../models/Asset.js';
import { Experience } from '../models/Experience.js';

const FOLDER_BY_TYPE = {
  image: 'images',
  video: 'videos',
  audio: 'audio',
};

function uploadStreamToCloudinary({ readStream, folder, publicId, resourceType }) {
  return new Promise((resolve, reject) => {
    const cloudType = resourceType === 'audio' ? 'video' : resourceType;
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId.split('/').pop(),
        resource_type: cloudType,
        overwrite: false,
      },
      (err, result) => {
        if (err) return reject(err);
        return resolve(result);
      }
    );

    readStream.on('error', reject);
    readStream.pipe(uploadStream);
  });
}

function updateExperienceUrls(experienceDoc, assetId, newSecureUrl) {
  let changed = false;
  const targetId = String(assetId);
  const patchRef = (ref) => {
    if (ref && String(ref.assetId) === targetId) {
      ref.url = newSecureUrl;
      changed = true;
    }
  };

  (experienceDoc.chapters || []).forEach((ch) => {
    patchRef(ch.primaryMedia);
    patchRef(ch.heroPreviewMedia);
    patchRef(ch.posterMedia);
    (ch.gallery || []).forEach(patchRef);
  });
  (experienceDoc.gallery || []).forEach(patchRef);
  patchRef(experienceDoc.music);
  patchRef(experienceDoc.ending?.finalMedia);

  return changed;
}

export async function runGridfsToCloudinaryMigration({ dryRun = true } = {}) {
  const legacyAssets = await Asset.find({
    provider: 'gridfs',
    gridfsFileId: { $ne: null },
  });

  const summary = {
    dryRun,
    totalFound: legacyAssets.length,
    migrated: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  if (legacyAssets.length === 0) {
    return summary;
  }

  if (!dryRun && !isCloudinaryConfigured()) {
    throw new Error('Cloudinary credentials must be configured before running live migration.');
  }

  const bucket = getGridFSBucket();

  for (const asset of legacyAssets) {
    if (asset.provider === 'cloudinary' && asset.publicId && asset.secureUrl) {
      summary.skipped += 1;
      continue;
    }

    const folderSegment = FOLDER_BY_TYPE[asset.resourceType] || 'images';
    const folder = `ourstory/${asset.ownerId}/${asset.experienceId}/${folderSegment}`;
    const publicId = `${folder}/migrated-${asset._id}-${crypto.randomBytes(3).toString('hex')}`;

    if (dryRun) {
      console.log(
        `[dry-run] Would migrate Asset ${asset._id} (${asset.originalFilename || asset.mimeType}) -> ${publicId}`
      );
      summary.migrated += 1;
      continue;
    }

    try {
      const readStream = bucket.openDownloadStream(asset.gridfsFileId);
      const result = await uploadStreamToCloudinary({
        readStream,
        folder,
        publicId,
        resourceType: asset.resourceType,
      });

      asset.provider = 'cloudinary';
      asset.cloudinaryAssetId = result.asset_id || '';
      asset.publicId = result.public_id;
      asset.secureUrl = result.secure_url;
      asset.version = result.version || null;
      asset.folder = folder;
      await asset.save();

      const exp = await Experience.findById(asset.experienceId);
      if (exp && updateExperienceUrls(exp, asset._id, result.secure_url)) {
        await exp.save();
      }

      // Never delete original GridFS media automatically
      summary.migrated += 1;
    } catch (err) {
      summary.failed += 1;
      summary.errors.push({ assetId: asset._id.toString(), message: err.message });
      console.error(`[migrate] Failed for Asset ${asset._id}:`, err.message);
    }
  }

  return summary;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`) {
  const dryRun = process.argv.includes('--dry-run');
  connectDatabase()
    .then(async (connected) => {
      if (!connected || mongoose.connection.readyState !== 1) {
        throw new Error('MONGODB_URI must be configured to run migration.');
      }
      const result = await runGridfsToCloudinaryMigration({ dryRun });
      console.log('[migrate] Summary:', JSON.stringify(result, null, 2));
    })
    .catch((err) => {
      console.error('[migrate] Fatal error:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await disconnectDatabase();
    });
}
