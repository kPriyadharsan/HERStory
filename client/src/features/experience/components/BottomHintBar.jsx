import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';

function padTwo(num) {
  return String(Math.max(1, num)).padStart(2, '0');
}

export function BottomHintBar({
  hintText = 'SCROLL TO BEGIN',
  subtitleText = '',
  totalChapters = 5,
  barRef,
  onTriggerBegin,
}) {
  const arrowRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion() || !arrowRef.current) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.to(arrowRef.current, {
        y: 3,
        repeat: -1,
        yoyo: true,
        duration: 0.95,
        ease: 'sine.inOut',
      });
    }, arrowRef);

    return () => ctx.revert();
  }, []);

  const rangeLabel =
    totalChapters > 1 ? `01 — ${padTwo(totalChapters)}` : '01';

  return (
    <div
      ref={barRef}
      data-testid="hero-bottom-hint-bar"
      className="relative z-20 h-[34px] shrink-0 bg-[#080808] border-t border-white/[0.08] px-5 grid grid-cols-[1fr_auto_1fr] items-center gap-4"
    >
      <p className="font-ui text-[9px] uppercase tracking-[0.2em] text-white/40 truncate">
        {subtitleText}
      </p>

      <button
        type="button"
        onClick={onTriggerBegin}
        className="justify-self-center inline-flex items-center gap-1.5 font-ui text-[9px] uppercase tracking-[0.26em] text-white/75 hover:text-white transition-colors shrink-0 cursor-pointer"
      >
        <span>{hintText || 'SCROLL TO BEGIN'}</span>
        <svg
          ref={arrowRef}
          aria-hidden="true"
          viewBox="0 0 10 6"
          className="w-2.5 h-1.5 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M1 1l4 4 4-4" />
        </svg>
      </button>

      <p className="font-ui text-[9px] tracking-[0.2em] text-white/35 text-right tabular-nums">
        {rangeLabel}
      </p>
    </div>
  );
}
