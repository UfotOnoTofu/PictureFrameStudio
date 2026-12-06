import { describe, expect, it } from 'vitest';
import { artworkPixel, hexToHsv, hsvToHex } from './color';

describe('Artwork pixel picking', () => {
  it('maps UV coordinates to original pixels without flipping the artwork', () => {
    expect(artworkPixel(0.25, 0.75, 400, 200, 2048, 1024)).toEqual({ x: 100, y: 50 });
    expect(artworkPixel(0, 1, 400, 200, 2048, 1024)).toEqual({ x: 0, y: 0 });
    expect(artworkPixel(1, 0, 400, 200, 2048, 1024)).toEqual({ x: 399, y: 199 });
  });
  it('accounts for image fitting and rejects padding instead of sampling it', () => {
    expect(artworkPixel(0.5, 0.5, 400, 200, 2048, 2048)).toEqual({ x: 200, y: 100 });
    expect(() => artworkPixel(0.5, 0.9, 400, 200, 2048, 2048)).toThrow('padding');
    expect(() => artworkPixel(0.1, 0.5, 200, 400, 2048, 2048)).toThrow('padding');
    expect(() => artworkPixel(NaN, 0.5, 200, 400, 2048, 2048)).toThrow('coordinates');
  });
});

describe('Continuous finish spectrum', () => {
  it('maps spectrum hues, neutral edge and brightness extremes to exact colors', () => {
    expect([0, 60, 120, 180, 240, 300, 360].map(h => hsvToHex({ h, s: 1, v: 1 })))
      .toEqual(['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000']);
    expect(hsvToHex({ h: 140, s: 0, v: 1 })).toBe('#ffffff');
    expect(hsvToHex({ h: 140, s: 0, v: 0.5 })).toBe('#808080');
    expect(hsvToHex({ h: 270, s: 0.8, v: 0 })).toBe('#000000');
  });
  it('preserves imported and custom finishes when synchronizing the spectrum', () => {
    for (const hex of ['#906044', '#f5f0e7', '#273e56', '#808080', '#ffffff', '#000000', '#ff0088']) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });
});
