import { Music, Trash2, X } from 'lucide-react';
import { MediaRenderer } from '../media/MediaRenderer.jsx';

export function AssetPickerModal({
  isOpen = false,
  assets = [],
  filterKind = 'all',
  onSelect,
  onDeleteAsset,
  onClose,
}) {
  if (!isOpen) return null;

  const filtered = assets.filter((asset) => {
    if (filterKind === 'all') return true;
    if (filterKind === 'visual') {
      return asset.resourceType === 'image' || asset.resourceType === 'video';
    }
    return asset.resourceType === filterKind;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Project Media Library"
      className="fixed inset-0 z-50 bg-[#080808]/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
    >
      <div className="w-full max-w-4xl max-h-[85vh] bg-[#0D0D0F] border border-white/15 flex flex-col">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="font-ui text-[10px] uppercase tracking-[0.22em] text-[#F5E027]">
              Project Asset Library
            </p>
            <h3 className="font-serif-editorial text-2xl text-[#F5F3EE]">
              Select Uploaded Media ({filtered.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 border border-white/15 text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-serif-editorial italic text-xl text-[#F5F3EE]/80">
                No uploaded {filterKind === 'all' ? 'assets' : filterKind} in this project yet.
              </p>
              <p className="font-ui text-xs text-[#8E8C88]">
                Upload a file directly in the editor to add it to this experience&apos;s library.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filtered.map((asset) => (
                <div
                  key={asset._id || asset.publicId}
                  className="border border-white/12 bg-[#080808] flex flex-col overflow-hidden group"
                >
                  <div className="aspect-video bg-[#080808] relative overflow-hidden">
                    {asset.resourceType === 'audio' ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center">
                        <Music className="w-7 h-7 text-[#F5E027]" />
                        <p className="font-mono text-[10px] text-[#8E8C88] truncate max-w-full">
                          {asset.publicId.split('/').pop()}
                        </p>
                      </div>
                    ) : (
                      <MediaRenderer
                        media={{
                          assetId: asset.publicId,
                          url: asset.secureUrl,
                          posterUrl: asset.posterUrl,
                          kind: asset.resourceType,
                        }}
                        shouldPlay={false}
                        preloadMode="none"
                      />
                    )}
                  </div>

                  <div className="p-3 flex items-center justify-between gap-2 border-t border-white/10">
                    <div className="min-w-0">
                      <p className="font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] truncate">
                        {asset.resourceType}
                      </p>
                      <p className="font-mono text-[10px] text-[#8E8C88] truncate">
                        {asset.publicId.split('/').pop()}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {typeof onDeleteAsset === 'function' ? (
                        <button
                          type="button"
                          onClick={() => onDeleteAsset(asset._id)}
                          title="Delete asset"
                          className="p-1.5 border border-white/15 text-[#8E8C88] hover:text-red-300 hover:border-red-400/50 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          onSelect?.(asset);
                          onClose?.();
                        }}
                        className="px-3 py-1.5 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.16em] font-semibold cursor-pointer"
                      >
                        Select
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AssetPickerModal;
