import path from 'node:path';
import { WORD_DATA_VERSION } from '../seo/sitemap-lastmod';
import { getAllPatternDataset } from './patterns';
import { loadAllWordBucketsSyncDir } from './node-loader';

export interface LengthStatsRow {
  length: number;
  count: number;
  pctOfTotal: string;
  topFirstLetter: string;
  topFirstLetters: string[];
  topFirstCount: number;
  topLastLetter: string;
  topLastLetters: string[];
  topLastCount: number;
}

export interface FiveLetterShareRow {
  letter: string;
  count: number;
  pctOfFiveLetter: string;
  containingHref: string | null;
}

export interface EnableWordStats {
  computedDateIso: string;
  computedDateFormatted: string;
  totalWords: number;
  lengthRows: LengthStatsRow[];
  fiveLetterTotal: number;
  fiveLetterTopFirstLetters: string[];
  fiveLetterTopFirstCount: number;
  fiveLetterTopLastLetters: string[];
  fiveLetterTopLastCount: number;
  fiveLetterMostCommonLetter: FiveLetterShareRow;
  fiveLetterShares: FiveLetterShareRow[];
  qWithoutUWords: string[];
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const statsCache = new Map<string, Promise<EnableWordStats>>();

function topLettersFromCounts(counts: Map<string, number>): { letters: string[]; count: number } {
  let bestLetters: string[] = [];
  let bestCount = -1;
  for (const [ch, count] of counts.entries()) {
    if (count > bestCount) {
      bestLetters = [ch];
      bestCount = count;
    } else if (count === bestCount) {
      bestLetters.push(ch);
    }
  }
  bestLetters.sort();
  return { letters: bestLetters, count: Math.max(bestCount, 0) };
}

export function getEnableWordStats(
  wordsDir = path.resolve(process.cwd(), 'public/words')
): Promise<EnableWordStats> {
  const existing = statsCache.get(wordsDir);
  if (existing) return existing;

  const promise = (async (): Promise<EnableWordStats> => {
    const buckets = await loadAllWordBucketsSyncDir(wordsDir);
    const dataset = await getAllPatternDataset(wordsDir);

    const computedDateIso = WORD_DATA_VERSION;
    const computedDateFormatted = new Date(`${WORD_DATA_VERSION}T00:00:00Z`).toLocaleDateString(
      'en-US',
      {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }
    );

    const lengths = Array.from(buckets.keys()).sort((a, b) => a - b);
    let totalWords = 0;
    for (const len of lengths) {
      totalWords += buckets.get(len)!.words.length;
    }

    const qWithoutUWords: string[] = [];
    const lengthRows: LengthStatsRow[] = [];

    for (const len of lengths) {
      const words = buckets.get(len)!.words;
      const byFirst = new Map<string, number>();
      const byLast = new Map<string, number>();

      for (let i = 0; i < words.length; i++) {
        const w = words[i]!;
        byFirst.set(w[0]!, (byFirst.get(w[0]!) ?? 0) + 1);
        byLast.set(w[w.length - 1]!, (byLast.get(w[w.length - 1]!) ?? 0) + 1);
        if (w.includes('Q') && !w.includes('U')) {
          qWithoutUWords.push(w);
        }
      }

      const topFirst = topLettersFromCounts(byFirst);
      const topLast = topLettersFromCounts(byLast);
      const pct = (words.length / totalWords) * 100;

      lengthRows.push({
        length: len,
        count: words.length,
        pctOfTotal: pct >= 1 ? pct.toFixed(1) : pct.toFixed(2),
        topFirstLetter: topFirst.letters.join(', '),
        topFirstLetters: topFirst.letters,
        topFirstCount: topFirst.count,
        topLastLetter: topLast.letters.join(', '),
        topLastLetters: topLast.letters,
        topLastCount: topLast.count,
      });
    }

    qWithoutUWords.sort((a, b) => a.length - b.length || a.localeCompare(b));

    const fiveRow = lengthRows.find((r) => r.length === 5);
    const fiveWords = buckets.get(5)?.words ?? [];
    const fiveLetterTotal = fiveWords.length;
    const fiveLetterCounts = new Map<string, number>();
    for (const letter of ALPHABET) fiveLetterCounts.set(letter, 0);

    for (let i = 0; i < fiveWords.length; i++) {
      const w = fiveWords[i]!;
      const seen = new Set<string>();
      for (let j = 0; j < w.length; j++) {
        seen.add(w[j]!);
      }
      for (const ch of seen) {
        fiveLetterCounts.set(ch, (fiveLetterCounts.get(ch) ?? 0) + 1);
      }
    }

    const fiveLetterShares: FiveLetterShareRow[] = ALPHABET.map((letter) => {
      const count = fiveLetterCounts.get(letter) ?? 0;
      const pct = fiveLetterTotal > 0 ? (count / fiveLetterTotal) * 100 : 0;
      const pageMatch = dataset.pagesByKey.get(`5:containing:${letter}`);
      return {
        letter,
        count,
        pctOfFiveLetter: pct >= 1 ? pct.toFixed(1) : pct.toFixed(2),
        containingHref: pageMatch ? pageMatch.url : null,
      };
    });

    const fiveLetterMostCommonLetter = fiveLetterShares.reduce((best, cur) =>
      cur.count > best.count ? cur : best
    );

    return {
      computedDateIso,
      computedDateFormatted,
      totalWords,
      lengthRows,
      fiveLetterTotal,
      fiveLetterTopFirstLetters: fiveRow?.topFirstLetters ?? [],
      fiveLetterTopFirstCount: fiveRow?.topFirstCount ?? 0,
      fiveLetterTopLastLetters: fiveRow?.topLastLetters ?? [],
      fiveLetterTopLastCount: fiveRow?.topLastCount ?? 0,
      fiveLetterMostCommonLetter,
      fiveLetterShares,
      qWithoutUWords,
    };
  })();

  statsCache.set(wordsDir, promise);
  return promise;
}
