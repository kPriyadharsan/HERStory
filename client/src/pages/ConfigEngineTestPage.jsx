import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutShell } from '../components/LayoutShell.jsx';
import { createDefaultExperience } from '../data/defaultExperience.js';
import { ExperienceConfigProbe } from '../features/experience/ExperienceConfigProbe.jsx';
import { updateChapter } from '../features/experience/experienceUtils.js';
import { ASSET_KINDS, MEDIA_TYPES } from '../features/experience/experienceSchema.js';

function renderEditorialSampleBlobUrl(label, numeral, accentHex = '#F5E027') {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve('');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve('');
      return;
    }

    const grad = ctx.createRadialGradient(480, 220, 40, 480, 270, 560);
    grad.addColorStop(0, '#1B1A16');
    grad.addColorStop(0.55, '#0D0D0F');
    grad.addColorStop(1, '#080808');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(245, 243, 238, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 48);
    ctx.lineTo(84, 48);
    ctx.moveTo(48, 48);
    ctx.lineTo(48, 84);
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 92px Oswald, Anton, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(numeral || 'I', canvas.width / 2, 245);

    ctx.fillStyle = '#F5F3EE';
    ctx.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(label || 'Editorial Sample Frame', canvas.width / 2, 315);

    ctx.fillStyle = '#8E8C88';
    ctx.font = '16px Inter, sans-serif';
    ctx.fillText('OURSTORY STUDIO · LOCAL RENDER VERIFICATION ASSET', canvas.width / 2, 372);

    canvas.toBlob((blob) => {
      if (!blob) {
        resolve('');
        return;
      }
      resolve(URL.createObjectURL(blob));
    }, 'image/png');
  });
}

export function ConfigEngineTestPage() {
  const navigate = useNavigate();
  const [experience, setExperience] = useState(() => createDefaultExperience());
  const [assetRegistry, setAssetRegistry] = useState({});
  const [sampleRegistryActive, setSampleRegistryActive] = useState(false);
  const createdBlobUrlsRef = useRef([]);

  useEffect(() => {
    const urls = createdBlobUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const handleGenerateSampleMedia = async (chapter) => {
    const url = await renderEditorialSampleBlobUrl(
      chapter?.title || 'Chapter Frame',
      chapter?.romanNumeral || 'I',
      chapter?.accentColor || experience?.theme?.accentColor || '#F5E027'
    );
    if (url) {
      createdBlobUrlsRef.current.push(url);
    }
    return url;
  };

  const handleToggleSampleRegistry = async () => {
    if (sampleRegistryActive) {
      setAssetRegistry({});
      setSampleRegistryActive(false);
      return;
    }

    const nextRegistry = {};
    const chapters = Array.isArray(experience?.chapters) ? experience.chapters : [];

    for (const chapter of chapters) {
      const assetId = chapter?.primaryMedia?.assetId;
      if (assetId) {
        const url = await renderEditorialSampleBlobUrl(
          chapter.title,
          chapter.romanNumeral,
          chapter.accentColor || experience?.theme?.accentColor || '#F5E027'
        );
        if (url) {
          createdBlobUrlsRef.current.push(url);
          nextRegistry[assetId] = {
            url,
            kind: 'image',
            format: 'png',
          };
        }
      }

      if (Array.isArray(chapter?.gallery)) {
        for (let i = 0; i < chapter.gallery.length; i += 1) {
          const gItem = chapter.gallery[i];
          if (gItem?.assetId) {
            const gUrl = await renderEditorialSampleBlobUrl(
              `${chapter.title} · Gallery ${i + 1}`,
              chapter.romanNumeral,
              experience?.theme?.accentColor || '#F5E027'
            );
            if (gUrl) {
              createdBlobUrlsRef.current.push(gUrl);
              nextRegistry[gItem.assetId] = {
                url: gUrl,
                kind: 'image',
                format: 'png',
              };
            }
          }
        }
      }
    }

    setAssetRegistry(nextRegistry);
    setSampleRegistryActive(true);
  };

  const handleReset = () => {
    setExperience(createDefaultExperience());
    setAssetRegistry({});
    setSampleRegistryActive(false);
  };

  const handleUploadChapterFile = (chapter, file) => {
    if (!chapter || !file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const isVideo = ext === 'mp4' || ext === 'webm' || file.type.startsWith('video/');
    const kind = isVideo ? ASSET_KINDS.VIDEO : ASSET_KINDS.IMAGE;
    const format = isVideo
      ? ext === 'webm'
        ? 'webm'
        : 'mp4'
      : ['jpg', 'jpeg', 'png', 'webp'].includes(ext)
        ? ext
        : 'jpg';

    const objectUrl = URL.createObjectURL(file);
    createdBlobUrlsRef.current.push(objectUrl);
    const assetId = `upload-${chapter.id}-${Date.now().toString(36)}`;

    setAssetRegistry((prev) => ({
      ...prev,
      [assetId]: {
        url: objectUrl,
        kind,
        format,
      },
    }));

    setExperience((prev) =>
      updateChapter(prev, chapter.id, {
        mediaType: isVideo ? MEDIA_TYPES.VIDEO : MEDIA_TYPES.IMAGE,
        primaryMedia: {
          assetId,
          kind,
          format,
          url: '',
          alt: file.name,
          objectFit: chapter.primaryMedia?.objectFit || chapter.objectFit || 'cover',
          objectPosition:
            chapter.primaryMedia?.objectPosition || chapter.objectPosition || 'center',
          cropScale: chapter.primaryMedia?.cropScale || 1,
        },
        heroPreviewMedia: {
          assetId,
          kind,
          format,
          url: '',
          alt: `${file.name} hero preview`,
          objectFit: chapter.primaryMedia?.objectFit || chapter.objectFit || 'cover',
          objectPosition:
            chapter.primaryMedia?.objectPosition || chapter.objectPosition || 'center',
          cropScale: chapter.primaryMedia?.cropScale || 1,
        },
      })
    );
  };

  const handleLaunchHeroShell = () => {
    navigate('/experience', {
      state: {
        experience,
        assetRegistry,
      },
    });
  };

  return (
    <LayoutShell>
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5F3EE]/12 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8E8C88]">
              Route `/engine-test` · Data-Driven Acceptance Harness
            </p>
            <p className="text-xs text-[#F5F3EE]/75">
              Verify theme resolution, MediaRenderer placeholder/asset resolution, live chapter CRUD, and Roman numeral recalculation with zero hardcoded stories.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleLaunchHeroShell}
              className="px-4 py-2 text-xs uppercase tracking-[0.18em] bg-[#F5E027] text-[#080808] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Launch Hero Shell →
            </button>
            <Link
              to="/"
              className="px-3.5 py-2 text-xs uppercase tracking-[0.18em] border border-[#F5F3EE]/20 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors"
            >
              ← Back Home
            </Link>
          </div>
        </div>

        <ExperienceConfigProbe
          experience={experience}
          assetRegistry={assetRegistry}
          onChange={setExperience}
          onReset={handleReset}
          onGenerateSampleMedia={handleGenerateSampleMedia}
          onUploadChapterFile={handleUploadChapterFile}
          onToggleSampleRegistry={handleToggleSampleRegistry}
          sampleRegistryActive={sampleRegistryActive}
        />
      </div>
    </LayoutShell>
  );
}

export default ConfigEngineTestPage;
