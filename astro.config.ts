import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { AstroPWAIntegration } from '@vite-pwa/astro';

const brandManifest = JSON.parse(
  fs.readFileSync(new URL('./brand/manifest.webmanifest', import.meta.url), 'utf8')
);

export default defineConfig({
  site: 'https://letterlens.netlify.app',
  output: 'static',
  prefetch: false,
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/og/'),
      chunks: {
        tools: (item) => {
          if (!item.url.includes('/words/')) return item;
        },
        patterns: (item) => {
          if (item.url.includes('/words/')) return item;
        },
      },
    }),
    AstroPWAIntegration({
      registerType: 'autoUpdate',
      manifestFilename: 'manifest.webmanifest',
      manifest: brandManifest,
      generateSW: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}', 'words/*.txt'],
        globIgnores: [
          '**/words/*-letter/**',
          '**/og/**',
          '**/HeroLensCanvas*.js',
          '**/404.html',
          'words/ranks.txt',
          'words/LICENSE-RANKS.txt',
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/words/') && !url.pathname.endsWith('.txt'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'letterlens-pattern-pages',
            },
          },
        ],
      },
      experimental: {
        directoryAndTrailingSlashHandler: true,
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
