import gsap from 'gsap';

let isConfigured = false;

export function configureGsap() {
  if (isConfigured) {
    return gsap;
  }

  gsap.defaults({
    ease: 'power3.out',
    duration: 0.75,
  });

  isConfigured = true;
  return gsap;
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export { gsap };
