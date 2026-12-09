import { useLocation } from 'react-router-dom';
import { DEFAULT_EXPERIENCE } from '../data/defaultExperience.js';
import { ExperienceViewer } from '../features/experience/ExperienceViewer.jsx';

export function ExperienceShellPage({
  experience: propExperience,
  assetRegistry: propAssetRegistry,
  embedded = false,
  compactViewport = false,
}) {
  const location = useLocation();
  const stateConfig = location?.state;

  const experience = propExperience || stateConfig?.experience || DEFAULT_EXPERIENCE;
  const assetRegistry = propAssetRegistry || stateConfig?.assetRegistry || {};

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
