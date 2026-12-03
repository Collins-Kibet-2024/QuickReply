// Pure, DOM-free helpers for the chat UI. Unit-tested in tests/public/chat-view.test.js.

export const MAX_MESSAGE_LENGTH = 1000;

const CARD_LABELS = {
  deflection: 'Contact HR',
  redirect: 'Your records',
};

/** True if `text` is worth sending: not blank and within the server's length limit. */
export function isSendable(text) {
  if (typeof text !== 'string') return false;
  return text.trim().length > 0 && text.length <= MAX_MESSAGE_LENGTH;
}

/**
 * Map a `POST /api/chat` response body to what the UI renders.
 * Deflections (RESTRICTED) and redirects (PERSONAL) become cards; answers and
 * no-match replies are plain. An unknown kind is shown as a deflection card.
 */
export function toBotMessage(body) {
  const kind = body?.kind;
  const text = typeof body?.answer === 'string' ? body.answer : '';

  if (kind === 'answer' || kind === 'no_match') {
    return { variant: 'answer', label: null, text, sources: Array.isArray(body.sources) ? body.sources : [] };
  }

  const variant = kind === 'redirect' ? 'redirect' : 'deflection';
  return { variant, label: CARD_LABELS[variant], text, sources: [] };
}

const BULLET = /^[-*]\s+(.*)$/;
const BOLD = /\*\*(.+?)\*\*/g;

/** Split one line of text into plain and **bold** runs. */
function parseRuns(text) {
  const runs = [];
  let last = 0;
  for (const match of text.matchAll(BOLD)) {
    if (match.index > last) runs.push({ text: text.slice(last, match.index), bold: false });
    runs.push({ text: match[1], bold: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) runs.push({ text: text.slice(last), bold: false });
  return runs;
}

/**
 * Parse the small markdown subset the LLM uses (paragraphs, "-"/"*" bullet
 * lists, **bold**) into plain data. Returns
 * `[{ type: 'paragraph', runs }, { type: 'list', items: [runs] }]`, where each
 * run is `{ text, bold }`. Text is never interpreted as HTML: the caller
 * renders it with textContent.
 */
export function parseMarkdown(markdown) {
  if (typeof markdown !== 'string') return [];

  const blocks = [];
  let paragraph = [];
  let list = null;

  const flushParagraph = () => {
    if (paragraph.length > 0) blocks.push({ type: 'paragraph', runs: parseRuns(paragraph.join('\n')) });
    paragraph = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    const bullet = line.match(BULLET);

    if (line === '') {
      flushParagraph();
      flushList();
    } else if (bullet) {
      flushParagraph();
      list ??= { type: 'list', items: [] };
      list.items.push(parseRuns(bullet[1]));
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();
  return blocks;
}

/** A friendly message for a failed request; never the raw server error. */
export function errorMessage(status) {
  if (status === 400) {
    return `Please enter a question under ${MAX_MESSAGE_LENGTH.toLocaleString('en-US')} characters.`;
  }
  return "Sorry, I couldn't get an answer right now. Please try again in a moment.";
}
