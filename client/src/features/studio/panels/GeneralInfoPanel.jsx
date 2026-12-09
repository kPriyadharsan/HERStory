export function GeneralInfoPanel({ experience, onChange, onPatchSection }) {
  return (
    <div className="space-y-8 max-w-3xl">
      <header className="space-y-1 border-b border-white/10 pb-4">
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5E027]">
          01 · General Information
        </p>
        <h2 className="font-serif-editorial text-3xl text-[#F5F3EE]">
          Story Identity &amp; Dedication
        </h2>
        <p className="font-ui text-xs text-[#8E8C88]">
          Define the core title, wordmark, and opening editorial introduction for this experience.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Experience Title
          </span>
          <input
            type="text"
            maxLength={120}
            value={experience.title || ''}
            onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Autumn in Kyoto"
            className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Brand Wordmark (Navbar &amp; Loader)
          </span>
          <input
            type="text"
            maxLength={24}
            value={experience.brandWordmark || ''}
            onChange={(e) => {
              const val = e.target.value;
              onChange((prev) => ({
                ...prev,
                brandWordmark: val,
                preloader: {
                  ...(prev.preloader || {}),
                  wordmark: val,
                },
              }));
            }}
            placeholder="OURSTORY"
            className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-sm font-display tracking-wider uppercase text-[#F5E027] focus:outline-none focus:border-[#F5E027]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Recipient Name
          </span>
          <input
            type="text"
            maxLength={80}
            value={experience.recipientName || ''}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, recipientName: e.target.value }))
            }
            placeholder="Maya"
            className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Subtitle (Loader &amp; Hero)
          </span>
          <input
            type="text"
            maxLength={140}
            value={experience.hero?.subtitle || ''}
            onChange={(e) => {
              const val = e.target.value;
              onPatchSection('hero', { subtitle: val });
              onPatchSection('preloader', { subtitle: val });
            }}
            placeholder="Five moments crafted for you"
            className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          />
        </label>

        <label className="sm:col-span-2 block space-y-1.5">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            Introduction (Menu &amp; Opening Note)
          </span>
          <textarea
            rows={4}
            maxLength={500}
            value={experience.introduction || ''}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, introduction: e.target.value }))
            }
            placeholder="Write a warm introductory note that greets your recipient in the editorial menu..."
            className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-3 text-base font-serif-editorial italic text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
          />
        </label>
      </div>
    </div>
  );
}

export default GeneralInfoPanel;
