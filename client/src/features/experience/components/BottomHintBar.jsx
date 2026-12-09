import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';

export function BottomHintBar({
  hintText = 'SCROLL TO BEGIN',
  subtitleText = '',
  accentColor = '#F5E027',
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
        y: 4,
        repeat: -1,
        yoyo: true,
        duration: 0.95,
        ease: 'sine.inOut',
      });
    }, arrowRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={barRef}
      className="relative z-20 h-9 shrink-0 bg-[#080808]/95 border-t border-white/10 px-4 sm:px-7 flex items-center justify-between gap-4"
    >
      <p className="font-ui text-[10px] uppercase tracking-[0.2em] text-[#8E8C88] truncate">
        {subtitleText}
      </p>

      <button
        type="button"
        onClick={onTriggerBegin}
        className="inline-flex items-center gap-2 font-ui text-[10px] uppercase tracking-[0.24em] text-[#F5F3EE] hover:text-[var(--exp-accent,#F5E027)] transition-colors shrink-0 cursor-pointer"
      >
        <span>{hintText || 'SCROLL TO BEGIN'}</span>
        <span
          ref={arrowRef}
          aria-hidden="true"
          style={{ color: accentColor }}
          className="inline-flex items-center justify-center text-xs leading-none"
        >
          ↓
        </span>
      </button>
    </div>
  );
}
