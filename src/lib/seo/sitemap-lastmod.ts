import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const WORD_DATA_VERSION = '2026-12-17';
export const WORD_DATA_VERSION_ISO = `${WORD_DATA_VERSION}T00:00:00.000Z`;
const WORD_DATA_VERSION_MS = Date.parse(WORD_DATA_VERSION_ISO);

const ROOT = process.cwd();
const fileTimestampCache = new Map<string, number>();

function isPathDirtyInGit(relPath: string): boolean {
  try {
    const out = execFileSync('git', ['status', '--porcelain', '--', relPath], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out.length > 0;
  } catch {
    return false;
  }
}

function getFileModifiedMs(relPath: string): number {
  const cached = fileTimestampCache.get(relPath);
  if (cached !== undefined) return cached;

  const absPath = path.join(ROOT, relPath);
  let ts = 0;

  if (!isPathDirtyInGit(relPath)) {
    try {
      const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', relPath], {
        cwd: ROOT,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      if (iso) {
        const parsed = Date.parse(iso);
        if (!Number.isNaN(parsed)) ts = parsed;
      }
    } catch {
      // Fall back to filesystem mtime below
    }
  }

  if (ts === 0 && fs.existsSync(absPath)) {
    ts = fs.statSync(absPath).mtimeMs;
  }

  if (ts === 0) {
    ts = WORD_DATA_VERSION_MS;
  }

  fileTimestampCache.set(relPath, ts);
  return ts;
}

function isWordDataRoute(pathname: string): boolean {
  return pathname === '/word-stats/' || pathname === '/words/' || pathname.startsWith('/words/');
}

function resolveRouteDependencies(pathname: string): string[] {
  if (pathname === '/') {
    return [
      'src/pages/index.astro',
      'src/components/tools/UnscrambleTool.tsx',
      'src/components/hero/HeroLensIsland.tsx',
    ];
  }
  if (pathname === '/five-letter/') {
    return ['src/pages/five-letter.astro', 'src/components/tools/FiveLetterTool.tsx'];
  }
  if (pathname === '/finder/') {
    return ['src/pages/finder.astro', 'src/components/tools/FinderTool.tsx'];
  }
  if (pathname === '/anagram/') {
    return ['src/pages/anagram.astro', 'src/components/tools/UnscrambleTool.tsx'];
  }
  if (pathname === '/word-checker/') {
    return ['src/pages/word-checker.astro', 'src/components/tools/WordCheckerTool.tsx'];
  }
  if (pathname === '/about/') return ['src/pages/about.astro'];
  if (pathname === '/contact/') {
    return ['src/pages/contact.astro', 'src/components/tools/ContactForm.tsx'];
  }
  if (pathname === '/privacy/') return ['src/pages/privacy.astro'];
  if (pathname === '/terms/') return ['src/pages/terms.astro'];
  return ['src/layouts/BaseLayout.astro'];
}

/**
 * Returns the ISO timestamp for a sitemap URL:
 * - Word-list and Word stats pages use WORD_DATA_VERSION (2026-12-17).
 * - Other pages use the last git commit date of their source files (never build time).
 */
export function getLastModIsoForUrl(rawUrl: string): string {
  const pathname = new URL(rawUrl).pathname;
  if (isWordDataRoute(pathname)) {
    return WORD_DATA_VERSION_ISO;
  }

  const deps = resolveRouteDependencies(pathname);
  let latest = 0;
  for (const dep of deps) {
    const ts = getFileModifiedMs(dep);
    if (ts > latest) latest = ts;
  }
  return new Date(latest > 0 ? latest : WORD_DATA_VERSION_MS).toISOString();
}
