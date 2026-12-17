import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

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

  fileTimestampCache.set(relPath, ts);
  return ts;
}

function resolveRouteDependencies(pathname: string): string[] {
  if (pathname === '/') {
    return [
      'src/pages/index.astro',
      'src/components/tools/UnscrambleTool.tsx',
      'src/components/hero/HeroLensIsland.tsx',
      'data/enable1.txt',
      'data/enable1-ranks.txt',
    ];
  }
  if (pathname === '/five-letter/') {
    return [
      'src/pages/five-letter.astro',
      'src/components/tools/FiveLetterTool.tsx',
      'data/enable1.txt',
      'data/enable1-ranks.txt',
    ];
  }
  if (pathname === '/finder/') {
    return [
      'src/pages/finder.astro',
      'src/components/tools/FinderTool.tsx',
      'data/enable1.txt',
      'data/enable1-ranks.txt',
    ];
  }
  if (pathname === '/anagram/') {
    return [
      'src/pages/anagram.astro',
      'src/components/tools/UnscrambleTool.tsx',
      'data/enable1.txt',
      'data/enable1-ranks.txt',
    ];
  }
  if (pathname === '/word-checker/') {
    return [
      'src/pages/word-checker.astro',
      'src/components/tools/WordCheckerTool.tsx',
      'data/enable1.txt',
    ];
  }
  if (pathname === '/more/') {
    return ['src/pages/more.astro', 'src/components/tools/InstallAppCard.tsx'];
  }
  if (pathname === '/about/') return ['src/pages/about.astro'];
  if (pathname === '/contact/') return ['src/pages/contact.astro'];
  if (pathname === '/privacy/') return ['src/pages/privacy.astro'];
  if (pathname === '/terms/') return ['src/pages/terms.astro'];
  if (pathname === '/word-stats/') {
    return ['src/pages/word-stats.astro', 'data/enable1.txt'];
  }
  if (pathname === '/words/') {
    return [
      'src/pages/words/index.astro',
      'src/lib/word-engine/patterns.ts',
      'data/enable1.txt',
      'data/enable1-ranks.txt',
    ];
  }
  if (/^\/words\/\d+-letter\/$/.test(pathname)) {
    return [
      'src/pages/words/[length]-letter/index.astro',
      'src/lib/word-engine/patterns.ts',
      'data/enable1.txt',
      'data/enable1-ranks.txt',
    ];
  }
  if (pathname.startsWith('/words/')) {
    return [
      'src/pages/words/[length]-letter/[pattern].astro',
      'src/lib/word-engine/patterns.ts',
      'data/enable1.txt',
      'data/enable1-ranks.txt',
    ];
  }
  return ['src/layouts/BaseLayout.astro'];
}

/**
 * Returns the ISO timestamp of the newest source/content dependency for a sitemap URL.
 */
export function getLastModIsoForUrl(rawUrl: string): string {
  const pathname = new URL(rawUrl).pathname;
  const deps = resolveRouteDependencies(pathname);
  let latest = 0;
  for (const dep of deps) {
    const ts = getFileModifiedMs(dep);
    if (ts > latest) latest = ts;
  }
  return new Date(latest > 0 ? latest : Date.now()).toISOString();
}
