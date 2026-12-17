import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getAllPatternDataset } from '../src/lib/word-engine/patterns';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

describe('Phase 3 lighter SW precache and 1,000-word pattern truncation', () => {
  it('precaches only the shell and 5 tool HTML routes, and caches words/*.txt at runtime CacheFirst', () => {
    const sw = fs.readFileSync(path.join(DIST_DIR, 'sw.js'), 'utf8');
    expect(sw).not.toMatch(/words\/\d+\.txt/);
    expect(sw).not.toContain('HeroLensCanvas');
    expect(sw).toContain('index.html');
    expect(sw).toContain('five-letter/index.html');
    expect(sw).toContain('finder/index.html');
    expect(sw).toContain('anagram/index.html');
    expect(sw).toContain('word-checker/index.html');
    expect(sw).not.toContain('about/index.html');
    expect(sw).toContain('letterloupe-word-files');
    expect(sw).toContain('endsWith(`.txt`)');
    const cfg = fs.readFileSync(path.join(process.cwd(), 'astro.config.ts'), 'utf8');
    expect(cfg).toContain("handler: 'CacheFirst'");
  });

  it('caps HTML to 1,000 most common words on >2,000-word lists while preserving exact full counts and FAQs', async () => {
    const dataset = await getAllPatternDataset();
    const bigPage = dataset.pagesByKey.get('8:containing:E');
    expect(bigPage).toBeDefined();
    expect(bigPage!.totalWords).toBeGreaterThan(2000);
    expect(bigPage!.isTruncatedList).toBe(true);
    expect(bigPage!.initialHtmlWordCount).toBe(1000);

    const html = fs.readFileSync(
      path.join(DIST_DIR, 'words/8-letter/containing-e/index.html'),
      'utf8'
    );
    expect(html).toContain(
      `There are ${bigPage!.totalWords.toLocaleString('en-US')} eight-letter words containing E.`
    );
    expect(html).toContain(`Show all ${bigPage!.totalWords.toLocaleString('en-US')} words`);

    const azSectionMatch = html.match(/<div data-az-view[\s\S]*?<button type="button" data-load-all-words/);
    expect(azSectionMatch).toBeTruthy();
    const buttonCount = (azSectionMatch![0].match(/<button type="button"/g) ?? []).length - 1;
    expect(buttonCount).toBe(1000);
  });
});
