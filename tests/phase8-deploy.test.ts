import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('Phase 8 Netlify configuration and deployment readiness', () => {
  it('defines netlify.toml with build settings, immutable caches, and security headers', () => {
    const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
    expect(toml).toContain('command = "npm run build"');
    expect(toml).toContain('publish = "dist"');
    expect(toml).toContain('NODE_VERSION = "22"');

    // Immutable caches
    expect(toml).toContain('for = "/_astro/*"');
    expect(toml).toContain('for = "/words/*.txt"');
    expect(toml).toContain('Cache-Control = "public, max-age=31536000, immutable"');
    expect(toml).toContain('for = "/sw.js"');
    expect(toml).toContain('Cache-Control = "public, max-age=0, must-revalidate"');

    // Security headers
    expect(toml).toContain('X-Content-Type-Options = "nosniff"');
    expect(toml).toContain('X-Frame-Options = "DENY"');
    expect(toml).toContain('Referrer-Policy = "strict-origin-when-cross-origin"');
    expect(toml).toContain('Permissions-Policy = "camera=(), microphone=(), geolocation=()"');
    expect(toml).toContain('Content-Security-Policy =');
    expect(toml).toContain('Strict-Transport-Security =');
  });

  it('commits required dictionary source files cleanly with no secrets or tracking scripts', () => {
    expect(fs.existsSync(path.join(ROOT, 'data', 'enable1.txt'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'data', 'enable1-ranks.txt'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, '.env'))).toBe(false);

    const distHome = fs.readFileSync(path.join(ROOT, 'dist', 'index.html'), 'utf8');
    expect(distHome).not.toMatch(/googletagmanager|googlesyndication|gtag\(/i);
  });
});
