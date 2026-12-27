import { useEffect, useState } from 'react';
import {
  applyCharacter,
  libraryKey,
  parseLibrary,
  saveCharacter,
  styleName,
  type Character,
} from './characterStore';
import { readImage, type StoryArt } from './storyArt';

export function CharacterLibrary({
  art,
  change,
  locked,
  canSave,
}: {
  art: StoryArt;
  change: (a: StoryArt) => void;
  locked: boolean;
  canSave: boolean;
}) {
  const [entries, setEntries] = useState<Character[]>([]);
  const [selected, setSelected] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [image, setImage] = useState('');
  const [ready, setReady] = useState(false);
  const item = entries.find((e) => e.name === selected);
  useEffect(() => {
    try {
      const list = parseLibrary(JSON.parse(localStorage.getItem(libraryKey) ?? '[]'));
      setEntries(list);
      setSelected(list[0]?.name ?? '');
      setReady(true);
    } catch {
      setMessage('Could not open the local character library.');
    }
  }, []);
  useEffect(() => {
    let live = true;
    setImage('');
    if (item)
      readImage(item.portrait)
        .then((url) => {
          if (live) setImage(url);
        })
        .catch(() => {
          if (live) setMessage('Portrait missing on this computer.');
        });
    return () => {
      live = false;
    };
  }, [item]);
  function commit(next: Character[], notice: string) {
    try {
      localStorage.setItem(libraryKey, JSON.stringify(next));
      setEntries(next);
      setSelected(next[0]?.name ?? '');
      setName('');
      setMessage(notice);
    } catch {
      setMessage('Unable to save the library. Check local storage space.');
    }
  }
  return (
    <fieldset
      disabled={locked || !ready}
      style={{
        minWidth: 0,
        border: '1px solid #80869b66',
        borderRadius: 10,
        display: 'grid',
        gap: 8,
        margin: '12px 0',
      }}
    >
      <legend>Character library · {entries.length}</legend>
      {item ? (
        <>
          <label className="live-field">
            Saved character
            <select
              value={selected}
              onChange={(e) => {
                setImage('');
                setSelected(e.target.value);
                setMessage('');
              }}
            >
              {entries.map((e) => (
                <option key={e.name}>{e.name}</option>
              ))}
            </select>
          </label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {image && (
              <img width="70" height="70" style={{ borderRadius: 8 }} alt="Saved portrait" src={image} />
            )}
            <small style={{ overflowWrap: 'anywhere' }}>
              {styleName(item.style)} · {item.character.slice(0, 110)}
            </small>
          </div>
          <div className="shorts-remix-bar">
            <button
              disabled={!image}
              onClick={() => {
                const next = applyCharacter(art, item);
                if (
                  art.frames.length &&
                  !next.frames.length &&
                  !window.confirm('Replace the character and detach generated scenes from this project?')
                )
                  return;
                change(next);
                setMessage('Using ' + item.name + ' in this project.');
              }}
            >
              Use character
            </button>
            <button
              onClick={() => {
                if (
                  window.confirm(
                    'Remove ' + item.name + ' from this library? Existing projects keep their artwork.',
                  )
                )
                  commit(
                    entries.filter((e) => e !== item),
                    'Removed from library.',
                  );
              }}
            >
              Remove
            </button>
          </div>
        </>
      ) : (
        <small>Generate a portrait, then save it here to reuse on this computer.</small>
      )}
      {canSave && (
        <>
          <label className="live-field">
            Character name
            <input maxLength={60} value={name} placeholder="Mira" onChange={(e) => setName(e.target.value)} />
          </label>
          <button
            disabled={!name.trim()}
            onClick={() => {
              try {
                commit(saveCharacter(entries, name, art), 'Saved ' + name.trim() + ' on this computer.');
              } catch (e) {
                setMessage(String(e));
              }
            }}
          >
            Save character
          </button>
        </>
      )}
      {message && <small role="status">{message}</small>}
    </fieldset>
  );
}
