import { SourceMaterial } from './SourceMaterial';
import { useState } from 'react';
import type { Recording } from '../core/model';

const modes = [
  ['strict', 'Documentary'], ['factual_speculation', 'Documentary with speculation'],
  ['historical_fiction', 'Historical fiction'], ['pure_fiction', 'Fiction'],
];
type Project = { id: string; topic: string; working_title?: string; status: string; error_message?: string; claims: { claim_text: string; source_urls: string[] }[]; artifacts: { artifact_type: string; version: number; payload?: { script?: string } }[] };
export function Stories({ onImport, onClose }: { onImport: (recording: Recording) => void; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState('original');
  const [author, setAuthor] = useState('');
  const [rights, setRights] = useState('');
  const [url, setUrl] = useState('http://127.0.0.1:8000');
  const [key, setKey] = useState('');
  const [sources, setSources] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [provider, setProvider] = useState('gemini');
  const [voice, setVoice] = useState('default');
  const [rate, setRate] = useState('');
  const [topic, setTopic] = useState('');
  const [storyMode, setStoryMode] = useState('factual_speculation');
  const [projects, setProjects] = useState<{ id: string; topic: string }[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [script, setScript] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function run(operation: () => Promise<void>) {
    setBusy(true); setNotice('');
    try { await operation(); } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }
  async function load(id: string) {
    const next: Project = await window.studio!.storyEngine({ action: 'get', id });
    setProject(next);
    setScript(next.artifacts.filter(a => a.artifact_type === 'script_final').sort((a, b) => b.version - a.version)[0]?.payload?.script ?? '');
  }
  async function action(action: string, extra = {}) {
    await window.studio!.storyEngine({ action, id: project!.id, ...extra });
    await load(project!.id);
  }
  return <div className="story-overlay"><section className="story-dialog" role="dialog" aria-modal="true" aria-label="Stories and books">
    <h2>Stories & books</h2><button onClick={onClose} disabled={busy}>Close</button>
    <fieldset disabled={busy}><legend>Import a chapter</legend>
      <button onClick={() => void run(async () => { const item = await window.studio!.importStory(); if (item) onImport(item); })}>Import story package</button>
      <label>Title<input value={title} onChange={e => setTitle(e.target.value)} /></label>
      <label>Author / credit<input value={author} onChange={e => setAuthor(e.target.value)} /></label>
      <label>Source and reuse rights<input value={rights} onChange={e => setRights(e.target.value)} /></label>
      <label>Recording type<select aria-label="Recording type" value={mode} onChange={e => setMode(e.target.value)}><option value="original">Original narration</option><option value="public_domain">Public-domain book</option>{modes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <button disabled={!title.trim() || !rights.trim()} onClick={() => void run(async () => {
        const item = await window.studio!.importStory({ schemaVersion: 1, title, author, rights, storyMode: mode, cues: [] });
        if (item) onImport(item);
      })}>Choose narration audio</button>
      <p>Import chapters up to ten minutes. A story package is a JSON manifest beside its audio file, with optional timed captions. After import, select “Narration timing &amp; scenes” in the recording library to add word timings and layered landscapes.</p>
    </fieldset>
    <fieldset disabled={busy}><legend>Produce a story</legend>
      <label>Local engine URL<input value={url} onChange={e => setUrl(e.target.value)} /></label>
      <label>Engine API key<input type="password" value={key} onChange={e => setKey(e.target.value)} /></label>
      <button onClick={() => void run(async () => {
        const response = await window.studio!.storyEngine({ action: 'connect', url, key });
        setProjects(response.projects ?? []); setNotice('Connected to the local Content Engine.');
      })}>Connect</button>
      <SourceMaterial onDraft={draft => {
        setTitle(draft.title); setText(draft.script); setAuthor('Based on ' + draft.credit);
        setSources(draft.sources); setMode('factual_speculation');
        setRights('Original source-based commentary. Source credit: ' + draft.sources.join(' · '));
      }} />
      <h3>Narration</h3>
      <label>Approved text<textarea aria-label="Approved text" rows={6} value={text} onChange={e => setText(e.target.value)} maxLength={10000} /></label>
      <label>Provider<select aria-label="Provider" value={provider} onChange={e => setProvider(e.target.value)}><option value="gemini">Gemini</option><option value="openai">OpenAI</option><option value="elevenlabs">ElevenLabs</option></select></label>
      <label>Voice name or ID<input value={voice} onChange={e => setVoice(e.target.value)} /></label>
      <label>Your price per 1,000 characters in USD (optional)<input type="number" min="0" step="0.001" value={rate} onChange={e => setRate(e.target.value)} /></label>
      <p>{text.length.toLocaleString()} characters{rate !== '' ? ' · estimated $' + (text.length / 1000 * Number(rate)).toFixed(2) : ''}. Use your provider’s effective character rate for this estimate. Token-based billing and regenerated passages can change the total.</p>
      <button disabled={text.trim().length < 20 || !title.trim() || !rights.trim()} onClick={() => void run(async () => {
        const item = await window.studio!.storyEngine({ action: 'narrate', title, text, provider, voice, author, rights, sources, storyMode: mode });
        onImport(item);
      })}>Generate and import narration</button>
      <p>Uses the title, credit and rights entered above. Identical text, model and voice reuse the engine’s saved audio. Start with a short passage to audition a voice.</p>
      <label>Existing project<select aria-label="Existing project" value={project?.id ?? ''} onChange={e => { if (e.target.value) void run(() => load(e.target.value)); }}><option value="">Choose a project</option>{projects.map(p => <option value={p.id} key={p.id}>{p.topic}</option>)}</select></label>
      <label>Topic<input value={topic} onChange={e => setTopic(e.target.value)} placeholder="Antediluvian flood myths" /></label>
      <label>Story mode<select aria-label="Story mode" value={storyMode} onChange={e => setStoryMode(e.target.value)}>{modes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <button disabled={topic.trim().length < 2} onClick={() => void run(async () => {
        const next = await window.studio!.storyEngine({ action: 'create', project: { topic, story_mode: storyMode, target_duration_sec: 90 } });
        setProjects(previous => [...previous, next]); await load(next.id);
      })}>Create 90-second project</button>
      <p>Research and narration use the providers configured in TikTokDownloader and may incur API charges. Each production step starts when you select it.</p>
      {project && <section>
        <h3>{project.working_title || project.topic}</h3><p role="status">{project.status} {project.error_message}</p>
        <button onClick={() => void run(() => load(project.id))}>Refresh progress</button>
        {['DRAFT', 'RESEARCH_READY', 'SCRIPT_DRAFTED'].includes(project.status) && <button onClick={() => void run(() => action('advance'))}>Research and draft</button>}
        <label>Narration script<textarea aria-label="Narration script" rows={7} value={script} onChange={e => setScript(e.target.value)} /></label>
        {project.status === 'SCRIPT_REVIEWED' && <><button onClick={() => void run(() => action('script', { script }))}>Save script edits</button><button onClick={() => void run(() => action('approve', { gate: 'script' }))}>Approve saved script</button></>}
        {project.status === 'SCRIPT_APPROVED' && <button onClick={() => void run(() => action('approve', { gate: 'voice' }))}>Generate narration</button>}
        <button onClick={() => void run(async () => { const item = await window.studio!.storyEngine({ action: 'import', id: project.id }); onImport(item); })}>Import finished narration</button>
        <details><summary>Claims and sources</summary>{project.claims.map((claim, i) => <p key={i}>{claim.claim_text}<br />{claim.source_urls.join(' · ')}</p>)}</details>
      </section>}
    </fieldset>
    {busy && <p role="status">Working…</p>}{notice && <p role="status">{notice}</p>}
  </section></div>;
}
