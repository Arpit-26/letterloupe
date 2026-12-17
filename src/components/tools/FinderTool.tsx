import { useEffect, useId, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { getWordEngine } from '../../lib/word-engine/client';
import { sanitizeAlpha, sanitizePattern } from '../../lib/word-engine/parse';
import type { PatternResult, SortOrder } from '../../lib/word-engine/types';
import { AdSlot } from './AdSlot';
import { SortToggle } from './SortToggle';
import { StateNotice } from './StateNotice';
import { Toast } from './Toast';
import { WordGrid } from './WordGrid';
import { useCopyToast } from './useCopyToast';

const INITIAL_GROUP_CAP = 100;

export default function FinderTool() {
  const [pattern, setPattern] = useState('');
  const [startsWith, setStartsWith] = useState('');
  const [endsWith, setEndsWith] = useState('');
  const [contains, setContains] = useState('');
  const [excludeLetters, setExcludeLetters] = useState('');
  const [lengthStr, setLengthStr] = useState('');
  const [sort, setSort] = useState<SortOrder>('common');
  const [result, setResult] = useState<PatternResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [expandedLengths, setExpandedLengths] = useState<Record<number, boolean>>({});
  const [retryToken, setRetryToken] = useState(0);

  const reqSeqRef = useRef(0);
  const patternRef = useRef<HTMLInputElement>(null);
  const startsRef = useRef<HTMLInputElement>(null);
  const endsRef = useRef<HTMLInputElement>(null);
  const containsRef = useRef<HTMLInputElement>(null);
  const excludeRef = useRef<HTMLInputElement>(null);
  const { copiedWord, copyWord } = useCopyToast();

  const patternId = useId();
  const startsId = useId();
  const endsId = useId();
  const containsId = useId();
  const excludeId = useId();
  const lengthId = useId();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const p = params.get('pattern');
    const s = params.get('starts');
    const e = params.get('ends');
    const c = params.get('contains');
    const x = params.get('exclude');
    const l = params.get('length');
    const mode = params.get('mode');

    if (p) setPattern(sanitizePattern(p));
    if (s) setStartsWith(sanitizeAlpha(s));
    if (e) setEndsWith(sanitizeAlpha(e));
    if (c) setContains(sanitizeAlpha(c));
    if (x) setExcludeLetters(sanitizeAlpha(x));
    if (l && /^\d+$/.test(l)) {
      const n = Number.parseInt(l, 10);
      if (n >= 2 && n <= 15) setLengthStr(String(n));
    }

    if (mode === 'starts') {
      startsRef.current?.focus();
    } else if (mode === 'ends') {
      endsRef.current?.focus();
    }

    if (!p && patternRef.current?.value) setPattern(sanitizePattern(patternRef.current.value, 15));
    if (!s && startsRef.current?.value) setStartsWith(sanitizeAlpha(startsRef.current.value, 15));
    if (!e && endsRef.current?.value) setEndsWith(sanitizeAlpha(endsRef.current.value, 15));
    if (!c && containsRef.current?.value) setContains(sanitizeAlpha(containsRef.current.value, 15));
    if (!x && excludeRef.current?.value) setExcludeLetters(sanitizeAlpha(excludeRef.current.value, 26));
  }, []);

  const parsedLength =
    pattern.length > 0
      ? pattern.length
      : lengthStr
        ? Number.parseInt(lengthStr, 10)
        : undefined;

  const hasFilters = Boolean(
    pattern || startsWith || endsWith || contains || excludeLetters || lengthStr
  );

  useEffect(() => {
    if (!hasFilters) {
      setResult(null);
      setLoading(false);
      setOfflineError(false);
      return;
    }

    const seq = ++reqSeqRef.current;
    setLoading(true);
    setOfflineError(false);
    setExpandedLengths({});

    getWordEngine()
      .pattern({
        pattern: pattern || undefined,
        startsWith: startsWith || undefined,
        endsWith: endsWith || undefined,
        contains: contains || undefined,
        excludeLetters: excludeLetters || undefined,
        length: parsedLength,
        minLength: parsedLength ? undefined : 3,
        maxLength: parsedLength ? undefined : 8,
        sort,
      })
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
  }, [pattern, startsWith, endsWith, contains, excludeLetters, parsedLength, sort, hasFilters, retryToken]);

  const handleReset = () => {
    setPattern('');
    setStartsWith('');
    setEndsWith('');
    setContains('');
    setExcludeLetters('');
    setLengthStr('');
    setResult(null);
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <section aria-label="Pattern and letter filters" className="flex flex-col gap-gutter-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-gutter-sm md:gap-gutter-md">
          <label htmlFor={patternId} className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">
              Position pattern (_ or ? for blank)
            </span>
            <input
              ref={patternRef}
              id={patternId}
              type="text"
              maxLength={15}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. _R_N_"
              value={pattern}
              onChange={(e) => setPattern(sanitizePattern(e.target.value, 15))}
              className="min-h-12 w-full rounded-tile bg-surface-container-low border border-tile-edge-strong px-gutter-md font-tile text-tile-md uppercase tracking-widest text-on-surface placeholder:font-body placeholder:text-body-md placeholder:normal-case placeholder:tracking-normal placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label htmlFor={startsId} className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">Starts with</span>
            <input
              ref={startsRef}
              id={startsId}
              type="text"
              maxLength={15}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. A"
              value={startsWith}
              onChange={(e) => setStartsWith(sanitizeAlpha(e.target.value, 15))}
              className="min-h-12 w-full rounded-tile bg-surface-container-low border border-tile-edge-strong px-gutter-md font-tile text-tile-md uppercase tracking-wider text-on-surface placeholder:font-body placeholder:text-body-md placeholder:normal-case placeholder:tracking-normal placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label htmlFor={endsId} className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">Ends with</span>
            <input
              ref={endsRef}
              id={endsId}
              type="text"
              maxLength={15}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. E"
              value={endsWith}
              onChange={(e) => setEndsWith(sanitizeAlpha(e.target.value, 15))}
              className="min-h-12 w-full rounded-tile bg-surface-container-low border border-tile-edge-strong px-gutter-md font-tile text-tile-md uppercase tracking-wider text-on-surface placeholder:font-body placeholder:text-body-md placeholder:normal-case placeholder:tracking-normal placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label htmlFor={containsId} className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">Contains</span>
            <input
              ref={containsRef}
              id={containsId}
              type="text"
              maxLength={15}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. QU"
              value={contains}
              onChange={(e) => setContains(sanitizeAlpha(e.target.value, 15))}
              className="min-h-12 w-full rounded-tile bg-surface-container-low border border-tile-edge-strong px-gutter-md font-tile text-tile-md uppercase tracking-wider text-on-surface placeholder:font-body placeholder:text-body-md placeholder:normal-case placeholder:tracking-normal placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label htmlFor={excludeId} className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">Exclude letters</span>
            <input
              ref={excludeRef}
              id={excludeId}
              type="text"
              maxLength={26}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="e.g. X, Z"
              value={excludeLetters}
              onChange={(e) => setExcludeLetters(sanitizeAlpha(e.target.value, 26))}
              className="min-h-12 w-full rounded-tile bg-surface-container-low border border-tile-edge-strong px-gutter-md font-tile text-tile-md uppercase tracking-wider text-on-surface placeholder:font-body placeholder:text-body-md placeholder:normal-case placeholder:tracking-normal placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label htmlFor={lengthId} className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">Word length</span>
            <select
              id={lengthId}
              value={pattern ? String(pattern.length) : lengthStr}
              disabled={pattern.length > 0}
              onChange={(e) => setLengthStr(e.target.value)}
              className="min-h-12 w-full rounded-tile bg-surface-container-low border border-tile-edge-strong px-gutter-md font-body text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
            >
              <option value="">3–8 letters</option>
              {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((len) => (
                <option key={len} value={String(len)}>
                  {len} letters
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {!hasFilters ? (
            <>
              <span className="font-label text-label-sm text-on-surface-variant">Quick examples:</span>
              <button
                type="button"
                onClick={() => setPattern('_R_N_')}
                className="min-h-12 px-gutter-md rounded-full bg-surface-container-low border border-outline hover:border-primary font-tile text-tile-sm text-on-surface cursor-pointer"
              >
                _R_N_
              </button>
              <button
                type="button"
                onClick={() => {
                  setStartsWith('A');
                  setLengthStr('5');
                }}
                className="min-h-12 px-gutter-md rounded-full bg-surface-container-low border border-outline hover:border-primary font-label text-label-md text-on-surface cursor-pointer"
              >
                5-letter A*
              </button>
              <button
                type="button"
                onClick={() => {
                  setContains('QU');
                  setLengthStr('5');
                }}
                className="min-h-12 px-gutter-md rounded-full bg-surface-container-low border border-outline hover:border-primary font-label text-label-md text-on-surface cursor-pointer"
              >
                5-letter with QU
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-gutter-xs min-h-12 px-gutter-lg rounded-full bg-surface-container-low border border-outline hover:border-primary font-label text-label-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <RotateCcw size={16} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </section>

      {!hasFilters ? (
        <div className="rounded-card bg-surface-container-low border border-outline p-gutter-lg flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-on-surface">Pattern matching</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Enter a position pattern like <code className="font-tile text-tile-sm text-on-surface">_R_N_</code>, or combine starts, ends, contains, and excluded letters to filter ENABLE words instantly.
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
      ) : result ? (
        result.total === 0 && !loading ? (
          <StateNotice
            kind="no-results"
            title="No words match those filters"
            description="Try removing excluded letters or loosening your pattern."
            actionLabel="Clear filters"
            onAction={handleReset}
          />
        ) : (
          <section aria-label="Matching words" aria-live="polite" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <div className="lg:col-span-8 flex flex-col gap-gutter-lg min-w-0">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {result.total.toLocaleString('en-US')} {result.total === 1 ? 'word' : 'words'} found
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Tap any word to copy it to your clipboard.
                </p>
              </div>

              <SortToggle sort={sort} onChange={setSort} />

              <div className="flex flex-col gap-gutter-xl">
                {result.groups.map((group) => {
                  const expanded = Boolean(expandedLengths[group.length]);
                  const visibleWords = expanded
                    ? group.words
                    : group.words.slice(0, INITIAL_GROUP_CAP);
                  const hasMore = group.words.length > visibleWords.length;

                  return (
                    <section key={group.length} className="flex flex-col gap-gutter-md">
                      <div className="flex items-baseline justify-between">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          {group.length}-letter words
                        </h3>
                        <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                          {group.words.length} {group.words.length === 1 ? 'word' : 'words'}
                        </span>
                      </div>
                      <WordGrid words={visibleWords} onCopy={copyWord} />
                      {hasMore ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedLengths((p) => ({ ...p, [group.length]: true }))
                          }
                          className="w-full min-h-12 px-gutter-lg rounded-full bg-surface border border-outline hover:border-primary font-label text-label-md text-primary cursor-pointer"
                        >
                          Show all {group.words.length} ({group.length}-letter)
                        </button>
                      ) : null}
                    </section>
                  );
                })}
              </div>

              <AdSlot variant="mobile" slot="finder-after-results" />
            </div>

            <aside className="hidden lg:flex lg:col-span-4 flex-col gap-gutter-lg sticky top-gutter-xl min-w-0">
              <AdSlot variant="desktop-tall" slot="finder-results-sidebar" />
            </aside>
          </section>
        )
      ) : loading ? (
        <p className="font-body text-body-md text-on-surface-variant">Searching words…</p>
      ) : null}

      <Toast message={copiedWord ? `Copied ${copiedWord}` : null} />
    </div>
  );
}
