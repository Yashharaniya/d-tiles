import { createElement, useImperativeHandle } from 'react';
import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Stub ResizeObserver for JSDOM
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;

// Stub IntersectionObserver for JSDOM
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
globalThis.IntersectionObserver =
  IntersectionObserverStub as unknown as typeof IntersectionObserver;

// Default matchMedia stub (tests can override per-case)
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

// Stub scrollIntoView / scrollBy in jsdom
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollBy = vi.fn();
}

// Mock WebGL lazy canvases in JSDOM DOM tests so unit tests never require a GPU
vi.mock('../three/HeroCanvas', () => ({
  default: () => createElement('div', { 'data-testid': 'mock-hero-canvas' }, 'Mock Hero 3D Canvas'),
}));
vi.mock('../three/StudioCanvas', () => ({
  default: () =>
    createElement('div', { 'data-testid': 'mock-studio-canvas' }, 'Mock Studio 3D Canvas'),
}));
vi.mock('../three/LayTheFloorCanvas', () => ({
  default: () =>
    createElement('div', { 'data-testid': 'mock-floor-canvas' }, 'Mock Floor 3D Canvas'),
}));
vi.mock('../three/OpticalCylinderCanvas', () => {
  function MockOpticalCylinderCanvas({
    ref,
    onActiveChange,
    onFocusChange,
  }: {
    ref?: React.Ref<unknown>;
    onActiveChange?: (i: number) => void;
    onFocusChange?: (f: boolean) => void;
  }) {
    useImperativeHandle(ref, () => ({
      next: () => onActiveChange?.(1),
      previous: () => onActiveChange?.(0),
      jumpTo: (i: number) => onActiveChange?.(i),
      toggleFocus: () => onFocusChange?.(true),
      closeFocus: () => onFocusChange?.(false),
      wake: () => {},
    }));
    return createElement(
      'div',
      { 'data-testid': 'mock-optical-canvas' },
      'Mock Optical Cylinder Canvas',
    );
  }
  return { default: MockOpticalCylinderCanvas };
});
