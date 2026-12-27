import { validRig, type RigIds } from './explainer/acting.ts';
import { attachLayers } from './explainer/depth.ts';
import type { ExplainerScene } from './explainer/script.ts';

export type StoryArt = {
  character: string;
  style: string;
  portrait?: string;
  frames: {
    key: string;
    id: string;
    layers?: { rig?: RigIds; background: string; subject: string; foreground?: string };
  }[];
};
export const emptyArt: StoryArt = {
  character: '',
  style: 'Hand-painted storybook gouache, deep indigo shadows, warm amber light, fine paper grain',
  frames: [],
};
export function restoreArt(value: unknown): StoryArt | undefined {
  const a = value as StoryArt;
  const valid = (id: string) => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id);
  if (!a || typeof a.character !== 'string' || typeof a.style !== 'string') return;
  return {
    character: a.character.slice(0, 500),
    style: a.style.slice(0, 250),
    portrait: valid(a.portrait!) ? a.portrait : undefined,
    frames:
      Array.isArray(a.frames) && valid(a.portrait!)
        ? a.frames
            .filter((f) => f && valid(f.id) && typeof f.key === 'string' && f.key.length < 800)
            .slice(0, 24)
            .map(({ key, id, layers }) =>
              layers && valid(layers.background) && valid(layers.subject)
                ? {
                    key,
                    id,
                    layers: {
                      ...(validRig(layers.rig, valid) ? { rig: layers.rig } : {}),
                      background: layers.background,
                      subject: layers.subject,
                      ...(layers.foreground && valid(layers.foreground)
                        ? { foreground: layers.foreground }
                        : {}),
                    },
                  }
                : { key, id },
            )
        : [],
  };
}
export function frameKey(scene: ExplainerScene, shape: string) {
  return JSON.stringify([shape, scene.index, scene.note, scene.caption]);
}
let database: Promise<IDBDatabase> | undefined;
async function images() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('zenwave-story-art', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
}
export async function decode(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}
export async function saveImage(url: string) {
  const image = await decode(url);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  const jpeg = canvas.toDataURL('image/jpeg', 0.93);
  return storeImage(jpeg);
}
export async function storeImage(jpeg: string) {
  const id = crypto.randomUUID();
  const db = await images();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('images', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.objectStore('images').put(jpeg, id);
  });
  return id;
}
export async function readImage(id: string) {
  const db = await images();
  return new Promise<string>((resolve, reject) => {
    const request = db.transaction('images').objectStore('images').get(id);
    request.onsuccess = () =>
      request.result
        ? resolve(request.result)
        : reject(new Error('Illustration missing on this computer. Regenerate it before exporting.'));
    request.onerror = () => reject(request.error);
  });
}
export async function loadFrames(art?: StoryArt, previous?: Map<string, HTMLImageElement>) {
  return new Map(
    await Promise.all(
      (art?.frames ?? []).map(async (f) => {
        const cached = previous?.get(f.key);
        const signature = JSON.stringify([f.id, f.layers]);
        if (cached?.dataset.asset === signature) return [f.key, cached] as const;
        const image = await decode(await readImage(f.id));
        image.dataset.asset = signature;
        if (f.layers) {
          const load = async (id: string) => decode(await readImage(id));
          const { background, subject, foreground } = f.layers;
          const r = f.layers.rig;
          attachLayers(image, {
            rig: r
              ? {
                  ...r,
                  poses: r.poses
                    ? Object.fromEntries(
                        await Promise.all(
                          Object.entries(r.poses).map(async ([m, id]) => [m, await load(id)]),
                        ),
                      )
                    : undefined,
                  head: await load(r.head),
                  body: await load(r.body),
                  eyes: await load(r.eyes),
                }
              : undefined,
            background: await load(background),
            subject: await load(subject),
            foreground: foreground ? await load(foreground) : undefined,
          });
        }
        return [f.key, image] as const;
      }),
    ),
  );
}
