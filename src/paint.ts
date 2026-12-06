export const paintBrands = ['Undecided', 'Sherwin-Williams', 'Valspar', 'Behr', 'Benjamin Moore', 'Zinsser'] as const;
export type PaintUnit = 'g' | 'ml';
export interface PaintSettings { brand: string; batch: number; unit: PaintUnit; experimental: boolean }
export interface Ingredient { colorant: string; quantity: number }
export interface PaintRecipe {
  name: string;
  brand: string;
  productLine: string;
  base: string;
  sheen: string;
  targetHex: string;
  source: string;
  basis: 'manufacturer' | 'measured';
  unit: PaintUnit;
  ingredients: Ingredient[];
}
export const defaultPaintSettings = (): PaintSettings =>
  ({ brand: 'Undecided', batch: 100, unit: 'g', experimental: false });
function record(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function text(v: unknown, label: string) {
  if (typeof v !== 'string' || !v.trim() || v.length > 500) throw new Error(`Invalid recipe ${label}.`);
  return v.trim();
}
function quantity(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0.01 || v > 1_000_000) {
    throw new Error('Paint quantities must be between 0.01 and 1,000,000.');
  }
  return v;
}
function unit(v: unknown): PaintUnit {
  if (v !== 'g' && v !== 'ml') throw new Error('Paint units must be g or ml; no density conversion is assumed.');
  return v;
}
export function parsePaintSettings(v: unknown): PaintSettings {
  if (!record(v) || typeof v.brand !== 'string' || !paintBrands.some(b => b === v.brand)
    || typeof v.experimental !== 'boolean') throw new Error('Invalid paint settings.');
  return { brand: v.brand, batch: quantity(v.batch), unit: unit(v.unit), experimental: v.experimental };
}
export function parseRecipes(v: unknown): PaintRecipe[] {
  if (!Array.isArray(v) || v.length > 100) throw new Error('Supply an array of at most 100 paint recipes.');
  return v.map((r: unknown) => {
    if (!record(r) || !Array.isArray(r.ingredients) || !r.ingredients.length || r.ingredients.length > 50) {
      throw new Error('Each recipe requires 1 to 50 ingredients.');
    }
    if (r.basis !== 'manufacturer' && r.basis !== 'measured') throw new Error('Recipe basis must be manufacturer or measured.');
    const targetHex = text(r.targetHex, 'target color').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(targetHex)) throw new Error('Recipe targetHex must be a six-digit hex color.');
    const brand = text(r.brand, 'brand');
    if (!paintBrands.some(b => b === brand) || brand === 'Undecided') throw new Error('Select a supported recipe brand.');
    return { name: text(r.name, 'name'), brand, productLine: text(r.productLine, 'product line'),
      base: text(r.base, 'base'), sheen: text(r.sheen, 'sheen'), targetHex,
      source: text(r.source, 'source'), basis: r.basis, unit: unit(r.unit),
      ingredients: r.ingredients.map((i: unknown) => {
        if (!record(i)) throw new Error('Invalid recipe ingredient.');
        return { colorant: text(i.colorant, 'colorant'), quantity: quantity(i.quantity) };
      }) };
  });
}
export function scaleIngredients(ingredients: Ingredient[], batch: number): Ingredient[] {
  quantity(batch);
  const total = ingredients.reduce((sum, i) => sum + i.quantity, 0);
  if (!Number.isFinite(total) || total <= 0 || ingredients.some(i => !Number.isFinite(i.quantity) || i.quantity < 0)) {
    throw new Error('Invalid mixing proportions.');
  }
  const cents = Math.round(batch * 100);
  const exact = ingredients.map(i => cents * i.quantity / total);
  const rounded = exact.map(Math.floor);
  const order = exact.map((n, i) => ({ i, fraction: n - rounded[i] })).sort((a, b) => b.fraction - a.fraction);
  for (let i = 0, left = cents - rounded.reduce((sum, n) => sum + n, 0); i < left; i++) rounded[order[i].i]++;
  return ingredients.map((i, index) => ({ colorant: i.colorant, quantity: rounded[index] / 100 }));
}
export function experimentalMix(hex: string, batch: number): Ingredient[] {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('Invalid target color.');
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  // Idealized channel decomposition, not an optical pigment model or tint formula.
  return scaleIngredients([
    { colorant: 'Cyan', quantity: max - r }, { colorant: 'Magenta', quantity: max - g },
    { colorant: 'Yellow', quantity: max - b }, { colorant: 'Black', quantity: 1 - max },
    { colorant: 'White', quantity: min },
  ], batch);
}
