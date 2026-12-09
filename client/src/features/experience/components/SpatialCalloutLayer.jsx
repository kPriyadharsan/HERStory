import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../../utils/cn.js';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';

function isCalloutVisibleAtTime(callout, currentTime) {
  const hasStart = typeof callout.startTime === 'number' && Number.isFinite(callout.startTime);
  const hasEnd = typeof callout.endTime === 'number' && Number.isFinite(callout.endTime);

  if (hasStart && currentTime < callout.startTime) {
    return false;
  }
  if (hasEnd && currentTime > callout.endTime) {
    return false;
  }
  return true;
}

function CalloutNode({ callout, accentColor, isExpanded, onToggle }) {
  const align = callout.align || 'right';
  const showDot = callout.showAnchorDot !== false;
  const showLine = callout.showConnectingLine !== false;
  const labelText = callout.label || callout.text || 'Detail';

  const layoutDirection =
    align === 'left'
      ? 'flex-row-reverse'
      : align === 'top'
        ? 'flex-col-reverse'
        : align === 'bottom'
          ? 'flex-col'
          : 'flex-row';

  const lineClass =
    align === 'top' || align === 'bottom' ? 'w-px h-5' : 'h-px w-6';

  return (
    <div
      data-spatial-callout
      data-callout-id={callout.id}
      style={{
        left: `${callout.xPercent}%`,
        top: `${callout.yPercent}%`,
      }}
      className={cn(
        'absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-auto',
        'flex items-center',
        layoutDirection
      )}
    >
      {showDot ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-label={`Inspect detail: ${labelText}`}
          className="relative flex items-center justify-center w-4 h-4 rounded-full cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]"
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: accentColor }}
            className="absolute inset-0 rounded-full opacity-35 animate-ping"
          />
          <span
            aria-hidden="true"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 10px ${accentColor}`,
            }}
            className="relative w-2 h-2 rounded-full border border-[#080808]"
          />
        </button>
      ) : null}

      {showLine ? (
        <span
          aria-hidden="true"
          className={cn('bg-white/35 shrink-0', lineClass)}
        />
      ) : null}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className={cn(
          'group text-left px-3 py-1.5 rounded-full border border-white/15',
          'bg-[#080808]/75 backdrop-blur-md transition-all duration-200 cursor-pointer',
          'hover:border-white/35 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]',
          isExpanded && 'rounded-xl border-[var(--exp-accent,#F5E027)]/60 max-w-[230px]'
        )}
      >
        <span className="block font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] whitespace-nowrap">
          {labelText}
        </span>
        {callout.detail ? (
          <span
            className={cn(
              'block font-serif-editorial italic text-xs text-[#F5F3EE]/80 leading-snug transition-all',
              isExpanded ? 'mt-1 opacity-100' : 'hidden group-hover:block mt-1'
            )}
          >
            {callout.detail}
          </span>
        ) : null}
      </button>
    </div>
  );
}

export function SpatialCalloutLayer({
  callouts = [],
  enabled = true,
  currentTime = 0,
  accentColor = '#F5E027',
  mediaBounds = null,
  className = '',
}) {
  const [expandedId, setExpandedId] = useState(null);
  const layerRef = useRef(null);

  const visibleCallouts = useMemo(() => {
    if (!enabled || !Array.isArray(callouts)) return [];
    return callouts.filter((c) => c && isCalloutVisibleAtTime(c, currentTime));
  }, [callouts, currentTime, enabled]);

  const visibleIdsKey = visibleCallouts.map((c) => c.id).join(',');

  useEffect(() => {
    if (!enabled || visibleCallouts.length === 0 || !layerRef.current || prefersReducedMotion()) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-spatial-callout]',
        { opacity: 0, y: 8, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );
    }, layerRef);

    return () => ctx.revert();
  }, [enabled, visibleIdsKey, visibleCallouts.length]);

  if (!enabled || visibleCallouts.length === 0) {
    return null;
  }

  const boundsStyle = mediaBounds
    ? {
        left: `${mediaBounds.left}px`,
        top: `${mediaBounds.top}px`,
        width: `${mediaBounds.width}px`,
        height: `${mediaBounds.height}px`,
      }
    : undefined;

  return (
    <div
      ref={layerRef}
      data-testid="spatial-callout-layer"
      style={boundsStyle}
      className={cn(
        'pointer-events-none absolute z-20',
        !mediaBounds && 'inset-0',
        className
      )}
    >
      {visibleCallouts.map((callout) => (
        <CalloutNode
          key={callout.id}
          callout={callout}
          accentColor={accentColor}
          isExpanded={expandedId === callout.id}
          onToggle={() =>
            setExpandedId((prev) => (prev === callout.id ? null : callout.id))
          }
        />
      ))}
    </div>
  );
}

export default SpatialCalloutLayer;
