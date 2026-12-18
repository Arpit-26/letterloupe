import type { FaqEntry } from '../seo/schema';
import {
  checkValidWord,
  filterFiveLetterHelper,
  findByPattern,
  findExactAnagrams,
  unscrambleWords,
} from './matchers';
import { loadAllWordBucketsSyncDir } from './node-loader';
import type { WordBuckets } from './types';

export type ToolGuideKey = 'unscramble' | 'five-letter' | 'finder' | 'anagram' | 'word-checker';

export interface ToolGuideData {
  key: ToolGuideKey;
  heading: string;
  summarySentence: string;
  exampleTitle: string;
  exampleBody: string;
  stepsHeading: string;
  steps: [string, string, string];
  relatedLinks: Array<{ label: string; href: string }>;
  faqs: FaqEntry[];
}

const guidesCache = new Map<string, Promise<Record<ToolGuideKey, ToolGuideData>>>();

function countWords(buckets: WordBuckets): number {
  let total = 0;
  for (const b of buckets.values()) total += b.words.length;
  return total;
}

export function getToolGuides(
  wordsDir?: string
): Promise<Record<ToolGuideKey, ToolGuideData>> {
  const key = wordsDir ?? '__default__';
  const existing = guidesCache.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<Record<ToolGuideKey, ToolGuideData>> => {
    const buckets = await loadAllWordBucketsSyncDir(wordsDir);
    const totalWords = countWords(buckets);
    const totalFmt = totalWords.toLocaleString('en-US');

    const twoLetterCount = buckets.get(2)?.words.length ?? 0;
    const fiveLetterCount = buckets.get(5)?.words.length ?? 0;
    const sevenLetterCount = buckets.get(7)?.words.length ?? 0;

    // 1. Unscramble calculations
    const retainsUnscramble = unscrambleWords(buckets, 'RETAINS', {
      minLength: 3,
      maxLength: 7,
      sort: 'common',
    });
    const byLen = new Map(retainsUnscramble.groups.map((g) => [g.length, g]));
    const len7 = byLen.get(7)?.words.length ?? 0;
    const len6 = byLen.get(6)?.words.length ?? 0;
    const len5 = byLen.get(5)?.words.length ?? 0;
    const len4 = byLen.get(4)?.words.length ?? 0;
    const len3 = byLen.get(3)?.words.length ?? 0;

    const retainBlank7 = unscrambleWords(buckets, 'RETAIN?', {
      minLength: 7,
      maxLength: 7,
      sort: 'common',
    });

    // 2. Anagram calculations
    const retainsAnagrams = findExactAnagrams(buckets, 'RETAINS', 'common');
    const anagramSamples = (retainsAnagrams.groups[0]?.words ?? []).slice(0, 4).join(', ');
    const listenAnagrams = findExactAnagrams(buckets, 'LISTEN', 'common');
    const listenCount = listenAnagrams.total;

    // 3. 5-letter helper calculations
    const craneFiltered = filterFiveLetterHelper(
      buckets,
      [
        [
          { letter: 'C', state: 'miss' },
          { letter: 'R', state: 'right' },
          { letter: 'A', state: 'wrong' },
          { letter: 'N', state: 'miss' },
          { letter: 'E', state: 'miss' },
        ],
      ],
      'common'
    );
    const cranePreview = craneFiltered.words.slice(0, 3).join(', ');

    // 4. Finder calculations
    const finderRN = findByPattern(buckets, { pattern: '_R_N_', sort: 'common' });
    const startsA5 = findByPattern(buckets, { length: 5, startsWith: 'A', sort: 'common' });

    // 5. Word checker calculations
    const retinasCheck = checkValidWord(buckets, 'RETINAS');
    let qNoUCount = 0;
    for (const bucket of buckets.values()) {
      for (const w of bucket.words) {
        if (w.includes('Q') && !w.includes('U')) qNoUCount++;
      }
    }

    return {
      unscramble: {
        key: 'unscramble',
        heading: 'How the letter unscrambler works',
        summarySentence:
          'LetterLoupe turns up to 15 shuffled letters and up to two wildcard question marks into every valid English word in the ENABLE dictionary.',
        exampleTitle: 'Worked example: RETAINS',
        exampleBody: `Entering RETAINS finds ${retainsUnscramble.total} words between 3 and 7 letters: ${len7} seven-letter words, ${len6} six-letter words, ${len5} five-letter words, ${len4} four-letter words, and ${len3} three-letter words. Replacing S with ? (RETAIN?) expands seven-letter matches to ${retainBlank7.total} words by testing every letter A through Z in that blank slot.`,
        stepsHeading: 'How to use Unscramble in three steps',
        steps: [
          'Type your letters into the rack input, using ? for up to two blank wildcards.',
          'Review the matches grouped longest first, or switch between Most common and A–Z order.',
          'Tap any result card to copy the word directly to your clipboard.',
        ],
        relatedLinks: [
          { label: '5-letter words starting with A', href: '/words/5-letter/starting-with-a/' },
          { label: '7-letter words starting with S', href: '/words/7-letter/starting-with-s/' },
          { label: 'Browse all word lists', href: '/words/' },
          { label: 'Anagram solver', href: '/anagram/' },
        ],
        faqs: [
          {
            question: 'How many words does LetterLoupe search locally?',
            answer: `Every search runs offline in a browser Web Worker across all ${totalFmt} words from the public-domain ENABLE list, covering 2 through 28 letters.`,
          },
          {
            question: 'How do wildcard blank tiles work in Unscramble?',
            answer:
              'Type ? or tap the wildcard button to represent any letter A–Z. You can include up to two ? blanks alongside your known letters.',
          },
          {
            question: 'Why are results ordered Common first by default?',
            answer:
              'Common-first sorting puts everyday English words first using open wordfreq usage ranks, while keeping rare valid words easy to browse A–Z.',
          },
          {
            question: 'Does LetterLoupe include two-letter words?',
            answer: `Yes. When you unscramble three or more tiles, toggle the 2-letter filter chip to include valid ${twoLetterCount}-word two-letter ENABLE entries.`,
          },
          {
            question: 'Can I use LetterLoupe for Scrabble or Words With Friends?',
            answer:
              "You can use it to find and check words, but it uses ENABLE, a public-domain word list, not an official tournament dictionary. North American Scrabble tournaments use the NASPA Word List and most others use Collins Scrabble Words, so a few words valid here may not be valid there, and the reverse. LetterLoupe isn't affiliated with any game or publisher.",
          },
        ],
      },
      'five-letter': {
        key: 'five-letter',
        heading: 'How the 5-letter word helper works',
        summarySentence:
          'This helper narrows all valid 5-letter English words using green exact-position matches, yellow misplaced-letter clues, and grey excluded-letter clues.',
        exampleTitle: 'Worked example: CRANE clue set',
        exampleBody: `Suppose you enter CRANE across all ${fiveLetterCount.toLocaleString('en-US')} five-letter ENABLE words, mark R green in slot 2, mark A yellow, and leave C, N, and E grey. Exact letter-count filtering immediately narrows the dictionary to ${craneFiltered.total} matching words, led by common words such as ${cranePreview}.`,
        stepsHeading: 'How to narrow 5-letter answers in three steps',
        steps: [
          'Type any five-letter guess using your physical keyboard or the on-screen letter keys.',
          'Tap each filled tile to cycle from grey (not in word) to green (right spot) or yellow (wrong spot).',
          'Scan the common-first candidate list and tap any answer to copy it.',
        ],
        relatedLinks: [
          { label: 'All 5-letter word lists', href: '/words/5-letter/' },
          { label: '5-letter words starting with A', href: '/words/5-letter/starting-with-a/' },
          { label: '5-letter words ending in E', href: '/words/5-letter/ending-in-e/' },
          { label: 'Word Finder pattern tool', href: '/finder/' },
        ],
        faqs: [
          {
            question: 'How many five-letter words are checked?',
            answer: `The 5-letter helper searches every one of the ${fiveLetterCount.toLocaleString('en-US')} five-letter words in the ENABLE dictionary right inside your browser.`,
          },
          {
            question: 'Does the 5-letter helper handle repeated letters accurately?',
            answer:
              'Yes. When the same letter appears twice in one row—such as one green and one grey—LetterLoupe counts confirmed occurrences and enforces exact upper bounds.',
          },
          {
            question: 'Can I keep adding rows after my first guess?',
            answer:
              'Yes. Press Enter or start typing after completing row 1 to stack up to six rows of clues together.',
          },
          {
            question: 'Are answers locked behind a daily puzzle list?',
            answer:
              'No. LetterLoupe relies purely on the open ENABLE lexicon and frequency ranks so you can explore valid English words freely without spoilers.',
          },
        ],
      },
      finder: {
        key: 'finder',
        heading: 'How Word Finder pattern search works',
        summarySentence:
          'Word Finder filters English words by exact position blanks, starting prefixes, ending suffixes, required letters, excluded letters, and fixed word length.',
        exampleTitle: 'Worked example: Pattern _R_N_ & starts with A',
        exampleBody: `Entering the five-character mask _R_N_ matches ${finderRN.total.toLocaleString('en-US')} ENABLE words that place R second and N fourth. Searching 5-letter words starting with A returns ${startsA5.total.toLocaleString('en-US')} entries out of ${fiveLetterCount.toLocaleString('en-US')} total five-letter words, letting you combine prefix, suffix, and slot clues cleanly.`,
        stepsHeading: 'How to run a pattern search in three steps',
        steps: [
          'Pick an optional word length or enter a slot mask with underscores like _R_N_.',
          'Add any Starts with, Ends with, Contains, or Exclude letter filters you know.',
          'Review matching words sorted most common first or A–Z, and tap any word to copy it.',
        ],
        relatedLinks: [
          { label: 'Browse 3–8 letter lists', href: '/words/' },
          { label: '5-letter words starting with A', href: '/words/5-letter/starting-with-a/' },
          { label: '8-letter words containing E', href: '/words/8-letter/containing-e/' },
          { label: 'ENABLE Word Stats', href: '/word-stats/' },
        ],
        faqs: [
          {
            question: 'What symbols represent unknown letters in Pattern?',
            answer:
              'Use either an underscore _ or a question mark ? for each single unknown position. Spaces and numbers are stripped automatically.',
          },
          {
            question: 'Can I combine Starts with, Contains, and Exclude filters?',
            answer:
              'Yes. All active constraints combine together so you can require specific prefixes, suffixes, included letters, and disallowed tiles simultaneously.',
          },
          {
            question: 'Where do static word-list links open in Finder?',
            answer:
              'Every programmatic word list includes an Open in Finder button that passes its length and letter filter straight into these inputs.',
          },
          {
            question: 'What word lengths does Word Finder support?',
            answer: `You can filter across every available ENABLE bucket from 2 letters up to 28 letters across all ${totalFmt} entries.`,
          },
        ],
      },
      anagram: {
        key: 'anagram',
        heading: 'How the Anagram solver works',
        summarySentence:
          'The Anagram solver rearranges all of your entered letters and optional blank tiles into valid English words using every tile in your rack.',
        exampleTitle: 'Worked example: Exact anagrams of RETAINS',
        exampleBody: `Rearranging all seven tiles of RETAINS yields exactly ${retainsAnagrams.total} seven-letter words out of ${sevenLetterCount.toLocaleString('en-US')} seven-letter ENABLE words, including ${anagramSamples}. Six-letter racks work identically: LISTEN produces ${listenCount} exact six-letter anagrams.`,
        stepsHeading: 'How to solve exact anagrams in three steps',
        steps: [
          'Type between 2 and 15 letters into the tile rack, adding up to two ? wildcards if needed.',
          'Wait a split second as the background worker checks exact-length matches cleanly off the main thread.',
          'Switch between Common first and A–Z sorting, then tap any anagram to copy it.',
        ],
        relatedLinks: [
          { label: 'Unscramble shorter sub-words', href: '/' },
          { label: '7-letter word lists', href: '/words/7-letter/' },
          { label: '6-letter words starting with C', href: '/words/6-letter/starting-with-c/' },
          { label: 'Word Checker', href: '/word-checker/' },
        ],
        faqs: [
          {
            question: 'What is the difference between Unscramble and Anagram solver?',
            answer:
              'Unscramble shows every valid sub-word from 3 letters up to your full rack size, while Anagram solver restricts results strictly to words that use every tile.',
          },
          {
            question: 'Can I include blank wildcard tiles in anagrams?',
            answer:
              'Yes. Up to two ? characters act as wildcards matching any letter A–Z so you can solve multi-blank anagrams in one pass.',
          },
          {
            question: 'Are proper nouns included in anagram results?',
            answer: `ENABLE contains ${totalFmt} lowercase common English words without capitalized proper names, matching standard tournament-style word-list rules.`,
          },
          {
            question: 'How does LetterLoupe sort exact anagrams by common usage?',
            answer:
              'Common-first mode orders matching anagrams using wordfreq English corpus frequency ranks first, followed alphabetically so familiar answers appear right at the top.',
          },
        ],
      },
      'word-checker': {
        key: 'word-checker',
        heading: 'How the Word Checker verifies spellings',
        summarySentence:
          'Word Checker performs an exact lookup against the public-domain ENABLE word list to tell you right away whether any spelling is accepted.',
        exampleTitle: 'Worked example: Checking RETINAS',
        exampleBody: `Entering RETINAS confirms it is a ${retinasCheck.word.length}-letter word present in ENABLE among ${sevenLetterCount.toLocaleString('en-US')} valid seven-letter entries and ${totalFmt} total words. Short edge cases work too, such as verifying Q-without-U spellings (${qNoUCount} ENABLE entries including QAT, QOPH, and TRANQ) in milliseconds locally.`,
        stepsHeading: 'How to verify any word in three steps',
        steps: [
          'Type any 2 to 28 letter candidate into the Word Checker input box.',
          'See an instant valid or not-found verdict along with its length-bucket rank when available.',
          'Use the quick links below any check to unscramble the same letters or inspect exact anagrams.',
        ],
        relatedLinks: [
          { label: 'Unscramble letters', href: '/' },
          { label: 'Word Finder patterns', href: '/finder/' },
          { label: '3-letter words containing Q', href: '/words/3-letter/containing-q/' },
          { label: 'ENABLE Word Stats', href: '/word-stats/' },
        ],
        faqs: [
          {
            question: 'Which dictionary does Word Checker validate against?',
            answer: `Word Checker validates directly against the public-domain ENABLE (Enhanced North American Benchmark Lexicon) list of ${totalFmt} English words.`,
          },
          {
            question: 'Does Word Checker work without an internet connection?',
            answer:
              'Yes. Once you check a word length once online, that word-length file stays cached locally in your browser so repeat checks work offline.',
          },
          {
            question: 'What happens if my spelling is not found?',
            answer:
              'You get one-tap links to pass the same letters straight into Unscramble or Anagram solver to spot close valid alternatives.',
          },
          {
            question: 'How long can checked words be?',
            answer:
              'ENABLE includes English words from 2 letters through 28 letters, and Word Checker automatically loads the matching length bucket.',
          },
          {
            question: 'Can I use LetterLoupe for Scrabble or Words With Friends?',
            answer:
              "You can use it to find and check words, but it uses ENABLE, a public-domain word list, not an official tournament dictionary. North American Scrabble tournaments use the NASPA Word List and most others use Collins Scrabble Words, so a few words valid here may not be valid there, and the reverse. LetterLoupe isn't affiliated with any game or publisher.",
          },
        ],
      },
    };
  })();

  guidesCache.set(key, promise);
  return promise;
}
