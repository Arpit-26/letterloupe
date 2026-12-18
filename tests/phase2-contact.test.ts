import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildContactSubject,
  CONTACT_TOPICS,
  resolveTopicParam,
  validateContactFields,
} from '../src/lib/contact';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

describe('Phase 2 contact form validation, metadata, and report links', () => {
  it('validates email, topic, and message bounds and maps query params accurately', () => {
    expect(CONTACT_TOPICS).toEqual([
      'Report a problem',
      'A word is wrong or missing',
      'Review or feedback',
      'Suggest a feature',
      'Something else',
    ]);

    expect(resolveTopicParam('problem')).toBe('Report a problem');
    expect(resolveTopicParam('Review or feedback')).toBe('Review or feedback');
    expect(buildContactSubject('Report a problem')).toBe('LetterLoupe: Report a problem');

    const bad = validateContactFields({
      email: 'not-an-email',
      topic: '',
      message: 'short',
    });
    expect(bad.email).toBeDefined();
    expect(bad.topic).toBeDefined();
    expect(bad.message).toBeDefined();

    const ok = validateContactFields({
      email: 'reader@example.com',
      topic: 'Report a problem',
      message: 'Ten characters or more.',
    });
    expect(ok).toEqual({});
  });

  it('builds /contact/ with ContactPage JSON-LD, accessible form structure, and report links on tools/word lists', () => {
    const contactHtml = fs.readFileSync(path.join(DIST_DIR, 'contact/index.html'), 'utf8');
    expect(contactHtml).toContain('"@type":"ContactPage"');
    expect(contactHtml).toContain('name="email"');
    expect(contactHtml).toMatch(/autocomplete="email"/i);
    expect(contactHtml).toContain('Only used to reply to you.');
    expect(contactHtml).toContain('name="name"');
    expect(contactHtml).toMatch(/autocomplete="name"/i);
    expect(contactHtml).toContain('name="topic"');
    expect(contactHtml).toContain('name="page"');
    expect(contactHtml).toContain('name="message"');
    expect(contactHtml).toMatch(/minlength="10"/i);
    expect(contactHtml).toMatch(/maxlength="2000"/i);
    expect(contactHtml).toContain('name="botcheck"');
    expect(contactHtml).toContain('name="subject"');
    expect(contactHtml).toContain('name="_subject"');
    expect(contactHtml).toContain('value="LetterLoupe contact form"');
    expect(contactHtml).toContain('action="https://formsubmit.co/bhardwajarpit79@gmail.com"');
    expect(contactHtml).toContain('name="_template"');
    expect(contactHtml).toContain('value="table"');
    expect(contactHtml).toContain('name="_replyto"');
    const visibleText = contactHtml.replace(/<[^>]+>/g, ' ');
    expect(visibleText).not.toContain('bhardwajarpit79@gmail.com');
    expect(contactHtml).toContain('We use your email only to reply. Messages are delivered by our form service.');
    expect(contactHtml).toMatch(/href="\/privacy\/"[^>]*>Privacy Policy<\/a>/);

    const pagesNeedingReport = [
      { file: 'index.html', expectedHref: '/contact/?topic=problem&amp;page=%2F' },
      { file: 'five-letter/index.html', expectedHref: '/contact/?topic=problem&amp;page=%2Ffive-letter%2F' },
      { file: 'finder/index.html', expectedHref: '/contact/?topic=problem&amp;page=%2Ffinder%2F' },
      { file: 'anagram/index.html', expectedHref: '/contact/?topic=problem&amp;page=%2Fanagram%2F' },
      { file: 'word-checker/index.html', expectedHref: '/contact/?topic=problem&amp;page=%2Fword-checker%2F' },
      { file: 'words/index.html', expectedHref: '/contact/?topic=problem&amp;page=%2Fwords%2F' },
      { file: 'words/5-letter/index.html', expectedHref: '/contact/?topic=problem&amp;page=%2Fwords%2F5-letter%2F' },
      {
        file: 'words/5-letter/starting-with-a/index.html',
        expectedHref: '/contact/?topic=problem&amp;page=%2Fwords%2F5-letter%2Fstarting-with-a%2F',
      },
    ];

    for (const p of pagesNeedingReport) {
      const html = fs.readFileSync(path.join(DIST_DIR, p.file), 'utf8');
      expect(html, `${p.file} missing report link`).toContain('Report a problem with this page');
      expect(html, `${p.file} missing expected href`).toContain(p.expectedHref);
    }
  });
});
