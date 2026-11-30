import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { StoryEngine } = require('../electron/story-engine.cjs');
test('local engine contract handles auth, projects and cached narration import', async () => {
  const calls = [];
  const server = http.createServer(async (req, res) => {
    calls.push(req.url);
    assert.equal(req.headers['x-api-key'], 'test-key');
    let body = '';
    for await (const data of req) body += data;
    if (req.url === '/api/v1/content/projects' && req.method === 'POST') {
      assert.equal(JSON.parse(body).topic, 'Flood myths');
      res.end(JSON.stringify({ id: 'project-1' }));
    } else if (req.url === '/api/v1/content/studio/narrate') {
      assert.equal(JSON.parse(body).provider, 'gemini');
      res.end(JSON.stringify({ download_url: '/downloads/content/voice.wav', cached: true }));
    } else if (req.url.startsWith('/downloads/')) res.end('fixture audio bytes');
    else res.end(JSON.stringify({ projects: [] }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const library = { importAudio: async (file, metadata) => { assert.equal(await readFile(file, 'utf8'), 'fixture audio bytes'); return metadata; } };
    const engine = new StoryEngine(library);
    assert.throws(() => engine.connect({ url: 'https://example.org' }), /local/);
    const url = 'http://127.0.0.1:' + server.address().port;
    await engine.action({ action: 'connect', url, key: 'test-key' });
    assert.equal((await engine.action({ action: 'create', project: { topic: 'Flood myths' } })).id, 'project-1');
    const item = await engine.action({ action: 'narrate', title: 'A chapter', text: 'Narration text', provider: 'gemini', voice: 'Kore', rights: 'Original', storyMode: 'original' });
    assert.equal(item.title, 'A chapter');
    assert.equal(calls.length, 4);
    await assert.rejects(engine.action({ action: 'get', id: '../private' }), /Invalid/);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
