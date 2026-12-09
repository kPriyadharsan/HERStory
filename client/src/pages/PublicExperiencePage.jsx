import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPublicExperienceBySlug } from '../services/experienceService.js';
import { fromApiExperience } from '../utils/experienceAdapter.js';
import { ExperienceViewer } from '../features/experience/ExperienceViewer.jsx';

export function PublicExperiencePage() {
  const { slug } = useParams();
  const [experience, setExperience] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setExperience(null);

    getPublicExperienceBySlug(slug)
      .then((data) => {
        if (!active) return;
        if (data.experience) {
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

  // Apply SEO & noindex metadata cleanly based on experience visibility
  useEffect(() => {
    if (typeof document === 'undefined' || !experience) return undefined;

    const prevTitle = document.title;
    document.title = experience.brandWordmark
      ? `${experience.title} · ${experience.brandWordmark}`
      : experience.title || 'OurStory';

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const createdMeta = !robotsMeta;
    const prevContent = robotsMeta ? robotsMeta.getAttribute('content') : null;

    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }

    const isUnlisted = experience.publishing?.visibility !== 'public';
    robotsMeta.setAttribute('content', isUnlisted ? 'noindex, nofollow' : 'index, follow');

    return () => {
      document.title = prevTitle;
      if (createdMeta) {
        robotsMeta.remove();
      } else if (prevContent !== null) {
        robotsMeta.setAttribute('content', prevContent);
      } else {
        robotsMeta.removeAttribute('content');
      }
    };
  }, [experience]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center">
        <p className="font-ui text-xs uppercase tracking-[0.24em] text-[#8E8C88]">
          Loading Story...
        </p>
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

  return <ExperienceViewer key={experience.id} experience={experience} />;
}

export default PublicExperiencePage;
