import {
  checkValidWord,
  findByPattern,
  findExactAnagrams,
  filterFiveLetterHelper,
  unscrambleWords,
} from './matchers';
import {
  MAX_WORD_LENGTH,
  MIN_WORD_LENGTH,
  parseWordFile,
  sanitizeAlpha,
  sanitizePattern,
  sanitizeRackInput,
} from './parse';
import type {
  EngineRequestPayload,
  LengthBucket,
  WordBuckets,
} from './types';

// ENABLE has lengths 2..25, 27, 28 (no 26-letter words).
export const AVAILABLE_WORD_LENGTHS: readonly number[] = [
  2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 27, 28,
];

const AVAILABLE_LENGTH_SET = new Set<number>(AVAILABLE_WORD_LENGTHS);

export type BucketTextLoader = (length: number) => Promise<string | null>;

function rangeLengths(minLen: number, maxLen: number): number[] {
  const result: number[] = [];
  const lo = Math.max(MIN_WORD_LENGTH, minLen);
  const hi = Math.min(MAX_WORD_LENGTH, maxLen);
  for (let len = lo; len <= hi; len++) {
    if (AVAILABLE_LENGTH_SET.has(len)) result.push(len);
  }
  return result;
}

export function createWordEngineCore(loadText: BucketTextLoader) {
  const buckets: WordBuckets = new Map();
  const inflight = new Map<number, Promise<LengthBucket | null>>();

  async function ensureLength(length: number): Promise<LengthBucket | null> {
    if (!AVAILABLE_LENGTH_SET.has(length)) return null;
    const cached = buckets.get(length);
    if (cached) return cached;

    const existing = inflight.get(length);
    if (existing) return existing;

    const promise = (async () => {
      try {
        const text = await loadText(length);
        if (!text) return null;
        const parsed = parseWordFile(length, text);
        buckets.set(length, parsed);
        return parsed;
      } finally {
        inflight.delete(length);
      }
    })();

    inflight.set(length, promise);
    return promise;
  }

  async function ensureLengths(lengths: number[]): Promise<number[]> {
    const unique = Array.from(new Set(lengths)).filter((l) => AVAILABLE_LENGTH_SET.has(l));
    await Promise.all(unique.map((l) => ensureLength(l)));
    return unique.filter((l) => buckets.has(l));
  }

  async function handleRequest(payload: EngineRequestPayload) {
    switch (payload.type) {
      case 'preload': {
        const loaded = await ensureLengths(payload.lengths);
        return { type: 'preload' as const, data: { loaded } };
      }

      case 'unscramble': {
        const clean = sanitizeRackInput(payload.input);
        if (clean.length > 0) {
          const defaultMin = clean.length <= 2 ? 2 : 3;
          const minLen = payload.options?.minLength ?? defaultMin;
          const maxLen = Math.min(clean.length, payload.options?.maxLength ?? clean.length);
          await ensureLengths(rangeLengths(minLen, maxLen));
        }
        return {
          type: 'unscramble' as const,
          data: unscrambleWords(buckets, payload.input, payload.options),
        };
      }

      case 'anagram': {
        const clean = sanitizeRackInput(payload.input);
        if (clean.length > 0) {
          await ensureLengths([clean.length]);
        }
        return {
          type: 'anagram' as const,
          data: findExactAnagrams(buckets, payload.input, payload.sort),
        };
      }

      case 'pattern': {
        const pat = payload.options.pattern ? sanitizePattern(payload.options.pattern) : '';
        if (pat.length > 0) {
          await ensureLengths([pat.length]);
        } else if (payload.options.length !== undefined) {
          await ensureLengths([payload.options.length]);
        } else {
          const minLen = payload.options.minLength ?? MIN_WORD_LENGTH;
          const maxLen = payload.options.maxLength ?? MAX_WORD_LENGTH;
          await ensureLengths(rangeLengths(minLen, maxLen));
        }
        return {
          type: 'pattern' as const,
          data: findByPattern(buckets, payload.options),
        };
      }

      case 'five-letter': {
        await ensureLengths([5]);
        return {
          type: 'five-letter' as const,
          data: filterFiveLetterHelper(buckets, payload.guesses, payload.sort),
        };
      }

      case 'validate': {
        const clean = sanitizeAlpha(payload.word);
        if (clean.length > 0) {
          await ensureLengths([clean.length]);
        }
        return {
          type: 'validate' as const,
          data: checkValidWord(buckets, payload.word),
        };
      }
    }
  }

  return {
    buckets,
    ensureLengths,
    handleRequest,
  };
}
