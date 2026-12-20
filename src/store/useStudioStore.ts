import { create } from 'zustand';
import {
  type CameraPresetId,
  type CollectionCategoryId,
  type FinishId,
  type LightingId,
  type SizeId,
  type TilePresetId,
  type ViewMode,
} from '../data/catalog';
import { type MotionTier } from '../motion/tokens';

interface StudioState {
  selectedPreset: TilePresetId;
  selectedFinish: FinishId;
  selectedSize: SizeId;
  viewMode: ViewMode;
  lighting: LightingId;
  cameraPreset: CameraPresetId;
  cameraRequestNonce: number;
  resetNonce: number;
  sweepNonce: number;
  zoomCommand: { delta: number; nonce: number };
  activeCategory: CollectionCategoryId;
  activeSection: string;
  gpuTier: MotionTier;
  reducedMotion: boolean;
  /** Transient scroll values written by ScrollTrigger — read via getState() inside useFrame. */
  scrollProgress: number;
  heroScrollProgress: number;
  floorScrollProgress: number;
  scrollVelocity: number;
  /** Shared-element handoff pulse when jumping from Hero or Collections into Studio. */
  studioHandoffNonce: number;
  isDraggingCanvas: boolean;
  preloaderDone: boolean;

  // Actions
  setPreset: (preset: TilePresetId) => void;
  setFinish: (finish: FinishId) => void;
  setSize: (size: SizeId) => void;
  setViewMode: (mode: ViewMode) => void;
  setLighting: (lighting: LightingId) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  requestResetView: () => void;
  triggerSweep: () => void;
  requestZoom: (delta: number) => void;
  setActiveCategory: (category: CollectionCategoryId) => void;
  setActiveSection: (section: string) => void;
  setGpuTier: (tier: MotionTier) => void;
  setReducedMotion: (reduced: boolean) => void;
  setScrollMetrics: (progress: number, velocity: number) => void;
  setHeroScrollProgress: (progress: number) => void;
  setFloorScrollProgress: (progress: number) => void;
  inspectInStudio: (preset: TilePresetId, finish?: FinishId, size?: SizeId) => void;
  setDraggingCanvas: (dragging: boolean) => void;
  setPreloaderDone: (done: boolean) => void;
}

export const useStudioStore = create<StudioState>((set) => ({
  selectedPreset: 'statuario',
  selectedFinish: 'gloss',
  selectedSize: '800x1600',
  viewMode: 'slab',
  lighting: 'warm',
  cameraPreset: 'overview',
  cameraRequestNonce: 0,
  resetNonce: 0,
  sweepNonce: 0,
  zoomCommand: { delta: 0, nonce: 0 },
  activeCategory: 'all',
  activeSection: 'home',
  gpuTier: 2,
  reducedMotion: false,
  scrollProgress: 0,
  heroScrollProgress: 0,
  floorScrollProgress: 0,
  scrollVelocity: 0,
  studioHandoffNonce: 0,
  isDraggingCanvas: false,
  preloaderDone: false,

  setPreset: (selectedPreset) => set({ selectedPreset }),
  setFinish: (selectedFinish) =>
    set((state) => ({ selectedFinish, sweepNonce: state.sweepNonce + 1 })),
  setSize: (selectedSize) => set({ selectedSize }),
  setViewMode: (viewMode) => set({ viewMode }),
  setLighting: (lighting) => set({ lighting }),
  setCameraPreset: (cameraPreset) =>
    set((state) => ({
      cameraPreset,
      cameraRequestNonce: state.cameraRequestNonce + 1,
      sweepNonce: cameraPreset === 'macro' ? state.sweepNonce + 1 : state.sweepNonce,
    })),
  requestResetView: () =>
    set((state) => ({
      cameraPreset: 'overview',
      resetNonce: state.resetNonce + 1,
      cameraRequestNonce: state.cameraRequestNonce + 1,
    })),
  triggerSweep: () => set((state) => ({ sweepNonce: state.sweepNonce + 1 })),
  requestZoom: (delta) =>
    set((state) => ({
      zoomCommand: { delta, nonce: state.zoomCommand.nonce + 1 },
    })),
  setActiveCategory: (activeCategory) => set({ activeCategory }),
  setActiveSection: (activeSection) => set({ activeSection }),
  setGpuTier: (gpuTier) => set({ gpuTier }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setScrollMetrics: (scrollProgress, scrollVelocity) =>
    set({ scrollProgress, scrollVelocity }),
  setHeroScrollProgress: (heroScrollProgress) => set({ heroScrollProgress }),
  setFloorScrollProgress: (floorScrollProgress) => set({ floorScrollProgress }),
  inspectInStudio: (selectedPreset, finish, size) =>
    set((state) => ({
      selectedPreset,
      ...(finish ? { selectedFinish: finish } : {}),
      ...(size ? { selectedSize: size } : {}),
      viewMode: 'slab',
      cameraPreset: 'overview',
      cameraRequestNonce: state.cameraRequestNonce + 1,
      sweepNonce: state.sweepNonce + 1,
      studioHandoffNonce: state.studioHandoffNonce + 1,
    })),
  setDraggingCanvas: (isDraggingCanvas) => set({ isDraggingCanvas }),
  setPreloaderDone: (preloaderDone) => set({ preloaderDone }),
}));
