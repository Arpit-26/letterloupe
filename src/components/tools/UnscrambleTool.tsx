import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { getWordEngine } from '../../lib/word-engine/client';
import { sanitizeRackInput } from '../../lib/word-engine/parse';
import type { SortOrder, UnscrambleResult } from '../../lib/word-engine/types';
import { AdSlot } from './AdSlot';
import { SortToggle } from './SortToggle';
import { StateNotice } from './StateNotice';
import { TileRackInput } from './TileRackInput';
import { Toast } from './Toast';
import { useCopyToast } from './useCopyToast';

const preloadWordGrid = () => import('./WordGrid');
const LazyWordGrid = lazy(() =>
  preloadWordGrid().then((mod) => ({ default: mod.WordGrid }))
);

function PlainWordGridFallback({
  words,
  onCopy,
  useTileStrip = false,
}: {
  words: string[];
  onCopy: (word: string) => void;
  useTileStrip?: boolean;
}) {
  if (useTileStrip) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm">
        {words.map((word) => (
          <button
            key={word}
            type="button"
            onClick={() => onCopy(word)}
            aria-label={`Copy ${word}`}
            className="tile-flip-in w-full inline-flex items-center gap-0.5 min-h-12 px-gutter-sm py-gutter-xs rounded-tile bg-surface-container-low border border-outline hover:border-primary active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-transform duration-tile-press cursor-pointer"
          >
            {word.split('').map((ch, cIdx) => (
              <span
                key={cIdx}
                className="flex-1 min-w-0 h-7 rounded-sm bg-surface border border-outline border-b-[3px] border-b-tile-edge flex items-center justify-center font-tile text-tile-sm text-on-surface"
              >
                {ch}
              </span>
            ))}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-3 md:grid-cols-4 gap-gutter-sm">
      {words.map((word) => (
        <button
          key={word}
          type="button"
          onClick={() => onCopy(word)}
          aria-label={`Copy ${word}`}
          className="tile-flip-in min-h-12 px-gutter-sm rounded-tile bg-surface-container-low border border-outline hover:border-primary active:translate-y-0.5 flex items-center justify-center font-tile text-tile-sm text-on-surface uppercase tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-transform duration-tile-press cursor-pointer"
        >
          {word}
        </button>
      ))}
    </div>
  );
}

interface UnscrambleToolProps {
  mode?: 'unscramble' | 'anagram';
  initialQuery?: string;
  heroLayout?: boolean;
}

const INITIAL_GROUP_CAP = 100;

export default function UnscrambleTool({
  mode = 'unscramble',
  initialQuery = '',
  heroLayout = false,
}: UnscrambleToolProps) {
  const [input, setInput] = useState(() => sanitizeRackInput(initialQuery));
  const [sort, setSort] = useState<SortOrder>('common');
  const [includeTwoLetter, setIncludeTwoLetter] = useState(false);
  const [result, setResult] = useState<UnscrambleResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [expandedLengths, setExpandedLengths] = useState<Record<number, boolean>>({});
  const [retryToken, setRetryToken] = useState(0);

  const reqSeqRef = useRef(0);
  const resultsRef = useRef<HTMLElement>(null);
  const { copiedWord, copyWord } = useCopyToast();

  // Read ?q= on client mount if URL carries a query string.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    if (q) {
      setInput(sanitizeRackInput(q));
    }
  }, []);

  // Sync URL ?q= cleanly without cluttering history.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (input) {
      url.searchParams.set('q', input);
    } else {
      url.searchParams.delete('q');
    }
    window.history.replaceState(null, '', url.toString());
  }, [input]);

  // Run Web Worker lookup whenever input, sort, or options change.
  useEffect(() => {
    const clean = sanitizeRackInput(input);
    if (!clean) {
      setResult(null);
      setLoading(false);
      setOfflineError(false);
      return;
    }

    const seq = ++reqSeqRef.current;
    setLoading(true);
    setOfflineError(false);
    setExpandedLengths({});

    const engine = getWordEngine();
    const promise =
      mode === 'anagram'
        ? engine.anagram(clean, sort)
        : engine.unscramble(clean, {
            minLength: includeTwoLetter || clean.length <= 2 ? 2 : 3,
            sort,
          });

    promise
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
  }, [input, sort, includeTwoLetter, mode, retryToken]);

  const handleSubmit = () => {
    if (resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleGroupExpand = (len: number) => {
    setExpandedLengths((prev) => ({ ...prev, [len]: !prev[len] }));
  };

  const hasQuery = input.length > 0;
  const isAnagram = mode === 'anagram';
  const useHeroGrid = !isAnagram && heroLayout;

  return (
    <div className={useHeroGrid ? 'contents' : 'flex flex-col gap-gutter-xl'}>
      {useHeroGrid ? (
        <div className="md:col-span-7 md:col-start-1 md:row-start-2 flex flex-col gap-gutter-xl">
          <TileRackInput
            value={input}
            onChange={(next) => {
              void preloadWordGrid();
              setInput(next);
            }}
            onSubmit={handleSubmit}
            label="Type up to 15 letters or ? for a blank tile"
            helperHint={
              hasQuery && (input.match(/\?/g)?.length ?? 0) >= 2
                ? 'Maximum of 2 blank (?) tiles reached.'
                : undefined
            }
            submitLabel="Find words"
            showSubmitButton
            align="center"
          />
          <div
            className="flex flex-wrap items-center justify-center md:justify-start gap-gutter-sm"
            role="group"
            aria-label="Word tool shortcuts"
          >
            <a
              href="/five-letter/"
              className="inline-flex items-center justify-center min-h-12 px-gutter-lg rounded-full bg-surface-container-low text-on-surface border border-outline font-label text-label-md hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-tile-press"
            >
              5-letter helper
            </a>
            <a
              href="/finder/?mode=starts"
              className="inline-flex items-center justify-center min-h-12 px-gutter-lg rounded-full bg-surface-container-low text-on-surface border border-outline font-label text-label-md hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-tile-press"
            >
              Starts with
            </a>
            <a
              href="/finder/?mode=ends"
              className="inline-flex items-center justify-center min-h-12 px-gutter-lg rounded-full bg-surface-container-low text-on-surface border border-outline font-label text-label-md hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-tile-press"
            >
              Ends with
            </a>
            <a
              href={input ? `/anagram/?q=${encodeURIComponent(input)}` : '/anagram/'}
              className="inline-flex items-center justify-center min-h-12 px-gutter-lg rounded-full bg-surface-container-low text-on-surface border border-outline font-label text-label-md hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-tile-press"
            >
              Anagram
            </a>
          </div>
        </div>
      ) : (
        <TileRackInput
          value={input}
          onChange={(next) => {
            void preloadWordGrid();
            setInput(next);
          }}
          onSubmit={handleSubmit}
          label={
            isAnagram
              ? 'Type up to 15 letters or ? for exact anagrams'
              : 'Type up to 15 letters or ? for a blank tile'
          }
          helperHint={
            hasQuery && (input.match(/\?/g)?.length ?? 0) >= 2
              ? 'Maximum of 2 blank (?) tiles reached.'
              : undefined
          }
          submitLabel={isAnagram ? 'Find anagrams' : 'Find words'}
          showSubmitButton
          align={isAnagram ? 'left' : 'center'}
        />
      )}

      {/* Live Results Section (Placed directly below input; ads strictly below results or in desktop sidebar) */}
      {hasQuery ? (
        <section
          ref={resultsRef}
          aria-label="Matching words"
          aria-live="polite"
          className={`${useHeroGrid ? 'md:col-span-12 md:row-start-3 ' : ''}flex flex-col gap-gutter-lg pt-gutter-sm border-t border-outline`}
        >
          {offlineError ? (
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
                title={`No words found from ${result.input}`}
                description={
                  isAnagram
                    ? 'No exact-length words use all of those letters. Try adding a ? blank tile or using Unscramble for shorter words.'
                    : 'Try adding a ? blank tile or changing your letters to see matching words.'
                }
                actionLabel={
                  (input.match(/\?/g)?.length ?? 0) < 2 && input.length < 15
                    ? 'Add blank (?)'
                    : 'Clear letters'
                }
                onAction={() => {
                  if ((input.match(/\?/g)?.length ?? 0) < 2 && input.length < 15) {
                    setInput((prev) => sanitizeRackInput(`${prev}?`));
                  } else {
                    setInput('');
                  }
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl items-start">
                <div className="md:col-span-8 flex flex-col gap-gutter-lg min-w-0">
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-headline-lg text-on-surface tabular-nums text-balance">
                      {result.total.toLocaleString('en-US')} {result.total === 1 ? 'word' : 'words'} from{' '}
                      {result.input}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {sort === 'common'
                        ? 'Longest first, most common words at the top of each group. Tap any word to copy.'
                        : 'Longest first, sorted A to Z within each group. Tap any word to copy.'}
                    </p>
                  </div>

                  {/* Mobile Sort + Min-length controls */}
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <SortToggle sort={sort} onChange={setSort} />
                    {!isAnagram && input.length >= 3 ? (
                      <button
                        type="button"
                        aria-pressed={includeTwoLetter}
                        onClick={() => setIncludeTwoLetter((v) => !v)}
                        className={`min-h-12 px-gutter-lg rounded-full border font-label text-label-md transition-colors duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                          includeTwoLetter
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-low text-on-surface border-outline hover:border-primary'
                        }`}
                      >
                        2-letter words
                      </button>
                    ) : null}
                  </div>

                  {/* Sticky sideways-scrolling length jump chips (mobile only; desktop uses sidebar) */}
                  {result.groups.length > 1 ? (
                    <div
                      className="md:hidden sticky top-16 z-20 -mx-gutter-lg px-gutter-lg py-gutter-sm bg-surface border-b border-outline flex items-center gap-gutter-sm overflow-x-auto"
                      role="group"
                      aria-label="Jump to word length"
                    >
                      {result.groups.map((g, idx) => (
                        <a
                          key={g.length}
                          href={`#len-${g.length}`}
                          className={`shrink-0 inline-flex items-center gap-gutter-xs min-h-12 px-gutter-lg rounded-full font-label text-label-md whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                            idx === 0
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface-container-low text-on-surface border border-outline hover:border-primary'
                          }`}
                        >
                          <span>{g.length} letters</span>
                          <span className="font-label text-label-sm tabular-nums opacity-90">
                            {g.words.length}
                          </span>
                        </a>
                      ))}
                    </div>
                  ) : null}

                  {/* Word Length Groups */}
                  <div className="flex flex-col gap-gutter-xl">
                    {result.groups.map((group) => {
                      const isExpanded = Boolean(expandedLengths[group.length]);
                      const visibleWords = isExpanded
                        ? group.words
                        : group.words.slice(0, INITIAL_GROUP_CAP);
                      const hasMore = group.words.length > visibleWords.length;

                      return (
                        <section
                          key={group.length}
                          id={`len-${group.length}`}
                          className="flex flex-col gap-gutter-md scroll-mt-32 md:scroll-mt-16"
                        >
                          <div className="flex flex-col gap-gutter-xs">
                            <div className="flex items-baseline justify-between gap-gutter-sm">
                              <h3 className="font-headline text-headline-sm text-on-surface">
                                {group.length}-letter words
                              </h3>
                              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                                {group.words.length} {group.words.length === 1 ? 'word' : 'words'}
                              </span>
                            </div>
                            {group.length === result.input.length ? (
                              <p className="font-body text-body-sm text-on-surface-variant">
                                Uses all {result.input.length} tiles
                              </p>
                            ) : null}
                          </div>

                          <Suspense
                            fallback={
                              <PlainWordGridFallback
                                words={visibleWords}
                                onCopy={copyWord}
                                useTileStrip={group.length >= 7}
                              />
                            }
                          >
                            <LazyWordGrid
                              words={visibleWords}
                              onCopy={copyWord}
                              useTileStrip={group.length >= 7}
                            />
                          </Suspense>

                          {hasMore ? (
                            <button
                              type="button"
                              onClick={() => toggleGroupExpand(group.length)}
                              className="w-full min-h-12 px-gutter-lg rounded-full bg-surface border border-outline hover:border-primary font-label text-label-md text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                            >
                              Show all {group.words.length} ({group.length}-letter)
                            </button>
                          ) : null}
                        </section>
                      );
                    })}
                  </div>

                  {/* Mobile Reserved Ad Slot strictly below all results */}
                  <AdSlot variant="mobile" className="mt-gutter-md" />
                </div>

                {/* Desktop Sidebar with Length Summary + Reserved 300x250 Ad */}
                <aside className="hidden md:flex md:col-span-4 flex-col gap-gutter-lg sticky top-gutter-xl">
                  <div className="rounded-card bg-surface-container-low border border-outline p-gutter-lg flex flex-col gap-gutter-sm">
                    <h3 className="font-headline text-headline-sm text-on-surface">By word length</h3>
                    <div className="flex flex-col gap-gutter-xs">
                      {result.groups.map((g) => (
                        <a
                          key={g.length}
                          href={`#len-${g.length}`}
                          className="min-h-12 px-gutter-md rounded-tile bg-surface border border-outline hover:border-primary flex items-center justify-between font-label text-label-md text-on-surface"
                        >
                          <span>{g.length}-letter words</span>
                          <span className="text-primary tabular-nums">{g.words.length}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                  <AdSlot variant="desktop-sidebar" />
                </aside>
              </div>
            )
          ) : loading ? (
            <p className="font-body text-body-md text-on-surface-variant">Checking word list…</p>
          ) : null}
        </section>
      ) : null}

      <Toast message={copiedWord ? `Copied ${copiedWord}` : null} />
    </div>
  );
}
