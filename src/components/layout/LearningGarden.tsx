'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/components/theme/ThemeProvider';
import type { GardenRenderer } from './garden-renderer';

function GardenStill() {
  return (
    <svg className="garden-still" viewBox="0 0 600 440" fill="none" aria-hidden="true">
      <ellipse cx="306" cy="354" rx="214" ry="39" fill="#365342" opacity=".22" />
      <circle cx="240" cy="109" r="57" fill="#E2AC3C" />
      <path d="M98 297 274 218 501 283 325 380Z" fill="#546B59" />
      <path d="M98 282 274 203 501 268 325 365Z" fill="#F0E7CD" />
      <path d="m183 288 96-43 117 32-104 49Z" fill="#1E8EB5" />
      <path d="M309 209v73m98-57v70m-135-40 115 31" stroke="#C2352E" strokeWidth="7" />
      <path d="m255 204 103-79 113 112-119-24Z" fill="#0F4436" />
      <path d="m255 204 97 9 119 24" stroke="#E2AC3C" strokeWidth="5" />
      <path d="m312 147 46-51 61 69-61-12Z" fill="#0C5B46" />
      <path d="m312 147 46 6 61 12" stroke="#E2AC3C" strokeWidth="4" />
      <path d="M151 259v-99l55 17v102Z" fill="#0C5B46" />
      <path d="m151 160 55 17m-56-5 48 15" stroke="#E2AC3C" strokeWidth="4" />
      <text x="170" y="233" fill="#F4E8BC" fontSize="43" fontFamily="KaiTi,serif" transform="rotate(16 170 233)">
        学
      </text>
      <path d="M233 307q48-52 104-8" stroke="#F0E7CD" strokeWidth="12" />
    </svg>
  );
}

export function LearningGarden() {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<GardenRenderer | null>(null);
  const scheduleRef = useRef<() => void>(() => {});
  const { theme } = useTheme();
  const themeRef = useRef(theme);
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading');

  useEffect(() => {
    themeRef.current = theme;
    if (rendererRef.current) {
      rendererRef.current.setTheme(theme);
      scheduleRef.current();
    }
  }, [theme]);

  useEffect(() => {
    const element = host.current;
    const target = canvas.current;
    if (!element || !target) return;

    let renderer: GardenRenderer | undefined;
    let disposed = false;
    let visible = true;
    let lost = false;
    let rendered = false;
    let frame = 0;
    let last = 0;
    let x = 0;
    let y = 0;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isStill = () =>
      preference.matches || document.documentElement.dataset.chill === 'still';

    const schedule = () => {
      if (!disposed && renderer && visible && !document.hidden && !lost && !frame) {
        frame = requestAnimationFrame(draw);
      }
    };
    scheduleRef.current = schedule;

    function draw(time: number) {
      frame = 0;
      if (disposed || !renderer || document.hidden || !visible || lost) return;
      const still = isStill();
      if (time - last >= 32 || still) {
        try {
          renderer.render(time, x, y, !still);
        } catch {
          lost = true;
          setState('unavailable');
          return;
        }
        last = time;
        if (!rendered) {
          rendered = true;
          setState('ready');
        }
      }
      if (!still) schedule();
    }

    const resize = () => {
      const bounds = element.getBoundingClientRect();
      renderer?.resize(Math.max(1, bounds.width), Math.max(1, bounds.height));
      last = 0;
      schedule();
    };
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    const visibility = () => {
      if (document.hidden) stop();
      else {
        last = 0;
        schedule();
      }
    };
    const pointer = (event: PointerEvent) => {
      if (isStill() || event.pointerType === 'touch') return;
      const bounds = element.getBoundingClientRect();
      x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      schedule();
    };
    const leave = () => {
      x = 0;
      y = 0;
      schedule();
    };
    const motion = () => {
      if (isStill()) {
        x = 0;
        y = 0;
      }
      stop();
      last = 0;
      schedule();
    };
    const contextLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      rendered = false;
      stop();
      if (!disposed) setState('unavailable');
    };
    const contextRestored = () => {
      lost = false;
      last = 0;
      schedule();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(element);

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (!visible) stop();
      else {
        last = 0;
        schedule();
      }
    });
    intersection.observe(element);

    const chillObserver = new MutationObserver(() => motion());
    chillObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-chill'],
    });

    target.addEventListener('pointermove', pointer, { passive: true });
    target.addEventListener('pointerleave', leave);
    target.addEventListener('webglcontextlost', contextLost);
    target.addEventListener('webglcontextrestored', contextRestored);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('blur', leave);
    preference.addEventListener('change', motion);

    import('./garden-renderer')
      .then((module) => {
        if (disposed) return;
        renderer = module.createGardenRenderer(target, themeRef.current);
        rendererRef.current = renderer;
        resize();
      })
      .catch(() => {
        if (!disposed) setState('unavailable');
      });

    return () => {
      disposed = true;
      rendererRef.current = null;
      scheduleRef.current = () => {};
      stop();
      observer.disconnect();
      intersection.disconnect();
      chillObserver.disconnect();
      target.removeEventListener('pointermove', pointer);
      target.removeEventListener('pointerleave', leave);
      target.removeEventListener('webglcontextlost', contextLost);
      target.removeEventListener('webglcontextrestored', contextRestored);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('blur', leave);
      preference.removeEventListener('change', motion);
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="garden-scene" ref={host} data-state={state} aria-hidden="true">
      <GardenStill />
      <canvas ref={canvas} className="garden-canvas" />
      <span className="garden-scene-caption" lang="zh-Hans" translate="no">
        学而时习之
      </span>
    </div>
  );
}
