export type AdSlotVariant = 'mobile' | 'desktop-sidebar' | 'desktop-tall';

export const AD_VARIANT_SPECS: Record<
  AdSlotVariant,
  {
    heightPx: number;
    containerClass: string;
    insStyle: string;
    isResponsive: boolean;
  }
> = {
  mobile: {
    heightPx: 280,
    containerClass: 'flex lg:hidden w-full max-w-[360px] mx-auto my-8',
    insStyle: 'display:block;width:100%;height:280px;',
    isResponsive: true,
  },
  'desktop-sidebar': {
    heightPx: 250,
    containerClass: 'hidden lg:flex w-[300px] mx-auto my-8',
    insStyle: 'display:block;width:300px;height:250px;',
    isResponsive: false,
  },
  'desktop-tall': {
    heightPx: 600,
    containerClass: 'hidden lg:flex w-[300px] mx-auto my-8',
    insStyle: 'display:block;width:300px;height:600px;',
    isResponsive: false,
  },
};

const metaEnv =
  typeof import.meta !== 'undefined'
    ? (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env
    : undefined;

export function isAdsEnabled(): boolean {
  const raw =
    metaEnv?.PUBLIC_ADS_ENABLED ??
    (typeof process !== 'undefined' ? process.env?.PUBLIC_ADS_ENABLED : undefined);
  return raw === 'true';
}

export const DEFAULT_ADSENSE_CLIENT = 'ca-pub-2329265962864569';

export function getAdSenseClient(): string {
  const raw =
    metaEnv?.PUBLIC_ADSENSE_CLIENT ??
    (typeof process !== 'undefined' ? process.env?.PUBLIC_ADSENSE_CLIENT : undefined) ??
    '';
  return raw.trim() || DEFAULT_ADSENSE_CLIENT;
}

export function extractPublisherId(client: string): string {
  const trimmed = client.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('ca-') ? trimmed.slice(3) : trimmed;
}

export function buildAdsTxtLine(client: string): string {
  const pubId = extractPublisherId(client);
  if (!pubId) return '';
  return `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
}

/**
 * Guarantees at most one AdSense push per slot per page load across searches/re-renders.
 */
export function pushAdSlotOnce(insElement: HTMLElement | null, slotId: string): void {
  if (typeof window === 'undefined' || !insElement) return;
  const win = window as Window & {
    adsbygoogle?: unknown[];
    __llPushedAdSlots?: Set<string>;
  };
  if (!win.__llPushedAdSlots) {
    win.__llPushedAdSlots = new Set<string>();
  }
  if (insElement.dataset.llAdPushed === 'true' || win.__llPushedAdSlots.has(slotId)) {
    return;
  }
  insElement.dataset.llAdPushed = 'true';
  win.__llPushedAdSlots.add(slotId);
  try {
    win.adsbygoogle = win.adsbygoogle || [];
    win.adsbygoogle.push({});
  } catch {
    // Ignore AdSense load errors cleanly
  }
}
