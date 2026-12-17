import type { LengthBucket } from './types';

export const MIN_WORD_LENGTH = 2;
export const MAX_WORD_LENGTH = 28;
export const MAX_RACK_LENGTH = 15;
export const MAX_RACK_BLANKS = 2;

export function letterMask(word: string): number {
  let mask = 0;
  for (let i = 0; i < word.length; i++) {
    const code = word.charCodeAt(i) - 65;
    if (code >= 0 && code < 26) {
      mask |= 1 << code;
    }
  }
  return mask >>> 0;
}

/**
 * Normalizes a letter rack input: keeps A-Z and at most 2 '?' wildcards, uppercased, up to 15 chars.
 */
export function sanitizeRackInput(
  raw: string,
  maxLen = MAX_RACK_LENGTH,
  maxBlanks = MAX_RACK_BLANKS
): string {
  let out = '';
  let blanks = 0;
  const upper = raw.toUpperCase();
  for (let i = 0; i < upper.length && out.length < maxLen; i++) {
    const ch = upper[i];
    if (ch >= 'A' && ch <= 'Z') {
      out += ch;
    } else if (ch === '?' && blanks < maxBlanks) {
      out += '?';
      blanks++;
    }
  }
  return out;
}

/**
 * Normalizes a letter-only string (A-Z uppercased).
 */
export function sanitizeAlpha(raw: string, maxLen = MAX_WORD_LENGTH): string {
  let out = '';
  const upper = raw.toUpperCase();
  for (let i = 0; i < upper.length && out.length < maxLen; i++) {
    const ch = upper[i];
    if (ch >= 'A' && ch <= 'Z') {
      out += ch;
    }
  }
  return out;
}

/**
 * Normalizes a positional pattern string (_ or ? for wildcard, A-Z for fixed letter).
 */
export function sanitizePattern(raw: string, maxLen = MAX_WORD_LENGTH): string {
  let out = '';
  const upper = raw.toUpperCase();
  for (let i = 0; i < upper.length && out.length < maxLen; i++) {
    const ch = upper[i];
    if (ch >= 'A' && ch <= 'Z') {
      out += ch;
    } else if (ch === '_' || ch === '?') {
      out += '_';
    }
  }
  return out;
}

/**
 * Parses a generated public/words/{length}.txt file into indexed arrays for fast matching.
 */
export function parseWordFile(length: number, content: string): LengthBucket {
  const lines = content.split(/\r?\n/);
  const words: string[] = [];
  const rankValues: number[] = [];
  const maskValues: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const sep = line.indexOf(':');
    const word = sep === -1 ? line : line.slice(0, sep);
    if (word.length !== length) continue;
    const rank = sep === -1 ? 0 : Number.parseInt(line.slice(sep + 1), 36) || 0;
    words.push(word);
    rankValues.push(rank);
    maskValues.push(letterMask(word));
  }

  return {
    length,
    words,
    ranks: Uint32Array.from(rankValues),
    masks: Uint32Array.from(maskValues),
    wordSet: new Set(words),
  };
}
