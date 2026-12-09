import { useEffect, useRef } from 'react';
import { cn } from '../../../utils/cn.js';
import { prefersReducedMotion } from '../../../utils/gsapConfig.js';

const PETAL_DOF_PALETTE = ['#F6B8C9', '#EFA1B8', '#FAD4DF'];
const VELOCITY_SCALE = 54;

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
      return { vx: -0.5, vy: 0.7 };
  }
}

function resolveTargetWind(cfg) {
  const hasWindX = typeof cfg.windX === 'number' && Number.isFinite(cfg.windX);
  const hasWindY = typeof cfg.windY === 'number' && Number.isFinite(cfg.windY);
  if (hasWindX || hasWindY) {
    return {
      windX: hasWindX ? cfg.windX : -0.5,
      windY: hasWindY ? cfg.windY : 0.7,
    };
  }
  const fallback = getDirectionVector(cfg.direction);
  return { windX: fallback.vx, windY: fallback.vy };
}

function createParticle(width, height, cfg, initialScatter = false) {
  const { windX, windY } = resolveTargetWind(cfg);
  const baseSpeed =
    typeof cfg.speed === 'number' && Number.isFinite(cfg.speed)
      ? Math.max(0.1, Math.min(5, cfg.speed))
      : 1;

  // Depth-of-field tier: 0 = far, 1 = mid, 2 = near
  const depthRoll = Math.random();
  const depthLayer = depthRoll < 0.35 ? 0 : depthRoll < 0.78 ? 1 : 2;
  const sizeScale = depthLayer === 0 ? 0.62 : depthLayer === 1 ? 0.94 : 1.32;
  const speedFactor =
    (depthLayer === 0 ? 0.72 : depthLayer === 1 ? 1.0 : 1.28) *
    (0.82 + Math.random() * 0.36);
  const baseAlpha =
    depthLayer === 0
      ? 0.28 + Math.random() * 0.18
      : depthLayer === 1
        ? 0.46 + Math.random() * 0.22
        : 0.58 + Math.random() * 0.26;

  let x;
  let y;
  if (initialScatter) {
    x = Math.random() * width;
    y = Math.random() * height;
  } else {
    const enterFromSideProb = Math.min(0.65, Math.abs(windX) / (Math.abs(windX) + Math.abs(windY) + 0.25));
    if (Math.random() < enterFromSideProb && Math.abs(windX) > 0.05) {
      x = windX < 0 ? width + 18 + Math.random() * 36 : -18 - Math.random() * 36;
      y = Math.random() * height * 0.9;
    } else if (windY < 0) {
      x = Math.random() * width;
      y = height + 18 + Math.random() * 32;
    } else {
      x =
        windX < 0
          ? Math.random() * (width + 120)
          : Math.random() * (width + 120) - 120;
      y = -18 - Math.random() * 36;
    }
  }

  const baseSize = cfg.style === 'gold' ? 5.5 : 8.5;

  return {
    x,
    y,
    vx: windX * VELOCITY_SCALE * baseSpeed * speedFactor + (Math.random() - 0.5) * 10,
    vy: windY * VELOCITY_SCALE * baseSpeed * speedFactor + (Math.random() - 0.5) * 6,
    speedFactor,
    depthLayer,
    size: baseSize * sizeScale * (0.85 + Math.random() * 0.3),
    paletteIndex: Math.floor(Math.random() * PETAL_DOF_PALETTE.length),
    roll: Math.random() * Math.PI * 2,
    rollSpeed: (Math.random() - 0.5) * 1.6,
    pitch: Math.random() * Math.PI * 2,
    pitchSpeed: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.4),
    yaw: Math.random() * Math.PI * 2,
    yawSpeed: (Math.random() - 0.5) * 1.5,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: 8 + Math.random() * 16,
    alpha: baseAlpha,
    fadeAlpha: initialScatter ? 0 : 1,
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

  // Default: soft organic rose petal
  ctx.moveTo(0, -s * 0.85);
  ctx.bezierCurveTo(s * 0.85, -s * 0.45, s * 0.75, s * 0.55, 0, s * 0.85);
  ctx.bezierCurveTo(-s * 0.75, s * 0.55, -s * 0.85, -s * 0.45, 0, -s * 0.85);
  ctx.closePath();
}

export function PetalCanvas({
  enabled = true,
  count = 24,
  windX = null,
  windY = null,
  speed = 1,
  direction = 'down-left',
  color = null,
  opacity = 0.78,
  blur = 0,
  style = 'rose',
  className = '',
}) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const configRef = useRef({});
  const reducedMotion = prefersReducedMotion();

  configRef.current = {
    enabled,
    count,
    windX,
    windY,
    speed,
    direction,
    color,
    opacity,
    blur,
    style,
  };

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      return undefined;
    }

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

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

    const initialCfg = configRef.current;
    const initialCount =
      initialCfg.enabled && initialCfg.style !== 'none'
        ? Math.max(0, Math.min(80, Math.round(initialCfg.count ?? 0)))
        : 0;
    if (particlesRef.current.length === 0 && initialCount > 0) {
      particlesRef.current = Array.from({ length: initialCount }, () =>
        createParticle(width, height, initialCfg, true)
      );
    }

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

      const cfg = configRef.current;
      const isDraining = !cfg.enabled || cfg.style === 'none';
      const targetCount = isDraining
        ? 0
        : Math.max(0, Math.min(80, Math.round(cfg.count ?? 0)));
      const { windX: targetWindX, windY: targetWindY } = resolveTargetWind(cfg);
      const safeSpeed =
        typeof cfg.speed === 'number' && Number.isFinite(cfg.speed)
          ? Math.max(0.1, Math.min(5, cfg.speed))
          : 1;
      const safeOpacity =
        typeof cfg.opacity === 'number' && Number.isFinite(cfg.opacity)
          ? Math.max(0, Math.min(1, cfg.opacity))
          : 0.78;
      const activeStyle = cfg.style && cfg.style !== 'none' ? cfg.style : 'rose';
      const customColor =
        typeof cfg.color === 'string' && cfg.color.trim() ? cfg.color.trim() : null;

      const particles = particlesRef.current;

      // Spawn new petals smoothly from top/right edges when targetCount grows
      if (particles.length < targetCount) {
        const deficit = targetCount - particles.length;
        const spawnBatch = Math.min(deficit, Math.max(1, Math.ceil(deficit * 0.18)));
        for (let s = 0; s < spawnBatch; s += 1) {
          particles.push(createParticle(width, height, cfg, false));
        }
      }

      ctx.clearRect(0, 0, width, height);

      const lerpRate = Math.min(1, dt * 3.4);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];

        const desiredVx = targetWindX * VELOCITY_SCALE * safeSpeed * p.speedFactor;
        const desiredVy = targetWindY * VELOCITY_SCALE * safeSpeed * p.speedFactor;
        p.vx += (desiredVx - p.vx) * lerpRate;
        p.vy += (desiredVy - p.vy) * lerpRate;

        p.swayPhase += dt * 1.5 * safeSpeed;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;

        p.roll += p.rollSpeed * dt;
        p.pitch += p.pitchSpeed * dt;
        p.yaw += p.yawSpeed * dt;

        if (targetCount === 0 || isDraining) {
          p.fadeAlpha = Math.max(0, p.fadeAlpha - dt * 0.75);
        } else {
          p.fadeAlpha = Math.min(1, p.fadeAlpha + dt * 2.2);
        }

        const outOfBounds =
          p.y > height + 48 ||
          p.y < -64 ||
          p.x > width + 64 ||
          p.x < -64;

        if (outOfBounds || p.fadeAlpha <= 0.01) {
          if (particles.length <= targetCount && targetCount > 0 && !isDraining) {
            particles[i] = createParticle(width, height, cfg, false);
          } else {
            particles.splice(i, 1);
          }
          continue;
        }

        const pitchScale = 0.35 + Math.abs(Math.cos(p.pitch)) * 0.65;
        const yawScale = 0.55 + Math.abs(Math.cos(p.yaw)) * 0.45;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.roll);
        ctx.scale(yawScale, pitchScale);
        ctx.globalAlpha = safeOpacity * p.alpha * p.fadeAlpha;
        ctx.fillStyle = customColor || PETAL_DOF_PALETTE[p.paletteIndex];
        drawPetalShape(ctx, p, activeStyle);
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
  }, [reducedMotion]);

  if (reducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="petal-canvas"
      style={blur > 0 ? { filter: `blur(${blur}px)` } : undefined}
      className={cn(
        'pointer-events-none',
        className || 'absolute inset-0 w-full h-full z-10'
      )}
    />
  );
}

export default PetalCanvas;
