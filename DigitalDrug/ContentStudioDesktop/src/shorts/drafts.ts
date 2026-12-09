import { restoreShortProject, type ShortProject } from './model.ts';

export type SavedShortDraft = {
  id: string;
  savedAt: string;
  project: ShortProject;
};

export type RenderQueueItem = {
  queueId: string;
  label: string;
  project: ShortProject;
};

const STORAGE_KEY = 'zenwave.shorts.drafts.v1';

export function parseSavedDrafts(input: unknown): SavedShortDraft[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter(item => item && typeof item === 'object' && typeof (item as Record<string, unknown>).id === 'string')
    .slice(0, 60)
    .map(item => {
      const rec = item as Record<string, unknown>;
      return {
        id: String(rec.id).slice(0, 80),
        savedAt: typeof rec.savedAt === 'string' ? rec.savedAt : new Date().toISOString(),
        project: restoreShortProject(rec.project),
      };
    });
}

export function loadSavedDrafts(): SavedShortDraft[] {
  try {
    return parseSavedDrafts(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export function persistSavedDrafts(drafts: SavedShortDraft[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts.slice(0, 60)));
  } catch {
    /* Ignore storage quota errors */
  }
}

export function upsertDraft(drafts: SavedShortDraft[], project: ShortProject, now = new Date().toISOString()): SavedShortDraft[] {
  const id = project.id || `draft-${Date.now()}`;
  const entry: SavedShortDraft = { id, savedAt: now, project: { ...project, id } };
  return [entry, ...drafts.filter(d => d.id !== id)].slice(0, 60);
}

/** Creates 3 multi-aspect queue items (9:16 Portrait, 1:1 Square, 16:9 Landscape) from one Short. */
export function buildMultiAspectQueueItems(project: ShortProject): RenderQueueItem[] {
  const shapes: { shape: ShortProject['shape']; tag: string }[] = [
    { shape: 'portrait', tag: '9:16' },
    { shape: 'square', tag: '1:1' },
    { shape: 'landscape', tag: '16:9' },
  ];
  const stamp = Date.now();
  return shapes.map(({ shape, tag }, idx) => ({
    queueId: `q-${stamp}-${idx}-${shape}`,
    label: `${project.title} (${tag} · ${project.fps} fps)`,
    project: { ...project, shape },
  }));
}
