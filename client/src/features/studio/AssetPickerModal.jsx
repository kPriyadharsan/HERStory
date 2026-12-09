import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  Music,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { uploadFileToExperience } from '../../services/mediaService.js';
import { getAudioDeliveryUrl, getThumbnailUrl } from '../../utils/cloudinaryUrl.js';
import { MediaRenderer } from '../media/MediaRenderer.jsx';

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
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}

export function AssetPickerModal({
  isOpen = false,
  experienceId,
  assets = [],
  filterKind = 'all',
  selectionMode = true,
  allowMultiSelect = false,
  onSelect,
  onSelectMultiple,
  onAssetCreated,
  onAssetReplaced,
  onDeleteAsset,
  onClose,
}) {
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [previewAsset, setPreviewAsset] = useState(null);
  const [activeFilter, setActiveFilter] = useState(filterKind);
  const [selectedIds, setSelectedIds] = useState([]);
  const [inUseConflict, setInUseConflict] = useState(null);

  if (!isOpen) return null;

  const effectiveFilter = selectionMode ? filterKind : activeFilter;
  const filtered = assets.filter((asset) => {
    if (effectiveFilter === 'all') return true;
    if (effectiveFilter === 'visual') {
      return asset.resourceType === 'image' || asset.resourceType === 'video';
    }
    return asset.resourceType === effectiveFilter;
  });

  const handleUploadFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length || !experienceId) return;

    setUploading(true);
    setProgress(0);
    setError('');
    setSuccessMessage('');

    try {
      const created = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setUploadStatus(
          files.length > 1
            ? `Uploading ${i + 1}/${files.length}: ${file.name}`
            : `Uploading ${file.name}`
        );

        const asset = await uploadFileToExperience({
          experienceId,
          file,
          onProgress: (pct) => {
            const overall = Math.round(((i + pct / 100) / files.length) * 100);
            setProgress(overall);
          },
        });
        created.push(asset);
        onAssetCreated?.(asset);
      }

      setSuccessMessage(
        created.length > 1
          ? `Uploaded ${created.length} media assets to Cloudinary.`
          : `Uploaded ${created[0]?.originalFilename || 'media'} to Cloudinary. Preview or click Select below.`
      );
    } catch (err) {
      setError(err.message || 'Failed to upload file to Cloudinary.');
    } finally {
      setUploading(false);
      setUploadStatus('');
    }
  };

  const handleUploadInputChange = async (event) => {
    const files = event.target.files;
    event.target.value = '';
    await handleUploadFiles(files);
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    if (uploading || replacingId) return;
    await handleUploadFiles(event.dataTransfer?.files);
  };

  const handleReplaceAsset = async (assetId, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !experienceId) return;

    setReplacingId(assetId);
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
      if ((previewAsset?._id || previewAsset?.id) === assetId) {
        setPreviewAsset(updatedAsset);
      }
      setSuccessMessage(
        `Replaced media with ${updatedAsset.originalFilename || file.name}.`
      );
    } catch (err) {
      setError(err.message || 'Failed to replace media asset.');
    } finally {
      setReplacingId('');
    }
  };

  const handleAttemptDelete = async (asset, force = false) => {
    if (typeof onDeleteAsset !== 'function') return;
    const assetId = asset._id || asset.id;

    setDeletingId(assetId);
    setError('');
    setSuccessMessage('');

    try {
      await onDeleteAsset(assetId, force ? { force: true } : {});
      setInUseConflict(null);
      setSelectedIds((prev) => prev.filter((id) => id !== assetId));
      if ((previewAsset?._id || previewAsset?.id) === assetId) {
        setPreviewAsset(null);
      }
      setSuccessMessage(`Deleted ${asset.originalFilename || asset.filename}.`);
    } catch (err) {
      if (err?.status === 409 || err?.code === 'ASSET_IN_USE') {
        setInUseConflict({
          asset,
          references: err.details?.references || [],
        });
      } else {
        setError(err.message || 'Failed to delete media asset.');
      }
    } finally {
      setDeletingId('');
    }
  };

  const toggleMultiSelect = (assetId) => {
    setSelectedIds((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId]
    );
  };

  const handleApplySelectedMultiple = () => {
    const chosen = filtered.filter((asset) =>
      selectedIds.includes(asset._id || asset.id)
    );
    if (!chosen.length) return;
    onSelectMultiple?.(chosen);
    setSelectedIds([]);
    onClose?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Experience Media Library"
      className="fixed inset-0 z-50 bg-[#080808]/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
    >
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          if (e.currentTarget === e.target) setDragActive(false);
        }}
        onDrop={handleDrop}
        className={`w-full max-w-5xl max-h-[88vh] bg-[#0D0D0F] border flex flex-col transition-colors ${
          dragActive ? 'border-[#F5E027]' : 'border-white/15'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-ui text-[10px] uppercase tracking-[0.22em] text-[#F5E027]">
              Cloudinary Asset Library
            </p>
            <h3 className="font-serif-editorial text-2xl text-[#F5F3EE]">
              Experience Media Library ({filtered.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!selectionMode ? (
              <div className="flex items-center border border-white/15 bg-[#080808]">
                {['all', 'image', 'video', 'audio'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveFilter(tab)}
                    className={`px-2.5 py-1.5 font-ui text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                      activeFilter === tab
                        ? 'bg-[#F5E027] text-[#080808] font-semibold'
                        : 'text-[#8E8C88] hover:text-[#F5F3EE]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            ) : null}

            {selectionMode && allowMultiSelect && selectedIds.length > 0 ? (
              <button
                type="button"
                onClick={handleApplySelectedMultiple}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Add Selected ({selectedIds.length})</span>
              </button>
            ) : null}

            {experienceId ? (
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? `Uploading ${progress}%` : 'Upload Media'}</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,audio/aac,audio/mp4,.mp3,.wav,.aac,.m4a"
                  disabled={uploading || Boolean(replacingId)}
                  onChange={handleUploadInputChange}
                  className="sr-only"
                />
              </label>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Media Library"
              className="p-2 border border-white/15 text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Upload Progress Bar */}
        {uploading || replacingId ? (
          <div className="px-5 py-2 border-b border-white/10 bg-[#080808] space-y-1">
            <div className="flex items-center justify-between text-[10px] font-ui text-[#8E8C88]">
              <span>{uploadStatus || 'Uploading to Cloudinary...'}</span>
              <span className="text-[#F5E027]">{progress}%</span>
            </div>
            <div className="h-1 w-full bg-white/10">
              <div
                style={{ width: `${progress}%` }}
                className="h-full bg-[#F5E027] transition-all duration-150"
              />
            </div>
          </div>
        ) : null}

        {/* Status Feedback */}
        {successMessage ? (
          <div className="mx-5 mt-4 border border-[#F5E027]/40 bg-[#F5E027]/10 px-4 py-2.5 text-xs text-[#F5E027] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        ) : null}

        {error ? (
          <div className="mx-5 mt-4 border border-red-400/45 bg-red-950/30 px-4 py-2.5 text-xs text-red-200">
            {error}
          </div>
        ) : null}

        {/* Explicit Safe-Unlink Confirmation when Asset is In Use */}
        {inUseConflict ? (
          <div className="mx-5 mt-4 border border-[#F5E027]/50 bg-[#14120B] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#F5E027] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-[#F5F3EE]">
                  &ldquo;{inUseConflict.asset.originalFilename || inUseConflict.asset.filename}&rdquo; is
                  currently referenced by this experience.
                </p>
                {inUseConflict.references?.length ? (
                  <p className="text-[#8E8C88]">
                    Active references: {inUseConflict.references.join(', ')}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setInUseConflict(null)}
                className="px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
              >
                Keep Asset
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => handleAttemptDelete(inUseConflict.asset, true)}
                className="px-3 py-1.5 bg-red-500/90 text-white font-ui text-[10px] uppercase tracking-[0.16em] font-semibold cursor-pointer disabled:opacity-50"
              >
                Unlink &amp; Delete Permanently
              </button>
            </div>
          </div>
        ) : null}

        {/* Grid / Empty State */}
        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="py-16 text-center space-y-2 border border-dashed border-white/12">
              <p className="font-serif-editorial italic text-2xl text-[#F5F3EE]/80">
                No {effectiveFilter === 'all' ? 'media files' : effectiveFilter} uploaded yet.
              </p>
              <p className="font-ui text-xs text-[#8E8C88]">
                Drag &amp; drop photographs, videos, or audio files here to upload directly to Cloudinary.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((asset) => {
                const assetId = asset._id || asset.id;
                const secureUrl = asset.secureUrl || asset.streamUrl || '';
                const durationLabel = formatDuration(asset.duration);
                const isReplacing = replacingId === assetId;
                const isDeleting = deletingId === assetId;
                const displayName = asset.originalFilename || asset.filename;
                const bytes = asset.fileSize ?? asset.bytes;
                const isSelected = selectedIds.includes(assetId);

                return (
                  <div
                    key={assetId}
                    className={`border bg-[#080808] flex flex-col overflow-hidden ${
                      isSelected ? 'border-[#F5E027]' : 'border-white/12'
                    }`}
                  >
                    <div className="aspect-video bg-[#080808] relative overflow-hidden">
                      {asset.resourceType === 'audio' ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 text-center">
                          <Music className="w-7 h-7 text-[#F5E027]" />
                          <audio
                            src={getAudioDeliveryUrl(secureUrl)}
                            controls
                            preload="metadata"
                            className="w-full h-8"
                          />
                        </div>
                      ) : (
                        <MediaRenderer
                          media={{
                            assetId,
                            url: secureUrl,
                            kind: asset.resourceType,
                            format: asset.format,
                          }}
                          shouldPlay={false}
                          preloadMode="metadata"
                          thumbnail={asset.resourceType === 'image'}
                          controls={asset.resourceType === 'video'}
                        />
                      )}

                      <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#080808]/85 border border-white/15 font-ui text-[9px] uppercase tracking-[0.18em] text-[#F5E027]">
                        {asset.resourceType} · {asset.format}
                      </span>

                      {selectionMode && allowMultiSelect ? (
                        <button
                          type="button"
                          onClick={() => toggleMultiSelect(assetId)}
                          aria-label={`Select ${displayName}`}
                          className={`absolute top-2 right-2 w-6 h-6 border flex items-center justify-center cursor-pointer ${
                            isSelected
                              ? 'bg-[#F5E027] border-[#F5E027] text-[#080808]'
                              : 'bg-[#080808]/80 border-white/30 text-transparent hover:border-[#F5E027]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>

                    <div className="p-3.5 space-y-3 border-t border-white/10">
                      <div className="space-y-1">
                        <p className="font-ui text-xs text-[#F5F3EE] truncate" title={displayName}>
                          {displayName}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-ui text-[10px] text-[#8E8C88]">
                          <span>{formatBytes(bytes)}</span>
                          {durationLabel ? <span>{durationLabel}</span> : null}
                          {asset.width && asset.height ? (
                            <span>
                              {asset.width}×{asset.height}
                            </span>
                          ) : null}
                          <span>{formatUploadDate(asset.createdAt)}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewAsset(asset)}
                            title="Preview asset"
                            className="p-1.5 border border-white/15 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <label
                            title="Replace Cloudinary asset"
                            className="p-1.5 border border-white/15 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] cursor-pointer"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${isReplacing ? 'animate-spin' : ''}`}
                            />
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,audio/aac,audio/mp4,.mp3,.wav,.aac,.m4a"
                              disabled={Boolean(replacingId) || uploading}
                              onChange={(e) => handleReplaceAsset(assetId, e)}
                              className="sr-only"
                            />
                          </label>

                          {typeof onDeleteAsset === 'function' ? (
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleAttemptDelete(asset, false)}
                              title="Delete asset from Cloudinary and MongoDB"
                              className="p-1.5 border border-white/15 text-[#8E8C88] hover:text-red-300 hover:border-red-400/50 cursor-pointer disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : null}
                        </div>

                        {selectionMode && typeof onSelect === 'function' ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelect(asset);
                              onClose?.();
                            }}
                            className="px-3 py-1.5 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.16em] font-semibold cursor-pointer"
                          >
                            Select
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Inline Full Asset Preview Lightbox */}
      {previewAsset ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-[#080808]/95 flex flex-col p-6"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <p className="font-ui text-xs text-[#F5F3EE]">
                {previewAsset.originalFilename || previewAsset.filename}
              </p>
              <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                {previewAsset.mimeType} · {formatBytes(previewAsset.fileSize ?? previewAsset.bytes)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {selectionMode && typeof onSelect === 'function' ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelect(previewAsset);
                    setPreviewAsset(null);
                    onClose?.();
                  }}
                  className="px-3 py-1.5 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] font-semibold cursor-pointer"
                >
                  Use This Media
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setPreviewAsset(null)}
                className="px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 py-6 flex items-center justify-center">
            {previewAsset.resourceType === 'audio' ? (
              <div className="p-8 border border-white/15 bg-[#0D0D0F] w-full max-w-md space-y-4 text-center">
                <Music className="w-10 h-10 text-[#F5E027] mx-auto" />
                <p className="font-serif-editorial text-2xl text-[#F5F3EE]">
                  {previewAsset.originalFilename || previewAsset.filename}
                </p>
                <audio
                  src={getAudioDeliveryUrl(previewAsset.secureUrl || previewAsset.streamUrl)}
                  controls
                  autoPlay
                  className="w-full"
                />
              </div>
            ) : (
              <div className="w-full h-full max-w-4xl">
                <MediaRenderer
                  media={{
                    assetId: previewAsset._id || previewAsset.id,
                    url: previewAsset.secureUrl || previewAsset.streamUrl,
                    posterUrl:
                      previewAsset.resourceType === 'video'
                        ? getThumbnailUrl(previewAsset.secureUrl, 'video', { width: 960 })
                        : '',
                    kind: previewAsset.resourceType,
                    format: previewAsset.format,
                  }}
                  objectFit="contain"
                  controls={previewAsset.resourceType === 'video'}
                />
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default AssetPickerModal;
