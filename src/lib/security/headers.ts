/**
 * Builds the Content-Security-Policy directive string cleanly without blocking
 * third-party AdSense or external form submissions.
 */
export function buildCspHeader(formEndpoint = ''): string {
  const formSources = ["'self'"];
  const trimmed = formEndpoint.trim();
  if (trimmed) {
    try {
      const origin = new URL(trimmed).origin;
      if (origin && origin !== 'null' && !formSources.includes(origin)) {
        formSources.push(origin);
      }
    } catch {
      // Ignore malformed URLs cleanly
    }
  }

  return [
    "object-src 'none'",
    "base-uri 'self'",
    `form-action ${formSources.join(' ')}`,
    "frame-ancestors 'none'",
  ].join('; ');
}

/**
 * Generates the Cloudflare Pages / Workers Static Assets `_headers` file cleanly.
 */
export function buildCloudflareHeadersFile(formEndpoint = ''): string {
  const csp = buildCspHeader(formEndpoint);
  return [
    '/manifest.webmanifest',
    '  Content-Type: application/manifest+json',
    '',
    '/_astro/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/words/*.txt',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/words/meta.json',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/og/*.png',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/sw.js',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '',
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  X-Frame-Options: DENY',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    '  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload',
    `  Content-Security-Policy: ${csp}`,
    '',
  ].join('\n');
}
