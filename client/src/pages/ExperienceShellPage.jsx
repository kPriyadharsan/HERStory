import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_EXPERIENCE } from '../data/defaultExperience.js';
import { ExperienceViewer } from '../features/experience/ExperienceViewer.jsx';
import { fetchAdminExperience } from '../services/adminService.js';
import {
  getFeaturedPublicExperience,
  listExperiences,
} from '../services/experienceService.js';
import { listExperienceAssets } from '../services/mediaService.js';
import {
  buildAssetRegistryFromAssets,
  fromApiExperience,
} from '../utils/experienceAdapter.js';

export function ExperienceShellPage({
  experience: propExperience,
  assetRegistry: propAssetRegistry,
  embedded = false,
  compactViewport = false,
}) {
  const location = useLocation();
  const stateConfig = location?.state;
  const hasExplicitConfig = Boolean(propExperience || stateConfig?.experience);

  const [resolvedConfig, setResolvedConfig] = useState(null);
  const [loading, setLoading] = useState(!hasExplicitConfig);

  useEffect(() => {
    if (hasExplicitConfig) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);

    async function loadDynamicExperience() {
      try {
        const workspace = await fetchAdminExperience();
        if (!active) return;
        if (workspace?.experience) {
          setResolvedConfig({
            experience: fromApiExperience(workspace.experience),
            assetRegistry: buildAssetRegistryFromAssets(workspace.assets || []),
          });
          return;
        }
      } catch {
        // Fall through to creator experiences / featured public experience.
      }

      try {
        const userExperiences = await listExperiences();
        if (!active) return;
        const primaryDoc = Array.isArray(userExperiences) && userExperiences[0];
        if (primaryDoc?._id) {
          const assets = await listExperienceAssets(primaryDoc._id).catch(() => []);
          if (!active) return;
          setResolvedConfig({
            experience: fromApiExperience(primaryDoc),
            assetRegistry: buildAssetRegistryFromAssets(assets),
          });
          return;
        }
      } catch {
        // Unauthenticated visitors fall through to featured public experience.
      }

      try {
        const featured = await getFeaturedPublicExperience();
        if (!active) return;
        if (featured?.experience) {
          setResolvedConfig({
            experience: fromApiExperience(featured.experience),
            assetRegistry: {},
          });
          return;
        }
      } catch {
        // Fallback cleanly to empty-state DEFAULT_EXPERIENCE.
      }

      if (active) {
        setResolvedConfig({
          experience: DEFAULT_EXPERIENCE,
          assetRegistry: {},
        });
      }
    }

    loadDynamicExperience().finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [hasExplicitConfig]);

  if (!hasExplicitConfig && loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-display text-4xl tracking-wider text-[#F5E027] uppercase">HER</p>
          <p className="font-ui text-[10px] tracking-[0.26em] uppercase text-[#8E8C88]">
            Loading Cinematic Configuration...
          </p>
        </div>
      </div>
    );
  }

  const experience =
    propExperience ||
    stateConfig?.experience ||
    resolvedConfig?.experience ||
    DEFAULT_EXPERIENCE;
  const assetRegistry =
    propAssetRegistry || stateConfig?.assetRegistry || resolvedConfig?.assetRegistry || {};

  return (
    <ExperienceViewer
      experience={experience}
      assetRegistry={assetRegistry}
      embedded={embedded}
      compactViewport={compactViewport}
    />
  );
}

export default ExperienceShellPage;
