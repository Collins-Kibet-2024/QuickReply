import { readdir } from 'node:fs/promises';
import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

function setup() {
  const llmClient = { answer: vi.fn() };
  return createApp({ llmClient, handbook: [] });
}

describe('chat UI static files', () => {
  it('AC3.1: GET / serves the chat page with a message form', async () => {
    const res = await request(setup()).get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('<form');
    expect(res.text).toContain('id="messages"');
    expect(res.text).toContain('src="app.js"');
  });

  it('AC3.3: the page tells users it only answers general policy questions', async () => {
    const res = await request(setup()).get('/');

    expect(res.text).toMatch(/only answer general .*policy questions/i);
  });

  it.each(['/app.js', '/chat-view.js'])('serves %s as JavaScript', async (path) => {
    const res = await request(setup()).get(path);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/javascript/);
  });

  it('serves the stylesheet', async () => {
    const res = await request(setup()).get('/styles.css');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/css/);
  });

  it('serves no API keys or Anthropic endpoints to the browser', async () => {
    const files = await readdir(new URL('../../public/', import.meta.url));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const res = await request(setup()).get(`/${file}`);
      expect(res.status, file).toBe(200);
      for (const secret of [/ANTHROPIC/i, /sk-ant/i, /api\.anthropic\.com/i, /x-api-key/i]) {
        expect(res.text, `${file} contains ${secret}`).not.toMatch(secret);
      }
    }
  });

  it('browser code never inserts HTML strings (replies come from the LLM)', async () => {
    const files = (await readdir(new URL('../../public/', import.meta.url))).filter((f) => f.endsWith('.js'));

    for (const file of files) {
      const res = await request(setup()).get(`/${file}`);
      expect(res.text, file).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|DOMParser/);
    }
  });

  it('keeps POST /api/chat working alongside the static files', async () => {
    const res = await request(setup()).post('/api/chat').send({ message: 'Is Dan on PTO?' });

    expect(res.status).toBe(200);
    expect(res.body.kind).toBe('deflection');
  });
});
