import { useEffect, useRef } from 'react';
import { cn } from '../../../utils/cn.js';
import { prefersReducedMotion } from '../../../utils/gsapConfig.js';

function getDirectionVector(direction) {
  if (typeof direction === 'number' && Number.isFinite(direction)) {
    const rad = (direction * Math.PI) / 180;
    return { vx: Math.cos(rad), vy: Math.sin(rad) };
  }

  switch (direction) {
    case 'down-right':
      return { vx: 0.45, vy: 1 };
    case 'down':
      return { vx: 0, vy: 1 };
    case 'drift':
      return { vx: 0.65, vy: 0.25 };
    case 'up':
      return { vx: 0.15, vy: -0.9 };
    case 'down-left':
    default:
      return { vx: -0.45, vy: 1 };
  }
}

function createParticle(width, height, baseSpeed, direction, style, initialScatter = false) {
  const { vx, vy } = getDirectionVector(direction);
  const scale = 0.6 + Math.random() * 0.9;
  const speedFactor = (0.45 + Math.random() * 0.85) * baseSpeed;

  let x = Math.random() * width;
  let y = initialScatter ? Math.random() * height : vy < 0 ? height + 20 : -20;
  if (!initialScatter && Math.abs(vx) > Math.abs(vy)) {
    x = vx > 0 ? -20 : width + 20;
    y = Math.random() * height;
  }

  return {
    x,
    y,
    vx: vx * speedFactor * 42 + (Math.random() - 0.5) * 14,
    vy: vy * speedFactor * 46,
    size: (style === 'gold' ? 5 : 8) * scale,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 1.4,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: 10 + Math.random() * 18,
    alpha: 0.45 + Math.random() * 0.55,
    tilt: 0.45 + Math.random() * 0.55,
  };
}

function drawPetalShape(ctx, particle, style) {
  const s = particle.size;
  ctx.beginPath();

  if (style === 'gold') {
    ctx.moveTo(0, -s * 0.7);
    ctx.quadraticCurveTo(s * 0.6, -s * 0.2, s * 0.4, s * 0.6);
    ctx.quadraticCurveTo(0, s * 0.8, -s * 0.5, s * 0.3);
    ctx.closePath();
    return;
  }

  if (style === 'jasmine') {
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.42, -s * 0.2, 0, s);
    ctx.quadraticCurveTo(-s * 0.42, -s * 0.2, 0, -s);
    ctx.closePath();
    return;
  }

  if (style === 'blossom') {
    ctx.moveTo(0, s * 0.7);
    ctx.bezierCurveTo(-s * 0.85, s * 0.25, -s * 0.75, -s * 0.7, -s * 0.2, -s * 0.85);
    ctx.lineTo(0, -s * 0.55);
    ctx.lineTo(s * 0.2, -s * 0.85);
    ctx.bezierCurveTo(s * 0.75, -s * 0.7, s * 0.85, s * 0.25, 0, s * 0.7);
    ctx.closePath();
    return;
  }

  // Default: rose petal
  ctx.moveTo(0, -s * 0.85);
  ctx.bezierCurveTo(s * 0.85, -s * 0.45, s * 0.75, s * 0.55, 0, s * 0.85);
  ctx.bezierCurveTo(-s * 0.75, s * 0.55, -s * 0.85, -s * 0.45, 0, -s * 0.85);
  ctx.closePath();
}

export function PetalCanvas({
  enabled = true,
  count = 24,
  speed = 1,
  direction = 'down-left',
  color = '#F5E027',
  opacity = 0.72,
  blur = 0,
  style = 'rose',
  className = '',
}) {
  const canvasRef = useRef(null);
  const reducedMotion = prefersReducedMotion();
  const isActive = Boolean(enabled) && style !== 'none' && count > 0 && !reducedMotion;

  useEffect(() => {
    if (!isActive || typeof window === 'undefined') {
      return undefined;
    }

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const safeCount = Math.max(0, Math.min(80, Math.round(count)));
    const safeSpeed = Math.max(0.1, Math.min(5, speed));
    const safeOpacity = Math.max(0, Math.min(1, opacity));

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!canvas) return;
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const particles = Array.from({ length: safeCount }, () =>
      createParticle(width, height, safeSpeed, direction, style, true)
    );

    let rafId = null;
    let lastTime = performance.now();
    let isPaused = typeof document !== 'undefined' ? document.hidden : false;

    const step = (now) => {
      if (isPaused) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.swayPhase += dt * 1.6 * safeSpeed;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rotation += p.rotationSpeed * dt;

        const outOfBounds =
          p.y > height + 32 ||
          p.y < -36 ||
          p.x > width + 36 ||
          p.x < -36;

        if (outOfBounds) {
          particles[i] = createParticle(width, height, safeSpeed, direction, style, false);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.max(0.35, Math.abs(Math.cos(p.swayPhase * 0.6)) * p.tilt));
        ctx.globalAlpha = safeOpacity * p.alpha;
        ctx.fillStyle = color;
        drawPetalShape(ctx, p, style);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(step);
    };

    const handleVisibility = () => {
      isPaused = document.hidden;
      if (!isPaused && rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(step);
      }
    };

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    document.addEventListener('visibilitychange', handleVisibility);
    if (!isPaused) {
      rafId = window.requestAnimationFrame(step);
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', resize);
      }
    };
  }, [color, count, direction, isActive, opacity, speed, style]);

  if (!isActive) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="petal-canvas"
      style={blur > 0 ? { filter: `blur(${blur}px)` } : undefined}
      className={cn('pointer-events-none absolute inset-0 w-full h-full z-10', className)}
    />
  );
}

export default PetalCanvas;
