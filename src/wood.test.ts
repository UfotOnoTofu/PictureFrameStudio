import { describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { initialDesign, parseDesign } from './profile';
import { appearanceColor, defaultWoodAppearance, parseWoodAppearance, stainIngredients, woodColors, woodPixels } from './wood';
import { parseProject } from './project';
import { defaultPaintSettings } from './paint';
import { builtInWoodPhotos, defaultWoodPhoto, parseWoodPhoto } from './woodPhotos';
import { decodePicture } from './imageData';
import { defaultWoodProperties, parseWoodProperties, parseWoodPropertyOverrides, queryWoods, woodListLabel } from './woodProperties';
import type { WoodQuery } from './woodProperties';

function brightness(pixels: Uint8ClampedArray) {
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 4) sum += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
  return sum / (pixels.length / 4);
}
describe('Illustrative wood finishes', () => {
  const woodQuery = (): WoodQuery => ({ search: '', workability: 'all', stainBehavior: 'all', splintering: 'all',
    minCost: null, maxCost: null, minJanka: null, maxJanka: null, sort: 'name', descending: false });
  it('combines cost, dent-resistance, workability, stain and splinter filters with inclusive numeric boundaries', () => {
    const overrides = {
      walnut: { ...defaultWoodProperties('walnut'), costPerBF: 12, jankaLbf: 1200, workability: 'easy' as const,
        stainBehavior: 'even' as const, splintering: 'low' as const },
      'peruvian-walnut': { ...defaultWoodProperties('peruvian-walnut'), costPerBF: null, jankaLbf: null },
    };
    const q: WoodQuery = { ...woodQuery(), search: 'WALNUT', minCost: 12, maxCost: 12, minJanka: 1200,
      maxJanka: 1200, workability: 'easy', stainBehavior: 'even', splintering: 'low' };
    expect(queryWoods(overrides, q).map(row => row.species)).toEqual(['walnut']);
    expect(queryWoods(overrides, { ...q, minJanka: 1201, maxJanka: 1300 })).toEqual([]);
    expect(queryWoods(overrides, { ...woodQuery(), search: 'walnut' })).toHaveLength(2);
    expect(queryWoods({}, { ...woodQuery(), splintering: 'exclude-prone' }).some(row => row.species === 'wenge')).toBe(false);
    expect(queryWoods({}, { ...woodQuery(), search: 'maple', stainBehavior: 'conditioner' }).map(row => row.species))
      .toEqual(['curly-maple', 'maple']);
    expect(() => queryWoods(overrides, { ...q, minCost: 13 })).toThrow('minimum');
    expect(() => queryWoods(overrides, { ...q, minJanka: NaN })).toThrow('filters');
  });
  it('includes easier ranked woods while filtering variable and unverified separately', () => {
    const overrides = {
      pine: { ...defaultWoodProperties('pine'), workability: 'easy' as const },
      maple: { ...defaultWoodProperties('maple'), workability: 'moderate' as const },
      walnut: { ...defaultWoodProperties('walnut'), workability: 'demanding' as const },
      ash: { ...defaultWoodProperties('ash'), workability: 'variable' as const },
      cherry: { ...defaultWoodProperties('cherry'), workability: 'unverified' as const },
    };
    const matches = (workability: WoodQuery['workability']) => queryWoods(overrides, { ...woodQuery(), workability })
      .filter(row => Object.hasOwn(overrides, row.species)).map(row => row.species).sort();
    expect(matches('easy')).toEqual(['pine']);
    expect(matches('moderate')).toEqual(['maple', 'pine']);
    expect(matches('demanding')).toEqual(['maple', 'pine', 'walnut']);
    expect(matches('variable')).toEqual(['ash']);
    expect(matches('unverified')).toEqual(['cherry']);
    expect(matches('all')).toEqual(['ash', 'cherry', 'maple', 'pine', 'walnut']);
  });
  it('sorts known category values in either direction while keeping unknowns last and preserving species identity', () => {
    const overrides = {
      walnut: { ...defaultWoodProperties('walnut'), costPerBF: 0, jankaLbf: 1000, workability: 'easy' as const },
      'peruvian-walnut': { ...defaultWoodProperties('peruvian-walnut'), costPerBF: null, jankaLbf: null, workability: 'demanding' as const },
    };
    for (const sort of ['cost', 'janka'] as const) {
      for (const descending of [false, true]) {
        expect(queryWoods(overrides, { ...woodQuery(), search: 'walnut', sort, descending }).map(row => row.species))
          .toEqual(['walnut', 'peruvian-walnut']);
      }
    }
    expect(queryWoods(overrides, { ...woodQuery(), search: 'walnut', sort: 'workability' }).map(row => row.species))
      .toEqual(['walnut', 'peruvian-walnut']);
    expect(queryWoods(overrides, { ...woodQuery(), search: 'walnut', sort: 'workability', descending: true }).map(row => row.species))
      .toEqual(['peruvian-walnut', 'walnut']);
    expect(overrides.walnut.costPerBF).toBe(0);
  });
  it('persists per-wood property edits without changing the design, distinguishing unknown cost from a free quote', () => {
    const design = initialDesign();
    const woodProperties = {
      walnut: { ...defaultWoodProperties('walnut'), costPerBF: 0, notes: 'Offcut supplied free' },
      pine: { ...defaultWoodProperties('pine'), costPerBF: null, staining: 'Trial still needed' },
    };
    const project = { format: 'picture-frame-studio', version: 2, design, image: null, recipes: [],
      paint: defaultPaintSettings(), woodProperties };
    const restored = parseProject(JSON.parse(JSON.stringify(project)));
    expect(restored).toEqual(project);
    expect(restored.design).toEqual(design);
    expect(restored.woodProperties?.walnut.costPerBF).toBe(0);
    expect(restored.woodProperties?.pine.costPerBF).toBeNull();
    expect(woodListLabel('walnut', woodProperties)).toContain('Cost 0.00 USD/BF');
    expect(woodListLabel('pine', woodProperties)).toContain('Cost unknown');
    expect(woodListLabel('walnut', woodProperties)).toContain('Work 1 (see details below)');
    expect(parseProject({ ...project, woodProperties: {} }).woodProperties).toEqual({});
  });
  it('rejects invalid property edits and unknown wood keys before opening a project', () => {
    const properties = defaultWoodProperties('walnut');
    for (const costPerBF of [-1, NaN, Infinity, '12.50', undefined]) {
      expect(() => parseWoodProperties({ ...properties, costPerBF })).toThrow('Wood cost');
    }
    expect(() => parseWoodProperties({ ...properties, tools: [] })).toThrow('Wood tools');
    expect(() => parseWoodProperties({ ...properties, notes: 'x'.repeat(2001) })).toThrow('2000');
    expect(() => parseWoodProperties({ ...properties, jankaLbf: -1 })).toThrow('Janka');
    expect(() => parseWoodProperties({ ...properties, workability: 'super-easy' })).toThrow('workability');
    expect(() => parseWoodProperties({ ...properties, stainBehavior: 'always' })).toThrow('staining');
    expect(() => parseWoodProperties({ ...properties, splintering: 'never' })).toThrow('splintering');
    expect(() => parseWoodPropertyOverrides({ unlisted: properties })).toThrow('Unknown');
    expect(() => parseWoodPropertyOverrides(null)).toThrow('Invalid');
    const project = { format: 'picture-frame-studio', version: 2, design: initialDesign(), image: null, recipes: [],
      paint: defaultPaintSettings(), woodProperties: { walnut: { ...properties, costPerBF: -1 } } };
    expect(() => parseProject(project)).toThrow('Wood cost');
  });
  const photo = { name: 'My board.jpg', dataUrl: 'data:image/png;base64,iVBORw0KGgo=', turn: 0, length: 8 };
  const source = { width: 2, height: 2, data: new Uint8ClampedArray([
    40, 30, 20, 255, 100, 80, 60, 255, 180, 150, 120, 255, 240, 220, 190, 255,
  ]) };
  it('allows larger wood uploads while retaining the artwork limit and rejecting oversized photos', async () => {
    let width = 10000;
    vi.stubGlobal('Image', class {
      src = '';
      get naturalWidth() { return width; }
      naturalHeight = 10000;
      async decode() {}
    });
    try {
      await expect(decodePicture('photo')).rejects.toThrow('40 megapixels');
      await expect(decodePicture('photo', 100)).resolves.toBeDefined();
      width = 10001;
      await expect(decodePicture('photo', 100)).rejects.toThrow('100 megapixels');
    } finally { vi.unstubAllGlobals(); }
  });
  it('preserves actual photo pixels at neutral settings, rotates grain correctly and never substitutes generated grain', () => {
    const a = { ...defaultWoodAppearance(), grain: 1, photo };
    expect(woodPixels(a, 2, 2, source)).toEqual(source.data);
    expect(woodPixels({ ...a, species: 'purpleheart' }, 2, 2, source)).toEqual(source.data);
    const red = (turn: number) => Array.from(woodPixels({ ...a, photo: { ...photo, turn } }, 2, 2, source)).filter((_, i) => i % 4 === 0);
    expect(red(1)).toEqual([180, 40, 240, 100]);
    expect(red(2)).toEqual([240, 180, 100, 40]);
    expect(red(3)).toEqual([100, 240, 40, 180]);
    expect(() => woodPixels(a, 2, 2)).toThrow('photo pixels');
  });
  it('applies approximate finishes to real grain rather than replacing the photograph', () => {
    const a = { ...defaultWoodAppearance(), grain: 1, photo };
    const raw = woodPixels(a, 2, 2, source);
    expect(brightness(woodPixels({ ...a, shade: 1 }, 2, 2, source))).toBeGreaterThan(brightness(raw));
    expect(brightness(woodPixels({ ...a, stain: 'whitewash', strength: 1 }, 2, 2, source))).toBeGreaterThan(brightness(raw));
    const levels = [0, 0.25, 0.6, 1].map(flame => brightness(woodPixels({ ...a, flame }, 2, 2, source)));
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeLessThan(levels[i - 1]);
    const flat = woodPixels({ ...a, grain: 0 }, 2, 2, source);
    expect(Array.from(flat.slice(0, 4))).toEqual(Array.from(flat.slice(4, 8)));
    const red = woodPixels({ ...a, stain: 'red', strength: 1 }, 2, 2, source);
    expect(red[0]).toBeLessThan(red[12]);
    expect(red[1] / raw[1]).toBeLessThan(red[0] / raw[0]);
  });
  it('round-trips separate photo payloads and rejects invalid images and exact size-limit violations', () => {
    const a = { ...defaultWoodAppearance(), grain: 1, photo };
    const inner = { id: 'inner', name: 'Inner', stockWidth: 0.5, stockThickness: 0.75, gap: 0,
      frontSetback: 0, operations: [], finish: '#336699',
      appearance: { ...a, photo: { ...photo, name: 'Other board.png', turn: 3, length: 4 } } };
    const project = { format: 'picture-frame-studio', version: 2, image: null, recipes: [],
      paint: defaultPaintSettings(), design: { ...initialDesign(), appearance: a, innerFrames: [inner] } };
    expect(parseProject(JSON.parse(JSON.stringify(project)))).toEqual(project);
    for (const dataUrl of ['https://example.com/board.jpg', 'data:image/svg+xml;base64,AAAA', 'data:image/png;base64,%%%=', 'data:image/png;base64,']) {
      expect(() => parseWoodPhoto({ ...photo, dataUrl })).toThrow('Wood photo');
    }
    expect(() => parseWoodPhoto({ ...photo, turn: 4 })).toThrow('rotation');
    expect(() => parseWoodPhoto({ ...photo, length: 0 })).toThrow('repeat length');
    expect(() => parseWoodPhoto({ ...photo, builtin: 'unlisted' })).toThrow('Unknown');
    const encodedLength = Math.ceil(2 * 1024 * 1024 / 3) * 4;
    expect(parseWoodPhoto({ ...photo, dataUrl: `data:image/png;base64,${'A'.repeat(encodedLength - 1)}=` })).toBeDefined();
    expect(() => parseWoodPhoto({ ...photo, dataUrl: `data:image/png;base64,${'A'.repeat(encodedLength)}` })).toThrow('2 MB');
  });
  it('offers the separately licensed padauk veneer photograph with its attribution and license', () => {
    const specimen = builtInWoodPhotos.find(p => p.id === 'padauk-veneer');
    expect(specimen).toMatchObject({
      species: 'padauk',
      asset: 'wood-photos/paduk02.jpg',
      attribution: 'Photo: Friedrich Böhringer, Paduk02.jpg (resized, optionally rotated and finished)',
      licenseName: 'CC BY-SA 2.5',
    });
    expect(parseWoodPhoto({ ...photo, builtin: 'padauk-veneer' }).builtin).toBe('padauk-veneer');
  });
  it('provides local, attributed knotty wood specimens that can be saved in projects', () => {
    for (const id of ['knotty-pine', 'swiss-stone-pine-knot']) {
      const specimen = builtInWoodPhotos.find(p => p.id === id);
      expect(specimen?.species).toBe('pine');
      expect(specimen?.attribution).toBeTruthy();
      expect(specimen?.license).toBeTruthy();
      expect(specimen?.asset && existsSync(resolve('public', specimen.asset))).toBe(true);
      expect(parseWoodPhoto({ ...photo, builtin: id }).builtin).toBe(id);
    }
    const padauk = builtInWoodPhotos.find(p => p.id === 'padauk-veneer');
    expect(padauk?.asset && existsSync(resolve('public', padauk.asset))).toBe(true);
  });
  it('prefers local personal specimens while retaining earlier photos and project compatibility', () => {
    const personal = builtInWoodPhotos.filter(p => p.personal);
    expect(personal).toHaveLength(11);
    for (const specimen of personal) {
      expect(specimen.asset && existsSync(resolve('public', specimen.asset))).toBe(true);
      expect(parseWoodPhoto({ ...photo, builtin: specimen.id }).builtin).toBe(specimen.id);
    }
    expect(defaultWoodPhoto('cherry')?.id).toBe('owner-cherry-light');
    expect(defaultWoodPhoto('padauk')?.id).toBe('owner-padauk');
    expect(defaultWoodPhoto('pine')?.id).toBe('scots-pine');
    expect(defaultWoodPhoto('white-oak')).toBeUndefined();
  });
  it('changes natural shade and grain by species, with stable texture pixels across reloads', () => {
    const a = defaultWoodAppearance();
    const natural = woodPixels(a, 64, 32);
    expect(woodPixels({ ...a }, 64, 32)).toEqual(natural);
    expect(brightness(woodPixels({ ...a, shade: 1 }, 64, 32))).toBeGreaterThan(brightness(natural));
    expect(brightness(woodPixels({ ...a, shade: -1 }, 64, 32))).toBeLessThan(brightness(natural));
    expect(woodPixels({ ...a, species: 'zebrawood' }, 64, 32)).not.toEqual(natural);
    const flat = woodPixels({ ...a, grain: 0 }, 64, 32);
    const red = new Set(Array.from(flat).filter((_, i) => i % 4 === 0));
    expect(red.size).toBe(1);
    expect(new Set(Array.from(natural).filter((_, i) => i % 4 === 0)).size).toBeGreaterThan(10);
  });
  it('progressively darkens flame effects and exaggerates early grain contrast', () => {
    const a = defaultWoodAppearance();
    const raw = woodColors(a), lightChar = woodColors({ ...a, flame: 0.25 });
    expect(lightChar.light[0] - lightChar.dark[0]).toBeGreaterThan(raw.light[0] - raw.dark[0]);
    const levels = [0, 0.25, 0.6, 1].map(flame => brightness(woodPixels({ ...a, flame }, 64, 32)));
    for (let i = 1; i < levels.length; i++) expect(levels[i]).toBeLessThan(levels[i - 1]);
    expect(levels[0]).toBeGreaterThan(100);
    expect(levels[3]).toBeLessThan(levels[0] * 0.6);
  });
  it('produces stable, spatially varied burn patches on both generated and photographed wood', () => {
    const flatPhoto = { width: 1, height: 1, data: new Uint8ClampedArray([200, 180, 160, 255]) };
    for (const a of [
      { ...defaultWoodAppearance(), grain: 0 },
      { ...defaultWoodAppearance(), grain: 1, photo },
    ]) {
      const sourcePixels = woodPixels(a, 128, 64, flatPhoto);
      const burned = woodPixels({ ...a, flame: 0.6 }, 128, 64, flatPhoto);
      expect(woodPixels({ ...a, flame: 0.6 }, 128, 64, flatPhoto)).toEqual(burned);
      const darker = Array.from(burned).filter((_, i) => i % 4 === 0);
      expect(Math.max(...darker) - Math.min(...darker)).toBeGreaterThan(35);
      expect(brightness(burned)).toBeLessThan(brightness(sourcePixels));
      const heavier = woodPixels({ ...a, flame: 0.9 }, 128, 64, flatPhoto);
      for (let i = 0; i < burned.length; i += 4) expect(heavier[i]).toBeLessThanOrEqual(burned[i]);
    }
  });
  it('previews whitewash, colored blends, amber varnish and independently selected sheen', () => {
    const a = { ...defaultWoodAppearance(), species: 'walnut' };
    expect(brightness(woodPixels({ ...a, stain: 'whitewash', strength: 1 }, 32, 16)))
      .toBeGreaterThan(brightness(woodPixels(a, 32, 16)) + 50);
    const red = { ...a, stain: 'red', strength: 1 };
    expect(appearanceColor({ finish: '#abcdef', appearance: red })).not.toBe(appearanceColor({
      finish: '#abcdef', appearance: { ...red, secondStain: 'blue', blend: 0.5 },
    }));
    const clear = woodColors({ ...a, topcoat: 'gf-high-performance', sheen: 'gloss' });
    const amber = woodColors({ ...a, topcoat: 'gf-arm-r-seal', sheen: 'gloss' });
    expect(amber.light[2]).toBeLessThan(clear.light[2]);
    expect(clear.roughness).toBeLessThan(woodColors({ ...a, topcoat: 'gf-high-performance', sheen: 'matte' }).roughness);
  });
  it('scales selected same-line stain/reducer proportions and the published 50:50 glaze to exact batch totals', () => {
    const a = { ...defaultWoodAppearance(), stain: 'red', secondStain: 'blue', blend: 0.75,
      method: 'reduced' as const, reducer: 0.2, batch: 137.42 };
    const mix = stainIngredients(a);
    expect(mix).toHaveLength(3);
    expect(mix[0].quantity).toBeCloseTo(a.batch * 0.2, 1);
    expect(mix[1].quantity).toBeCloseTo(a.batch * 0.6, 1);
    expect(mix[2].quantity).toBeCloseTo(a.batch * 0.2, 1);
    expect(mix.reduce((sum, i) => sum + i.quantity, 0)).toBeCloseTo(137.42, 10);
    const glaze = stainIngredients({ ...a, batch: 100, method: 'glaze', topcoat: 'gf-high-performance' });
    expect(glaze.map(i => i.quantity)).toEqual([12.5, 37.5, 50]);
    expect(glaze[2].colorant).toContain('High Performance');
    expect(stainIngredients(defaultWoodAppearance())).toEqual([]);
  });
  it('persists independent frame settings and preserves the chromatic color when switching back', () => {
    const outer = defaultWoodAppearance(), inner = { ...outer, species: 'purpleheart', flame: 0.4 };
    const d = { ...initialDesign(), appearance: outer, innerFrames: [{
      id: 'inner', name: 'Inner', stockWidth: 0.5, stockThickness: 0.75, gap: 0,
      frontSetback: 0, operations: [], finish: '#336699', appearance: inner,
    }] };
    expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(appearanceColor({ ...d, appearance: { ...outer, mode: 'chromatic' } })).toBe(d.finish);
    expect(d.innerFrames[0].appearance).toEqual(inner);
    expect(parseDesign(initialDesign()).appearance).toBeUndefined();
  });
  it('rejects invalid intensities, unknown species, cross-line mixes and oil in the water-based glaze recipe', () => {
    const a = defaultWoodAppearance();
    expect(() => parseWoodAppearance({ ...a, flame: 1.1 })).toThrow('Flaming');
    expect(() => parseWoodAppearance({ ...a, species: 'unlisted' })).toThrow('species');
    expect(() => parseWoodAppearance({ ...a, grain: NaN })).toThrow('Grain');
    expect(() => parseWoodAppearance({ ...a, stain: 'whitewash', secondStain: 'blue' })).toThrow('same General Finishes');
    expect(() => parseWoodAppearance({ ...a, stain: 'blue', method: 'glaze', topcoat: 'gf-arm-r-seal' })).toThrow('High Performance');
    expect(() => parseWoodAppearance({ ...a, batch: 0 })).toThrow('batch');
    expect(() => parseDesign({ ...initialDesign(), appearance: { ...a, shade: 2 } })).toThrow('shade');
  });
});
