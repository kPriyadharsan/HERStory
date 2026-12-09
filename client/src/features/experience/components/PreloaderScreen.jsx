import { useEffect, useRef } from 'react';
import { configureGsap, gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';

export function PreloaderScreen({
  experience,
  isVisible = true,
  progress = 0,
  onExitComplete,
}) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const onExitCompleteRef = useRef(onExitComplete);

  useEffect(() => {
    onExitCompleteRef.current = onExitComplete;
  }, [onExitComplete]);

  useEffect(() => {
    configureGsap();
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return undefined;

    if (isVisible) {
      if (prefersReducedMotion()) {
        gsap.set(container, { opacity: 1 });
        gsap.set(content, { y: 0, opacity: 1 });
        return undefined;
      }

      const ctx = gsap.context(() => {
        gsap.set(container, { opacity: 1 });
        gsap.fromTo(
          content,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' }
        );
      }, containerRef);

      return () => ctx.revert();
    }

    if (prefersReducedMotion()) {
      onExitCompleteRef.current?.();
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.to(container, {
        opacity: 0,
        duration: 0.45,
        ease: 'power2.inOut',
        onComplete: () => {
          onExitCompleteRef.current?.();
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [isVisible]);

  const clampedProgress = Math.min(100, Math.max(0, Math.round(Number(progress) || 0)));
  const wordmark =
    experience?.preloader?.wordmark || experience?.brandWordmark || 'OURSTORY';
  const subtitle =
    experience?.preloader?.subtitle ||
    experience?.hero?.subtitle ||
    'AN EDITORIAL FILM IN CHAPTERS';

  return (
    <div
      ref={containerRef}
      role="status"
      aria-live="polite"
      aria-label="Loading cinematic experience"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#080808] px-6 select-none overflow-hidden"
    >
      <div
        ref={contentRef}
        className="relative z-10 flex flex-col items-center text-center max-w-4xl w-full space-y-6"
      >
        <div className="space-y-3">
          <h1
            className="font-display text-[clamp(4.5rem,13vw,9.5rem)] leading-[0.86] tracking-[0.02em] text-[#F5E027] uppercase"
            style={{ color: 'var(--exp-accent, #F5E027)' }}
          >
            {wordmark}
          </h1>
          {subtitle ? (
            <p className="font-ui text-[10px] uppercase tracking-[0.28em] text-[#8E8C88]">
              {subtitle}
            </p>
          ) : null}
        </div>

        <div className="w-40 space-y-2">
          <div className="h-px w-full bg-[#F5F3EE]/12 overflow-hidden">
            <div
              className="h-full transition-[width] duration-200 ease-out"
              style={{
                width: `${clampedProgress}%`,
                backgroundColor: 'var(--exp-accent, #F5E027)',
              }}
            />
          </div>
          <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#8E8C88] tabular-nums">
            {clampedProgress}%
          </p>
        </div>
      </div>
    </div>
  );
}
