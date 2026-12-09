import { FolderOpen, Link2, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { uploadFileToExperience } from '../../services/mediaService.js';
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
  onDeleteAsset,
  onClear,
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [urlInputOpen, setUrlInputOpen] = useState(false);
  const [manualUrl, setManualUrl] = useState('');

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
        kindHint: kindHint === 'audio' ? 'audio' : file.type.startsWith('video/') ? 'video' : 'image',
        onProgress: setProgress,
      });

      onAssetCreated?.(asset);
      applyAssetToField(asset);
    } catch (err) {
      setError(
        err.message ||
          'Upload failed. Ensure Cloudinary environment variables are configured on the server.'
      );
    } finally {
      setUploading(false);
    }
  };

  const applyAssetToField = (asset) => {
    const isAudio = asset.resourceType === 'audio';
    const isVideo = asset.resourceType === 'video';
    const format =
      asset.mimeType?.split('/')[1]?.replace('mpeg', 'mp3') ||
      (isAudio ? 'mp3' : isVideo ? 'mp4' : 'jpg');

    onApplyMedia?.({
      assetId: asset.publicId,
      kind: isAudio ? 'audio' : isVideo ? 'video' : 'image',
      format,
      url: asset.secureUrl,
      posterUrl: asset.posterUrl || '',
      posterAssetId: asset.posterUrl ? `${asset.publicId}-poster` : '',
    });
  };

  const handleApplyManualUrl = (e) => {
    e.preventDefault();
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    if (/^data:[^;]+;base64,/i.test(trimmed)) {
      setError('Base64 data URIs are not permitted. Use an HTTPS media URL or Cloudinary upload.');
      return;
    }
    const lower = trimmed.toLowerCase();
    const isAudio = kindHint === 'audio' || /\.(mp3|wav|aac)(\?|$)/.test(lower);
    const isVideo = !isAudio && /\.(mp4|webm)(\?|$)/.test(lower);
    onApplyMedia?.({
      assetId: `external-${Date.now().toString(36)}`,
      kind: isAudio ? 'audio' : isVideo ? 'video' : 'image',
      format: isAudio ? 'mp3' : isVideo ? 'mp4' : 'jpg',
      url: trimmed,
    });
    setManualUrl('');
    setUrlInputOpen(false);
    setError('');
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
            <span>Library</span>
          </button>

          <button
            type="button"
            onClick={() => setUrlInputOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
          >
            <Link2 className="w-3 h-3" />
            <span>URL</span>
          </button>

          {hasAssignedMedia && typeof onClear === 'function' ? (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 px-2 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88] hover:text-red-300 hover:border-red-400/50 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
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

      {urlInputOpen ? (
        <form onSubmit={handleApplyManualUrl} className="flex items-center gap-2">
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://res.cloudinary.com/..."
            className="flex-1 bg-[#080808] border border-white/15 px-3 py-1.5 text-xs font-mono text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          />
          <button
            type="submit"
            className="px-3 py-1.5 border border-[#F5E027] text-[#F5E027] font-ui text-[10px] uppercase tracking-[0.16em] cursor-pointer"
          >
            Apply
          </button>
        </form>
      ) : null}

      {error ? (
        <p className="text-[11px] text-red-300 leading-snug">{error}</p>
      ) : null}

      <AssetPickerModal
        isOpen={pickerOpen}
        assets={assets}
        filterKind={kindHint}
        onSelect={applyAssetToField}
        onDeleteAsset={onDeleteAsset}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}

export default MediaUploadControl;
