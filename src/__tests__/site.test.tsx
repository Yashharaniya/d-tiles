import { act, render, screen, fireEvent } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { siteConfig, buildWhatsAppUrl, buildMailtoUrl } from '../config/siteConfig';
import { TILE_PRESETS, FINISH_SPECS, SIZE_SPECS } from '../data/catalog';
import {
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASES,
  MOTION_STAGGER,
  getMotionScale,
  scaleDuration,
} from '../motion/tokens';
import { useReducedMotion } from '../motion/useReducedMotion';
import { useStudioStore } from '../store/useStudioStore';
import { TileStudioSection } from '../components/TileStudioSection';
import { CollectionsSection } from '../components/CollectionsSection';
import { SignatureSliderSection } from '../components/SignatureSliderSection';
import { MaterialAlchemySection } from '../components/MaterialAlchemySection';
import { OpticalCylinderSection } from '../components/OpticalCylinderSection';
import { SpatialLookbookSection } from '../components/SpatialLookbookSection';
import { WebGLErrorBoundary } from '../three/WebGLErrorBoundary';

describe('siteConfig verified facts', () => {
  it('preserves exact phone, email spelling, and Morbi address verbatim', () => {
    expect(siteConfig.phoneDisplay).toBe('+91 93279 53965');
    expect(siteConfig.telHref).toBe('tel:+919327953965');
    // Critical spelling check — never auto-correct dtilesanitry
    expect(siteConfig.email).toBe('dtilesanitry@gmail.com');
    expect(siteConfig.mailtoHref).toBe('mailto:dtilesanitry@gmail.com');
    expect(siteConfig.address.full).toBe(
      'F-9, Dhyey Complex, Near Pipli Village, Jetpar Road, Morbi - 363642 (Gujarat)',
    );
    expect(siteConfig.canonicalUrl).toBe('https://d-tile.in/');
  });

  it('uses only verified Instagram URL from cutomerdata/IG.txt (or null)', () => {
    if (siteConfig.instagramUrl !== null) {
      expect(siteConfig.instagramUrl).toBe('https://www.instagram.com/d_tile_');
    } else {
      expect(siteConfig.instagramUrl).toBeNull();
    }
  });

  it('defaults leadership to official printed visiting card', () => {
    expect(siteConfig.leadership.name).toBe('Dhruvin Patel');
    expect(siteConfig.leadership.role).toBe('Managing Director');
  });
});

describe('WhatsApp & mailto enquiry URL builders', () => {
  it('encodes selected collection, finish, and size cleanly', () => {
    const url = buildWhatsAppUrl({
      collectionName: 'Statuario Royal Marble',
      finishName: 'High-Gloss Glazed',
      sizeLabel: '800 × 1600 mm',
      viewModeLabel: '3×3 Floor Grid',
      name: 'Aarav',
    });
    expect(url.startsWith('https://wa.me/919327953965?text=')).toBe(true);
    const decoded = decodeURIComponent(url);
    expect(decoded).toContain('Statuario Royal Marble');
    expect(decoded).toContain('High-Gloss Glazed');
    expect(decoded).toContain('800 × 1600 mm');
    expect(decoded).toContain('3×3 Floor Grid');
    expect(decoded).toContain('Aarav');
  });

  it('builds mailto link targeting exact dtilesanitry@gmail.com spelling', () => {
    const url = buildMailtoUrl({ collectionName: 'Nero Marquina Gold', sizeLabel: '600 × 1200 mm' });
    expect(url.startsWith('mailto:dtilesanitry@gmail.com?subject=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('Nero Marquina Gold');
  });
});

describe('motion tokens & reduced motion hook', () => {
  it('exports coherent motion design tokens and tier scaling', () => {
    expect(MOTION_DURATIONS.hero).toBeGreaterThan(MOTION_DURATIONS.reveal);
    expect(MOTION_EASES.slabSettleBezier).toBe('0.16, 1, 0.3, 1');
    expect(MOTION_STAGGER.gridTiles).toBe(0.04);
    expect(MOTION_DISTANCES.magneticPullPx).toBe(8);

    expect(getMotionScale(3, false)).toBe(1);
    expect(getMotionScale(2, false)).toBe(1);
    expect(getMotionScale(1, false)).toBe(0.7);
    expect(getMotionScale(0, false)).toBe(0.7);
    expect(getMotionScale(3, true)).toBe(0);
    expect(scaleDuration(0.9, 0)).toBe(0);
    expect(scaleDuration(1.0, 0.7)).toBe(0.7);
  });

  it('returns true when matchMedia reports prefers-reduced-motion: reduce', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: q.includes('reduce'),
      media: q,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);

    window.matchMedia = originalMatchMedia;
  });
});

describe('TileStudioSection & CollectionsSection interactivity', () => {
  beforeEach(() => {
    useStudioStore.setState({
      selectedPreset: 'statuario',
      selectedFinish: 'gloss',
      selectedSize: '800x1600',
      viewMode: 'slab',
      lighting: 'warm',
      activeCategory: 'all',
      reducedMotion: true,
    });
  });

  it('updates Zustand store & WhatsApp quote href when controls change', async () => {
    await act(async () => {
      render(<TileStudioSection />);
    });

    fireEvent.click(screen.getByRole('radio', { name: /Nero Gold/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Matte/i }));
    fireEvent.click(screen.getByRole('radio', { name: /1200×2400/i }));
    fireEvent.click(screen.getByRole('button', { name: /3×3 Grid/i }));

    expect(useStudioStore.getState().selectedPreset).toBe('nero-marquina');
    expect(useStudioStore.getState().selectedFinish).toBe('matte');
    expect(useStudioStore.getState().selectedSize).toBe('1200x2400');
    expect(useStudioStore.getState().viewMode).toBe('grid');

    const quoteLink = screen.getByRole('link', { name: /Request Quote on WhatsApp/i });
    const decoded = decodeURIComponent(quoteLink.getAttribute('href') ?? '');
    expect(decoded).toContain('Nero Marquina Gold');
    expect(decoded).toContain(FINISH_SPECS.matte.name);
    expect(decoded).toContain(SIZE_SPECS['1200x2400'].label);
  });

  it('filters collections cleanly by category', () => {
    render(<CollectionsSection />);
    expect(screen.getAllByRole('button', { name: /Inspect in 3D/i }).length).toBe(TILE_PRESETS.length);

    fireEvent.click(screen.getByRole('tab', { name: /Elevation & Wall/i }));
    expect(useStudioStore.getState().activeCategory).toBe('wall');
    expect(screen.getAllByRole('button', { name: /Inspect in 3D/i }).length).toBe(1);
    expect(screen.getByText('Fluted Linear Wall Relief')).toBeInTheDocument();
  });

  it('switches slides and preloads 3D Studio preset in SignatureSliderSection', () => {
    render(<SignatureSliderSection />);
    fireEvent.click(screen.getByRole('tab', { name: '02' }));
    expect(screen.getByText('Nero Marquina')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Inspect Surface in 3D/i }));
    expect(useStudioStore.getState().selectedPreset).toBe('nero-marquina');
  });

  it('switches porcelain anatomy layers and updates slider position in MaterialAlchemySection', () => {
    render(<MaterialAlchemySection />);
    fireEvent.click(screen.getByRole('tab', { name: '03' }));
    expect(screen.getByRole('heading', { name: 'Dense Vitrified Porcelain Body' })).toBeInTheDocument();

    const slider = screen.getByRole('slider', { name: /warm daylight versus cool architectural twilight/i });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(Number(slider.getAttribute('aria-valuenow'))).toBeGreaterThan(52);
  });

  it('pairs a SpatialLookbookSection space mood into 3D Studio', () => {
    render(<SpatialLookbookSection />);
    const buttons = screen.getAllByRole('button', { name: /Pair in 3D Studio/i });
    expect(buttons.length).toBe(4);
    fireEvent.click(buttons[2]!);
    expect(useStudioStore.getState().selectedPreset).toBe('travertine');
  });

  it('switches optical mode, jumps slides, toggles focus, and inspects in 3D Studio', async () => {
    await act(async () => {
      render(<OpticalCylinderSection />);
    });

    const cylRadio = screen.getByRole('radio', { name: /Pure 3D Cylinder/i });
    fireEvent.click(cylRadio);
    expect(cylRadio).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Next surface in optical cylinder/i }));
    expect(screen.getByRole('tab', { name: /Obsidian Vein Relief/i })).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('tab', { name: /Linear Fluted Wall/i }));
    expect(screen.getByRole('tab', { name: /Linear Fluted Wall/i })).toHaveAttribute('aria-selected', 'true');

    const focusBtn = screen.getByRole('button', { name: /Optical Focus/i });
    fireEvent.click(focusBtn);
    expect(screen.getByRole('button', { name: /Close Focus/i })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: /Optical Focus/i })).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: /Inspect in 3D Studio/i }));
    expect(useStudioStore.getState().selectedPreset).toBe('fluted-relief');
    expect(useStudioStore.getState().selectedFinish).toBe('matte');
  });
});

describe('WebGLErrorBoundary fallback', () => {
  it('renders graceful fallback UI when a child throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = () => {
      throw new Error('Simulated WebGL context failure');
    };

    render(
      <WebGLErrorBoundary fallback={<div>Static Surface Poster Fallback</div>}>
        <Broken />
      </WebGLErrorBoundary>,
    );

    expect(screen.getByText('Static Surface Poster Fallback')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry 3D View/i })).toBeInTheDocument();
    spy.mockRestore();
  });
});
