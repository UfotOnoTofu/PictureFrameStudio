import { describe, expect, it } from 'vitest';
import { defaultPaintSettings, experimentalMix, parsePaintSettings, parseRecipes, scaleIngredients } from './paint';
import { parseProject } from './project';
import { initialDesign } from './profile';
import { parsePaintTarget, paintTargetText } from './paintChip';

const supplied = {
  name: 'Test swatch', brand: 'Behr', productLine: 'Test line', base: 'Test base',
  sheen: 'Satin', targetHex: '#123456', source: 'Local measured test record',
  basis: 'measured', unit: 'g', ingredients: [
    { colorant: 'Base', quantity: 90 }, { colorant: 'Test colorant', quantity: 10 },
  ],
};
describe('Paint calculations and supplied data', () => {
  it('labels email/store targets with the selected frame, exact RGB and no tint-formula claim', () => {
    const target = parsePaintTarget({ color: '#73A083', brand: 'Behr', frame: 'Lower mat' });
    const text = paintTargetText(target);
    expect(text).toContain('Frame: Lower mat');
    expect(text).toContain('#73a083 / sRGB (115, 160, 131)');
    expect(text).toContain('not a tint formula');
    expect(text).toContain('physical sample');
    expect(() => parsePaintTarget({ ...target, color: 'green' })).toThrow('Invalid paint');
    expect(() => parsePaintTarget({ ...target, frame: 'Frame\nInjected' })).toThrow('Invalid paint');
  });
  it('keeps normalized experimental batches exact after rounding, including neutral extremes', () => {
    for (const color of ['#906044', '#ffffff', '#000000', '#ff0000', '#00ff00']) {
      const mix = experimentalMix(color, 123.45);
      expect(mix.reduce((sum, i) => sum + Math.round(i.quantity * 100), 0)).toBe(12345);
      expect(mix.every(i => i.quantity >= 0)).toBe(true);
    }
    expect(experimentalMix('#ffffff', 100).find(i => i.colorant === 'White')!.quantity).toBe(100);
    expect(experimentalMix('#000000', 100).find(i => i.colorant === 'Black')!.quantity).toBe(100);
    expect(() => experimentalMix('invalid', 100)).toThrow('target');
  });
  it('scales supplied colorants including base, and rejects missing provenance and unsupported units', () => {
    const [recipe] = parseRecipes([supplied]);
    expect(scaleIngredients(recipe.ingredients, 250)).toEqual([
      { colorant: 'Base', quantity: 225 }, { colorant: 'Test colorant', quantity: 25 },
    ]);
    expect(() => parseRecipes([{ ...supplied, source: '' }])).toThrow('source');
    expect(() => parseRecipes([{ ...supplied, unit: 'drops' }])).toThrow('units');
    expect(() => parseRecipes([{ ...supplied, ingredients: [{ colorant: 'Base', quantity: -1 }] }])).toThrow('quantities');
    expect(() => parsePaintSettings({ ...defaultPaintSettings(), batch: NaN })).toThrow('quantities');
  });
});
describe('Complete project persistence', () => {
  const project = () => ({
    format: 'picture-frame-studio', version: 2,
    design: { ...initialDesign(), imageThickness: 0.375, imageAlignment: 'front',
      innerFrames: [{ id: 'inner', name: 'Inner', stockWidth: 0.25, stockThickness: 0.5, gap: 0.125,
        frontSetback: 0.25, finish: '#123456', operations: [] }],
      mats: [{ id: 'mat', name: 'Single', stockWidth: 1, stockThickness: 0.0625, finish: '#ffffff', bevel: true }] },
    image: { name: 'local.png', dataUrl: 'data:image/png;base64,AQID' },
    paint: { brand: 'Behr', batch: 150, unit: 'ml', experimental: true },
    recipes: [supplied],
  });
  it('round-trips the embedded image, dimensions, paint settings and supplied recipes', () => {
    const original = project();
    const restored = parseProject(JSON.parse(JSON.stringify(original)));
    expect(restored).toEqual(original);
  });
  it('opens legacy files without an image and rejects external, malformed or oversized image data', () => {
    const legacy = initialDesign();
    const restored = parseProject(legacy);
    expect(restored.image).toBeNull();
    expect(restored.design).toEqual(legacy);
    for (const dataUrl of ['https://example.com/image.png', 'data:image/svg+xml;base64,AQID',
      'data:image/png;base64,AQ!D', 'data:image/png;base64,AQI']) {
      expect(() => parseProject({ ...project(), image: { name: 'test', dataUrl } })).toThrow('Embedded picture');
    }
    expect(() => parseProject({ ...project(), image: { name: 'test',
      dataUrl: 'data:image/png;base64,' + 'A'.repeat(28_000_000) } })).toThrow('20 MB');
    expect(() => parseProject({ ...project(), version: 99 })).toThrow('supported');
  });
});
