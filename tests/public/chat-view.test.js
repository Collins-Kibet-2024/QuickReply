import { describe, it, expect } from 'vitest';
import { isSendable, toBotMessage, errorMessage } from '../../public/chat-view.js';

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
