import { Music, Volume2 } from 'lucide-react';
import { MediaUploadControl } from '../MediaUploadControl.jsx';

export function MusicEditorPanel({
  experience,
  assets,
  onPatchSection,
  onAssetUploaded,
  onAssetReplaced,
  onDeleteAsset,
}) {
  const audio = experience.audio || {};
  const hasTrack = Boolean(audio.url);

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          05 · Background Music
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          Score &amp; Sound Controls
        </h2>
        <p className="font-ui text-xs text-[#8E8C88]">
          Attach an ambient soundtrack (`mp3`, `wav`, `aac`) with discreet recipient playback controls.
        </p>
      </header>

      <div className="border border-white/12 bg-[#0D0D0F] p-6 space-y-6">
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="font-ui text-xs uppercase tracking-[0.18em] text-[#F5F3EE]">
              Enable Background Score
            </p>
            <p className="font-ui text-xs text-[#8E8C88]">
              Shows a discreet sound toggle in the navigation header and menu.
            </p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(audio.enabled)}
            onChange={(e) => onPatchSection('audio', { enabled: e.target.checked })}
            className="w-5 h-5 accent-[#F5E027]"
          />
        </label>

        <div className="border-t border-white/10 pt-5 space-y-4">
          <MediaUploadControl
            experienceId={experience.id}
            label="Soundtrack File (MP3, WAV, AAC)"
            accept="audio/mpeg,audio/wav,audio/aac,audio/mp4,.mp3,.wav,.aac,.m4a"
            kindHint="audio"
            currentMedia={audio}
            assets={assets}
            onAssetCreated={onAssetUploaded}
            onAssetReplaced={onAssetReplaced}
            onDeleteAsset={onDeleteAsset}
            onApplyMedia={(media) =>
              onPatchSection('audio', {
                enabled: true,
                assetId: media.assetId || '',
                url: media.url || '',
                format: ['mp3', 'wav', 'aac'].includes(media.format) ? media.format : 'mp3',
              })
            }
            onClear={() =>
              onPatchSection('audio', {
                assetId: '',
                url: '',
                enabled: false,
              })
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                Track Title
              </span>
              <input
                type="text"
                maxLength={100}
                value={audio.title || ''}
                onChange={(e) => onPatchSection('audio', { title: e.target.value })}
                placeholder="Nocturne in D"
                className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-[#F5E027]" />
                Default Volume ({Math.round((audio.volume ?? 0.65) * 100)}%)
              </span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audio.volume ?? 0.65}
                onChange={(e) =>
                  onPatchSection('audio', { volume: Number(e.target.value) })
                }
                className="w-full accent-[#F5E027] mt-2"
              />
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#F5F3EE] cursor-pointer">
            <input
              type="checkbox"
              checked={audio.loop !== false}
              onChange={(e) => onPatchSection('audio', { loop: e.target.checked })}
              className="accent-[#F5E027]"
            />
            <span>Loop soundtrack continuously</span>
          </label>
        </div>

        {/* Inline Audio Preview */}
        <div className="border-t border-white/10 pt-5">
          {hasTrack ? (
            <div className="p-4 bg-[#080808] border border-white/12 space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#F5E027]">
                <Music className="w-3.5 h-3.5" />
                <span className="uppercase tracking-[0.18em]">
                  Preview: {audio.title || 'Ambient Score'}
                </span>
              </div>
              <audio
                key={audio.url}
                src={audio.url}
                controls
                loop={audio.loop !== false}
                className="w-full h-9"
              />
            </div>
          ) : (
            <p className="text-xs text-[#8E8C88]">
              No soundtrack assigned yet. Upload an audio file or pick one from this project&apos;s library.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default MusicEditorPanel;
