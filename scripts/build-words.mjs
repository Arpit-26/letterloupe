import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ENABLE_PATH = path.join(ROOT, 'data', 'enable1.txt');
const RANKS_PATH = path.join(ROOT, 'data', 'enable1-ranks.txt');
const OUT_DIR = path.join(ROOT, 'public', 'words');

const LICENSE_TEXT = `LetterLoupe Word Frequency Rank Data — Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)

1. Word List (words/{length}.txt word entries):
   Derived from ENABLE (Enhanced North American Benchmark Lexicon), which is in the public domain.

2. Frequency Rank Order (ranks.txt and ordinal ranks in {length}.txt):
   Generated at build time using the wordfreq Python library (code: Apache-2.0; data: CC BY-SA 4.0) by Robyn Speer:
   https://github.com/rspeer/wordfreq
   https://creativecommons.org/licenses/by-sa/4.0/

   Only ordinal frequency ranks (1 = most common, no raw corpus counts) are shipped.
   Per the wordfreq license and documentation, this rank file is published under CC BY-SA 4.0 and credits wordfreq and its underlying sources (Exquisite Corpus):
   - Wikipedia (https://www.wikipedia.org)
   - OPUS OpenSubtitles 2018 (http://opus.nlpl.eu/OpenSubtitles.php) and OpenSubtitles (http://www.opensubtitles.org/)
   - SUBTLEX-US, SUBTLEX-UK, SUBTLEX-CH, SUBTLEX-DE, and SUBTLEX-NL by Marc Brysbaert et al. (http://crr.ugent.be/programs-data/subtitle-frequencies)
   - Google Books Ngrams and Google Books Syntactic Ngrams (http://books.google.com/ngrams)
   - The Leeds Internet Corpus (http://corpus.leeds.ac.uk/list.html)
   - ParaCrawl (https://paracrawl.eu)
   - NewsCrawl 2014, GlobalVoices, OSCAR, Twitter, and Reddit corpus statistics
`;

export function buildWordFiles() {
  const rawWords = fs.readFileSync(ENABLE_PATH, 'utf8').trim().split(/\r?\n/);
  const rawRanks = fs.readFileSync(RANKS_PATH, 'utf8').trim().split(/\r?\n/);

  if (rawWords.length !== rawRanks.length) {
    throw new Error(
      `Mismatch between enable1.txt (${rawWords.length}) and enable1-ranks.txt (${rawRanks.length})`
    );
  }

  /** @type {Map<number, Array<{ word: string; rank: number }>>} */
  const buckets = new Map();
  /** @type {Array<{ word: string; rank: number }>} */
  const rankedPairs = [];

  for (let i = 0; i < rawWords.length; i++) {
    const word = rawWords[i].trim().toUpperCase();
    if (!word) continue;
    const rank = Number.parseInt(rawRanks[i].trim(), 10) || 0;
    const len = word.length;
    let list = buckets.get(len);
    if (!list) {
      list = [];
      buckets.set(len, list);
    }
    list.push({ word, rank });
    if (rank > 0) {
      rankedPairs.push({ word, rank });
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const existing of fs.readdirSync(OUT_DIR)) {
    if (/^\d+\.txt$/.test(existing)) {
      fs.unlinkSync(path.join(OUT_DIR, existing));
    }
  }

  /** @type {Record<string, number>} */
  const countsByLength = {};
  const lengths = Array.from(buckets.keys()).sort((a, b) => a - b);
  let totalBytes = 0;

  for (const len of lengths) {
    const entries = buckets.get(len) ?? [];
    // Common-first order: ranked words (1..N) ascending, then unranked (0) A-Z.
    entries.sort((a, b) => {
      if (a.rank > 0 && b.rank > 0) return a.rank - b.rank;
      if (a.rank > 0) return -1;
      if (b.rank > 0) return 1;
      return a.word < b.word ? -1 : a.word > b.word ? 1 : 0;
    });

    const lines = entries.map((e) =>
      e.rank > 0 ? `${e.word}:${e.rank.toString(36)}` : e.word
    );
    const content = lines.join('\n') + '\n';
    const outPath = path.join(OUT_DIR, `${len}.txt`);
    fs.writeFileSync(outPath, content, 'utf8');
    totalBytes += Buffer.byteLength(content, 'utf8');
    countsByLength[String(len)] = entries.length;
  }

  rankedPairs.sort((a, b) => a.rank - b.rank);
  const ranksHeader =
    '# LetterLoupe ENABLE word common-first ranks (1 = most common). Published under CC BY-SA 4.0.\n' +
    '# Derived using wordfreq (https://github.com/rspeer/wordfreq). See LICENSE-RANKS.txt for attributions.\n';
  const ranksBody = rankedPairs.map((e) => `${e.rank}\t${e.word}`).join('\n') + '\n';
  fs.writeFileSync(path.join(OUT_DIR, 'ranks.txt'), ranksHeader + ranksBody, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'LICENSE-RANKS.txt'), LICENSE_TEXT, 'utf8');

  const meta = {
    source: 'ENABLE (public domain)',
    ranking: 'wordfreq ordinal rank (CC BY-SA 4.0)',
    totalWords: rawWords.length,
    rankedWords: rankedPairs.length,
    minLength: lengths[0],
    maxLength: lengths[lengths.length - 1],
    lengths,
    countsByLength,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');

  return { lengths, totalWords: rawWords.length, rankedWords: rankedPairs.length, totalBytes };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build-words.mjs')) {
  const res = buildWordFiles();
  console.log(
    `Built ${res.lengths.length} per-length files (${res.totalWords} words, ${res.rankedWords} ranked, ${(res.totalBytes / 1024).toFixed(1)} KiB) in public/words/`
  );
}
