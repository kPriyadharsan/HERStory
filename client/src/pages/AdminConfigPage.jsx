import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Database,
  ExternalLink,
  Film,
  LogOut,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import {
  DEFAULT_ADMIN_VIDEO_LIMITS,
  deleteAdminChapterVideo,
  fetchAdminExperience,
  fetchAdminSystemStatus,
  formatBytesCompact,
  formatDurationCompact,
  resolveAdminVideoDescriptor,
  uploadAdminChapterVideo,
} from '../services/adminService.js';
import { buildAssetRegistryFromAssets, fromApiExperience } from '../utils/experienceAdapter.js';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function StatusBadge({ label, status, detail, icon: Icon }) {
  const normalized = String(status || 'unknown').toLowerCase();
  const isConnected = normalized === 'connected' || normalized === 'ok';
  const isDegraded = normalized === 'connecting' || normalized === 'not_configured';

  const toneClass = isConnected
    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
    : isDegraded
      ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
      : 'border-red-500/30 bg-red-500/10 text-red-300';

  const dotClass = isConnected
    ? 'bg-emerald-400'
    : isDegraded
      ? 'bg-amber-400'
      : 'bg-red-400';

  return (
    <div className="border border-white/10 bg-[#0D0D0F] p-4 flex items-start justify-between gap-3">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2 text-[#8E8C88]">
          {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
          <span className="font-ui text-[10px] uppercase tracking-[0.22em]">{label}</span>
        </div>
        <p className="font-ui text-xs text-[#F5F3EE] truncate">{detail || 'Service health'}</p>
      </div>
      <span
        className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 border text-[10px] font-ui uppercase tracking-[0.18em] ${toneClass}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
        {normalized.replaceAll('_', ' ')}
      </span>
    </div>
  );
}

function ChapterVideoPanel({
  chapter,
  index,
  descriptor,
  limits,
  uploadState,
  onSelectFile,
  onPreview,
  onDelete,
  deleting,
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const roman = ROMAN_NUMERALS[index] || String(index + 1);
  const accentColor = chapter.accentColor || '#F5E027';
  const isUploading = Boolean(uploadState?.uploading);
  const progress = uploadState?.progress ?? 0;
  const maxMb = Math.round(((limits?.maxVideoBytes || 20 * 1024 * 1024) / (1024 * 1024)) * 10) / 10;
  const maxSeconds = limits?.maxVideoDurationSeconds || 15;

  const handleFiles = (fileList) => {
    const file = fileList?.[0];
    if (!file || isUploading) return;
    setConfirmDelete(false);
    onSelectFile(chapter.id, file);
  };

  return (
    <article
      onDragOver={(event) => {
        event.preventDefault();
        if (!isUploading) setDragActive(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setDragActive(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragActive(false);
        handleFiles(event.dataTransfer?.files);
      }}
      className={`border bg-[#0D0D0F] transition-colors flex flex-col ${
        dragActive ? 'border-[#F5E027] bg-[#F5E027]/[0.03]' : 'border-white/12'
      }`}
    >
      {/* Panel Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#8E8C88]">
              Chapter {roman}
            </p>
            <h3 className="font-display text-2xl uppercase tracking-[0.04em] text-[#F5F3EE] truncate">
              {roman} — {chapter.title || `Chapter ${index + 1}`}
            </h3>
          </div>
        </div>

        <span
          className={`px-2.5 py-1 border text-[10px] font-ui uppercase tracking-[0.18em] shrink-0 ${
            isUploading
              ? 'border-[#F5E027]/50 bg-[#F5E027]/10 text-[#F5E027]'
              : descriptor.hasVideo
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-white/15 bg-white/[0.03] text-[#8E8C88]'
          }`}
        >
          {isUploading ? `Uploading ${progress}%` : descriptor.hasVideo ? 'Assigned' : 'Awaiting Video'}
        </span>
      </div>

      {/* Preview / Empty Stage */}
      <div className="relative aspect-video bg-[#080808] border-b border-white/10 overflow-hidden group">
        {descriptor.hasVideo ? (
          <>
            {descriptor.posterUrl ? (
              <img
                src={descriptor.posterUrl}
                alt={`${chapter.title} video poster`}
                className="w-full h-full object-cover"
              />
            ) : (
              <video
                src={descriptor.url}
                muted
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-end justify-between p-4">
              <div className="min-w-0">
                <p className="font-ui text-[10px] uppercase tracking-[0.2em] text-[#F5E027]">
                  Cloudinary Direct Delivery
                </p>
                <p className="font-ui text-xs text-[#F5F3EE] truncate">
                  {descriptor.filename || `${chapter.title}.mp4`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPreview(chapter, descriptor)}
                className="px-3 py-1.5 bg-[#080808]/85 border border-white/30 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] font-ui text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3 h-3" />
                Preview
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => !isUploading && inputRef.current?.click()}
            className="w-full h-full flex flex-col items-center justify-center gap-2.5 p-6 text-center hover:bg-white/[0.02] transition-colors cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-[#F5E027]">
              <Film className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="font-ui text-xs uppercase tracking-[0.2em] text-[#F5F3EE]">
                No Chapter Video Assigned
              </p>
              <p className="font-ui text-[11px] text-[#8E8C88]">
                Drag & drop MP4 / WebM here or click to upload directly to Cloudinary
              </p>
              <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]/75">
                Max {maxMb} MB · Max {maxSeconds}s
              </p>
            </div>
          </button>
        )}

        {dragActive && (
          <div className="absolute inset-0 bg-[#080808]/85 border-2 border-dashed border-[#F5E027] flex items-center justify-center pointer-events-none">
            <p className="font-ui text-xs uppercase tracking-[0.24em] text-[#F5E027]">
              Drop Video for Chapter {roman}
            </p>
          </div>
        )}
      </div>

      {/* Metadata + Progress + Actions */}
      <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
          <div>
            <p className="font-ui text-[9px] uppercase tracking-[0.2em] text-[#8E8C88]">File</p>
            <p className="font-ui text-xs text-[#F5F3EE] truncate mt-0.5">
              {descriptor.filename || 'Unassigned'}
            </p>
          </div>
          <div>
            <p className="font-ui text-[9px] uppercase tracking-[0.2em] text-[#8E8C88]">Duration</p>
            <p className="font-ui text-xs text-[#F5F3EE] mt-0.5">
              {formatDurationCompact(descriptor.duration)}
            </p>
          </div>
          <div>
            <p className="font-ui text-[9px] uppercase tracking-[0.2em] text-[#8E8C88]">Size</p>
            <p className="font-ui text-xs text-[#F5F3EE] mt-0.5">
              {formatBytesCompact(descriptor.fileSize)}
            </p>
          </div>
          <div>
            <p className="font-ui text-[9px] uppercase tracking-[0.2em] text-[#8E8C88]">Format</p>
            <p className="font-ui text-xs text-[#F5F3EE] uppercase mt-0.5">
              {descriptor.format || '—'}
            </p>
          </div>
        </div>

        {isUploading && (
          <div className="space-y-1.5 border border-[#F5E027]/25 bg-[#F5E027]/[0.04] p-3">
            <div className="flex items-center justify-between text-[10px] font-ui uppercase tracking-[0.18em]">
              <span className="text-[#F5E027]">{uploadState.stage || 'Uploading...'}</span>
              <span className="text-[#F5F3EE]">{progress}%</span>
            </div>
            <div className="h-1 w-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#F5E027] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {uploadState?.error && (
          <div className="border border-red-500/35 bg-red-500/10 p-3 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p className="font-ui text-xs text-red-200">{uploadState.error}</p>
          </div>
        )}

        {uploadState?.successMessage && !isUploading && (
          <div className="border border-emerald-500/35 bg-emerald-500/10 p-3 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="font-ui text-xs text-emerald-200">{uploadState.successMessage}</p>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,.mp4,.webm"
          className="sr-only"
          onChange={(event) => {
            const files = Array.from(event.target.files || []);
            event.target.value = '';
            handleFiles(files);
          }}
        />

        <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isUploading || deleting}
              onClick={() => inputRef.current?.click()}
              className="px-4 py-2 bg-[#F5E027] text-[#080808] font-ui text-[10px] font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-1.5 hover:brightness-105 disabled:opacity-45 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {descriptor.hasVideo ? 'Replace Video' : 'Upload Video'}
            </button>

            {descriptor.hasVideo && (
              <button
                type="button"
                disabled={isUploading || deleting}
                onClick={() => onPreview(chapter, descriptor)}
                className="px-3.5 py-2 border border-white/20 text-[#F5F3EE] font-ui text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-1.5 hover:border-white/50 disabled:opacity-45 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Preview Video
              </button>
            )}
          </div>

          {descriptor.hasVideo && !confirmDelete && (
            <button
              type="button"
              disabled={isUploading || deleting}
              onClick={() => setConfirmDelete(true)}
              className="px-3 py-2 border border-red-500/30 text-red-300 font-ui text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-1.5 hover:bg-red-500/10 disabled:opacity-45 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Video
            </button>
          )}

          {descriptor.hasVideo && confirmDelete && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  await onDelete(chapter.id);
                  setConfirmDelete(false);
                }}
                className="px-3 py-2 bg-red-500 text-white font-ui text-[10px] uppercase tracking-[0.16em] hover:bg-red-600 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-2 border border-white/20 text-[#8E8C88] font-ui text-[10px] uppercase tracking-[0.16em] hover:text-[#F5F3EE] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export function AdminConfigPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedExperienceId = searchParams.get('experienceId') || '';

  const [systemStatus, setSystemStatus] = useState(null);
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [pageError, setPageError] = useState('');
  const [uploadStates, setUploadStates] = useState({});
  const [deletingChapterId, setDeletingChapterId] = useState('');
  const [previewItem, setPreviewItem] = useState(null);

  const loadAll = useCallback(async (expId = requestedExperienceId) => {
    setLoading(true);
    setPageError('');

    try {
      const [statusResult, workspaceResult] = await Promise.all([
        fetchAdminSystemStatus(),
        fetchAdminExperience(expId).catch((err) => ({ __error: err })),
      ]);

      setSystemStatus(statusResult);
      if (workspaceResult?.__error) {
        setPageError(
          workspaceResult.__error.message || 'Unable to load admin experience workspace.'
        );
      } else {
        setWorkspace(workspaceResult);
      }
    } catch (err) {
      setPageError(err.message || 'Unable to inspect system status.');
    } finally {
      setLoading(false);
    }
  }, [requestedExperienceId]);

  useEffect(() => {
    loadAll(requestedExperienceId);
  }, [loadAll, requestedExperienceId]);

  const handleRefreshStatus = async () => {
    setRefreshingStatus(true);
    try {
      const statusResult = await fetchAdminSystemStatus();
      setSystemStatus(statusResult);
    } catch (err) {
      setPageError(err.message || 'Failed to refresh status.');
    } finally {
      setRefreshingStatus(false);
    }
  };

  const handleSelectFile = async (chapterId, file) => {
    const activeExp = workspace?.experience;
    if (!activeExp?._id) {
      setUploadStates((prev) => ({
        ...prev,
        [chapterId]: {
          uploading: false,
          progress: 0,
          stage: '',
          error: 'Experience workspace has not finished loading yet. Please refresh and try again.',
          successMessage: '',
        },
      }));
      return;
    }

    const limits = workspace?.limits || systemStatus?.details?.limits || DEFAULT_ADMIN_VIDEO_LIMITS;

    setUploadStates((prev) => ({
      ...prev,
      [chapterId]: {
        uploading: true,
        progress: 2,
        stage: 'Starting upload...',
        error: '',
        successMessage: '',
      },
    }));

    try {
      const result = await uploadAdminChapterVideo({
        experienceId: activeExp._id,
        chapterId,
        file,
        limits,
        onProgress: (progress) => {
          setUploadStates((prev) => ({
            ...prev,
            [chapterId]: {
              ...prev[chapterId],
              uploading: true,
              progress,
            },
          }));
        },
        onStage: (stage) => {
          setUploadStates((prev) => ({
            ...prev,
            [chapterId]: {
              ...prev[chapterId],
              uploading: true,
              stage,
            },
          }));
        },
      });

      setWorkspace((prev) => {
        if (!prev) return prev;
        const nextAssets = [
          result.asset,
          ...(prev.assets || []).filter(
            (a) => a.id !== result.asset.id && a.id !== result.replacedAssetId
          ),
        ];
        return {
          ...prev,
          experience: result.experience,
          assets: nextAssets,
        };
      });

      setUploadStates((prev) => ({
        ...prev,
        [chapterId]: {
          uploading: false,
          progress: 100,
          stage: '',
          error: '',
          successMessage: `Saved to Cloudinary & MongoDB (${formatBytesCompact(result.asset?.bytes)}, ${formatDurationCompact(result.asset?.duration)}).`,
        },
      }));
    } catch (err) {
      // Failed upload preserves existing chapter video untouched.
      setUploadStates((prev) => ({
        ...prev,
        [chapterId]: {
          uploading: false,
          progress: 0,
          stage: '',
          error: err.message || 'Video upload failed. Existing chapter video preserved.',
          successMessage: '',
        },
      }));
    }
  };

  const handleDeleteVideo = async (chapterId) => {
    const activeExp = workspace?.experience;
    if (!activeExp?._id) return;

    setDeletingChapterId(chapterId);
    setUploadStates((prev) => ({
      ...prev,
      [chapterId]: {
        uploading: false,
        progress: 0,
        stage: '',
        error: '',
        successMessage: '',
      },
    }));

    try {
      const result = await deleteAdminChapterVideo({
        experienceId: activeExp._id,
        chapterId,
      });

      setWorkspace((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          experience: result.experience,
          assets: result.deletedAssetId
            ? (prev.assets || []).filter((item) => item.id !== result.deletedAssetId)
            : prev.assets,
        };
      });

      setUploadStates((prev) => ({
        ...prev,
        [chapterId]: {
          uploading: false,
          progress: 0,
          stage: '',
          error: '',
          successMessage: 'Chapter video removed from Cloudinary and MongoDB.',
        },
      }));
    } catch (err) {
      setUploadStates((prev) => ({
        ...prev,
        [chapterId]: {
          uploading: false,
          progress: 0,
          stage: '',
          error: err.message || 'Failed to delete chapter video.',
          successMessage: '',
        },
      }));
    } finally {
      setDeletingChapterId('');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const rawExperience = workspace?.experience || null;
  const normalizedExperience = rawExperience ? fromApiExperience(rawExperience) : null;
  const assetRegistry = buildAssetRegistryFromAssets(workspace?.assets || []);
  const chapters = rawExperience?.chapters || [];
  const limits = workspace?.limits || systemStatus?.details?.limits || DEFAULT_ADMIN_VIDEO_LIMITS;
  const accessMode = systemStatus?.details?.adminAccessMode || user?.adminAccess?.mode || 'role';

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F3EE]">
      {/* Header */}
      <header className="min-h-[56px] border-b border-white/10 bg-[#0D0D0F] px-5 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-display text-2xl tracking-wider text-[#F5E027] uppercase">
            HER
          </span>
          <span className="font-ui text-xs uppercase tracking-[0.2em] text-[#F5F3EE]">
            OurStory Studio Admin Configuration
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#F5E027]/35 bg-[#F5E027]/10 text-[#F5E027] font-ui text-[10px] uppercase tracking-[0.18em]">
            <ShieldCheck className="w-3 h-3" />
            {accessMode === 'dev-override' ? 'Admin Access · Dev Override' : 'Admin Access'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/experience"
            state={
              normalizedExperience
                ? { experience: normalizedExperience, assetRegistry }
                : undefined
            }
            className="px-3 py-1.5 border border-[#F5E027]/40 text-[#F5E027] hover:bg-[#F5E027] hover:text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-1.5 transition-colors"
          >
            Open Cinematic View
            <ExternalLink className="w-3 h-3" />
          </Link>

          <Link
            to="/dashboard"
            className="px-3 py-1.5 border border-white/20 text-[#F5F3EE] hover:border-white/50 font-ui text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3 h-3" />
            Back to Dashboard
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 border border-white/15 text-[#8E8C88] hover:text-[#F5F3EE] hover:border-white/40 font-ui text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-8">
        {/* System Status */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-ui text-[10px] uppercase tracking-[0.26em] text-[#F5E027]">
                Infrastructure Verification
              </p>
              <h1 className="font-serif-editorial text-2xl sm:text-3xl text-[#F5F3EE]">
                System Connection & Storage Status
              </h1>
            </div>

            <button
              type="button"
              onClick={handleRefreshStatus}
              disabled={refreshingStatus}
              className="px-3.5 py-2 border border-white/20 text-xs font-ui uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] inline-flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingStatus ? 'animate-spin' : ''}`} />
              Verify Connections
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatusBadge
              label="Backend API"
              status={systemStatus?.server || (loading ? 'checking' : 'connected')}
              detail={user?.email ? `Signed in as ${user.email}` : 'Express API ready'}
              icon={Server}
            />
            <StatusBadge
              label="MongoDB Atlas"
              status={systemStatus?.mongodb || 'unknown'}
              detail="Metadata & experience registry only"
              icon={Database}
            />
            <StatusBadge
              label="Cloudinary Direct"
              status={systemStatus?.cloudinary || 'unknown'}
              detail={
                systemStatus?.details?.cloudinaryMessage ||
                'Exclusive signed video upload target'
              }
              icon={Cloud}
            />
          </div>
        </section>

        {pageError && (
          <div className="border border-red-500/40 bg-red-500/10 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <p className="font-ui text-xs">{pageError}</p>
            </div>
            <button
              type="button"
              onClick={() => loadAll(requestedExperienceId)}
              className="px-3 py-1.5 border border-red-400/40 font-ui text-[10px] uppercase tracking-wider text-red-200 hover:bg-red-500/20 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Experience Selector + Upload Rules */}
        <section className="border border-white/10 bg-[#0D0D0F] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#8E8C88]">
              Active Cinematic Experience
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl uppercase tracking-wide text-[#F5F3EE]">
                {rawExperience?.title || 'HER'}
              </h2>
              {rawExperience?._id && (
                <Link
                  to={`/studio/${rawExperience._id}`}
                  className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5E027] hover:underline"
                >
                  Open in Studio →
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {workspace?.experiences?.length > 1 && (
              <label className="flex items-center gap-2 font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                Target
                <select
                  value={rawExperience?._id || ''}
                  onChange={(event) => {
                    const nextId = event.target.value;
                    if (nextId) {
                      setSearchParams({ experienceId: nextId });
                    }
                  }}
                  className="bg-[#080808] border border-white/20 px-3 py-1.5 text-xs font-ui text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                >
                  {workspace.experiences.map((expItem) => (
                    <option key={expItem.id} value={expItem.id}>
                      {expItem.title} ({expItem.chapterCount} ch)
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="border-l border-white/10 pl-4 font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] space-y-0.5">
              <p className="text-[#F5F3EE]">Direct Browser → Cloudinary Policy</p>
              <p>
                MP4 / WebM · Max{' '}
                {Math.round(((limits.maxVideoBytes || 20 * 1024 * 1024) / (1024 * 1024)) * 10) / 10}{' '}
                MB · Max {limits.maxVideoDurationSeconds || 15}s
              </p>
            </div>
          </div>
        </section>

        {/* Chapter Video Management Grid */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-ui text-[10px] uppercase tracking-[0.26em] text-[#F5E027]">
                Chapter Media Registry
              </p>
              <h2 className="font-serif-editorial text-2xl text-[#F5F3EE]">
                Five-Chapter Direct Video Assignment
              </h2>
            </div>
            <p className="font-ui text-xs text-[#8E8C88]">
              {chapters.filter((ch) => resolveAdminVideoDescriptor(ch, workspace?.assets).hasVideo).length}{' '}
              of {chapters.length} chapters assigned
            </p>
          </div>

          {loading ? (
            <div className="border border-white/10 bg-[#0D0D0F] p-12 text-center">
              <p className="font-ui text-xs uppercase tracking-[0.24em] text-[#8E8C88]">
                Loading chapter video panels...
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {chapters.map((chapter, idx) => (
                <ChapterVideoPanel
                  key={chapter.id || idx}
                  chapter={chapter}
                  index={idx}
                  descriptor={resolveAdminVideoDescriptor(chapter, workspace?.assets || [])}
                  limits={limits}
                  uploadState={uploadStates[chapter.id]}
                  onSelectFile={handleSelectFile}
                  onPreview={(selectedChapter, selectedDescriptor) =>
                    setPreviewItem({
                      chapter: selectedChapter,
                      index: idx,
                      descriptor: selectedDescriptor,
                    })
                  }
                  onDelete={handleDeleteVideo}
                  deleting={deletingChapterId === chapter.id}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Video Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewItem.chapter?.title || 'Chapter'} video`}
        >
          <div className="max-w-4xl w-full border border-white/15 bg-[#0D0D0F] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4">
              <div>
                <p className="font-ui text-[10px] uppercase tracking-[0.22em] text-[#F5E027]">
                  Chapter {ROMAN_NUMERALS[previewItem.index] || previewItem.index + 1} · Verified
                  Cloudinary Stream
                </p>
                <h3 className="font-display text-2xl uppercase text-[#F5F3EE]">
                  {previewItem.chapter?.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-2 border border-white/15 text-[#8E8C88] hover:text-[#F5F3EE] hover:border-white/40 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#080808] aspect-video">
              <video
                src={previewItem.descriptor.url}
                poster={previewItem.descriptor.posterUrl || undefined}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain"
              />
            </div>

            <div className="px-5 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] font-ui text-[#8E8C88]">
              <span>
                {previewItem.descriptor.filename || 'video.mp4'} ·{' '}
                {formatDurationCompact(previewItem.descriptor.duration)} ·{' '}
                {formatBytesCompact(previewItem.descriptor.fileSize)}
              </span>
              <span className="truncate max-w-md">{previewItem.descriptor.publicId}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminConfigPage;
