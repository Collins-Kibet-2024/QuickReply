import { describe, it, expect } from 'vitest';
import { isSendable, toBotMessage, errorMessage, parseMarkdown } from '../../public/chat-view.js';

const plain = (text) => ({ text, bold: false });
const bold = (text) => ({ text, bold: true });

describe('parseMarkdown', () => {
  it('turns plain text into one paragraph', () => {
    expect(parseMarkdown('Lumen observes 11 paid holidays.')).toEqual([
      { type: 'paragraph', runs: [plain('Lumen observes 11 paid holidays.')] },
    ]);
  });

  it('splits paragraphs on blank lines and keeps single line breaks', () => {
    expect(parseMarkdown('First line\nsame paragraph\n\nSecond paragraph')).toEqual([
      { type: 'paragraph', runs: [plain('First line\nsame paragraph')] },
      { type: 'paragraph', runs: [plain('Second paragraph')] },
    ]);
  });

  it('marks **bold** spans', () => {
    expect(parseMarkdown('You get **15 days** of PTO.')).toEqual([
      { type: 'paragraph', runs: [plain('You get '), bold('15 days'), plain(' of PTO.')] },
    ]);
  });

  it('leaves an unclosed ** as literal text', () => {
    expect(parseMarkdown('2 ** 3 is not bold')).toEqual([
      { type: 'paragraph', runs: [plain('2 ** 3 is not bold')] },
    ]);
  });

  it('builds a bullet list from "- " and "* " lines, with bold inside items', () => {
    expect(parseMarkdown('- **0–2 years:** 15 days\n* 3+ years: 20 days')).toEqual([
      {
        type: 'list',
        items: [
          [bold('0–2 years:'), plain(' 15 days')],
          [plain('3+ years: 20 days')],
        ],
      },
    ]);
  });

  it('separates a paragraph from a list that follows it without a blank line', () => {
    expect(parseMarkdown('PTO by tenure:\n- Year 1: 15 days\n- Year 3: 20 days\n\nSource: PTO policy')).toEqual([
      { type: 'paragraph', runs: [plain('PTO by tenure:')] },
      { type: 'list', items: [[plain('Year 1: 15 days')], [plain('Year 3: 20 days')]] },
      { type: 'paragraph', runs: [plain('Source: PTO policy')] },
    ]);
  });

  it('handles CRLF line endings and surrounding whitespace', () => {
    expect(parseMarkdown('  Intro\r\n\r\n- one\r\n- two  \r\n')).toEqual([
      { type: 'paragraph', runs: [plain('Intro')] },
      { type: 'list', items: [[plain('one')], [plain('two')]] },
    ]);
  });

  it('keeps HTML as literal text, never as markup', () => {
    const blocks = parseMarkdown('<img src=x onerror=alert(1)> **<b>hi</b>**');

    expect(blocks).toEqual([
      { type: 'paragraph', runs: [plain('<img src=x onerror=alert(1)> '), bold('<b>hi</b>')] },
    ]);
  });

  it('returns no blocks for empty text', () => {
    expect(parseMarkdown('')).toEqual([]);
    expect(parseMarkdown(undefined)).toEqual([]);
  });
});

describe('isSendable', () => {
  it.each(['', '   ', '\n\t', undefined, null])('rejects empty input %j', (text) => {
    expect(isSendable(text)).toBe(false);
  });

  it('accepts a normal question', () => {
    expect(isSendable('How many paid holidays do we get?')).toBe(true);
  });

  it('rejects input over 1,000 characters', () => {
    expect(isSendable('a'.repeat(1000))).toBe(true);
    expect(isSendable('a'.repeat(1001))).toBe(false);
  });
});

describe('toBotMessage', () => {
  it('AC3.2: a RESTRICTED deflection becomes a "Contact HR" card', () => {
    const message = toBotMessage({
      kind: 'deflection',
      tier: 'RESTRICTED',
      answer: "I can't help with that here.",
      sources: [],
    });

    expect(message).toEqual({
      variant: 'deflection',
      label: 'Contact HR',
      text: "I can't help with that here.",
      sources: [],
    });
  });

  it('AC3.2: a PERSONAL redirect becomes a self-service card', () => {
    const message = toBotMessage({
      kind: 'redirect',
      tier: 'PERSONAL',
      answer: 'Please check the self-service portal.',
      sources: [],
    });

    expect(message.variant).toBe('redirect');
    expect(message.label).toBe('Your records');
  });

  it('a PUBLIC answer is a plain answer with its sources', () => {
    const sources = [{ title: 'Company Holidays › Paid holidays', source: 'data/handbook/holidays.md' }];

    const message = toBotMessage({ kind: 'answer', tier: 'PUBLIC', answer: '11 holidays.', sources });

    expect(message).toEqual({ variant: 'answer', label: null, text: '11 holidays.', sources });
  });

  it('a no-match reply is shown as a plain answer', () => {
    const message = toBotMessage({ kind: 'no_match', tier: 'PUBLIC', answer: 'Not found.', sources: [] });

    expect(message.variant).toBe('answer');
  });

  it('treats an unknown kind as the more restrictive card, never a plain answer', () => {
    const message = toBotMessage({ kind: 'surprise', answer: 'Hmm.' });

    expect(message.variant).toBe('deflection');
    expect(message.sources).toEqual([]);
  });
});

describe('errorMessage', () => {
  it('asks for a shorter question on 400', () => {
    expect(errorMessage(400)).toMatch(/1,000 characters/);
  });

  it.each([413, 500, 502, undefined])('gives a friendly retry message for %j', (status) => {
    expect(errorMessage(status)).toMatch(/try again/i);
  });
});
