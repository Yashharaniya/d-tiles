import { Suspense, lazy, useEffect, useMemo } from 'react';
import logoLightWebp from './assets/logo-light.webp';
import founderShowroomWebp from './assets/founder-showroom.webp';
import { LIFESTYLE_ASSETS } from './assets/lifestyleAssets';
import { HERO_POSTER_LANDSCAPE, RENDER_POSTER_MAP } from './assets/renderAssets';

import { useReducedMotion } from './motion/useReducedMotion';
import { useLenisGsap } from './motion/useLenisGsap';
import { detectRuntimeGpuTier } from './utils/gpuTier';
import { parseRenderParams } from './utils/renderMode';
import { useStudioStore } from './store/useStudioStore';
import { Preloader } from './components/Preloader';
import { ScrollProgress } from './components/ScrollProgress';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { SignatureSliderSection } from './components/SignatureSliderSection';
import { Marquee } from './components/Marquee';
import { TileStudioSection } from './components/TileStudioSection';
import { CollectionsSection } from './components/CollectionsSection';
import { OpticalCylinderSection } from './components/OpticalCylinderSection';
import { LayTheFloorSection } from './components/LayTheFloorSection';
import { MaterialAlchemySection } from './components/MaterialAlchemySection';
import { SanitarywareSection } from './components/SanitarywareSection';
import { SpatialLookbookSection } from './components/SpatialLookbookSection';
import { AboutLeadershipSection } from './components/AboutLeadershipSection';
import { ContactSection } from './components/ContactSection';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';

const RenderScene = lazy(() => import('./three/RenderScene'));

interface AppProps {
  posterMap?: Record<string, string>;
  heroPosterSrc?: string;
}

export function App({ posterMap, heroPosterSrc }: AppProps) {
  const renderParams = useMemo(() => parseRenderParams(), []);
  const reducedMotion = useReducedMotion();
  const setReducedMotion = useStudioStore((s) => s.setReducedMotion);
  const setGpuTier = useStudioStore((s) => s.setGpuTier);

  useEffect(() => {
    setReducedMotion(reducedMotion);
  }, [reducedMotion, setReducedMotion]);

  useEffect(() => {
    if (renderParams.active) return;
    let cancelled = false;
    detectRuntimeGpuTier().then((tier) => {
      if (!cancelled) setGpuTier(tier);
    });
    return () => {
      cancelled = true;
    };
  }, [renderParams.active, setGpuTier]);

  useLenisGsap(!renderParams.active);

  // Hidden headless render-to-photo mode used by scripts/render-posters.mjs
  if (renderParams.active) {
    return (
      <Suspense fallback={<div className="h-screen w-screen bg-obsidian" />}>
        <RenderScene params={renderParams} />
      </Suspense>
    );
  }

  return (
    <div className="relative min-h-screen bg-obsidian text-chalk">
      <a
        href="#studio"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:rounded-full focus:bg-cobalt focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to 3D Tile Studio
      </a>

      <Preloader />
      <ScrollProgress />
      <CustomCursor />

      <Navbar logoLightSrc={logoLightWebp} />

      <main>
        <HeroSection heroPosterSrc={heroPosterSrc ?? posterMap?.['hero-landscape'] ?? HERO_POSTER_LANDSCAPE} />
        <SignatureSliderSection />
        <Marquee />
        <TileStudioSection posterMap={posterMap ?? RENDER_POSTER_MAP} />
        <OpticalCylinderSection />
        <CollectionsSection posterMap={posterMap ?? RENDER_POSTER_MAP} />
        <LayTheFloorSection />
        <MaterialAlchemySection />
        <SanitarywareSection lifestyleImages={LIFESTYLE_ASSETS} />
        <SpatialLookbookSection />
        <AboutLeadershipSection founderImageSrc={founderShowroomWebp} />
        <ContactSection />
      </main>

      <Footer logoLightSrc={logoLightWebp} />
      <FloatingWhatsApp />
    </div>
  );
}
