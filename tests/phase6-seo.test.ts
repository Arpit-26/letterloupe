import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { WORD_DATA_VERSION_ISO } from '../src/lib/seo/sitemap-lastmod';
import { SITE } from '../src/lib/site';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SITE_ORIGIN = SITE;
const ALWAYS_FORBIDDEN_TRADEMARKS = /\b(wordle|spelling bee)\b/i;
const GAME_NAMES_REGEX = /\b(scrabble|words with friends)\b/i;

function readDist(relPath: string): string {
  return fs.readFileSync(path.join(DIST_DIR, relPath), 'utf8');
}

function parseHeadAndJsonLd(html: string) {
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? '';
  const description =
    html.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1] ?? '';
  const canonical =
    html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/)?.[1] ?? '';
  const robots = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/)?.[1] ?? '';
  const ogImage =
    html.match(/<meta\s+property="og:image"\s+content="([^"]*)"/)?.[1] ?? '';
  const twitterImage =
    html.match(/<meta\s+name="twitter:image"\s+content="([^"]*)"/)?.[1] ?? '';
  const twitterCard =
    html.match(/<meta\s+name="twitter:card"\s+content="([^"]*)"/)?.[1] ?? '';
  const jsonMatch = html.match(
    /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/
  );
  const jsonLd = jsonMatch ? JSON.parse(jsonMatch[1]!) : null;
  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;

  return { title, description, canonical, robots, ogImage, twitterImage, twitterCard, jsonLd, h1Count };
}

describe('Phase 6 SEO, schema, OG images, sitemaps, and AI crawler files', () => {
  it('generates split sitemaps (tools and patterns), robots.txt, and llms.txt cleanly', () => {
    const robotsTxt = readDist('robots.txt');
    expect(robotsTxt).toContain('User-agent: *');
    for (const bot of [
      'OAI-SearchBot',
      'ChatGPT-User',
      'Claude-SearchBot',
      'Claude-User',
      'PerplexityBot',
    ]) {
      expect(robotsTxt).toContain(`User-agent: ${bot}`);
    }
    expect(robotsTxt).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap-index.xml`);

    const llmsTxt = readDist('llms.txt');
    expect(llmsTxt).toContain('# LetterLoupe');
    expect(llmsTxt).toContain(`${SITE_ORIGIN}/words/`);
    expect(llmsTxt).toContain(`${SITE_ORIGIN}/about/`);
    expect(llmsTxt).toContain(`${SITE_ORIGIN}/words/ranks.txt`);
    expect(ALWAYS_FORBIDDEN_TRADEMARKS.test(llmsTxt)).toBe(false);
    expect(GAME_NAMES_REGEX.test(llmsTxt)).toBe(false);

    const sitemapIndex = readDist('sitemap-index.xml');
    expect(sitemapIndex).toContain(`${SITE_ORIGIN}/sitemap-tools-0.xml`);
    expect(sitemapIndex).toContain(`${SITE_ORIGIN}/sitemap-patterns-0.xml`);
    expect(sitemapIndex).not.toContain('sitemap-pages');

    const toolsMap = readDist('sitemap-tools-0.xml');
    const patternsMap = readDist('sitemap-patterns-0.xml');
    expect(toolsMap).toContain(`${SITE_ORIGIN}/about/</loc>`);
    expect(toolsMap).toContain(`${SITE_ORIGIN}/five-letter/</loc>`);
    expect(toolsMap).not.toContain('/404');
    expect(toolsMap).not.toContain('/og/');
    expect(toolsMap).not.toContain(`${SITE_ORIGIN}/more/</loc>`);
    expect(patternsMap).toContain(`${SITE_ORIGIN}/words/</loc>`);
    expect(patternsMap).toContain(`${SITE_ORIGIN}/words/5-letter/starting-with-a/</loc>`);
    expect(patternsMap).not.toContain(`${SITE_ORIGIN}/more/</loc>`);

    const toolsUrls = [...toolsMap.matchAll(/<url>([\s\S]*?)<\/url>/g)];
    const patternUrls = [...patternsMap.matchAll(/<url>([\s\S]*?)<\/url>/g)];
    expect(toolsUrls.length).toBeGreaterThan(0);
    expect(patternUrls.length).toBeGreaterThan(0);

    for (const m of patternUrls) {
      expect(m[1]).toContain(`<lastmod>${WORD_DATA_VERSION_ISO}</lastmod>`);
    }

    const toolLastMods = new Set<string>();
    for (const m of toolsUrls) {
      const locMatch = m[1]!.match(/<loc>([^<]+)<\/loc>/);
      const lmMatch = m[1]!.match(/<lastmod>([^<]+)<\/lastmod>/);
      expect(lmMatch).toBeTruthy();
      if (locMatch?.[1]?.endsWith('/word-stats/')) {
        expect(lmMatch?.[1]).toBe(WORD_DATA_VERSION_ISO);
      } else if (lmMatch?.[1]) {
        toolLastMods.add(lmMatch[1]);
      }
    }
    expect(toolLastMods.size).toBeGreaterThan(0);

    const manifest = JSON.parse(readDist('manifest.webmanifest'));
    expect(manifest.id).toBe(`${SITE_ORIGIN}/`);
  });

  it('contains zero "letterlens", "netlify", or email addresses anywhere in dist/', () => {
    const textExt = /\.(html|js|mjs|css|xml|txt|webmanifest|json|svg)$/i;
    const walkAll = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walkAll(full) : [full];
      });

    for (const filePath of walkAll(DIST_DIR)) {
      if (!textExt.test(filePath)) continue;
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content, `Unexpected "letterlens" in ${filePath}`).not.toMatch(/letterlens/i);
      expect(content, `Unexpected "netlify" in ${filePath}`).not.toMatch(/netlify/i);
      expect(content, `Unexpected email in ${filePath}`).not.toMatch(/hello@|mailto:/i);
    }
  }, 15_000);

  it('validates canonical, OG/Twitter, H1, and typed JSON-LD across every page type', () => {
    const representativePages = [
      { file: 'index.html', kind: 'tool', og: 'home.png', hasCrumb: false, faqCount: 5, noindex: false, allowGameFaq: true },
      { file: 'five-letter/index.html', kind: 'tool', og: 'five-letter.png', hasCrumb: false, faqCount: 4, noindex: false, allowGameFaq: false },
      { file: 'finder/index.html', kind: 'tool', og: 'finder.png', hasCrumb: false, faqCount: 4, noindex: false, allowGameFaq: false },
      { file: 'anagram/index.html', kind: 'tool', og: 'anagram.png', hasCrumb: false, faqCount: 4, noindex: false, allowGameFaq: false },
      { file: 'word-checker/index.html', kind: 'tool', og: 'word-checker.png', hasCrumb: false, faqCount: 5, noindex: false, allowGameFaq: true },
      { file: 'more/index.html', kind: 'webpage', og: 'more.png', hasCrumb: false, faqCount: 0, noindex: true, allowGameFaq: false },
      { file: 'words/index.html', kind: 'webpage', og: 'pattern.png', hasCrumb: true, faqCount: 0, noindex: false, allowGameFaq: false },
      { file: 'words/5-letter/index.html', kind: 'webpage', og: 'pattern.png', hasCrumb: true, faqCount: 0, noindex: false, allowGameFaq: false },
      { file: 'words/5-letter/starting-with-a/index.html', kind: 'webpage', og: '5-letter-starting-with-a.png', hasCrumb: true, faqCount: 3, noindex: false, allowGameFaq: false },
      { file: 'word-stats/index.html', kind: 'dataset', og: 'info.png', hasCrumb: true, faqCount: 0, noindex: false, allowGameFaq: false },
      { file: 'about/index.html', kind: 'webpage', og: 'info.png', hasCrumb: true, faqCount: 3, noindex: false, allowGameFaq: false },
      { file: 'contact/index.html', kind: 'contact', og: 'info.png', hasCrumb: true, faqCount: 0, noindex: false, allowGameFaq: false },
      { file: 'privacy/index.html', kind: 'webpage', og: 'info.png', hasCrumb: true, faqCount: 0, noindex: false, allowGameFaq: false },
      { file: 'terms/index.html', kind: 'webpage', og: 'info.png', hasCrumb: true, faqCount: 0, noindex: false, allowGameFaq: false },
    ] as const;

    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    for (const entry of representativePages) {
      const html = readDist(entry.file);
      const parsed = parseHeadAndJsonLd(html);

      expect(parsed.h1Count, `${entry.file} H1 count`).toBe(1);
      expect(parsed.title.length, `${entry.file} title`).toBeGreaterThan(10);
      expect(parsed.description.length, `${entry.file} desc min`).toBeGreaterThan(40);
      expect(parsed.description.length, `${entry.file} desc max`).toBeLessThan(160);
      expect(seenTitles.has(parsed.title), `Duplicate title on ${entry.file}`).toBe(false);
      expect(seenDescriptions.has(parsed.description), `Duplicate desc on ${entry.file}`).toBe(false);
      seenTitles.add(parsed.title);
      seenDescriptions.add(parsed.description);

      expect(parsed.canonical.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
      if (entry.noindex) {
        expect(parsed.robots).toBe('noindex, follow');
      } else {
        expect(parsed.robots).toContain('index, follow');
      }
      expect(parsed.ogImage).toBe(`${SITE_ORIGIN}/og/${entry.og}`);
      expect(parsed.twitterImage).toBe(`${SITE_ORIGIN}/og/${entry.og}`);
      expect(fs.existsSync(path.join(DIST_DIR, 'og', entry.og))).toBe(true);
      expect(parsed.twitterCard).toBe('summary_large_image');

      expect(parsed.jsonLd?.['@context']).toBe('https://schema.org');
      const graph: Array<Record<string, unknown>> = parsed.jsonLd?.['@graph'] ?? [];
      const types = new Set(graph.map((node) => node['@type']));

      expect(types.has('Organization')).toBe(true);
      expect(types.has('WebSite')).toBe(true);

      const orgNode = graph.find((n) => n['@type'] === 'Organization');
      expect(orgNode?.foundingDate).toBe('2026-12-17');
      expect(orgNode?.sameAs).toEqual(['https://www.linkedin.com/in/arpitbhardwaj623']);
      const cp = orgNode?.contactPoint as Record<string, unknown> | undefined;
      expect(cp?.url).toBe(`${SITE_ORIGIN}/contact/`);
      expect(cp?.email).toBeUndefined();

      const websiteNode = graph.find((n) => n['@type'] === 'WebSite');
      expect(websiteNode?.potentialAction).toBeUndefined();

      if (entry.kind === 'tool') {
        expect(types.has('WebApplication')).toBe(true);
        const appNode = graph.find((n) => n['@type'] === 'WebApplication');
        expect((appNode?.offers as Record<string, unknown>)?.price).toBe('0');
        expect((appNode?.offers as Record<string, unknown>)?.priceCurrency).toBe('USD');
      } else if (entry.kind === 'contact') {
        expect(types.has('ContactPage')).toBe(true);
      } else if (entry.kind === 'dataset') {
        expect(types.has('Dataset')).toBe(true);
        const dsNode = graph.find((n) => n['@type'] === 'Dataset');
        expect(dsNode?.name).toBeTruthy();
        expect(dsNode?.description).toBeTruthy();
        expect(dsNode?.url).toBe(`${SITE_ORIGIN}/word-stats/`);
        expect(dsNode?.dateModified).toBe('2026-12-17');
        expect((dsNode?.license as string[]).length).toBeGreaterThanOrEqual(2);
        const dists = dsNode?.distribution as Array<Record<string, unknown>>;
        expect(dists.some((d) => d.contentUrl === `${SITE_ORIGIN}/word-stats.csv`)).toBe(true);
        expect(dists.some((d) => d.contentUrl === `${SITE_ORIGIN}/words/ranks.txt`)).toBe(true);
      }

      if (entry.hasCrumb) {
        expect(types.has('BreadcrumbList')).toBe(true);
        const bc = graph.find((n) => n['@type'] === 'BreadcrumbList');
        const items = (bc?.itemListElement as Array<Record<string, unknown>>) ?? [];
        expect(items.length).toBeGreaterThanOrEqual(2);
        items.forEach((item, idx) => {
          expect(item['@type']).toBe('ListItem');
          expect(item.position).toBe(idx + 1);
          expect(String(item.item).startsWith(`${SITE_ORIGIN}/`)).toBe(true);
        });
      }

      if (entry.faqCount > 0) {
        expect(types.has('FAQPage')).toBe(true);
        const faqNode = graph.find((n) => n['@type'] === 'FAQPage');
        const entities = (faqNode?.mainEntity as Array<Record<string, unknown>>) ?? [];
        expect(entities.length).toBe(entry.faqCount);
        for (const q of entities) {
          expect(q['@type']).toBe('Question');
          expect(typeof q.name).toBe('string');
          expect(html).toContain(q.name as string);
        }
      } else {
        expect(types.has('FAQPage')).toBe(false);
      }

      expect(ALWAYS_FORBIDDEN_TRADEMARKS.test(html)).toBe(false);
      if (!entry.allowGameFaq) {
        expect(GAME_NAMES_REGEX.test(html)).toBe(false);
      } else {
        expect(html).toContain('Can I use LetterLoupe for Scrabble or Words With Friends?');
      }
    }

    // 404 page should have noindex and 1 H1
    const notFound = parseHeadAndJsonLd(readDist('404.html'));
    expect(notFound.h1Count).toBe(1);
    expect(notFound.robots).toContain('noindex');

    // About page has "Who makes LetterLoupe", Arpit Bhardwaj, LinkedIn, ENABLE, and wordfreq credits
    const aboutHtml = readDist('about/index.html');
    for (const expected of [
      'Who makes LetterLoupe',
      'Arpit Bhardwaj',
      'https://www.linkedin.com/in/arpitbhardwaj623',
      'India',
      'December 17, 2026',
      '/contact/?topic=problem',
      'Last updated:',
      'ENABLE',
      'wordfreq',
      'CC BY-SA 4.0',
      'Google Books Ngrams',
      'Leeds Internet Corpus',
      'Wikipedia',
      'ParaCrawl',
      'OpenSubtitles',
      'SUBTLEX',
      'Reddit',
      '/words/ranks.txt',
      '/words/LICENSE-RANKS.txt',
    ]) {
      expect(aboutHtml).toContain(expected);
    }
    expect(aboutHtml).not.toMatch(/sahil|8278818396/i);

    const homeHtml = readDist('index.html');
    expect(homeHtml).toContain('&copy; 2026 LetterLoupe. Site &amp; original code reserved; ENABLE words are public domain.');

    // /word-stats.csv exists and contains length rows
    expect(fs.existsSync(path.join(DIST_DIR, 'word-stats.csv'))).toBe(true);
    const statsCsv = readDist('word-stats.csv');
    expect(statsCsv).toContain('length,words,share_percent');
    expect(statsCsv).toContain('5,8636,');
  });

  it('passes site-wide seo-audit and unique per-page OG checks across all 462 built pages', () => {
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : entry.name.endsWith('.html') ? [full] : [];
      });

    const htmlFiles = walk(DIST_DIR).filter((f) => path.basename(f) !== '404.html');
    expect(htmlFiles.length).toBe(462);

    const titles = new Set<string>();
    const descs = new Set<string>();
    const canonicals = new Set<string>();
    const patternOgImages = new Set<string>();

    for (const filePath of htmlFiles) {
      const rel = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
      const html = fs.readFileSync(filePath, 'utf8');
      const parsed = parseHeadAndJsonLd(html);

      expect(parsed.h1Count, `${filePath} H1`).toBe(1);
      expect(parsed.title.length, `${filePath} title len`).toBeLessThanOrEqual(75);
      expect(parsed.description.length, `${filePath} desc min`).toBeGreaterThanOrEqual(65);
      expect(parsed.description.length, `${filePath} desc max`).toBeLessThanOrEqual(180);
      expect(titles.has(parsed.title), `Duplicate title: ${parsed.title}`).toBe(false);
      expect(descs.has(parsed.description), `Duplicate desc: ${parsed.description}`).toBe(false);
      expect(canonicals.has(parsed.canonical), `Duplicate canonical: ${parsed.canonical}`).toBe(false);
      expect(parsed.canonical.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
      const proseOnly = html.replace(/<button[^>]*>[A-Z]+<\/button>/g, '');
      expect(ALWAYS_FORBIDDEN_TRADEMARKS.test(proseOnly), `Trademark leak in ${filePath}`).toBe(false);
      if (rel !== 'index.html' && rel !== 'word-checker/index.html') {
        expect(GAME_NAMES_REGEX.test(proseOnly), `Game name leak in ${filePath}`).toBe(false);
      }

      if (/^words\/\d+-letter\/[^/]+\/index\.html$/.test(rel)) {
        expect(parsed.ogImage).toBe(parsed.twitterImage);
        expect(parsed.ogImage).not.toBe(`${SITE_ORIGIN}/og/pattern.png`);
        expect(patternOgImages.has(parsed.ogImage), `Duplicate pattern og:image ${parsed.ogImage}`).toBe(false);
        patternOgImages.add(parsed.ogImage);
        const ogRelPath = new URL(parsed.ogImage).pathname.replace(/^\//, '');
        expect(fs.existsSync(path.join(DIST_DIR, ogRelPath)), `Missing OG PNG ${ogRelPath}`).toBe(true);
      }

      titles.add(parsed.title);
      descs.add(parsed.description);
      canonicals.add(parsed.canonical);
    }

    expect(patternOgImages.size).toBe(444);
  }, 15_000);
});
