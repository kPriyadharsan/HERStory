import { useCallback, useEffect, useMemo, useState } from 'react';
import { validateExperience } from '../features/experience/experienceUtils.js';
import { getExperienceById, updateExperience } from '../services/experienceService.js';
import { deleteExperienceAsset, listExperienceAssets } from '../services/mediaService.js';
import {
  buildAssetRegistryFromAssets,
  fromApiExperience,
  toApiExperiencePayload,
} from '../utils/experienceAdapter.js';

export function useExperienceEditor(experienceId) {
  const [experience, setExperience] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState(null);

  // Reload isolated experience + project-scoped assets whenever experienceId changes
  useEffect(() => {
    let active = true;
    setExperience(null);
    setAssets([]);
    setIsDirty(false);
    setLoadError('');
    setSaveError('');
    setLoading(true);

    if (!experienceId) {
      setLoading(false);
      setLoadError('Missing experience ID.');
      return undefined;
    }

    Promise.all([
      getExperienceById(experienceId),
      listExperienceAssets(experienceId).catch(() => []),
    ])
      .then(([doc, assetDocs]) => {
        if (!active) return;
        const normalized = fromApiExperience(doc);
        setExperience(normalized);
        setAssets(Array.isArray(assetDocs) ? assetDocs : []);
        setLastSavedAt(normalized?.updatedAt || null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message || 'Unable to load experience.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [experienceId]);

  const assetRegistry = useMemo(
    () => buildAssetRegistryFromAssets(assets),
    [assets]
  );

  const validation = useMemo(
    () => (experience ? validateExperience(experience) : { valid: true, errors: [], fieldErrors: {} }),
    [experience]
  );

  const applyExperienceUpdate = useCallback((updater) => {
    setExperience((prev) => {
      if (!prev) return prev;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next && next !== prev) {
        setIsDirty(true);
        setSaveError('');
      }
      return next;
    });
  }, []);

  const patchSection = useCallback(
    (sectionKey, patch) => {
      applyExperienceUpdate((prev) => ({
        ...prev,
        [sectionKey]: {
          ...(prev[sectionKey] || {}),
          ...patch,
        },
      }));
    },
    [applyExperienceUpdate]
  );

  const addUploadedAsset = useCallback((asset) => {
    if (!asset) return;
    setAssets((prev) => {
      const exists = prev.some((item) => item._id === asset._id || item.publicId === asset.publicId);
      return exists ? prev : [asset, ...prev];
    });
  }, []);

  const removeAssetById = useCallback(async (assetId) => {
    await deleteExperienceAsset(assetId);
    setAssets((prev) => prev.filter((item) => item._id !== assetId));
  }, []);

  const saveNow = useCallback(
    async (overrideExperience = null) => {
      const target = overrideExperience || experience;
      if (!target || !experienceId) return null;

      setSaving(true);
      setSaveError('');
      try {
        const payload = toApiExperiencePayload(target);
        const updatedDoc = await updateExperience(experienceId, payload);
        const normalized = fromApiExperience(updatedDoc);
        setExperience(normalized);
        setIsDirty(false);
        setLastSavedAt(normalized.updatedAt || new Date().toISOString());
        return normalized;
      } catch (err) {
        const detail = Array.isArray(err.details) && err.details[0]?.message;
        setSaveError(detail || err.message || 'Failed to save changes.');
        return null;
      } finally {
        setSaving(false);
      }
    },
    [experience, experienceId]
  );

  return {
    experience,
    assets,
    assetRegistry,
    loading,
    saving,
    isDirty,
    loadError,
    saveError,
    lastSavedAt,
    validation,
    applyExperienceUpdate,
    patchSection,
    addUploadedAsset,
    removeAssetById,
    saveNow,
  };
}

export default useExperienceEditor;
