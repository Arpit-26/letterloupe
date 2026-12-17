import type { APIRoute, GetStaticPaths } from 'astro';
import { generateOpenGraphImage } from 'astro-og-canvas';

export const OG_PROFILES = {
  home: {
    title: 'LetterLens — Word Finder & Unscrambler',
    description: 'Type the letters you have and see every English word they make, common first and longest first.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
  'five-letter': {
    title: '5-Letter Word Helper | LetterLens',
    description: 'Filter 5-letter English words cleanly using green, amber, and grey tile position clues.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [31, 122, 72] as [number, number, number],
  },
  finder: {
    title: 'Word Finder & Pattern Search | LetterLens',
    description: 'Search English words by starting letter, ending letter, contained letters, length, or wildcard slots.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
  anagram: {
    title: 'Anagram Solver | LetterLens',
    description: 'Find every exact-length anagram from up to 15 letters and up to two ? blank tiles.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [255, 122, 47] as [number, number, number],
  },
  'word-checker': {
    title: 'Word Checker — ENABLE Dictionary | LetterLens',
    description: 'Verify instantly whether an English word appears in the public-domain ENABLE list.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [31, 122, 72] as [number, number, number],
  },
  pattern: {
    title: 'English Word Lists (3–8 Letters) | LetterLens',
    description: 'Browse curated A–Z word lists by length, starting letter, ending letter, and contained letter.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
  more: {
    title: 'Install LetterLens & Switch Appearance',
    description: 'Add LetterLens to your home screen for instant offline word lookups and pick System, Light, or Dark mode.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
  info: {
    title: 'About LetterLens — Open Word Data & Policy',
    description: 'Learn how LetterLens works offline using public-domain ENABLE words and CC BY-SA 4.0 wordfreq rankings.',
    bgGradient: [
      [241, 240, 255],
      [255, 255, 255],
    ] as [number, number, number][],
    borderColor: [51, 70, 232] as [number, number, number],
  },
} as const;

export type OgProfileKey = keyof typeof OG_PROFILES;

export const getStaticPaths: GetStaticPaths = async () => {
  return (Object.keys(OG_PROFILES) as OgProfileKey[]).map((type) => ({
    params: { type },
  }));
};

export const GET: APIRoute = async ({ params }) => {
  const key = (params.type as OgProfileKey) ?? 'home';
  const profile = OG_PROFILES[key] ?? OG_PROFILES.home;

  const pngBuffer = await generateOpenGraphImage({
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
      path: './brand/icon-192.png',
      size: [96, 96],
    },
    fonts: [
      './node_modules/@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2',
      './node_modules/@fontsource-variable/lexend/files/lexend-latin-wght-normal.woff2',
    ],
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
