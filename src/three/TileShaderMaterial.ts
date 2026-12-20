import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vTileUv;
  varying vec3 vTileNormalW;
  varying vec3 vTilePosW;

  void main() {
    vTileUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vTilePosW = worldPos.xyz;
    vTileNormalW = normalize(mat3(modelMatrix) * normal);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uSweep;
  uniform float uSweepStrength;
  uniform float uDissolve;
  uniform float uUseDissolve;
  uniform sampler2D uPrevMap;
  uniform float uRimIntensity;
  uniform float uParallaxStrength;
  uniform sampler2D uHeightMap;
  uniform float uHasParallax;

  varying vec2 vTileUv;
  varying vec3 vTileNormalW;
  varying vec3 vTilePosW;

  float dtHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float dtNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(dtHash(i + vec2(0.0, 0.0)), dtHash(i + vec2(1.0, 0.0)), u.x),
      mix(dtHash(i + vec2(0.0, 1.0)), dtHash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float dtFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * dtNoise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 sampleUv = vTileUv;

    if (uHasParallax > 0.5 && uParallaxStrength > 0.001) {
      vec3 viewDir = normalize(cameraPosition - vTilePosW);
      float h = texture2D(uHeightMap, vTileUv).r - 0.5;
      sampleUv = clamp(vTileUv + viewDir.xy * h * uParallaxStrength, 0.002, 0.998);
    }

    vec3 baseCol = csm_DiffuseColor.rgb;

    // Noise dissolve transition between previous texture and current map
    if (uUseDissolve > 0.5) {
      float n = dtFbm(vTileUv * 4.8);
      float edge = uDissolve * 1.16 - 0.08;
      float blend = smoothstep(edge - 0.055, edge + 0.055, n);
      vec3 prevCol = texture2D(uPrevMap, sampleUv).rgb;
      baseCol = mix(baseCol, prevCol, blend);

      float edgeMask = smoothstep(0.065, 0.0, abs(n - edge)) * step(0.015, uDissolve) * step(uDissolve, 0.985);
      // Warm Champagne #C8A96A edge line along the dissolve front
      csm_Emissive += vec3(0.784, 0.663, 0.416) * edgeMask * 0.92;
    }

    csm_DiffuseColor.rgb = baseCol;

    // Travelling diagonal specular gloss sweep signature
    if (uSweepStrength > 0.001) {
      float sweepCoord = vTileUv.x * 0.72 + vTileUv.y * 0.52;
      float sweepPos = mix(-0.35, 1.55, uSweep);
      float band = smoothstep(0.19, 0.0, abs(sweepCoord - sweepPos));
      float core = smoothstep(0.055, 0.0, abs(sweepCoord - sweepPos));
      csm_Emissive += vec3(0.95, 0.87, 0.71) * (band * 0.24 + core * 0.34) * uSweepStrength;
    }

    // Subtle Cerulean #1DB5E8 Fresnel rim on hover/focus
    if (uRimIntensity > 0.001) {
      vec3 viewDir = normalize(cameraPosition - vTilePosW);
      float fresnel = pow(1.0 - max(dot(normalize(vTileNormalW), viewDir), 0.0), 3.6);
      csm_Emissive += vec3(0.114, 0.710, 0.910) * fresnel * uRimIntensity;
    }
  }
`;

export interface TileShaderUniforms {
  [key: string]: THREE.IUniform<unknown>;
  uSweep: { value: number };
  uSweepStrength: { value: number };
  uDissolve: { value: number };
  uUseDissolve: { value: number };
  uPrevMap: { value: THREE.Texture | null };
  uRimIntensity: { value: number };
  uParallaxStrength: { value: number };
  uHeightMap: { value: THREE.Texture | null };
  uHasParallax: { value: number };
}

export interface TileMaterialBundle {
  material: THREE.MeshPhysicalMaterial;
  uniforms: TileShaderUniforms | null;
  isCustomShader: boolean;
  dispose: () => void;
}

export function createTileSurfaceMaterial(
  useShader: boolean,
  initialMap: THREE.Texture,
  initialNormalMap: THREE.Texture,
  initialRoughnessMap: THREE.Texture,
  initialBumpMap: THREE.Texture,
): TileMaterialBundle {
  if (!useShader) {
    const fallback = new THREE.MeshPhysicalMaterial({
      map: initialMap,
      normalMap: initialNormalMap,
      roughnessMap: initialRoughnessMap,
      bumpMap: initialBumpMap,
      bumpScale: 0.015,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      reflectivity: 0.9,
      envMapIntensity: 1.25,
    });
    return {
      material: fallback,
      uniforms: null,
      isCustomShader: false,
      dispose: () => fallback.dispose(),
    };
  }

  const uniforms: TileShaderUniforms = {
    uSweep: { value: 0 },
    uSweepStrength: { value: 0 },
    uDissolve: { value: 1 },
    uUseDissolve: { value: 0 },
    uPrevMap: { value: initialMap },
    uRimIntensity: { value: 0 },
    uParallaxStrength: { value: 0 },
    uHeightMap: { value: initialBumpMap },
    uHasParallax: { value: 0 },
  };

  try {
    const mat = new CustomShaderMaterial({
      baseMaterial: THREE.MeshPhysicalMaterial,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      map: initialMap,
      normalMap: initialNormalMap,
      roughnessMap: initialRoughnessMap,
      bumpMap: initialBumpMap,
      bumpScale: 0.015,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      reflectivity: 0.9,
      envMapIntensity: 1.25,
    }) as unknown as THREE.MeshPhysicalMaterial;

    return {
      material: mat,
      uniforms,
      isCustomShader: true,
      dispose: () => mat.dispose(),
    };
  } catch {
    const fallback = new THREE.MeshPhysicalMaterial({
      map: initialMap,
      normalMap: initialNormalMap,
      roughnessMap: initialRoughnessMap,
      bumpMap: initialBumpMap,
      bumpScale: 0.015,
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      reflectivity: 0.9,
      envMapIntensity: 1.25,
    });
    return {
      material: fallback,
      uniforms: null,
      isCustomShader: false,
      dispose: () => fallback.dispose(),
    };
  }
}
