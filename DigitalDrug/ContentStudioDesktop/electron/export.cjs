const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { version } = require('../package.json');
const { validateTiming } = require('./story-timing.cjs');

const gpuCache = new Map();
async function detectGpuEncoder(executable, width, height, fps) {
  const key = [executable, width, height, fps].join('|');
  if (gpuCache.has(key)) return gpuCache.get(key);
  const preferred = process.platform === 'win32' ? 'h264_nvenc' : process.platform === 'darwin' ? 'h264_videotoolbox' : '';
  if (!preferred) return '';
  // A listed codec can still fail on the installed hardware or driver.
  const found = await new Promise(resolve => {
    const probe = spawn(executable, ['-v', 'error', '-f', 'lavfi', '-i',
      'color=s=' + width + 'x' + height + ':r=' + fps, '-frames:v', '2', '-c:v', preferred,
      '-pix_fmt', 'yuv420p', '-f', 'null', '-'], { windowsHide: true, stdio: 'ignore', timeout: 8000 });
    probe.once('error', () => resolve(''));
    probe.once('close', code => resolve(code === 0 ? preferred : ''));
  });
  gpuCache.set(key, found);
  return found;
}

function validateRequest(request) {
  if (!request || !Number.isFinite(request.duration) || request.duration <= 0 || request.duration > 600) throw new Error('Invalid export duration.');
  if (request.fps !== undefined && request.fps !== 30 && request.fps !== 60) throw new Error('Invalid export frame rate.');
  if (request.encoder !== undefined && request.encoder !== 'cpu' && request.encoder !== 'gpu') throw new Error('Invalid video encoder preference.');
  const sizes = ['720x1280', '1280x720', '720x720', '1080x1920', '1920x1080', '1080x1080'];
  if (!sizes.includes(`${request.width}x${request.height}`)) throw new Error('Invalid export dimensions.');
  if (!(request.audio instanceof ArrayBuffer) || request.audio.byteLength < 44 || request.audio.byteLength > 110000000) throw new Error('Invalid export audio.');
  const audio = Buffer.from(request.audio);
  if (audio.toString('ascii', 0, 4) !== 'RIFF' || audio.toString('ascii', 8, 12) !== 'WAVE' || audio.readUInt32LE(24) !== 44100 || audio.readUInt16LE(22) !== 2 || audio.readUInt16LE(34) !== 16) throw new Error('Expected 44.1 kHz stereo PCM audio.');
  if (Math.abs((audio.length - 44) / (44100 * 4) - request.duration) > 0.002) throw new Error('Audio duration does not match the video.');
  if (!request.recording || typeof request.recording.title !== 'string' || request.recording.title.length > 300) throw new Error('Invalid recording.');
  validateTiming(request.recording);
  if (typeof request.srt !== 'string' || request.srt.length > 200000) throw new Error('Invalid subtitles.');
  if (request.postText !== undefined && (typeof request.postText !== 'string' || request.postText.length > 20000)) throw new Error('Invalid post caption.');
  if (JSON.stringify(request.settings).length > 20000) throw new Error('Invalid settings.');
  return request;
}
class ExportJob {
  static async create(root, request, executable) {
    validateRequest(request);
    const id = randomUUID();
    const name = request.recording.title.replace(/[^a-zA-Z0-9 -]/g, '').trim().slice(0, 65) || 'ZenWave';
    const directory = path.join(root, `${name} ${new Date().toISOString().replace(/[:.]/g, '-')}-${id.slice(0, 6)}`);
    await fs.mkdir(directory, { recursive: true });
    const job = new ExportJob(id, directory, request, executable);
    try { await job.start(); return job; }
    catch (error) { await job.cancel(); throw error; }
  }
  constructor(id, directory, request, executable) {
    this.id = id; this.directory = directory; this.request = request; this.executable = executable;
    this.fps = request.fps === 60 ? 60 : 30;
    this.count = 0; this.log = ''; this.cancelled = false; this.done = false; this.writing = false;
    this.tempAudio = path.join(directory, '.mix.wav');
    this.partialVideo = path.join(directory, '.rendering.mp4');
  }
  async start() {
    await fs.writeFile(this.tempAudio, Buffer.from(this.request.audio));
    const fps = String(this.fps);
    const gpuCodec = this.request.encoder === 'gpu' ? await detectGpuEncoder(this.executable, this.request.width, this.request.height, fps) : '';
    const videoCodecArgs =
      gpuCodec === 'h264_nvenc'
        ? ['-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '19']
        : gpuCodec === 'h264_videotoolbox'
        ? ['-c:v', 'h264_videotoolbox', '-b:v', '8M']
        : ['-c:v', 'libx264', '-preset', 'fast', '-crf', '19'];
    this.encoderUsed = gpuCodec || 'libx264';
    // Never invoke a shell. Frames use pipe backpressure and an explicit constant frame rate.
    this.child = spawn(this.executable, [
      '-hide_banner', '-loglevel', 'error', '-n', '-f', 'image2pipe', '-framerate', fps, '-vcodec', 'mjpeg', '-i', 'pipe:0',
      '-i', this.tempAudio, '-map', '0:v:0', '-map', '1:a:0', ...videoCodecArgs,
      '-pix_fmt', 'yuv420p', '-r', fps, '-c:a', 'aac', '-b:a', '192k', '-t', String(this.request.duration),
      '-movflags', '+faststart', this.partialVideo,
    ], { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
    this.exit = new Promise((resolve, reject) => {
      this.child.once('error', reject);
      this.child.once('close', code => code === 0 ? resolve() : reject(new Error(this.cancelled ? 'Export cancelled.' : `Video encoder failed: ${this.log.slice(-2000) || `exit ${code}`}`)));
    });
    this.exit.catch(() => {}); // The failure is surfaced by write/finish; never an unhandled rejection.
    this.child.stderr.on('data', chunk => { this.log = (this.log + chunk.toString()).slice(-4000); });
    this.child.stdin.on('error', () => {});
    await once(this.child, 'spawn');
  }
  async write(jpeg, index) {
    if (this.cancelled || this.done || this.child.exitCode !== null) throw new Error(this.log || 'Export is no longer running.');
    if (this.writing || index !== this.count || this.count >= Math.ceil(this.request.duration * this.fps)) throw new Error('Frames must arrive once, in timeline order.');
    if (!(jpeg instanceof ArrayBuffer) || jpeg.byteLength < 4 || jpeg.byteLength > 16000000) throw new Error('Invalid video frame.');
    const bytes = Buffer.from(jpeg);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Expected a JPEG frame.');
    this.writing = true;
    try {
      await new Promise((resolve, reject) => this.child.stdin.write(bytes, error => error ? reject(error) : resolve()));
      this.count++;
    } finally { this.writing = false; }
  }
  async finish() {
    if (this.cancelled || this.done || this.writing || this.count !== Math.ceil(this.request.duration * this.fps)) throw new Error('Export is incomplete.');
    this.child.stdin.end();
    await this.exit;
    if (this.cancelled) throw new Error('Export cancelled.');
    const video = path.join(this.directory, 'ZenWave.mp4');
    await fs.rename(this.partialVideo, video);
    await fs.writeFile(path.join(this.directory, 'project.json'), JSON.stringify({
      schemaVersion: 1, appVersion: version, createdAt: new Date().toISOString(),
      recording: { id: this.request.recording.id, title: this.request.recording.title, fileName: this.request.recording.fileName, timing: this.request.recording.timing, metadata: this.request.recording.metadata, ...validateTiming(this.request.recording) },
      settings: this.request.settings, duration: this.request.duration, fps: this.fps,
      encoder: this.encoderUsed,
      width: this.request.width, height: this.request.height, frames: this.count,
    }, null, 2));
    if (this.request.srt) await fs.writeFile(path.join(this.directory, 'captions.srt'), this.request.srt);
    if (this.request.postText) await fs.writeFile(path.join(this.directory, 'post.txt'), this.request.postText);
    await fs.rm(this.tempAudio, { force: true });
    this.done = true;
    return video;
  }
  async cancel() {
    if (this.done) return;
    this.cancelled = true;
    if (this.child && this.child.exitCode === null) { this.child.stdin.destroy(); this.child.kill(); }
    if (this.exit) await this.exit.catch(() => {});
    // Only remove known files in this job's uniquely created folder. Never recurse over a user folder.
    for (const file of ['.mix.wav', '.rendering.mp4', 'ZenWave.mp4', 'project.json', 'captions.srt', 'post.txt']) {
      await fs.rm(path.join(this.directory, file), { force: true }).catch(() => {});
    }
    await fs.rmdir(this.directory).catch(() => {});
  }
}
module.exports = { ExportJob, validateRequest, detectGpuEncoder };
