'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from '@/components/theme/ThemeProvider';

type ParticleTone = 'jade' | 'celadon' | 'gold';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  speed: number;
  tilt: number;
  spin: number;
  tone: ParticleTone;
};

const MAX_PARTICLES = 26;
const SPOTLIGHT_SELECTOR =
  '.path-stage, .onboarding-step, .hero-vocabulary, .flashcards-deck, .hsk-level-card, .hsk-unit-card, .auth-card, .story-card, .metric-card, .tone-card';

// Predominantly Moonlit Jade (~55%) and Celadon Mist (~25%) with soft Champagne Bamboo (~20%) motes.
const TONE_PATTERN: ParticleTone[] = [
  'jade', 'celadon', 'jade', 'gold', 'jade',
  'jade', 'celadon', 'jade', 'gold', 'jade',
  'jade', 'celadon', 'gold', 'jade', 'jade',
  'celadon', 'jade', 'gold', 'jade', 'celadon',
];

function createParticles(width: number, height: number): Particle[] {
  return Array.from({ length: MAX_PARTICLES }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.22,
    vy: -(0.08 + Math.random() * 0.22),
    size: 1.5 + Math.random() * 2.4,
    phase: Math.random() * Math.PI * 2,
    speed: 0.45 + Math.random() * 0.75,
    tilt: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.014,
    tone: TONE_PATTERN[index % TONE_PATTERN.length],
  }));
}

export function ChillAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  const themeRef = useRef(theme);
  const redrawStaticRef = useRef<() => void>(() => {});

  useEffect(() => {
    themeRef.current = theme;
    redrawStaticRef.current();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');

    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles = createParticles(width, height);
    let pointerX = -9999;
    let pointerY = -9999;
    let rafId = 0;
    let disposed = false;

    const isStill = () =>
      reduceQuery.matches || document.documentElement.dataset.chill === 'still';

    const particleLimit = () => {
      const dark = themeRef.current === 'dark';
      const base = dark ? 26 : 22;
      return width < 768 ? Math.ceil(base / 2) : base;
    };

    const resize = () => {
      const prevW = width;
      const prevH = height;
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (const p of particles) {
        p.x = (p.x / prevW) * width;
        p.y = (p.y / prevH) * height;
      }
      if (isStill()) {
        drawFrame(performance.now(), false);
      }
    };

    const drawFrame = (nowMs: number, animate: boolean) => {
      if (disposed || !particles.length) return;
      ctx.clearRect(0, 0, width, height);
      const t = nowMs * 0.001;
      const dark = themeRef.current === 'dark';
      const limit = Math.min(particleLimit(), particles.length);
      const canRepel = animate && finePointer.matches && pointerX > -1000;

      for (let i = 0; i < limit; i++) {
        const p = particles[i];
        if (!p) continue;
        if (animate) {
          p.x += p.vx + Math.sin(t * p.speed + p.phase) * 0.14;
          p.y += p.vy;
          p.tilt += p.spin;

          if (canRepel) {
            const dx = p.x - pointerX;
            const dy = p.y - pointerY;
            const distSq = dx * dx + dy * dy;
            if (distSq > 1 && distSq < 12100) {
              const dist = Math.sqrt(distSq);
              const push = ((110 - dist) / 110) * 0.42;
              p.x += (dx / dist) * push;
              p.y += (dy / dist) * push;
            }
          }

          if (p.y < -18) {
            p.y = height + 18;
            p.x = Math.random() * width;
          }
          if (p.x < -18) p.x = width + 18;
          else if (p.x > width + 18) p.x = -18;
        }

        const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * p.speed * 1.4 + p.phase));

        if (dark) {
          const coreAlpha = 0.34 + pulse * 0.46;
          const haloRadius = p.size * (2.6 + pulse * 1.4);
          const haloGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloRadius);

          if (p.tone === 'gold') {
            haloGrad.addColorStop(0, `rgba(212, 190, 134, ${(coreAlpha * 0.9).toFixed(3)})`);
            haloGrad.addColorStop(0.45, `rgba(212, 190, 134, ${(coreAlpha * 0.28).toFixed(3)})`);
            haloGrad.addColorStop(1, 'rgba(212, 190, 134, 0)');
          } else if (p.tone === 'celadon') {
            haloGrad.addColorStop(0, `rgba(122, 203, 200, ${(coreAlpha * 0.88).toFixed(3)})`);
            haloGrad.addColorStop(0.45, `rgba(122, 203, 200, ${(coreAlpha * 0.28).toFixed(3)})`);
            haloGrad.addColorStop(1, 'rgba(122, 203, 200, 0)');
          } else {
            haloGrad.addColorStop(0, `rgba(106, 208, 170, ${(coreAlpha * 0.94).toFixed(3)})`);
            haloGrad.addColorStop(0.45, `rgba(106, 208, 170, ${(coreAlpha * 0.3).toFixed(3)})`);
            haloGrad.addColorStop(1, 'rgba(106, 208, 170, 0)');
          }

          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
          ctx.fill();

          if (p.tone === 'gold') {
            ctx.fillStyle = `rgba(246, 238, 214, ${Math.min(0.88, coreAlpha + 0.1).toFixed(3)})`;
          } else if (p.tone === 'celadon') {
            ctx.fillStyle = `rgba(220, 248, 246, ${Math.min(0.88, coreAlpha + 0.1).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(214, 250, 236, ${Math.min(0.9, coreAlpha + 0.12).toFixed(3)})`;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.52, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const alpha = 0.13 + pulse * 0.16;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.tilt);
          if (p.tone === 'gold') {
            ctx.fillStyle = `rgba(148, 122, 58, ${alpha.toFixed(3)})`;
          } else if (p.tone === 'celadon') {
            ctx.fillStyle = `rgba(27, 90, 91, ${(alpha * 0.92).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(20, 99, 76, ${alpha.toFixed(3)})`;
          }
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.45, p.size * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden || isStill()) return;
      drawFrame(now, true);
      rafId = requestAnimationFrame(tick);
    };

    const syncMotion = () => {
      stopLoop();
      if (disposed || document.hidden) return;
      if (isStill()) {
        drawFrame(performance.now(), false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    redrawStaticRef.current = () => {
      if (isStill()) {
        drawFrame(performance.now(), false);
      }
    };

    let activeCard: HTMLElement | null = null;
    let spotRaf = 0;
    let pendingSpotX = 0;
    let pendingSpotY = 0;
    let pendingCard: HTMLElement | null = null;

    const flushSpotlight = () => {
      spotRaf = 0;
      if (!pendingCard || isStill()) return;
      const rect = pendingCard.getBoundingClientRect();
      pendingCard.style.setProperty('--mx', `${(pendingSpotX - rect.left).toFixed(1)}px`);
      pendingCard.style.setProperty('--my', `${(pendingSpotY - rect.top).toFixed(1)}px`);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;

      if (!finePointer.matches || isStill()) return;
      const target = event.target;
      const card = target instanceof Element ? target.closest<HTMLElement>(SPOTLIGHT_SELECTOR) : null;
      if (card !== activeCard) {
        activeCard = card;
      }
      if (card) {
        pendingCard = card;
        pendingSpotX = event.clientX;
        pendingSpotY = event.clientY;
        if (!spotRaf) {
          spotRaf = requestAnimationFrame(flushSpotlight);
        }
      }
    };

    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
      activeCard = null;
      pendingCard = null;
    };

    const mutationObserver = new MutationObserver(() => {
      syncMotion();
    });
    mutationObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-chill'],
    });

    resize();
    syncMotion();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('blur', onPointerLeave);
    document.addEventListener('visibilitychange', syncMotion);
    reduceQuery.addEventListener('change', syncMotion);
    if (finePointer.matches) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('pointerleave', onPointerLeave);
    }

    return () => {
      disposed = true;
      redrawStaticRef.current = () => {};
      stopLoop();
      if (spotRaf) cancelAnimationFrame(spotRaf);
      mutationObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('blur', onPointerLeave);
      document.removeEventListener('visibilitychange', syncMotion);
      reduceQuery.removeEventListener('change', syncMotion);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      particles = [];
    };
  }, []);

  return (
    <div className="chill-atmosphere" aria-hidden="true">
      <span className="chill-orb chill-orb-a" />
      <span className="chill-orb chill-orb-b" />
      <span className="chill-orb chill-orb-c" />
      <canvas ref={canvasRef} className="chill-particles" />
    </div>
  );
}
