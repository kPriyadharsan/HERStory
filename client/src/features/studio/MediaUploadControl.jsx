import { FolderOpen, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { uploadFileToExperience } from '../../services/mediaService.js';
import { buildMediaStreamUrl } from '../../utils/experienceAdapter.js';
import { AssetPickerModal } from './AssetPickerModal.jsx';

export function MediaUploadControl({
  experienceId,
  label = 'Media',
  accept = 'image/jpeg,image/png,image/webp,video/mp4,video/webm',
  kindHint = 'visual',
  currentMedia,
  assets = [],
  onApplyMedia,
  onAssetCreated,
  onAssetReplaced,
  onDeleteAsset,
  onClear,
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const applyAssetToField = (asset) => {
    const assetId = asset._id || asset.id;
    const streamUrl = asset.streamUrl || buildMediaStreamUrl(assetId);
    onApplyMedia?.({
      assetId,
      kind: asset.resourceType,
      format: asset.format || (asset.resourceType === 'audio' ? 'mp3' : asset.resourceType === 'video' ? 'mp4' : 'jpg'),
      url: streamUrl,
      posterAssetId: '',
      posterUrl: '',
    });
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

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
      applyAssetToField(asset);
    } catch (err) {
      setError(err.message || 'Upload to MongoDB GridFS failed.');
    } finally {
      setUploading(false);
    }
  };

  const hasAssignedMedia = Boolean(
    currentMedia?.url ||
      (currentMedia?.assetId && !String(currentMedia.assetId).startsWith('placeholder-'))
  );

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
          {label}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.16em] font-semibold hover:opacity-90 cursor-pointer">
            <Upload className="w-3 h-3" />
            <span>{uploading ? `Uploading ${progress}%` : 'Upload'}</span>
            <input
              type="file"
              accept={accept}
              disabled={uploading}
              onChange={handleFileChange}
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

      {uploading ? (
        <div className="h-1 w-full bg-white/10 overflow-hidden">
          <div
            style={{ width: `${progress}%` }}
            className="h-full bg-[#F5E027] transition-all duration-150"
          />
        </div>
      ) : null}

      {error ? (
        <p className="text-[11px] text-red-300 leading-snug">{error}</p>
      ) : null}

      <AssetPickerModal
        isOpen={pickerOpen}
        experienceId={experienceId}
        assets={assets}
        filterKind={kindHint}
        selectionMode
        onSelect={applyAssetToField}
        onAssetCreated={onAssetCreated}
        onAssetReplaced={onAssetReplaced}
        onDeleteAsset={onDeleteAsset}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}

export default MediaUploadControl;
