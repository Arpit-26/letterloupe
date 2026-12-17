export function getSiteUrl(): string {
  const metaEnv =
    typeof import.meta !== 'undefined'
      ? (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env
      : undefined;

  const rawSite =
    metaEnv?.PUBLIC_SITE_URL ??
    (typeof process !== 'undefined' ? process.env?.PUBLIC_SITE_URL : undefined) ??
    'https://letterloupe.pages.dev';

  return rawSite.trim().replace(/\/+$/, '') || 'https://letterloupe.pages.dev';
}

/**
 * Single source of truth for the canonical site origin.
 */
export const SITE = getSiteUrl();

export const SITE_NAME = 'LetterLoupe';

/**
 * Resolves a root-relative path against the single configured SITE origin.
 */
export function buildAbsoluteUrl(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return new URL(normalized, `${SITE}/`).href;
}
