interface AdSlotProps {
  variant: 'mobile' | 'desktop-sidebar';
  className?: string;
}

export function AdSlot({ variant, className = '' }: AdSlotProps) {
  const sizeClass =
    variant === 'mobile'
      ? 'flex w-[320px] h-[100px] lg:hidden mx-auto'
      : 'hidden lg:flex w-[300px] h-[250px]';

  return (
    <aside
      aria-label="Advertisements"
      className={`${sizeClass} rounded-card bg-surface-container-low border border-outline flex-col items-center justify-center shrink-0 select-none ${className}`}
    >
      <span className="font-label text-label-sm text-on-surface-variant">Advertisements</span>
    </aside>
  );
}
