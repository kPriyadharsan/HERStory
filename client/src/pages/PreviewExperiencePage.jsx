import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getExperienceById } from '../services/experienceService.js';
import { listExperienceAssets } from '../services/mediaService.js';
import {
  buildAssetRegistryFromAssets,
  fromApiExperience,
} from '../utils/experienceAdapter.js';
import { ExperienceShellPage } from './ExperienceShellPage.jsx';

export function PreviewExperiencePage() {
  const { id } = useParams();
  const [experience, setExperience] = useState(null);
  const [assetRegistry, setAssetRegistry] = useState({});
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

  return (
    <div className="relative">
      <ExperienceShellPage
        key={experience.id}
        experience={experience}
        assetRegistry={assetRegistry}
      />

      <Link
        to={`/studio/${id}`}
        className="fixed bottom-12 right-4 z-[55] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#F5E027]/60 bg-[#080808]/90 backdrop-blur-md font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5E027] hover:bg-[#F5E027] hover:text-[#080808] transition-colors"
      >
        <ArrowLeft className="w-3 h-3" />
        <span>Back to Studio</span>
      </Link>
    </div>
  );
}

export default PreviewExperiencePage;
