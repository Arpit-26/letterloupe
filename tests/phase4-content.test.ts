import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getEnableWordStats } from '../src/lib/word-engine/stats';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

function countVisibleWords(htmlSnippet: string): number {
  const plain = htmlSnippet
    .replace(/<[^>]+>/g, ' ')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&ndash;|&mdash;/g, ' ');
  return plain
    .trim()
    .split(/\s+/)
    .filter((tok) => /[A-Za-z0-9]/.test(tok)).length;
}

describe('Phase 4 editorial tool guides, pattern FAQ wording, h3 headings, and /word-stats/', () => {
  it('renders 250-400 words of tool guides with FAQPage schema on each tool page', () => {
    const toolPages = [
      'index.html',
      'five-letter/index.html',
      'finder/index.html',
      'anagram/index.html',
      'word-checker/index.html',
    ];

    for (const rel of toolPages) {
      const html = fs.readFileSync(path.join(DIST_DIR, rel), 'utf8');
      const guideMatch = html.match(
        /<section[^>]*data-tool-guide="[^"]+"[\s\S]*?<\/section>/
      );
      expect(guideMatch, `${rel} missing data-tool-guide section`).toBeTruthy();

      const words = countVisibleWords(guideMatch![0]);
      expect(words, `${rel} guide word count (${words})`).toBeGreaterThanOrEqual(250);
      expect(words, `${rel} guide word count (${words})`).toBeLessThanOrEqual(400);
      expect(html).toContain('"@type":"FAQPage"');
    }

    const homeHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    expect(homeHtml).toContain('237 words');
    expect(homeHtml).toContain('9 seven-letter words');

    const fiveLetterHtml = fs.readFileSync(path.join(DIST_DIR, 'five-letter/index.html'), 'utf8');
    expect(fiveLetterHtml).toContain('TRIAL, BROAD, ARROW');
  });

  it('uses "The most common last letter is" FAQ copy and h3 headings for Second letter groups', () => {
    const patternHtml = fs.readFileSync(
      path.join(DIST_DIR, 'words/5-letter/starting-with-a/index.html'),
      'utf8'
    );
    expect(patternHtml).toMatch(/The most common last letter is [A-Z] \(\d+ words\)\./);
    expect(patternHtml).not.toContain('Most of these words end in');

    expect(patternHtml).toMatch(/<h3[^>]*>Second letter [A-Z]<\/h3>/);
    expect(patternHtml).not.toMatch(/<h2[^>]*>Second letter [A-Z]<\/h2>/);
  });

  it('builds /word-stats/ with dated ENABLE metrics and links it from footer, About, and llms.txt', async () => {
    const stats = await getEnableWordStats();
    expect(stats.totalWords).toBe(172823);
    expect(stats.fiveLetterTotal).toBe(8636);
    expect(stats.fiveLetterShares.length).toBe(26);
    expect(stats.qWithoutUWords.length).toBeGreaterThan(20);
    expect(stats.qWithoutUWords).toContain('QAT');

    const threeLetterRow = stats.lengthRows.find((r) => r.length === 3);
    expect(threeLetterRow?.topLastLetters).toEqual(['E', 'T']);
    expect(threeLetterRow?.topLastCount).toBe(84);

    const statsHtml = fs.readFileSync(path.join(DIST_DIR, 'word-stats/index.html'), 'utf8');
    expect(statsHtml).toContain('172,823');
    expect(statsHtml).toContain('8,636');
    expect(statsHtml).toContain('E, T');
    expect(statsHtml).toContain('<time datetime="');
    expect(statsHtml).toContain('/word-stats.csv');
    expect(statsHtml).toContain('/words/ranks.txt');
    expect(statsHtml).toContain('Cite this page:');
    expect(statsHtml).toContain('"@type":"Dataset"');
    expect(statsHtml).toContain(`Words with Q but no U (${stats.qWithoutUWords.length})`);
    expect(statsHtml).toContain('QAT');

    const homeHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    const aboutHtml = fs.readFileSync(path.join(DIST_DIR, 'about/index.html'), 'utf8');
    const llmsTxt = fs.readFileSync(path.join(DIST_DIR, 'llms.txt'), 'utf8');

    expect(homeHtml).toContain('href="/word-stats/"');
    expect(aboutHtml).toContain('href="/word-stats/"');
    expect(llmsTxt).toContain('/word-stats/');
  }, 15_000);
});
