import { Check, Copy, ExternalLink, Film, LogOut, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MediaRenderer } from '../features/media/MediaRenderer.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { isUserAdminAllowed } from '../services/adminService.js';
import {
  createExperience,
  deleteExperience,
  listExperiences,
  publishExperience,
  unpublishExperience,
} from '../services/experienceService.js';
import { fromApiExperience } from '../utils/experienceAdapter.js';

function formatTimestamp(iso) {
  if (!iso) return 'Just now';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return String(iso);
  }
}

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newRecipient, setNewRecipient] = useState('');
  const [creating, setCreating] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [publishingId, setPublishingId] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const loadExperiences = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const docs = await listExperiences();
      setExperiences(docs.map(fromApiExperience));
    } catch (err) {
      setError(err.message || 'Unable to load experiences.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExperiences();
  }, [loadExperiences]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    setError('');

    try {
      const created = await createExperience({
        title: newTitle.trim(),
        recipientName: newRecipient.trim() || 'Partner Name',
      });
      setNewTitle('');
      setNewRecipient('');
      setShowCreateForm(false);
      navigate(`/studio/${created._id}`);
    } catch (err) {
      setError(err.message || 'Could not create experience.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setError('');
    try {
      await deleteExperience(id);
      setExperiences((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId('');
    } catch (err) {
      setError(err.message || 'Could not delete experience.');
    } finally {
      setDeletingId('');
    }
  };

  const handleCopyShareUrl = async (exp) => {
    if (!exp?.publishing?.slug) return;
    const shareUrl = `${window.location.origin}/e/${exp.publishing.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(exp.id);
      window.setTimeout(() => setCopiedId(''), 2200);
    } catch {
      window.prompt('Copy share URL:', shareUrl);
    }
  };

  const handleTogglePublish = async (exp) => {
    setPublishingId(exp.id);
    setError('');
    try {
      const isPublished = exp.publishing?.status === 'published';
      const result = isPublished
        ? await unpublishExperience(exp.id)
        : await publishExperience(exp.id, {
            visibility: exp.publishing?.visibility === 'public' ? 'public' : 'unlisted',
          });
      const updated = fromApiExperience(result.experience);
      setExperiences((prev) =>
        prev.map((item) => (item.id === exp.id ? updated : item))
      );
    } catch (err) {
      const detail = Array.isArray(err.details) && err.details[0]?.message;
      setError(detail || err.message || 'Unable to update publication status.');
    } finally {
      setPublishingId('');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const publishedCount = experiences.filter(
    (e) => e.publishing?.status === 'published'
  ).length;

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex flex-col">
      {/* Studio Header */}
      <header className="h-[52px] border-b border-white/10 bg-[#0D0D0F] px-5 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <Link
            to="/dashboard"
            className="font-display text-xl tracking-wider uppercase text-[#F5E027]"
          >
            OURSTORY STUDIO
          </Link>
          <span className="hidden sm:inline text-[10px] uppercase tracking-[0.22em] text-[#8E8C88]">
            Creator Workspace
          </span>
        </div>

        <div className="flex items-center gap-4">
          {isUserAdminAllowed(user) && (
            <Link
              to="/admin/config"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F5E027]/45 bg-[#F5E027]/10 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5E027] hover:bg-[#F5E027] hover:text-[#080808] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Config</span>
            </Link>
          )}
          <div className="hidden md:block text-right">
            <p className="font-ui text-xs text-[#F5F3EE]">{user?.name}</p>
            <p className="font-ui text-[10px] text-[#8E8C88]">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 space-y-10">
        {/* Welcome Banner */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div className="space-y-2">
            <p className="font-ui text-[11px] uppercase tracking-[0.24em] text-[#8E8C88]">
              Welcome, {user?.name || 'Creator'}
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#F5F3EE] leading-none">
              Your Cinematic <em className="italic text-[#F5E027] font-normal">Stories</em>
            </h1>
            <p className="font-ui text-xs text-[#8E8C88] pt-1">
              {experiences.length} {experiences.length === 1 ? 'experience' : 'experiences'} ·{' '}
              {publishedCount} published
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#F5E027] text-[#080808] font-ui text-xs uppercase tracking-[0.2em] font-semibold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Experience</span>
          </button>
        </section>

        {/* Inline Creation Bar */}
        {showCreateForm ? (
          <form
            onSubmit={handleCreate}
            className="border border-[#F5E027]/40 bg-[#0D0D0F] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-ui text-xs uppercase tracking-[0.2em] text-[#F5E027]">
                New Romantic Experience
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] hover:text-[#F5F3EE] cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                  Experience Title
                </span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Autumn in Kyoto"
                  className="w-full bg-[#080808] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                  Recipient Name (Optional)
                </span>
                <input
                  type="text"
                  maxLength={80}
                  value={newRecipient}
                  onChange={(e) => setNewRecipient(e.target.value)}
                  placeholder="e.g. Maya"
                  className="w-full bg-[#080808] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={creating || !newTitle.trim()}
                className="px-5 py-2.5 bg-[#F5E027] text-[#080808] font-ui text-xs uppercase tracking-[0.2em] font-semibold disabled:opacity-45 cursor-pointer"
              >
                {creating ? 'Creating...' : 'Create & Open Studio →'}
              </button>
            </div>
          </form>
        ) : null}

        {error ? (
          <div className="border border-red-400/40 bg-red-950/30 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        ) : null}

        {/* Experience List */}
        {loading ? (
          <div className="py-16 text-center font-ui text-xs uppercase tracking-[0.22em] text-[#8E8C88]">
            Loading your experiences...
          </div>
        ) : experiences.length === 0 ? (
          <div className="border border-white/10 bg-[#0D0D0F] p-12 text-center space-y-4">
            <Film className="w-8 h-8 text-[#F5E027] mx-auto opacity-80" />
            <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
              No experiences created yet
            </h2>
            <p className="font-ui text-xs text-[#8E8C88] max-w-md mx-auto leading-relaxed">
              Start your first multi-chapter cinematic story with custom photographs,
              looping clips, spatial notes, and music.
            </p>
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="px-5 py-2.5 bg-[#F5E027] text-[#080808] font-ui text-xs uppercase tracking-[0.2em] font-semibold cursor-pointer"
            >
              Create First Experience
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/10 border border-white/10 bg-[#0D0D0F]">
            {experiences.map((exp) => {
              const firstChapter = exp.chapters?.[0];
              const isPublished = exp.publishing?.status === 'published';
              const isCopied = copiedId === exp.id;
              const isConfirmingDelete = confirmDeleteId === exp.id;

              return (
                <article
                  key={exp.id}
                  data-experience-id={exp.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-5 hover:bg-white/[0.02] transition-colors"
                >
                  {/* Thumbnail Preview */}
                  <div className="w-full lg:w-44 aspect-video bg-[#080808] border border-white/10 overflow-hidden shrink-0">
                    <MediaRenderer
                      media={firstChapter?.heroPreviewMedia || firstChapter?.primaryMedia}
                      poster={firstChapter?.posterMedia}
                      shouldPlay={false}
                      preloadMode="none"
                      chapterNumber={1}
                      chapterLabel={exp.brandWordmark || exp.title}
                    />
                  </div>

                  {/* Metadata */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`px-2 py-0.5 font-ui text-[9px] uppercase tracking-[0.2em] border ${
                          isPublished
                            ? 'border-[#F5E027]/60 bg-[#F5E027]/10 text-[#F5E027]'
                            : 'border-white/15 text-[#8E8C88]'
                        }`}
                      >
                        {isPublished
                          ? exp.publishing?.visibility === 'public'
                            ? 'Published · Public'
                            : 'Published · Unlisted'
                          : 'Draft'}
                      </span>
                      <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                        {exp.chapters?.length || 0} Chapters
                      </span>
                      {exp.recipientName ? (
                        <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                          · For {exp.recipientName}
                        </span>
                      ) : null}
                    </div>

                    <h3 className="font-serif-editorial text-2xl text-[#F5F3EE] truncate">
                      {exp.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] font-ui text-[#8E8C88]">
                      <span className="font-mono text-[#F5F3EE]/70">
                        /e/{exp.publishing?.slug}
                      </span>
                      <span>Last edited {formatTimestamp(exp.updatedAt)}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/studio/${exp.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] font-semibold hover:opacity-90"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </Link>

                    <Link
                      to={`/preview/${exp.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Preview</span>
                    </Link>

                    <button
                      type="button"
                      disabled={publishingId === exp.id}
                      onClick={() => handleTogglePublish(exp)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] disabled:opacity-45 cursor-pointer"
                    >
                      <span>
                        {publishingId === exp.id
                          ? 'Updating...'
                          : isPublished
                            ? 'Unpublish'
                            : 'Publish'}
                      </span>
                    </button>

                    {isPublished ? (
                      <button
                        type="button"
                        onClick={() => handleCopyShareUrl(exp)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#F5E027]/40 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5E027] hover:bg-[#F5E027]/10 transition-colors cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Share URL</span>
                          </>
                        )}
                      </button>
                    ) : null}

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === exp.id}
                          onClick={() => handleDelete(exp.id)}
                          className="px-3 py-2 bg-red-500 text-white font-ui text-[10px] uppercase tracking-[0.16em] cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === exp.id ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId('')}
                          className="px-2.5 py-2 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#8E8C88] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(exp.id)}
                        aria-label={`Delete ${exp.title}`}
                        className="p-2 border border-white/15 text-[#8E8C88] hover:border-red-400/60 hover:text-red-300 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default DashboardPage;
