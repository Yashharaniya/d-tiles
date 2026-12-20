import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Float } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { easing } from 'maath';
import { type TilePresetId } from '../data/catalog';
import { getBiscuitEdgeTextures, getTileTextureSet } from './TileTextures';
import { createTileSurfaceMaterial, type TileMaterialBundle } from './TileShaderMaterial';
import { StudioLighting } from './StudioLighting';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { CanvasPosterFallback } from '../components/CanvasPosterFallback';
import { useStudioStore } from '../store/useStudioStore';
import { IDLE_TIMING, MOTION_DURATIONS, VELOCITY_CLAMPS, clamp } from '../motion/tokens';

interface HeroSlabConfig {
  id: TilePresetId;
  pos: [number, number, number];
  rot: [number, number, number];
  scale: [number, number, number];
  depthBias: number;
  label: string;
}

const HERO_SLABS: readonly HeroSlabConfig[] = [
  {
    id: 'statuario',
    pos: [-0.82, 0.24, 0.35],
    rot: [0.06, 0.32, -0.05],
    scale: [1.38, 2.76, 0.055],
    depthBias: 1.0,
    label: 'Statuario Royal Marble',
  },
  {
    id: 'nero-marquina',
    pos: [0.78, -0.14, -0.18],
    rot: [-0.08, -0.34, 0.06],
    scale: [1.32, 2.64, 0.055],
    depthBias: 0.72,
    label: 'Nero Marquina Gold',
  },
  {
    id: 'fluted-relief',
    pos: [-0.06, -0.42, -0.82],
    rot: [0.04, 0.16, 0.03],
    scale: [1.18, 2.36, 0.06],
    depthBias: 0.45,
    label: 'Fluted Linear Wall Relief',
  },
  {
    id: 'travertine',
    pos: [1.52, 0.56, -1.18],
    rot: [0.09, -0.42, -0.04],
    scale: [0.98, 1.96, 0.052],
    depthBias: 0.35,
    label: 'Travertine Ivory Stone',
  },
];

function DustMotes({ count = 110 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s = i * 97.13;
      positions[i * 3] = (Math.sin(s * 1.17) * 0.5) * 9.5;
      positions[i * 3 + 1] = (Math.cos(s * 0.83) * 0.5) * 6.5;
      positions[i * 3 + 2] = -2.2 + ((Math.sin(s * 2.31) + 1) * 0.5) * 5.2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.032,
        color: '#dfd0ae',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += Math.min(delta, 0.1) * 0.018;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.14;
  });

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />;
}

interface SingleHeroSlabProps {
  config: HeroSlabConfig;
  index: number;
  slabGeo: RoundedBoxGeometry;
  faceGeo: THREE.PlaneGeometry;
  bodyMat: THREE.MeshStandardMaterial;
  texRes: number;
  enableShader: boolean;
  onSelect: (id: TilePresetId) => void;
  enteredRef: { current: boolean };
}

function SingleHeroSlab({
  config,
  index,
  slabGeo,
  faceGeo,
  bodyMat,
  texRes,
  enableShader,
  onSelect,
  enteredRef,
}: SingleHeroSlabProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const lastHoverSweepRef = useRef(0);
  const sweepRef = useRef(0);
  const sweepActiveRef = useRef(false);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);

  const textures = useMemo(() => getTileTextureSet(config.id, texRes), [config.id, texRes]);
  const matBundleRef = useRef<TileMaterialBundle | null>(null);
  if (!matBundleRef.current) {
    matBundleRef.current = createTileSurfaceMaterial(
      enableShader,
      textures.map,
      textures.normalMap,
      textures.roughnessMap,
      textures.bumpMap,
    );
    const mat = matBundleRef.current.material;
    if (config.id === 'statuario' || config.id === 'nero-marquina') {
      mat.roughness = 0.09;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.05;
      mat.envMapIntensity = 1.45;
    } else if (config.id === 'fluted-relief') {
      mat.roughness = 0.64;
      mat.clearcoat = 0.06;
      mat.normalScale.set(1.5, 1.5);
    } else {
      mat.roughness = 0.56;
      mat.clearcoat = 0.14;
      mat.normalScale.set(1.15, 1.15);
    }
  }

  useEffect(() => {
    // Trigger one signature gloss sweep after entrance settles
    if (reducedMotion) return;
    const timer = window.setTimeout(() => {
      sweepRef.current = 0;
      sweepActiveRef.current = true;
    }, 650 + index * 160);
    return () => window.clearTimeout(timer);
  }, [index, reducedMotion]);

  useEffect(() => {
    return () => {
      matBundleRef.current?.dispose();
      matBundleRef.current = null;
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const g = groupRef.current;
    if (!g) return;

    const { heroScrollProgress, scrollVelocity } = useStudioStore.getState();
    const enterBoost = enteredRef.current ? 0 : 2.6 + index * 0.45;
    const scrollSpread = reducedMotion ? 0 : heroScrollProgress;
    const sway = reducedMotion
      ? 0
      : clamp(scrollVelocity * 0.0022, -VELOCITY_CLAMPS.heroSwayMaxRad, VELOCITY_CLAMPS.heroSwayMaxRad);

    const dirX = config.pos[0] >= 0 ? 1 : -1;
    const targetX =
      config.pos[0] +
      dirX * scrollSpread * (0.9 + index * 0.22) +
      (reducedMotion ? 0 : state.pointer.x * 0.14 * config.depthBias);
    const targetY =
      config.pos[1] +
      scrollSpread * (0.35 + index * 0.18) +
      (hovered ? 0.14 : 0) +
      (reducedMotion ? 0 : state.pointer.y * 0.1 * config.depthBias);
    const targetZ =
      config.pos[2] - enterBoost - scrollSpread * (0.7 + index * 0.2) + (hovered ? 0.24 : 0);

    const targetRotX = config.rot[0] + sway * 0.65 - (reducedMotion ? 0 : state.pointer.y * 0.05);
    const targetRotY =
      config.rot[1] +
      dirX * scrollSpread * 0.28 +
      (reducedMotion ? 0 : state.pointer.x * 0.09);
    const targetRotZ = config.rot[2] + sway * 0.45;

    const dampPos = reducedMotion ? 0.001 : enteredRef.current ? 0.28 : 0.45;
    easing.damp3(g.position, [targetX, targetY, targetZ], dampPos, dt);
    easing.dampE(g.rotation, [targetRotX, targetRotY, targetRotZ], dampPos, dt);

    const uniforms = matBundleRef.current?.uniforms;
    if (uniforms) {
      if (sweepActiveRef.current) {
        sweepRef.current = Math.min(1, sweepRef.current + dt / MOTION_DURATIONS.glossSweep);
        uniforms.uSweep.value = sweepRef.current;
        uniforms.uSweepStrength.value = Math.sin(sweepRef.current * Math.PI);
        if (sweepRef.current >= 1) {
          sweepActiveRef.current = false;
          uniforms.uSweepStrength.value = 0;
        }
      }
      easing.damp(uniforms.uRimIntensity, 'value', hovered ? 0.55 : 0.08, 0.2, dt);
    }
  });

  const handleOver = () => {
    setHovered(true);
    document.body.style.cursor = 'pointer';
    const now = Date.now();
    if (!reducedMotion && now - lastHoverSweepRef.current > IDLE_TIMING.heroHoverSweepCooldownMs) {
      lastHoverSweepRef.current = now;
      sweepRef.current = 0;
      sweepActiveRef.current = true;
    }
  };

  return (
    <group
      ref={groupRef}
      position={[config.pos[0], config.pos[1], config.pos[2] - (reducedMotion ? 0 : 2.8)]}
      rotation={config.rot}
      scale={config.scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        handleOver();
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(config.id);
      }}
    >
      <mesh geometry={slabGeo} material={bodyMat} castShadow receiveShadow />
      <mesh
        geometry={faceGeo}
        material={matBundleRef.current.material}
        position={[0, 0, 0.506]}
        receiveShadow
      />
      <mesh geometry={faceGeo} material={bodyMat} position={[0, 0, -0.506]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

function HeroSceneContent({
  onSelectSlab,
  onFirstRender,
  isVisible,
}: {
  onSelectSlab: (id: TilePresetId) => void;
  onFirstRender: () => void;
  isVisible: boolean;
}) {
  const { camera, size, invalidate } = useThree();
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const enteredRef = useRef(false);
  const firstRef = useRef(false);
  const sweepProgressRef = useRef(0);

  const slabGeo = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.016), []);
  const faceGeo = useMemo(() => new THREE.PlaneGeometry(0.968, 0.968), []);
  const biscuit = useMemo(() => getBiscuitEdgeTextures(), []);
  const bodyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: biscuit.map,
        bumpMap: biscuit.bumpMap,
        bumpScale: 0.02,
        color: '#2c303a',
        roughness: 0.85,
      }),
    [biscuit],
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      enteredRef.current = true;
    }, 120);
    return () => {
      window.clearTimeout(t);
      slabGeo.dispose();
      faceGeo.dispose();
      bodyMat.dispose();
    };
  }, [slabGeo, faceGeo, bodyMat]);

  // Demand-mode safety: wake renderer on scroll updates while visible
  useEffect(() => {
    return useStudioStore.subscribe((state, prev) => {
      if (!isVisible) return;
      if (
        state.heroScrollProgress !== prev.heroScrollProgress ||
        state.scrollVelocity !== prev.scrollVelocity
      ) {
        invalidate();
      }
    });
  }, [isVisible, invalidate]);

  useFrame((state, delta) => {
    if (!firstRef.current) {
      firstRef.current = true;
      onFirstRender();
    }

    const dt = Math.min(delta, 0.1);
    const aspect = size.width / Math.max(1, size.height);
    // Aspect-aware camera framing: generous studio breathing room around all 4 slabs
    const baseZ = aspect < 0.85 ? 8.8 : aspect < 1.1 ? 7.8 : aspect > 1.9 ? 6.4 : 7.0;
    const { heroScrollProgress } = useStudioStore.getState();

    const driftX = reducedMotion || gpuTier <= 1 ? 0 : Math.sin(state.clock.elapsedTime * 0.22) * 0.16;
    const driftY = reducedMotion || gpuTier <= 1 ? 0 : Math.cos(state.clock.elapsedTime * 0.18) * 0.09;

    easing.damp3(
      camera.position,
      [
        driftX + (reducedMotion ? 0 : state.pointer.x * 0.22),
        0.22 + driftY + heroScrollProgress * 0.75,
        baseZ + heroScrollProgress * 0.85,
      ],
      reducedMotion ? 0.001 : 0.35,
      dt,
    );
    camera.lookAt(0, 0, -0.35);
  });

  const texRes = gpuTier >= 2 ? 1024 : 512;

  return (
    <>
      <StudioLighting lighting="warm" sweepProgressRef={sweepProgressRef} showroomBias={1.08} />
      <Float
        speed={reducedMotion || gpuTier <= 1 ? 0 : 1.15}
        rotationIntensity={reducedMotion || gpuTier <= 1 ? 0 : 0.06}
        floatIntensity={reducedMotion || gpuTier <= 1 ? 0 : 0.2}
      >
        <group>
          {HERO_SLABS.map((slab, idx) => (
            <SingleHeroSlab
              key={slab.id}
              config={slab}
              index={idx}
              slabGeo={slabGeo}
              faceGeo={faceGeo}
              bodyMat={bodyMat}
              texRes={texRes}
              enableShader={gpuTier >= 1}
              onSelect={onSelectSlab}
              enteredRef={enteredRef}
            />
          ))}
        </group>
      </Float>

      {gpuTier >= 2 && !reducedMotion && <DustMotes count={110} />}

      {gpuTier >= 2 && (
        <ContactShadows
          position={[0, -2.1, -0.35]}
          opacity={0.45}
          scale={8.5}
          blur={2.4}
          far={4.5}
          color="#020305"
        />
      )}

      {gpuTier >= 2 && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.08} intensity={0.22} />
          <Vignette eskil={false} offset={0.28} darkness={0.42} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}

interface HeroCanvasProps {
  onSelectSlab: (id: TilePresetId) => void;
  posterSrc?: string;
}

export default function HeroCanvas({ onSelectSlab, posterSrc }: HeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const setDraggingCanvas = useStudioStore((s) => s.setDraggingCanvas);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsVisible(entry.intersectionRatio >= 0.1);
      },
      { threshold: [0, 0.1, 0.25] },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const dprMax = gpuTier >= 2 ? 2 : 1.5;
  const activeLoop = isVisible && tabVisible && !reducedMotion ? 'always' : 'demand';

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-2xl border border-white/10 bg-obsidian"
      onPointerEnter={() => setDraggingCanvas(true)}
      onPointerLeave={() => setDraggingCanvas(false)}
      role="img"
      aria-label="Interactive 3D architectural composition of floating D-Tile porcelain slabs. Click any slab to inspect it in the 3D Studio."
    >
      {/* Subtle volumetric light shafts behind the slabs (transform/opacity only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1/4 -left-1/4 h-[120%] w-[70%] -rotate-12 bg-gradient-to-br from-champagne/10 via-transparent to-transparent blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-1/4 -bottom-1/4 h-[100%] w-[65%] rotate-12 bg-gradient-to-tl from-cerulean/10 via-transparent to-transparent blur-2xl"
      />

      {/* Poster-first layer cross-fades cleanly once first WebGL frame paints */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
          ready && !contextLost ? 'opacity-0' : 'opacity-100 poster-shimmer'
        }`}
      >
        <CanvasPosterFallback presetId="statuario" posterSrc={posterSrc} />
      </div>

      {!contextLost && (
        <WebGLErrorBoundary
          label="D-Tile 3D hero showcase"
          fallback={<CanvasPosterFallback presetId="statuario" posterSrc={posterSrc} />}
        >
          <Canvas
            frameloop={activeLoop}
            dpr={[1, dprMax]}
            shadows={gpuTier >= 2}
            camera={{ position: [0, 0.22, 7.0], fov: 34, near: 0.1, far: 40 }}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.0,
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              const onRestored = () => setContextLost(false);
              canvas.addEventListener('webglcontextlost', onLost, false);
              canvas.addEventListener('webglcontextrestored', onRestored, false);
            }}
            className="h-full w-full"
          >
            <HeroSceneContent
              onSelectSlab={onSelectSlab}
              onFirstRender={() => {
                requestAnimationFrame(() => setReady(true));
              }}
              isVisible={isVisible}
            />
          </Canvas>
        </WebGLErrorBoundary>
      )}
    </div>
  );
}
