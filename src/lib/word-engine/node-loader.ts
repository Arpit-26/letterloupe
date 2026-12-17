import fs from 'node:fs/promises';
import path from 'node:path';
import { AVAILABLE_WORD_LENGTHS, createWordEngineCore } from './engine-core';
import { parseWordFile } from './parse';
import type { WordBuckets } from './types';

export function createNodeWordEngine(wordsDir = path.resolve(process.cwd(), 'public/words')) {
  return createWordEngineCore(async (length) => {
    const filePath = path.join(wordsDir, `${length}.txt`);
    try {
      return await fs.readFile(filePath, 'utf8');
    } catch {
      return null;
    }
  });
}

export async function loadAllWordBucketsSyncDir(
  wordsDir = path.resolve(process.cwd(), 'public/words'),
  lengths: readonly number[] = AVAILABLE_WORD_LENGTHS
): Promise<WordBuckets> {
  const buckets: WordBuckets = new Map();
  await Promise.all(
    lengths.map(async (len) => {
      const filePath = path.join(wordsDir, `${len}.txt`);
      try {
        const text = await fs.readFile(filePath, 'utf8');
        buckets.set(len, parseWordFile(len, text));
      } catch {
        // Ignore missing length
      }
    })
  );
  return buckets;
}
