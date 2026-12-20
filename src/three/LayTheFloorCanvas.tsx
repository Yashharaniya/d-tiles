import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { easing } from 'maath';
import { getTileTextureSet, getBiscuitEdgeTextures } from './TileTextures';
import { createTileSurfaceMaterial } from './TileShaderMaterial';
import { StudioLighting } from './StudioLighting';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { CanvasPosterFallback } from '../components/CanvasPosterFallback';
import { useStudioStore } from '../store/useStudioStore';
import { clamp } from '../motion/tokens';

function slabSettleEase(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3.6);
}

function FloorInstallationScene({
  gridDim,
  isVisible,
  onFirstRender,
}: {
  gridDim: 3 | 5;
  isVisible: boolean;
  onFirstRender: () => void;
}) {
  const { camera, size, invalidate } = useThree();
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const selectedPreset = useStudioStore((s) => s.selectedPreset);

  const tileRefs = useRef<(THREE.Group | null)[]>([]);
  const firstRef = useRef(false);
  const sweepRef = useRef(0);

  const slabGeo = useMemo(() => new RoundedBoxGeometry(1, 0.06, 1.48, 2, 0.025), []);
  const faceGeo = useMemo(() => new THREE.PlaneGeometry(0.97, 1.45), []);
  const biscuit = useMemo(() => getBiscuitEdgeTextures(), []);
  const bodyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: biscuit.map,
        color: '#252932',
        roughness: 0.88,
      }),
    [biscuit],
  );

  const textures = useMemo(
    () => getTileTextureSet(selectedPreset === 'fluted-relief' ? 'statuario' : selectedPreset, gpuTier >= 2 ? 1024 : 512),
    [selectedPreset, gpuTier],
  );

  const matBundleRef = useRef<ReturnType<typeof createTileSurfaceMaterial> | null>(null);
  if (!matBundleRef.current) {
    matBundleRef.current = createTileSurfaceMaterial(
      gpuTier >= 1,
      textures.map,
      textures.normalMap,
      textures.roughnessMap,
      textures.bumpMap,
    );
    matBundleRef.current.material.roughness = 0.14;
    matBundleRef.current.material.clearcoat = 0.92;
    matBundleRef.current.material.clearcoatRoughness = 0.08;
    matBundleRef.current.material.envMapIntensity = 1.35;
  }

  useEffect(() => {
    const bundle = matBundleRef.current;
    if (!bundle) return;
    bundle.material.map = textures.map;
    bundle.material.normalMap = textures.normalMap;
    bundle.material.roughnessMap = textures.roughnessMap;
    bundle.material.bumpMap = textures.bumpMap;
    bundle.material.needsUpdate = true;
    invalidate();
  }, [textures, invalidate]);

  useEffect(() => {
    return () => {
      slabGeo.dispose();
      faceGeo.dispose();
      bodyMat.dispose();
      matBundleRef.current?.dispose();
      matBundleRef.current = null;
    };
  }, [slabGeo, faceGeo, bodyMat]);

  useEffect(() => {
    return useStudioStore.subscribe((state, prev) => {
      if (!isVisible) return;
      if (state.floorScrollProgress !== prev.floorScrollProgress) {
        invalidate();
      }
    });
  }, [isVisible, invalidate]);

  const coords = useMemo(() => {
    const list: { gx: number; gz: number; order: number }[] = [];
    const half = (gridDim - 1) / 2;
    for (let z = 0; z < gridDim; z++) {
      for (let x = 0; x < gridDim; x++) {
        // Order diagonally from front-left corner so slabs cascade like an installer laying tiles
        list.push({ gx: x - half, gz: z - half, order: (x + z) / Math.max(1, (gridDim - 1) * 2) });
      }
    }
    return list;
  }, [gridDim]);

  useFrame((_state, delta) => {
    if (!firstRef.current) {
      firstRef.current = true;
      onFirstRender();
    }

    const dt = Math.min(delta, 0.1);
    const p = reducedMotion ? 1 : useStudioStore.getState().floorScrollProgress;

    const tileW = 1.03;
    const tileD = 1.52;

    coords.forEach((cell, idx) => {
      const ref = tileRefs.current[idx];
      if (!ref) return;
      const start = cell.order * 0.56;
      const local = slabSettleEase((p - start) / 0.28);

      const targetY = (1 - local) * 3.4;
      const targetRotX = (1 - local) * 0.24 * (idx % 2 === 0 ? 1 : -1);
      const targetRotZ = (1 - local) * 0.16 * (idx % 3 === 0 ? -1 : 1);

      easing.damp3(ref.position, [cell.gx * tileW, targetY, cell.gz * tileD], reducedMotion ? 0.001 : 0.12, dt);
      easing.dampE(ref.rotation, [targetRotX, 0, targetRotZ], reducedMotion ? 0.001 : 0.14, dt);
      const s = 0.85 + 0.15 * local;
      easing.damp3(ref.scale, [s, s, s], reducedMotion ? 0.001 : 0.14, dt);
    });

    // Final gloss sweep across the completed floor
    const sweepT = clamp((p - 0.78) / 0.22, 0, 1);
    sweepRef.current = sweepT;
    const uniforms = matBundleRef.current?.uniforms;
    if (uniforms) {
      uniforms.uSweep.value = sweepT;
      uniforms.uSweepStrength.value = sweepT > 0.01 && sweepT < 0.99 ? Math.sin(sweepT * Math.PI) : 0;
    }

    // Slow cinematic camera push-in
    const aspect = size.width / Math.max(1, size.height);
    const baseDist = gridDim === 5 ? (aspect < 0.9 ? 11.2 : 8.4) : 6.6;
    const push = reducedMotion ? 0 : p * 1.4;
    easing.damp3(
      camera.position,
      [Math.sin(p * 0.6) * 0.9, 5.2 - p * 1.15, baseDist - push],
      reducedMotion ? 0.001 : 0.26,
      dt,
    );
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <StudioLighting lighting="warm" sweepProgressRef={sweepRef} showroomBias={1.06} />
      <group>
        {coords.map((cell, idx) => (
          <group
            key={`${cell.gx}_${cell.gz}`}
            ref={(el) => {
              tileRefs.current[idx] = el;
            }}
            position={[cell.gx * 1.03, reducedMotion ? 0 : 3.4, cell.gz * 1.52]}
          >
            <mesh geometry={slabGeo} material={bodyMat} castShadow receiveShadow />
            <mesh
              geometry={faceGeo}
              material={matBundleRef.current!.material}
              position={[0, 0.032, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow
            />
          </group>
        ))}
      </group>

      {gpuTier >= 2 && (
        <ContactShadows position={[0, -0.04, 0]} opacity={0.5} scale={12} blur={2.4} far={4} color="#020305" />
      )}
    </>
  );
}

export default function LayTheFloorCanvas({ gridDim = 5 }: { gridDim?: 3 | 5 }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const selectedPreset = useStudioStore((s) => s.selectedPreset);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsVisible(entry.intersectionRatio >= 0.05);
      },
      { threshold: [0, 0.05, 0.2] },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-2xl border border-white/10 bg-obsidian"
      role="img"
      aria-label="Scroll-driven 3D visualization showing large-format porcelain tiles lowering into a seamless architectural floor grid."
    >
      <div
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-500 ${
          ready && !contextLost ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <CanvasPosterFallback presetId={selectedPreset} />
      </div>

      {!contextLost && (
        <WebGLErrorBoundary
          label="3D floor installation sequence"
          fallback={<CanvasPosterFallback presetId={selectedPreset} />}
        >
          <Canvas
            frameloop={isVisible ? 'always' : 'demand'}
            dpr={[1, gpuTier >= 2 ? 1.8 : 1.35]}
            shadows={gpuTier >= 2}
            camera={{ position: [0.4, 5.2, gridDim === 5 ? 8.4 : 6.6], fov: 36, near: 0.1, far: 45 }}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.0,
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
            }}
            className="h-full w-full"
          >
            <FloorInstallationScene
              gridDim={gridDim}
              isVisible={isVisible}
              onFirstRender={() => requestAnimationFrame(() => setReady(true))}
            />
          </Canvas>
        </WebGLErrorBoundary>
      )}
    </div>
  );
}
