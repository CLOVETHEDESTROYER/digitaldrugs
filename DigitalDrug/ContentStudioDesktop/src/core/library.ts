import type { Recording } from './model';
export async function loadLibrary(): Promise<Recording[]> {
  const response = await fetch('./studio/catalog.json');
  if (!response.ok) throw new Error('Could not load the recording library.');
  const bundled: Recording[] = await response.json();
  if (location.protocol !== 'zenwave:') return bundled;
  const imported = await fetch('./library/catalog.json');
  if (!imported.ok) throw new Error('Could not load imported stories.');
  const stories: Recording[] = await imported.json();
  return [...bundled, ...stories.map(item => {
    const mode = item.metadata?.storyMode;
    const label = mode === 'pure_fiction' ? 'Fiction' : mode === 'historical_fiction' ? 'Historical fiction' : mode === 'factual_speculation' ? 'With speculation' : '';
    return label ? { ...item, title: item.title + ' · ' + label } : item;
  })];
}
