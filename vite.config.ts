import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          'three-core': ['three'],
          'r3f-vendor': ['@react-three/fiber', '@react-three/drei', 'maath'],
          'motion-vendor': [
            'gsap',
            'gsap/ScrollTrigger',
            'gsap/CustomEase',
            'gsap/SplitText',
            'gsap/Flip',
            'gsap/Draggable',
            'gsap/InertiaPlugin',
            'gsap/DrawSVGPlugin',
            '@gsap/react',
            'lenis',
          ],
          'postprocessing-vendor': ['@react-three/postprocessing', 'postprocessing'],
        },
      },
    },
  },
});
