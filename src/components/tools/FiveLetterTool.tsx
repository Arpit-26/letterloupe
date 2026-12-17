import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Check, CornerDownLeft, Delete, RotateCcw } from 'lucide-react';
import { getWordEngine } from '../../lib/word-engine/client';
import type {
  FiveLetterResult,
  HelperCell,
  HelperTileState,
  SortOrder,
} from '../../lib/word-engine/types';
import { AdSlot } from './AdSlot';
import { LazyWordGrid, PlainWordGrid, preloadWordGrid } from './PlainWordGrid';
import { SortToggle } from './SortToggle';
import { StateNotice } from './StateNotice';
import { Toast } from './Toast';
import { useCopyToast } from './useCopyToast';

const MAX_ROWS = 6;
const INITIAL_PREVIEW_CAP = 18;

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
] as const;

const STATE_ORDER: HelperTileState[] = ['miss', 'right', 'wrong'];

const STATE_META: Record<
  HelperTileState,
  { label: string; tileClass: string; keyClass: string }
> = {
  right: {
    label: 'right spot',
    tileClass: 'bg-helper-right text-on-helper-right border border-helper-right',
    keyClass: 'bg-helper-right text-on-helper-right border border-helper-right',
  },
  wrong: {
    label: 'wrong spot',
    tileClass: 'bg-helper-wrong text-on-helper-wrong border border-helper-wrong',
    keyClass: 'bg-helper-wrong text-on-helper-wrong border border-helper-wrong',
  },
  miss: {
    label: 'not in word',
    tileClass: 'bg-helper-miss text-on-helper-miss border border-helper-miss',
    keyClass: 'bg-helper-miss text-on-helper-miss border border-helper-miss',
  },
};

const STATE_PRIORITY: Record<HelperTileState, number> = {
  miss: 1,
  wrong: 2,
  right: 3,
};

export default function FiveLetterTool() {
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<HelperCell[][]>([[]]);
  const [sort, setSort] = useState<SortOrder>('common');
  const [showAll, setShowAll] = useState(false);
  const [result, setResult] = useState<FiveLetterResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const reqSeqRef = useRef(0);
  const { copiedWord, copyWord } = useCopyToast();

  const completedRows = useMemo(
    () => rows.filter((row) => row.length === 5),
    [rows]
  );

  useEffect(() => {
    setReady(true);
  }, []);

  const handleLetter = useCallback((letter: string) => {
    const ch = letter.toUpperCase();
    if (!/^[A-Z]$/.test(ch)) return;
    void preloadWordGrid();
    getWordEngine().preload([5]).catch(() => {});
    setRows((prev) => {
      const next = prev.map((r) => [...r]);
      const lastIdx = next.length - 1;
      if (next[lastIdx].length < 5) {
        next[lastIdx].push({ letter: ch, state: 'miss' });
        return next;
      }
      if (next.length < MAX_ROWS) {
        next.push([{ letter: ch, state: 'miss' }]);
        return next;
      }
      return prev;
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setRows((prev) => {
      const next = prev.map((r) => [...r]);
      const lastIdx = next.length - 1;
      if (next[lastIdx].length > 0) {
        next[lastIdx].pop();
        return next;
      }
      if (next.length > 1) {
        next.pop();
        next[next.length - 1].pop();
        return next;
      }
      return prev;
    });
  }, []);

  const handleEnter = useCallback(() => {
    setRows((prev) => {
      const last = prev[prev.length - 1];
      if (last.length === 5 && prev.length < MAX_ROWS) {
        return [...prev, []];
      }
      return prev;
    });
  }, []);

  const handleCycleTile = useCallback((rowIndex: number, colIndex: number) => {
    setRows((prev) =>
      prev.map((row, rIdx) => {
        if (rIdx !== rowIndex) return row;
        return row.map((cell, cIdx) => {
          if (cIdx !== colIndex) return cell;
          const idx = STATE_ORDER.indexOf(cell.state);
          const nextState = STATE_ORDER[(idx + 1) % STATE_ORDER.length];
          return { ...cell, state: nextState };
        });
      })
    );
  }, []);

  const handleReset = useCallback(() => {
    setRows([[]]);
    setShowAll(false);
    setResult(null);
  }, []);

  // Support physical keyboard typing, Enter, and Backspace.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        // Only intercept Enter when user is not focused on a clickable control.
        if (tag !== 'BUTTON' && tag !== 'A') {
          e.preventDefault();
          handleEnter();
        }
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleLetter(e.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleEnter, handleLetter]);

  // Query Web Worker whenever completed rows or sort order changes.
  useEffect(() => {
    if (completedRows.length === 0) {
      setResult(null);
      setLoading(false);
      setOfflineError(false);
      return;
    }

    const seq = ++reqSeqRef.current;
    setLoading(true);
    setOfflineError(false);
    setShowAll(false);

    getWordEngine()
      .fiveLetter(completedRows, sort)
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
  }, [completedRows, sort, retryToken]);

  // Compute keyboard highlight state per letter across completed rows.
  const keyStates = useMemo(() => {
    const map: Record<string, HelperTileState> = {};
    for (const row of completedRows) {
      for (const cell of row) {
        const cur = map[cell.letter];
        if (!cur || STATE_PRIORITY[cell.state] > STATE_PRIORITY[cur]) {
          map[cell.letter] = cell.state;
        }
      }
    }
    return map;
  }, [completedRows]);

  const hasAnyLetter = rows.some((r) => r.length > 0);
  const displayRowsCount = Math.min(
    MAX_ROWS,
    Math.max(2, rows.length + (rows[rows.length - 1].length === 5 && rows.length < MAX_ROWS ? 1 : 0))
  );
  const activeRowIndex = rows.length - 1;
  const activeColIndex = rows[activeRowIndex].length;

  const visibleWords = useMemo(() => {
    if (!result) return [];
    return showAll ? result.words : result.words.slice(0, INITIAL_PREVIEW_CAP);
  }, [result, showAll]);

  return (
    <div data-tool="five-letter" data-ready={ready ? 'true' : 'false'} className="flex flex-col gap-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Column: Guess Grid + Legend + Keyboard */}
        <section
          aria-label="Guess grid and keyboard"
          className="lg:col-span-7 flex flex-col items-center gap-gutter-lg"
        >
          <div className="flex flex-col gap-gutter-sm w-full max-w-[320px] md:max-w-[380px]">
            {Array.from({ length: displayRowsCount }, (_, rIdx) => {
              const row = rows[rIdx] ?? [];
              return (
                <div key={rIdx} className="grid grid-cols-5 gap-gutter-sm">
                  {Array.from({ length: 5 }, (_, cIdx) => {
                    const cell = row[cIdx];
                    const isActiveSlot = rIdx === activeRowIndex && cIdx === activeColIndex;

                    if (cell) {
                      const meta = STATE_META[cell.state];
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          data-row={rIdx}
                          data-col={cIdx}
                          data-state={cell.state}
                          onClick={() => handleCycleTile(rIdx, cIdx)}
                          aria-label={`${cell.letter}, ${meta.label}. Tap to change color.`}
                          className={`helper-tile relative h-14 md:h-16 rounded-tile flex items-center justify-center font-tile text-tile-lg active:translate-y-0.5 transition-transform duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer ${meta.tileClass}`}
                        >
                          <span>{cell.letter}</span>
                          {cell.state === 'right' ? (
                            <Check
                              size={12}
                              strokeWidth={2.75}
                              className="absolute top-1 right-1"
                              aria-hidden="true"
                            />
                          ) : cell.state === 'wrong' ? (
                            <ArrowLeftRight
                              size={12}
                              strokeWidth={2.5}
                              className="absolute top-1 right-1"
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    }

                    return (
                      <div
                        key={cIdx}
                        aria-hidden="true"
                        className={`h-14 md:h-16 rounded-tile bg-surface flex items-center justify-center font-tile text-tile-lg ${
                          isActiveSlot
                            ? 'border-2 border-primary border-b-[7px] border-b-primary-edge'
                            : 'border border-tile-edge-strong border-b-[7px] border-b-tile-edge-strong'
                        }`}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* One-line Tile Legend + Reset */}
          <div className="flex flex-wrap items-center justify-center gap-x-gutter-md gap-y-gutter-xs" aria-label="Tile color legend">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-5 h-5 rounded-md bg-helper-right text-on-helper-right flex items-center justify-center shrink-0" aria-hidden="true">
                <Check size={13} strokeWidth={2.5} />
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">Right spot</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-5 h-5 rounded-md bg-helper-wrong text-on-helper-wrong flex items-center justify-center shrink-0" aria-hidden="true">
                <ArrowLeftRight size={13} strokeWidth={2.5} />
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">Wrong spot</span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-5 h-5 rounded-md bg-helper-miss shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm text-on-surface-variant">Not in word</span>
            </span>
          </div>

          {hasAnyLetter ? (
            <div className="flex items-center justify-center gap-gutter-sm">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-gutter-xs min-h-12 px-gutter-lg rounded-full bg-surface-container-low border border-outline hover:border-primary font-label text-label-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>Clear guesses</span>
              </button>
              {rows[activeRowIndex].length === 5 && rows.length < MAX_ROWS ? (
                <button
                  type="button"
                  onClick={handleEnter}
                  className="inline-flex items-center gap-gutter-xs min-h-12 px-gutter-lg rounded-full bg-primary text-on-primary border-b-4 border-primary-edge font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                  <span>Add guess</span>
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Interactive QWERTY Keyboard (48px key height) */}
          <div aria-label="Letter keyboard" className="w-full max-w-[480px] flex flex-col gap-gutter-xs">
            <div className="grid grid-cols-10 gap-gutter-xs">
              {KEYBOARD_ROWS[0].map((key) => {
                const state = keyStates[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleLetter(key)}
                    className={`h-12 rounded-sm font-label text-label-md active:translate-y-0.5 transition-transform duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                      state
                        ? STATE_META[state].keyClass
                        : 'bg-surface border border-outline border-b-[4px] border-b-tile-edge text-on-surface hover:border-primary'
                    }`}
                  >
                    {key}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-9 gap-gutter-xs px-gutter-md">
              {KEYBOARD_ROWS[1].map((key) => {
                const state = keyStates[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleLetter(key)}
                    className={`h-12 rounded-sm font-label text-label-md active:translate-y-0.5 transition-transform duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                      state
                        ? STATE_META[state].keyClass
                        : 'bg-surface border border-outline border-b-[4px] border-b-tile-edge text-on-surface hover:border-primary'
                    }`}
                  >
                    {key}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-9 gap-gutter-xs">
              {KEYBOARD_ROWS[2].map((key) => {
                if (key === 'ENTER') {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={handleEnter}
                      aria-label="Enter guess"
                      className="h-12 rounded-sm bg-primary text-on-primary border-b-[4px] border-b-primary-edge flex items-center justify-center active:translate-y-0.5 transition-transform duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                    >
                      <CornerDownLeft size={18} aria-hidden="true" />
                    </button>
                  );
                }
                if (key === 'BACK') {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={handleBackspace}
                      aria-label="Backspace"
                      className="h-12 rounded-sm bg-surface-container-low border border-outline text-on-surface flex items-center justify-center hover:border-primary active:translate-y-0.5 transition-transform duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                    >
                      <Delete size={18} aria-hidden="true" />
                    </button>
                  );
                }
                const state = keyStates[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleLetter(key)}
                    className={`h-12 rounded-sm font-label text-label-md active:translate-y-0.5 transition-transform duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                      state
                        ? STATE_META[state].keyClass
                        : 'bg-surface border border-outline border-b-[4px] border-b-tile-edge text-on-surface hover:border-primary'
                    }`}
                  >
                    {key}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column (Desktop) / Below (Mobile): Possible Answers Card + Desktop Ad */}
        <section
          aria-label="Possible answers"
          aria-live="polite"
          className="lg:col-span-5 flex flex-col gap-gutter-lg min-w-0"
        >
          {offlineError ? (
            <StateNotice
              kind="offline"
              title="5-letter word list unavailable offline"
              description="The 5-letter dictionary could not be loaded offline. Reconnect and try again."
              actionLabel="Retry"
              onAction={() => setRetryToken((t) => t + 1)}
            />
          ) : completedRows.length === 0 ? (
            <div className="rounded-card bg-surface-container-low border border-outline p-gutter-lg flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-on-surface">How it works</h2>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                Type any 5-letter guess using your keyboard or the letter keys, then tap each tile to cycle between Not in word, Right spot, and Wrong spot.
              </p>
            </div>
          ) : result && result.total === 0 && !loading ? (
            <StateNotice
              kind="no-results"
              title="No matching 5-letter words"
              description="Check that no letter is marked both excluded and required in conflicting positions."
              actionLabel="Clear guesses"
              onAction={handleReset}
            />
          ) : result ? (
            <div className="rounded-card bg-surface-container-low border border-outline p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-sm text-on-surface tabular-nums">
                  {result.total.toLocaleString('en-US')} possible {result.total === 1 ? 'answer' : 'answers'}
                </h2>
              </div>

              <SortToggle sort={sort} onChange={setSort} />

              <Suspense
                fallback={
                  <PlainWordGrid
                    words={visibleWords}
                    onCopy={copyWord}
                    columnsClass="grid-cols-3"
                  />
                }
              >
                <LazyWordGrid
                  words={visibleWords}
                  onCopy={copyWord}
                  columnsClass="grid-cols-3"
                />
              </Suspense>

              {result.total > INITIAL_PREVIEW_CAP ? (
                <button
                  type="button"
                  onClick={() => setShowAll((s) => !s)}
                  className="w-full min-h-12 px-gutter-lg rounded-full bg-surface border border-outline hover:border-primary font-label text-label-md text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                  {showAll ? 'Show top 18' : `Show all ${result.total.toLocaleString('en-US')}`}
                </button>
              ) : null}
            </div>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant">Filtering 5-letter words…</p>
          )}

          {/* Mobile Ad strictly below answers card (never between grid and keyboard) */}
          <AdSlot variant="mobile" slot="five-letter-below-answers" />

          {/* Desktop Sidebar Ad (300x250 idle, 300x600 on results) strictly below answers */}
          <AdSlot
            variant={result ? 'desktop-tall' : 'desktop-sidebar'}
            slot="five-letter-sidebar"
          />
        </section>
      </div>

      <Toast message={copiedWord ? `Copied ${copiedWord}` : null} />
    </div>
  );
}
