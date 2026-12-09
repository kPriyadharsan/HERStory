export function LayoutShell({ children }) {
  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex flex-col">
      <header className="border-b border-[#F5F3EE]/12 px-6 py-4 flex items-center justify-between">
        <span className="font-display tracking-wider text-xl text-[#F5E027] uppercase">
          OURSTORY STUDIO
        </span>
        <span className="text-xs uppercase tracking-[0.2em] text-[#8E8C88]">
          Task 01 Foundation
        </span>
      </header>
      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}
