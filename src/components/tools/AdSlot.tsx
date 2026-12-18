import { useEffect, useRef } from 'react';
import {
  AD_VARIANT_SPECS,
  getAdSenseClient,
  getAdSlotId,
  isAdsEnabled,
  pushAdSlotOnce,
  type AdSlotGroup,
  type AdSlotVariant,
} from '../../lib/ads';

interface AdSlotProps {
  slot?: string;
  slotGroup?: AdSlotGroup;
  variant: AdSlotVariant;
  className?: string;
}

export function AdSlot({
  slot = 'letterloupe-tool-slot',
  slotGroup = 'results',
  variant,
  className = '',
}: AdSlotProps) {
  const slotId = getAdSlotId(slotGroup);
  const shouldRender = isAdsEnabled() && slotId.length > 0;
  const adClient = getAdSenseClient();
  const spec = AD_VARIANT_SPECS[variant];
  const insRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!shouldRender) return;
    pushAdSlotOnce(insRef.current, slot);
  }, [shouldRender, slot]);

  if (!shouldRender) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisements"
      data-ad-wrapper={variant}
      data-ad-slot-name={slot}
      className={`${spec.containerClass} flex-col items-center justify-center shrink-0 select-none ${className}`}
    >
      <p className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant mb-2">
        Advertisements
      </p>
      <div
        className="w-full rounded-card ring-1 ring-outline bg-surface-container-low/60 flex items-center justify-center"
        style={
          spec.isResponsive
            ? { minHeight: `${spec.heightPx}px` }
            : { minHeight: `${spec.heightPx}px`, height: `${spec.heightPx}px` }
        }
      >
        <ins
          ref={insRef}
          className="adsbygoogle"
          style={{
            display: 'block',
            width: spec.isResponsive ? '100%' : '300px',
            ...(spec.isResponsive
              ? { minHeight: `${spec.heightPx}px` }
              : { height: `${spec.heightPx}px` }),
          }}
          data-ad-client={adClient || undefined}
          data-ad-slot={slotId}
          data-ad-format={spec.isResponsive ? 'auto' : undefined}
          data-full-width-responsive={spec.isResponsive ? 'true' : undefined}
        />
      </div>
    </aside>
  );
}
