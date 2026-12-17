import type { SortOrder } from '../../lib/word-engine/types';

interface SortToggleProps {
  sort: SortOrder;
  onChange: (nextSort: SortOrder) => void;
}

export function SortToggle({ sort, onChange }: SortToggleProps) {
  return (
    <div
      role="group"
      aria-label="Sort order"
      className="inline-flex self-start items-center p-1 rounded-full bg-surface-container-low border border-outline gap-1"
    >
      <button
        type="button"
        aria-pressed={sort === 'common'}
        onClick={() => onChange('common')}
        className={`min-h-12 px-gutter-lg rounded-full font-label text-label-md transition-colors duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
          sort === 'common'
            ? 'bg-primary text-on-primary'
            : 'text-on-surface-variant hover:text-on-surface'
        }`}
      >
        Common first
      </button>
      <button
        type="button"
        aria-pressed={sort === 'az'}
        onClick={() => onChange('az')}
        className={`min-h-12 px-gutter-lg rounded-full font-label text-label-md transition-colors duration-tile-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
          sort === 'az'
            ? 'bg-primary text-on-primary'
            : 'text-on-surface-variant hover:text-on-surface'
        }`}
      >
        A to Z
      </button>
    </div>
  );
}
