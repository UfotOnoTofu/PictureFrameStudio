import { parseDesign } from './profile';
import type { Design } from './profile';
import { defaultPaintSettings, parsePaintSettings, parseRecipes } from './paint';
import type { PaintRecipe, PaintSettings } from './paint';
import { parseCorners } from './perspective';
import type { ImageCorners } from './perspective';
import { imageDataUrl } from './imageData';
import { parseWoodPropertyOverrides } from './woodProperties';
import type { WoodPropertyOverrides } from './woodProperties';

export interface ProjectImage { name: string; dataUrl: string; corners?: ImageCorners }
export interface Project {
  format: 'picture-frame-studio';
  version: 2;
  design: Design;
  image: ProjectImage | null;
  paint: PaintSettings;
  recipes: PaintRecipe[];
  woodProperties?: WoodPropertyOverrides;
}
export function parseProject(v: unknown): Project {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error('Invalid project file.');
  if (!('format' in v) && 'version' in v && v.version === 1) {
    return { format: 'picture-frame-studio', version: 2, design: parseDesign(v), image: null,
      paint: defaultPaintSettings(), recipes: [] };
  }
  if (!('format' in v) || v.format !== 'picture-frame-studio' || !('version' in v) || v.version !== 2
    || !('design' in v) || !('image' in v) || !('paint' in v) || !('recipes' in v)) {
    throw new Error('Not a supported Picture Frame Studio project.');
  }
  let image: ProjectImage | null = null;
  if (v.image !== null) {
    const candidate = v.image;
    if (typeof candidate !== 'object' || Array.isArray(candidate) || !candidate
      || !('name' in candidate) || typeof candidate.name !== 'string' || candidate.name.length > 500
      || !('dataUrl' in candidate) || typeof candidate.dataUrl !== 'string') throw new Error('Invalid embedded picture.');
    const url = imageDataUrl(candidate.dataUrl, 20, 'Embedded picture');
    image = { name: candidate.name, dataUrl: url,
      ...('corners' in candidate ? { corners: parseCorners(candidate.corners) } : {}) };
  }
  return { format: 'picture-frame-studio', version: 2, design: parseDesign(v.design), image,
    paint: parsePaintSettings(v.paint), recipes: parseRecipes(v.recipes),
    ...('woodProperties' in v ? { woodProperties: parseWoodPropertyOverrides(v.woodProperties) } : {}) };
}
