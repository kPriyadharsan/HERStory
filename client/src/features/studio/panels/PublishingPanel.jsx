import { Check, Copy, ExternalLink } from 'lucide-react';
import { useState } from 'react';

export function PublishingPanel({ experience, onPatchSection, onSaveAndPublish }) {
  const publishing = experience.publishing || {};
  const [copied, setCopied] = useState(false);

  const isPublished = publishing.status === 'published';
  const shareUrl =
    typeof window !== 'undefined' && publishing.slug
      ? `${window.location.origin}/s/${publishing.slug}`
      : `/s/${publishing.slug || ''}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy share URL:', shareUrl);
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          09 · Publishing &amp; Share Link
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          URL Slug, Privacy &amp; Launch
        </h2>
      </header>

      <div className="border border-white/12 bg-[#0D0D0F] p-6 space-y-6">
        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Unique Share Slug
          </span>
          <div className="flex items-center border border-white/15 bg-[#080808]">
            <span className="px-3 text-xs font-mono text-[#8E8C88] border-r border-white/10">
              /s/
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
              className="flex-1 bg-transparent px-3 py-2.5 text-sm font-mono text-[#F5F3EE] focus:outline-none"
            />
          </div>
        </label>

        {/* Status Toggle */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() =>
              onPatchSection('publishing', { status: 'draft', isPublic: false })
            }
            className={`p-4 border text-left cursor-pointer transition-colors ${
              !isPublished
                ? 'border-[#F5E027] bg-[#F5E027]/10'
                : 'border-white/12 bg-[#080808] hover:border-white/30'
            }`}
          >
            <p className="font-ui text-xs uppercase tracking-[0.18em] text-[#F5F3EE]">
              Draft
            </p>
            <p className="font-ui text-[11px] text-[#8E8C88] mt-1">
              Private to your studio account and authenticated preview.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              onPatchSection('publishing', { status: 'published', isPublic: true })
            }
            className={`p-4 border text-left cursor-pointer transition-colors ${
              isPublished
                ? 'border-[#F5E027] bg-[#F5E027]/10'
                : 'border-white/12 bg-[#080808] hover:border-white/30'
            }`}
          >
            <p className="font-ui text-xs uppercase tracking-[0.18em] text-[#F5E027]">
              Published
            </p>
            <p className="font-ui text-[11px] text-[#8E8C88] mt-1">
              Live at your unique URL with zero recipient login required.
            </p>
          </button>
        </div>

        {/* Optional Passcode */}
        <div className="border-t border-white/10 pt-5 space-y-3">
          <label className="inline-flex items-center gap-2.5 text-xs text-[#F5F3EE] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(publishing.passcodeProtected)}
              onChange={(e) =>
                onPatchSection('publishing', { passcodeProtected: e.target.checked })
              }
              className="accent-[#F5E027]"
            />
            <span>Require a recipient passcode before opening</span>
          </label>

          {publishing.passcodeProtected ? (
            <label className="block space-y-1.5 max-w-xs">
              <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
                Set / Update Passcode
              </span>
              <input
                type="text"
                value={publishing.newPasscode || ''}
                onChange={(e) =>
                  onPatchSection('publishing', { newPasscode: e.target.value })
                }
                placeholder="e.g. 1024 or special date"
                className="w-full bg-[#080808] border border-white/15 px-3 py-2 text-xs text-[#F5F3EE]"
              />
            </label>
          ) : null}
        </div>

        {/* Share URL Box */}
        <div className="border-t border-white/10 pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
              Recipient URL
            </span>
            {typeof onSaveAndPublish === 'function' ? (
              <button
                type="button"
                onClick={onSaveAndPublish}
                className="px-3.5 py-1.5 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] font-semibold cursor-pointer"
              >
                Save &amp; Publish Now
              </button>
            ) : null}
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
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            {isPublished ? (
              <a
                href={`/s/${publishing.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F5E027]/50 font-ui text-[10px] uppercase tracking-[0.16em] text-[#F5E027]"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PublishingPanel;
