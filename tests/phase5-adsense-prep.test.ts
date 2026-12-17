import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCloudflareHeadersFile, buildCspHeader } from '../src/lib/security/headers';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

describe('Phase 5 AdSense readiness, privacy disclosures, CSP, and full-page loads', () => {
  it('builds permissive CSP with form-action origin and without blocking directives', () => {
    const cspDefault = buildCspHeader();
    expect(cspDefault).toContain("object-src 'none'");
    expect(cspDefault).toContain("base-uri 'self'");
    expect(cspDefault).toContain("frame-ancestors 'none'");
    expect(cspDefault).toContain("form-action 'self'");

    const cspWeb3Forms = buildCspHeader('https://api.web3forms.com/submit');
    expect(cspWeb3Forms).toContain("form-action 'self' https://api.web3forms.com");

    const cspFormspree = buildCspHeader('https://formspree.io/f/testform');
    expect(cspFormspree).toContain("form-action 'self' https://formspree.io");

    for (const removed of ['default-src', 'script-src', 'img-src', 'connect-src', 'frame-src']) {
      expect(cspWeb3Forms).not.toContain(removed);
    }

    const headersFile = buildCloudflareHeadersFile('https://api.web3forms.com/submit');
    expect(headersFile).toContain(
      "Content-Security-Policy: object-src 'none'; base-uri 'self'; form-action 'self' https://api.web3forms.com; frame-ancestors 'none'"
    );
  });

  it('includes Google Ads cookie opt-out links, Contact form section, and Cloudflare Pages in Privacy', () => {
    const privacy = fs.readFileSync(path.join(DIST_DIR, 'privacy/index.html'), 'utf8');
    expect(privacy).toContain('hosted as a static website on Cloudflare Pages');
    expect(privacy).toContain('Third-party vendors, including Google, use cookies to serve ads');
    expect(privacy).toContain('https://adssettings.google.com');
    expect(privacy).toContain('https://www.aboutads.info');
    expect(privacy).toContain('Contact form');
    expect(privacy).toContain('browser user agent and screen size');
    expect(privacy).toContain('deleted');
  });

  it('removes ClientRouter and hides all Advertisement placeholders when PUBLIC_ADS_ENABLED is unset', () => {
    const pages = ['index.html', 'five-letter/index.html', 'finder/index.html', 'anagram/index.html', 'word-checker/index.html', 'words/5-letter/starting-with-a/index.html'];
    for (const rel of pages) {
      const html = fs.readFileSync(path.join(DIST_DIR, rel), 'utf8');
      expect(html, `${rel} should not include ClientRouter`).not.toContain('ClientRouter');
      expect(html, `${rel} should not include astro-view-transitions`).not.toContain('astro-view-transitions');
      if (process.env.PUBLIC_ADS_ENABLED !== 'true') {
        expect(html, `${rel} should hide Advertisements when disabled`).not.toContain('Advertisements');
      }
    }
  });
});
