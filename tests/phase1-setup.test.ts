import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();

describe('Phase 1 setup: tokens, fonts, brand manifest, and build output', () => {
  it('defines DESIGN.md and brand tokens with light, dark, and --ll-tile-edge-strong', () => {
    const designMd = fs.readFileSync(path.join(root, 'DESIGN.md'), 'utf8');
    expect(designMd).toContain('#17153B');
    expect(designMd).toContain('#3346E8');
    expect(designMd).toContain('#8F89CF');

    const srcTokens = fs.readFileSync(path.join(root, 'src/styles/tokens.css'), 'utf8');
    const brandTokens = fs.readFileSync(path.join(root, 'brand/tokens.css'), 'utf8');
    expect(srcTokens).toContain('--ll-primary: #3346E8');
    expect(srcTokens).toContain('--ll-tile-edge-strong: #8F89CF');
    expect(srcTokens).toContain(':root[data-theme="dark"]');
    expect(srcTokens).toContain('--ll-surface: #0F0E26');
    expect(brandTokens).toContain('--ll-tile-edge-strong: #8F89CF');
  });

  it('ships self-hosted Latin-only font files in dist/_astro and PWA artifacts in dist', () => {
    const distDir = path.join(root, 'dist');
    expect(fs.existsSync(path.join(distDir, 'index.html'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'five-letter/index.html'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'finder/index.html'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'more/index.html'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'manifest.webmanifest'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'sw.js'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, 'sitemap-index.xml'))).toBe(true);

    const astroAssets = fs.readdirSync(path.join(distDir, '_astro'));
    const woff2Files = astroAssets.filter((f) => f.endsWith('.woff2'));
    expect(woff2Files.length).toBe(2);
    expect(woff2Files.some((f) => f.includes('unbounded-latin'))).toBe(true);
    expect(woff2Files.some((f) => f.includes('lexend-latin'))).toBe(true);
    expect(woff2Files.some((f) => f.includes('cyrillic') || f.includes('vietnamese'))).toBe(false);

    const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
    expect(manifest.name).toBe('LetterLoupe');
    expect(manifest.short_name).toBe('LetterLoupe');
    expect(manifest.theme_color).toBe('#3346E8');
    expect(manifest.icons.some((i: { sizes: string; purpose?: string }) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i: { sizes: string; purpose?: string }) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);

    const headers = fs.readFileSync(path.join(distDir, '_headers'), 'utf8');
    expect(headers).toContain('/manifest.webmanifest');
    expect(headers).toContain('Content-Type: application/manifest+json');
  });
});
