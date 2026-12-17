import { describe, expect, it } from 'vitest';
import { getAllPatternDataset } from '../src/lib/word-engine/patterns';

const FORBIDDEN_TRADEMARKS = /\b(wordle|scrabble|spelling bee|words with friends)\b/i;

describe('Phase 5 pattern dataset', () => {
  it('generates 444 pattern pages of 3-8 letters with >=10 words and unique metadata', async () => {
    const dataset = await getAllPatternDataset();

    expect(dataset.pages.length).toBe(444);
    expect(dataset.lengthHubs.length).toBe(6);

    const titles = new Set<string>();
    const descriptions = new Set<string>();

    for (const hub of dataset.lengthHubs) {
      expect(titles.has(hub.title)).toBe(false);
      expect(descriptions.has(hub.description)).toBe(false);
      titles.add(hub.title);
      descriptions.add(hub.description);
    }

    for (const page of dataset.pages) {
      expect(page.totalWords).toBeGreaterThanOrEqual(10);
      expect(page.secondLetterGroups.length).toBeGreaterThan(0);
      const renderedCount = page.secondLetterGroups.reduce(
        (sum, grp) => sum + grp.words.length,
        0
      );
      expect(renderedCount).toBe(page.totalWords);

      expect(titles.has(page.title)).toBe(false);
      expect(descriptions.has(page.description)).toBe(false);
      titles.add(page.title);
      descriptions.add(page.description);

      expect(page.faqs.length).toBe(3);
      for (const faq of page.faqs) {
        expect(faq.question.length).toBeGreaterThan(10);
        expect(faq.answer.length).toBeGreaterThan(20);
        expect(FORBIDDEN_TRADEMARKS.test(faq.question)).toBe(false);
        expect(FORBIDDEN_TRADEMARKS.test(faq.answer)).toBe(false);
      }

      expect(FORBIDDEN_TRADEMARKS.test(page.title)).toBe(false);
      expect(FORBIDDEN_TRADEMARKS.test(page.description)).toBe(false);
    }
  });

  it('builds exact counts and copy for 5-letter words starting with A', async () => {
    const dataset = await getAllPatternDataset();
    const page = dataset.pagesByKey.get('5:starting-with:A');
    expect(page).toBeDefined();
    expect(page?.totalWords).toBe(497);
    expect(page?.h1).toBe('5-letter words starting with A');
    expect(page?.title).toBe('5-Letter Words Starting With A (497 Words) | LetterLoupe');
    expect(page?.leadSentence).toBe('There are 497 five-letter words starting with A.');
    expect(page?.finderHref).toBe('/finder/?length=5&starts=A');
  });
});
