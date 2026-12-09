import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { validateExperience } from '../features/experience/experienceUtils.js';
import {
  getExperienceById,
  publishExperience,
  unpublishExperience,
  updateExperience,
} from '../services/experienceService.js';
import { deleteExperienceAsset, listExperienceAssets } from '../services/mediaService.js';
import {
  buildAssetRegistryFromAssets,
  fromApiExperience,
  toApiExperiencePayload,
} from '../utils/experienceAdapter.js';

const AUTOSAVE_DEBOUNCE_MS = 1200;

export function useExperienceEditor(experienceId) {
  const [experience, setExperience] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishingAction, setPublishingAction] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState(null);

  const autosaveTimerRef = useRef(null);
  const experienceRef = useRef(null);
  const revisionRef = useRef(0);
  const requestSeqRef = useRef(0);
  const latestResolvedSeqRef = useRef(0);

  experienceRef.current = experience;

  useEffect(() => {
    let active = true;
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    revisionRef.current = 0;
    requestSeqRef.current = 0;
    latestResolvedSeqRef.current = 0;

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
    () =>
      experience
        ? validateExperience(experience)
        : { valid: true, errors: [], fieldErrors: {} },
    [experience]
  );

  const applyExperienceUpdate = useCallback((updater) => {
    setExperience((prev) => {
      if (!prev) return prev;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next && next !== prev) {
        revisionRef.current += 1;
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
    const assetId = asset._id || asset.id;
    setAssets((prev) => {
      const exists = prev.some((item) => (item._id || item.id) === assetId);
      return exists ? prev : [asset, ...prev];
    });
  }, []);

  const replaceAssetInList = useCallback(
    (replaceResult) => {
      const updatedAsset = replaceResult?.asset || replaceResult;
      const replacedId = replaceResult?.replacedAssetId || updatedAsset?._id || updatedAsset?.id;
      if (!updatedAsset) return;

      const newId = updatedAsset._id || updatedAsset.id;
      setAssets((prev) => {
        const filtered = prev.filter((item) => (item._id || item.id) !== replacedId);
        return [updatedAsset, ...filtered];
      });

      // Reload experience cleanly so backend-updated Asset ID references match DB
      if (replacedId && replacedId !== newId && experienceId) {
        getExperienceById(experienceId)
          .then((doc) => {
            const normalized = fromApiExperience(doc);
            if (normalized) {
              revisionRef.current += 1;
              setExperience(normalized);
              setIsDirty(false);
            }
          })
          .catch(() => {});
      }
    },
    [experienceId]
  );

  const removeAssetById = useCallback(
    async (assetId, options = {}) => {
      const result = await deleteExperienceAsset(assetId, options);
      setAssets((prev) => prev.filter((item) => (item._id || item.id) !== assetId));

      if (options.force && experienceId) {
        const doc = await getExperienceById(experienceId);
        const normalized = fromApiExperience(doc);
        if (normalized) {
          revisionRef.current += 1;
          setExperience(normalized);
          setIsDirty(false);
        }
      }

      return result;
    },
    [experienceId]
  );

  const saveNow = useCallback(
    async (overrideExperience = null) => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }

      const target = overrideExperience || experienceRef.current;
      if (!target || !experienceId) return null;

      const saveRevision = revisionRef.current;
      requestSeqRef.current += 1;
      const seq = requestSeqRef.current;

      setSaving(true);
      setSaveError('');
      try {
        const payload = toApiExperiencePayload(target);
        const updatedDoc = await updateExperience(experienceId, payload);
        const normalized = fromApiExperience(updatedDoc);

        // Guard against out-of-order responses or newer local edits made while saving
        if (seq < latestResolvedSeqRef.current) {
          return normalized;
        }
        latestResolvedSeqRef.current = seq;

        if (revisionRef.current === saveRevision) {
          setExperience(normalized);
          setIsDirty(false);
        } else {
          // Newer local edits exist: keep local state and only sync server timestamps/slug
          setIsDirty(true);
        }

        setLastSavedAt(normalized.updatedAt || new Date().toISOString());
        return normalized;
      } catch (err) {
        // Never lose local editor state on API errors
        const detail = Array.isArray(err.details) && err.details[0]?.message;
        setSaveError(detail || err.message || 'Failed to save changes.');
        return null;
      } finally {
        if (seq === requestSeqRef.current) {
          setSaving(false);
        }
      }
    },
    [experienceId]
  );

  const publishNow = useCallback(
    async ({ visibility, slug } = {}) => {
      if (!experienceRef.current || !experienceId) return null;

      setPublishingAction(true);
      setSaveError('');
      try {
        if (isDirty) {
          const saved = await saveNow();
          if (!saved) return null;
        }

        const result = await publishExperience(experienceId, { visibility, slug });
        const normalized = fromApiExperience(result.experience);
        revisionRef.current += 1;
        setExperience(normalized);
        setIsDirty(false);
        setLastSavedAt(normalized.updatedAt || new Date().toISOString());
        return {
          experience: normalized,
          sharePath: result.sharePath || `/e/${normalized.publishing.slug}`,
        };
      } catch (err) {
        const detail = Array.isArray(err.details) && err.details[0]?.message;
        setSaveError(detail || err.message || 'Could not publish experience.');
        return null;
      } finally {
        setPublishingAction(false);
      }
    },
    [experienceId, isDirty, saveNow]
  );

  const unpublishNow = useCallback(async () => {
    if (!experienceRef.current || !experienceId) return null;

    setPublishingAction(true);
    setSaveError('');
    try {
      const result = await unpublishExperience(experienceId);
      const normalized = fromApiExperience(result.experience);
      revisionRef.current += 1;
      setExperience(normalized);
      setIsDirty(false);
      setLastSavedAt(normalized.updatedAt || new Date().toISOString());
      return normalized;
    } catch (err) {
      setSaveError(err.message || 'Could not unpublish experience.');
      return null;
    } finally {
      setPublishingAction(false);
    }
  }, [experienceId]);

  // Debounced autosave when valid edits occur
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !isDirty ||
      saving ||
      loading ||
      !experience ||
      !validation.valid
    ) {
      return undefined;
    }

    autosaveTimerRef.current = window.setTimeout(() => {
      saveNow();
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
    };
  }, [experience, isDirty, loading, saveNow, saving, validation.valid]);

  return {
    experience,
    assets,
    assetRegistry,
    loading,
    saving,
    publishingAction,
    isDirty,
    loadError,
    saveError,
    lastSavedAt,
    validation,
    applyExperienceUpdate,
    patchSection,
    addUploadedAsset,
    replaceAssetInList,
    removeAssetById,
    saveNow,
    publishNow,
    unpublishNow,
  };
}

export default useExperienceEditor;
