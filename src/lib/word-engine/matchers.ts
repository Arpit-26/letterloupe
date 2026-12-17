import {
  letterMask,
  MAX_WORD_LENGTH,
  MIN_WORD_LENGTH,
  sanitizeAlpha,
  sanitizePattern,
  sanitizeRackInput,
} from './parse';
import type {
  FiveLetterResult,
  HelperCell,
  LengthBucket,
  PatternOptions,
  PatternResult,
  SortOrder,
  UnscrambleOptions,
  UnscrambleResult,
  ValidWordResult,
  WordBuckets,
  WordGroup,
} from './types';

const nowMs = (): number =>
  typeof performance !== 'undefined' ? performance.now() : Date.now();

const compareAscii = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const UNRANKED_SORT_KEY = 0xffffffff;

function sortWordsByAz(words: string[]): string[] {
  return words.sort(compareAscii);
}

/**
 * Unscrambles rack letters (with up to 2 '?' blanks) against loaded per-length buckets.
 * Bucket entries are pre-sorted in common-first order; 'az' sorts alphabetically.
 */
export function unscrambleWords(
  buckets: WordBuckets,
  rawInput: string,
  options: UnscrambleOptions = {}
): UnscrambleResult {
  const start = nowMs();
  const clean = sanitizeRackInput(rawInput);
  if (!clean) {
    return { input: '', total: 0, groups: [], durationMs: nowMs() - start };
  }

  const rackCounts = new Uint8Array(26);
  let rackMask = 0;
  let blanks = 0;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '?') {
      blanks++;
    } else {
      const code = ch.charCodeAt(0) - 65;
      rackCounts[code]++;
      rackMask |= 1 << code;
    }
  }
  rackMask = rackMask >>> 0;

  const defaultMin = clean.length <= 2 ? 2 : 3;
  const minLen = Math.max(MIN_WORD_LENGTH, options.minLength ?? defaultMin);
  const maxLen = Math.min(clean.length, options.maxLength ?? clean.length);
  const sort: SortOrder = options.sort ?? 'common';

  // Reusable per-word frequency scratchpad avoids allocations inside hot loops.
  const seenStamp = new Uint32Array(26);
  const usedCounts = new Uint8Array(26);
  let stamp = 0;

  const groups: WordGroup[] = [];
  let total = 0;

  for (let len = maxLen; len >= minLen; len--) {
    const bucket = buckets.get(len);
    if (!bucket) continue;

    const { words, masks } = bucket;
    const matched: string[] = [];
    const notRackMask = ~rackMask;

    for (let i = 0; i < words.length; i++) {
      const missing = masks[i] & notRackMask;
      if (blanks === 0) {
        if (missing !== 0) continue;
      } else if (blanks === 1) {
        if ((missing & (missing - 1)) !== 0) continue;
      } else if (blanks === 2) {
        const m1 = missing & (missing - 1);
        if ((m1 & (m1 - 1)) !== 0) continue;
      }

      const w = words[i];
      stamp++;
      let neededBlanks = 0;
      let ok = true;

      for (let k = 0; k < len; k++) {
        const code = w.charCodeAt(k) - 65;
        const cur = seenStamp[code] === stamp ? usedCounts[code] + 1 : 1;
        seenStamp[code] = stamp;
        usedCounts[code] = cur;
        if (cur > rackCounts[code]) {
          neededBlanks++;
          if (neededBlanks > blanks) {
            ok = false;
            break;
          }
        }
      }

      if (ok) {
        matched.push(w);
      }
    }

    if (matched.length > 0) {
      if (sort === 'az') {
        sortWordsByAz(matched);
      }
      groups.push({ length: len, words: matched });
      total += matched.length;
    }
  }

  return {
    input: clean,
    total,
    groups,
    durationMs: nowMs() - start,
  };
}

/**
 * Finds exact-length anagrams using every tile in the rack (up to 2 '?' blanks).
 */
export function findExactAnagrams(
  buckets: WordBuckets,
  rawInput: string,
  sort: SortOrder = 'common'
): UnscrambleResult {
  const clean = sanitizeRackInput(rawInput);
  if (!clean) {
    return { input: '', total: 0, groups: [], durationMs: 0 };
  }
  return unscrambleWords(buckets, clean, {
    minLength: clean.length,
    maxLength: clean.length,
    sort,
  });
}

/**
 * Finds words matching startsWith, endsWith, contains substring, required/excluded letters,
 * length bounds, and positional patterns such as _R_N_.
 */
export function findByPattern(
  buckets: WordBuckets,
  options: PatternOptions
): PatternResult {
  const start = nowMs();
  const startsWith = options.startsWith ? sanitizeAlpha(options.startsWith) : '';
  const endsWith = options.endsWith ? sanitizeAlpha(options.endsWith) : '';
  const contains = options.contains ? sanitizeAlpha(options.contains) : '';
  const includeLetters = options.includeLetters ? sanitizeAlpha(options.includeLetters) : '';
  const excludeLetters = options.excludeLetters ? sanitizeAlpha(options.excludeLetters) : '';
  const pattern = options.pattern ? sanitizePattern(options.pattern) : '';
  const sort: SortOrder = options.sort ?? 'common';

  const includeMask = includeLetters ? letterMask(includeLetters) : 0;
  const excludeMask = excludeLetters ? letterMask(excludeLetters) : 0;

  let targetLengths: number[] = [];
  if (pattern.length > 0) {
    if (options.length !== undefined && options.length !== pattern.length) {
      return { total: 0, words: [], groups: [], durationMs: nowMs() - start };
    }
    targetLengths = [pattern.length];
  } else if (options.length !== undefined) {
    targetLengths = [options.length];
  } else {
    const minLen = Math.max(MIN_WORD_LENGTH, options.minLength ?? MIN_WORD_LENGTH);
    const maxLen = Math.min(MAX_WORD_LENGTH, options.maxLength ?? MAX_WORD_LENGTH);
    for (let len = maxLen; len >= minLen; len--) {
      if (buckets.has(len)) targetLengths.push(len);
    }
  }

  // Extract fixed pattern positions once to avoid checking '_' on every word.
  const fixedPatternPositions: Array<{ index: number; char: string }> = [];
  let patternMask = 0;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch !== '_') {
      fixedPatternPositions.push({ index: i, char: ch });
      patternMask |= 1 << (ch.charCodeAt(0) - 65);
    }
  }
  const requiredMask = (includeMask | patternMask | (startsWith ? letterMask(startsWith) : 0) | (endsWith ? letterMask(endsWith) : 0) | (contains ? letterMask(contains) : 0)) >>> 0;

  if ((requiredMask & excludeMask) !== 0) {
    return { total: 0, words: [], groups: [], durationMs: nowMs() - start };
  }

  const groups: WordGroup[] = [];
  const rankedFlat: Array<{ word: string; rank: number }> = [];

  for (const len of targetLengths) {
    const bucket = buckets.get(len);
    if (!bucket) continue;

    if (
      startsWith.length > len ||
      endsWith.length > len ||
      contains.length > len
    ) {
      continue;
    }

    const { words, masks, ranks } = bucket;
    const matched: string[] = [];

    for (let i = 0; i < words.length; i++) {
      const m = masks[i];
      if (excludeMask && (m & excludeMask) !== 0) continue;
      if (requiredMask && (m & requiredMask) !== requiredMask) continue;

      const w = words[i];
      if (startsWith && !w.startsWith(startsWith)) continue;
      if (endsWith && !w.endsWith(endsWith)) continue;
      if (contains && !w.includes(contains)) continue;

      if (fixedPatternPositions.length > 0) {
        let patOk = true;
        for (let p = 0; p < fixedPatternPositions.length; p++) {
          const { index, char } = fixedPatternPositions[p];
          if (w[index] !== char) {
            patOk = false;
            break;
          }
        }
        if (!patOk) continue;
      }

      matched.push(w);
      rankedFlat.push({
        word: w,
        rank: ranks[i] > 0 ? ranks[i] : UNRANKED_SORT_KEY,
      });
    }

    if (matched.length > 0) {
      if (sort === 'az') {
        sortWordsByAz(matched);
      }
      groups.push({ length: len, words: matched });
    }
  }

  if (sort === 'az') {
    rankedFlat.sort((a, b) => compareAscii(a.word, b.word));
  } else if (groups.length > 1) {
    rankedFlat.sort((a, b) => a.rank - b.rank || compareAscii(a.word, b.word));
  }

  return {
    total: rankedFlat.length,
    words: rankedFlat.map((item) => item.word),
    groups,
    durationMs: nowMs() - start,
  };
}

/**
 * Filters 5-letter words using green ('right'), amber ('wrong'), and grey ('miss') clues,
 * accurately handling repeated letters within and across guesses.
 */
export function filterFiveLetterHelper(
  buckets: WordBuckets,
  guesses: HelperCell[][],
  sort: SortOrder = 'common'
): FiveLetterResult {
  const start = nowMs();
  const bucket = buckets.get(5);
  if (!bucket) {
    return { total: 0, words: [], durationMs: nowMs() - start };
  }

  const fixedPos: Array<string | null> = [null, null, null, null, null];
  const bannedAtPos = new Uint32Array(5);
  const minCount = new Uint8Array(26);
  const maxCount = new Uint8Array(26).fill(5);

  for (let gIdx = 0; gIdx < guesses.length; gIdx++) {
    const guess = guesses[gIdx];
    if (!guess || guess.length !== 5) continue;

    // Skip empty/incomplete rows so typing the next guess does not break prior clues.
    let complete = true;
    for (let pos = 0; pos < 5; pos++) {
      const ch = guess[pos]?.letter?.toUpperCase() ?? '';
      if (ch.length !== 1 || ch < 'A' || ch > 'Z') {
        complete = false;
        break;
      }
    }
    if (!complete) continue;

    const confirmed = new Uint8Array(26);
    const hasMiss = new Uint8Array(26);

    for (let pos = 0; pos < 5; pos++) {
      const ch = guess[pos].letter.toUpperCase();
      const state = guess[pos].state;
      const code = ch.charCodeAt(0) - 65;

      if (state === 'right') {
        if (fixedPos[pos] !== null && fixedPos[pos] !== ch) {
          return { total: 0, words: [], durationMs: nowMs() - start };
        }
        fixedPos[pos] = ch;
        confirmed[code]++;
      } else if (state === 'wrong') {
        bannedAtPos[pos] |= 1 << code;
        confirmed[code]++;
      } else {
        bannedAtPos[pos] |= 1 << code;
        hasMiss[code] = 1;
      }
    }

    for (let code = 0; code < 26; code++) {
      if (confirmed[code] > minCount[code]) {
        minCount[code] = confirmed[code];
      }
      if (hasMiss[code] && confirmed[code] < maxCount[code]) {
        maxCount[code] = confirmed[code];
      }
    }
  }

  let requiredMask = 0;
  let zeroMask = 0;
  const countCheckLetters: number[] = [];

  for (let code = 0; code < 26; code++) {
    if (minCount[code] > maxCount[code]) {
      return { total: 0, words: [], durationMs: nowMs() - start };
    }
    if (minCount[code] > 0) {
      requiredMask |= 1 << code;
    }
    if (maxCount[code] === 0) {
      zeroMask |= 1 << code;
    } else if (minCount[code] > 1 || maxCount[code] < 5) {
      countCheckLetters.push(code);
    }
  }
  requiredMask = requiredMask >>> 0;
  zeroMask = zeroMask >>> 0;

  for (let pos = 0; pos < 5; pos++) {
    const fixed = fixedPos[pos];
    if (fixed !== null) {
      const bit = 1 << (fixed.charCodeAt(0) - 65);
      if ((bannedAtPos[pos] & bit) !== 0 || (zeroMask & bit) !== 0) {
        return { total: 0, words: [], durationMs: nowMs() - start };
      }
    }
  }

  const { words, masks } = bucket;
  const matched: string[] = [];

  for (let i = 0; i < words.length; i++) {
    const m = masks[i];
    if ((m & zeroMask) !== 0) continue;
    if ((m & requiredMask) !== requiredMask) continue;

    const w = words[i];
    let ok = true;
    for (let pos = 0; pos < 5; pos++) {
      const fixed = fixedPos[pos];
      if (fixed !== null) {
        if (w[pos] !== fixed) {
          ok = false;
          break;
        }
      } else {
        const bit = 1 << (w.charCodeAt(pos) - 65);
        if ((bannedAtPos[pos] & bit) !== 0) {
          ok = false;
          break;
        }
      }
    }
    if (!ok) continue;

    if (countCheckLetters.length > 0) {
      for (let cIdx = 0; cIdx < countCheckLetters.length; cIdx++) {
        const code = countCheckLetters[cIdx];
        const targetChar = 65 + code;
        let count = 0;
        for (let pos = 0; pos < 5; pos++) {
          if (w.charCodeAt(pos) === targetChar) count++;
        }
        if (count < minCount[code] || count > maxCount[code]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }

    matched.push(w);
  }

  if (sort === 'az') {
    sortWordsByAz(matched);
  }

  return {
    total: matched.length,
    words: matched,
    durationMs: nowMs() - start,
  };
}

/**
 * Checks whether a single word exists in ENABLE and returns its common-first rank (0 if unranked).
 */
export function checkValidWord(buckets: WordBuckets, rawWord: string): ValidWordResult {
  const start = nowMs();
  const clean = sanitizeAlpha(rawWord);
  if (!clean) {
    return { word: '', valid: false, rank: 0, durationMs: nowMs() - start };
  }

  const bucket: LengthBucket | undefined = buckets.get(clean.length);
  if (!bucket || !bucket.wordSet.has(clean)) {
    return { word: clean, valid: false, rank: 0, durationMs: nowMs() - start };
  }

  const idx = bucket.words.indexOf(clean);
  const rank = idx >= 0 ? bucket.ranks[idx] : 0;
  return { word: clean, valid: true, rank, durationMs: nowMs() - start };
}
