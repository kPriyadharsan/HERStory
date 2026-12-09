import { Trash2 } from 'lucide-react';
import { MediaRenderer } from '../../media/MediaRenderer.jsx';
import { MediaUploadControl } from '../MediaUploadControl.jsx';

export function GalleryEditorPanel({
  experience,
  assets,
  assetRegistry,
  onChange,
  onAssetUploaded,
  onAssetReplaced,
  onDeleteAsset,
}) {
  const gallery = experience.gallery || [];

  const handleAddGalleryItems = (mediaList) => {
    const stamp = Date.now().toString(36);
    const additions = mediaList.map((media, idx) => ({
      id: `gal-${stamp}-${idx}`,
      assetId: media.assetId || '',
      kind: media.kind === 'video' ? 'video' : 'image',
      format: media.format || 'jpg',
      url: media.url || '',
      caption: '',
      alt: 'Gallery frame',
    }));
    onChange((prev) => ({
      ...prev,
      gallery: [...(prev.gallery || []), ...additions].slice(0, 24),
    }));
  };

  const handleAddGalleryItem = (media) => handleAddGalleryItems([media]);

  return (
    <div className="space-y-8 max-w-4xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          04 · Photo Gallery
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          Curated Keepsake Collection
        </h2>
        <p className="font-ui text-xs text-[#8E8C88]">
          Upload or select photos and clips for this experience&apos;s standalone gallery collection.
        </p>
      </header>

      <div className="border border-white/12 bg-[#0D0D0F] p-5 space-y-5">
        <MediaUploadControl
          experienceId={experience.id}
          label={`Experience Gallery (${gallery.length}/24)`}
          kindHint="visual"
          multiple
          assets={assets}
          onAssetCreated={onAssetUploaded}
          onAssetReplaced={onAssetReplaced}
          onDeleteAsset={onDeleteAsset}
          onApplyMedia={handleAddGalleryItem}
          onApplyMultipleMedia={handleAddGalleryItems}
        />

        {gallery.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-white/12 text-xs text-[#8E8C88]">
            No gallery frames added yet. Upload a photograph or pick from this project&apos;s library above.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gallery.map((item) => (
              <div
                key={item.id}
                className="border border-white/12 bg-[#080808] overflow-hidden flex flex-col"
              >
                <div className="aspect-video bg-[#080808]">
                  <MediaRenderer
                    media={item}
                    assetRegistry={assetRegistry}
                    shouldPlay={false}
                    preloadMode="none"
                  />
                </div>
                <div className="p-3 flex items-center gap-2 border-t border-white/10">
                  <input
                    type="text"
                    value={item.caption || ''}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        gallery: (prev.gallery || []).map((g) =>
                          g.id === item.id ? { ...g, caption: e.target.value } : g
                        ),
                      }))
                    }
                    placeholder="Add caption..."
                    className="flex-1 min-w-0 bg-[#0D0D0F] border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F3EE]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        gallery: (prev.gallery || []).filter((g) => g.id !== item.id),
                      }))
                    }
                    className="p-1.5 text-[#8E8C88] hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default GalleryEditorPanel;
