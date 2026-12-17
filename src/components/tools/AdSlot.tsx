import { useEffect, useRef } from 'react';
import {
  AD_VARIANT_SPECS,
  getAdSenseClient,
  isAdsEnabled,
  pushAdSlotOnce,
  type AdSlotVariant,
} from '../../lib/ads';

interface AdSlotProps {
  slot?: string;
  variant: AdSlotVariant;
  className?: string;
}

export function AdSlot({ slot = 'letterloupe-tool-slot', variant, className = '' }: AdSlotProps) {
  const adsEnabled = isAdsEnabled();
  const adClient = getAdSenseClient();
  const spec = AD_VARIANT_SPECS[variant];
  const insRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!adsEnabled) return;
    pushAdSlotOnce(insRef.current, slot);
  }, [adsEnabled, slot]);

  if (!adsEnabled) {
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
          data-ad-slot={slot}
          data-ad-format={spec.isResponsive ? 'auto' : undefined}
          data-full-width-responsive={spec.isResponsive ? 'true' : undefined}
        />
      </div>
    </aside>
  );
}
