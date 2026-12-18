import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildAdsTxtLine, extractPublisherId, getAdSlotId } from '../src/lib/ads';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

describe('Phase 6 AdSense helper, gated rendering, ads.txt, and no-ad pages', () => {
  it('formats publisher ID and ads.txt cleanly and reads slot env vars by group', () => {
    expect(extractPublisherId('ca-pub-1234567890123456')).toBe('pub-1234567890123456');
    expect(extractPublisherId('pub-9876543210987654')).toBe('pub-9876543210987654');
    expect(buildAdsTxtLine('ca-pub-1234567890123456')).toBe(
      'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n'
    );
    expect(buildAdsTxtLine('')).toBe('');

    const prevHome = process.env.PUBLIC_AD_SLOT_HOME;
    const prevResults = process.env.PUBLIC_AD_SLOT_RESULTS;
    const prevList = process.env.PUBLIC_AD_SLOT_LIST;
    try {
      process.env.PUBLIC_AD_SLOT_HOME = '111111';
      process.env.PUBLIC_AD_SLOT_RESULTS = '222222';
      process.env.PUBLIC_AD_SLOT_LIST = '333333';
      expect(getAdSlotId('home')).toBe('111111');
      expect(getAdSlotId('results')).toBe('222222');
      expect(getAdSlotId('list')).toBe('333333');
    } finally {
      if (prevHome === undefined) delete process.env.PUBLIC_AD_SLOT_HOME;
      else process.env.PUBLIC_AD_SLOT_HOME = prevHome;
      if (prevResults === undefined) delete process.env.PUBLIC_AD_SLOT_RESULTS;
      else process.env.PUBLIC_AD_SLOT_RESULTS = prevResults;
      if (prevList === undefined) delete process.env.PUBLIC_AD_SLOT_LIST;
      else process.env.PUBLIC_AD_SLOT_LIST = prevList;
    }
  });

  it('never renders ad boxes, labels, or AdSense slots when PUBLIC_ADS_ENABLED or slot IDs are unset', () => {
    if (process.env.PUBLIC_ADS_ENABLED === 'true') return;

    const checkedPages = [
      'index.html',
      'five-letter/index.html',
      'finder/index.html',
      'anagram/index.html',
      'word-checker/index.html',
      'words/index.html',
      'words/5-letter/starting-with-a/index.html',
      'words/8-letter/containing-e/index.html',
      'about/index.html',
      'contact/index.html',
      'privacy/index.html',
      'terms/index.html',
      'more/index.html',
      'word-stats/index.html',
    ];

    for (const rel of checkedPages) {
      const html = fs.readFileSync(path.join(DIST_DIR, rel), 'utf8');
      expect(html, `${rel} missing AdSense verification script`).toContain(
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2329265962864569'
      );
      expect(html, `${rel} contains ins.adsbygoogle`).not.toContain('class="adsbygoogle"');
      expect(html, `${rel} contains data-ad-wrapper`).not.toContain('data-ad-wrapper=');
      expect(html, `${rel} contains Advertisements`).not.toContain('Advertisements');
    }

    expect(fs.existsSync(path.join(DIST_DIR, 'ads.txt'))).toBe(true);
    const adsTxt = fs.readFileSync(path.join(DIST_DIR, 'ads.txt'), 'utf8');
    const expectedLine = 'google.com, pub-2329265962864569, DIRECT, f08c47fec0942fa0';
    expect(adsTxt.split(expectedLine).length - 1).toBe(1);
    expect(adsTxt).toContain('# ads.txt for https://letterloupe.pages.dev/');
  });

  it('never renders ad slots on About, Contact, Privacy, Terms, or More even with ads enabled', () => {
    for (const rel of [
      'about/index.html',
      'contact/index.html',
      'privacy/index.html',
      'terms/index.html',
      'more/index.html',
    ]) {
      const html = fs.readFileSync(path.join(DIST_DIR, rel), 'utf8');
      expect(html, `${rel} should never include ad wrapper`).not.toContain('data-ad-wrapper=');
      expect(html, `${rel} should never include ins.adsbygoogle`).not.toContain('class="adsbygoogle"');
    }
  });
});
