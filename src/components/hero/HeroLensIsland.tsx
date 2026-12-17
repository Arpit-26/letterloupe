import { lazy, Suspense, useEffect, useState } from 'react';
import { HeroLensFallback } from './HeroLensFallback';

const LazyHeroLensCanvas = lazy(() => import('./HeroLensCanvas'));

function detectHardwareWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return false;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: true,
    }) as WebGL2RenderingContext | null;
    if (!gl) return false;
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      const renderer = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function isHandheldTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 768;
}

export default function HeroLensIsland() {
  const [useWebGL, setUseWebGL] = useState(false);

  useEffect(() => {
    // Keep handheld phones fast and light on initial load with the CSS 3D fallback.
    if (isHandheldTouchDevice()) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;

    let cancelled = false;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let timerId: number | undefined;
    let idleId: number | undefined;

    const probe = () => {
      if (!cancelled && detectHardwareWebGL()) {
        setUseWebGL(true);
      }
    };

    const scheduleProbe = () => {
      if (cancelled) return;
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(probe);
      } else {
        timerId = window.setTimeout(probe, 200);
      }
    };

    if (document.readyState === 'complete') {
      scheduleProbe();
    } else {
      window.addEventListener('load', scheduleProbe, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', scheduleProbe);
      if (idleId !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  if (!useWebGL) {
    return <HeroLensFallback />;
  }

  return (
    <Suspense fallback={<HeroLensFallback />}>
      <LazyHeroLensCanvas />
    </Suspense>
  );
}
