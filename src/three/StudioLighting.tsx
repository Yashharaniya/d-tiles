import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { easing } from 'maath';
import { type LightingId } from '../data/catalog';

interface StudioLightingProps {
  lighting: LightingId;
  sweepProgressRef?: { current: number };
  showroomBias?: number;
}

const WARM_KEY = new THREE.Color('#FFE4BE');
const DAYLIGHT_KEY = new THREE.Color('#F2F7FF');
const WARM_RIM = new THREE.Color('#8EC8F2');
const DAYLIGHT_RIM = new THREE.Color('#A7DDF8');
const WARM_AMBIENT = new THREE.Color('#F6E8D2');
const DAYLIGHT_AMBIENT = new THREE.Color('#E8F1FA');
const WARM_BG = new THREE.Color('#100F13');
const DAYLIGHT_BG = new THREE.Color('#0D1118');

/**
 * Procedural RoomEnvironment PMREM studio reflections (zero external HDR fetches),
 * plus temperature-lerped key/rim/fill showroom lights.
 */
export function StudioLighting({
  lighting,
  sweepProgressRef,
  showroomBias = 1,
}: StudioLightingProps) {
  const { gl, scene } = useThree();
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const ambRef = useRef<THREE.HemisphereLight>(null);
  const bgColorRef = useRef<THREE.Color>(new THREE.Color('#0D0F14'));

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);

    scene.environment = envTarget.texture;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.1);
    const isWarm = lighting === 'warm';

    if (keyRef.current) {
      easing.dampC(keyRef.current.color, isWarm ? WARM_KEY : DAYLIGHT_KEY, 0.25, dt);
      easing.damp(
        keyRef.current,
        'intensity',
        (isWarm ? 1.85 : 2.05) * showroomBias,
        0.25,
        dt,
      );

      // Travel warm key highlight across the slab during gloss sweep
      const sweep = sweepProgressRef?.current ?? 0;
      const targetX = sweep > 0.01 && sweep < 0.99 ? THREE.MathUtils.lerp(-4.8, 5.2, sweep) : -3.4;
      const targetY = sweep > 0.01 && sweep < 0.99 ? THREE.MathUtils.lerp(4.4, 2.2, sweep) : 4.2;
      easing.damp3(keyRef.current.position, [targetX, targetY, 4.6], 0.16, dt);
    }

    if (rimRef.current) {
      easing.dampC(rimRef.current.color, isWarm ? WARM_RIM : DAYLIGHT_RIM, 0.25, dt);
      easing.damp(rimRef.current, 'intensity', isWarm ? 1.15 : 1.35, 0.25, dt);
    }

    if (ambRef.current) {
      easing.dampC(ambRef.current.color, isWarm ? WARM_AMBIENT : DAYLIGHT_AMBIENT, 0.25, dt);
    }

    easing.dampC(bgColorRef.current, isWarm ? WARM_BG : DAYLIGHT_BG, 0.35, dt);
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(bgColorRef.current);
    }
  });

  return (
    <>
      <color attach="background" args={['#0D0F14']} />
      <hemisphereLight ref={ambRef} args={['#F6E8D2', '#1B202B', 0.42]} />
      <directionalLight
        ref={keyRef}
        position={[-3.4, 4.2, 4.6]}
        intensity={1.85 * showroomBias}
        color="#FFE4BE"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
        shadow-bias={-0.0004}
      />
      <directionalLight
        ref={rimRef}
        position={[4.2, 2.6, -3.8]}
        intensity={1.15}
        color="#8EC8F2"
      />
      <directionalLight position={[0, -2.5, 3.2]} intensity={0.42} color="#C8A96A" />
    </>
  );
}
