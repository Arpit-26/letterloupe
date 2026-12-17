import { createWordEngineCore } from './engine-core';
import type {
  EngineRequestPayload,
  FiveLetterResult,
  HelperCell,
  PatternOptions,
  PatternResult,
  SortOrder,
  UnscrambleOptions,
  UnscrambleResult,
  ValidWordResult,
  WorkerResponse,
} from './types';

interface PendingCall {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}

export class WordEngineClient {
  private worker: Worker | null = null;
  private fallbackCore: ReturnType<typeof createWordEngineCore> | null = null;
  private nextId = 1;
  private pending = new Map<number, PendingCall>();

  private ensureWorker(): Worker | null {
    if (this.worker) return this.worker;
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      return null;
    }
    const worker = new Worker(new URL('./worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      if (msg.ok) {
        entry.resolve(msg.data);
      } else {
        entry.reject(new Error(msg.error));
      }
    });
    worker.addEventListener('error', (err) => {
      for (const entry of this.pending.values()) {
        entry.reject(err instanceof ErrorEvent ? new Error(err.message) : err);
      }
      this.pending.clear();
      this.worker = null;
    });
    this.worker = worker;
    return worker;
  }

  private ensureFallbackCore() {
    if (!this.fallbackCore) {
      this.fallbackCore = createWordEngineCore(async (length) => {
        const res = await fetch(`/words/${length}.txt`);
        return res.ok ? res.text() : null;
      });
    }
    return this.fallbackCore;
  }

  private async call<T>(payload: EngineRequestPayload): Promise<T> {
    const worker = this.ensureWorker();
    if (!worker) {
      const res = await this.ensureFallbackCore().handleRequest(payload);
      return res.data as T;
    }

    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      worker.postMessage({ ...payload, id });
    });
  }

  preload(lengths: number[]): Promise<{ loaded: number[] }> {
    return this.call({ type: 'preload', lengths });
  }

  unscramble(input: string, options?: UnscrambleOptions): Promise<UnscrambleResult> {
    return this.call({ type: 'unscramble', input, options });
  }

  anagram(input: string, sort: SortOrder = 'common'): Promise<UnscrambleResult> {
    return this.call({ type: 'anagram', input, sort });
  }

  pattern(options: PatternOptions): Promise<PatternResult> {
    return this.call({ type: 'pattern', options });
  }

  fiveLetter(guesses: HelperCell[][], sort: SortOrder = 'common'): Promise<FiveLetterResult> {
    return this.call({ type: 'five-letter', guesses, sort });
  }

  validate(word: string): Promise<ValidWordResult> {
    return this.call({ type: 'validate', word });
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.pending.clear();
  }
}

let sharedClient: WordEngineClient | null = null;

export function getWordEngine(): WordEngineClient {
  if (!sharedClient) {
    sharedClient = new WordEngineClient();
  }
  return sharedClient;
}
