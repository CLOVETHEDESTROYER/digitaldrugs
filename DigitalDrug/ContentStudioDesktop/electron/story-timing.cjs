// Timings and scene descriptions are data only; never paths, code, or remote assets.
const THEMES = ['river', 'temple', 'forest', 'cosmos'];
const MOVES = ['drift', 'push-in', 'pan-left', 'pan-right'];
function ordered(items, name, duration, limit) {
  if (!Array.isArray(items) || items.length > limit) throw new Error('Invalid ' + name + '.');
  let end = 0;
  for (const item of items) {
    if (!item || !Number.isFinite(item.start) || !Number.isFinite(item.end) || item.start < end || item.end <= item.start || item.end > duration + .05) throw new Error(name + ' must have ordered, non-overlapping times within the narration.');
    end = item.end;
  }
}
function validateTiming(input, duration = 600) {
  const result = {};
  if (input.words !== undefined) {
    ordered(input.words, 'Word timings', duration, 15000);
    result.words = input.words.map(w => {
      if (typeof w.word !== 'string' || !w.word.trim() || w.word.length > 200) throw new Error('Invalid timed word.');
      return { word: w.word.trim(), start: w.start, end: w.end };
    });
  }
  if (input.scenes !== undefined) {
    ordered(input.scenes, 'Scenes', duration, 200);
    const ids = new Set();
    result.scenes = input.scenes.map(s => {
      if (typeof s.id !== 'string' || !/^[a-zA-Z0-9_-]{1,60}$/.test(s.id) || ids.has(s.id)) throw new Error('Use unique scene IDs containing letters, numbers, underscores or hyphens.');
      ids.add(s.id);
      if (!THEMES.includes(s.theme) || !MOVES.includes(s.motion) || !['calm', 'story'].includes(s.pace)) throw new Error('Choose a scene landscape, camera move and pace.');
      for (const key of ['cue', 'label']) if (typeof s[key] !== 'string' || s[key].length > 300) throw new Error('Invalid scene ' + key + '.');
      return { id: s.id, start: s.start, end: s.end, theme: s.theme, motion: s.motion, pace: s.pace, cue: s.cue, label: s.label };
    });
  }
  return result;
}
function readWords(doc, duration) {
  const raw = Array.isArray(doc) ? doc : doc?.words ?? (Array.isArray(doc?.segments) ? doc.segments.flatMap(s => s?.words ?? []) : undefined);
  if (!Array.isArray(raw) || !raw.length) throw new Error('Use Whisper JSON with word-level start, end and word fields.');
  return validateTiming({ words: raw }, duration).words;
}
module.exports = { validateTiming, readWords };
