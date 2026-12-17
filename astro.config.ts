import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { AstroPWAIntegration } from '@vite-pwa/astro';
import { loadEnv, type Plugin } from 'vite';
import { getSiteUrl, SITE_NAME } from './src/lib/site';
import { getLastModIsoForUrl } from './src/lib/seo/sitemap-lastmod';
import { buildAdsTxtLine } from './src/lib/ads';
import { buildCloudflareHeadersFile } from './src/lib/security/headers';

const loadedEnv = loadEnv(process.env.NODE_ENV || 'production', process.cwd(), 'PUBLIC_');
for (const key of [
  'PUBLIC_SITE_URL',
  'PUBLIC_FORM_ENDPOINT',
  'PUBLIC_FORM_ACCESS_KEY',
  'PUBLIC_ADS_ENABLED',
  'PUBLIC_ADSENSE_CLIENT',
] as const) {
  if (loadedEnv[key] && !process.env[key]) {
    process.env[key] = loadedEnv[key];
  }
}

const SITE = getSiteUrl();

const brandManifest = JSON.parse(
  fs.readFileSync(new URL('./brand/manifest.webmanifest', import.meta.url), 'utf8')
);

function manifestContentTypePlugin(): Plugin {
  const applyHeader = (
    middlewares: { use: (fn: (req: { url?: string }, res: { setHeader: (k: string, v: string) => void }, next: () => void) => void) => void }
  ) => {
    middlewares.use((req, res, next) => {
      if (req.url && req.url.split('?')[0] === '/manifest.webmanifest') {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      }
      next();
    });
  };
  return {
    name: 'letterloupe-manifest-mime',
    configureServer(server) {
      applyHeader(server.middlewares);
    },
    configurePreviewServer(server) {
      applyHeader(server.middlewares);
    },
  };
}

export default defineConfig({
  site: SITE,
  output: 'static',
  prefetch: false,
  integrations: [
    {
      name: 'letterloupe-build-env-check',
      hooks: {
        'astro:build:start': ({ logger }) => {
          const formEndpoint = (process.env.PUBLIC_FORM_ENDPOINT || '').trim();
          if (!formEndpoint) {
            logger.warn(
              'PUBLIC_FORM_ENDPOINT is empty; /contact/ form is rendered disabled.'
            );
          }
          const adsTxtPath = new URL('./public/ads.txt', import.meta.url);
          const adClient = (process.env.PUBLIC_ADSENSE_CLIENT || '').trim();
          const adsTxtLine = buildAdsTxtLine(adClient);
          if (adsTxtLine) {
            fs.writeFileSync(adsTxtPath, adsTxtLine, 'utf8');
          } else if (fs.existsSync(adsTxtPath)) {
            fs.unlinkSync(adsTxtPath);
          }
        },
        'astro:build:done': ({ dir }) => {
          const formEndpoint = (process.env.PUBLIC_FORM_ENDPOINT || '').trim();
          fs.writeFileSync(
            new URL('_headers', dir),
            buildCloudflareHeadersFile(formEndpoint),
            'utf8'
          );
        },
      },
    },
    react(),
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/og/'),
      serialize(item) {
        item.lastmod = getLastModIsoForUrl(item.url);
        return item;
      },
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
      manifest: {
        ...brandManifest,
        name: SITE_NAME,
        short_name: SITE_NAME,
        id: `${SITE}/`,
      },
      generateSW: {
        cacheId: 'letterloupe',
        globPatterns: [
          'index.html',
          'five-letter/index.html',
          'finder/index.html',
          'anagram/index.html',
          'word-checker/index.html',
          '_astro/*.{css,woff2,js}',
          'favicon.svg',
          'favicon-32.png',
          'icons/*.png',
          'manifest.webmanifest',
        ],
        globIgnores: [
          '**/HeroLensCanvas*.js',
          '**/words/**',
          '**/og/**',
          '**/404.html',
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/words/') && url.pathname.endsWith('.txt'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'letterloupe-word-files',
              expiration: {
                maxEntries: 64,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/words/') && !url.pathname.endsWith('.txt'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'letterloupe-pattern-pages',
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
    plugins: [tailwindcss(), manifestContentTypePlugin()],
  },
});
