const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

class StoryEngine {
  constructor(library) { this.library = library; this.base = null; this.key = ''; }
  connect({ url, key }) {
    const base = new URL(url);
    if (!['http:', 'https:'].includes(base.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || base.username || base.password) throw new Error('Use the local story engine URL, such as http://127.0.0.1:8000.');
    this.base = base.origin;
    this.key = typeof key === 'string' ? key : '';
  }
  async request(route, method = 'GET', body) {
    if (!this.base) throw new Error('Connect the local story engine first.');
    const response = await fetch(this.base + '/api/v1/content' + route, {
      method, redirect: 'error', signal: AbortSignal.timeout(180000),
      headers: { 'Content-Type': 'application/json', 'X-API-Key': this.key },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) throw new Error('Story engine ' + response.status + ': ' + (await response.text()).slice(0, 500));
    return response.json();
  }
  async action(input) {
    if (input.action === 'connect') { this.connect(input); return this.request('/projects'); }
    if (input.action === 'list') return this.request('/projects');
    if (input.action === 'create') return this.request('/projects', 'POST', input.project);
    if (input.action === 'source') return this.request('/studio/source', 'POST', { kind: input.kind, value: input.value, credit: input.credit, language: input.language });
    if (input.action === 'distill') return this.request('/studio/distill', 'POST', { source_id: input.source_id, format: input.format, duration: input.duration, focus: input.focus });
    if (input.action === 'narrate') {
      const result = await this.request('/studio/narrate', 'POST', { title: input.title, text: input.text, provider: input.provider, voice: input.voice });
      return this.download(result.download_url, {
        schemaVersion: 1, title: input.title, storyMode: input.storyMode,
        author: input.author, rights: input.rights, script: input.text,
        narrator: input.provider + ' · ' + input.voice, sources: input.sources ?? [], cues: [],
      });
    }
    const id = input.id;
    if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(id)) throw new Error('Invalid project ID.');
    const route = '/projects/' + id;
    if (input.action === 'get') return this.request(route);
    if (input.action === 'advance') return this.request(route + '/advance', 'POST');
    if (input.action === 'script') return this.request(route + '/script', 'PATCH', { script: input.script });
    if (input.action === 'approve' && ['script', 'voice'].includes(input.gate)) return this.request(route + '/approve', 'POST', { gate: input.gate, actor: 'zenwave_host' });
    if (input.action !== 'import') throw new Error('Unknown story action.');
    const project = await this.request(route);
    if (!['SCENES_PLANNED', 'ASSETS_GENERATING', 'ASSETS_READY', 'AUDIO_MIXING', 'AUDIO_READY', 'RENDERING', 'RENDERED', 'QUALITY_REVIEW', 'APPROVED', 'READY_TO_PUBLISH', 'PUBLISHED'].includes(project.status)) throw new Error('Wait for narration to finish before importing.');
    const latest = type => project.artifacts.filter(a => a.artifact_type === type).sort((a, b) => b.version - a.version)[0];
    const audio = latest('narration_audio');
    if (!audio?.download_url) throw new Error('Narration has no downloadable audio.');
    return this.download(audio.download_url, {
      schemaVersion: 1, title: project.working_title || project.topic, storyMode: project.story_mode,
      script: latest('script_final')?.payload?.script ?? '', narrator: project.narrator_voice,
      sources: [...new Set((project.claims ?? []).flatMap(c => c.source_urls ?? []))],
      rights: 'Generated story. Review the project sources and narration before publishing.', cues: [],
    });
  }
  async download(downloadUrl, metadata) {
    const url = new URL(downloadUrl, this.base);
    if (url.origin !== this.base || !url.pathname.startsWith('/downloads/')) throw new Error('Unexpected narration location.');
    const response = await fetch(url, { redirect: 'error', headers: { 'X-API-Key': this.key }, signal: AbortSignal.timeout(120000) });
    if (!response.ok || Number(response.headers.get('content-length')) > 250000000) throw new Error('Could not download narration.');
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'zenwave-story-'));
    try {
      const file = path.join(folder, 'narration');
      let size = 0;
      const handle = await fs.open(file, 'w');
      try {
        for await (const chunk of response.body) {
          size += chunk.length;
          if (size > 250000000) throw new Error('Narration exceeds 250 MB.');
          await handle.write(chunk);
        }
      } finally { await handle.close(); }
      return await this.library.importAudio(file, metadata);
    } finally { await fs.rm(folder, { recursive: true, force: true }); }
  }
}
module.exports = { StoryEngine };
