import { paintBrands } from './paint.ts';

export interface PaintTarget {
  color: string;
  brand: string;
  frame: string;
}
export function parsePaintTarget(value: unknown): PaintTarget {
  if (typeof value !== 'object' || value === null || Array.isArray(value)
    || !('color' in value) || typeof value.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(value.color)
    || !('brand' in value) || typeof value.brand !== 'string' || !paintBrands.some(brand => brand === value.brand)
    || !('frame' in value) || typeof value.frame !== 'string' || !value.frame.trim()
    || value.frame.length > 600 || /[\r\n\u0000]/.test(value.frame)) {
    throw new Error('Invalid paint color target.');
  }
  return { color: value.color.toLowerCase(), brand: value.brand, frame: value.frame.trim() };
}
export function paintTargetText(target: PaintTarget) {
  const rgb = [1, 3, 5].map(i => parseInt(target.color.slice(i, i + 2), 16)).join(', ');
  return `PAINT COLOR TARGET — not a tint formula\nFrame: ${target.frame}\nCompany: ${target.brand}\nScreen target: ${target.color} / sRGB (${rgb})\n`
    + 'No official color name or manufacturer recipe is inferred from this screen color.\n'
    + 'Ask the store to match a physical sample and confirm product line, base and sheen.\n'
    + 'Evaluate a dried test swatch under the intended lighting before painting the frame.';
}
export function paintChipImage(target: PaintTarget) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create the paint-chip image.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#233832';
  ctx.font = 'bold 26px Arial';
  ctx.fillText('PAINT COLOR TARGET', 48, 52);
  ctx.font = '18px Arial';
  ctx.fillText(`${target.frame} / ${target.brand}`, 48, 82, 804);
  ctx.fillStyle = target.color;
  ctx.fillRect(48, 110, 804, 270);
  ctx.fillStyle = '#233832';
  ctx.font = 'bold 28px Arial';
  const rgb = [1, 3, 5].map(i => parseInt(target.color.slice(i, i + 2), 16)).join(', ');
  ctx.fillText(`${target.color}   /   sRGB (${rgb})`, 48, 428);
  ctx.font = '18px Arial';
  ctx.fillText('Screen target only — NOT a manufacturer tint formula.', 48, 470);
  ctx.fillText('Have the store match a physical chip; check a dried test swatch.', 48, 502);
  ctx.fillText('Screens, printers and lighting can change the apparent color.', 48, 534);
  return canvas.toDataURL('image/png');
}
