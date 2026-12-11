import { cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.resolve(root, '../ContentStudio/Sources/ZenWaveStudio/Resources');
const destination = path.join(root, 'public/studio');
await mkdir(destination, { recursive: true });
for (const name of ['catalog.json', 'Audio', 'Nature', 'Chakra', 'Brand', 'Butterchurn']) {
  await cp(path.join(source, name), path.join(destination, name), { recursive: true });
}
await cp(path.join(root, 'resources/Ritual'), path.join(destination, 'Ritual'), { recursive: true });
await cp(path.join(root, 'resources/Brand'), path.join(destination, 'Brand'), { recursive: true });
const quantumDestination = path.join(destination, 'Quantum');
await mkdir(quantumDestination, { recursive: true });
for (const id of ['calm-code', 'sleep-code', 'focus-code', 'love-code', 'abundance-code', 'boundary-code', 'spiritual-energy-code', 'grounding-code']) {
  const file = 'quantum-' + id + '-code-one.mp3';
  await cp(path.join(root, '../Audio/GuidedVoice/QuantumCodes', file), path.join(quantumDestination, file));
}

console.log('Prepared shared ZenWave recordings, captions, artwork and licensed visuals.');
