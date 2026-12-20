import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { easing } from 'maath';
import { CAMERA_PRESETS, SIZE_SPECS } from '../data/catalog';
import { StudioLighting } from './StudioLighting';
import { TileSlabMesh } from './TileSlabMesh';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { CanvasPosterFallback } from '../components/CanvasPosterFallback';
import { useStudioStore } from '../store/useStudioStore';

function CameraRig({
  controlsRef,
  isVisible,
}: {
  controlsRef: { current: OrbitControlsImpl | null };
  isVisible: boolean;
}) {
  const { camera, size, invalidate } = useThree();
  const cameraPreset = useStudioStore((s) => s.cameraPreset);
  const cameraRequestNonce = useStudioStore((s) => s.cameraRequestNonce);
  const zoomCommand = useStudioStore((s) => s.zoomCommand);
  const viewMode = useStudioStore((s) => s.viewMode);
  const selectedSize = useStudioStore((s) => s.selectedSize);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);

  const flyingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(2.4, 1.35, 4.4));
  const goalTarget = useRef(new THREE.Vector3(0, 0, 0));
  const goalFov = useRef(32);
  const fovBreathTimer = useRef(0);
  const lastZoomNonce = useRef(zoomCommand.nonce);
  const lastReqNonce = useRef(-1);

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    const aspect = size.width / Math.max(1, size.height);
    const sizeSpec = SIZE_SPECS[selectedSize];
    const sizeFactor = sizeSpec.worldHeight / 3.36;
    const aspectPull = aspect < 0.85 ? 1.48 : aspect < 1.1 ? 1.24 : aspect > 1.9 ? 0.96 : 1.04;

    let [px, py, pz] = preset.position;
    if (viewMode === 'grid' && cameraPreset === 'overview') {
      px = 0.01;
      py = 5.4 * sizeFactor * aspectPull;
      pz = 2.9 * sizeFactor * aspectPull;
    } else if (cameraPreset === 'overview') {
      px *= aspectPull * (0.9 + sizeFactor * 0.16);
      py *= aspectPull * (0.9 + sizeFactor * 0.12);
      pz *= aspectPull * (0.9 + sizeFactor * 0.18);
    } else {
      px *= Math.max(0.95, aspectPull * 0.92);
      pz *= Math.max(0.95, aspectPull * 0.92);
    }

    goalPos.current.set(px, py, pz);
    goalTarget.current.set(preset.target[0], preset.target[1], preset.target[2]);
    goalFov.current = preset.fov;

    if (lastReqNonce.current !== cameraRequestNonce || isVisible) {
      lastReqNonce.current = cameraRequestNonce;
      flyingRef.current = true;
      fovBreathTimer.current = reducedMotion ? 0 : 0.6;
      invalidate();
    }
  }, [cameraPreset, cameraRequestNonce, viewMode, selectedSize, size.width, size.height, reducedMotion, isVisible, invalidate]);

  useEffect(() => {
    if (zoomCommand.nonce === lastZoomNonce.current) return;
    lastZoomNonce.current = zoomCommand.nonce;
    const dir = new THREE.Vector3().subVectors(camera.position, goalTarget.current);
    const nextLen = THREE.MathUtils.clamp(dir.length() + zoomCommand.delta, 1.55, 10.5);
    dir.normalize().multiplyScalar(nextLen);
    goalPos.current.copy(goalTarget.current).add(dir);
    flyingRef.current = true;
    invalidate();
  }, [zoomCommand, camera, invalidate]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.1);
    const controls = controlsRef.current;

    if (flyingRef.current) {
      const dampTime = reducedMotion ? 0.001 : 0.28;
      easing.damp3(camera.position, goalPos.current, dampTime, dt);
      if (controls) {
        easing.damp3(controls.target, goalTarget.current, dampTime, dt);
        controls.update();
      }
      if (camera instanceof THREE.PerspectiveCamera) {
        let targetFov = goalFov.current;
        if (fovBreathTimer.current > 0) {
          fovBreathTimer.current = Math.max(0, fovBreathTimer.current - dt);
          targetFov += Math.sin((fovBreathTimer.current / 0.6) * Math.PI) * 3;
        }
        easing.damp(camera, 'fov', targetFov, 0.22, dt);
        camera.updateProjectionMatrix();
      }
      if (
        camera.position.distanceTo(goalPos.current) < 0.015 &&
        fovBreathTimer.current <= 0
      ) {
        flyingRef.current = false;
      } else {
        invalidate();
      }
    }
  });

  // Expose cancellation when user starts orbiting manually
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const onStart = () => {
      flyingRef.current = false;
      useStudioStore.getState().setDraggingCanvas(true);
    };
    const onEnd = () => {
      useStudioStore.getState().setDraggingCanvas(false);
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
    };
  }, [controlsRef]);

  return null;
}

function StudioSceneContent({
  onFirstRender,
  isVisible,
}: {
  onFirstRender: () => void;
  isVisible: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const sweepProgressRef = useRef(0);
  const { invalidate } = useThree();

  const selectedPreset = useStudioStore((s) => s.selectedPreset);
  const selectedFinish = useStudioStore((s) => s.selectedFinish);
  const selectedSize = useStudioStore((s) => s.selectedSize);
  const viewMode = useStudioStore((s) => s.viewMode);
  const lighting = useStudioStore((s) => s.lighting);
  const sweepNonce = useStudioStore((s) => s.sweepNonce);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);

  // Wake demand renderer immediately when any store parameter updates
  useEffect(() => {
    return useStudioStore.subscribe((state, prev) => {
      if (!isVisible) return;
      if (
        state.selectedPreset !== prev.selectedPreset ||
        state.selectedFinish !== prev.selectedFinish ||
        state.selectedSize !== prev.selectedSize ||
        state.viewMode !== prev.viewMode ||
        state.lighting !== prev.lighting ||
        state.sweepNonce !== prev.sweepNonce ||
        state.cameraRequestNonce !== prev.cameraRequestNonce
      ) {
        invalidate();
      }
    });
  }, [isVisible, invalidate]);

  return (
    <>
      <StudioLighting lighting={lighting} sweepProgressRef={sweepProgressRef} />

      <TileSlabMesh
        presetId={selectedPreset}
        finishId={selectedFinish}
        sizeId={selectedSize}
        viewMode={viewMode}
        textureResolution={gpuTier >= 2 ? 1024 : 512}
        enableShader={gpuTier >= 1}
        sweepNonce={sweepNonce}
        sweepProgressRef={sweepProgressRef}
        onFirstRender={onFirstRender}
      />

      {gpuTier >= 2 && (
        <ContactShadows
          position={[0, viewMode === 'grid' ? -0.18 : -2.15, 0]}
          opacity={0.48}
          scale={8.2}
          blur={2.2}
          far={5}
          color="#020305"
        />
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enableZoom={false}
        enablePan={false}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI - 0.18}
        rotateSpeed={reducedMotion ? 0.5 : 0.72}
      />

      <CameraRig controlsRef={controlsRef} isVisible={isVisible} />

      {gpuTier >= 2 && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.12} intensity={0.18} />
          <Vignette eskil={false} offset={0.3} darkness={0.36} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}

interface StudioCanvasProps {
  posterSrc?: string;
}

export default function StudioCanvas({ posterSrc }: StudioCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const selectedPreset = useStudioStore((s) => s.selectedPreset);
  const selectedFinish = useStudioStore((s) => s.selectedFinish);
  const selectedSize = useStudioStore((s) => s.selectedSize);
  const gpuTier = useStudioStore((s) => s.gpuTier);
  const reducedMotion = useStudioStore((s) => s.reducedMotion);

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
      style={{ touchAction: 'pan-y' }}
      role="img"
      aria-label="Interactive 3D D-Tile Studio canvas. Drag horizontally to rotate the slab or use the keyboard-accessible control panel to switch surface preset, finish, size, lighting, and camera view."
    >
      {/* Poster-first layer */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-500 ${
          ready && !contextLost ? 'opacity-0' : 'opacity-100 poster-shimmer'
        }`}
      >
        <CanvasPosterFallback
          presetId={selectedPreset}
          finishId={selectedFinish}
          sizeId={selectedSize}
          posterSrc={posterSrc}
          showCaption
        />
      </div>

      {!contextLost && (
        <WebGLErrorBoundary
          label="D-Tile interactive 3D Studio"
          fallback={
            <CanvasPosterFallback
              presetId={selectedPreset}
              finishId={selectedFinish}
              sizeId={selectedSize}
              posterSrc={posterSrc}
              showCaption
            />
          }
        >
          <Canvas
            frameloop={activeLoop}
            dpr={[1, dprMax]}
            shadows={gpuTier >= 2}
            camera={{ position: [2.85, 1.5, 5.45], fov: 32, near: 0.1, far: 45 }}
            gl={{
              antialias: true,
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.0,
            }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              canvas.style.touchAction = 'pan-y';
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
            <StudioSceneContent
              isVisible={isVisible}
              onFirstRender={() => {
                requestAnimationFrame(() => setReady(true));
              }}
            />
          </Canvas>
        </WebGLErrorBoundary>
      )}
    </div>
  );
}
