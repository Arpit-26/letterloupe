import { Check } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 z-50 pointer-events-none"
    >
      <div className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-12 rounded-full bg-on-surface text-surface font-label text-label-md border border-outline shadow-md">
        <Check size={16} strokeWidth={2.5} aria-hidden="true" />
        <span>{message}</span>
      </div>
    </div>
  );
}
