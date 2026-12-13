import { BufferGeometry, Float32BufferAttribute } from 'three';

// Cross sections from crown to soles. Each row gives height, lateral offset,
// width and depth radii, then the forward offset of that section.
type Section = [number, number, number, number, number];
const torso: Section[] = [
  [1, 0, .009, .013, 0], [.986, 0, .055, .074, 0], [.95, 0, .09, .112, 0],
  [.895, 0, .099, .121, 0], [.84, 0, .092, .109, .008], [.789, 0, .073, .082, .026],
  [.757, 0, .043, .043, .061], [.75, 0, .061, .071, 0], [.7, 0, .068, .079, 0],
  [.664, 0, .137, .096, 0], [.634, 0, .227, .105, 0], [.581, 0, .246, .128, 0],
  [.49, 0, .232, .149, .012], [.395, 0, .206, .13, .005], [.266, 0, .17, .115, 0],
  [.18, 0, .165, .122, 0], [.078, 0, .196, .137, -.006], [.014, 0, .198, .139, -.012],
  [-.06, 0, .162, .109, -.01], [-.092, 0, .048, .054, 0],
];
const arm: Section[] = [
  [.635, .214, .018, .033, 0], [.6, .242, .06, .077, 0], [.541, .257, .075, .085, 0],
  [.457, .28, .064, .078, .003], [.361, .307, .058, .065, -.004],
  [.287, .328, .046, .051, -.024], [.227, .349, .053, .06, -.015],
  [.139, .391, .044, .05, .017], [.041, .439, .028, .03, .056],
  [-.01, .455, .04, .026, .075], [-.065, .482, .037, .018, .084],
];
const leg: Section[] = [
  [.061, .104, .088, .098, -.01], [-.023, .111, .101, .132, -.012],
  [-.146, .126, .097, .118, -.002], [-.272, .139, .078, .096, .012],
  [-.4, .148, .055, .072, .014], [-.457, .155, .055, .066, .014],
  [-.502, .16, .052, .064, 0], [-.593, .173, .068, .082, -.026],
  [-.686, .181, .061, .069, -.029], [-.806, .19, .041, .047, -.015],
  [-.894, .196, .032, .043, -.005], [-.942, .204, .044, .083, .025],
  [-.979, .218, .054, .128, .064], [-.998, .223, .048, .116, .067],
];

export const ATTENTION_POINTS = {
  none: [], head: [[0, .884, .115]], chest: [[0, .486, .168]],
  shoulders: [[-.24, .58, .07], [.24, .58, .07]],
  hands: [[-.47, -.037, .106], [.47, -.037, .106]],
  feet: [[-.216, -.953, .16], [.216, -.953, .16]],
} as const;
export type AttentionPoint = keyof typeof ATTENTION_POINTS;

export function energyBodyGeometry(light: boolean) {
  const points: number[] = [];
  const paths: number[] = [];
  const strands = light ? 20 : 36;
  function surface(profile: Section[], side: number, samples: number, count = strands) {
    const start = points.length / 3;
    let band = 0;
    for (let row = 0; row <= samples; row++) {
      const y = profile[0][0] + (profile.at(-1)![0] - profile[0][0]) * row / samples;
      while (band < profile.length - 2 && y < profile[band + 1][0]) band++;
      const upper = profile[band], lower = profile[band + 1];
      const fraction = (upper[0] - y) / (upper[0] - lower[0]);
      const at = (i: number) => upper[i] + (lower[i] - upper[i]) * fraction;
      for (let column = 0; column < count; column++) {
        const angle = column * Math.PI * 2 / count + .35 * Math.sin(y * 7);
        const x = side * (at(1) + at(2) * Math.cos(angle));
        let z = at(4) + at(3) * Math.sin(angle);
        if (profile === torso && y > .76 && z > .07) {
          // Shape the bridge of the nose and recess the eyes on the front surface.
          z += .031 * Math.exp(-((x / .018) ** 2) - ((y - .84) / .035) ** 2);
          z -= .013 * Math.exp(-(((Math.abs(x) - .04) / .025) ** 2) - ((y - .868) / .014) ** 2);
        }
        points.push(x, y, z);
        const index = start + row * count + column;
        if (row && column % 3 === 0) paths.push(index - count, index);
        if (row % 6 === 0) paths.push(index, start + row * count + (column + 1) % count);
      }
    }
  }
  const density = light ? 78 : 154;
  surface(torso, 1, density, strands * 2);
  for (const side of [-1, 1]) {
    surface(arm, side, Math.round(.7 * density));
    surface(leg, side, density);
    for (let finger = 0; finger < 5; finger++) {
      const x = .446 + finger * .018;
      const y = finger === 0 ? -.01 : -.058;
      const length = [.076, .085, .098, .09, .07][finger];
      const tip = x + (finger === 0 ? -.012 : .018 + .012 * finger);
      surface([[y, x, .01, .012, .088], [y - length * .85, tip, .007, .008, .105],
        [y - length, tip, .002, .003, .107]], side, 12, 6);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  const lines = geometry.clone();
  lines.setIndex(paths);
  return { geometry, lines };
}
