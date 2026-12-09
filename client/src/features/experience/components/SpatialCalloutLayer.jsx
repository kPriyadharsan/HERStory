import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../../utils/cn.js';
import { gsap, prefersReducedMotion } from '../../../utils/gsapConfig.js';

const SEQUENTIAL_INITIAL_DELAY_MS = 1200;
const SEQUENTIAL_DISPLAY_MS = 2600;
const SEQUENTIAL_GAP_MS = 350;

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

function resolveEffectiveMode(calloutMode, callouts) {
  if (calloutMode === 'simultaneous' || calloutMode === 'timed' || calloutMode === 'sequential') {
    return calloutMode;
  }
  const hasExplicitTimings = Array.isArray(callouts) && callouts.some(
    (c) =>
      c &&
      ((typeof c.startTime === 'number' && Number.isFinite(c.startTime)) ||
        (typeof c.endTime === 'number' && Number.isFinite(c.endTime)))
  );
  return hasExplicitTimings ? 'timed' : 'sequential';
}

function CalloutNode({
  callout,
  accentColor,
  isExpanded,
  onToggle,
  onHoverChange,
}) {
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
    align === 'top' || align === 'bottom' ? 'w-px h-[22px]' : 'h-px w-[22px]';

  return (
    <div
      data-spatial-callout
      data-callout-id={callout.id}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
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
          className="relative flex items-center justify-center w-3.5 h-3.5 rounded-full cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]"
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: accentColor }}
            className="absolute w-3 h-3 rounded-full opacity-30 animate-ping"
          />
          <span
            aria-hidden="true"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 8px ${accentColor}`,
            }}
            className="relative w-1.5 h-1.5 rounded-full"
          />
        </button>
      ) : null}

      {showLine ? (
        <span
          aria-hidden="true"
          className={cn('bg-white/40 shrink-0', lineClass)}
        />
      ) : null}

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className={cn(
          'group text-left px-3 py-1 rounded-full border border-white/20',
          'bg-[#0A0A0C]/75 backdrop-blur-md transition-all duration-200 cursor-pointer',
          'hover:border-white/40 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]',
          isExpanded && 'rounded-xl py-1.5 border-[var(--exp-accent,#F5E027)]/60 max-w-[230px]'
        )}
      >
        <span className="block font-ui text-[9px] uppercase tracking-[0.2em] text-[#F5F3EE] whitespace-nowrap">
          {labelText}
        </span>
        {callout.detail ? (
          <span
            className={cn(
              'block font-serif-editorial italic text-xs text-[#F5F3EE]/85 leading-snug transition-all',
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
  calloutMode = 'sequential',
  enabled = true,
  currentTime = 0,
  accentColor = '#F5E027',
  mediaBounds = null,
  className = '',
}) {
  const [expandedId, setExpandedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [seqState, setSeqState] = useState({
    phase: 'initial', // 'initial' | 'showing' | 'gap'
    activeIndex: -1,
    nextIndex: 0,
  });
  const layerRef = useRef(null);

  const safeCallouts = useMemo(
    () => (Array.isArray(callouts) ? callouts.filter(Boolean) : []),
    [callouts]
  );
  const calloutsKey = safeCallouts.map((c) => c.id).join(',');
  const effectiveMode = useMemo(
    () => resolveEffectiveMode(calloutMode, safeCallouts),
    [calloutMode, safeCallouts]
  );
  const isCyclePaused = Boolean(expandedId || hoveredId);

  // Reset sequential state when callouts list, mode, or enabled changes
  useEffect(() => {
    setExpandedId(null);
    setHoveredId(null);
    setSeqState({
      phase: 'initial',
      activeIndex: -1,
      nextIndex: 0,
    });
  }, [calloutsKey, effectiveMode, enabled]);

  // Sequential auto-cycle state machine: 1.2s delay -> 2.6s active -> 0.35s gap -> next
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !enabled ||
      effectiveMode !== 'sequential' ||
      safeCallouts.length === 0 ||
      isCyclePaused
    ) {
      return undefined;
    }

    if (seqState.phase === 'initial') {
      const timer = window.setTimeout(() => {
        setSeqState({
          phase: 'showing',
          activeIndex: 0,
          nextIndex: safeCallouts.length > 1 ? 1 : 0,
        });
      }, SEQUENTIAL_INITIAL_DELAY_MS);
      return () => window.clearTimeout(timer);
    }

    if (seqState.phase === 'showing') {
      if (safeCallouts.length <= 1) {
        return undefined;
      }
      const nextIdx = (seqState.activeIndex + 1) % safeCallouts.length;
      const timer = window.setTimeout(() => {
        setSeqState({
          phase: 'gap',
          activeIndex: -1,
          nextIndex: nextIdx,
        });
      }, SEQUENTIAL_DISPLAY_MS);
      return () => window.clearTimeout(timer);
    }

    if (seqState.phase === 'gap') {
      const timer = window.setTimeout(() => {
        const idx = seqState.nextIndex % safeCallouts.length;
        setSeqState({
          phase: 'showing',
          activeIndex: idx,
          nextIndex: (idx + 1) % safeCallouts.length,
        });
      }, SEQUENTIAL_GAP_MS);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [effectiveMode, enabled, isCyclePaused, safeCallouts.length, seqState]);

  const visibleCallouts = useMemo(() => {
    if (!enabled || safeCallouts.length === 0) return [];
    if (effectiveMode === 'simultaneous') {
      return safeCallouts;
    }
    if (effectiveMode === 'timed') {
      return safeCallouts.filter((c) => isCalloutVisibleAtTime(c, currentTime));
    }
    // sequential
    if (seqState.phase !== 'showing' || seqState.activeIndex < 0) {
      return [];
    }
    const active = safeCallouts[seqState.activeIndex];
    return active ? [active] : [];
  }, [currentTime, effectiveMode, enabled, safeCallouts, seqState.activeIndex, seqState.phase]);

  const visibleIdsKey = visibleCallouts.map((c) => c.id).join(',');

  useEffect(() => {
    if (!enabled || visibleCallouts.length === 0 || !layerRef.current || prefersReducedMotion()) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-spatial-callout]',
        { opacity: 0, x: 6 },
        {
          opacity: 1,
          x: 0,
          duration: 0.3,
          stagger: 0.06,
          ease: 'power2.out',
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
      data-callout-mode={effectiveMode}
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
          onHoverChange={(hovered) =>
            setHoveredId((prev) =>
              hovered ? callout.id : prev === callout.id ? null : prev
            )
          }
          onToggle={() =>
            setExpandedId((prev) => (prev === callout.id ? null : callout.id))
          }
        />
      ))}
    </div>
  );
}

export default SpatialCalloutLayer;
