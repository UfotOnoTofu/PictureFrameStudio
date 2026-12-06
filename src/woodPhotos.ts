import { decodePicture, imageDataUrl, picturePixels } from './imageData';

export const woodPhotoSource = 'https://commons.wikimedia.org/wiki/File:16_wood_samples.jpg';
export const woodPhotoLicense = 'https://creativecommons.org/publicdomain/zero/1.0/';
interface BuiltInWoodPhoto {
  id: string;
  species: string;
  name: string;
  asset?: string;
  source?: string;
  attribution?: string;
  license?: string;
  licenseName?: string;
  turn?: number;
  personal?: boolean;
  preferred?: boolean;
}
export const builtInWoodPhotos: BuiltInWoodPhoto[] = [
  { id: 'scots-pine', species: 'pine', name: 'Scots pine (Pinus sylvestris)' },
  { id: 'norway-spruce', species: 'spruce', name: 'Norway spruce (Picea abies)' },
  { id: 'european-larch', species: 'larch', name: 'European larch (Larix decidua)' },
  { id: 'common-juniper', species: 'juniper', name: 'Common juniper (Juniperus communis)' },
  { id: 'aspen', species: 'aspen', name: 'Aspen (Populus tremula)' },
  { id: 'hornbeam', species: 'hornbeam', name: 'Hornbeam (Carpinus betulus)' },
  { id: 'downy-birch', species: 'birch', name: 'Downy birch (Betula pubescens)' },
  { id: 'alder', species: 'alder', name: 'Alder (Alnus glutinosa)' },
  { id: 'beech', species: 'beech', name: 'Beech (Fagus sylvatica)' },
  { id: 'pedunculate-oak', species: 'european-oak', name: 'Pedunculate / European oak (Quercus robur)' },
  { id: 'wych-elm', species: 'elm', name: 'Wych elm (Ulmus glabra)' },
  { id: 'wild-cherry', species: 'cherry', name: 'Wild cherry (Prunus avium)' },
  { id: 'pear', species: 'pear', name: 'Pear (Pyrus communis)' },
  { id: 'norway-maple', species: 'maple', name: 'Norway maple (Acer platanoides)' },
  { id: 'small-leaved-lime', species: 'lime', name: 'Small-leaved lime (Tilia cordata)' },
  { id: 'european-ash', species: 'european-ash', name: 'European ash (Fraxinus excelsior)' },
  { id: 'knotty-pine', species: 'pine', name: 'Knotty pine (lacquered furniture)',
    asset: 'wood-photos/knotty-pine.jpg', source: 'https://commons.wikimedia.org/wiki/File:Knotty_Pine_Texture.jpg',
    attribution: 'Photo: Kauraleipälaatikko, Knotty Pine Texture (resized, optionally rotated and finished)',
    license: 'https://creativecommons.org/licenses/by-sa/4.0/', licenseName: 'CC BY-SA 4.0', turn: 1 },
  { id: 'swiss-stone-pine-knot', species: 'pine', name: 'Knotty Swiss stone pine (Pinus cembra)',
    asset: 'wood-photos/swiss-stone-pine.jpg', source: 'https://commons.wikimedia.org/wiki/File:Wood_pinus_cembra.jpg',
    attribution: 'Scan: Achim Raschka, Wood pinus cembra (resized, optionally rotated and finished)',
    license: 'https://creativecommons.org/licenses/by-sa/3.0/', licenseName: 'CC BY-SA 3.0', turn: 1 },
  { id: 'padauk-veneer', species: 'padauk', name: 'Padauk veneer (Pterocarpus indicus; not African padauk)',
    asset: 'wood-photos/paduk02.jpg', source: 'https://commons.wikimedia.org/wiki/File:Paduk02.jpg',
    attribution: 'Photo: Friedrich Böhringer, Paduk02.jpg (resized, optionally rotated and finished)',
    license: 'https://creativecommons.org/licenses/by-sa/2.5/', licenseName: 'CC BY-SA 2.5', turn: 1 },
  { id: 'owner-wenge', species: 'wenge', name: 'Wenge - your photo', asset: 'wood-photos/owner-wenge.jpg', personal: true, preferred: true },
  { id: 'owner-beli', species: 'beli', name: 'Beli - your photo', asset: 'wood-photos/owner-beli.jpg', personal: true, preferred: true },
  { id: 'owner-bocote', species: 'bocote', name: 'Bocote - your photo', asset: 'wood-photos/owner-bocote.jpg', personal: true, preferred: true },
  { id: 'owner-purpleheart', species: 'purpleheart', name: 'Purpleheart - your photo', asset: 'wood-photos/owner-purpleheart.jpg', personal: true, preferred: true },
  { id: 'owner-padauk', species: 'padauk', name: 'Padauk - your photo', asset: 'wood-photos/owner-padauk.jpg', personal: true, preferred: true, turn: 1 },
  { id: 'owner-padauk-hearts', species: 'padauk', name: 'Padauk hearts - your photo', asset: 'wood-photos/owner-padauk-hearts.jpg', personal: true, turn: 1 },
  { id: 'owner-leopardwood', species: 'leopardwood', name: 'Leopardwood - your photo', asset: 'wood-photos/owner-leopardwood.jpg', personal: true, preferred: true, turn: 1 },
  { id: 'owner-walnut', species: 'walnut', name: 'Walnut - your photo', asset: 'wood-photos/owner-walnut.jpg', personal: true, preferred: true, turn: 1 },
  { id: 'owner-cherry-dark', species: 'cherry', name: 'Cherry dark - your photo', asset: 'wood-photos/owner-cherry-dark.jpg', personal: true, turn: 1 },
  { id: 'owner-cherry-light', species: 'cherry', name: 'Cherry light - your photo', asset: 'wood-photos/owner-cherry-light.jpg', personal: true, preferred: true, turn: 1 },
  { id: 'owner-african-mahogany', species: 'african-mahogany', name: 'African mahogany - your photo', asset: 'wood-photos/owner-african-mahogany.jpg', personal: true, preferred: true, turn: 1 },
];
export function defaultWoodPhoto(species: string) {
  return builtInWoodPhotos.find(p => p.species === species && p.preferred)
    ?? builtInWoodPhotos.find(p => p.species === species);
}
export interface WoodPhoto {
  name: string;
  dataUrl: string;
  builtin?: string;
  turn: number;
  length: number;
}
export interface PhotoPixels { width: number; height: number; data: Uint8ClampedArray }
export function parseWoodPhoto(value: unknown): WoodPhoto {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid wood photo.');
  const v = value as Record<string, unknown>;
  if (typeof v.name !== 'string' || !v.name.trim() || v.name.length > 500) throw new Error('Invalid wood photo name.');
  if (!Number.isInteger(v.turn) || typeof v.turn !== 'number' || v.turn < 0 || v.turn > 3) throw new Error('Wood photo rotation must be 0, 90, 180 or 270 degrees.');
  if (typeof v.length !== 'number' || !Number.isFinite(v.length) || v.length < 0.1 || v.length > 100) throw new Error('Wood photo repeat length must be between 0.1 and 100 inches.');
  if (v.builtin !== undefined && !builtInWoodPhotos.some(p => p.id === v.builtin)) throw new Error('Unknown built-in wood photo.');
  return { name: v.name, dataUrl: imageDataUrl(v.dataUrl, 2, 'Wood photo'), turn: v.turn, length: v.length,
    ...(typeof v.builtin === 'string' ? { builtin: v.builtin } : {}) };
}
const cache = new Map<string, PhotoPixels>();
export function photoPixels(photo?: WoodPhoto): PhotoPixels | undefined {
  if (!photo) return undefined;
  const pixels = cache.get(photo.dataUrl);
  if (!pixels) throw new Error('Wood photo must be loaded before previewing it.');
  return pixels;
}
export async function loadWoodPhoto(photo: WoodPhoto) {
  if (cache.has(photo.dataUrl)) return;
  const image = await decodePicture(photo.dataUrl);
  if (image.naturalWidth > 1024 || image.naturalHeight > 1024) throw new Error('Embedded wood photos must be at most 1024 pixels per edge. Upload the original photo to resize it.');
  cache.set(photo.dataUrl, picturePixels(image));
}
export function retainWoodPhotos(photos: (WoodPhoto | undefined)[]) {
  const keys = new Set(photos.map(p => p?.dataUrl));
  for (const key of cache.keys()) if (!keys.has(key)) cache.delete(key);
}
export function normalizedWoodPhoto(image: HTMLImageElement, name: string, tile?: number, builtinId?: string): WoodPhoto {
  const canvas = document.createElement('canvas');
  const tileWidth = tile === undefined ? image.naturalWidth : image.naturalWidth / 4;
  const tileHeight = tile === undefined ? image.naturalHeight : image.naturalHeight / 4;
  const inset = tile === undefined ? 0 : 3;
  const width = tileWidth - 2 * inset, height = tileHeight - 2 * inset;
  const scale = Math.min(1, 1024 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create the wood photo.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, tile === undefined ? 0 : tile % 4 * tileWidth + inset,
    tile === undefined ? 0 : Math.floor(tile / 4) * tileHeight + inset, width, height, 0, 0, canvas.width, canvas.height);
  const photo = parseWoodPhoto({ name, dataUrl: canvas.toDataURL('image/jpeg', 0.92),
    turn: tile === undefined ? 0 : 1, length: 8,
    ...(builtinId ? { builtin: builtinId } : tile === undefined ? {} : { builtin: builtInWoodPhotos[tile].id }) });
  return photo;
}
export async function builtInWoodPhoto(id: string) {
  const entry = builtInWoodPhotos.find(p => p.id === id);
  if (!entry) throw new Error('Select a supported wood photograph.');
  const tile = entry.asset ? undefined : builtInWoodPhotos.indexOf(entry);
  const asset = entry.asset ?? 'wood-photos/16-wood-samples-cc0.jpg';
  const image = await decodePicture(`${import.meta.env.BASE_URL}${asset}`);
  const photo = { ...normalizedWoodPhoto(image, entry.name, tile, entry.id),
    ...(entry.turn === undefined ? {} : { turn: entry.turn }) };
  await loadWoodPhoto(photo);
  return photo;
}
