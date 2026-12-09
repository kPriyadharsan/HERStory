import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getPublicExperienceBySlug,
  unlockPublicExperience,
} from '../services/experienceService.js';
import { fromApiExperience } from '../utils/experienceAdapter.js';
import { ExperienceShellPage } from './ExperienceShellPage.jsx';

export function PublicExperiencePage() {
  const { slug } = useParams();
  const [experience, setExperience] = useState(null);
  const [requiresPasscode, setRequiresPasscode] = useState(false);
  const [previewMeta, setPreviewMeta] = useState(null);
  const [passcode, setPasscode] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setRequiresPasscode(false);
    setExperience(null);

    getPublicExperienceBySlug(slug)
      .then((data) => {
        if (!active) return;
        if (data.requiresPasscode) {
          setRequiresPasscode(true);
          setPreviewMeta(data.preview || null);
        } else if (data.experience) {
          setExperience(fromApiExperience(data.experience));
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'This experience could not be found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleUnlock = async (event) => {
    event.preventDefault();
    setUnlocking(true);
    setUnlockError('');
    try {
      const data = await unlockPublicExperience(slug, passcode);
      if (data.experience) {
        setRequiresPasscode(false);
        setExperience(fromApiExperience(data.experience));
      }
    } catch (err) {
      setUnlockError(err.message || 'Incorrect passcode.');
    } finally {
      setUnlocking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center">
        <p className="font-ui text-xs uppercase tracking-[0.24em] text-[#8E8C88]">
          Loading Story...
        </p>
      </div>
    );
  }

  if (requiresPasscode) {
    const accent = previewMeta?.theme?.accentColor || '#F5E027';
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center p-6">
        <form
          onSubmit={handleUnlock}
          className="max-w-md w-full border border-white/15 bg-[#0D0D0F] p-8 space-y-6 text-center"
        >
          <Lock className="w-7 h-7 mx-auto" style={{ color: accent }} />
          <div className="space-y-2">
            <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#8E8C88]">
              {previewMeta?.branding?.brandWordmark || 'PRIVATE STORY'}
            </p>
            <h1 className="font-serif-editorial text-3xl text-[#F5F3EE]">
              {previewMeta?.title || 'Enter Passcode'}
            </h1>
            {previewMeta?.recipientName ? (
              <p className="font-serif-editorial italic text-lg text-[#8E8C88]">
                Prepared for {previewMeta.recipientName}
              </p>
            ) : null}
          </div>

          {unlockError ? (
            <p className="text-xs text-red-300">{unlockError}</p>
          ) : null}

          <input
            type="password"
            required
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter passcode"
            className="w-full bg-[#080808] border border-white/15 px-4 py-3 text-center text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          />

          <button
            type="submit"
            disabled={unlocking}
            style={{ backgroundColor: accent }}
            className="w-full py-3 font-ui text-xs uppercase tracking-[0.22em] text-[#080808] font-semibold cursor-pointer"
          >
            {unlocking ? 'Unlocking...' : 'Open Experience'}
          </button>
        </form>
      </div>
    );
  }

  if (error || !experience) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-white/15 bg-[#0D0D0F] p-8 space-y-4 text-center">
          <p className="font-display text-3xl uppercase text-[#F5E027]">
            Story Not Available
          </p>
          <p className="font-ui text-xs text-[#8E8C88]">
            {error || 'This link may still be a draft or has been removed.'}
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 border border-white/15 font-ui text-xs uppercase tracking-[0.18em] text-[#F5F3EE]"
          >
            OurStory Studio
          </Link>
        </div>
      </div>
    );
  }

  return <ExperienceShellPage key={experience.id} experience={experience} />;
}

export default PublicExperiencePage;
