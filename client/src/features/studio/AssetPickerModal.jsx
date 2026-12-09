import { Eye, Music, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { uploadFileToExperience } from '../../services/mediaService.js';
import { buildMediaStreamUrl } from '../../utils/experienceAdapter.js';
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
  onSelect,
  onAssetCreated,
  onAssetReplaced,
  onDeleteAsset,
  onClose,
}) {
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [previewAsset, setPreviewAsset] = useState(null);
  const [activeFilter, setActiveFilter] = useState(filterKind);

  if (!isOpen) return null;

  const effectiveFilter = selectionMode ? filterKind : activeFilter;
  const filtered = assets.filter((asset) => {
    if (effectiveFilter === 'all') return true;
    if (effectiveFilter === 'visual') {
      return asset.resourceType === 'image' || asset.resourceType === 'video';
    }
    return asset.resourceType === effectiveFilter;
  });

  const handleUploadNew = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !experienceId) return;

    setUploading(true);
    setProgress(0);
    setError('');

    try {
      const asset = await uploadFileToExperience({
        experienceId,
        file,
        onProgress: setProgress,
      });
      onAssetCreated?.(asset);
    } catch (err) {
      setError(err.message || 'Failed to upload file to MongoDB GridFS.');
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceAsset = async (assetId, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !experienceId) return;

    setReplacingId(assetId);
    setProgress(0);
    setError('');

    try {
      const updatedAsset = await uploadFileToExperience({
        experienceId,
        file,
        replaceAssetId: assetId,
        onProgress: setProgress,
      });
      onAssetReplaced?.(updatedAsset);
      if (previewAsset?._id === assetId) {
        setPreviewAsset(updatedAsset);
      }
    } catch (err) {
      setError(err.message || 'Failed to replace media asset.');
    } finally {
      setReplacingId('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="MongoDB GridFS Media Library"
      className="fixed inset-0 z-50 bg-[#080808]/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
    >
      <div className="w-full max-w-5xl max-h-[88vh] bg-[#0D0D0F] border border-white/15 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-ui text-[10px] uppercase tracking-[0.22em] text-[#F5E027]">
              MongoDB GridFS Storage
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

            {experienceId ? (
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? `Uploading ${progress}%` : 'Upload Media'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/mpeg,audio/wav,audio/aac,audio/mp4,.mp3,.wav,.aac,.m4a"
                  disabled={uploading || Boolean(replacingId)}
                  onChange={handleUploadNew}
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

        {uploading || replacingId ? (
          <div className="h-1 w-full bg-white/10">
            <div
              style={{ width: `${progress}%` }}
              className="h-full bg-[#F5E027] transition-all duration-150"
            />
          </div>
        ) : null}

        {error ? (
          <div className="mx-5 mt-4 border border-red-400/45 bg-red-950/30 px-4 py-2.5 text-xs text-red-200">
            {error}
          </div>
        ) : null}

        {/* Grid / Empty State */}
        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="py-16 text-center space-y-2 border border-dashed border-white/12">
              <p className="font-serif-editorial italic text-2xl text-[#F5F3EE]/80">
                No {effectiveFilter === 'all' ? 'media files' : effectiveFilter} stored in GridFS yet.
              </p>
              <p className="font-ui text-xs text-[#8E8C88]">
                Upload images, videos, or audio files directly into this experience&apos;s MongoDB library.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((asset) => {
                const assetId = asset._id || asset.id;
                const streamUrl = asset.streamUrl || buildMediaStreamUrl(assetId);
                const durationLabel = formatDuration(asset.duration);
                const isReplacing = replacingId === assetId;

                return (
                  <div
                    key={assetId}
                    className="border border-white/12 bg-[#080808] flex flex-col overflow-hidden"
                  >
                    <div className="aspect-video bg-[#080808] relative overflow-hidden">
                      {asset.resourceType === 'audio' ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 text-center">
                          <Music className="w-7 h-7 text-[#F5E027]" />
                          <audio
                            src={streamUrl}
                            controls
                            preload="metadata"
                            className="w-full h-8"
                          />
                        </div>
                      ) : (
                        <MediaRenderer
                          media={{
                            assetId,
                            url: streamUrl,
                            kind: asset.resourceType,
                            format: asset.format,
                          }}
                          shouldPlay={false}
                          preloadMode="metadata"
                          controls={asset.resourceType === 'video'}
                        />
                      )}

                      <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#080808]/85 border border-white/15 font-ui text-[9px] uppercase tracking-[0.18em] text-[#F5E027]">
                        {asset.resourceType} · {asset.format}
                      </span>
                    </div>

                    <div className="p-3.5 space-y-3 border-t border-white/10">
                      <div className="space-y-1">
                        <p className="font-ui text-xs text-[#F5F3EE] truncate" title={asset.filename}>
                          {asset.filename}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-ui text-[10px] text-[#8E8C88]">
                          <span>{formatBytes(asset.bytes)}</span>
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
                            title="Replace binary file"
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
                              onClick={() => onDeleteAsset(assetId)}
                              title="Delete asset from GridFS"
                              className="p-1.5 border border-white/15 text-[#8E8C88] hover:text-red-300 hover:border-red-400/50 cursor-pointer"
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
              <p className="font-ui text-xs text-[#F5F3EE]">{previewAsset.filename}</p>
              <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                {previewAsset.mimeType} · {formatBytes(previewAsset.bytes)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPreviewAsset(null)}
              className="px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] cursor-pointer"
            >
              Close Preview
            </button>
          </div>
          <div className="flex-1 min-h-0 py-6 flex items-center justify-center">
            {previewAsset.resourceType === 'audio' ? (
              <div className="p-8 border border-white/15 bg-[#0D0D0F] w-full max-w-md space-y-4 text-center">
                <Music className="w-10 h-10 text-[#F5E027] mx-auto" />
                <p className="font-serif-editorial text-2xl text-[#F5F3EE]">
                  {previewAsset.filename}
                </p>
                <audio
                  src={previewAsset.streamUrl || buildMediaStreamUrl(previewAsset._id)}
                  controls
                  autoPlay
                  className="w-full"
                />
              </div>
            ) : (
              <div className="w-full h-full max-w-4xl">
                <MediaRenderer
                  media={{
                    assetId: previewAsset._id,
                    url: previewAsset.streamUrl || buildMediaStreamUrl(previewAsset._id),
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
