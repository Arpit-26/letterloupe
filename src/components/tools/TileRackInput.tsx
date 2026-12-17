import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { MAX_RACK_BLANKS, MAX_RACK_LENGTH, sanitizeRackInput } from '../../lib/word-engine/parse';

interface TileRackInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit?: () => void;
  label?: string;
  helperHint?: string;
  submitLabel?: string;
  showSubmitButton?: boolean;
  align?: 'center' | 'left';
}

export function TileRackInput({
  value,
  onChange,
  onSubmit,
  label = 'Type up to 15 letters or ? for a blank tile',
  helperHint,
  submitLabel = 'Find words',
  showSubmitButton = false,
  align = 'left',
}: TileRackInputProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  // Preserve any characters typed into SSR input before React hydration completed.
  useEffect(() => {
    const domVal = inputRef.current?.value;
    if (domVal && !value) {
      const cleaned = sanitizeRackInput(domVal, MAX_RACK_LENGTH, MAX_RACK_BLANKS);
      if (cleaned) onChange(cleaned);
    }
    // Only check once on initial hydration mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clean = sanitizeRackInput(value, MAX_RACK_LENGTH, MAX_RACK_BLANKS);
  const blankCount = (clean.match(/\?/g) ?? []).length;
  const canAddBlank = clean.length < MAX_RACK_LENGTH && blankCount < MAX_RACK_BLANKS;

  // Show at least 6 tile slots (matching Stitch), expanding up to 15 as the user types.
  const slotCount = Math.max(6, Math.min(MAX_RACK_LENGTH, clean.length + 1));
  const caretIndex = Math.min(clean.length, MAX_RACK_LENGTH - 1);

  const handleInputChange = (raw: string) => {
    onChange(sanitizeRackInput(raw, MAX_RACK_LENGTH, MAX_RACK_BLANKS));
  };

  const handleAddBlank = () => {
    if (!canAddBlank) {
      inputRef.current?.focus();
      return;
    }
    onChange(sanitizeRackInput(`${clean}?`, MAX_RACK_LENGTH, MAX_RACK_BLANKS));
    inputRef.current?.focus();
  };

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  const alignClass = align === 'center' ? 'text-center md:text-left' : 'text-left';

  return (
    <form
      className="flex flex-col gap-gutter-md"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <div className="flex flex-col gap-gutter-sm">
        <div className={`flex items-center justify-between gap-gutter-sm ${alignClass}`}>
          <label htmlFor={inputId} className="font-label text-label-sm md:text-label-md text-on-surface-variant w-full">
            {label}
          </label>
          {clean.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear letters"
              className="inline-flex items-center justify-center min-w-12 min-h-12 -my-3 px-gutter-sm rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer shrink-0"
            >
              <X size={16} aria-hidden="true" />
              <span className="ml-1">Clear</span>
            </button>
          ) : null}
        </div>

        <div className="flex items-start gap-gutter-xs sm:gap-gutter-sm">
          {/* Single native input overlaid on the tile rack so touch, paste, screen readers, and focus work natively */}
          <div
            className="relative flex-1 min-w-0"
            onClick={() => inputRef.current?.focus()}
          >
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              inputMode="text"
              maxLength={MAX_RACK_LENGTH}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={clean}
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              aria-describedby={helperHint ? `${inputId}-hint` : undefined}
              className="peer absolute inset-0 z-10 w-full h-full opacity-0 cursor-text"
            />

            <div
              aria-hidden="true"
              className={`flex flex-wrap gap-gutter-xs ${
                align === 'center' ? 'justify-center md:justify-start' : 'justify-start'
              } rounded-tile p-0.5 transition-shadow ${
                focused ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface' : ''
              }`}
            >
              {Array.from({ length: slotCount }, (_, idx) => {
                const ch = clean[idx] ?? '';
                const isCaret = idx === caretIndex && !ch;
                const isBlankTile = ch === '?';

                return (
                  <div
                    key={idx}
                    className={`w-11 h-14 rounded-tile flex items-center justify-center font-tile text-tile-lg select-none transition-transform duration-tile-press ${
                      isCaret
                        ? 'bg-primary border border-primary border-b-[7px] border-b-primary-edge text-on-primary'
                        : ch
                          ? `bg-surface border border-outline border-b-[7px] border-b-tile-edge ${
                              isBlankTile ? 'text-primary' : 'text-on-surface'
                            }`
                          : 'bg-surface border border-tile-edge-strong border-b-[7px] border-b-tile-edge-strong text-on-surface'
                    }`}
                  >
                    {isCaret ? (
                      <span className="inline-block w-0.5 h-6 bg-on-primary rounded-full" />
                    ) : (
                      ch
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddBlank}
            disabled={!canAddBlank}
            aria-label={
              canAddBlank
                ? `Add blank wildcard tile (${MAX_RACK_BLANKS - blankCount} left)`
                : 'Maximum 2 blank tiles reached'
            }
            className="w-12 h-14 shrink-0 rounded-tile bg-surface-container-low border border-tile-edge-strong border-b-[7px] border-b-tile-edge-strong flex items-center justify-center font-tile text-tile-lg text-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:translate-y-0.5 transition-transform duration-tile-press disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            ?
          </button>
        </div>

        {helperHint ? (
          <p id={`${inputId}-hint`} className={`font-body text-body-sm text-on-surface-variant ${alignClass}`}>
            {helperHint}
          </p>
        ) : null}
      </div>

      {showSubmitButton ? (
        <div>
          <button
            type="submit"
            className="w-full md:w-auto inline-flex items-center justify-center min-h-[56px] px-10 rounded-full bg-primary text-on-primary font-label text-label-lg border-b-4 border-primary-edge hover:opacity-95 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-transform duration-tile-press ease-tile-press cursor-pointer"
          >
            {submitLabel}
          </button>
        </div>
      ) : null}
    </form>
  );
}
