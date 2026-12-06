import { scaleIngredients } from './paint';
import type { Ingredient } from './paint';
import { parseWoodPhoto, photoPixels, woodPhotoSource } from './woodPhotos';
import type { PhotoPixels, WoodPhoto } from './woodPhotos';

const rockler = 'https://www.rockler.com/wood';
const dyes = 'https://www.rockler.com/general-finishes-water-based-stain-reducer-stains';
export const reducerSource = 'https://generalfinishes.com/wood-finishes-retail/water-based-wood-stains-and-dye-stains/water-based-dye-stain-reducer';
export const glazeSource = 'https://university.generalfinishes.com/faqs/how-can-i-create-custom-glaze-wash-varnish-or-stain';
type Grain = 'straight' | 'curly' | 'striped' | 'flecked' | 'knotted';
interface Wood { name: string; color: string; grain: Grain; contrast: number; source?: string }
export const woods: Record<string, Wood> = {
  pine: { name: 'Pine / whitewood (species varies)', color: '#dbc493', grain: 'knotted', contrast: 0.28 },
  'select-pine': { name: 'Select pine (clear grade)', color: '#e2cea3', grain: 'straight', contrast: 0.2 },
  'live-oak': { name: 'Live oak', color: '#b89662', grain: 'flecked', contrast: 0.24 },
  'white-oak': { name: 'White oak', color: '#c3a576', grain: 'straight', contrast: 0.24, source: rockler },
  cherry: { name: 'Cherry', color: '#bb8059', grain: 'straight', contrast: 0.16, source: rockler },
  maple: { name: 'Maple', color: '#e3d2ac', grain: 'straight', contrast: 0.1, source: rockler },
  'curly-maple': { name: 'Curly maple', color: '#ddc79b', grain: 'curly', contrast: 0.25, source: rockler },
  poplar: { name: 'Poplar', color: '#c7c392', grain: 'straight', contrast: 0.17 },
  walnut: { name: 'Walnut', color: '#725039', grain: 'straight', contrast: 0.23, source: rockler },
  mahogany: { name: 'Mahogany', color: '#a96543', grain: 'straight', contrast: 0.19, source: rockler },
  padauk: { name: 'Padauk', color: '#bd542d', grain: 'straight', contrast: 0.22, source: rockler },
  zebrawood: { name: 'Zebrawood', color: '#c4a573', grain: 'striped', contrast: 0.65, source: rockler },
  wenge: { name: 'Wenge', color: '#483426', grain: 'striped', contrast: 0.48, source: rockler },
  purpleheart: { name: 'Purpleheart', color: '#774c78', grain: 'straight', contrast: 0.18, source: rockler },
  'african-mahogany': { name: 'African mahogany', color: '#ac7855', grain: 'curly', contrast: 0.18, source: rockler },
  'african-padauk': { name: 'African padauk', color: '#c35930', grain: 'straight', contrast: 0.23, source: rockler },
  ash: { name: 'Ash / white ash', color: '#d9c49c', grain: 'straight', contrast: 0.28, source: rockler },
  bamboo: { name: 'Bamboo (laminated)', color: '#d6ba83', grain: 'striped', contrast: 0.17, source: rockler },
  basswood: { name: 'Basswood', color: '#e1d1b3', grain: 'straight', contrast: 0.07, source: rockler },
  beli: { name: 'Beli', color: '#b3996c', grain: 'striped', contrast: 0.36, source: rockler },
  birch: { name: 'Birch', color: '#dfccaa', grain: 'straight', contrast: 0.13, source: rockler },
  bocote: { name: 'Bocote', color: '#b7924f', grain: 'striped', contrast: 0.62, source: rockler },
  'bolivian-rosewood': { name: 'Bolivian rosewood', color: '#835039', grain: 'striped', contrast: 0.37, source: rockler },
  hickory: { name: 'Hickory', color: '#c6ae80', grain: 'straight', contrast: 0.32, source: rockler },
  lati: { name: 'Lati', color: '#c1a573', grain: 'straight', contrast: 0.24, source: rockler },
  leopardwood: { name: 'Leopardwood', color: '#aa7655', grain: 'flecked', contrast: 0.35, source: rockler },
  'osage-orange': { name: 'Osage orange', color: '#d5a337', grain: 'straight', contrast: 0.23, source: rockler },
  'peruvian-walnut': { name: 'Peruvian walnut', color: '#6d4935', grain: 'straight', contrast: 0.23, source: rockler },
  'red-oak': { name: 'Red oak', color: '#c39772', grain: 'straight', contrast: 0.3, source: rockler },
  sapele: { name: 'Sapele', color: '#a36748', grain: 'curly', contrast: 0.23, source: rockler },
  'spanish-cedar': { name: 'Spanish cedar', color: '#ba8860', grain: 'straight', contrast: 0.2, source: rockler },
  yellowheart: { name: 'Yellowheart', color: '#d7b340', grain: 'straight', contrast: 0.13, source: rockler },
  canarywood: { name: 'Canarywood', color: '#cba061', grain: 'striped', contrast: 0.31, source: 'https://www.rockler.com/wood/exotic-lumber' },
  bubinga: { name: 'Bubinga', color: '#995f47', grain: 'curly', contrast: 0.28, source: 'https://www.rockler.com/power-tools/wood-turning/ring-turning/ring-turning-blanks' },
  ebony: { name: 'Ebony', color: '#302920', grain: 'straight', contrast: 0.15, source: 'https://www.rockler.com/power-tools/wood-turning/ring-turning/ring-turning-blanks' },
  'patagonian-rosewood': { name: 'Patagonian rosewood', color: '#854d3c', grain: 'striped', contrast: 0.3, source: 'https://www.rockler.com/4-piece-exotic-turning-blank-assortment-1-1-2-x-1-1-2-x-12' },
  spruce: { name: 'Norway spruce (photo specimen)', color: '#e6cf9e', grain: 'straight', contrast: 0.16, source: woodPhotoSource },
  larch: { name: 'European larch (photo specimen)', color: '#bd8954', grain: 'straight', contrast: 0.25, source: woodPhotoSource },
  juniper: { name: 'Common juniper (photo specimen)', color: '#cba46a', grain: 'straight', contrast: 0.18, source: woodPhotoSource },
  aspen: { name: 'Aspen (not yellow-poplar; photo specimen)', color: '#e6d4a7', grain: 'straight', contrast: 0.12, source: woodPhotoSource },
  hornbeam: { name: 'Hornbeam (photo specimen)', color: '#c8b28b', grain: 'straight', contrast: 0.1, source: woodPhotoSource },
  alder: { name: 'Alder (photo specimen)', color: '#cfa573', grain: 'straight', contrast: 0.14, source: woodPhotoSource },
  beech: { name: 'Beech (photo specimen)', color: '#c3a079', grain: 'flecked', contrast: 0.18, source: woodPhotoSource },
  'european-oak': { name: 'Pedunculate / European oak (not American white oak)', color: '#b38c55', grain: 'straight', contrast: 0.28, source: woodPhotoSource },
  elm: { name: 'Wych elm (photo specimen)', color: '#ab8553', grain: 'flecked', contrast: 0.3, source: woodPhotoSource },
  pear: { name: 'Pear (photo specimen)', color: '#c3966f', grain: 'straight', contrast: 0.13, source: woodPhotoSource },
  lime: { name: 'Small-leaved lime (photo specimen)', color: '#e3cc93', grain: 'straight', contrast: 0.09, source: woodPhotoSource },
  'european-ash': { name: 'European ash (not white ash)', color: '#c5a479', grain: 'straight', contrast: 0.28, source: woodPhotoSource },
};
interface Stain { name: string; color: string; family: 'none' | 'gf-dye' | 'gf-wood'; whitewash?: boolean; source?: string }
export const stains: Record<string, Stain> = {
  none: { name: 'No stain / natural wood', color: '#ffffff', family: 'none' },
  whitewash: { name: 'GF Water Based Wood Stain - Whitewash', color: '#f6f3e9', family: 'gf-wood', whitewash: true,
    source: 'https://www.rockler.com/general-finishes-water-based-wood-stain-whitewash' },
  ...Object.fromEntries([
    ['blue', 'Blue', '#315fa5'], ['red', 'Empire Red', '#b63035'], ['yellow', 'Yellow', '#e8c140'],
    ['green', 'Green', '#44784a'], ['orange', 'Orange', '#d47432'], ['merlot', 'Merlot', '#783b50'],
    ['amber', 'Amber', '#be8736'], ['cinnamon', 'Cinnamon', '#a3633c'],
    ['vintage-cherry', 'Vintage Cherry', '#994833'], ['light-brown', 'Light Brown', '#ae8156'],
    ['medium-brown', 'Medium Brown', '#855c3b'], ['dark-brown', 'Dark Brown', '#573c2c'],
    ['ebony', 'Ebony', '#282623'], ['pewter', 'Pewter', '#85837e'],
  ].map(([id, name, color]) => [id, { name: `GF Water Based Dye Stain - ${name}`, color, family: 'gf-dye' as const, source: dyes }])),
};
interface Topcoat { name: string; amber: number; source?: string }
export const topcoats: Record<string, Topcoat> = {
  none: { name: 'No topcoat / raw wood', amber: 0 },
  'gf-high-performance': { name: 'General Finishes High Performance (water-based polyurethane)', amber: 0,
    source: 'https://www.rockler.com/shop-by-brand/general-finishes/general-finishes-wood-sealers' },
  'gf-arm-r-seal': { name: 'General Finishes Arm-R-Seal (oil-based urethane varnish)', amber: 0.16,
    source: 'https://www.rockler.com/shop-by-brand/general-finishes/general-finishes-wood-sealers' },
};
export const sheenRoughness = { matte: 0.9, satin: 0.55, 'semi-gloss': 0.3, gloss: 0.15 };
export interface WoodAppearance {
  mode: 'chromatic' | 'wood';
  species: string;
  shade: number;
  grain: number;
  flame: number;
  stain: string;
  secondStain: string;
  blend: number;
  strength: number;
  method: 'straight' | 'reduced' | 'glaze';
  reducer: number;
  topcoat: string;
  sheen: keyof typeof sheenRoughness;
  batch: number;
  photo?: WoodPhoto;
}
export const defaultWoodAppearance = (): WoodAppearance => ({
  mode: 'wood', species: 'pine', shade: 0, grain: 0.7, flame: 0, stain: 'none', secondStain: 'none',
  blend: 0, strength: 0.7, method: 'straight', reducer: 0.2,
  topcoat: 'none', sheen: 'satin', batch: 100,
});
function range(n: unknown, min: number, max: number, name: string): number {
  if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) throw new Error(`${name} must be between ${min} and ${max}.`);
  return n;
}
export function parseWoodAppearance(v: unknown): WoodAppearance {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Invalid wood appearance.');
  const r = v as Record<string, unknown>;
  const key = (name: string, catalog: object): string => {
    if (typeof r[name] !== 'string' || !Object.hasOwn(catalog, r[name])) throw new Error(`Unknown wood ${name}.`);
    return r[name];
  };
  if (r.mode !== 'wood' && r.mode !== 'chromatic') throw new Error('Unknown wood/color mode.');
  if (r.method !== 'straight' && r.method !== 'reduced' && r.method !== 'glaze') throw new Error('Unknown stain mixing method.');
  const sheen = key('sheen', sheenRoughness) as WoodAppearance['sheen'];
  const a: WoodAppearance = { mode: r.mode, species: key('species', woods), stain: key('stain', stains),
    secondStain: key('secondStain', stains), topcoat: key('topcoat', topcoats), sheen, method: r.method,
    shade: range(r.shade, -1, 1, 'Wood shade'), grain: range(r.grain, 0, 1, 'Grain intensity'),
    flame: range(r.flame, 0, 1, 'Flaming intensity'), blend: range(r.blend, 0, 1, 'Second stain fraction'),
    strength: range(r.strength, 0, 1, 'Illustrative stain strength'), reducer: range(r.reducer, 0, 0.9, 'Reducer fraction'),
    batch: range(r.batch, 0.01, 1_000_000, 'Stain batch (ml)'),
    ...(Object.hasOwn(r, 'photo') ? { photo: parseWoodPhoto(r.photo) } : {}) };
  if (a.secondStain !== 'none' && (a.stain === 'none' || stains[a.stain].family !== stains[a.secondStain].family)) {
    throw new Error('Blend only colors from the same General Finishes stain line. Whitewash and dye stains are not blended here.');
  }
  if (a.secondStain !== 'none' && a.secondStain === a.stain) throw new Error('Select a different second stain color, or None.');
  if (a.stain === 'none' && a.method !== 'straight') throw new Error('Select a stain before choosing a mixing recipe.');
  if (a.method === 'glaze' && a.topcoat !== 'gf-high-performance') {
    throw new Error('The published 50:50 varnish-glaze recipe requires GF High Performance, not an oil-based or absent topcoat.');
  }
  if (a.topcoat === 'gf-arm-r-seal' && a.sheen === 'matte') throw new Error('Arm-R-Seal is offered in satin, semi-gloss or gloss, not matte.');
  return a;
}
type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const lerp = (a: RGB, b: RGB, f: number): RGB => a.map((c, i) => c + (b[i] - c) * f) as RGB;
const hex = (c: RGB) => `#${c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
export function grainWeight(species: string, x: number, y: number) {
  const wood = woods[species];
  if (!wood) throw new Error('Unknown wood species.');
  const warp = 0.04 * Math.sin(x * 13) + 0.015 * Math.sin(x * 37);
  let weight = (1 + Math.sin((y + warp) * 90)) / 2;
  if (wood.grain === 'striped') weight = weight ** 4;
  if (wood.grain === 'curly') weight = (weight + (1 + Math.sin(x * 65 + y * 6)) / 2) / 2;
  if (wood.grain === 'flecked') weight = Math.max(weight * 0.5, Math.max(0, Math.sin(x * 63) * Math.sin(y * 83)));
  if (wood.grain === 'knotted') {
    const radius = Math.hypot((x - 0.47) * 2, (y - 0.53) * 3);
    if (radius < 0.22) weight = (1 + Math.sin(radius * 170)) / 2;
  }
  return weight;
}
function baseWoodColors(a: WoodAppearance) {
  const wood = woods[a.species], base = rgb(wood.color);
  const shade = a.shade >= 0 ? lerp(base, [245, 240, 225], a.shade * 0.55)
    : lerp(base, [20, 16, 12], -a.shade * 0.6);
  const contrast = wood.contrast * a.grain;
  const light = shade.map(c => Math.min(255, c * (1 + contrast * 0.14))) as RGB;
  const dark = shade.map(c => c * (1 - contrast)) as RGB;
  return { light, dark };
}
export function woodColors(a: WoodAppearance) {
  parseWoodAppearance(a);
  const { light, dark } = baseWoodColors(a);
  const finish = finishWood(a);
  return { light: finish(light, 0), dark: finish(dark, 1),
    roughness: a.topcoat === 'none' ? 0.95 : sheenRoughness[a.sheen] };
}
const burnNoise = Array.from({ length: 8 * 4 }, (_, i) => {
  const value = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  return value - Math.floor(value);
});
function burnPatch(x: number, y: number) {
  const u = x * 8, v = y * 4, ix = Math.floor(u), iy = Math.floor(v);
  const sx = u - ix, sy = v - iy;
  const fx = sx * sx * (3 - 2 * sx), fy = sy * sy * (3 - 2 * sy);
  const at = (dx: number, dy: number) => burnNoise[((iy + dy) % 4) * 8 + (ix + dx) % 8];
  const top = at(0, 0) * (1 - fx) + at(1, 0) * fx;
  const bottom = at(0, 1) * (1 - fx) + at(1, 1) * fx;
  return Math.max(0, Math.min(1, (top * (1 - fy) + bottom * fy - 0.25) * 2));
}
function finishWood(a: WoodAppearance) {
  const stain = stains[a.stain], second = stains[a.secondStain];
  const tint = lerp(rgb(stain.color), rgb(second.color), a.secondStain === 'none' ? 0 : a.blend);
  const dilution = a.method === 'reduced' ? 1 - a.reducer : a.method === 'glaze' ? 0.5 : 1;
  const strength = a.stain === 'none' ? 0 : a.strength * dilution;
  return (color: RGB, grain: number, flame = a.flame): RGB => {
    // Illustrative layer order: shade/grain, flame, stain, then clear/amber topcoat.
    const char = flame ** 1.7 * (1 - grain) + Math.min(1, flame * 1.25) * grain;
    const burned = lerp(color, [19, 18, 17], char);
    const stained = stain.whitewash ? lerp(burned, tint, strength * 0.9)
      : burned.map((c, i) => c * (1 - strength + strength * tint[i] / 255)) as RGB;
    const amber = topcoats[a.topcoat].amber;
    return stained.map((c, i) => Math.min(255, c * (1 + (i === 0 ? amber * 0.12 : i === 1 ? -amber * 0.2 : -amber * 0.6)))) as RGB;
  };
}
export function woodPixel(colors: ReturnType<typeof woodColors>, weight: number): RGB {
  return lerp(colors.light, colors.dark, weight);
}
export function woodPixels(a: WoodAppearance, width: number, height: number, photo?: PhotoPixels) {
  if (![width, height].every(n => Number.isInteger(n) && n > 0 && n <= 2048)) throw new Error('Wood texture dimensions must be whole numbers from 1 to 2048.');
  if (a.photo) {
    parseWoodAppearance(a);
    if (!photo || photo.data.length !== photo.width * photo.height * 4) throw new Error('Wood photo pixels are unavailable.');
    const average = photoAverage(photo), finish = finishWood(a), pixels = new Uint8ClampedArray(width * height * 4);
    const mean = (average[0] + average[1] + average[2]) / 3;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = (x + 0.5) / width, v = (y + 0.5) / height;
        const [px, py] = a.photo.turn === 1 ? [v, 1 - u] : a.photo.turn === 2 ? [1 - u, 1 - v]
          : a.photo.turn === 3 ? [1 - v, u] : [u, v];
        const i = (Math.min(photo.height - 1, Math.floor(py * photo.height)) * photo.width
          + Math.min(photo.width - 1, Math.floor(px * photo.width))) * 4;
        const raw: RGB = [photo.data[i], photo.data[i + 1], photo.data[i + 2]];
        const color = lerp(average, raw, a.grain);
        const shade = a.shade >= 0 ? lerp(color, [255, 255, 255], a.shade * 0.55)
          : lerp(color, [20, 16, 12], -a.shade * 0.6);
        const grain = Math.max(0, Math.min(1, (mean - (raw[0] + raw[1] + raw[2]) / 3) / Math.max(1, mean)));
        const flame = a.flame ? a.flame * (0.25 + 0.75 * burnPatch(u, v)) : 0;
        pixels.set([...finish(shade, grain, flame).map(c => Math.round(Math.max(0, Math.min(255, c)))), 255], (y * width + x) * 4);
      }
    }
    return pixels;
  }
  const colors = woodColors(a), pixels = new Uint8ClampedArray(width * height * 4);
  const base = a.flame ? baseWoodColors(a) : null, finish = finishWood(a);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const grain = grainWeight(a.species, x / width, y / height);
      const color = base
        ? finish(lerp(base.light, base.dark, grain), grain, a.flame * (0.25 + 0.75 * burnPatch((x + 0.5) / width, (y + 0.5) / height)))
        : woodPixel(colors, grain);
      pixels.set([...color, 255], (y * width + x) * 4);
    }
  }
  return pixels;
}
const photoAverages = new WeakMap<PhotoPixels, RGB>();
function photoAverage(photo: PhotoPixels): RGB {
  const cached = photoAverages.get(photo);
  if (cached) return cached;
  const sum: RGB = [0, 0, 0];
  for (let i = 0; i < photo.data.length; i += 4) {
    for (let c = 0; c < 3; c++) sum[c] += photo.data[i + c];
  }
  const average = sum.map(c => c / (photo.width * photo.height)) as RGB;
  photoAverages.set(photo, average);
  return average;
}
export function appearanceColor(molding: { finish: string; appearance?: WoodAppearance }) {
  const a = molding.appearance;
  if (!a || a.mode !== 'wood') return molding.finish;
  if (a.photo || a.flame) {
    const pixels = woodPixels(a, 32, 32, photoPixels(a.photo));
    return hex(photoAverage({ width: 32, height: 32, data: pixels }));
  }
  const colors = woodColors(a);
  return hex(woodPixel(colors, 0.4));
}
export function stainIngredients(a: WoodAppearance): Ingredient[] {
  parseWoodAppearance(a);
  if (a.stain === 'none') return [];
  const carrier = a.method === 'reduced' ? a.reducer : a.method === 'glaze' ? 0.5 : 0;
  const second = a.secondStain === 'none' ? 0 : a.blend;
  const ingredients = [
    { colorant: stains[a.stain].name, quantity: (1 - carrier) * (1 - second) },
    { colorant: stains[a.secondStain].name, quantity: (1 - carrier) * second },
    { colorant: a.method === 'glaze' ? 'GF High Performance water-based topcoat' : 'GF Dye Stain Reducer', quantity: carrier },
  ].filter(i => i.quantity > 0);
  return scaleIngredients(ingredients, a.batch);
}
