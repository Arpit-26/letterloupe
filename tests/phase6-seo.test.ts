import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { SITE } from '../src/lib/site';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SITE_ORIGIN = SITE;
const FORBIDDEN_TRADEMARKS = /\b(wordle|scrabble|spelling bee|words with friends)\b/i;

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
  const twitterCard =
    html.match(/<meta\s+name="twitter:card"\s+content="([^"]*)"/)?.[1] ?? '';
  const jsonMatch = html.match(
    /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/
  );
  const jsonLd = jsonMatch ? JSON.parse(jsonMatch[1]!) : null;
  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;

  return { title, description, canonical, robots, ogImage, twitterCard, jsonLd, h1Count };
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
    expect(FORBIDDEN_TRADEMARKS.test(llmsTxt)).toBe(false);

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
    expect(patternsMap).toContain(`${SITE_ORIGIN}/words/</loc>`);
    expect(patternsMap).toContain(`${SITE_ORIGIN}/words/5-letter/starting-with-a/</loc>`);

    for (const xml of [toolsMap, patternsMap]) {
      const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
      expect(urls.length).toBeGreaterThan(0);
      for (const m of urls) {
        expect(m[1]).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
      }
    }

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
      { file: 'index.html', kind: 'tool', og: 'home.png', hasCrumb: false, faqCount: 4 },
      { file: 'five-letter/index.html', kind: 'tool', og: 'five-letter.png', hasCrumb: false, faqCount: 4 },
      { file: 'finder/index.html', kind: 'tool', og: 'finder.png', hasCrumb: false, faqCount: 4 },
      { file: 'anagram/index.html', kind: 'tool', og: 'anagram.png', hasCrumb: false, faqCount: 4 },
      { file: 'word-checker/index.html', kind: 'tool', og: 'word-checker.png', hasCrumb: false, faqCount: 4 },
      { file: 'more/index.html', kind: 'webpage', og: 'more.png', hasCrumb: false, faqCount: 0 },
      { file: 'words/index.html', kind: 'webpage', og: 'pattern.png', hasCrumb: true, faqCount: 0 },
      { file: 'words/5-letter/index.html', kind: 'webpage', og: 'pattern.png', hasCrumb: true, faqCount: 0 },
      { file: 'words/5-letter/starting-with-a/index.html', kind: 'webpage', og: 'pattern.png', hasCrumb: true, faqCount: 3 },
      { file: 'word-stats/index.html', kind: 'webpage', og: 'info.png', hasCrumb: true, faqCount: 0 },
      { file: 'about/index.html', kind: 'webpage', og: 'info.png', hasCrumb: true, faqCount: 3 },
      { file: 'contact/index.html', kind: 'contact', og: 'info.png', hasCrumb: true, faqCount: 0 },
      { file: 'privacy/index.html', kind: 'webpage', og: 'info.png', hasCrumb: true, faqCount: 0 },
      { file: 'terms/index.html', kind: 'webpage', og: 'info.png', hasCrumb: true, faqCount: 0 },
    ] as const;

    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    for (const entry of representativePages) {
      const html = readDist(entry.file);
      const parsed = parseHeadAndJsonLd(html);

      expect(parsed.h1Count, `${entry.file} H1 count`).toBe(1);
      expect(parsed.title.length, `${entry.file} title`).toBeGreaterThan(10);
      expect(parsed.description.length, `${entry.file} description`).toBeGreaterThan(40);
      expect(seenTitles.has(parsed.title), `Duplicate title on ${entry.file}`).toBe(false);
      expect(seenDescriptions.has(parsed.description), `Duplicate desc on ${entry.file}`).toBe(false);
      seenTitles.add(parsed.title);
      seenDescriptions.add(parsed.description);

      expect(parsed.canonical.startsWith(`${SITE_ORIGIN}/`)).toBe(true);
      expect(parsed.robots).toContain('index');
      expect(parsed.ogImage).toBe(`${SITE_ORIGIN}/og/${entry.og}`);
      expect(fs.existsSync(path.join(DIST_DIR, 'og', entry.og))).toBe(true);
      expect(parsed.twitterCard).toBe('summary_large_image');

      expect(parsed.jsonLd?.['@context']).toBe('https://schema.org');
      const graph: Array<Record<string, unknown>> = parsed.jsonLd?.['@graph'] ?? [];
      const types = new Set(graph.map((node) => node['@type']));

      expect(types.has('Organization')).toBe(true);
      expect(types.has('WebSite')).toBe(true);

      const orgNode = graph.find((n) => n['@type'] === 'Organization');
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

      expect(FORBIDDEN_TRADEMARKS.test(html)).toBe(false);
    }

    // 404 page should have noindex and 1 H1
    const notFound = parseHeadAndJsonLd(readDist('404.html'));
    expect(notFound.h1Count).toBe(1);
    expect(notFound.robots).toContain('noindex');

    // About page credits ENABLE and wordfreq sources
    const aboutHtml = readDist('about/index.html');
    for (const source of [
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
      expect(aboutHtml).toContain(source);
    }
  });

  it('passes site-wide seo-audit and ai-seo checks across all 461 built indexable pages', () => {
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

    for (const filePath of htmlFiles) {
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
      expect(FORBIDDEN_TRADEMARKS.test(proseOnly), `Trademark leak in ${filePath}`).toBe(false);

      titles.add(parsed.title);
      descs.add(parsed.description);
      canonicals.add(parsed.canonical);
    }
  });
});
