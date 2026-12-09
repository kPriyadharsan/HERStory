import { AlertTriangle, Check, Copy, ExternalLink, EyeOff, Globe, Lock } from 'lucide-react';
import { useState } from 'react';

export function PublishingPanel({
  experience,
  publishingAction = false,
  onPatchSection,
  onPublish,
  onUnpublish,
}) {
  const publishing = experience.publishing || {};
  const [copied, setCopied] = useState(false);

  const isPublished = publishing.status === 'published';
  const visibility = isPublished
    ? publishing.visibility === 'public'
      ? 'public'
      : 'unlisted'
    : 'draft';

  const sharePath = publishing.slug ? `/e/${publishing.slug}` : '/e/';
  const shareUrl =
    typeof window !== 'undefined' && publishing.slug
      ? `${window.location.origin}${sharePath}`
      : sharePath;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy share URL:', shareUrl);
    }
  };

  const handleSelectVisibility = (nextVisibility) => {
    if (nextVisibility === 'draft') {
      onPatchSection('publishing', {
        status: 'draft',
        visibility: 'draft',
        isPublic: false,
      });
      return;
    }
    onPatchSection('publishing', {
      status: 'published',
      visibility: nextVisibility,
      isPublic: nextVisibility === 'public',
    });
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          09 · Publishing &amp; Privacy
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          URL Slug, Visibility &amp; Release
        </h2>
        <p className="font-ui text-xs text-[#8E8C88]">
          Publish your experience to generate a shareable recipient link under `/e/:slug`.
        </p>
      </header>

      <div className="border border-white/12 bg-[#0D0D0F] p-6 space-y-6">
        {/* Custom Slug */}
        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Unique Experience Slug
          </span>
          <div className="flex items-center border border-white/15 bg-[#080808]">
            <span className="px-3 text-xs font-mono text-[#8E8C88] border-r border-white/10">
              /e/
            </span>
            <input
              type="text"
              value={publishing.slug || ''}
              onChange={(e) =>
                onPatchSection('publishing', {
                  slug: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]+/g, '-')
                    .replace(/^-+/, ''),
                })
              }
              placeholder="special-story"
              className="flex-1 bg-transparent px-3 py-2.5 text-sm font-mono text-[#F5F3EE] focus:outline-none"
            />
          </div>
          <p className="font-ui text-[11px] text-[#8E8C88]">
            If another creator already uses this slug, a unique suffix is appended automatically on publish.
          </p>
        </label>

        {/* Three Visibility Modes */}
        <div className="space-y-2.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] block">
            Visibility &amp; Discovery
          </span>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => handleSelectVisibility('draft')}
              className={`p-4 border text-left cursor-pointer transition-colors space-y-1.5 ${
                visibility === 'draft'
                  ? 'border-[#F5E027] bg-[#F5E027]/10'
                  : 'border-white/12 bg-[#080808] hover:border-white/30'
              }`}
            >
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-[#F5F3EE]" />
                <p className="font-ui text-xs uppercase tracking-[0.16em] text-[#F5F3EE]">
                  Draft
                </p>
              </div>
              <p className="font-ui text-[11px] text-[#8E8C88] leading-snug">
                Owner only. Accessible in Studio and authenticated preview; `/e/:slug` returns 404.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectVisibility('unlisted')}
              className={`p-4 border text-left cursor-pointer transition-colors space-y-1.5 ${
                visibility === 'unlisted'
                  ? 'border-[#F5E027] bg-[#F5E027]/10'
                  : 'border-white/12 bg-[#080808] hover:border-white/30'
              }`}
            >
              <div className="flex items-center gap-2">
                <EyeOff className="w-3.5 h-3.5 text-[#F5E027]" />
                <p className="font-ui text-xs uppercase tracking-[0.16em] text-[#F5E027]">
                  Published · Unlisted
                </p>
              </div>
              <p className="font-ui text-[11px] text-[#8E8C88] leading-snug">
                Accessible via its URL and excluded from search indexing (`noindex`) and public discovery.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handleSelectVisibility('public')}
              className={`p-4 border text-left cursor-pointer transition-colors space-y-1.5 ${
                visibility === 'public'
                  ? 'border-[#F5E027] bg-[#F5E027]/10'
                  : 'border-white/12 bg-[#080808] hover:border-white/30'
              }`}
            >
              <div className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-[#F5E027]" />
                <p className="font-ui text-xs uppercase tracking-[0.16em] text-[#F5E027]">
                  Published · Public
                </p>
              </div>
              <p className="font-ui text-[11px] text-[#8E8C88] leading-snug">
                Accessible via its URL and eligible for search engine indexing.
              </p>
            </button>
          </div>
        </div>

        {/* Honest Unlisted Privacy Notice */}
        <div className="border border-white/12 bg-[#080808] p-4 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-[#F5E027] shrink-0 mt-0.5" />
          <p className="font-ui text-xs text-[#8E8C88] leading-relaxed">
            Unlisted links can still be shared and opened by anyone who has the URL. Ordinary
            Cloudinary secure URLs and unlisted experience pages are not private, password-protected,
            or confidential merely because the experience is unlisted.
          </p>
        </div>

        {/* Publish / Unpublish Action Bar */}
        <div className="border-t border-white/10 pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] block">
                Shareable URL
              </span>
              {experience.publishedAt ? (
                <span className="font-ui text-[11px] text-[#8E8C88]">
                  Published {new Date(experience.publishedAt).toLocaleString()}
                </span>
              ) : (
                <span className="font-ui text-[11px] text-[#8E8C88]">
                  Validates title and chapter media references before publishing.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isPublished && typeof onUnpublish === 'function' ? (
                <button
                  type="button"
                  disabled={publishingAction}
                  onClick={onUnpublish}
                  className="px-4 py-2 border border-white/20 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-red-400/60 hover:text-red-300 disabled:opacity-50 cursor-pointer"
                >
                  Unpublish
                </button>
              ) : null}

              {typeof onPublish === 'function' ? (
                <button
                  type="button"
                  disabled={publishingAction}
                  onClick={() =>
                    onPublish({
                      visibility: visibility === 'public' ? 'public' : 'unlisted',
                      slug: publishing.slug,
                    })
                  }
                  className="px-4 py-2 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {publishingAction
                    ? 'Updating...'
                    : isPublished
                      ? 'Update Published Link'
                      : 'Publish Experience'}
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 p-3 bg-[#080808] border border-white/15">
            <code className="flex-1 min-w-0 text-xs text-[#F5F3EE] truncate">
              {shareUrl}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy URL'}</span>
            </button>
            {isPublished ? (
              <a
                href={sharePath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F5E027]/50 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5E027]"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open Public Page</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PublishingPanel;
