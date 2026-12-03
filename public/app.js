// DOM wiring for the chat page. Talks only to the same-origin /api/chat route.
// All text is inserted with textContent: replies come from an LLM and are untrusted.
import { isSendable, toBotMessage, errorMessage, parseMarkdown } from './chat-view.js';

const form = document.getElementById('chat-form');
const input = document.getElementById('message');
const sendButton = document.getElementById('send');
const messages = document.getElementById('messages');

let waiting = false;

function scrollToBottom() {
  messages.scrollTop = messages.scrollHeight;
}

function appendItem(className) {
  const item = document.createElement('li');
  item.className = `msg ${className}`;
  messages.append(item);
  scrollToBottom();
  return item;
}

function appendUserMessage(text) {
  appendItem('msg--user').textContent = text;
}

function appendLoading() {
  const item = appendItem('msg--loading');
  item.setAttribute('aria-busy', 'true');
  item.setAttribute('aria-label', 'Assistant is thinking');
  const dots = document.createElement('span');
  dots.className = 'dots';
  dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 3; i += 1) {
    const dot = document.createElement('span');
    dot.textContent = '•';
    dots.append(dot);
  }
  item.append('Thinking ', dots);
  return item;
}

/** Append text runs to `parent`, wrapping bold runs in <strong>. Text only, never HTML. */
function appendRuns(parent, runs) {
  for (const { text, bold } of runs) {
    if (bold) {
      const strong = document.createElement('strong');
      strong.textContent = text;
      parent.append(strong);
    } else {
      parent.append(text);
    }
  }
}

/** Build the reply body from parsed markdown blocks with createElement and textContent. */
function renderMarkdown(text) {
  const body = document.createElement('div');
  body.className = 'msg__body';
  for (const block of parseMarkdown(text)) {
    if (block.type === 'list') {
      const list = document.createElement('ul');
      for (const runs of block.items) {
        const li = document.createElement('li');
        appendRuns(li, runs);
        list.append(li);
      }
      body.append(list);
    } else {
      const p = document.createElement('p');
      appendRuns(p, block.runs);
      body.append(p);
    }
  }
  return body;
}

function renderBotMessage(item, { variant, label, text, sources }) {
  item.className = `msg msg--${variant}`;
  item.removeAttribute('aria-busy');
  item.removeAttribute('aria-label');
  item.replaceChildren();

  if (label) {
    const labelEl = document.createElement('strong');
    labelEl.className = 'msg__label';
    labelEl.textContent = label;
    item.append(labelEl);
  }
  item.append(renderMarkdown(text));

  if (sources.length > 0) {
    const footer = document.createElement('div');
    footer.className = 'msg__sources';
    footer.textContent = 'Sources:';
    const list = document.createElement('ul');
    for (const { title } of sources) {
      const li = document.createElement('li');
      li.textContent = title;
      list.append(li);
    }
    footer.append(list);
    item.append(footer);
  }
  scrollToBottom();
}

function renderError(item, status) {
  renderBotMessage(item, { variant: 'error', label: 'Something went wrong', text: errorMessage(status), sources: [] });
}

function updateSendButton() {
  sendButton.disabled = waiting || !isSendable(input.value);
}

function setWaiting(value) {
  waiting = value;
  input.disabled = value;
  form.setAttribute('aria-busy', String(value));
  updateSendButton();
}

async function askQuestion(text) {
  const reply = appendLoading();
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text }),
    });
    if (!res.ok) {
      renderError(reply, res.status);
      return;
    }
    renderBotMessage(reply, toBotMessage(await res.json()));
  } catch {
    renderError(reply);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = input.value;
  if (waiting || !isSendable(text)) return;

  appendUserMessage(text.trim());
  input.value = '';
  setWaiting(true);
  try {
    await askQuestion(text.trim());
  } finally {
    setWaiting(false);
    input.focus();
  }
});

input.addEventListener('input', updateSendButton);
updateSendButton();
input.focus();
