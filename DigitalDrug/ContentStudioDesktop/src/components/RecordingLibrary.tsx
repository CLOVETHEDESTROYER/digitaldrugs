import { useState } from 'react';
import type { Recording } from '../core/model';

function SoundIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10v4m3-7v10m4-14v18m4-14v10m3-7v4" /></svg>; }
export function RecordingLibrary({ recordings, selected, disabled, onSelect, onEditStory }: {
  recordings: Recording[]; selected: string; disabled: boolean; onSelect: (id: string) => void; onEditStory?: () => void;
}) {
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const visible = recordings.filter(item => `${item.title} ${item.subtitle}`.toLowerCase().includes(query.toLowerCase()));
  const groups = [...new Set(visible.map(item => item.category))];
  return <aside className="library" aria-label="Recording library">
    <h2>Recordings</h2>
    <div className="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input aria-label="Find a recording" placeholder="Find a recording" value={query} onChange={event => setQuery(event.target.value)} /></div>
    <div className="recordings">{groups.map(group => <section key={group}>
      <h3>{group}</h3>
      {visible.filter(item => item.category === group).map(item => <button key={item.id} className={`recording ${item.id === selected ? 'selected' : ''}`} aria-pressed={item.id === selected} disabled={disabled} onClick={() => onSelect(item.id)}><span className="sound-icon"><SoundIcon /></span><span>{item.title}</span></button>)}
    </section>)}{!visible.length && <p className="muted">No recordings match your search.</p>}</div>
    {selected.startsWith('story-') && <button className="story-timeline-button" disabled={disabled || !window.studio} onClick={onEditStory}>Narration timing &amp; scenes</button>}
    {recordings.find(r => r.id === selected)?.metadata && <details><summary>Story sources & credits</summary><button disabled={disabled} onClick={async () => {
        try { const folder = await window.studio?.exportStory(selected); if (folder) setNotice('Story package saved to ' + folder); }
        catch (error) { setNotice(String(error)); }
      }}>Save story package</button><p>{recordings.find(r => r.id === selected)?.metadata?.storyMode}</p><p>{recordings.find(r => r.id === selected)?.metadata?.author}</p><p>{recordings.find(r => r.id === selected)?.metadata?.rights}</p><p>{recordings.find(r => r.id === selected)?.metadata?.sources.join(' · ')}</p></details>}
    <p role="status">{notice}</p><p className="privacy">Your recordings stay on this computer.</p>
  </aside>;
}
