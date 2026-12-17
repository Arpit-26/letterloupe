export type SortOrder = 'common' | 'az';

export type HelperTileState = 'right' | 'wrong' | 'miss';

export interface HelperCell {
  letter: string;
  state: HelperTileState;
}

export interface LengthBucket {
  length: number;
  words: string[];
  ranks: Uint32Array;
  masks: Uint32Array;
  wordSet: Set<string>;
}

export type WordBuckets = Map<number, LengthBucket>;

export interface WordMeta {
  source: string;
  ranking: string;
  totalWords: number;
  rankedWords: number;
  minLength: number;
  maxLength: number;
  lengths: number[];
  countsByLength: Record<string, number>;
}

export interface UnscrambleOptions {
  minLength?: number;
  maxLength?: number;
  sort?: SortOrder;
}

export interface WordGroup {
  length: number;
  words: string[];
}

export interface UnscrambleResult {
  input: string;
  total: number;
  groups: WordGroup[];
  durationMs: number;
}

export interface PatternOptions {
  startsWith?: string;
  endsWith?: string;
  contains?: string;
  includeLetters?: string;
  excludeLetters?: string;
  length?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  sort?: SortOrder;
}

export interface PatternResult {
  total: number;
  words: string[];
  groups: WordGroup[];
  durationMs: number;
}

export interface FiveLetterResult {
  total: number;
  words: string[];
  durationMs: number;
}

export interface ValidWordResult {
  word: string;
  valid: boolean;
  rank: number;
  durationMs: number;
}

export type EngineRequestPayload =
  | {
      type: 'unscramble';
      input: string;
      options?: UnscrambleOptions;
    }
  | {
      type: 'anagram';
      input: string;
      sort?: SortOrder;
    }
  | {
      type: 'pattern';
      options: PatternOptions;
    }
  | {
      type: 'five-letter';
      guesses: HelperCell[][];
      sort?: SortOrder;
    }
  | {
      type: 'validate';
      word: string;
    }
  | {
      type: 'preload';
      lengths: number[];
    };

export type WorkerRequest = EngineRequestPayload & {
  id: number;
};

export type WorkerResponse =
  | { id: number; ok: true; type: 'unscramble'; data: UnscrambleResult }
  | { id: number; ok: true; type: 'anagram'; data: UnscrambleResult }
  | { id: number; ok: true; type: 'pattern'; data: PatternResult }
  | { id: number; ok: true; type: 'five-letter'; data: FiveLetterResult }
  | { id: number; ok: true; type: 'validate'; data: ValidWordResult }
  | { id: number; ok: true; type: 'preload'; data: { loaded: number[] } }
  | { id: number; ok: false; error: string };
