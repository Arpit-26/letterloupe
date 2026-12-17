import { WifiOff, SearchX } from 'lucide-react';

interface StateNoticeProps {
  kind: 'no-results' | 'offline';
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function StateNotice({
  kind,
  title,
  description,
  actionLabel,
  onAction,
}: StateNoticeProps) {
  return (
    <div
      role="status"
      className="rounded-card bg-surface-container-low border border-outline p-gutter-xl flex flex-col items-start gap-gutter-md"
    >
      <div className="flex items-center gap-gutter-md">
        <span className="w-11 h-11 rounded-tile bg-surface border border-outline text-primary flex items-center justify-center shrink-0">
          {kind === 'offline' ? (
            <WifiOff size={20} aria-hidden="true" />
          ) : (
            <SearchX size={20} aria-hidden="true" />
          )}
        </span>
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">{description}</p>
        </div>
      </div>

      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center min-h-12 px-gutter-xl rounded-full bg-primary text-on-primary font-label text-label-md border-b-4 border-primary-edge hover:opacity-95 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-transform duration-tile-press cursor-pointer"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
