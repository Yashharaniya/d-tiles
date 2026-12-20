import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { easing } from 'maath';
import {
  FINISH_SPECS,
  SIZE_SPECS,
  getPresetById,
  type FinishId,
  type SizeId,
  type TilePresetId,
  type ViewMode,
} from '../data/catalog';
import { getBiscuitEdgeTextures, getTileTextureSet } from './TileTextures';
import { createTileSurfaceMaterial, type TileMaterialBundle } from './TileShaderMaterial';
import { useStudioStore } from '../store/useStudioStore';
import { IDLE_TIMING, MOTION_DURATIONS } from '../motion/tokens';

interface TileSlabMeshProps {
  presetId: TilePresetId;
  finishId: FinishId;
  sizeId: SizeId;
  viewMode: ViewMode;
  textureResolution?: number;
  enableShader?: boolean;
  sweepNonce?: number;
  onFirstRender?: () => void;
  sweepProgressRef?: { current: number };
  forceStatic?: boolean;
}

const GRID_OFFSETS: readonly [number, number][] = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [0, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

/**
 * Interactive beveled porcelain slab with fired-biscuit side edges,
 * custom GLSL gloss-sweep + noise-dissolve + Fresnel rim, and smooth
 * Single-Slab <-> 3x3 Architectural Floor Grid splitting transition.
 */
export function TileSlabMesh({
  presetId,
  finishId,
  sizeId,
  viewMode,
  textureResolution = 1024,
  enableShader = true,
  sweepNonce = 0,
  onFirstRender,
  sweepProgressRef,
  forceStatic = false,
}: TileSlabMeshProps) {
  const { invalidate } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const singleGroupRef = useRef<THREE.Group>(null);
  const tileRefs = useRef<(THREE.Group | null)[]>([]);
  const [hovered, setHovered] = useState(false);

  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const gpuTier = useStudioStore((s) => s.gpuTier);

  const firstFrameFired = useRef(false);
  const dissolveRef = useRef(1);
  const dissolveActiveRef = useRef(false);
  const sweepRef = useRef(0);
  const sweepActiveRef = useRef(false);
  const lastSweepNonce = useRef(sweepNonce);
  const modeBlendRef = useRef(viewMode === 'grid' ? 1 : 0);
  const prevPresetRef = useRef<TilePresetId>(presetId);
  const lastInteractionRef = useRef(Date.now());

  const preset = getPresetById(presetId);
  const finishSpec = FINISH_SPECS[finishId];
  const sizeSpec = SIZE_SPECS[sizeId];

  // Beveled unit slab geometry (scaled smoothly in X/Y/Z for aspect ratios & 9-12mm thickness)
  const slabGeo = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.016), []);
  const faceGeo = useMemo(() => new THREE.PlaneGeometry(0.968, 0.968), []);
  const groutGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 0.02), []);
  const groutMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#20222A',
        roughness: 0.94,
        metalness: 0.0,
      }),
    [],
  );

  // Side porcelain biscuit material
  const biscuitTex = useMemo(() => getBiscuitEdgeTextures(), []);
  const bodyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: biscuitTex.map,
        bumpMap: biscuitTex.bumpMap,
        bumpScale: 0.022,
        color: preset.bodyHex,
        roughness: 0.86,
        metalness: 0.0,
      }),
    // Recreated only once; color updated smoothly in useFrame
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [biscuitTex],
  );

  // Primary tile surface texture & custom shader material
  const activeTextures = useMemo(
    () => getTileTextureSet(presetId, textureResolution),
    [presetId, textureResolution],
  );

  const matBundleRef = useRef<TileMaterialBundle | null>(null);
  if (!matBundleRef.current) {
    matBundleRef.current = createTileSurfaceMaterial(
      enableShader && gpuTier >= 1,
      activeTextures.map,
      activeTextures.normalMap,
      activeTextures.roughnessMap,
      activeTextures.bumpMap,
    );
  }
  const matBundle = matBundleRef.current;

  // Handle preset change -> trigger noise dissolve transition (or opacity settle fallback)
  useEffect(() => {
    const prevId = prevPresetRef.current;
    if (prevId !== presetId) {
      const prevTextures = getTileTextureSet(prevId, textureResolution);
      const nextTextures = getTileTextureSet(presetId, textureResolution);

      if (matBundle.uniforms && matBundle.isCustomShader && !reducedMotion && !forceStatic) {
        matBundle.uniforms.uPrevMap.value = prevTextures.map;
        matBundle.uniforms.uUseDissolve.value = 1;
        matBundle.uniforms.uDissolve.value = 0;
        matBundle.uniforms.uHeightMap.value = nextTextures.bumpMap;
        matBundle.uniforms.uParallaxStrength.value = gpuTier >= 2 ? preset.parallaxStrength : 0;
        matBundle.uniforms.uHasParallax.value =
          gpuTier >= 2 && preset.parallaxStrength > 0 ? 1 : 0;

        dissolveRef.current = 0;
        dissolveActiveRef.current = true;
      }

      matBundle.material.map = nextTextures.map;
      matBundle.material.normalMap = nextTextures.normalMap;
      matBundle.material.roughnessMap = nextTextures.roughnessMap;
      matBundle.material.bumpMap = nextTextures.bumpMap;
      matBundle.material.needsUpdate = true;

      // Also trigger a soft gloss sweep when settling into the new collection
      if (!reducedMotion && !forceStatic) {
        sweepRef.current = 0;
        sweepActiveRef.current = true;
      }

      prevPresetRef.current = presetId;
      invalidate();
    } else if (matBundle.uniforms) {
      matBundle.uniforms.uParallaxStrength.value = gpuTier >= 2 ? preset.parallaxStrength : 0;
      matBundle.uniforms.uHasParallax.value =
        gpuTier >= 2 && preset.parallaxStrength > 0 ? 1 : 0;
      matBundle.uniforms.uHeightMap.value = activeTextures.bumpMap;
    }
  }, [presetId, preset.parallaxStrength, textureResolution, activeTextures, matBundle, gpuTier, reducedMotion, forceStatic, invalidate]);

  // Handle finish change -> trigger gloss sweep
  useEffect(() => {
    if (sweepNonce !== lastSweepNonce.current && !reducedMotion && !forceStatic) {
      lastSweepNonce.current = sweepNonce;
      sweepRef.current = 0;
      sweepActiveRef.current = true;
      invalidate();
    }
  }, [sweepNonce, reducedMotion, forceStatic, invalidate]);

  // Apply immediate static finish parameters in headless poster render mode
  useEffect(() => {
    if (forceStatic) {
      matBundle.material.roughness = finishSpec.roughness;
      matBundle.material.clearcoat = finishSpec.clearcoat;
      matBundle.material.clearcoatRoughness = finishSpec.clearcoatRoughness;
      matBundle.material.bumpScale = finishSpec.bumpScale;
      matBundle.material.envMapIntensity = finishSpec.envMapIntensity;
      bodyMat.color.set(preset.bodyHex);
      groutMat.color.set(preset.groutHex);
      invalidate();
    }
  }, [forceStatic, finishSpec, preset.bodyHex, preset.groutHex, matBundle, bodyMat, groutMat, invalidate]);

  // Clean up allocated geometries & materials on unmount
  useEffect(() => {
    return () => {
      slabGeo.dispose();
      faceGeo.dispose();
      groutGeo.dispose();
      groutMat.dispose();
      bodyMat.dispose();
      matBundleRef.current?.dispose();
      matBundleRef.current = null;
    };
  }, [slabGeo, faceGeo, groutGeo, groutMat, bodyMat]);

  const targetBodyColor = useMemo(() => new THREE.Color(), []);
  const targetGroutColor = useMemo(() => new THREE.Color(), []);
  const normalScaleVec = useMemo(() => new THREE.Vector2(1, 1), []);

  useFrame((state, delta) => {
    if (!firstFrameFired.current) {
      firstFrameFired.current = true;
      onFirstRender?.();
    }

    const dt = Math.min(delta, 0.1);
    const mat = matBundle.material;
    const snap = reducedMotion || forceStatic;

    // 1. Damped physical finish transitions (~400ms)
    const dampTime = snap ? 0.001 : MOTION_DURATIONS.finishDamp * 0.45;
    easing.damp(mat, 'roughness', finishSpec.roughness, dampTime, dt);
    easing.damp(mat, 'clearcoat', finishSpec.clearcoat, dampTime, dt);
    easing.damp(mat, 'clearcoatRoughness', finishSpec.clearcoatRoughness, dampTime, dt);
    easing.damp(mat, 'bumpScale', finishSpec.bumpScale, dampTime, dt);
    easing.damp(mat, 'envMapIntensity', finishSpec.envMapIntensity, dampTime, dt);

    const targetNormalScale = presetId === 'fluted-relief' ? 1.55 : finishId === 'carving' ? 1.45 : 0.78;
    easing.damp(normalScaleVec, 'x', targetNormalScale, dampTime, dt);
    easing.damp(normalScaleVec, 'y', targetNormalScale, dampTime, dt);
    mat.normalScale.copy(normalScaleVec);

    targetBodyColor.set(preset.bodyHex);
    targetGroutColor.set(preset.groutHex);
    easing.dampC(bodyMat.color, targetBodyColor, dampTime, dt);
    easing.dampC(groutMat.color, targetGroutColor, dampTime, dt);

    // 2. Shader uniforms: noise dissolve, gloss sweep, Fresnel rim
    if (matBundle.uniforms) {
      if (dissolveActiveRef.current) {
        dissolveRef.current = Math.min(1, dissolveRef.current + dt / MOTION_DURATIONS.dissolve);
        matBundle.uniforms.uDissolve.value = dissolveRef.current;
        if (dissolveRef.current >= 1) {
          dissolveActiveRef.current = false;
          matBundle.uniforms.uUseDissolve.value = 0;
        }
        invalidate();
      }

      if (sweepActiveRef.current) {
        sweepRef.current = Math.min(1, sweepRef.current + dt / MOTION_DURATIONS.glossSweep);
        const s = sweepRef.current;
        const fade = Math.sin(s * Math.PI);
        matBundle.uniforms.uSweep.value = s;
        matBundle.uniforms.uSweepStrength.value = fade;
        if (sweepProgressRef) sweepProgressRef.current = s;
        if (s >= 1) {
          sweepActiveRef.current = false;
          matBundle.uniforms.uSweepStrength.value = 0;
          if (sweepProgressRef) sweepProgressRef.current = 0;
        }
        invalidate();
      }

      const targetRim = hovered && !forceStatic ? 0.42 : 0;
      easing.damp(matBundle.uniforms.uRimIntensity, 'value', targetRim, 0.2, dt);
    }

    // 3. View mode blend: 0 = Single Slab, 1 = 3x3 Architectural Floor Grid
    const targetMode = viewMode === 'grid' ? 1 : 0;
    easing.damp(modeBlendRef, 'current', targetMode, snap ? 0.001 : 0.24, dt);
    const blend = modeBlendRef.current;

    if (groupRef.current) {
      // Gently lay the slab flat when transitioning to the 3x3 floor grid
      const targetRotX = THREE.MathUtils.lerp(0, -Math.PI / 2, blend);
      const targetRotY =
        !snap &&
        viewMode === 'slab' &&
        !useStudioStore.getState().isDraggingCanvas &&
        Date.now() - lastInteractionRef.current > IDLE_TIMING.studioAutoRotateDelayMs
          ? Math.sin(state.clock.elapsedTime * 0.25) * 0.14
          : 0;
      easing.dampE(
        groupRef.current.rotation,
        [targetRotX, targetRotY, 0],
        snap ? 0.001 : 0.26,
        dt,
      );
    }

    // Slab world proportions (real 1:2 aspect ratio, scaled thickness 9-12mm exaggerated slightly for legibility)
    const slabW = sizeSpec.worldWidth;
    const slabH = sizeSpec.worldHeight;
    const slabT = 0.048 + (sizeSpec.thicknessMm - 9) * 0.009;

    if (singleGroupRef.current) {
      const singleScale = 1 - Math.min(1, blend * 1.35);
      singleGroupRef.current.visible = singleScale > 0.01;
      easing.damp3(
        singleGroupRef.current.scale,
        [slabW * (0.94 + 0.06 * singleScale), slabH * (0.94 + 0.06 * singleScale), slabT],
        snap ? 0.001 : 0.22,
        dt,
      );
    }

    // 3x3 grid tile splitting stagger
    const tileW = (slabW * 1.72) / 3;
    const tileH = (slabH * 1.12) / 3;
    const gap = 0.036;

    GRID_OFFSETS.forEach(([ox, oy], index) => {
      const ref = tileRefs.current[index];
      if (!ref) return;
      const staggerDelay = index * 0.04;
      const localProgress = THREE.MathUtils.clamp((blend - staggerDelay) / (1 - 0.32), 0, 1);
      ref.visible = localProgress > 0.01;

      const targetX = ox * (tileW + gap) * localProgress;
      const targetY = oy * (tileH + gap) * localProgress;
      const targetZ = (1 - localProgress) * (index % 2 === 0 ? 0.24 : -0.18);

      easing.damp3(ref.position, [targetX, targetY, targetZ], snap ? 0.001 : 0.18, dt);
      easing.damp3(
        ref.scale,
        [tileW * Math.max(0.01, localProgress), tileH * Math.max(0.01, localProgress), slabT * 0.9],
        snap ? 0.001 : 0.18,
        dt,
      );
    });
  });

  const handlePointerOver = () => {
    setHovered(true);
    lastInteractionRef.current = Date.now();
    document.body.style.cursor = 'grab';
    invalidate();
  };

  const handlePointerOut = () => {
    setHovered(false);
    document.body.style.cursor = '';
    invalidate();
  };

  return (
    <group
      ref={groupRef}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerDown={() => {
        lastInteractionRef.current = Date.now();
        document.body.style.cursor = 'grabbing';
      }}
      onPointerUp={() => {
        document.body.style.cursor = 'grab';
      }}
    >
      {/* Single architectural slab inspection mode */}
      <group ref={singleGroupRef} scale={[sizeSpec.worldWidth, sizeSpec.worldHeight, 0.056]}>
        <mesh geometry={slabGeo} material={bodyMat} castShadow receiveShadow />
        {/* Front glazed porcelain surface */}
        <mesh
          geometry={faceGeo}
          material={matBundle.material}
          position={[0, 0, 0.506]}
          receiveShadow
        />
        {/* Back porcelain surface (subtle clean underside when rotated 360°) */}
        <mesh
          geometry={faceGeo}
          material={bodyMat}
          position={[0, 0, -0.506]}
          rotation={[0, Math.PI, 0]}
        />
      </group>

      {/* 3×3 Architectural Floor Grid mode */}
      <group visible={viewMode === 'grid'}>
        {/* Grout backing plane */}
        <mesh
          geometry={groutGeo}
          material={groutMat}
          position={[0, 0, -0.028]}
          scale={[sizeSpec.worldWidth * 1.72 + 0.14, sizeSpec.worldHeight * 1.12 + 0.14, 1]}
          receiveShadow
        />
        {GRID_OFFSETS.map(([ox, oy], index) => (
          <group
            key={`${ox}_${oy}`}
            ref={(el) => {
              tileRefs.current[index] = el;
            }}
            visible={false}
          >
            <mesh geometry={slabGeo} material={bodyMat} castShadow receiveShadow />
            <mesh
              geometry={faceGeo}
              material={matBundle.material}
              position={[0, 0, 0.508]}
              receiveShadow
            />
          </group>
        ))}
      </group>
    </group>
  );
}
