import { useEffect, useId, useRef, useState } from 'react';
import { CircleCheck, CircleX } from 'lucide-react';
import { getWordEngine } from '../../lib/word-engine/client';
import { sanitizeAlpha } from '../../lib/word-engine/parse';
import type { ValidWordResult } from '../../lib/word-engine/types';
import { AdSlot } from './AdSlot';
import { StateNotice } from './StateNotice';

export default function WordCheckerTool() {
  const [word, setWord] = useState('');
  const [result, setResult] = useState<ValidWordResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const reqSeqRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  useEffect(() => {
    const domVal = inputRef.current?.value;
    if (domVal && !word) {
      const cleaned = sanitizeAlpha(domVal, 28);
      if (cleaned) setWord(cleaned);
    }
    // Sync pre-hydration typed input once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const clean = sanitizeAlpha(word, 28);
    if (!clean) {
      setResult(null);
      setLoading(false);
      setOfflineError(false);
      return;
    }

    const seq = ++reqSeqRef.current;
    setLoading(true);
    setOfflineError(false);

    getWordEngine()
      .validate(clean)
      .then((res) => {
        if (seq !== reqSeqRef.current) return;
        setResult(res);
        setLoading(false);
      })
      .catch(() => {
        if (seq !== reqSeqRef.current) return;
        setOfflineError(true);
        setLoading(false);
      });
  }, [word, retryToken]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      <div className="lg:col-span-7 flex flex-col gap-gutter-xl min-w-0">
        <form
          className="flex flex-col gap-gutter-sm"
          onSubmit={(e) => e.preventDefault()}
        >
          <label htmlFor={inputId} className="font-label text-label-md text-on-surface-variant">
            Enter a word to verify against ENABLE (2–28 letters)
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            maxLength={28}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. RETINAS"
            value={word}
            onChange={(e) => setWord(sanitizeAlpha(e.target.value, 28))}
            className="min-h-14 w-full rounded-tile bg-surface border border-tile-edge-strong border-b-[7px] border-b-tile-edge-strong px-gutter-lg font-tile text-tile-lg uppercase tracking-widest text-on-surface placeholder:font-body placeholder:text-body-md placeholder:normal-case placeholder:tracking-normal placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </form>

        <section aria-label="Word check result" aria-live="polite">
          {!word ? (
            <div className="rounded-card bg-surface-container-low border border-outline p-gutter-lg flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-on-surface">Check any word</h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Type a word above to check whether it appears in the public-domain ENABLE list of 172,823 English words.
              </p>
            </div>
          ) : offlineError ? (
            <StateNotice
              kind="offline"
              title="Word list unavailable offline"
              description="This word length has not been cached yet. Reconnect and try again."
              actionLabel="Retry"
              onAction={() => setRetryToken((t) => t + 1)}
            />
          ) : result && !loading ? (
            <div className="rounded-card bg-surface-container-low border border-outline p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <span
                  className={`w-12 h-12 rounded-tile flex items-center justify-center shrink-0 ${
                    result.valid
                      ? 'bg-helper-right text-on-helper-right'
                      : 'bg-helper-miss text-on-helper-miss'
                  }`}
                >
                  {result.valid ? (
                    <CircleCheck size={24} aria-hidden="true" />
                  ) : (
                    <CircleX size={24} aria-hidden="true" />
                  )}
                </span>
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-md text-on-surface">
                    {result.valid
                      ? `${result.word} is a valid word`
                      : `${result.word} is not in ENABLE`}
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {result.valid
                      ? result.rank > 0
                        ? `Found in ENABLE (common-first frequency rank #${result.rank.toLocaleString()}).`
                        : 'Found in the public-domain ENABLE word list.'
                      : 'Check the spelling or unscramble these letters to see valid combinations.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-gutter-sm">
                <a
                  href={`/?q=${encodeURIComponent(result.word)}`}
                  className="inline-flex items-center justify-center min-h-12 px-gutter-lg rounded-full bg-surface border border-outline hover:border-primary font-label text-label-md text-on-surface"
                >
                  Unscramble {result.word}
                </a>
                <a
                  href={`/anagram/?q=${encodeURIComponent(result.word)}`}
                  className="inline-flex items-center justify-center min-h-12 px-gutter-lg rounded-full bg-surface border border-outline hover:border-primary font-label text-label-md text-on-surface"
                >
                  Find anagrams
                </a>
                <a
                  href={`https://en.wiktionary.org/wiki/${encodeURIComponent(result.word.toLowerCase())}`}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center justify-center min-h-12 px-gutter-lg rounded-full bg-surface border border-outline hover:border-primary font-label text-label-md text-primary"
                >
                  Look up the meaning on Wiktionary
                </a>
              </div>
            </div>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant">Checking word…</p>
          )}
        </section>

        <AdSlot variant="mobile" slot="checker-after-result" />
      </div>

      <aside className="hidden lg:flex lg:col-span-5 flex-col gap-gutter-lg min-w-0">
        <AdSlot variant="desktop-sidebar" slot="checker-sidebar" />
      </aside>
    </div>
  );
}
