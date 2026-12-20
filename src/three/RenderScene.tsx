import { useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { type RenderParams, signalRenderReady } from '../utils/renderMode';
import { FINISH_SPECS, SIZE_SPECS, getPresetById } from '../data/catalog';
import { StudioLighting } from './StudioLighting';
import { getBiscuitEdgeTextures, getTileTextureSet } from './TileTextures';

function StaticRenderContent({ params }: { params: RenderParams }) {
  const { camera } = useThree();
  const preset = getPresetById(params.preset);
  const finish = FINISH_SPECS[params.finish];
  const sizeSpec = SIZE_SPECS[params.size];

  const slabGeo = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.016), []);
  const faceGeo = useMemo(() => new THREE.PlaneGeometry(0.968, 0.968), []);
  const biscuit = useMemo(() => getBiscuitEdgeTextures(), []);
  const bodyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: biscuit.map,
        bumpMap: biscuit.bumpMap,
        bumpScale: 0.022,
        color: preset.bodyHex,
        roughness: 0.85,
      }),
    [biscuit, preset.bodyHex],
  );

  const textures = useMemo(() => getTileTextureSet(params.preset, 1024), [params.preset]);
  const surfMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: textures.map,
        normalMap: textures.normalMap,
        normalScale: new THREE.Vector2(
          params.preset === 'fluted-relief' ? 1.55 : params.finish === 'carving' ? 1.45 : 0.85,
          params.preset === 'fluted-relief' ? 1.55 : params.finish === 'carving' ? 1.45 : 0.85,
        ),
        roughnessMap: textures.roughnessMap,
        bumpMap: textures.bumpMap,
        bumpScale: finish.bumpScale,
        roughness: finish.roughness,
        clearcoat: finish.clearcoat,
        clearcoatRoughness: finish.clearcoatRoughness,
        envMapIntensity: finish.envMapIntensity,
        reflectivity: 0.92,
      }),
    [textures, finish, params.preset, params.finish],
  );

  const heroExtra = useMemo(() => {
    if (params.shot !== 'hero' && params.shot !== 'og') return null;
    const ids = ['statuario', 'nero-marquina', 'fluted-relief', 'travertine'] as const;
    return ids.map((id) => {
      const t = getTileTextureSet(id, 1024);
      const m = new THREE.MeshPhysicalMaterial({
        map: t.map,
        normalMap: t.normalMap,
        roughnessMap: t.roughnessMap,
        bumpMap: t.bumpMap,
        bumpScale: id === 'fluted-relief' ? 0.032 : 0.012,
        roughness: id === 'statuario' || id === 'nero-marquina' ? 0.09 : 0.56,
        clearcoat: id === 'statuario' || id === 'nero-marquina' ? 1.0 : 0.14,
        clearcoatRoughness: 0.05,
        envMapIntensity: id === 'statuario' || id === 'nero-marquina' ? 1.45 : 0.85,
      });
      return { id, m };
    });
  }, [params.shot]);

  useEffect(() => {
    if (params.shot === 'hero' || params.shot === 'og') {
      const aspect = params.width / Math.max(1, params.height);
      camera.position.set(0, 0.25, aspect < 1 ? 8.6 : 6.9);
      camera.lookAt(0, 0, -0.35);
    } else if (params.shot === 'grid') {
      camera.position.set(0.01, 6.2, 2.75);
      camera.lookAt(0, 0, 0);
    } else if (params.shot === 'macro-finish') {
      camera.position.set(0.75, 0.55, 1.55);
      camera.lookAt(0.05, 0.12, 0);
    } else if (params.shot === 'edge-profile') {
      camera.position.set(2.3, 0.22, 0.85);
      camera.lookAt(0.5, 0, 0);
    } else {
      camera.position.set(2.95, 1.45, 5.85);
      camera.lookAt(0, 0, 0);
    }
    camera.updateProjectionMatrix();
    signalRenderReady();
  }, [camera, params]);

  useEffect(() => {
    return () => {
      slabGeo.dispose();
      faceGeo.dispose();
      bodyMat.dispose();
      surfMat.dispose();
      heroExtra?.forEach((h) => h.m.dispose());
    };
  }, [slabGeo, faceGeo, bodyMat, surfMat, heroExtra]);

  if ((params.shot === 'hero' || params.shot === 'og') && heroExtra) {
    const layout: { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number] }[] = [
      { pos: [-0.82, 0.22, 0.35], rot: [0.06, 0.32, -0.05], scale: [1.38, 2.76, 0.055] },
      { pos: [0.78, -0.14, -0.18], rot: [-0.08, -0.34, 0.06], scale: [1.32, 2.64, 0.055] },
      { pos: [-0.06, -0.42, -0.82], rot: [0.04, 0.16, 0.03], scale: [1.18, 2.36, 0.06] },
      { pos: [1.52, 0.56, -1.18], rot: [0.09, -0.42, -0.04], scale: [0.98, 1.96, 0.052] },
    ];
    return (
      <>
        <StudioLighting lighting="warm" showroomBias={1.1} />
        {heroExtra.map((item, idx) => (
          <group key={item.id} position={layout[idx]!.pos} rotation={layout[idx]!.rot} scale={layout[idx]!.scale}>
            <mesh geometry={slabGeo} material={bodyMat} castShadow receiveShadow />
            <mesh geometry={faceGeo} material={item.m} position={[0, 0, 0.506]} />
          </group>
        ))}
        <ContactShadows position={[0, -2.0, -0.3]} opacity={0.48} scale={8} blur={2.4} far={4.5} color="#020305" />
      </>
    );
  }

  if (params.shot === 'grid') {
    const offsets = [
      [-1, -1], [0, -1], [1, -1],
      [-1, 0], [0, 0], [1, 0],
      [-1, 1], [0, 1], [1, 1],
    ] as const;
    return (
      <>
        <StudioLighting lighting="warm" showroomBias={1.08} />
        <group rotation={[-Math.PI / 2, 0, 0]}>
          {offsets.map(([ox, oy]) => (
            <group key={`${ox}_${oy}`} position={[ox * 1.12, oy * 1.62, 0]} scale={[1.08, 1.58, 0.052]}>
              <mesh geometry={slabGeo} material={bodyMat} castShadow receiveShadow />
              <mesh geometry={faceGeo} material={surfMat} position={[0, 0, 0.506]} receiveShadow />
            </group>
          ))}
        </group>
        <ContactShadows position={[0, -0.15, 0]} opacity={0.45} scale={9} blur={2.2} far={4} color="#020305" />
      </>
    );
  }

  return (
    <>
      <StudioLighting lighting="warm" showroomBias={1.08} />
      <group scale={[sizeSpec.worldWidth, sizeSpec.worldHeight, 0.062]}>
        <mesh geometry={slabGeo} material={bodyMat} castShadow receiveShadow />
        <mesh geometry={faceGeo} material={surfMat} position={[0, 0, 0.506]} receiveShadow />
      </group>
      <ContactShadows position={[0, -2.05, 0]} opacity={0.46} scale={7.5} blur={2.2} far={4.5} color="#020305" />
    </>
  );
}

export default function RenderScene({ params }: { params: RenderParams }) {
  return (
    <div
      style={{
        width: `${params.width}px`,
        height: `${params.height}px`,
        background: '#0D0F14',
        overflow: 'hidden',
      }}
    >
      <Canvas
        frameloop="always"
        dpr={1}
        shadows
        camera={{ fov: 32, near: 0.1, far: 40, position: [2.15, 1.05, 4.15] }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        <StaticRenderContent params={params} />
      </Canvas>
    </div>
  );
}
