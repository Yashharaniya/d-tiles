/**
 * Two-pass WebGL curved-cylinder & liquid-glass optical carousel engine.
 *
 * Adapted & fused from two 21st.dev community components with full attribution:
 * - Cylindrical lens projection, velocity flex wave, & SDF rim sheen:
 *   https://21st.dev/@kedhareswer/components/3d-curved-carousel
 * - Two-pass WebGLRenderTarget spectral chromatic dispersion & click-to-focus cascade:
 *   https://21st.dev/@harshjadhavconnect/components/liquid-glass-carousel
 */
import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import { type AtelierLensSlide } from '../data/atelierSlides';

export type OpticalMode = 'hybrid' | 'cylinder';

export interface OpticalCylinderHandle {
  next: () => void;
  previous: () => void;
  jumpTo: (index: number) => void;
  toggleFocus: () => void;
  closeFocus: () => void;
  wake: () => void;
}

interface OpticalCylinderCanvasProps {
  slides: readonly AtelierLensSlide[];
  mode: OpticalMode;
  reducedMotion: boolean;
  onActiveChange: (index: number) => void;
  onFocusChange: (focused: boolean) => void;
  onWebGLUnsupported: () => void;
}

const CARD_VERTEX = /* glsl */ `
uniform vec2 uRes;
uniform vec2 uSize;
uniform float uX;
uniform float uY;
uniform float uScale;
uniform float uBend;
uniform float uVel;
uniform float uIntro;
varying vec2 vUv;
varying float vX;

void main() {
  vUv = uv;
  vec2 scaledSize = uSize * uScale;
  vec2 p = vec2(
    uX + (uv.x - 0.5) * scaledSize.x,
    uY + (uv.y - 0.5) * scaledSize.y
  );
  p.y -= (1.0 - uIntro) * scaledSize.y * 0.85;

  vec2 n = p / (uRes * 0.5);
  float x = clamp(n.x, -1.45, 1.45);
  n.y *= 1.0 + uBend * x * x;
  n.y += uVel * 0.052 * sin(uv.x * 3.14159265) * (uv.y - 0.5);
  n.x *= 1.0 - 0.058 * uBend * x * x;

  vX = x;
  gl_Position = vec4(n, 0.0, 1.0);
}
`;

const CARD_FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform float uScale;
uniform float uAspect;
uniform float uVel;
uniform float uIntro;
uniform float uShift;
uniform float uReady;
uniform float uHighlight;
uniform vec3 uAccent;
varying vec2 vUv;
varying float vX;

float sdRoundedBox(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

void main() {
  vec2 effSize = uSize * uScale;
  float boxAspect = effSize.x / max(effSize.y, 1.0);
  vec2 uv = vUv - 0.5;
  if (uAspect > boxAspect) {
    uv.x *= boxAspect / uAspect;
  } else {
    uv.y *= uAspect / boxAspect;
  }
  uv = uv / 1.10 + 0.5;
  uv.x = clamp(uv.x + uShift, 0.002, 0.998);
  uv.y = clamp(uv.y, 0.002, 0.998);

  float ca = (0.001 + 0.004 * vX * vX) * (1.0 + abs(uVel) * 1.15);
  vec3 c = vec3(
    texture2D(uTex, clamp(uv + vec2(ca, 0.0), 0.002, 0.998)).r,
    texture2D(uTex, uv).g,
    texture2D(uTex, clamp(uv - vec2(ca, 0.0), 0.002, 0.998)).b
  );

  // Subtle dark slate placeholder until image finishes decoding
  c = mix(vec3(0.085, 0.098, 0.125), c, uReady);

  // Cylinder falloff darkening toward periphery
  c *= 1.0 - 0.40 * min(1.0, vX * vX);

  float radius = min(18.0, min(effSize.x, effSize.y) * 0.08);
  float d = sdRoundedBox((vUv - 0.5) * effSize, effSize * 0.5, radius);

  // Studio catchlight + champagne highlight hairline on centered slab
  float rim = smoothstep(-5.0, 0.0, d);
  c += mix(vec3(0.09, 0.10, 0.12), uAccent * 0.28, uHighlight) * rim;
  c += 0.065 * smoothstep(0.55, 1.0, vUv.y) * (1.0 - abs(vX));

  float alpha = smoothstep(0.75, -0.75, d) * uIntro;
  if (alpha < 0.005) discard;
  gl_FragColor = vec4(c, alpha);
}
`;

const LENS_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const LENS_FRAGMENT = /* glsl */ `
#define PI 3.14159265
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform float uSizeX;
uniform float uSizeY;
uniform float uAspect;
uniform float uZoom;
uniform float uDispersion;
uniform float uGlow;
uniform float uWhiteGlow;
uniform float uNovaSize;
uniform float uBlueRing;
uniform float uRingRadius;
uniform float uRingWidth;
uniform float uShimmer;
uniform float uShimmerFreq;
uniform float uShimmerSpeed;
uniform float uShimmerDepth;
uniform float uTime;
uniform float uRimStart;
uniform float uRimTangential;
uniform float uRimInward;
uniform float uRimFreq1;
uniform float uRimFreq2;
uniform vec3 uBlueColor;
uniform vec3 uChampagneColor;
uniform float uRimLine;
uniform float uRimLinePos;
uniform float uRimLineWidth;
uniform float uRotation;
uniform float uLensStrength;
uniform int uSamples;

const int MAX_SAMPLES = 16;

vec3 discLens(vec2 center, float aspectCorrect, out float outA) {
  vec2 p = vUv - center;
  p.x *= aspectCorrect;
  float ca = cos(uRotation), sa = sin(uRotation);
  p = mat2(ca, -sa, sa, ca) * p;
  vec2 halfSize = vec2(uSizeX, uSizeY);
  float dist = length(p / halfSize);
  outA = 0.0;
  if (dist > 1.0) return vec3(0.0);

  float shapeND = clamp(dist, 0.0, 1.0);
  float nd = shapeND;
  vec2 offset = vUv - center;
  vec2 radialDir = normalize(offset + 1e-6);
  vec2 tangentDir = vec2(-radialDir.y, radialDir.x);
  float angle = atan(p.y, p.x);

  float pull = uZoom * 0.24 * (nd * nd) * uLensStrength;
  float rimStrength = smoothstep(uRimStart, 1.0, nd);
  float fluidWave = sin(angle * uRimFreq1) * 0.55 + sin(angle * uRimFreq2) * 0.25;
  float rScreen = (uSizeX + uSizeY) * 0.5;
  vec2 rimOff = tangentDir * fluidWave * rimStrength * rScreen * uRimTangential * uLensStrength;
  vec2 rimPull = -radialDir * rimStrength * rScreen * uRimInward * uLensStrength;

  vec2 baseUV = center + offset * (1.0 - pull) + rimOff + rimPull;
  float rimMask = smoothstep(0.54, 1.0, nd);
  vec2 dispDir = offset * (uDispersion * uLensStrength) * 0.0038 * rimMask;

  int N = clamp(uSamples, 2, MAX_SAMPLES);
  vec3 col = vec3(0.0);
  vec3 caW = vec3(0.0);
  for (int i = 0; i < MAX_SAMPLES; i++) {
    if (i >= N) break;
    float t = float(i) / float(N - 1);
    vec2 sUV = clamp(baseUV + dispDir * (t - 0.5), 0.001, 0.999);
    vec3 s = texture2D(uTex, sUV).rgb;
    vec3 w = vec3(
      exp(-pow((t - 0.00) / 0.38, 2.0)),
      exp(-pow((t - 0.50) / 0.38, 2.0)),
      exp(-pow((t - 1.00) / 0.38, 2.0))
    );
    col += s * w;
    caW += w;
  }
  col /= max(caW, vec3(0.001));

  // Subtle central darkening inside optics for contrast
  col *= mix(0.95, 1.0, smoothstep(0.0, 0.42, shapeND));

  // Soft zenith optical nova highlight
  float r2 = shapeND * shapeND * 0.25;
  float gs = max(uNovaSize * uGlow * 0.003, 0.004);
  float nova = exp(-r2 / gs) + exp(-r2 / (gs * 7.0)) * 0.16;
  nova *= uWhiteGlow * (uGlow / 17.0) * uLensStrength;
  col += vec3(nova);

  // Cerulean & Champagne shimmering optical refraction ring
  float dC = shapeND * 0.5;
  float tR = clamp(uRingRadius, 0.1, 0.49);
  float rW = max(uRingWidth, 0.003);
  float ring = exp(-pow((dC - tR) / rW, 2.0));
  ring *= uBlueRing * (uGlow / 17.0) * 1.65 * uLensStrength;
  if (uShimmer > 0.5) {
    ring *= sin(angle * uShimmerFreq + uTime * uShimmerSpeed) * uShimmerDepth + (1.0 - uShimmerDepth);
  }
  float ringAura = exp(-pow((dC - tR) / (rW * 6.0), 2.0)) * 0.24 * uBlueRing * (uGlow / 17.0) * uLensStrength;
  col += uBlueColor * (ring * 0.72 + ringAura * 0.75);
  col += uChampagneColor * (exp(-pow((dC - uRimLinePos) / max(uRimLineWidth, 0.0001), 2.0)) * uRimLine * uLensStrength);

  outA = smoothstep(1.0, 0.93, shapeND);
  return col;
}

void main() {
  vec3 base = texture2D(uTex, vUv).rgb;
  vec3 outc = base;
  float a = 0.0;
  vec3 c = discLens(uCenter, uAspect, a);
  outc = mix(outc, c, a * uLensStrength);
  gl_FragColor = vec4(outc, 1.0);
}
`;

function wrap(i: number, n: number): number {
  return n > 0 ? ((i % n) + n) % n : 0;
}

function offsetOf(i: number, pos: number, n: number): number {
  if (n <= 0) return 0;
  return wrap(i - pos + n / 2, n) - n / 2;
}

function restFor(pos: number, velocity: number, maxThrow = 3): number {
  const throwTo = pos + Math.max(-maxThrow, Math.min(maxThrow, velocity * 0.18));
  return Math.round(throwTo);
}

function springStep(
  pos: number,
  vel: number,
  target: number,
  dt: number,
  omega = 11,
): [number, number] {
  const a = (target - pos) * omega * omega - vel * 2 * omega;
  const v = vel + a * dt;
  return [pos + v * dt, v];
}

function cardSize(w: number, h: number): [number, number] {
  const cw = w < 640 ? Math.min(w * 0.48, h * 0.33) : Math.min(w * 0.24, h * 0.44);
  return [Math.round(cw), Math.round(cw * 1.26)];
}

export const OpticalCylinderCanvas = forwardRef<OpticalCylinderHandle, OpticalCylinderCanvasProps>(
  function OpticalCylinderCanvas(
    { slides, mode, reducedMotion, onActiveChange, onFocusChange, onWebGLUnsupported },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement>(null);
    const cursorBadgeRef = useRef<HTMLDivElement>(null);
    const modeRef = useRef<OpticalMode>(mode);
    modeRef.current = mode;
    const reducedRef = useRef(reducedMotion);
    reducedRef.current = reducedMotion;

    const onActiveRef = useRef(onActiveChange);
    onActiveRef.current = onActiveChange;
    const onFocusRef = useRef(onFocusChange);
    onFocusRef.current = onFocusChange;
    const onUnsupportedRef = useRef(onWebGLUnsupported);
    onUnsupportedRef.current = onWebGLUnsupported;

    const controllerRef = useRef<OpticalCylinderHandle>({
      next: () => {},
      previous: () => {},
      jumpTo: () => {},
      toggleFocus: () => {},
      closeFocus: () => {},
      wake: () => {},
    });

    useImperativeHandle(ref, () => ({
      next: () => controllerRef.current.next(),
      previous: () => controllerRef.current.previous(),
      jumpTo: (i) => controllerRef.current.jumpTo(i),
      toggleFocus: () => controllerRef.current.toggleFocus(),
      closeFocus: () => controllerRef.current.closeFocus(),
      wake: () => controllerRef.current.wake(),
    }));

    useEffect(() => {
      const mount = mountRef.current;
      const badge = cursorBadgeRef.current;
      const n = slides.length;
      if (!mount || n === 0) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        });
      } catch {
        onUnsupportedRef.current();
        return;
      }

      let W = Math.max(1, mount.clientWidth);
      let H = Math.max(1, mount.clientHeight);
      const getDpr = () => Math.min(window.devicePixelRatio || 1, 2);
      let dpr = getDpr();

      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H);
      renderer.setClearColor(0x0d0f14, 1);
      const domEl = renderer.domElement;
      domEl.style.display = 'block';
      domEl.style.width = '100%';
      domEl.style.height = '100%';
      domEl.style.touchAction = 'pan-y';
      domEl.style.userSelect = 'none';
      domEl.setAttribute('aria-hidden', 'true');
      mount.appendChild(domEl);

      const stageScene = new THREE.Scene();
      const stageCam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10);
      stageCam.position.z = 5;

      const rt = new THREE.WebGLRenderTarget(Math.max(1, W * dpr), Math.max(1, H * dpr), {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      });

      const lensScene = new THREE.Scene();
      const lensCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const lensUniforms = {
        uTex: { value: rt.texture },
        uRes: { value: new THREE.Vector2(W * dpr, H * dpr) },
        uCenter: { value: new THREE.Vector2(0.5, 0.52) },
        uSizeX: { value: 0.48 },
        uSizeY: { value: 0.94 },
        uAspect: { value: W / H },
        uZoom: { value: 0.14 },
        uDispersion: { value: 11.5 },
        uGlow: { value: 4.5 },
        uWhiteGlow: { value: 0.22 },
        uNovaSize: { value: 11.0 },
        uBlueRing: { value: 5.4 },
        uRingRadius: { value: 0.49 },
        uRingWidth: { value: 0.013 },
        uShimmer: { value: reducedRef.current ? 0 : 1 },
        uShimmerFreq: { value: 12.0 },
        uShimmerSpeed: { value: 3.2 },
        uShimmerDepth: { value: 0.14 },
        uTime: { value: 0 },
        uRimStart: { value: 0.56 },
        uRimTangential: { value: 0.46 },
        uRimInward: { value: 0.02 },
        uRimFreq1: { value: 2.0 },
        uRimFreq2: { value: 1.0 },
        uBlueColor: { value: new THREE.Color('#1db5e8') },
        uChampagneColor: { value: new THREE.Color('#c8a96a') },
        uRimLine: { value: 1.25 },
        uRimLinePos: { value: 0.487 },
        uRimLineWidth: { value: 0.0028 },
        uRotation: { value: (65 * Math.PI) / 180 },
        uLensStrength: { value: modeRef.current === 'hybrid' ? 1 : 0 },
        uSamples: { value: 16 },
      };

      const lensGeo = new THREE.PlaneGeometry(2, 2);
      const lensMat = new THREE.ShaderMaterial({
        uniforms: lensUniforms,
        vertexShader: LENS_VERTEX,
        fragmentShader: LENS_FRAGMENT,
        depthWrite: false,
        depthTest: false,
      });
      lensScene.add(new THREE.Mesh(lensGeo, lensMat));

      const sharedCardGeo = new THREE.PlaneGeometry(1, 1, 36, 14);
      const texEntries = slides.map((s) => {
        const placeholderTex = new THREE.DataTexture(new Uint8Array([24, 28, 38, 255]), 1, 1);
        placeholderTex.needsUpdate = true;
        const entry = {
          placeholderTex,
          tex: placeholderTex as THREE.Texture,
          loadedTex: null as THREE.Texture | null,
          aspect: 0.8,
          ready: 0,
        };
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (disposed) return;
          const t = new THREE.Texture(img);
          t.minFilter = THREE.LinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.colorSpace = THREE.SRGBColorSpace;
          t.needsUpdate = true;
          entry.loadedTex = t;
          entry.tex = t;
          entry.aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
          entry.ready = 1;
          const slideIndex = slides.indexOf(s);
          const panel = slideIndex >= 0 ? panels[slideIndex] : undefined;
          if (panel) {
            panel.u.uTex.value = t;
            panel.u.uAspect.value = entry.aspect;
            panel.u.uReady.value = 1;
          }
          kick();
        };
        img.src = s.imageSrc;
        return entry;
      });

      const accentColor = new THREE.Color('#c8a96a');
      const panels = slides.map((_, idx) => {
        const cardUniforms = {
          uRes: { value: new THREE.Vector2(W, H) },
          uSize: { value: new THREE.Vector2(240, 300) },
          uX: { value: 0 },
          uY: { value: 0 },
          uScale: { value: 1 },
          uBend: { value: 0.56 },
          uVel: { value: 0 },
          uIntro: { value: 1 },
          uShift: { value: 0 },
          uAspect: { value: texEntries[idx]!.aspect },
          uReady: { value: 0 },
          uHighlight: { value: 0 },
          uAccent: { value: accentColor },
          uTex: { value: texEntries[idx]!.tex },
        };
        const mat = new THREE.ShaderMaterial({
          uniforms: cardUniforms,
          vertexShader: CARD_VERTEX,
          fragmentShader: CARD_FRAGMENT,
          transparent: true,
          depthWrite: false,
          depthTest: false,
        });
        const mesh = new THREE.Mesh(sharedCardGeo, mat);
        mesh.frustumCulled = false;
        stageScene.add(mesh);
        return { mesh, mat, u: cardUniforms };
      });

      let disposed = false;
      let visible = true;
      let raf = 0;
      let lastTime = 0;
      let cw = 260;
      let ch = 328;
      let gap = 36;
      let pos = 0;
      let vel = 0;
      let target = 0;
      let current = 0;
      let intro = reducedRef.current ? 1 : 0;
      let introStart = -1;

      let dragging = false;
      let dragPointerId: number | null = null;
      let dragX = 0;
      let dragPos = 0;
      let dragDist = 0;
      let lastX = 0;
      let lastMoveT = 0;
      let flick = 0;
      let dragType = 'mouse';

      let lensCenterTargetX = 0.5;
      let lensCenterTargetY = 0.52;
      let lensCenterCurrX = 0.5;
      let lensCenterCurrY = 0.52;

      const focusState = {
        active: false,
        focusScale: 1,
        bendMult: 1,
        lensMult: 1,
        drops: new Array(n).fill(0) as number[],
        tl: null as gsap.core.Timeline | null,
      };
      let lensModeLerp = modeRef.current === 'hybrid' ? 1 : 0;

      const panelBoxes: { left: number; right: number; top: number; bottom: number; idx: number; d: number }[] = [];

      if (badge) {
        gsap.set(badge, { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });
      }
      const badgeMoveX = badge ? gsap.quickTo(badge, 'x', { duration: 0.35, ease: 'power3.out' }) : null;
      const badgeMoveY = badge ? gsap.quickTo(badge, 'y', { duration: 0.35, ease: 'power3.out' }) : null;
      let badgeVisible = false;

      function setBadge(show: boolean) {
        if (focusState.active || dragging || reducedRef.current) show = false;
        if (show === badgeVisible) return;
        badgeVisible = show;
        domEl.style.cursor = show ? 'pointer' : dragging ? 'grabbing' : 'grab';
        if (!badge) return;
        gsap.killTweensOf(badge, 'scale,autoAlpha');
        gsap.to(badge, {
          scale: show ? 1 : 0,
          autoAlpha: show ? 1 : 0,
          duration: show ? 0.25 : 0.18,
          ease: show ? 'power3.out' : 'power2.in',
        });
      }

      const resize = (w: number, h: number) => {
        W = Math.max(1, w);
        H = Math.max(1, h);
        dpr = getDpr();
        renderer.setPixelRatio(dpr);
        renderer.setSize(W, H);
        stageCam.left = -W / 2;
        stageCam.right = W / 2;
        stageCam.top = H / 2;
        stageCam.bottom = -H / 2;
        stageCam.updateProjectionMatrix();
        rt.setSize(Math.max(1, Math.round(W * dpr)), Math.max(1, Math.round(H * dpr)));

        [cw, ch] = cardSize(W, H);
        gap = cw * 0.15;

        lensUniforms.uRes.value.set(W * dpr, H * dpr);
        lensUniforms.uAspect.value = W / H;
        lensUniforms.uSizeX.value = W < 640 ? 0.62 : 0.44;
        lensUniforms.uSizeY.value = W < 640 ? 0.78 : 0.88;
        kick();
      };

      const renderScene = (nowMs: number) => {
        const step = cw + gap;
        const speedShrink = reducedRef.current ? 1 : Math.max(0.86, 1 - Math.min(0.14, Math.abs(vel) * 0.015));
        const modeTarget = modeRef.current === 'hybrid' ? 1 : 0;
        lensModeLerp += (modeTarget - lensModeLerp) * 0.12;
        const baseBend = modeRef.current === 'cylinder' ? 0.72 : 0.54;
        const liftY = W < 640 ? H * 0.16 : H * 0.08;

        panelBoxes.length = 0;

        for (let i = 0; i < n; i++) {
          const panel = panels[i]!;
          const d = offsetOf(i, pos, n);
          const x = d * step;
          const offscreenLimit = W * 0.5 + step * 1.65;

          if (Math.abs(x) > offscreenLimit) {
            panel.mesh.visible = false;
            continue;
          }

          panel.mesh.visible = true;
          const isCenter = i === current;
          const dropVal = focusState.drops[i] ?? 0;
          const scale = speedShrink * (isCenter ? focusState.focusScale : 1);
          const yOffset = liftY - dropVal * H * 1.25;

          const order = Math.abs(d);
          const tIntro = Math.max(0, Math.min(1, (intro - order * 0.11) / 0.62));
          const easedIntro = 1 - Math.pow(1 - tIntro, 3);

          const mu = panel.u;
          mu.uRes.value.set(W, H);
          mu.uSize.value.set(cw, ch);
          mu.uX.value = x;
          mu.uY.value = yOffset;
          mu.uScale.value = scale;
          mu.uBend.value = baseBend * focusState.bendMult;
          mu.uVel.value = reducedRef.current ? 0 : Math.max(-1, Math.min(1, vel * 0.12));
          mu.uIntro.value = easedIntro;
          mu.uShift.value = Math.max(-0.045, Math.min(0.045, -d * 0.032));
          mu.uHighlight.value = Math.max(0, 1 - Math.abs(d) * 1.6);

          const screenCx = W * 0.5 + x;
          const screenCy = H * 0.5 - yOffset;
          const bw = cw * scale;
          const bh = ch * scale;
          panelBoxes.push({
            left: screenCx - bw * 0.5,
            right: screenCx + bw * 0.5,
            top: screenCy - bh * 0.5,
            bottom: screenCy + bh * 0.5,
            idx: i,
            d,
          });
        }

        // Smooth lens center follow + shimmer
        lensCenterCurrX += (lensCenterTargetX - lensCenterCurrX) * 0.08;
        lensCenterCurrY += (lensCenterTargetY - lensCenterCurrY) * 0.08;
        lensUniforms.uCenter.value.set(lensCenterCurrX, lensCenterCurrY);
        lensUniforms.uTime.value = nowMs * 0.001;
        lensUniforms.uShimmer.value = reducedRef.current ? 0 : 1;
        lensUniforms.uLensStrength.value = lensModeLerp * focusState.lensMult;

        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(stageScene, stageCam);
        renderer.setRenderTarget(null);
        renderer.render(lensScene, lensCam);
      };

      const openFocus = () => {
        if (focusState.active) return;
        focusState.active = true;
        target = Math.round(pos);
        onFocusRef.current(true);
        setBadge(false);

        if (focusState.tl) focusState.tl.kill();
        if (reducedRef.current) {
          focusState.focusScale = 1.15;
          focusState.bendMult = 0;
          focusState.lensMult = 0;
          for (let i = 0; i < n; i++) {
            focusState.drops[i] = i === current ? 0 : 1;
          }
          kick();
          return;
        }

        const tl = gsap.timeline();
        tl.to(focusState, { focusScale: 1.18, bendMult: 0, lensMult: 0, duration: 0.72, ease: 'power3.out' }, 0);
        for (let i = 0; i < n; i++) {
          if (i === current) continue;
          const dist = Math.abs(offsetOf(i, current, n));
          tl.to(
            focusState.drops,
            { [i]: 1, duration: 0.62, ease: 'power4.out' },
            Math.max(0, (dist - 1) * 0.06),
          );
        }
        focusState.tl = tl;
        kick();
      };

      const closeFocus = () => {
        if (!focusState.active) return;
        onFocusRef.current(false);

        if (focusState.tl) focusState.tl.kill();
        if (reducedRef.current) {
          focusState.active = false;
          focusState.focusScale = 1;
          focusState.bendMult = 1;
          focusState.lensMult = 1;
          focusState.drops.fill(0);
          kick();
          return;
        }

        const tl = gsap.timeline({
          onComplete: () => {
            focusState.active = false;
          },
        });
        tl.to(focusState, { focusScale: 1, bendMult: 1, lensMult: 1, duration: 0.65, ease: 'power3.inOut' }, 0);
        for (let i = 0; i < n; i++) {
          if (i === current) continue;
          const dist = Math.abs(offsetOf(i, current, n));
          tl.to(
            focusState.drops,
            { [i]: 0, duration: 0.56, ease: 'power3.out' },
            Math.max(0, (2.5 - dist) * 0.05),
          );
        }
        focusState.tl = tl;
        kick();
      };

      const frame = (now: number) => {
        raf = 0;
        if (disposed || !visible) return;
        const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
        lastTime = now;

        if (intro < 1) {
          if (introStart < 0) introStart = now;
          intro = Math.min(1, (now - introStart) / 950);
        }

        if (!dragging) {
          if (reducedRef.current) {
            pos = target;
            vel = 0;
          } else {
            [pos, vel] = springStep(pos, vel, target, dt);
          }
        }

        const nextIdx = wrap(Math.round(pos), n);
        if (nextIdx !== current) {
          current = nextIdx;
          onActiveRef.current(nextIdx);
        }

        renderScene(now);

        const continuousLens =
          !reducedRef.current && modeRef.current === 'hybrid' && focusState.lensMult > 0.02;
        const animActive =
          dragging ||
          Math.abs(target - pos) >= 0.0005 ||
          Math.abs(vel) >= 0.001 ||
          intro < 1 ||
          Math.abs(lensModeLerp - (modeRef.current === 'hybrid' ? 1 : 0)) > 0.005 ||
          Boolean(focusState.tl?.isActive()) ||
          continuousLens;

        if (animActive && visible && !document.hidden) {
          raf = requestAnimationFrame(frame);
        } else {
          lastTime = 0;
        }
      };

      function kick() {
        if (!raf && visible && !disposed) {
          raf = requestAnimationFrame(frame);
        }
      }

      controllerRef.current = {
        next: () => {
          if (focusState.active) closeFocus();
          target = Math.round(target) + 1;
          kick();
        },
        previous: () => {
          if (focusState.active) closeFocus();
          target = Math.round(target) - 1;
          kick();
        },
        jumpTo: (idx: number) => {
          if (focusState.active) closeFocus();
          const d = offsetOf(idx, Math.round(pos), n);
          target = Math.round(pos) + d;
          kick();
        },
        toggleFocus: () => {
          if (focusState.active) closeFocus();
          else openFocus();
        },
        closeFocus: () => closeFocus(),
        wake: () => kick(),
      };

      const getHitPanel = (clientX: number, clientY: number) => {
        const rect = domEl.getBoundingClientRect();
        const lx = clientX - rect.left;
        const ly = clientY - rect.top;
        for (const box of panelBoxes) {
          if (lx >= box.left && lx <= box.right && ly >= box.top && ly <= box.bottom) {
            return { box, lx, ly };
          }
        }
        return { box: null, lx, ly };
      };

      const onPointerDown = (e: PointerEvent) => {
        if (focusState.active) return;
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        dragging = true;
        dragPointerId = e.pointerId;
        dragType = e.pointerType || 'mouse';
        dragX = lastX = e.clientX;
        lastMoveT = e.timeStamp;
        dragPos = pos;
        dragDist = 0;
        flick = 0;
        setBadge(false);
        try {
          domEl.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        kick();
      };

      const onPointerMove = (e: PointerEvent) => {
        const { box, lx, ly } = getHitPanel(e.clientX, e.clientY);
        if (e.pointerType === 'mouse') {
          const nx = lx / Math.max(1, W);
          const ny = 1 - ly / Math.max(1, H);
          lensCenterTargetX = 0.5 + (nx - 0.5) * 0.05;
          lensCenterTargetY = 0.52 + (ny - 0.5) * 0.05;
          if (badgeMoveX && badgeMoveY) {
            badgeMoveX(lx);
            badgeMoveY(ly);
          }
          setBadge(box !== null && !dragging && !focusState.active);
          if (modeRef.current === 'hybrid') kick();
        }

        if (!dragging || e.pointerId !== dragPointerId) return;
        const step = cw + gap;
        const dxTotal = e.clientX - dragX;
        dragDist = Math.max(dragDist, Math.abs(dxTotal));
        const dts = Math.max(4, e.timeStamp - lastMoveT) / 1000;
        const instVel = -(e.clientX - lastX) / step / dts;
        flick = flick * 0.6 + instVel * 0.4;
        vel = flick;
        lastX = e.clientX;
        lastMoveT = e.timeStamp;
        pos = dragPos - dxTotal / step;
        kick();
      };

      const onPointerUp = (e: PointerEvent) => {
        if (!dragging || e.pointerId !== dragPointerId) return;
        dragging = false;
        dragPointerId = null;
        try {
          domEl.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        const slop = dragType === 'mouse' ? 6 : 12;
        if (dragDist <= slop) {
          const { box } = getHitPanel(e.clientX, e.clientY);
          if (box) {
            if (box.idx === current) {
              openFocus();
            } else {
              target = Math.round(pos) + box.d;
            }
          }
        } else {
          target = restFor(pos, flick);
          vel = flick;
        }
        setBadge(false);
        kick();
      };

      const onPointerLeave = () => {
        lensCenterTargetX = 0.5;
        lensCenterTargetY = 0.52;
        setBadge(false);
      };

      // Capture only horizontal trackpad gestures; never block vertical page scrolling!
      let wheelAccum = 0;
      let wheelTimeout: number | undefined;
      const onWheel = (e: WheelEvent) => {
        if (focusState.active) return;
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 4) return;
        e.preventDefault();
        wheelAccum += e.deltaX;
        if (Math.abs(wheelAccum) > 70) {
          target = Math.round(target) + (wheelAccum > 0 ? 1 : -1);
          wheelAccum = 0;
          kick();
        }
        window.clearTimeout(wheelTimeout);
        wheelTimeout = window.setTimeout(() => {
          wheelAccum = 0;
        }, 120);
      };

      domEl.addEventListener('pointerdown', onPointerDown);
      domEl.addEventListener('pointermove', onPointerMove);
      domEl.addEventListener('pointerup', onPointerUp);
      domEl.addEventListener('pointercancel', onPointerUp);
      domEl.addEventListener('pointerleave', onPointerLeave);
      domEl.addEventListener('wheel', onWheel, { passive: false });

      const ro = new ResizeObserver((entries) => {
        const cr = entries[0]?.contentRect;
        if (cr) resize(cr.width, cr.height);
      });
      ro.observe(mount);

      const io = new IntersectionObserver((entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) kick();
      });
      io.observe(mount);

      const onVisibility = () => {
        if (!document.hidden && visible) kick();
      };
      document.addEventListener('visibilitychange', onVisibility);

      kick();

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        window.clearTimeout(wheelTimeout);
        ro.disconnect();
        io.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
        domEl.removeEventListener('pointerdown', onPointerDown);
        domEl.removeEventListener('pointermove', onPointerMove);
        domEl.removeEventListener('pointerup', onPointerUp);
        domEl.removeEventListener('pointercancel', onPointerUp);
        domEl.removeEventListener('pointerleave', onPointerLeave);
        domEl.removeEventListener('wheel', onWheel);
        if (focusState.tl) focusState.tl.kill();
        if (badge) gsap.killTweensOf(badge);
        sharedCardGeo.dispose();
        lensGeo.dispose();
        lensMat.dispose();
        rt.dispose();
        panels.forEach((p) => p.mat.dispose());
        texEntries.forEach((entry) => {
          entry.placeholderTex.dispose();
          entry.loadedTex?.dispose();
        });
        renderer.dispose();
        if (domEl.parentNode) domEl.parentNode.removeChild(domEl);
      };
    }, [slides]);

    // Kick render when mode or reducedMotion changes without rebuilding WebGL context
    useEffect(() => {
      if (reducedMotion) {
        onFocusRef.current(false);
      }
      controllerRef.current.wake();
    }, [mode, reducedMotion]);

    return (
      <div ref={mountRef} className="relative h-full w-full overflow-hidden">
        <div
          ref={cursorBadgeRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-20 rounded-full border border-champagne/60 bg-obsidian/85 px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] text-champagne-soft uppercase backdrop-blur-md"
        >
          Focus Lens
        </div>
      </div>
    );
  },
);

export default OpticalCylinderCanvas;
