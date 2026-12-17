import { useCallback, useEffect, useRef, useState } from 'react';

export function useCopyToast() {
  const [copiedWord, setCopiedWord] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const copyWord = useCallback(
    async (word: string) => {
      const upper = word.toUpperCase();
      let copied = false;
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(upper);
          copied = true;
        }
      } catch {
        copied = false;
      }

      if (!copied && typeof document !== 'undefined') {
        const textarea = document.createElement('textarea');
        textarea.value = upper;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
          const legacyCopy = (
            document as unknown as { execCommand?: (command: string) => boolean }
          ).execCommand;
          legacyCopy?.call(document, 'copy');
        } catch {
          // Best-effort fallback
        }
        document.body.removeChild(textarea);
      }

      clearTimer();
      setCopiedWord(upper);
      if (typeof window !== 'undefined') {
        timerRef.current = window.setTimeout(() => {
          setCopiedWord(null);
          timerRef.current = null;
        }, 2200);
      }
    },
    [clearTimer]
  );

  return { copiedWord, copyWord };
}
