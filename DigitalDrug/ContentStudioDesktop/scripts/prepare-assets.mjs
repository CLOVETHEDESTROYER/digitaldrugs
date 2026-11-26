import { cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.resolve(root, '../ContentStudio/Sources/ZenWaveStudio/Resources');
const destination = path.join(root, 'public/studio');
await mkdir(destination, { recursive: true });
for (const name of ['catalog.json', 'Audio', 'Nature', 'Brand', 'Butterchurn']) {
  await cp(path.join(source, name), path.join(destination, name), { recursive: true });
}
console.log('Prepared shared ZenWave recordings, captions, artwork and licensed visuals.');
