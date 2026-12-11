const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const run = promisify(execFile);
const { validateTiming, readWords } = require('./story-timing.cjs');

const MODES = ['strict', 'factual_speculation', 'historical_fiction', 'pure_fiction', 'public_domain', 'original'];
function validateManifest(input) {
  if (!input || input.schemaVersion !== 1 || typeof input.title !== 'string' || !input.title.trim() || input.title.length > 300) throw new Error('Expected a version 1 story with a title.');
  if (!MODES.includes(input.storyMode)) throw new Error('Choose a story mode.');
  if (!Array.isArray(input.cues ?? []) || (input.cues ?? []).length > 10000) throw new Error('Invalid captions.');
  let end = 0;
  for (const cue of input.cues ?? []) {
    if (!Number.isFinite(cue.start) || !Number.isFinite(cue.end) || cue.start < end || cue.end <= cue.start || typeof cue.text !== 'string' || cue.text.length > 2000) throw new Error('Captions must have ordered, non-overlapping times and text.');
    end = cue.end;
  }
  const metadata = { storyMode: input.storyMode };
  for (const key of ['author', 'narrator', 'edition', 'rights', 'script']) {
    if (input[key] !== undefined && (typeof input[key] !== 'string' || input[key].length > 200000)) throw new Error('Invalid ' + key);
    metadata[key] = input[key] ?? '';
  }
  metadata.sources = input.sources ?? [];
  if (!Array.isArray(metadata.sources) || metadata.sources.length > 100 || metadata.sources.some(s => typeof s !== 'string' || s.length > 2000)) throw new Error('Invalid sources.');
  return { title: input.title.trim(), cues: input.cues ?? [], metadata, ...validateTiming(input) };
}

class StoryLibrary {
  constructor(root, ffmpeg) { this.root = root; this.ffmpeg = ffmpeg; }
  async list() {
    await fs.mkdir(this.root, { recursive: true });
    const entries = await fs.readdir(this.root);
    const records = await Promise.all(entries.filter(name => /^[a-f0-9]{32}$/.test(name)).map(async name => {
      try {
        const recording = JSON.parse(await fs.readFile(path.join(this.root, name, 'recording.json'), 'utf8'));
        // Edits live beside the immutable import so repeated imports stay idempotent.
        try {
          const edit = JSON.parse(await fs.readFile(path.join(this.root, name, 'timeline.json'), 'utf8'));
          const checked = validateManifest({ schemaVersion: 1, ...recording.metadata, title: recording.title, ...edit });
          this.checkDuration(checked, recording.duration);
          Object.assign(recording, { cues: checked.cues, ...validateTiming(edit, recording.duration), timing: checked.cues.length ? 'timed' : 'none' });
        } catch (error) { if (error.code !== 'ENOENT') throw error; }
        return recording;
      }
      catch { return null; }
    }));
    return records.filter(Boolean);
  }
  async importManifest(file) {
    if ((await fs.stat(file)).size > 2000000) throw new Error('Story manifest exceeds 2 MB.');
    const input = JSON.parse(await fs.readFile(file, 'utf8'));
    validateManifest(input);
    if (typeof input.audio !== 'string' || path.basename(input.audio) !== input.audio) throw new Error('Place the audio file beside the manifest and use its filename.');
    const source = await fs.realpath(path.join(path.dirname(file), input.audio));
    if (path.dirname(source) !== await fs.realpath(path.dirname(file))) throw new Error('Audio must be beside the manifest.');
    return this.importAudio(source, input);
  }
  async importAudio(source, input) {
    const record = validateManifest(input);
    const stat = await fs.stat(source);
    if (stat.size > 250000000 || !stat.isFile()) throw new Error('Use an audio file under 250 MB.');
    await fs.mkdir(this.root, { recursive: true });
    const temp = await fs.mkdtemp(path.join(this.root, '.import-'));
    try {
      const audio = path.join(temp, 'audio.wav');
      await run(this.ffmpeg, ['-v', 'error', '-y', '-i', source, '-t', '601', '-vn', '-ac', '1', '-ar', '44100', '-c:a', 'pcm_s16le', audio], { timeout: 120000, maxBuffer: 1000000 });
      const bytes = await fs.readFile(audio);
      // FFmpeg can emit metadata chunks, so locate the actual PCM data chunk.
      let offset = 12, length = 0;
      while (offset + 8 <= bytes.length) {
        const size = bytes.readUInt32LE(offset + 4);
        if (bytes.toString('ascii', offset, offset + 4) === 'data') { length = size; break; }
        offset += 8 + size + size % 2;
      }
      const duration = length / 88200;
      if (!duration || duration > 600) throw new Error('Import a chapter of up to ten minutes. Split longer books into chapters.');
      this.checkDuration(record, duration);
      const hash = createHash('sha256').update(bytes).update(JSON.stringify(record)).digest('hex').slice(0, 32);
      const recording = { id: 'story-' + hash, title: record.title, subtitle: record.metadata.author || record.metadata.storyMode, category: 'Stories & books', fileName: hash + '.wav', timing: record.cues.length ? 'timed' : 'none', cues: record.cues, duration, metadata: record.metadata, ...validateTiming(record, duration) };
      await fs.writeFile(path.join(temp, 'recording.json'), JSON.stringify(recording));
      try { await fs.rename(temp, path.join(this.root, hash)); }
      catch (error) {
        // Windows reports EPERM when the identical import directory exists.
        // Accept a duplicate only after verifying both durable files, so a real
        // permissions failure or partial import still reaches the user.
        if (!['EEXIST', 'ENOTEMPTY', 'EPERM'].includes(error.code)) throw error;
        try {
          const existing = path.join(this.root, hash);
          if (await fs.readFile(path.join(existing, 'recording.json'), 'utf8') !== JSON.stringify(recording) || !(await fs.readFile(path.join(existing, 'audio.wav'))).equals(bytes)) throw error;
        } catch { throw error; }
      }
      return (await this.list()).find(r => r.id === recording.id) ?? recording;
    } finally { await fs.rm(temp, { recursive: true, force: true }); }
  }
  checkDuration(record, duration) {
    if (record.cues.some(c => c.end > duration + .05)) throw new Error('A caption extends beyond the audio.');
    validateTiming(record, duration);
  }
  async story(id) {
    if (typeof id !== 'string' || !/^story-[a-f0-9]{32}$/.test(id)) throw new Error('Choose an imported story.');
    const recording = (await this.list()).find(r => r.id === id);
    if (!recording) throw new Error('The imported story is missing.');
    return recording;
  }
  async updateTimeline(id, input) {
    const recording = await this.story(id);
    const checked = validateManifest({ schemaVersion: 1, ...recording.metadata, title: recording.title, cues: input.cues, words: input.words, scenes: input.scenes });
    this.checkDuration(checked, recording.duration);
    const edit = { cues: checked.cues, ...validateTiming(checked, recording.duration) };
    const folder = path.dirname(await this.media(recording.fileName));
    const temp = path.join(folder, '.timeline-' + require('node:crypto').randomUUID() + '.json');
    try { await fs.writeFile(temp, JSON.stringify(edit)); await fs.rename(temp, path.join(folder, 'timeline.json')); }
    finally { await fs.rm(temp, { force: true }); }
    return { ...recording, ...edit, timing: edit.cues.length ? 'timed' : 'none' };
  }
  async timingWords(id, file) {
    const recording = await this.story(id);
    if ((await fs.stat(file)).size > 2000000) throw new Error('Word timings exceed 2 MB.');
    return readWords(JSON.parse(await fs.readFile(file, 'utf8')), recording.duration);
  }
  async transcribe(id) {
    const recording = await this.story(id);
    const script = await fs.readFile(path.join(__dirname, 'transcribe.py'), 'utf8');
    const python = process.platform === 'win32' ? 'python' : 'python3';
    let result;
    try { result = await run(python, ['-c', script, await this.media(recording.fileName), this.ffmpeg], { timeout: 900000, maxBuffer: 4000000, windowsHide: true }); }
    catch (error) {
      if (error.code === 'ENOENT') throw new Error('Local timing needs Python 3 on PATH and faster-whisper. Alternatively, import Whisper word-timing JSON.');
      throw new Error('Local transcription did not finish: ' + String(error.stderr || error.message).slice(-1500));
    }
    return readWords(JSON.parse(result.stdout), recording.duration);
  }
  async media(name) {
    if (!/^[a-f0-9]{32}\.wav$/.test(name)) throw new Error('Unknown media.');
    const folder = name.slice(0, -4);
    return path.join(this.root, folder, 'audio.wav');
  }
}
module.exports = { StoryLibrary, validateManifest };
