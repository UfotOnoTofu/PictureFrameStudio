import polygonClipping from 'polygon-clipping';
import type { MultiPolygon, Pair, Ring } from 'polygon-clipping';
import { parseWoodAppearance } from './wood';
import type { WoodAppearance } from './wood';

export type BitKind = 'straight' | 'corebox' | 'vgroove' | 'roundover' | 'cove' | 'ogee';
export interface Bit {
  id: string;
  name: string;
  kind: BitKind;
  diameter: number;
  height: number;
  radius: number;
  radius2: number;
  angle: number;
}
export interface StraightCut {
  id: string;
  kind: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  remove: 'above' | 'below';
}
export interface RouterPass {
  id: string;
  kind: 'router';
  bit: Bit;
  x: number;
  y: number;
  mirror: boolean;
  face: 'top' | 'back';
}
export type Operation = StraightCut | RouterPass;
export interface LumberDimensions { width: number; thickness: number; kerf?: number }
export type GlazingKind = 'glass' | 'clear-acrylic' | 'reduced-reflection-acrylic';
export const glazingLabels: Record<GlazingKind, string> = {
  glass: 'Glass', 'clear-acrylic': 'Clear acrylic', 'reduced-reflection-acrylic': 'Reduced-reflection acrylic',
};
export interface ShadowBox { glazing: GlazingKind; glazingThickness: number; clearance: number }
export interface SurfaceMount {
  kind: 'surface';
  width: number;
  height: number;
  matboardThickness: number;
  finish: string;
}
export interface DuoFrame {
  mount: 'front' | 'back';
  boardThickness: number;
  holeClearance: number;
  frontProjection: number;
  finish: string;
}
export const foamBackboardThickness = 0.25;
export type LoadingStyle =
  | { kind: 'floater'; supportProjection: number; supportThickness: number; glueOverlap: number;
      joint?: 'butt' | 'recessed'; fitArt?: boolean }
  | { kind: 'back-loader'; rabbetWidth: number; rabbetDepth: number };
export interface MoldingPiece {
  name: string;
  stockWidth: number;
  stockThickness: number;
  offsetX: number;
  offsetY: number;
  profile: MultiPolygon;
}
export interface InnerFrame {
  id: string;
  name: string;
  stockWidth: number;
  stockThickness: number;
  gap: number;
  frontSetback: number;
  finish: string;
  operations: Operation[];
  lumber?: LumberDimensions;
  loading?: LoadingStyle;
  appearance?: WoodAppearance;
}
export interface InnerFrameLayout {
  frame: InnerFrame;
  outerWidth: number;
  outerHeight: number;
  openingWidth: number;
  openingHeight: number;
  baseZ: number;
}
export interface MatBoard {
  id: string;
  name: string;
  stockWidth: number;
  stockThickness: number;
  finish: string;
  bevel: boolean;
}
export interface MatLayout {
  mat: MatBoard;
  outerWidth: number;
  outerHeight: number;
  openingWidth: number;
  openingHeight: number;
  baseZ: number;
}
export interface Design {
  version: 1;
  stockWidth: number;
  stockThickness: number;
  openingWidth: number;
  openingHeight: number;
  imageWidth: number;
  imageHeight: number;
  imageThickness: number;
  imageAlignment: 'front' | 'back';
  finish: string;
  bits: Bit[];
  operations: Operation[];
  innerFrames: InnerFrame[];
  mats: MatBoard[];
  lumber?: LumberDimensions;
  loading?: LoadingStyle;
  shadowBox?: ShadowBox;
  mounting?: SurfaceMount;
  duoFrame?: DuoFrame;
  appearance?: WoodAppearance;
}
export const bitLabels: Record<BitKind, string> = {
  straight: 'Straight / rabbet', corebox: 'Round-nose / core box', vgroove: 'V-groove',
  roundover: 'Round-over', cove: 'Cove', ogee: 'Ogee (two tangent arcs)',
};
const finite = (n: number) => Number.isFinite(n);
function positive(n: number, label: string) {
  if (!finite(n) || n <= 0 || n > 100) throw new Error(`${label} must be greater than 0 and at most 100 inches.`);
}
export function validateLumber(lumber: LumberDimensions) {
  positive(lumber.width, 'Lumber width');
  positive(lumber.thickness, 'Lumber thickness');
  if (lumber.kerf !== undefined) positive(lumber.kerf, 'Saw kerf');
}
function rectangle(x1: number, y1: number, x2: number, y2: number): MultiPolygon {
  return [[[[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]]];
}
export function floaterOverlap(loading: Extract<LoadingStyle, { kind: 'floater' }>) {
  return loading.joint === 'butt' ? 0 : loading.glueOverlap;
}
export function mountingThickness(d: Design) {
  return d.mounting ? d.mounting.matboardThickness + foamBackboardThickness : 0;
}
export function artworkStackThickness(d: Design) {
  return d.imageThickness + mountingThickness(d);
}
export function duoBoardLayout(d: Design) {
  const duo = d.duoFrame;
  if (!duo) return null;
  if (duo.mount !== 'front' && duo.mount !== 'back') throw new Error('Unknown Duo-frame mount.');
  if (d.loading?.kind !== 'back-loader') throw new Error('A Duo frame requires an outer rear rabbet for the backboard.');
  positive(duo.boardThickness, 'Duo backboard thickness');
  positive(duo.holeClearance, 'Duo backboard hole clearance');
  positive(duo.frontProjection, 'Duo inner-frame front projection');
  if (!/^#[0-9a-f]{6}$/i.test(duo.finish)) throw new Error('Invalid Duo backboard color.');
  if (duo.boardThickness + 0.01 > d.loading.rabbetDepth + 1e-8) {
    throw new Error('The Duo backboard thickness plus 0.01-inch seating clearance must fit the outer rabbet depth.');
  }
  const frontZ = d.loading.rabbetDepth - 0.01;
  return { width: d.openingWidth + 2 * d.loading.rabbetWidth,
    height: d.openingHeight + 2 * d.loading.rabbetWidth,
    thickness: duo.boardThickness, frontZ, backZ: frontZ - duo.boardThickness,
    holeWidth: duo.mount === 'back' ? d.imageWidth + 2 * duo.holeClearance : 0,
    holeHeight: duo.mount === 'back' ? d.imageHeight + 2 * duo.holeClearance : 0 };
}
export function glazingLayout(d: Design) {
  if (!d.shadowBox) return null;
  if (d.loading?.kind !== 'back-loader') throw new Error('A shadow box requires an outer rear-loading rabbet.');
  const frontZ = d.loading.rabbetDepth - 0.01;
  return { width: d.openingWidth + 2 * d.loading.rabbetWidth, height: d.openingHeight + 2 * d.loading.rabbetWidth,
    frontZ, backZ: frontZ - d.shadowBox.glazingThickness, thickness: d.shadowBox.glazingThickness };
}
export function fitFloaterHeights(d: Design): Design {
  const height = (frame: Design | InnerFrame) => frame.loading?.kind === 'floater' && frame.loading.fitArt
    ? artworkStackThickness(d) + frame.loading.supportThickness + 0.125 : frame.stockThickness;
  return { ...d, stockThickness: height(d), innerFrames: d.innerFrames.map(frame => ({ ...frame, stockThickness: height(frame) })) };
}
function loadingRegions(width: number, thickness: number, loading: LoadingStyle) {
  if (loading.kind === 'floater') {
    for (const [value, label, minimum] of [
      [loading.supportProjection, 'Support inward projection', 0.75],
      [loading.supportThickness, 'Support thickness', 0.25],
      [loading.glueOverlap, 'Glue overlap', 0.25],
    ] as const) {
      positive(value, label);
      if (value < minimum) throw new Error(`${label} must be at least ${minimum} inches.`);
    }
    const wall = width - loading.supportProjection, back = thickness - loading.supportThickness;
    positive(wall, 'Upright wall width');
    const overlap = floaterOverlap(loading);
    if (loading.joint !== 'butt' && wall - overlap < 0.25) {
      throw new Error('Increase molding width: the upright must cover the glue overlap plus at least 1/4 inch of outside wood.');
    }
    if (back <= 0) throw new Error('Upright height must be greater than support thickness.');
    const support = rectangle(wall - overlap, back, width, thickness);
    const upright = polygonClipping.difference(rectangle(0, 0, wall, thickness), support);
    if (loading.joint === 'butt') {
      return { base: polygonClipping.union(upright, support), upright, support,
        protected: polygonClipping.union(support, rectangle(wall - Math.min(wall, 0.0001), back, wall, thickness)) };
    }
    return { base: polygonClipping.union(upright, support), upright, support,
      protected: polygonClipping.union(support, rectangle(0, back, 0.25, thickness),
        rectangle(wall - overlap, back - Math.min(back, 0.0001), wall, back)) };
  }
  positive(loading.rabbetWidth, 'Rabbet width');
  positive(loading.rabbetDepth, 'Rabbet depth');
  if (loading.rabbetWidth >= width || loading.rabbetDepth >= thickness) {
    throw new Error('The back-loader rabbet must leave an outside wall and a front retaining lip.');
  }
  const base = polygonClipping.difference(rectangle(0, 0, width, thickness),
    rectangle(width - loading.rabbetWidth, thickness - loading.rabbetDepth, width, thickness));
  return { base, protected: rectangle(width - loading.rabbetWidth, 0, width, thickness - loading.rabbetDepth) };
}
export function frontOpeningExpansion(molding: { loading?: LoadingStyle }) {
  return molding.loading?.kind === 'floater' ? molding.loading.supportProjection : 0;
}
export function moldingPieces(molding: Pick<Design, 'stockWidth' | 'stockThickness' | 'loading'>,
  profile: MultiPolygon): MoldingPiece[] {
  const loading = molding.loading;
  if (loading?.kind !== 'floater') {
    return [{ name: loading ? 'Back-loader rail' : 'Molding rail', stockWidth: molding.stockWidth,
      stockThickness: molding.stockThickness, offsetX: 0, offsetY: 0, profile }];
  }
  const regions = loadingRegions(molding.stockWidth, molding.stockThickness, loading);
  if (!regions.upright || !regions.support) throw new Error('Floater component geometry is missing.');
  const wall = molding.stockWidth - loading.supportProjection, back = molding.stockThickness - loading.supportThickness;
  const overlap = floaterOverlap(loading);
  const pieces = [
    { name: 'Outside upright', stockWidth: wall, stockThickness: molding.stockThickness,
      offsetX: 0, offsetY: 0, region: regions.upright },
    { name: 'Back support', stockWidth: loading.supportProjection + overlap,
      stockThickness: loading.supportThickness, offsetX: wall - overlap, offsetY: back, region: regions.support },
  ];
  return pieces.map(({ region, ...piece }) => ({ ...piece,
    profile: polygonClipping.intersection(profile, region).map(polygon =>
      polygon.map(ring => ring.map(([x, y]): Pair => [x - piece.offsetX, y - piece.offsetY]))) }));
}
export function validateBit(bit: Bit) {
  if (!Object.hasOwn(bitLabels, bit.kind)) throw new Error('Unknown router bit type.');
  if (!bit.name.trim()) throw new Error('Give the router bit a name.');
  positive(bit.diameter, 'Bit diameter');
  positive(bit.height, 'Cutting height');
  if (bit.kind === 'corebox' && bit.height < bit.diameter / 2) {
    throw new Error('Core-box cutting height must be at least half the diameter.');
  }
  if (bit.kind === 'vgroove') {
    if (!finite(bit.angle) || bit.angle <= 0 || bit.angle >= 180) throw new Error('V angle must be between 0 and 180 degrees.');
    if (bit.height < bit.diameter / (2 * Math.tan(bit.angle * Math.PI / 360)) - 1e-8) {
      throw new Error('Cutting height is too short for this V angle and diameter.');
    }
  }
  if (['roundover', 'cove', 'ogee'].includes(bit.kind)) {
    positive(bit.radius, 'Radius');
    if (bit.kind === 'ogee') positive(bit.radius2, 'Second radius');
    const span = bit.radius + (bit.kind === 'ogee' ? bit.radius2 : 0);
    if (span > bit.diameter / 2 + 1e-8 || span > bit.height + 1e-8) {
      throw new Error('Profile radii must fit within half the cutter diameter and the cutting height.');
    }
  }
}
export function angleEndpoint(x: number, y: number, angle: number, depth: number): Pair {
  if (![x, y, angle, depth].every(finite) || angle <= 0 || angle >= 90 || depth <= 0) {
    throw new Error('Use a positive depth and an angle between 0 and 90 degrees, measured down from +X.');
  }
  return [x + depth / Math.tan(angle * Math.PI / 180), y + depth];
}
const STEPS = 48;
export function bitWidth(bit: Bit) {
  return ['roundover', 'cove', 'ogee'].includes(bit.kind)
    ? bit.radius + (bit.kind === 'ogee' ? bit.radius2 : 0) : bit.diameter;
}
export function cutterOutline(pass: RouterPass, thickness: number): Ring {
  const b = pass.bit;
  validateBit(b);
  if (![pass.x, pass.y].every(finite)) throw new Error('Router placement must contain valid X and Y numbers.');
  const width = bitWidth(b);
  const bottom: Ring = [];
  for (let i = 0; i <= STEPS; i++) {
    const u = width * i / STEPS;
    let depth = 0;
    if (b.kind === 'corebox') {
      const r = width / 2;
      depth = -r + Math.sqrt(Math.max(0, r * r - (u - r) ** 2));
    } else if (b.kind === 'vgroove') {
      depth = -Math.abs(u - width / 2) / Math.tan(b.angle * Math.PI / 360);
    } else if (b.kind === 'roundover') {
      depth = -Math.sqrt(Math.max(0, b.radius ** 2 - (b.radius - u) ** 2));
    } else if (b.kind === 'cove') {
      depth = -b.radius + Math.sqrt(Math.max(0, b.radius ** 2 - u ** 2));
    } else if (b.kind === 'ogee') {
      const h = b.radius + b.radius2;
      depth = u <= b.radius
        ? -h + b.radius2 + Math.sqrt(Math.max(0, b.radius ** 2 - u ** 2))
        : -h + b.radius2 - Math.sqrt(Math.max(0, b.radius2 ** 2 - (h - u) ** 2));
    }
    bottom.push([pass.x + u, pass.y + depth]);
  }
  let ring: Ring = [[pass.x, pass.y - b.height], ...bottom,
    [pass.x + width, pass.y - b.height]];
  if (pass.mirror) ring = ring.map(([x, y]) => [2 * pass.x + width - x, y]);
  if (pass.face === 'back') ring = ring.map(([x, y]) => [x, thickness - y]);
  return [...ring, ring[0]];
}
export function area(polygons: MultiPolygon): number {
  const ringArea = (ring: Ring) => Math.abs(ring.reduce((sum, p, i) => {
    const q = ring[(i + 1) % ring.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0)) / 2;
  return polygons.reduce((sum, poly) => sum + ringArea(poly[0])
    - poly.slice(1).reduce((s, ring) => s + ringArea(ring), 0), 0);
}
export function buildProfile(d: Design): MultiPolygon {
  positive(d.stockWidth, 'Stock width');
  positive(d.stockThickness, 'Stock thickness');
  positive(d.openingWidth, 'Opening width');
  positive(d.openingHeight, 'Opening height');
  positive(d.imageWidth, 'Image width');
  positive(d.imageHeight, 'Image height');
  if (d.lumber !== undefined) validateLumber(d.lumber);
  if (d.appearance !== undefined) parseWoodAppearance(d.appearance);
  if (!finite(d.imageThickness) || d.imageThickness < 0 || d.imageThickness > 100) {
    throw new Error('Image thickness must be between 0 and 100 inches.');
  }
  if (d.imageAlignment !== 'front' && d.imageAlignment !== 'back') {
    throw new Error('Image alignment must be front or back.');
  }
  if (d.duoFrame) {
    const board = duoBoardLayout(d)!;
    if (d.shadowBox) throw new Error('Duo frames do not use the shadow-box glazing preset.');
    if (d.innerFrames.length !== 1 || d.innerFrames[0].loading?.kind !== 'back-loader') {
      throw new Error('A Duo frame requires exactly one rear-rabbet inner frame in either mount mode.');
    }
    const inner = innerFrameLayouts(d)[0];
    const loading = d.innerFrames[0].loading;
    if (loading?.kind === 'back-loader'
      && artworkStackThickness(d) + d.mats.reduce((sum, mat) => sum + mat.stockThickness, 0) + 0.01 > loading.rabbetDepth + 1e-8) {
      throw new Error('The Duo artwork/mounting/mat stack plus 0.01-inch seating clearance must fit the inner rear rabbet depth.');
    }
    if (d.duoFrame.mount === 'front') {
      if ((d.mounting?.width ?? d.imageWidth) > d.openingWidth
        || (d.mounting?.height ?? d.imageHeight) > d.openingHeight
        || inner.outerWidth >= d.openingWidth || inner.outerHeight >= d.openingHeight) {
        throw new Error('The Duo surface-mounted artwork/boards and inner frame must fit inside the outer front opening.');
      }
    } else {
      if (board.holeWidth >= d.openingWidth || board.holeHeight >= d.openingHeight) {
        throw new Error('Enlarge the outer opening to leave a Duo backboard surround around the hole.');
      }
      if (inner.outerWidth > board.holeWidth + 1e-8 || inner.outerHeight > board.holeHeight + 1e-8) {
        throw new Error('The Duo inner frame is too wide to pass through the backboard hole. Reduce its molding width or increase hole clearance.');
      }
      if (inner.baseZ >= board.backZ - 1e-8) {
        throw new Error('The Duo inner frame must extend behind the backboard and project through its front. Increase inner-frame depth or reduce front projection/backboard thickness.');
      }
    }
  }
  if (d.mounting) {
    if (d.mounting.kind !== 'surface') throw new Error('Unknown artwork mounting style.');
    positive(d.mounting.width, 'Mounting board width');
    positive(d.mounting.height, 'Mounting board height');
    positive(d.mounting.matboardThickness, 'Mounting matboard thickness');
    if (!/^#[0-9a-f]{6}$/i.test(d.mounting.finish)) throw new Error('Invalid mounting matboard color.');
    if (d.mounting.width < d.imageWidth || d.mounting.height < d.imageHeight) {
      throw new Error('The mounting matboard and foamboard must cover the entire paper. Increase mounting board dimensions.');
    }
    const frame = innerFrameLayouts(d).at(-1)?.frame ?? d;
    const opening = frameOpening(d), expansion = frame.loading?.kind === 'back-loader' ? 2 * frame.loading.rabbetWidth : 0;
    if (frame.loading && (d.mounting.width > opening.width + expansion || d.mounting.height > opening.height + expansion)) {
      throw new Error('The surface-mount boards do not fit the frame loading opening. Reduce board dimensions or enlarge the opening.');
    }
  }
  if (d.shadowBox) {
    if (!Object.hasOwn(glazingLabels, d.shadowBox.glazing)) throw new Error('Unknown glazing material.');
    positive(d.shadowBox.glazingThickness, 'Glazing thickness');
    positive(d.shadowBox.clearance, 'Glazing-to-artwork clearance');
    const glazing = glazingLayout(d)!;
    const requiredDepth = d.shadowBox.glazingThickness + d.shadowBox.clearance + artworkStackThickness(d) + 0.01;
    if (d.loading?.kind !== 'back-loader' || d.loading.rabbetDepth < requiredDepth - 1e-8) {
      throw new Error(`Shadow-box rear depth must be at least ${requiredDepth.toFixed(3)} inches for glazing, clearance and the artwork/mounting stack.`);
    }
    if (d.stockThickness <= d.loading.rabbetDepth) {
      throw new Error(`Shadow-box molding thickness must exceed the ${d.loading.rabbetDepth.toFixed(3)}-inch rear depth to leave a front retaining lip.`);
    }
    if (d.mats.length && d.mats.reduce((sum, mat) => sum + mat.stockThickness, 0) + 0.01 > d.shadowBox.clearance) {
      throw new Error('Window mats consume the glazing-to-artwork clearance. Increase shadow-box clearance.');
    }
    if (innerFrameLayouts(d).some(layer => layer.baseZ + layer.frame.stockThickness > glazing.backZ)) {
      throw new Error('An inner frame intersects the glazing. Increase its front setback to fit behind the glazing.');
    }
  }
  const fitted = fitFloaterHeights(d);
  if (fitted.stockThickness !== d.stockThickness
    || fitted.innerFrames.some((frame, index) => frame.stockThickness !== d.innerFrames[index].stockThickness)) {
    throw new Error('Floater upright height must equal artwork/mounting stack thickness plus support thickness plus 1/8 inch.');
  }
  matLayouts(d);
  for (const { frame } of innerFrameLayouts(d)) {
    try {
      buildMoldingProfile(frame.stockWidth, frame.stockThickness, frame.operations, frame.loading);
    } catch (error) {
      throw new Error(`${frame.name}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  return buildMoldingProfile(d.stockWidth, d.stockThickness, d.operations, d.loading);
}
export function innerFrameLayouts(d: Design): InnerFrameLayout[] {
  if (!Array.isArray(d.innerFrames) || d.innerFrames.length > 100) throw new Error('Maximum 100 inner frames.');
  if (d.innerFrames.some(frame => !frame.id || frame.id === 'outer')
    || new Set(d.innerFrames.map(frame => frame.id)).size !== d.innerFrames.length) {
    throw new Error('Inner frames must have unique, nonempty IDs.');
  }
  let width = d.openingWidth + 2 * frontOpeningExpansion(d), height = d.openingHeight + 2 * frontOpeningExpansion(d);
  return d.innerFrames.map(frame => {
    if (!frame.name.trim()) throw new Error('Give each inner frame a name.');
    positive(frame.stockWidth, `${frame.name} molding width`);
    positive(frame.stockThickness, `${frame.name} thickness`);
    if (frame.lumber !== undefined) validateLumber(frame.lumber);
    if (frame.appearance !== undefined) parseWoodAppearance(frame.appearance);
    for (const [value, label] of [[frame.gap, 'gap'], [frame.frontSetback, 'front setback']] as const) {
      if (!finite(value) || value < 0 || value > 100) throw new Error(`${frame.name} ${label} must be between 0 and 100 inches.`);
    }
    const duo = d.duoFrame;
    const rabbet = frame.loading?.kind === 'back-loader' ? frame.loading.rabbetWidth : 0;
    const outerWidth = duo ? d.imageWidth - 2 * rabbet + 2 * frame.stockWidth : width - 2 * frame.gap;
    const outerHeight = duo ? d.imageHeight - 2 * rabbet + 2 * frame.stockWidth : height - 2 * frame.gap;
    const openingWidth = outerWidth - 2 * frame.stockWidth, openingHeight = outerHeight - 2 * frame.stockWidth;
    if (openingWidth <= 0 || openingHeight <= 0) {
      throw new Error(`${frame.name} does not fit. Increase the outer opening or reduce inner molding widths/gaps.`);
    }
    width = openingWidth + 2 * frontOpeningExpansion(frame);
    height = openingHeight + 2 * frontOpeningExpansion(frame);
    return { frame, outerWidth, outerHeight, openingWidth, openingHeight,
      baseZ: duo ? duoBoardLayout(d)!.frontZ + (duo.mount === 'back' ? duo.frontProjection - frame.stockThickness : 0)
        : d.stockThickness - frame.frontSetback - frame.stockThickness };
  });
}
export function frameOpening(d: Design) {
  const last = innerFrameLayouts(d).at(-1);
  const expansion = 2 * frontOpeningExpansion(last?.frame ?? d);
  return { width: (last?.openingWidth ?? d.openingWidth) + expansion,
    height: (last?.openingHeight ?? d.openingHeight) + expansion };
}
export function imageFront(d: Design) {
  if (d.duoFrame?.mount === 'front') return duoBoardLayout(d)!.frontZ + artworkStackThickness(d);
  const glazing = glazingLayout(d);
  if (glazing) return glazing.backZ - d.shadowBox!.clearance;
  const last = innerFrameLayouts(d).at(-1), loading = (last?.frame ?? d).loading;
  if (loading?.kind === 'floater') return (last?.baseZ ?? 0) + loading.supportThickness + artworkStackThickness(d);
  if (loading?.kind === 'back-loader') {
    return (last?.baseZ ?? 0) + loading.rabbetDepth - d.mats.reduce((sum, mat) => sum + mat.stockThickness, 0) - 0.01;
  }
  return d.imageAlignment === 'front' ? d.stockThickness : artworkStackThickness(d);
}
export function matLayouts(d: Design): MatLayout[] {
  if (!Array.isArray(d.mats) || d.mats.length > 2) throw new Error('Choose no mats, a single mat or double mats.');
  validateIds([...d.innerFrames, ...d.mats]);
  if (d.mats.some(mat => mat.id === 'outer')) throw new Error('Invalid mat ID.');
  const lastFrame = innerFrameLayouts(d).at(-1), loading = (lastFrame?.frame ?? d).loading;
  const frontOpening = frameOpening(d);
  const expansion = loading?.kind === 'back-loader' ? 2 * loading.rabbetWidth : 0;
  const opening = { width: frontOpening.width + expansion, height: frontOpening.height + expansion };
  const front = imageFront(d);
  let border = 0;
  return d.mats.map((mat, index) => {
    if (!mat.name.trim()) throw new Error('Give each mat a name.');
    positive(mat.stockWidth, `${mat.name} border width`);
    positive(mat.stockThickness, `${mat.name} thickness`);
    if (mat.bevel && mat.stockWidth <= mat.stockThickness) {
      throw new Error(`${mat.name} border/reveal must be wider than its thickness for a 45-degree bevel.`);
    }
    border += mat.stockWidth;
    const width = opening.width - 2 * border, height = opening.height - 2 * border;
    if (width <= 0 || height <= 0) throw new Error(`${mat.name} does not fit. Increase the outer opening or reduce frame/mat widths.`);
    return { mat, outerWidth: opening.width, outerHeight: opening.height, openingWidth: width, openingHeight: height,
      baseZ: front + 0.01 + d.mats.slice(index + 1).reduce((sum, board) => sum + board.stockThickness, 0) };
  });
}
export function matProfile(layout: MatLayout): MultiPolygon {
  const width = (layout.outerWidth - layout.openingWidth) / 2, thickness = layout.mat.stockThickness;
  return [[[[0, 0], [width - (layout.mat.bevel ? thickness : 0), 0], [width, thickness],
    [0, thickness], [0, 0]]]];
}
export function clearOpening(d: Design) {
  const last = matLayouts(d).at(-1);
  const opening = frameOpening(d);
  return last ? { width: Math.min(last.openingWidth, opening.width),
    height: Math.min(last.openingHeight, opening.height) } : opening;
}
export function buildMoldingProfile(stockWidth: number, stockThickness: number, operations: Operation[], loading?: LoadingStyle): MultiPolygon {
  positive(stockWidth, 'Stock width');
  positive(stockThickness, 'Stock thickness');
  if (operations.length > 100) throw new Error('Maximum 100 operations per frame.');
  const regions = loading ? loadingRegions(stockWidth, stockThickness, loading) : undefined;
  let result = regions?.base ?? rectangle(0, 0, stockWidth, stockThickness);
  for (const op of operations) {
    let ring: Ring;
    if (op.kind === 'router') {
      ring = cutterOutline(op, stockThickness);
    } else {
      if (![op.x1, op.x2, op.y1, op.y2].every(finite) || Math.abs(op.x1 - op.x2) < 1e-8) {
        throw new Error('A straight cut needs finite endpoints with different X positions.');
      }
      const edge = op.remove === 'above' ? -1000 : 1000;
      ring = [[op.x1, edge], [op.x1, op.y1], [op.x2, op.y2], [op.x2, edge], [op.x1, edge]];
    }
    const next = polygonClipping.difference(result, [ring]);
    if (area(result) - area(next) < 1e-8) throw new Error(`Operation ${operations.indexOf(op) + 1} does not remove any wood.`);
    if (next.length !== 1 || area(next) < 1e-5) {
      throw new Error(`Operation ${operations.indexOf(op) + 1} removes all the wood or splits the molding apart.`);
    }
    result = next;
  }
  if (regions && area(polygonClipping.difference(regions.protected, result)) > 1e-10) {
    throw new Error('Machining removes required support, glue-contact wood, outside cover, or the back-loader retaining lip.');
  }
  return result;
}
export function initialDesign(): Design {
  const kinds = Object.keys(bitLabels) as BitKind[];
  return {
    version: 1, stockWidth: 2, stockThickness: 0.75, openingWidth: 10, openingHeight: 8,
    imageWidth: 10, imageHeight: 8, imageThickness: 0, imageAlignment: 'back', finish: '#906044', operations: [], innerFrames: [], mats: [],
    bits: kinds.map((kind) => ({
      id: crypto.randomUUID(), name: bitLabels[kind], kind,
      diameter: kind === 'ogee' ? 1 : 0.5, height: 0.75,
      radius: 0.25, radius2: 0.25, angle: 90,
    })),
  };
}
export function operationLabel(op: Operation) {
  if (op.kind === 'router') return `${op.bit.name} at X ${op.x}, tip Y ${op.y} (${op.face}${op.mirror ? ', mirrored' : ''})`;
  const angle = Math.atan2(op.y2 - op.y1, op.x2 - op.x1) * 180 / Math.PI;
  return `Straight ${angle.toFixed(1)} deg: (${op.x1}, ${op.y1}) to (${op.x2.toFixed(3)}, ${op.y2.toFixed(3)}), remove ${op.remove}`;
}
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function numberField(obj: Record<string, unknown>, key: string) {
  if (typeof obj[key] !== 'number' || !finite(obj[key])) throw new Error(`Invalid numeric field: ${key}.`);
  return obj[key];
}
function stringField(obj: Record<string, unknown>, key: string) {
  if (typeof obj[key] !== 'string' || obj[key].length > 500) throw new Error(`Invalid text field: ${key}.`);
  return obj[key];
}
function parseBit(v: unknown): Bit {
  if (!isRecord(v)) throw new Error('Invalid bit definition.');
  const kind = stringField(v, 'kind');
  if (!Object.hasOwn(bitLabels, kind)) throw new Error('Unknown bit kind.');
  const b: Bit = { id: stringField(v, 'id'), name: stringField(v, 'name'), kind: kind as BitKind,
    diameter: numberField(v, 'diameter'), height: numberField(v, 'height'),
    radius: numberField(v, 'radius'), radius2: numberField(v, 'radius2'), angle: numberField(v, 'angle') };
  validateBit(b);
  return b;
}
function parseFinish(v: Record<string, unknown>) {
  const finish = stringField(v, 'finish');
  if (!/^#[0-9a-f]{6}$/i.test(finish)) throw new Error('Invalid finish color.');
  return finish.toLowerCase();
}
function parseLumber(value: unknown): LumberDimensions {
  if (!isRecord(value)) throw new Error('Invalid lumber dimensions.');
  const lumber = { width: numberField(value, 'width'), thickness: numberField(value, 'thickness'),
    ...(Object.hasOwn(value, 'kerf') ? { kerf: numberField(value, 'kerf') } : {}) };
  validateLumber(lumber);
  return lumber;
}
function parseLoading(value: unknown): LoadingStyle {
  if (!isRecord(value)) throw new Error('Invalid frame loading style.');
  if (value.kind === 'floater') {
    const joint = value.joint;
    if (Object.hasOwn(value, 'joint') && joint !== 'butt' && joint !== 'recessed') throw new Error('Invalid floater joint.');
    if (Object.hasOwn(value, 'fitArt') && typeof value.fitArt !== 'boolean') throw new Error('Invalid floater height setting.');
    return { kind: 'floater', supportProjection: numberField(value, 'supportProjection'),
      supportThickness: numberField(value, 'supportThickness'), glueOverlap: numberField(value, 'glueOverlap'),
      ...(joint === 'butt' || joint === 'recessed' ? { joint } : {}),
      ...(typeof value.fitArt === 'boolean' ? { fitArt: value.fitArt } : {}) };
  }
  if (value.kind === 'back-loader') return { kind: 'back-loader', rabbetWidth: numberField(value, 'rabbetWidth'),
    rabbetDepth: numberField(value, 'rabbetDepth') };
  throw new Error('Unknown frame loading style.');
}
function parseShadowBox(value: unknown): ShadowBox {
  if (!isRecord(value)) throw new Error('Invalid shadow-box settings.');
  const glazing = stringField(value, 'glazing');
  if (!Object.hasOwn(glazingLabels, glazing)) throw new Error('Unknown glazing material.');
  return { glazing: glazing as GlazingKind, glazingThickness: numberField(value, 'glazingThickness'),
    clearance: numberField(value, 'clearance') };
}
function parseMounting(value: unknown): SurfaceMount {
  if (!isRecord(value) || value.kind !== 'surface') throw new Error('Invalid artwork mounting style.');
  return { kind: 'surface', width: numberField(value, 'width'), height: numberField(value, 'height'),
    matboardThickness: numberField(value, 'matboardThickness'), finish: parseFinish(value) };
}
function parseDuoFrame(value: unknown): DuoFrame {
  if (!isRecord(value) || (value.mount !== 'front' && value.mount !== 'back')) throw new Error('Invalid Duo-frame mount.');
  return { mount: value.mount, boardThickness: numberField(value, 'boardThickness'),
    holeClearance: numberField(value, 'holeClearance'), frontProjection: numberField(value, 'frontProjection'),
    finish: parseFinish(value) };
}
function parseOperations(v: unknown): Operation[] {
  if (!Array.isArray(v) || v.length > 100) throw new Error('Maximum 100 operations per frame.');
  const operations: Operation[] = v.map((entry: unknown) => {
    if (!isRecord(entry)) throw new Error('Invalid operation.');
    const id = stringField(entry, 'id');
    if (entry.kind === 'line' && ['above', 'below'].includes(String(entry.remove))) {
      return { id, kind: 'line', x1: numberField(entry, 'x1'), y1: numberField(entry, 'y1'),
        x2: numberField(entry, 'x2'), y2: numberField(entry, 'y2'), remove: entry.remove as 'above' | 'below' };
    }
    if (entry.kind === 'router' && typeof entry.mirror === 'boolean' && ['top', 'back'].includes(String(entry.face))) {
      return { id, kind: 'router', bit: parseBit(entry.bit), x: numberField(entry, 'x'), y: numberField(entry, 'y'),
        mirror: entry.mirror, face: entry.face as 'top' | 'back' };
    }
    throw new Error('Unknown operation type.');
  });
  validateIds(operations);
  return operations;
}
function validateIds(items: { id: string }[]) {
  if (items.some(item => !item.id) || new Set(items.map(item => item.id)).size !== items.length) {
    throw new Error('Bits, frames and operations must have unique, nonempty IDs.');
  }
}
function parseInnerFrames(v: unknown): InnerFrame[] {
  if (!Array.isArray(v) || v.length > 100) throw new Error('Invalid inner frames (maximum 100).');
  return v.map(entry => {
    if (!isRecord(entry)) throw new Error('Invalid inner frame.');
    return { id: stringField(entry, 'id'), name: stringField(entry, 'name'),
      stockWidth: numberField(entry, 'stockWidth'), stockThickness: numberField(entry, 'stockThickness'),
      gap: numberField(entry, 'gap'), frontSetback: numberField(entry, 'frontSetback'),
      finish: parseFinish(entry), operations: parseOperations(entry.operations),
      ...(Object.hasOwn(entry, 'lumber') ? { lumber: parseLumber(entry.lumber) } : {}),
      ...(Object.hasOwn(entry, 'loading') ? { loading: parseLoading(entry.loading) } : {}),
      ...(Object.hasOwn(entry, 'appearance') ? { appearance: parseWoodAppearance(entry.appearance) } : {}) };
  });
}
function parseMats(v: unknown): MatBoard[] {
  if (!Array.isArray(v) || v.length > 2) throw new Error('Invalid mat boards (maximum two).');
  return v.map(entry => {
    if (!isRecord(entry) || typeof entry.bevel !== 'boolean') throw new Error('Invalid mat board.');
    return { id: stringField(entry, 'id'), name: stringField(entry, 'name'), stockWidth: numberField(entry, 'stockWidth'),
      stockThickness: numberField(entry, 'stockThickness'), finish: parseFinish(entry), bevel: entry.bevel };
  });
}
export function parseDesign(v: unknown): Design {
  if (!isRecord(v) || v.version !== 1 || !Array.isArray(v.bits)
    || v.bits.length > 100) throw new Error('Not a supported frame design (maximum 100 bits/passes).');
  const imageAlignment = Object.hasOwn(v, 'imageAlignment') ? stringField(v, 'imageAlignment') : 'back';
  if (imageAlignment !== 'front' && imageAlignment !== 'back') throw new Error('Invalid image alignment.');
  const result: Design = { version: 1, stockWidth: numberField(v, 'stockWidth'),
    stockThickness: numberField(v, 'stockThickness'), openingWidth: numberField(v, 'openingWidth'),
    openingHeight: numberField(v, 'openingHeight'),
    imageWidth: Object.hasOwn(v, 'imageWidth') ? numberField(v, 'imageWidth') : numberField(v, 'openingWidth'),
    imageHeight: Object.hasOwn(v, 'imageHeight') ? numberField(v, 'imageHeight') : numberField(v, 'openingHeight'),
    imageThickness: Object.hasOwn(v, 'imageThickness') ? numberField(v, 'imageThickness') : 0,
    imageAlignment,
    finish: parseFinish(v), bits: v.bits.map(parseBit), operations: parseOperations(v.operations),
    innerFrames: Object.hasOwn(v, 'innerFrames') ? parseInnerFrames(v.innerFrames) : [],
    mats: Object.hasOwn(v, 'mats') ? parseMats(v.mats) : [],
    ...(Object.hasOwn(v, 'lumber') ? { lumber: parseLumber(v.lumber) } : {}),
    ...(Object.hasOwn(v, 'loading') ? { loading: parseLoading(v.loading) } : {}),
    ...(Object.hasOwn(v, 'shadowBox') ? { shadowBox: parseShadowBox(v.shadowBox) } : {}),
    ...(Object.hasOwn(v, 'mounting') ? { mounting: parseMounting(v.mounting) } : {}),
    ...(Object.hasOwn(v, 'duoFrame') ? { duoFrame: parseDuoFrame(v.duoFrame) } : {}),
    ...(Object.hasOwn(v, 'appearance') ? { appearance: parseWoodAppearance(v.appearance) } : {}) };
  if (!result.bits.length) throw new Error('A design must contain at least one router bit.');
  validateIds(result.bits);
  buildProfile(result);
  return result;
}
