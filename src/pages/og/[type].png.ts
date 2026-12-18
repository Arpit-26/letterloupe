import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import { generateOpenGraphImage } from 'astro-og-canvas';
import { getAllPatternDataset } from '../../lib/word-engine/patterns';

const ROOT_PACKAGE_JSON = path.resolve(process.cwd(), 'package.json');
const pkgRequire = createRequire(
  fs.existsSync(ROOT_PACKAGE_JSON) ? ROOT_PACKAGE_JSON : import.meta.url
);
const UNBOUNDED_FONT = pkgRequire.resolve(
  '@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2'
);
const LEXEND_FONT = pkgRequire.resolve(
  '@fontsource-variable/lexend/files/lexend-latin-wght-normal.woff2'
);
const LOGO_PATH = path.resolve(process.cwd(), 'brand', 'icon-192.png');

export const OG_PROFILES = {
  home: {
    title: 'LetterLoupe — Word Finder & Unscrambler',
    description:
      'Type the letters you have and see every English word they make, common first and longest first.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
  'five-letter': {
    title: '5-Letter Word Helper | LetterLoupe',
    description:
      'Filter 5-letter English words cleanly using green, amber, and grey tile position clues.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [31, 122, 72] as [number, number, number],
  },
  finder: {
    title: 'Word Finder & Pattern Search | LetterLoupe',
    description:
      'Search English words by starting letter, ending letter, contained letters, length, or wildcard slots.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
  anagram: {
    title: 'Anagram Solver | LetterLoupe',
    description: 'Find every exact-length anagram from up to 15 letters and up to two ? blank tiles.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [255, 122, 47] as [number, number, number],
  },
  'word-checker': {
    title: 'Word Checker — ENABLE Dictionary | LetterLoupe',
    description: 'Verify instantly whether an English word appears in the public-domain ENABLE list.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [31, 122, 72] as [number, number, number],
  },
  pattern: {
    title: 'English Word Lists (3–8 Letters) | LetterLoupe',
    description:
      'Browse curated A–Z word lists by length, starting letter, ending letter, and contained letter.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
  more: {
    title: 'Install LetterLoupe & Switch Appearance',
    description:
      'Add LetterLoupe to your home screen for instant offline word lookups and pick System, Light, or Dark mode.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
  info: {
    title: 'About LetterLoupe — Open Word Data & Policy',
    description:
      'Learn how LetterLoupe works offline using public-domain ENABLE words and CC BY-SA 4.0 wordfreq rankings.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
} as const;

export type OgProfileKey = keyof typeof OG_PROFILES;

interface OgRouteProps {
  title: string;
  description: string;
  bgGradient: [number, number, number][];
  borderColor: [number, number, number];
}

export const getStaticPaths: GetStaticPaths = async () => {
  const staticPaths = (Object.keys(OG_PROFILES) as OgProfileKey[]).map((type) => ({
    params: { type },
    props: OG_PROFILES[type] satisfies OgRouteProps,
  }));

  const dataset = await getAllPatternDataset();
  const patternPaths = dataset.pages.map((page) => ({
    params: { type: `${page.length}-letter-${page.slug}` },
    props: {
      title: page.h1,
      description: `${page.totalWords.toLocaleString('en-US')} words`,
      bgGradient: [
        [241, 240, 255],
        [255, 255, 255],
      ] as [number, number, number][],
      borderColor: [51, 70, 232] as [number, number, number],
    } satisfies OgRouteProps,
  }));

  return [...staticPaths, ...patternPaths];
};

export const GET: APIRoute = async ({ props }) => {
  const profile = (props as OgRouteProps | undefined) ?? OG_PROFILES.home;

  const pngBuffer = await generateOpenGraphImage({
    cacheDir: false,
    title: profile.title,
    description: profile.description,
    bgGradient: profile.bgGradient,
    border: {
      color: profile.borderColor,
      width: 24,
      side: 'inline-start',
    },
    padding: 72,
    logo: {
      path: LOGO_PATH,
      size: [96, 96],
    },
    fonts: [UNBOUNDED_FONT, LEXEND_FONT],
    font: {
      title: {
        families: ['Unbounded'],
        color: [23, 21, 59],
        size: 56,
        lineHeight: 1.15,
        weight: 'SemiBold',
      },
      description: {
        families: ['Lexend'],
        color: [93, 97, 120],
        size: 32,
        lineHeight: 1.35,
        weight: 'Normal',
      },
    },
  });

  return new Response(pngBuffer, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
