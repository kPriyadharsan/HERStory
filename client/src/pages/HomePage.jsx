import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { LayoutShell } from '../components/LayoutShell.jsx';
import { useAppConfig } from '../hooks/useAppConfig.js';
import { useBackendHealth } from '../hooks/useBackendHealth.js';
import { gsap, prefersReducedMotion } from '../utils/gsapConfig.js';

export function HomePage() {
  const { appName } = useAppConfig();
  const { health, loading, error, refetch } = useBackendHealth();
  const heroRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.from('[data-reveal]', {
        y: 22,
        opacity: 0,
        stagger: 0.1,
        duration: 0.7,
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <LayoutShell>
      <section
        ref={heroRef}
        className="flex-1 flex items-center justify-center px-6 py-16"
      >
        <div className="max-w-2xl w-full border border-[#F5F3EE]/12 bg-[#0D0D0F] p-8 md:p-12 space-y-8">
          <div className="space-y-3">
            <p
              data-reveal
              className="text-xs uppercase tracking-[0.25em] text-[#8E8C88]"
            >
              MERN Architecture Ready
            </p>
            <h1
              data-reveal
              className="font-display text-5xl md:text-7xl uppercase tracking-tight text-[#F5E027] leading-none"
            >
              {appName}
            </h1>
            <p
              data-reveal
              className="font-serif-editorial italic text-2xl text-[#F5F3EE]/90"
            >
              Cinematic romantic storytelling, engineered from the ground up.
            </p>
          </div>

          <div
            data-reveal
            className="border-t border-[#F5F3EE]/12 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          >
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.2em] text-[#8E8C88]">
                Backend API Status
              </p>
              {loading ? (
                <p className="text-sm text-[#F5F3EE]">Checking `/api/health`...</p>
              ) : error ? (
                <p className="text-sm text-red-400">{error}</p>
              ) : (
                <p className="text-sm text-[#F5F3EE]">
                  Connected · <span className="text-[#F5E027]">{health?.status}</span>{' '}
                  · DB: {health?.database?.state}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/dashboard"
                className="px-4 py-2 text-xs uppercase tracking-[0.18em] bg-[#F5E027] text-[#080808] font-semibold hover:opacity-90 transition-opacity"
              >
                Creator Studio
              </Link>
              <Link
                to="/login"
                className="px-4 py-2 text-xs uppercase tracking-[0.18em] border border-[#F5F3EE]/20 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/experience"
                className="px-4 py-2 text-xs uppercase tracking-[0.18em] border border-[#F5F3EE]/20 text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors"
              >
                Demo Shell
              </Link>
              <Link
                to="/engine-test"
                className="px-4 py-2 text-xs uppercase tracking-[0.18em] border border-[#F5F3EE]/20 text-[#8E8C88] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors"
              >
                Engine Test
              </Link>
              <button
                type="button"
                onClick={refetch}
                className="px-4 py-2 text-xs uppercase tracking-[0.18em] border border-[#F5F3EE]/20 text-[#8E8C88] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors cursor-pointer"
              >
                Ping API
              </button>
            </div>
          </div>
        </div>
      </section>
    </LayoutShell>
  );
}

export default HomePage;
