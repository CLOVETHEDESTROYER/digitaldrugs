import { useState } from 'react';

type Source = { id: string; title: string; url: string; method: string; text: string };
type Distillation = {
  title: string;
  summary: string;
  key_points: { point: string; anchor: string; anchor_verified?: boolean }[];
  insights: { insight: string; basis: string; uncertainty: string }[];
  verification_notes: string[];
  script: string;
};
export function SourceMaterial({ onDraft }: { onDraft: (draft: { title: string; script: string; credit: string; sources: string[] }) => void }) {
  const [kind, setKind] = useState('text');
  const [value, setValue] = useState('');
  const [credit, setCredit] = useState('');
  const [language, setLanguage] = useState('en');
  const [format, setFormat] = useState('explainer');
  const [duration, setDuration] = useState('90');
  const [focus, setFocus] = useState('');
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<Distillation | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function run(operation: () => Promise<void>) {
    setBusy(true);
    setNotice('');
    try { await operation(); }
    catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }
  function reset() { setSource(null); setResult(null); setNotice(''); }
  return <fieldset disabled={busy}>
    <legend>Explain source material</legend>
    <label>Source type<select aria-label="Source type" value={kind} onChange={event => { setKind(event.target.value); setValue(''); reset(); }}>
      <option value="text">Pasted text or transcript</option><option value="article">Article link</option><option value="youtube">YouTube video</option>
    </select></label>
    <label>{kind === 'text' ? 'Source text' : 'Source link'}<textarea aria-label={kind === 'text' ? 'Source text' : 'Source link'} rows={kind === 'text' ? 6 : 2} value={value} maxLength={120000} onChange={event => { setValue(event.target.value); reset(); }} /></label>
    <label>Source credit or original link<input value={credit} onChange={event => { setCredit(event.target.value); reset(); }} maxLength={2000} /></label>
    {kind === 'youtube' && <label>Caption language<input value={language} onChange={event => { setLanguage(event.target.value); reset(); }} maxLength={3} /></label>}
    <button disabled={!value.trim()} onClick={() => void run(async () => {
      setResult(null); setSource(null);
      setSource(await window.studio!.storyEngine({ action: 'source', kind, value, credit, language }));
    })}>Load source material</button>
    {source && <section>
      <h3>{source.title}</h3><p>{source.method} · {source.text.length.toLocaleString()} characters</p>
      <details><summary>Review extracted text</summary><textarea aria-label="Extracted source" readOnly rows={10} value={source.text} /></details>
      <label>Presentation<select aria-label="Presentation" value={format} onChange={event => setFormat(event.target.value)}>
        <option value="explainer">Clear explainer</option><option value="commentary">Points and commentary</option><option value="story">Narrative retelling</option>
      </select></label>
      <label>Target length<select aria-label="Target length" value={duration} onChange={event => setDuration(event.target.value)}>
        <option value="60">One minute</option><option value="90">90 seconds</option><option value="180">Three minutes</option><option value="300">Five minutes</option>
      </select></label>
      <label>Focus or questions<input value={focus} onChange={event => setFocus(event.target.value)} maxLength={2000} placeholder="Explain the evidence about Sumerian cities and add questions worth exploring." /></label>
      <button onClick={() => void run(async () => {
        setResult(null);
        setResult(await window.studio!.storyEngine({ action: 'distill', source_id: source.id, format, duration: Number(duration), focus }));
      })}>Distill into a draft</button>
      <p>Drafting uses the engine’s text model. Review its account of the source and its interpretations before generating narration.</p>
    </section>}
    {result && source && <section>
      <h3>{result.title}</h3><p>{result.summary}</p>
      <h4>What the source says</h4>{result.key_points.map((point, index) => <p key={index}>{point.point}<br /><small>{point.anchor}{point.anchor_verified === false ? ' · Check this source match' : ''}</small></p>)}
      <h4>Interpretations and questions</h4>{result.insights.map((point, index) => <p key={index}>{point.insight}<br /><small>{point.basis} {point.uncertainty}</small></p>)}
      {result.verification_notes.length > 0 && <><h4>Verify before presenting as fact</h4><ul>{result.verification_notes.map((note, index) => <li key={index}>{note}</li>)}</ul></>}
      <label>Source-based narration draft<textarea aria-label="Source-based narration draft" rows={9} value={result.script} onChange={event => setResult({ ...result, script: event.target.value })} maxLength={10000} /></label>
      <button disabled={result.script.trim().length < 20} onClick={() => {
        onDraft({ title: result.title, script: result.script, credit: source.title, sources: [source.url || source.title] });
        setNotice('Draft copied into Narration below. Review the credit, choose a voice, then generate.');
      }}>Use this narration draft</button>
    </section>}
    {busy && <p role="status">{source ? 'Preparing a source-based draft…' : 'Reading the source…'}</p>}
    {notice && <p role="status">{notice}</p>}
  </fieldset>;
}
