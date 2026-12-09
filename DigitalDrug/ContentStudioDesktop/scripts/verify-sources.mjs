import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-source-ui-'));
const audio = path.join(folder, 'fixture.wav');
assert.equal(spawnSync(require('ffmpeg-static'), ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=180:duration=3', audio]).status, 0);
const calls = [];
const server = http.createServer(async (request, response) => {
  let raw = '';
  for await (const chunk of request) raw += chunk;
  const input = raw ? JSON.parse(raw) : null;
  calls.push({ url: request.url, input });
  response.setHeader('Content-Type', 'application/json');
  if (request.url === '/api/v1/content/projects') response.end('{"projects":[]}');
  else if (request.url === '/api/v1/content/studio/source') {
    response.end(JSON.stringify({ id: 'a'.repeat(64), title: 'Ancient city source', url: input.kind === 'text' ? input.credit : input.value, method: input.kind, text: '[00:12] The speaker describes grain records in an ancient city. The source then discusses how scribes kept records of deliveries.' }));
  } else if (request.url === '/api/v1/content/studio/distill') {
    assert.equal(input.source_id, 'a'.repeat(64));
    response.end(JSON.stringify({ title: 'What the records reveal', summary: 'An explanation of the speaker’s account.',
      key_points: [{ point: 'The speaker discusses records.', anchor: '[00:12]', anchor_verified: true }],
      insights: [{ insight: 'Records can suggest coordination.', basis: 'Recorded deliveries.', uncertainty: 'This needs further evidence.' }],
      verification_notes: ['Check the date of the tablet.'], script: 'The speaker describes how records helped organize deliveries. One possible interpretation is that keeping records made coordination easier.' }));
  } else if (request.url === '/api/v1/content/studio/narrate') {
    assert.match(input.text, /speaker describes/);
    response.end('{"download_url":"/downloads/fixture.wav"}');
  } else if (request.url === '/downloads/fixture.wav') response.end(await readFile(audio));
  else { response.statusCode = 404; response.end('{}'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let app;
try {
  app = await _electron.launch({ executablePath: require('electron'), args: [root, '--user-data-dir=' + path.join(folder, 'profile')] });
  const page = await app.firstWindow();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.getByRole('button', { name: 'Stories & books', exact: true }).click();
  await page.getByLabel('Local engine URL', { exact: true }).fill('http://127.0.0.1:' + server.address().port);
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await page.getByText('Connected to the local Content Engine.', { exact: true }).waitFor();
  for (const kind of ['text', 'article', 'youtube']) {
    await page.getByLabel('Source type', { exact: true }).selectOption(kind);
    await page.getByLabel(kind === 'text' ? 'Source text' : 'Source link', { exact: true }).fill(kind === 'text' ? 'A transcript passage about administrative records and ancient cities, including the evidence described by the speaker.' : kind === 'article' ? 'https://example.org/article' : 'https://www.youtube.com/watch?v=abcdefghijk');
    await page.getByRole('button', { name: 'Load source material', exact: true }).click();
    await page.getByText('Review extracted text', { exact: true }).waitFor();
    await page.getByLabel('Presentation', { exact: true }).selectOption('commentary');
    await page.getByRole('button', { name: 'Distill into a draft', exact: true }).click();
    await page.getByLabel('Source-based narration draft', { exact: true }).waitFor();
    assert.ok((await page.getByLabel('Source-based narration draft', { exact: true }).inputValue()).includes('speaker describes'));
  }
  await page.getByRole('button', { name: 'Use this narration draft', exact: true }).click();
  assert.match(await page.getByLabel('Approved text', { exact: true }).inputValue(), /speaker describes/);
  assert.equal(await page.getByLabel('Title', { exact: true }).inputValue(), 'What the records reveal');
  await page.screenshot({ path: path.join(folder, 'source-review.png'), fullPage: true });
  await page.getByLabel('Provider', { exact: true }).selectOption('openai');
  await page.getByRole('button', { name: 'Generate and import narration', exact: true }).click();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => !document.querySelector('.export-button').disabled);
  const recording = await page.evaluate(async () => (await (await fetch('./library/catalog.json')).json())[0]);
  assert.deepEqual(recording.metadata.sources, ['https://www.youtube.com/watch?v=abcdefghijk']);
  assert.match(recording.metadata.script, /speaker describes/);
  assert.equal(recording.metadata.storyMode, 'factual_speculation');
  assert.deepEqual(calls.filter(c => c.url.endsWith('/studio/source')).map(c => c.input.kind), ['text', 'article', 'youtube']);
  assert.deepEqual(errors, []);
  console.log('Text, article and video UI flows, review, draft editing, narration handoff and preserved source credit pass. ' + folder);
} finally {
  await app?.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
