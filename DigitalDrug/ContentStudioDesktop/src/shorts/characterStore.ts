import { emptyArt, restoreArt, type StoryArt } from './storyArt.ts';

export const styles = [
  ['Illustrated storybook', emptyArt.style],
  [
    'Watercolor',
    'Transparent watercolor washes on cold-pressed ivory paper, soft edges, lavender shadows and luminous peach skies.',
  ],
  [
    'Pencil sketch',
    'Graphite drawing on cream paper, expressive contour lines, delicate crosshatching, soft smudged shadows and monochrome values.',
  ],
  [
    'Cinematic realism',
    'Photorealistic cinematic still, natural skin texture, soft directional light, subtle film grain, shallow depth of field and restrained color grading.',
  ],
  [
    'Vintage ink',
    'Vintage woodcut illustration, bold black ink contours, engraved hatching, weathered parchment and sparse rust-red accents.',
  ],
  [
    'Moonlit dream',
    'Dreamlike midnight landscape, velvety indigo gradients, silver rim light, tiny floating lights and luminous teal mist.',
  ],
] as const;
export const styleName = (style: string) => styles.find(([, text]) => text === style)?.[0] ?? 'Custom';
export const libraryKey = 'zenwave.shorts.characters.v1';
export type Character = { name: string; portrait: string; character: string; style: string };
export function parseLibrary(data: unknown): Character[] {
  if (!Array.isArray(data)) throw Error('Cannot read the character library.');
  return data.map((item) => {
    const art = restoreArt(item);
    if (!art?.portrait || !art.character.trim() || typeof item.name !== 'string' || !item.name.trim())
      throw Error('Invalid character library entry.');
    return {
      name: item.name.trim().slice(0, 60),
      portrait: art.portrait,
      character: art.character,
      style: art.style,
    };
  });
}
export function saveCharacter(entries: Character[], name: string, art: StoryArt) {
  const [entry] = parseLibrary([{ ...art, name }]);
  if (entries.some((e) => e.name.toLowerCase() === entry.name.toLowerCase()))
    throw Error('That name is already saved. Choose another name.');
  return [entry, ...entries];
}
export function applyCharacter(art: StoryArt, { portrait, character, style }: Character): StoryArt {
  return {
    portrait,
    character,
    style,
    frames: art.portrait === portrait && art.style === style ? art.frames : [],
  };
}
