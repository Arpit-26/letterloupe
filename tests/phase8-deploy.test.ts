import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('Phase 7 Cloudflare deployment configuration and readiness', () => {
  it('replaces netlify.toml with Cloudflare _headers, .node-version, wrangler.jsonc, and DEPLOY.md', () => {
    expect(fs.existsSync(path.join(ROOT, 'netlify.toml'))).toBe(false);

    const nodeVersion = fs.readFileSync(path.join(ROOT, '.node-version'), 'utf8').trim();
    expect(nodeVersion).toMatch(/^22\./);

    const wrangler = JSON.parse(fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8')) as {
      name: string;
      assets?: { directory?: string; not_found_handling?: string };
      build?: { command?: string };
    };
    expect(wrangler.name).toBe('letterloupe');
    expect(wrangler.assets?.directory).toBe('./dist');
    expect(wrangler.assets?.not_found_handling).toBe('404-page');
    expect(wrangler.build?.command).toBe('npm run build');

    const publicHeaders = fs.readFileSync(path.join(ROOT, 'public', '_headers'), 'utf8');
    const distHeaders = fs.readFileSync(path.join(ROOT, 'dist', '_headers'), 'utf8');
    for (const headers of [publicHeaders, distHeaders]) {
      expect(headers).toContain('/manifest.webmanifest');
      expect(headers).toContain('Content-Type: application/manifest+json');
      expect(headers).toContain('/_astro/*');
      expect(headers).toContain('/words/*.txt');
      expect(headers).toContain('/words/meta.json');
      expect(headers).toContain('/og/*.png');
      expect(headers).toContain('Cache-Control: public, max-age=31536000, immutable');
      expect(headers).toContain('/sw.js');
      expect(headers).toContain('Cache-Control: public, max-age=0, must-revalidate');
      expect(headers).toContain('X-Content-Type-Options: nosniff');
      expect(headers).toContain('X-Frame-Options: DENY');
      expect(headers).toContain('Referrer-Policy: strict-origin-when-cross-origin');
      expect(headers).toContain('Permissions-Policy: camera=(), microphone=(), geolocation=()');
      expect(headers).toContain('Strict-Transport-Security: max-age=31536000; includeSubDomains');
      expect(headers).not.toContain('preload');
      expect(headers).toContain("Content-Security-Policy: object-src 'none'; base-uri 'self'; form-action 'self' https://formsubmit.co; frame-ancestors 'none'");
      expect(headers).not.toContain('default-src');
      expect(headers).not.toContain('script-src');
    }

    const deployMd = fs.readFileSync(path.join(ROOT, 'DEPLOY.md'), 'utf8');
    expect(deployMd).toContain('PUBLIC_SITE_URL');
    expect(deployMd).toContain('PUBLIC_FORM_ENDPOINT');
    expect(deployMd).toContain('PUBLIC_FORM_ACCESS_KEY');
    expect(deployMd).toContain('PUBLIC_ADS_ENABLED');
    expect(deployMd).toContain('PUBLIC_ADSENSE_CLIENT');
    expect(deployMd).toContain('PUBLIC_AD_SLOT_HOME');
    expect(deployMd).toContain('PUBLIC_AD_SLOT_RESULTS');
    expect(deployMd).toContain('PUBLIC_AD_SLOT_LIST');
    expect(deployMd).toContain('/* https://letterloupe.pages.dev/:splat 301!');
    expect(deployMd).toContain('letterloupe.com');
  });

  it('commits required dictionary source files cleanly with no secrets or tracking scripts', () => {
    expect(fs.existsSync(path.join(ROOT, 'data', 'enable1.txt'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'data', 'enable1-ranks.txt'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, '.env'))).toBe(false);

    const distHome = fs.readFileSync(path.join(ROOT, 'dist', 'index.html'), 'utf8');
    expect(distHome).not.toMatch(/googletagmanager|gtag\(/i);
  });
});
