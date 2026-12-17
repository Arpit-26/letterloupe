import type { CSSProperties } from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';

interface WordGridProps {
  words: string[];
  onCopy: (word: string) => void;
  useTileStrip?: boolean;
  columnsClass?: string;
}

const LAYOUT_TRANSITION = {
  duration: 0.2,
  ease: [0.2, 0, 0, 1] as const,
};

export function WordGrid({
  words,
  onCopy,
  useTileStrip = false,
  columnsClass = 'grid-cols-3 md:grid-cols-4',
}: WordGridProps) {
  if (useTileStrip) {
    return (
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation}>
          <m.div layout translate="no" className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm">
            {words.map((word, idx) => (
              <m.button
                key={word}
                layout="position"
                transition={LAYOUT_TRANSITION}
                type="button"
                onClick={() => onCopy(word)}
                aria-label={`Copy ${word}`}
                style={{ '--tile-delay': `${Math.min(idx * 25, 400)}ms` } as CSSProperties}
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
              </m.button>
            ))}
          </m.div>
        </LazyMotion>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <m.div layout translate="no" className={`grid ${columnsClass} gap-gutter-sm`}>
          {words.map((word, idx) => (
            <m.button
              key={word}
              layout="position"
              transition={LAYOUT_TRANSITION}
              type="button"
              onClick={() => onCopy(word)}
              aria-label={`Copy ${word}`}
              style={{ '--tile-delay': `${Math.min(idx * 25, 400)}ms` } as CSSProperties}
              className="tile-flip-in min-h-12 px-gutter-sm rounded-tile bg-surface-container-low border border-outline hover:border-primary active:translate-y-0.5 flex items-center justify-center font-tile text-tile-sm text-on-surface uppercase tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-transform duration-tile-press cursor-pointer"
            >
              {word}
            </m.button>
          ))}
        </m.div>
      </LazyMotion>
    </MotionConfig>
  );
}
