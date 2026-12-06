/// <reference types="node" />
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import type * as OpenCv from '@techstark/opencv-js';
import { correctionSize, detectArtworkCorners, parseCorners, rectifyPixels } from './perspective';
import type { ImageCorners } from './perspective';
import { parseProject } from './project';
import { initialDesign } from './profile';
import { defaultPaintSettings } from './paint';

// Load the real CommonJS runtime without Vitest's unbound Promise namespace export.
vi.mock('@techstark/opencv-js', async () => {
  const cv: typeof OpenCv = await createRequire(import.meta.url)('@techstark/opencv-js');
  return { default: cv };
});

beforeAll(() => vi.stubGlobal('ImageData', class {
  colorSpace = 'srgb';
  constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
}));
afterAll(() => vi.unstubAllGlobals());
const corners: ImageCorners = [{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.2 }, { x: 0.85, y: 0.9 }, { x: 0.15, y: 0.8 }];
function skewedImage() {
  const width = 320, height = 240, data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const inside = corners.every((a, i) => {
      const b = corners[(i + 1) % 4];
      return (b.x - a.x) * (y / (height - 1) - a.y) - (b.y - a.y) * (x / (width - 1) - a.x) >= 0;
    });
    const color = inside ? (y < 120 ? x < 160 ? [240, 80, 80] : [80, 160, 240] : x < 160 ? [80, 240, 80] : [240, 240, 80]) : [20, 20, 20];
    data.set([...color, 255], (y * width + x) * 4);
  }
  return new ImageData(data, width, height);
}
describe('Local artwork perspective correction', () => {
  it('detects a skewed artwork outline and reports no outline for a blank image', async () => {
    const detected = await detectArtworkCorners(skewedImage());
    expect(detected).not.toBeNull();
    detected?.forEach((p, i) => {
      expect(Math.abs(p.x - corners[i].x)).toBeLessThan(0.025);
      expect(Math.abs(p.y - corners[i].y)).toBeLessThan(0.025);
    });
    expect(await detectArtworkCorners(new ImageData(new Uint8ClampedArray(320 * 240 * 4), 320, 240))).toBeNull();
  }, 20000);
  it('rectifies to the defined aspect ratio with correctly oriented image pixels', async () => {
    const result = await rectifyPixels(skewedImage(), corners, 12, 6);
    expect([result.width, result.height]).toEqual([320, 160]);
    const pixel = (x: number, y: number) => Array.from(result.data.slice((y * result.width + x) * 4, (y * result.width + x) * 4 + 3));
    expect(pixel(40, 25)).toEqual([240, 80, 80]);
    expect(pixel(280, 25)).toEqual([80, 160, 240]);
    expect(pixel(40, 135)).toEqual([80, 240, 80]);
    expect(pixel(280, 135)).toEqual([240, 240, 80]);
    expect(correctionSize(6, 12, 4000)).toEqual({ width: 1024, height: 2048 });
  }, 20000);
  it('rejects invalid corners and preserves original embedded image bytes in saved projects', () => {
    expect(() => parseCorners([corners[0], corners[2], corners[1], corners[3]])).toThrow('noncrossing');
    expect(() => parseCorners([{ x: -0.1, y: 0 }, ...corners.slice(1)])).toThrow('within');
    expect(() => correctionSize(100000, 1, 2048)).toThrow('extreme');
    const project = { format: 'picture-frame-studio', version: 2, design: initialDesign(),
      image: { name: 'original.png', dataUrl: 'data:image/png;base64,AQID', corners }, paint: defaultPaintSettings(), recipes: [] };
    const restored = parseProject(JSON.parse(JSON.stringify(project)));
    expect(restored.image).toEqual(project.image);
    expect(() => parseProject({ ...project, image: { ...project.image, corners: null } })).toThrow('four artwork corners');
  });
});
