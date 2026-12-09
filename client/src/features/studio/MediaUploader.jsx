import {
  CheckCircle2,
  Eye,
  FolderOpen,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { uploadFileToExperience } from '../../services/mediaService.js';
import { getThumbnailUrl } from '../../utils/cloudinaryUrl.js';
import { MediaRenderer } from '../media/MediaRenderer.jsx';
import { AssetPickerModal } from './AssetPickerModal.jsx';

function formatBytes(bytes) {
  if (!bytes || typeof bytes !== 'number') return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatUploadDate(iso) {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

function buildAppliedMediaPayload(asset) {
  const assetId = asset._id || asset.id;
  const url = asset.secureUrl || asset.streamUrl || '';
  return {
    assetId,
    kind: asset.resourceType,
    format:
      asset.format ||
      (asset.resourceType === 'audio' ? 'mp3' : asset.resourceType === 'video' ? 'mp4' : 'jpg'),
    url,
    posterAssetId: '',
    posterUrl: '',
  };
}

function detectFileKind(file) {
  if (!file) return 'image';
  if (file.type?.startsWith('audio/')) return 'audio';
  if (file.type?.startsWith('video/')) return 'video';
  if (/\.(mp3|wav|aac|m4a)$/i.test(file.name || '')) return 'audio';
  if (/\.(mp4|webm)$/i.test(file.name || '')) return 'video';
  return 'image';
}

export function MediaUploader({
  experienceId,
  label = 'Media',
  accept = 'image/jpeg,image/png,image/webp,video/mp4,video/webm',
  kindHint = 'visual',
  multiple = false,
  autoApply = true,
  currentMedia,
  assets = [],
  onApplyMedia,
  onApplyMultipleMedia,
  onAssetCreated,
  onAssetReplaced,
  onDeleteAsset,
  onClear,
}) {
  const [uploading, setUploading] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [queueStatus, setQueueStatus] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [previewBeforeAssociate, setPreviewBeforeAssociate] = useState(false);
  const [stagedItems, setStagedItems] = useState([]);
  const [lightboxAsset, setLightboxAsset] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const dropInputRef = useRef(null);

  useEffect(() => {
    return () => {
      stagedItems.forEach((item) => {
        if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
      });
    };
  }, [stagedItems]);

  const currentAsset = useMemo(() => {
    const id = currentMedia?.assetId;
    if (!id || String(id).startsWith('placeholder-')) return null;
    return assets.find((item) => (item._id || item.id) === id) || null;
  }, [assets, currentMedia?.assetId]);

  const hasAssignedMedia = Boolean(
    currentMedia?.url ||
      (currentMedia?.assetId && !String(currentMedia.assetId).startsWith('placeholder-'))
  );

  const clearStaged = () => {
    stagedItems.forEach((item) => {
      if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
    });
    setStagedItems([]);
  };

  const uploadBatch = async (files) => {
    if (!files?.length) return;
    if (!experienceId) {
      setError('Experience ID is missing — wait for workspace to load or refresh.');
      return;
    }

    const batch = multiple ? files : [files[0]];
    setUploading(true);
    setProgress(0);
    setError('');
    setSuccessMessage('');

    const uploadedAssets = [];
    try {
      for (let i = 0; i < batch.length; i += 1) {
        const file = batch[i];
        setQueueStatus(
          batch.length > 1
            ? `Uploading ${i + 1}/${batch.length}: ${file.name}`
            : `Uploading ${file.name}`
        );

        const asset = await uploadFileToExperience({
          experienceId,
          file,
          onProgress: (pct) => {
            const overall = Math.round(((i + pct / 100) / batch.length) * 100);
            setProgress(overall);
          },
        });

        uploadedAssets.push(asset);
        onAssetCreated?.(asset);
      }

      if (autoApply) {
        if (multiple && typeof onApplyMultipleMedia === 'function') {
          onApplyMultipleMedia(uploadedAssets.map(buildAppliedMediaPayload));
        } else {
          uploadedAssets.forEach((asset) => {
            onApplyMedia?.(buildAppliedMediaPayload(asset));
          });
        }
      }

      clearStaged();
      setSuccessMessage(
        uploadedAssets.length > 1
          ? `Uploaded ${uploadedAssets.length} files to Cloudinary.`
          : `Uploaded ${uploadedAssets[0]?.originalFilename || 'media'} to Cloudinary.`
      );
    } catch (err) {
      setError(err.message || 'Cloudinary upload failed.');
    } finally {
      setUploading(false);
      setQueueStatus('');
    }
  };

  const handleSelectedFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;

    setError('');
    setSuccessMessage('');

    if (previewBeforeAssociate || !autoApply) {
      clearStaged();
      const nextStaged = (multiple ? files : [files[0]]).map((file) => ({
        file,
        kind: detectFileKind(file),
        objectUrl: URL.createObjectURL(file),
      }));
      setStagedItems(nextStaged);
      return;
    }

    await uploadBatch(files);
  };

  const handleFileInputChange = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    await handleSelectedFiles(files);
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    if (uploading || replacing) return;
    await handleSelectedFiles(event.dataTransfer?.files);
  };

  const handleReplaceCurrentAsset = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const assetId = currentAsset?._id || currentAsset?.id || currentMedia?.assetId;
    if (!file || !experienceId || !assetId || String(assetId).startsWith('placeholder-')) {
      return;
    }

    setReplacing(true);
    setProgress(0);
    setError('');
    setSuccessMessage('');

    try {
      const updatedAsset = await uploadFileToExperience({
        experienceId,
        file,
        replaceAssetId: assetId,
        onProgress: setProgress,
      });
      onAssetReplaced?.(updatedAsset);
      setSuccessMessage(
        `Replaced media with ${updatedAsset.originalFilename || file.name}.`
      );
    } catch (err) {
      setError(err.message || 'Failed to replace media asset.');
    } finally {
      setReplacing(false);
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
          {label}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.16em] font-semibold hover:opacity-90 cursor-pointer">
            <Upload className="w-3 h-3" />
            <span>{uploading ? `Uploading ${progress}%` : multiple ? 'Upload Files' : 'Upload'}</span>
            <input
              ref={dropInputRef}
              type="file"
              accept={accept}
              multiple={multiple}
              disabled={uploading || replacing}
              onChange={handleFileInputChange}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors cursor-pointer"
          >
            <FolderOpen className="w-3 h-3" />
            <span>Media Library</span>
          </button>

          {currentAsset && !replacing ? (
            <label
              title="Replace assigned Cloudinary asset safely"
              className="inline-flex items-center gap-1 px-2 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Replace</span>
              <input
                type="file"
                accept={accept}
                disabled={uploading || replacing}
                onChange={handleReplaceCurrentAsset}
                className="sr-only"
              />
            </label>
          ) : null}

          {hasAssignedMedia && typeof onClear === 'function' ? (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 px-2 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88] hover:text-red-300 hover:border-red-400/50 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragActive(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragActive(false);
        }}
        onDrop={handleDrop}
        className={`border border-dashed px-3 py-2.5 transition-colors flex flex-wrap items-center justify-between gap-2 ${
          dragActive
            ? 'border-[#F5E027] bg-[#F5E027]/10'
            : 'border-white/15 bg-[#080808]/60 hover:border-white/30'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Upload className="w-3.5 h-3.5 text-[#F5E027] shrink-0" />
          <p className="font-ui text-[11px] text-[#8E8C88] truncate">
            {dragActive
              ? 'Release to upload directly to Cloudinary'
              : multiple
                ? 'Drag & drop files here or browse to add frames'
                : 'Drag & drop file here or browse from your device'}
          </p>
        </div>

        <label className="inline-flex items-center gap-1.5 font-ui text-[10px] text-[#8E8C88] cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={previewBeforeAssociate}
            onChange={(e) => setPreviewBeforeAssociate(e.target.checked)}
            className="accent-[#F5E027]"
          />
          <span>Preview before applying</span>
        </label>
      </div>

      {/* Staged Local Preview Before Association */}
      {stagedItems.length > 0 ? (
        <div className="border border-[#F5E027]/50 bg-[#080808] p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5E027]">
              Preview Before Association ({stagedItems.length})
            </span>
            <button
              type="button"
              onClick={clearStaged}
              aria-label="Discard staged media"
              className="text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {stagedItems.map((item, idx) => (
              <div
                key={`${item.file.name}-${idx}`}
                className="border border-white/12 bg-[#0D0D0F] p-2 flex items-center gap-2.5"
              >
                <div className="w-16 aspect-video bg-[#080808] shrink-0 overflow-hidden flex items-center justify-center">
                  {item.kind === 'video' ? (
                    <video
                      src={item.objectUrl}
                      muted
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  ) : item.kind === 'audio' ? (
                    <span className="font-ui text-[9px] uppercase text-[#F5E027]">AUDIO</span>
                  ) : (
                    <img
                      src={item.objectUrl}
                      alt={item.file.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-ui text-[11px] text-[#F5F3EE] truncate">
                    {item.file.name}
                  </p>
                  <p className="font-ui text-[10px] text-[#8E8C88]">
                    {item.kind} · {formatBytes(item.file.size)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={clearStaged}
              className="px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => uploadBatch(stagedItems.map((item) => item.file))}
              className="px-3.5 py-1.5 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.16em] font-semibold disabled:opacity-50 cursor-pointer"
            >
              {uploading ? `Uploading ${progress}%` : 'Upload & Associate'}
            </button>
          </div>
        </div>
      ) : null}

      {/* Progress Bar */}
      {uploading || replacing ? (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-ui text-[#8E8C88]">
            <span className="truncate">{queueStatus || 'Transferring directly to Cloudinary...'}</span>
            <span className="text-[#F5E027]">{progress}%</span>
          </div>
          <div className="h-1 w-full bg-white/10 overflow-hidden">
            <div
              style={{ width: `${progress}%` }}
              className="h-full bg-[#F5E027] transition-all duration-150"
            />
          </div>
        </div>
      ) : null}

      {/* Success / Error Feedback */}
      {successMessage ? (
        <div className="flex items-center gap-2 text-[11px] text-[#F5E027] bg-[#F5E027]/8 border border-[#F5E027]/30 px-2.5 py-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{successMessage}</span>
        </div>
      ) : null}

      {error ? (
        <p className="text-[11px] text-red-300 leading-snug bg-red-950/30 border border-red-400/40 px-2.5 py-1.5">
          {error}
        </p>
      ) : null}

      {/* Assigned Asset Metadata Chip */}
      {currentAsset ? (
        <div className="border border-white/10 bg-[#080808]/80 px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {currentAsset.resourceType !== 'audio' ? (
              <img
                src={getThumbnailUrl(currentAsset.secureUrl, currentAsset.resourceType, {
                  width: 120,
                })}
                alt={currentAsset.originalFilename}
                className="w-10 h-7 object-cover bg-[#0D0D0F] shrink-0"
              />
            ) : null}
            <div className="min-w-0">
              <p className="font-ui text-[11px] text-[#F5F3EE] truncate">
                {currentAsset.originalFilename || currentAsset.filename}
              </p>
              <p className="font-ui text-[10px] text-[#8E8C88] flex flex-wrap gap-x-2">
                <span>
                  {currentAsset.resourceType} · {currentAsset.format}
                </span>
                <span>{formatBytes(currentAsset.fileSize ?? currentAsset.bytes)}</span>
                {formatDuration(currentAsset.duration) ? (
                  <span>{formatDuration(currentAsset.duration)}</span>
                ) : null}
                {formatUploadDate(currentAsset.createdAt) ? (
                  <span>{formatUploadDate(currentAsset.createdAt)}</span>
                ) : null}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLightboxAsset(currentAsset)}
            title="Preview assigned asset"
            className="p-1.5 border border-white/15 text-[#8E8C88] hover:text-[#F5E027] hover:border-[#F5E027] cursor-pointer shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      {/* Inline Quick Preview Lightbox */}
      {lightboxAsset ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-[#080808]/95 flex flex-col p-6"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <p className="font-ui text-xs text-[#F5F3EE]">
                {lightboxAsset.originalFilename || lightboxAsset.filename}
              </p>
              <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                {lightboxAsset.mimeType} ·{' '}
                {formatBytes(lightboxAsset.fileSize ?? lightboxAsset.bytes)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxAsset(null)}
              className="px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] cursor-pointer"
            >
              Close Preview
            </button>
          </div>
          <div className="flex-1 min-h-0 py-6 flex items-center justify-center">
            {lightboxAsset.resourceType === 'audio' ? (
              <audio
                src={lightboxAsset.secureUrl || lightboxAsset.streamUrl}
                controls
                autoPlay
                className="w-full max-w-md"
              />
            ) : (
              <div className="w-full h-full max-w-4xl">
                <MediaRenderer
                  media={{
                    assetId: lightboxAsset._id || lightboxAsset.id,
                    url: lightboxAsset.secureUrl || lightboxAsset.streamUrl,
                    kind: lightboxAsset.resourceType,
                    format: lightboxAsset.format,
                  }}
                  objectFit="contain"
                  controls={lightboxAsset.resourceType === 'video'}
                />
              </div>
            )}
          </div>
        </div>
      ) : null}

      <AssetPickerModal
        isOpen={pickerOpen}
        experienceId={experienceId}
        assets={assets}
        filterKind={kindHint}
        selectionMode
        allowMultiSelect={multiple && typeof onApplyMultipleMedia === 'function'}
        onSelect={(asset) => onApplyMedia?.(buildAppliedMediaPayload(asset))}
        onSelectMultiple={(selectedAssets) =>
          onApplyMultipleMedia?.(selectedAssets.map(buildAppliedMediaPayload))
        }
        onAssetCreated={onAssetCreated}
        onAssetReplaced={onAssetReplaced}
        onDeleteAsset={onDeleteAsset}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}

export default MediaUploader;
