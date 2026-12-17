import { lazy } from 'react';

export const preloadWordGrid = () => import('./WordGrid');

export const LazyWordGrid = lazy(() =>
  preloadWordGrid().then((mod) => ({ default: mod.WordGrid }))
);

interface PlainWordGridProps {
  words: string[];
  onCopy: (word: string) => void;
  useTileStrip?: boolean;
  columnsClass?: string;
}

/**
 * Lightweight CSS-only fallback grid rendered while the Motion-enhanced WordGrid chunk loads.
 */
export function PlainWordGrid({
  words,
  onCopy,
  useTileStrip = false,
  columnsClass = 'grid-cols-3 md:grid-cols-4',
}: PlainWordGridProps) {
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
    <div className={`grid ${columnsClass} gap-gutter-sm`}>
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
