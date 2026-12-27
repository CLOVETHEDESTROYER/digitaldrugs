import { MouthGuide } from './MouthGuide';
import { moods, isFeeling, type Feeling } from './explainer/emotion';
import { prepareRig } from './explainer/acting';
import { getLayers } from './explainer/depth';
import { cutLayers } from './explainer/depth';
import { CharacterLibrary } from './CharacterLibrary';
import { styles, styleName } from './characterStore';
import { useState, useEffect, useRef } from 'react';
import type { ExplainerScene } from './explainer/script';
import { emptyArt, frameKey, readImage, saveImage, decode, storeImage, type StoryArt } from './storyArt';

export function StoryArtPanel({
  art = emptyArt,
  shape,
  scenes,
  disabled,
  change,
  openKey,
  frames,
}: {
  art?: StoryArt;
  shape: string;
  scenes: ExplainerScene[];
  disabled: boolean;
  change: (a: StoryArt) => void;
  openKey: () => void;
  frames: Map<string, HTMLImageElement>;
}) {
  const [portrait, setPortrait] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const stop = useRef(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      stop.current = true;
    };
  }, []);
  useEffect(() => {
    let live = true;
    setPortrait('');
    if (art.portrait)
      readImage(art.portrait)
        .then((url) => {
          if (live) setPortrait(url);
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    return () => {
      live = false;
    };
  }, [art.portrait]);
  const key = (s: ExplainerScene) => frameKey(s, shape);
  const missing = scenes.filter((s) => !frames.has(key(s)));
  async function generate(list?: ExplainerScene[]) {
    if (!window.studio) return setError('Open the desktop app to generate artwork.');
    const apiKey = localStorage.getItem('zenwave.geminiKey.v1')?.trim();
    if (!apiKey) {
      setError('Enter your Gemini API key in Script generator.');
      openKey();
      return;
    }
    stop.current = false;
    setError('');
    let next = art;
    try {
      for (const scene of list ?? [undefined]) {
        if (stop.current || !active.current) break;
        setBusy(
          scene ? 'Painting scene ' + (scene.index + 1) + ' of ' + scenes.length : 'Creating portrait…',
        );
        const { dataUrl } = await window.studio.generateShortImage({
          apiKey,
          shape: scene ? shape : 'square',
          kind: scene ? 'scene' : 'portrait',
          character: art.character,
          style: art.style,
          reference: scene ? portrait : undefined,
          scene: scene && scene.note + ' — ' + scene.caption,
        });
        if (!active.current) return;
        const id = await saveImage(dataUrl);
        if (!active.current) return;
        next = scene
          ? {
              ...next,
              frames: [
                ...next.frames.filter((f) => f.key !== key(scene) && scenes.some((s) => key(s) === f.key)),
                { key: key(scene), id },
              ],
            }
          : { ...art, portrait: id, frames: [] };
        change(next);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (active.current) setBusy('');
    }
  }
  async function buildDepth(scene: ExplainerScene) {
    const image = frames.get(key(scene));
    const studio = window.studio;
    if (!image || !studio) return;
    const apiKey = localStorage.getItem('zenwave.geminiKey.v1')?.trim();
    if (!apiKey) {
      openKey();
      return;
    }
    if (
      !window.confirm(
        'Send scene ' +
          (scene.index + 1) +
          ' to Gemini for a depth mask and clean background? Up to two billable image requests.',
      )
    )
      return;
    setError('');
    stop.current = false;
    try {
      const request = async (kind: string) =>
        (await studio.generateShortImage({ apiKey, kind, shape, reference: image.src })).dataUrl;
      setBusy('Separating scene ' + (scene.index + 1) + ' · 1 of 2');
      const mask = await decode(await request('depth-mask'));
      if (!active.current || stop.current) return;
      const parts = cutLayers(image, mask);
      setBusy('Rebuilding the background · 2 of 2');
      const plate = await request('clean-plate');
      if (!active.current) return;
      const check = await decode(plate);
      if (
        Math.abs(check.naturalWidth / check.naturalHeight / (image.naturalWidth / image.naturalHeight) - 1) >
        0.05
      )
        throw Error('Background aspect ratio changed. Original artwork kept.');
      const layers = {
        background: await saveImage(plate),
        subject: await storeImage(parts.subject),
        foreground: parts.foreground ? await storeImage(parts.foreground) : undefined,
      };
      if (active.current)
        change({ ...art, frames: art.frames.map((f) => (f.key === key(scene) ? { ...f, layers } : f)) });
    } catch (e) {
      if (active.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (active.current) setBusy('');
    }
  }
  async function animateCharacter(scene: ExplainerScene) {
    const image = frames.get(key(scene));
    const subject = image && getLayers(image)?.subject;
    const studio = window.studio;
    if (!image || !subject || !studio) return;
    const frame = art.frames.find((f) => f.key === key(scene));
    if (!frame?.layers) return;
    const layers = frame.layers;
    if (layers.rig) {
      change({
        ...art,
        frames: art.frames.map((f) => (f === frame ? { ...f, layers: { ...layers, rig: undefined } } : f)),
      });
      return;
    }
    const apiKey = localStorage.getItem('zenwave.geminiKey.v1')?.trim();
    if (!apiKey) {
      openKey();
      return;
    }
    if (
      !window.confirm(
        'Prepare a single front-facing portrait in scene ' +
          (scene.index + 1) +
          '? Gemini receives the scene for a face mask and closed-eye pose. Up to two billable image requests.',
      )
    )
      return;
    setError('');
    stop.current = false;
    try {
      const request = async (kind: string) =>
        decode((await studio.generateShortImage({ apiKey, kind, shape, reference: image.src })).dataUrl);
      setBusy('Mapping head and eyelids · 1 of 2');
      const mask = await request('head-mask');
      if (!active.current || stop.current) return;
      setBusy('Creating a closed-eye pose · 2 of 2');
      const closed = await request('closed-eyes');
      if (!active.current) return;
      const parts = prepareRig(subject, mask, closed);
      const rig = {
        ...parts,
        head: await storeImage(parts.head),
        body: await storeImage(parts.body),
        eyes: await storeImage(parts.eyes),
      };
      if (active.current)
        change({
          ...art,
          frames: art.frames.map((f) => (f === frame ? { ...f, layers: { ...layers, rig } } : f)),
        });
    } catch (e) {
      if (active.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (active.current) setBusy('');
    }
  }
  const [feeling, setFeeling] = useState<Feeling>('hope');
  async function editPose(scene: ExplainerScene) {
    const image = frames.get(key(scene));
    const head = image && getLayers(image)?.rig?.head;
    const frame = art.frames.find((f) => f.key === key(scene));
    const layers = frame?.layers;
    const rig = layers?.rig;
    if (!image || !head || !frame || !layers || !rig || !window.studio) return;
    const poses = { ...rig.poses };
    if (poses[feeling]) delete poses[feeling];
    else {
      const apiKey = localStorage.getItem('zenwave.geminiKey.v1')?.trim();
      if (!apiKey) {
        openKey();
        return;
      }
      if (
        !window.confirm(
          'Send scene ' + (scene.index + 1) + ' to Gemini for one billable ' + moods[feeling] + ' pose?',
        )
      )
        return;
      setBusy('Preparing ' + moods[feeling] + ' expression…');
      setError('');
      try {
        const { dataUrl } = await window.studio.generateShortImage({
          apiKey,
          kind: 'expression',
          shape,
          reference: image.src,
          emotion: feeling,
        });
        if (!active.current) return;
        const pose = await decode(dataUrl);
        const canvas = document.createElement('canvas');
        const w = (canvas.width = head.naturalWidth),
          h = (canvas.height = head.naturalHeight);
        if (Math.abs(pose.naturalWidth / pose.naturalHeight / (w / h) - 1) > 0.04)
          throw Error('Portrait framing changed. Original pose kept.');
        const c = canvas.getContext('2d')!;
        c.drawImage(pose, 0, 0, w, h);
        c.globalCompositeOperation = 'destination-in';
        c.drawImage(head, 0, 0);
        poses[feeling] = await storeImage(canvas.toDataURL('image/png'));
      } catch (e) {
        if (active.current) setError(e instanceof Error ? e.message : String(e));
        return;
      } finally {
        if (active.current) setBusy('');
      }
    }
    if (active.current)
      change({
        ...art,
        frames: art.frames.map((f) =>
          f === frame ? { ...f, layers: { ...layers, rig: { ...rig, poses } } } : f,
        ),
      });
  }
  const locked = disabled || !!busy;
  return (
    <details className="quantum-section">
      <summary style={{ cursor: 'pointer' }}>
        AI scene illustrations · {scenes.length - missing.length}/{scenes.length}
      </summary>
      <p className="muted">
        Gemini receives your descriptions and, for each scene, its text and the same portrait. Each image is a
        separate billable request. Review for visual differences.
      </p>
      <CharacterLibrary art={art} change={change} locked={locked} canSave={!!portrait} />
      <label className="live-field">
        Main character
        <textarea
          maxLength={500}
          disabled={locked || !!art.portrait}
          value={art.character}
          placeholder="Mira, 60, silver braid, amber coat, round glasses"
          onChange={(e) => change({ ...art, character: e.target.value })}
        />
      </label>
      <label className="live-field">
        Art style preset
        <select
          disabled={locked}
          value={styleName(art.style)}
          onChange={(e) => {
            const style = styles.find(([name]) => name === e.target.value)?.[1] ?? '';
            if (
              art.frames.length &&
              !window.confirm('Keep the portrait and detach existing scene images to change styles?')
            )
              return;
            change({ ...art, style, frames: [] });
          }}
        >
          {styles.map(([name]) => (
            <option key={name}>{name}</option>
          ))}
          <option>Custom</option>
        </select>
      </label>
      {art.portrait && <small>The portrait stays the same. Style changes apply to new scenes.</small>}
      <label className="live-field">
        Art direction
        <textarea
          maxLength={250}
          disabled={locked || !!art.frames.length}
          value={art.style}
          onChange={(e) => change({ ...art, style: e.target.value })}
        />
      </label>
      {portrait && <img width="128" src={portrait} alt="Character reference" />}
      {art.portrait ? (
        <button
          disabled={locked}
          onClick={() => {
            if (
              !art.frames.length ||
              window.confirm('Remove the portrait and all AI scenes from this project?')
            ) {
              change({ ...art, portrait: undefined, frames: [] });
              setError('');
            }
          }}
        >
          Reset character &amp; scenes
        </button>
      ) : (
        <button
          disabled={locked || !art.character.trim() || !art.style.trim()}
          onClick={() => void generate()}
        >
          Generate portrait · 1 image
        </button>
      )}
      {portrait && (
        <>
          <button
            disabled={locked || !art.style.trim() || !missing.length}
            onClick={() => void generate(missing)}
          >
            Generate missing scenes ({missing.length})
          </button>
          <p className="muted">
            Build depth uses up to two Gemini images per scene. Enable cinematic motion and raise 2.5D
            parallax under Camera &amp; environment. Review edges before export.
          </p>
          {art.frames.some((f) => f.layers?.rig) && (
            <label className="live-field">
              Expression pose to prepare
              <select
                value={feeling}
                disabled={locked}
                onChange={(e) => setFeeling(e.target.value as Feeling)}
              >
                {Object.keys(moods)
                  .filter(isFeeling)
                  .map((m) => (
                    <option key={m} value={m}>
                      {moods[m]}
                    </option>
                  ))}
              </select>
              <small>
                Generate only the poses you need. Pick the matching scene expression under Camera &amp;
                environment or let the caption trigger it.
              </small>
            </label>
          )}
          {scenes.map((s) => (
            <div key={s.index}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBlock: 6 }}>
                {frames.has(key(s)) && <img width="44" alt="" src={frames.get(key(s))!.src} />}
                <small style={{ flex: 1 }}>
                  {s.index + 1}. {(s.note || s.caption).slice(0, 38)}
                </small>
                <button disabled={locked || !art.style.trim()} onClick={() => void generate([s])}>
                  {frames.has(key(s)) ? 'Redo' : 'Generate'}
                </button>
              </div>
              {art.frames.find((f) => f.key === key(s))?.layers && (
                <button disabled={locked} onClick={() => void animateCharacter(s)}>
                  {art.frames.find((f) => f.key === key(s))?.layers?.rig
                    ? 'Remove character motion'
                    : 'Prepare character'}{' '}
                  · scene {s.index + 1}
                </button>
              )}
              {art.frames
                .filter((f) => f.key === key(s))
                .map((frame) => {
                  const layers = frame.layers,
                    rig = layers?.rig,
                    image = frames.get(frame.key);
                  return layers && rig && image ? (
                    <MouthGuide
                      key={frame.id}
                      image={image}
                      rig={rig}
                      disabled={locked}
                      save={(mouth) =>
                        change({
                          ...art,
                          frames: art.frames.map((f) =>
                            f === frame ? { ...frame, layers: { ...layers, rig: { ...rig, mouth } } } : f,
                          ),
                        })
                      }
                    />
                  ) : null;
                })}
              {art.frames.find((f) => f.key === key(s))?.layers?.rig && (
                <button disabled={locked} onClick={() => void editPose(s)}>
                  {art.frames.find((f) => f.key === key(s))?.layers?.rig?.poses?.[feeling]
                    ? 'Remove'
                    : 'Generate'}{' '}
                  {moods[feeling]} pose · scene {s.index + 1}
                </button>
              )}
              {art.frames.find((f) => f.key === key(s))?.layers ? (
                <button
                  disabled={locked}
                  onClick={() =>
                    change({
                      ...art,
                      frames: art.frames.map((f) => (f.key === key(s) ? { key: f.key, id: f.id } : f)),
                    })
                  }
                >
                  Remove depth · scene {s.index + 1}
                </button>
              ) : (
                frames.has(key(s)) && (
                  <button disabled={locked} onClick={() => void buildDepth(s)}>
                    Build depth · scene {s.index + 1}
                  </button>
                )
              )}
            </div>
          ))}
        </>
      )}
      {busy && (
        <p role="status">
          {busy} <button onClick={() => (stop.current = true)}>Stop after current image</button>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
