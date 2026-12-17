import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

interface TileSeed {
  char: string;
  accent?: boolean;
  wildcard?: boolean;
  orbitX: number;
  orbitY: number;
  ampX: number;
  ampY: number;
  speed: number;
  phase: number;
  tiltX: number;
  tiltY: number;
  twistZ: number;
}

const TILE_SEEDS: TileSeed[] = [
  { char: 'W', orbitX: -0.95, orbitY: 0.42, ampX: 0.55, ampY: 0.35, speed: 0.24, phase: 0.2, tiltX: 0.18, tiltY: -0.22, twistZ: -0.14 },
  { char: 'O', accent: true, orbitX: 0.0, orbitY: 0.38, ampX: 0.42, ampY: 0.26, speed: 0.21, phase: 1.1, tiltX: 0.12, tiltY: 0.14, twistZ: 0.08 },
  { char: 'R', orbitX: 0.95, orbitY: 0.42, ampX: 0.55, ampY: 0.34, speed: 0.23, phase: 2.4, tiltX: -0.18, tiltY: 0.22, twistZ: 0.15 },
  { char: 'D', orbitX: -0.95, orbitY: -0.45, ampX: 0.52, ampY: 0.34, speed: 0.22, phase: 3.3, tiltX: -0.16, tiltY: -0.18, twistZ: 0.12 },
  { char: 'S', orbitX: 0.0, orbitY: -0.45, ampX: 0.45, ampY: 0.28, speed: 0.25, phase: 4.1, tiltX: 0.15, tiltY: -0.14, twistZ: -0.1 },
  { char: '?', wildcard: true, orbitX: 0.95, orbitY: -0.45, ampX: 0.52, ampY: 0.32, speed: 0.2, phase: 5.2, tiltX: 0.18, tiltY: 0.2, twistZ: -0.14 },
  { char: 'T', orbitX: -1.95, orbitY: 0.85, ampX: 0.9, ampY: 0.45, speed: 0.18, phase: 0.8, tiltX: 0.28, tiltY: -0.32, twistZ: -0.22 },
  { char: 'P', orbitX: 1.95, orbitY: 0.82, ampX: 0.9, ampY: 0.42, speed: 0.19, phase: 2.1, tiltX: -0.25, tiltY: 0.3, twistZ: 0.22 },
  { char: 'M', orbitX: -1.9, orbitY: -0.9, ampX: 0.85, ampY: 0.4, speed: 0.17, phase: 3.9, tiltX: 0.24, tiltY: 0.26, twistZ: 0.16 },
  { char: 'E', orbitX: 1.9, orbitY: -0.92, ampX: 0.85, ampY: 0.4, speed: 0.18, phase: 5.0, tiltX: -0.26, tiltY: -0.26, twistZ: -0.18 },
];

interface ThemeColors {
  tileFace: string;
  tileEdge: string;
  text: string;
  primary: string;
  primaryEdge: string;
  onPrimary: string;
}

function readThemeColors(): ThemeColors {
  if (typeof document === 'undefined') {
    return {
      tileFace: '#FFFFFF',
      tileEdge: '#D9D6F5',
      text: '#17153B',
      primary: '#3346E8',
      primaryEdge: '#1E2AA6',
      onPrimary: '#FFFFFF',
    };
  }
  const attr = document.documentElement.getAttribute('data-theme');
  const isDark =
    attr === 'dark' ||
    (attr !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return isDark
    ? {
        tileFace: '#1B1A3D',
        tileEdge: '#2D2B5C',
        text: '#EEEDFF',
        primary: '#8C99FF',
        primaryEdge: '#5966CC',
        onPrimary: '#0F0E26',
      }
    : {
        tileFace: '#FFFFFF',
        tileEdge: '#D9D6F5',
        text: '#17153B',
        primary: '#3346E8',
        primaryEdge: '#1E2AA6',
        onPrimary: '#FFFFFF',
      };
}

function createGlyphTexture(char: string, textColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 96, 96);
    ctx.fillStyle = textColor;
    ctx.font = '600 64px "Unbounded Variable", "Unbounded", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, 48, 50);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function TileScene({ colors, active }: { colors: ThemeColors; active: boolean }) {
  const { invalidate } = useThree();
  const faceInstancedRef = useRef<THREE.InstancedMesh>(null);
  const edgeInstancedRef = useRef<THREE.InstancedMesh>(null);
  const glyphRefs = useRef<Array<THREE.Mesh | null>>([]);
  const glyphMatsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const timesRef = useRef<number[]>(TILE_SEEDS.map((s) => s.phase));

  const resources = useMemo(() => {
    const faceGeo = new THREE.PlaneGeometry(0.52, 0.6);
    const boxFaceGeo = new RoundedBoxGeometry(0.78, 0.86, 0.2, 2, 0.08);
    const boxEdgeGeo = new RoundedBoxGeometry(0.78, 0.88, 0.22, 2, 0.08);
    const boxMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    const glyphTextures = TILE_SEEDS.map((seed) => {
      const textColor = seed.accent
        ? colors.onPrimary
        : seed.wildcard
          ? colors.primary
          : colors.text;
      return createGlyphTexture(seed.char, textColor);
    });
    return { faceGeo, boxFaceGeo, boxEdgeGeo, boxMat, glyphTextures };
  }, [colors]);

  useEffect(() => {
    return () => {
      resources.faceGeo.dispose();
      resources.boxFaceGeo.dispose();
      resources.boxEdgeGeo.dispose();
      resources.boxMat.dispose();
      for (const tex of resources.glyphTextures) {
        tex.dispose();
      }
    };
  }, [resources]);

  // Apply instance colors whenever theme colors change
  useEffect(() => {
    const faceMesh = faceInstancedRef.current;
    const edgeMesh = edgeInstancedRef.current;
    if (!faceMesh || !edgeMesh) return;

    const tileFaceCol = new THREE.Color(colors.tileFace);
    const tileEdgeCol = new THREE.Color(colors.tileEdge);
    const primaryCol = new THREE.Color(colors.primary);
    const primaryEdgeCol = new THREE.Color(colors.primaryEdge);

    for (let i = 0; i < TILE_SEEDS.length; i++) {
      const seed = TILE_SEEDS[i]!;
      faceMesh.setColorAt(i, seed.accent ? primaryCol : tileFaceCol);
      edgeMesh.setColorAt(i, seed.accent ? primaryEdgeCol : tileEdgeCol);
    }
    if (faceMesh.instanceColor) faceMesh.instanceColor.needsUpdate = true;
    if (edgeMesh.instanceColor) edgeMesh.instanceColor.needsUpdate = true;
    invalidate();
  }, [colors, invalidate]);

  // Drive tile transforms in a single ~30fps ticker when visible/active
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const childOffset = new THREE.Vector3();
    const edgeOffset = new THREE.Vector3(0, -0.06, -0.02);
    const faceOffset = new THREE.Vector3(0, 0.02, 0);
    const glyphOffset = new THREE.Vector3(0, 0.02, 0.104);

    const step = (dt: number) => {
      const faceMesh = faceInstancedRef.current;
      const edgeMesh = edgeInstancedRef.current;
      if (!faceMesh || !edgeMesh) return;

      for (let i = 0; i < TILE_SEEDS.length; i++) {
        const seed = TILE_SEEDS[i]!;
        timesRef.current[i] = (timesRef.current[i] ?? seed.phase) + dt * seed.speed;
        const t = timesRef.current[i]!;

        const x = seed.orbitX + Math.sin(t * 1.15) * seed.ampX;
        const y = seed.orbitY + Math.cos(t * 0.92 + seed.phase) * seed.ampY;
        const dist = Math.hypot(x, y);

        const focus = 1 - smoothstep(0.95, 1.75, dist);
        const z = THREE.MathUtils.lerp(-0.45, 0.35, focus);
        const scale = THREE.MathUtils.lerp(0.84, 1.06, focus);

        dummy.position.set(x, y, z);
        dummy.rotation.set(
          THREE.MathUtils.lerp(seed.tiltX, 0, focus),
          THREE.MathUtils.lerp(seed.tiltY, 0, focus),
          THREE.MathUtils.lerp(seed.twistZ, 0, focus)
        );
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();

        // Face box matrix
        childOffset.copy(faceOffset).multiplyScalar(scale).applyEuler(dummy.rotation);
        dummy.position.set(x + childOffset.x, y + childOffset.y, z + childOffset.z);
        dummy.updateMatrix();
        faceMesh.setMatrixAt(i, dummy.matrix);

        // Edge box matrix
        childOffset.copy(edgeOffset).multiplyScalar(scale).applyEuler(dummy.rotation);
        dummy.position.set(x + childOffset.x, y + childOffset.y, z + childOffset.z);
        dummy.updateMatrix();
        edgeMesh.setMatrixAt(i, dummy.matrix);

        // Glyph plane
        const gMesh = glyphRefs.current[i];
        if (gMesh) {
          childOffset.copy(glyphOffset).multiplyScalar(scale).applyEuler(dummy.rotation);
          gMesh.position.set(x + childOffset.x, y + childOffset.y, z + childOffset.z);
          gMesh.rotation.copy(dummy.rotation);
          gMesh.scale.setScalar(scale);
        }
        const gMat = glyphMatsRef.current[i];
        if (gMat) {
          gMat.opacity = 0.45 + 0.55 * focus;
        }
      }

      faceMesh.instanceMatrix.needsUpdate = true;
      edgeMesh.instanceMatrix.needsUpdate = true;
      invalidate();
    };

    step(0);
    if (!active) return;

    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const elapsed = now - lastTime;
      if (elapsed < 33) return; // Cap around ~30fps for calm background float
      lastTime = now;
      step(Math.min(elapsed / 1000, 0.05));
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, invalidate]);

  return (
    <>
      <instancedMesh
        ref={edgeInstancedRef}
        args={[resources.boxEdgeGeo, resources.boxMat, TILE_SEEDS.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={faceInstancedRef}
        args={[resources.boxFaceGeo, resources.boxMat, TILE_SEEDS.length]}
        frustumCulled={false}
      />
      {TILE_SEEDS.map((seed, idx) => (
        <mesh
          key={seed.char}
          ref={(el) => {
            glyphRefs.current[idx] = el;
          }}
          geometry={resources.faceGeo}
          frustumCulled={false}
        >
          <meshBasicMaterial
            ref={(el) => {
              glyphMatsRef.current[idx] = el;
            }}
            map={resources.glyphTextures[idx]}
            transparent
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}

export default function HeroLensCanvas({ onReady }: { onReady?: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden
  );
  const [colors, setColors] = useState<ThemeColors>(() => readThemeColors());

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const sync = () => setColors(readThemeColors());
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      mq.removeEventListener('change', sync);
    };
  }, []);

  const active = inView && tabVisible;

  return (
    <div
      ref={containerRef}
      className="relative h-[132px] md:h-96 flex items-center justify-center select-none overflow-hidden"
      aria-hidden="true"
      data-hero-3d={active ? 'active' : 'paused'}
    >
      <div className="pointer-events-none absolute w-[120px] h-[120px] md:w-48 md:h-48 lg:w-72 lg:h-72 rounded-full bg-surface-container-low" />

      <div className="absolute inset-0">
        <Canvas
          dpr={[1, 1.5]}
          frameloop="demand"
          camera={{ position: [0, 0, 5.2], fov: 36 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <TileScene colors={colors} active={active} />
        </Canvas>
      </div>

      {/* Sharp inside circular lens, soft frosted transition outside */}
      <div className="hero-lens-blur pointer-events-none absolute inset-0" />

      <div className="pointer-events-none relative w-[120px] h-[120px] md:w-48 md:h-48 lg:w-72 lg:h-72 rounded-full border-2 border-primary">
        <span className="absolute top-2 right-4 md:top-4 md:right-6 lg:top-6 lg:right-9 w-2.5 h-2.5 md:w-3 md:h-3 lg:w-4 lg:h-4 rounded-full bg-tangerine" />
      </div>
    </div>
  );
}
