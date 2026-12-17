import path from 'node:path';
import { loadAllWordBucketsSyncDir } from './node-loader';
import type { LengthBucket, WordBuckets } from './types';

export const PATTERN_LENGTHS = [3, 4, 5, 6, 7, 8] as const;
export type PatternLength = (typeof PATTERN_LENGTHS)[number];

export const PATTERN_KINDS = ['starting-with', 'ending-in', 'containing'] as const;
export type PatternKind = (typeof PATTERN_KINDS)[number];

export const MIN_PATTERN_WORDS = 10;
export const TRUNCATED_LIST_THRESHOLD = 2000;
export const INITIAL_HTML_WORD_LIMIT = 1000;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const LENGTH_WORDS: Record<PatternLength, string> = {
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
};

const KIND_META: Record<
  PatternKind,
  {
    phraseLower: string;
    phraseTitle: string;
    finderParam: 'starts' | 'ends' | 'contains';
  }
> = {
  'starting-with': {
    phraseLower: 'starting with',
    phraseTitle: 'Starting With',
    finderParam: 'starts',
  },
  'ending-in': {
    phraseLower: 'ending in',
    phraseTitle: 'Ending In',
    finderParam: 'ends',
  },
  containing: {
    phraseLower: 'containing',
    phraseTitle: 'Containing',
    finderParam: 'contains',
  },
};

export interface PatternWordItem {
  word: string;
  commonPos: number | null;
}

export interface SecondLetterGroup {
  letter: string;
  words: PatternWordItem[];
}

export interface PatternFaq {
  question: string;
  answer: string;
}

export interface AzNavItem {
  letter: string;
  count: number;
  href: string | null;
  isCurrent: boolean;
}

export interface RelatedPatternLink {
  label: string;
  href: string;
  count: number;
}

export interface PatternPageData {
  key: string;
  length: PatternLength;
  lengthWord: string;
  kind: PatternKind;
  letter: string;
  slug: string;
  url: string;
  finderHref: string;
  h1: string;
  title: string;
  description: string;
  leadSentence: string;
  contextSentence: string;
  totalWords: number;
  totalInLength: number;
  pctOfLength: string;
  topCommonWords: string[];
  isTruncatedList: boolean;
  initialHtmlWordCount: number;
  initialSecondLetterGroups: SecondLetterGroup[];
  secondLetterGroups: SecondLetterGroup[];
  azGrid: AzNavItem[];
  relatedPatterns: RelatedPatternLink[];
  faqs: PatternFaq[];
}

export interface LengthHubCategory {
  kind: PatternKind;
  heading: string;
  items: Array<{
    letter: string;
    count: number;
    href: string | null;
  }>;
}

export interface PatternLengthHubData {
  length: PatternLength;
  lengthWord: string;
  url: string;
  title: string;
  description: string;
  h1: string;
  totalInLength: number;
  pageCount: number;
  categories: LengthHubCategory[];
}

export interface PatternDataset {
  pages: PatternPageData[];
  pagesByKey: Map<string, PatternPageData>;
  lengthHubs: PatternLengthHubData[];
  totalWordsAcrossLengths: number;
}

export function makePatternKey(length: number, kind: PatternKind, letter: string): string {
  return `${length}:${kind}:${letter.toUpperCase()}`;
}

export function makePatternSlug(kind: PatternKind, letter: string): string {
  return `${kind}-${letter.toLowerCase()}`;
}

export function makePatternUrl(length: number, kind: PatternKind, letter: string): string {
  return `/words/${length}-letter/${makePatternSlug(kind, letter)}/`;
}

function matchesPattern(word: string, kind: PatternKind, letter: string): boolean {
  if (kind === 'starting-with') return word.startsWith(letter);
  if (kind === 'ending-in') return word.endsWith(letter);
  return word.includes(letter);
}

function formatList(words: string[]): string {
  if (words.length === 0) return '';
  if (words.length === 1) return words[0]!;
  if (words.length === 2) return `${words[0]} and ${words[1]}`;
  return `${words.slice(0, -1).join(', ')}, and ${words[words.length - 1]}`;
}

interface RawMatch {
  length: PatternLength;
  kind: PatternKind;
  letter: string;
  bucket: LengthBucket;
  matchedIndices: number[];
}

function groupWordsBySecondLetter(
  words: string[],
  commonRankByWord: Map<string, number>,
  fallbackLetter: string
): SecondLetterGroup[] {
  const bySecond = new Map<string, string[]>();
  for (const w of words) {
    const second = w[1] ?? fallbackLetter;
    let group = bySecond.get(second);
    if (!group) {
      group = [];
      bySecond.set(second, group);
    }
    group.push(w);
  }
  return Array.from(bySecond.keys())
    .sort()
    .map((sec) => {
      const list = bySecond.get(sec)!.slice().sort();
      return {
        letter: sec,
        words: list.map((word) => ({
          word,
          commonPos: commonRankByWord.get(word) ?? null,
        })),
      };
    });
}

function buildPatternPage(raw: RawMatch, lookup: Map<string, RawMatch>): PatternPageData {
  const { length, kind, letter, bucket, matchedIndices } = raw;
  const meta = KIND_META[kind];
  const lengthWord = LENGTH_WORDS[length];
  const totalWords = matchedIndices.length;
  const totalInLength = bucket.words.length;
  const pctNum = (totalWords / totalInLength) * 100;
  const pctOfLength = pctNum >= 1 ? pctNum.toFixed(1) : pctNum.toFixed(2);

  // `matchedIndices` arrives in bucket order (most common first, then A-Z unranked).
  const commonRankByWord = new Map<string, number>();
  const matchedWords: string[] = [];
  for (let pos = 0; pos < matchedIndices.length; pos++) {
    const idx = matchedIndices[pos]!;
    const word = bucket.words[idx]!;
    matchedWords.push(word);
    if ((bucket.ranks[idx] ?? 0) > 0) {
      commonRankByWord.set(word, pos);
    }
  }

  const topCommonWords = matchedWords.slice(0, Math.min(12, matchedWords.length));

  // Track first/last/second distributions across ALL matched words for FAQs & stats.
  const bySecond = new Map<string, string[]>();
  const byFirst = new Map<string, number>();
  const byLast = new Map<string, number>();

  for (const w of matchedWords) {
    const second = w[1] ?? letter;
    let group = bySecond.get(second);
    if (!group) {
      group = [];
      bySecond.set(second, group);
    }
    group.push(w);

    const first = w[0]!;
    byFirst.set(first, (byFirst.get(first) ?? 0) + 1);
    const last = w[w.length - 1]!;
    byLast.set(last, (byLast.get(last) ?? 0) + 1);
  }

  const secondLetterGroups = groupWordsBySecondLetter(matchedWords, commonRankByWord, letter);
  const isTruncatedList = totalWords > TRUNCATED_LIST_THRESHOLD;
  const initialHtmlWordCount = isTruncatedList
    ? Math.min(INITIAL_HTML_WORD_LIMIT, totalWords)
    : totalWords;
  const initialSecondLetterGroups = isTruncatedList
    ? groupWordsBySecondLetter(matchedWords.slice(0, initialHtmlWordCount), commonRankByWord, letter)
    : secondLetterGroups;

  // Compute statistics for dynamic, unique FAQs and meta descriptions.
  const secondRanking = Array.from(bySecond.entries())
    .map(([ch, arr]) => ({ letter: ch, count: arr.length, words: arr }))
    .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter));

  const topSecond = secondRanking[0]!;
  const secondRunnerUp = secondRanking[1];

  const firstRanking = Array.from(byFirst.entries())
    .map(([ch, count]) => ({ letter: ch, count }))
    .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter));
  const lastRanking = Array.from(byLast.entries())
    .map(([ch, count]) => ({ letter: ch, count }))
    .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter));

  const topFirst = firstRanking[0]!;
  const topLast = lastRanking[0]!;

  const h1 = `${length}-letter words ${meta.phraseLower} ${letter}`;
  const slug = makePatternSlug(kind, letter);
  const url = makePatternUrl(length, kind, letter);
  const countFmt = totalWords.toLocaleString('en-US');

  const title = `${length}-Letter Words ${meta.phraseTitle} ${letter} (${countFmt} Words) | LetterLoupe`;
  const leadSentence = `There are ${countFmt} ${lengthWord}-letter words ${meta.phraseLower} ${letter}.`;
  const contextSentence = `They represent ${pctOfLength}% of all ${totalInLength.toLocaleString('en-US')} ${length}-letter words in ENABLE, with common options such as ${formatList(topCommonWords.slice(0, 5))}.`;
  const description = `All ${countFmt} ${length}-letter words ${meta.phraseLower} ${letter} (${pctOfLength}% of ${length}-letter words). Common examples: ${topCommonWords.slice(0, 3).join(', ')}.`;

  let boundaryFact: string;
  if (kind === 'starting-with') {
    boundaryFact = `The most common last letter is ${topLast.letter} (${topLast.count.toLocaleString('en-US')} words).`;
  } else if (kind === 'ending-in') {
    boundaryFact = `The most common starting letter in this group is ${topFirst.letter} (${topFirst.count.toLocaleString('en-US')} words).`;
  } else {
    boundaryFact = `Among words containing ${letter}, ${topFirst.letter} is the top starting letter (${topFirst.count.toLocaleString('en-US')}) and ${topLast.letter} is the top ending letter (${topLast.count.toLocaleString('en-US')}).`;
  }

  const faqs: PatternFaq[] = [
    {
      question: `How many ${length}-letter words ${meta.phraseLower} ${letter}?`,
      answer: `There are ${countFmt} ${lengthWord}-letter words ${meta.phraseLower} ${letter} in the ENABLE word list, making up ${pctOfLength}% of all ${totalInLength.toLocaleString('en-US')} ${length}-letter entries.`,
    },
    {
      question: `What is the most common second letter in ${length}-letter words ${meta.phraseLower} ${letter}?`,
      answer: `${topSecond.letter} is the most frequent second letter, appearing in ${topSecond.count.toLocaleString('en-US')} words${secondRunnerUp ? ` (ahead of ${secondRunnerUp.letter} with ${secondRunnerUp.count.toLocaleString('en-US')})` : ''}. Common examples with ${topSecond.letter} in position 2 include ${formatList(topSecond.words.slice(0, 3))}.`,
    },
    {
      question: `What are the most common ${length}-letter words ${meta.phraseLower} ${letter}?`,
      answer: `By English usage frequency, the most familiar ${length}-letter words ${meta.phraseLower} ${letter} include ${formatList(topCommonWords.slice(0, 5))}. ${boundaryFact}`,
    },
  ];

  const azGrid: AzNavItem[] = ALPHABET.map((ch) => {
    const match = lookup.get(makePatternKey(length, kind, ch));
    return {
      letter: ch,
      count: match ? match.matchedIndices.length : 0,
      href: match ? makePatternUrl(length, kind, ch) : null,
      isCurrent: ch === letter,
    };
  });

  const relatedPatterns: RelatedPatternLink[] = [];
  for (const otherKind of PATTERN_KINDS) {
    if (otherKind === kind) continue;
    const match = lookup.get(makePatternKey(length, otherKind, letter));
    if (match) {
      relatedPatterns.push({
        label: `${length}-letter words ${KIND_META[otherKind].phraseLower} ${letter}`,
        href: makePatternUrl(length, otherKind, letter),
        count: match.matchedIndices.length,
      });
    }
  }
  for (const adjLen of [length - 1, length + 1]) {
    const match = lookup.get(makePatternKey(adjLen, kind, letter));
    if (match) {
      relatedPatterns.push({
        label: `${adjLen}-letter words ${meta.phraseLower} ${letter}`,
        href: makePatternUrl(adjLen, kind, letter),
        count: match.matchedIndices.length,
      });
    }
  }

  return {
    key: makePatternKey(length, kind, letter),
    length,
    lengthWord,
    kind,
    letter,
    slug,
    url,
    finderHref: `/finder/?length=${length}&${meta.finderParam}=${letter}`,
    h1,
    title,
    description,
    leadSentence,
    contextSentence,
    totalWords,
    totalInLength,
    pctOfLength,
    topCommonWords,
    isTruncatedList,
    initialHtmlWordCount,
    initialSecondLetterGroups,
    secondLetterGroups,
    azGrid,
    relatedPatterns,
    faqs,
  };
}

const datasetCache = new Map<string, Promise<PatternDataset>>();

export function getAllPatternDataset(
  wordsDir = path.resolve(process.cwd(), 'public/words')
): Promise<PatternDataset> {
  const cached = datasetCache.get(wordsDir);
  if (cached) return cached;

  const promise = (async () => {
    const buckets: WordBuckets = await loadAllWordBucketsSyncDir(wordsDir, PATTERN_LENGTHS);
    const lookup = new Map<string, RawMatch>();
    const rawList: RawMatch[] = [];

    let totalWordsAcrossLengths = 0;

    for (const length of PATTERN_LENGTHS) {
      const bucket = buckets.get(length);
      if (!bucket) continue;
      totalWordsAcrossLengths += bucket.words.length;

      for (const kind of PATTERN_KINDS) {
        for (const letter of ALPHABET) {
          const matchedIndices: number[] = [];
          for (let i = 0; i < bucket.words.length; i++) {
            if (matchesPattern(bucket.words[i]!, kind, letter)) {
              matchedIndices.push(i);
            }
          }
          if (matchedIndices.length >= MIN_PATTERN_WORDS) {
            const raw: RawMatch = {
              length,
              kind,
              letter,
              bucket,
              matchedIndices,
            };
            lookup.set(makePatternKey(length, kind, letter), raw);
            rawList.push(raw);
          }
        }
      }
    }

    const pages = rawList.map((raw) => buildPatternPage(raw, lookup));
    const pagesByKey = new Map(pages.map((p) => [p.key, p]));

    const lengthHubs: PatternLengthHubData[] = PATTERN_LENGTHS.map((length) => {
      const bucket = buckets.get(length);
      const totalInLength = bucket ? bucket.words.length : 0;
      const lengthWord = LENGTH_WORDS[length];
      let pageCount = 0;

      const categories: LengthHubCategory[] = PATTERN_KINDS.map((kind) => {
        const items = ALPHABET.map((letter) => {
          const match = lookup.get(makePatternKey(length, kind, letter));
          if (match) pageCount++;
          return {
            letter,
            count: match ? match.matchedIndices.length : 0,
            href: match ? makePatternUrl(length, kind, letter) : null,
          };
        });
        return {
          kind,
          heading: `${length}-letter words ${KIND_META[kind].phraseLower} A–Z`,
          items,
        };
      });

      return {
        length,
        lengthWord,
        url: `/words/${length}-letter/`,
        title: `${length}-Letter Word Lists A–Z (${totalInLength.toLocaleString('en-US')} Words) | LetterLoupe`,
        description: `Browse ${pageCount} organized ${length}-letter word lists by starting letter, ending letter, and contained letter from ${totalInLength.toLocaleString('en-US')} ENABLE words.`,
        h1: `${length}-letter word lists`,
        totalInLength,
        pageCount,
        categories,
      };
    });

    return {
      pages,
      pagesByKey,
      lengthHubs,
      totalWordsAcrossLengths,
    };
  })();

  datasetCache.set(wordsDir, promise);
  return promise;
}
