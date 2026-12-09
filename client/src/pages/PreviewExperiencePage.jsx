import { ArrowLeft, Maximize2, Monitor, Smartphone, Tablet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getExperienceById } from '../services/experienceService.js';
import { listExperienceAssets } from '../services/mediaService.js';
import {
  buildAssetRegistryFromAssets,
  fromApiExperience,
} from '../utils/experienceAdapter.js';
import { ExperienceViewer } from '../features/experience/ExperienceViewer.jsx';

export function PreviewExperiencePage() {
  const { id } = useParams();
  const [experience, setExperience] = useState(null);
  const [assetRegistry, setAssetRegistry] = useState({});
  const [viewport, setViewport] = useState('fullscreen');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      getExperienceById(id),
      listExperienceAssets(id).catch(() => []),
    ])
      .then(([doc, assets]) => {
        if (!active) return;
        setExperience(fromApiExperience(doc));
        setAssetRegistry(buildAssetRegistryFromAssets(assets));
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load preview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center">
        <p className="font-ui text-xs uppercase tracking-[0.22em] text-[#8E8C88]">
          Loading Preview...
        </p>
      </div>
    );
  }

  if (error || !experience) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-white/15 bg-[#0D0D0F] p-8 space-y-4 text-center">
          <p className="font-display text-3xl uppercase text-[#F5E027]">
            Preview Unavailable
          </p>
          <p className="font-ui text-xs text-red-300">{error || 'Experience not found.'}</p>
          <Link
            to="/dashboard"
            className="inline-block px-5 py-2.5 bg-[#F5E027] text-[#080808] font-ui text-xs uppercase tracking-[0.18em] font-semibold"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isFullscreen = viewport === 'fullscreen';
  const isMobile = viewport === 'mobile';
  const isTablet = viewport === 'tablet';

  const frameClass = isFullscreen
    ? 'w-full h-screen'
    : isMobile
      ? 'w-[390px] max-w-full h-[min(844px,calc(100vh-80px))] border border-white/20'
      : isTablet
        ? 'w-[768px] max-w-full h-[min(1024px,calc(100vh-80px))] border border-white/20'
        : 'w-full max-w-[1440px] h-[calc(100vh-80px)] border border-white/15';

  return (
    <div className="min-h-screen bg-[#050506] text-[#F5F3EE] flex flex-col">
      {!isFullscreen ? (
        <div className="h-[52px] border-b border-white/10 bg-[#0D0D0F] px-4 flex items-center justify-between gap-3">
          <Link
            to={`/studio/${id}`}
            className="inline-flex items-center gap-1.5 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5E027]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Studio</span>
          </Link>

          <div className="flex items-center gap-1.5">
            {[
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile' },
              { id: 'fullscreen', icon: Maximize2, label: 'Full Screen' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewport(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-ui text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                    viewport === item.id
                      ? 'border-[#F5E027] bg-[#F5E027] text-[#080808] font-semibold'
                      : 'border-white/15 text-[#8E8C88] hover:text-[#F5F3EE]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className={`flex-1 flex items-center justify-center ${isFullscreen ? '' : 'p-3'}`}>
        <div className={`relative overflow-hidden bg-[#080808] ${frameClass}`}>
          <ExperienceViewer
            key={experience.id}
            experience={experience}
            assetRegistry={assetRegistry}
            embedded={!isFullscreen}
            compactViewport={isMobile}
          />
        </div>
      </div>

      {isFullscreen ? (
        <div className="fixed bottom-12 right-4 z-[65] flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className="px-3 py-2 border border-white/20 bg-[#080808]/90 backdrop-blur-md font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] cursor-pointer"
          >
            Viewport Bar
          </button>
          <Link
            to={`/studio/${id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#F5E027]/60 bg-[#080808]/90 backdrop-blur-md font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5E027] hover:bg-[#F5E027] hover:text-[#080808] transition-colors"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>Back to Studio</span>
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export default PreviewExperiencePage;
