import type { APIRoute } from 'astro';
import { buildAbsoluteUrl, SITE_NAME } from '../lib/site';

export const GET: APIRoute = () => {
  const body = `# ${SITE_NAME}

> Free, phone-first English word helper and letter unscrambler web app. All lookups run offline in the browser against the public-domain ENABLE word list (172,823 words), ordered with everyday English frequency rankings derived from wordfreq (CC BY-SA 4.0).

## Word Tools

- [Unscramble Letters](${buildAbsoluteUrl('/')}): Unscramble up to 15 letters and up to 2 \`?\` blank tiles, grouped longest first and most common first.
- [5-Letter Word Helper](${buildAbsoluteUrl('/five-letter/')}): Filter 5-letter English words using position-specific color clues (right spot, wrong spot, not in word), including repeated letters.
- [Word Finder](${buildAbsoluteUrl('/finder/')}): Match English words by starting letters, ending letters, contained letters, excluded letters, length, or blank pattern slots such as \`_R_N_\`.
- [Anagram Solver](${buildAbsoluteUrl('/anagram/')}): Find exact-length English anagrams using all entered letters and blanks.
- [Word Checker](${buildAbsoluteUrl('/word-checker/')}): Verify instantly whether an English word is valid in ENABLE.
- [More Tools & Install](${buildAbsoluteUrl('/more/')}): Switch appearance between System, Light, and Dark, or install ${SITE_NAME} as an offline PWA.

## Word Lists & Pattern Hubs

- [Word Lists Hub (3–8 Letters)](${buildAbsoluteUrl('/words/')}): Directory of 444 pattern pages covering lengths 3 through 8 by starting, ending, and contained letters.
- [3-Letter Word Lists](${buildAbsoluteUrl('/words/3-letter/')})
- [4-Letter Word Lists](${buildAbsoluteUrl('/words/4-letter/')})
- [5-Letter Word Lists](${buildAbsoluteUrl('/words/5-letter/')})
- [6-Letter Word Lists](${buildAbsoluteUrl('/words/6-letter/')})
- [7-Letter Word Lists](${buildAbsoluteUrl('/words/7-letter/')})
- [8-Letter Word Lists](${buildAbsoluteUrl('/words/8-letter/')})

## Data, Licensing & Policies

- [About & Data Credits](${buildAbsoluteUrl('/about/')}): Details ENABLE word list usage and attribution for wordfreq and its underlying corpora.
- [ENABLE Word Statistics](${buildAbsoluteUrl('/word-stats/')}): Dated table of ENABLE word counts by length (2–28), common starting/ending letters, 5-letter letter share, and Q-without-U words.
- [Published Word Frequency Rank File (CC BY-SA 4.0)](${buildAbsoluteUrl('/words/ranks.txt')})
- [Rank File License & Attributions](${buildAbsoluteUrl('/words/LICENSE-RANKS.txt')})
- [Contact](${buildAbsoluteUrl('/contact/')})
- [Privacy Policy](${buildAbsoluteUrl('/privacy/')})
- [Terms of Use](${buildAbsoluteUrl('/terms/')})
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
