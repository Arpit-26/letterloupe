import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  AVAILABLE_WORD_LENGTHS,
  sanitizePattern,
  sanitizeRackInput,
  type HelperCell,
  type WordMeta,
} from '../src/lib/word-engine';
import { createNodeWordEngine } from '../src/lib/word-engine/node-loader';

const root = process.cwd();
const engine = createNodeWordEngine(path.join(root, 'public/words'));

function makeGuess(word: string, states: Array<'right' | 'wrong' | 'miss'>): HelperCell[] {
  return word.split('').map((letter, idx) => ({ letter, state: states[idx] }));
}

describe('Phase 2 word engine and ENABLE data artifacts', () => {
  beforeAll(async () => {
    await engine.ensureLengths([...AVAILABLE_WORD_LENGTHS]);
  });

  it('generates compact per-length files and CC BY-SA 4.0 rank files under public/words/', () => {
    const wordsDir = path.join(root, 'public/words');
    const meta: WordMeta = JSON.parse(fs.readFileSync(path.join(wordsDir, 'meta.json'), 'utf8'));
    expect(meta.totalWords).toBe(172823);
    expect(meta.lengths).toEqual([...AVAILABLE_WORD_LENGTHS]);

    const license = fs.readFileSync(path.join(wordsDir, 'LICENSE-RANKS.txt'), 'utf8');
    expect(license).toContain('CC BY-SA 4.0');
    expect(license).toContain('wordfreq');

    expect(fs.existsSync(path.join(wordsDir, 'ranks.txt'))).toBe(true);
    for (const len of AVAILABLE_WORD_LENGTHS) {
      expect(fs.existsSync(path.join(wordsDir, `${len}.txt`))).toBe(true);
    }
  });

  it('unscrambles RETAINS into 237 words of 3-7 letters (9, 28, 72, 76, 52 by length)', async () => {
    const res = await engine.handleRequest({ type: 'unscramble', input: 'retains' });
    expect(res.type).toBe('unscramble');
    if (res.type !== 'unscramble') return;

    expect(res.data.input).toBe('RETAINS');
    expect(res.data.total).toBe(237);

    const counts = Object.fromEntries(res.data.groups.map((g) => [g.length, g.words.length]));
    expect(counts).toEqual({
      7: 9,
      6: 28,
      5: 72,
      4: 76,
      3: 52,
    });
    expect(res.data.groups[0].words[0]).toBe('RETAINS');
    expect(res.data.durationMs).toBeLessThan(100);
  });

  it('finds 497 five-letter words starting with A', async () => {
    const res = await engine.handleRequest({
      type: 'pattern',
      options: { length: 5, startsWith: 'a', sort: 'az' },
    });
    expect(res.type).toBe('pattern');
    if (res.type !== 'pattern') return;

    expect(res.data.total).toBe(497);
    expect(res.data.words[0]).toBe('AAHED');
    expect(res.data.words).toContain('ABOUT');
    expect(res.data.durationMs).toBeLessThan(100);
  });

  it('filters CRANE with R green, A yellow, and C, N, E grey to 38 words starting with ARBOR, ARDOR, ARGAL', async () => {
    const guesses = [makeGuess('CRANE', ['miss', 'right', 'wrong', 'miss', 'miss'])];

    const azRes = await engine.handleRequest({
      type: 'five-letter',
      guesses,
      sort: 'az',
    });
    expect(azRes.type).toBe('five-letter');
    if (azRes.type !== 'five-letter') return;

    expect(azRes.data.total).toBe(38);
    expect(azRes.data.words.slice(0, 3)).toEqual(['ARBOR', 'ARDOR', 'ARGAL']);
    expect(azRes.data.durationMs).toBeLessThan(100);

    const commonRes = await engine.handleRequest({
      type: 'five-letter',
      guesses,
      sort: 'common',
    });
    expect(commonRes.type).toBe('five-letter');
    if (commonRes.type !== 'five-letter') return;

    expect(commonRes.data.total).toBe(38);
    expect(commonRes.data.words.slice(0, 3)).toEqual(['TRIAL', 'BROAD', 'ARROW']);
  });

  it('handles repeated letters accurately in the 5-letter helper', async () => {
    // SPEED with E(2) wrong and E(3) miss -> exactly one E, and not at pos 2 or 3.
    const res1 = await engine.handleRequest({
      type: 'five-letter',
      guesses: [makeGuess('SPEED', ['miss', 'miss', 'wrong', 'miss', 'miss'])],
    });
    expect(res1.type).toBe('five-letter');
    if (res1.type !== 'five-letter') return;

    expect(res1.data.total).toBeGreaterThan(0);
    for (const w of res1.data.words) {
      const eCount = w.split('').filter((c) => c === 'E').length;
      expect(eCount).toBe(1);
      expect(w[2]).not.toBe('E');
      expect(w[3]).not.toBe('E');
      expect(w).not.toMatch(/[SPD]/);
    }

    // EERIE with E(0) right, E(1) wrong, E(4) miss -> exactly two Es, starts with E, no E at pos 1 or 4.
    const res2 = await engine.handleRequest({
      type: 'five-letter',
      guesses: [makeGuess('EERIE', ['right', 'wrong', 'miss', 'miss', 'miss'])],
    });
    expect(res2.type).toBe('five-letter');
    if (res2.type !== 'five-letter') return;

    expect(res2.data.total).toBeGreaterThan(0);
    for (const w of res2.data.words) {
      const eCount = w.split('').filter((c) => c === 'E').length;
      expect(eCount).toBe(2);
      expect(w[0]).toBe('E');
      expect(w[1]).not.toBe('E');
      expect(w[4]).not.toBe('E');
      expect(w).not.toMatch(/[RI]/);
    }
  });

  it('supports up to 2 blank wildcards, sanitization, exact anagrams, patterns, and word checks in < 100ms', async () => {
    expect(sanitizeRackInput('re!tai?n?s?12345678')).toBe('RETAI?N?S');
    expect(sanitizeRackInput('a?b?c?d')).toBe('A?B?CD');
    expect(sanitizeRackInput('abcdefghijklmnopqrst')).toBe('ABCDEFGHIJKLMNO');
    expect(sanitizePattern('_r?n_')).toBe('_R_N_');

    // One blank
    const oneBlank = await engine.handleRequest({
      type: 'unscramble',
      input: 'RETAIN?',
      options: { minLength: 7, maxLength: 7 },
    });
    expect(oneBlank.type).toBe('unscramble');
    if (oneBlank.type !== 'unscramble') return;
    expect(oneBlank.data.groups[0].words).toContain('TRAINER');
    expect(oneBlank.data.groups[0].words).toContain('CERTAIN');
    expect(oneBlank.data.durationMs).toBeLessThan(100);

    // Two blanks across full 3-7 range
    const twoBlanks = await engine.handleRequest({
      type: 'unscramble',
      input: 'RETAI??',
    });
    expect(twoBlanks.type).toBe('unscramble');
    if (twoBlanks.type !== 'unscramble') return;
    expect(twoBlanks.data.total).toBeGreaterThan(237);
    expect(twoBlanks.data.durationMs).toBeLessThan(100);

    // Positional pattern _R_N_
    const pat = await engine.handleRequest({
      type: 'pattern',
      options: { pattern: '_R_N_' },
    });
    expect(pat.type).toBe('pattern');
    if (pat.type !== 'pattern') return;
    expect(pat.data.words).toContain('CRANE');
    expect(pat.data.words).toContain('BRING');
    expect(pat.data.words.every((w) => w.length === 5 && w[1] === 'R' && w[3] === 'N')).toBe(true);
    expect(pat.data.durationMs).toBeLessThan(100);

    // Exact anagrams
    const ana = await engine.handleRequest({ type: 'anagram', input: 'RETAINS' });
    expect(ana.type).toBe('anagram');
    if (ana.type !== 'anagram') return;
    expect(ana.data.total).toBe(9);
    expect(ana.data.durationMs).toBeLessThan(100);

    // Valid-word check
    const okWord = await engine.handleRequest({ type: 'validate', word: 'retinas' });
    expect(okWord.type).toBe('validate');
    if (okWord.type !== 'validate') return;
    expect(okWord.data.valid).toBe(true);
    expect(okWord.data.rank).toBeGreaterThan(0);

    const badWord = await engine.handleRequest({ type: 'validate', word: 'XYZZZ' });
    expect(badWord.type).toBe('validate');
    if (badWord.type !== 'validate') return;
    expect(badWord.data.valid).toBe(false);
    expect(badWord.data.rank).toBe(0);
  });
});
