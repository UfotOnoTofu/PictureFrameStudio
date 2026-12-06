import { describe, expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three';
import { angleEndpoint, area, bitWidth, buildMoldingProfile, buildProfile, clearOpening, cutterOutline, frameOpening,
  artworkStackThickness, duoBoardLayout, fitFloaterHeights, glazingLayout, imageFront, initialDesign, innerFrameLayouts, matLayouts, moldingPieces, parseDesign, validateBit } from './profile';
import type { Bit, BitKind, Design, GlazingKind, InnerFrame, LoadingStyle, MatBoard, RouterPass, StraightCut } from './profile';
import { artworkGeometry, backingGeometry, duoBoardGeometry, glazingGeometry, glazingMaterial, matRailGeometry, mountingGeometries, pictureGeometry, railGeometry, resizePreviewProjection } from './scene';
import { frameRailLengths, lumberCutaway, pieceRailLengths, rotateCutaway, sharedLumberCutaway } from './lumber';

function bit(kind: BitKind, extra: Partial<Bit> = {}): Bit {
  return { id: 'b', name: 'Test bit', kind, diameter: 0.5, height: 0.75,
    radius: 0.25, radius2: 0.25, angle: 90, ...extra };
}
function pass(kind: BitKind, extra: Partial<RouterPass> = {}): RouterPass {
  return { id: 'op', kind: 'router', bit: bit(kind), x: 0, y: 0.25,
    face: 'top', mirror: false, ...extra };
}
describe('Dimensioned machining', () => {
  it('keeps projected artwork size and centered picking stable when the preview height changes', () => {
    const camera = new PerspectiveCamera(35, 1, 0.1, 2000);
    camera.position.set(0, 0, 20);
    camera.updateMatrixWorld();
    const screenWidth = (height: number) => {
      resizePreviewProjection(camera, 800, height, 560);
      return (new Vector3(1, 0, 0).project(camera).x - new Vector3(-1, 0, 0).project(camera).x) * 400;
    };
    const original = screenWidth(560);
    expect(screenWidth(300)).toBeCloseTo(original);
    expect(screenWidth(700)).toBeCloseTo(original);
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(0, 0), camera);
    expect(ray.ray.direction.x).toBeCloseTo(0);
    expect(ray.ray.direction.y).toBeCloseTo(0);
    camera.position.z = 10;
    camera.updateMatrixWorld();
    expect(screenWidth(300)).toBeGreaterThan(original);
  });
  it('calculates a real 45 degree endpoint from vertical depth', () => {
    const [x, y] = angleEndpoint(0.25, 0, 45, 0.75);
    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(0.75);
    expect(() => angleEndpoint(0, 0, 0, 0.5)).toThrow('angle');
  });
  it('removes only the specified segment span and respects the removal side', () => {
    const d = initialDesign();
    const op: StraightCut = { id: 'cut', kind: 'line', x1: 0, y1: 0,
      x2: 0.5, y2: 0.5, remove: 'above' };
    d.operations = [op];
    expect(area(buildProfile(d))).toBeCloseTo(1.5 - 0.125);
    d.operations = [{ ...op, y1: 0.5, y2: 0.5, remove: 'below' }];
    expect(area(buildProfile(d))).toBeCloseTo(1.5 - 0.125);
  });
  it('uses straight diameter and exact tip placement for a rabbet', () => {
    const d = initialDesign();
    d.operations = [pass('straight')];
    expect(area(buildProfile(d))).toBeCloseTo(1.5 - 0.5 * 0.25);
    d.operations = [pass('straight', { face: 'back' })];
    expect(area(buildProfile(d))).toBeCloseTo(1.5 - 0.5 * 0.25);
  });
  it('uses radius and included angle to form core-box and V cuts', () => {
    const d = initialDesign();
    d.operations = [pass('corebox')];
    expect(area(buildProfile(d))).toBeCloseTo(1.5 - Math.PI * 0.25 ** 2 / 2, 3);
    d.operations = [pass('vgroove')];
    expect(area(buildProfile(d))).toBeCloseTo(1.5 - 0.5 * 0.5 * 0.25, 5);
  });
  it('forms opposite circular edge curvatures and a two-radius ogee', () => {
    const d = initialDesign();
    d.operations = [pass('roundover')];
    const rounded = area(buildProfile(d));
    d.operations = [pass('cove')];
    const coved = area(buildProfile(d));
    expect(rounded).not.toBeCloseTo(coved, 3);
    expect(3 - rounded - coved).toBeCloseTo(0.25 ** 2, 4);
    const ogee = pass('ogee', { bit: bit('ogee', { diameter: 1, radius: 0.125, radius2: 0.25 }), y: 0.375 });
    expect(bitWidth(ogee.bit)).toBeCloseTo(0.375);
    const ring = cutterOutline(ogee, d.stockThickness);
    expect(Math.max(...ring.map(p => p[1]))).toBeCloseTo(0.375);
    d.operations = [ogee];
    expect(area(buildProfile(d))).toBeLessThan(1.5);
    d.operations = [{ ...ogee, mirror: true }];
    expect(area(buildProfile(d))).toBeCloseTo(area(buildProfile({ ...d, operations: [ogee] })), 6);
  });
  it('rejects unusable dimensions, miss/no-op passes and severed stock', () => {
    expect(() => validateBit(bit('ogee', { diameter: 0.5 }))).toThrow('radii');
    expect(() => validateBit(bit('vgroove', { height: 0.1 }))).toThrow('short');
    const d = initialDesign();
    expect(() => buildProfile({ ...d, stockWidth: Number.NaN })).toThrow('width');
    expect(() => buildProfile({ ...d, operations: [pass('straight', { x: 3 })] })).toThrow('does not remove');
    expect(() => buildProfile({ ...d, operations: [pass('straight', { x: 0.5, y: 0.75 })] })).toThrow('splits');
  });
  it('round-trips cutter snapshots and rejects malformed projects before using them', () => {
    const d = initialDesign();
    const savedBit = { ...d.bits[0] };
    d.operations = [pass('straight', { bit: savedBit })];
    d.bits[0].diameter = 1;
    const restored = parseDesign(JSON.parse(JSON.stringify(d)));
    const op = restored.operations[0];
    expect(op.kind === 'router' && op.bit.diameter).toBe(0.5);
    expect(restored.bits[0].diameter).toBe(1);
    expect(() => parseDesign({ ...d, finish: 'not-a-color' })).toThrow('finish');
    expect(() => parseDesign({ ...d, bits: [] })).toThrow('at least one');
    expect(() => parseDesign({ ...d, openingWidth: '10' })).toThrow('numeric');
  });
});
describe('Assembled frame', () => {
  describe('Duo / frame in frame', () => {
    function duo(mount: 'front' | 'back'): Design {
      return { ...initialDesign(), stockWidth: 0.75, openingWidth: 9.5, openingHeight: 11.5,
        imageWidth: 5, imageHeight: 7, imageThickness: 0.0625,
        loading: { kind: 'back-loader', rabbetWidth: 0.25, rabbetDepth: 0.375 },
        duoFrame: { mount, boardThickness: 0.25, holeClearance: 0.25, frontProjection: 0.125, finish: '#ffffff' },
        innerFrames: [{
          id: 'duo-inner', name: 'Duo inner frame', stockWidth: 0.5, stockThickness: 0.75,
          gap: 0, frontSetback: 0, finish: '#ffffff', operations: [],
          loading: { kind: 'back-loader', rabbetWidth: 0.25, rabbetDepth: 0.375 },
        }] };
    }
    it('surface-mounts 5 by 7 artwork and an inner frame on a solid board, without a central hole', () => {
      const d = duo('front');
      buildProfile(d);
      const board = duoBoardLayout(d)!;
      expect(board.holeWidth).toBe(0);
      expect(board.holeHeight).toBe(0);
      expect(imageFront(d) - d.imageThickness).toBeCloseTo(board.frontZ);
      expect(innerFrameLayouts(d)[0].baseZ).toBeCloseTo(board.frontZ);
      const picture = artworkGeometry(d);
      expect(picture.boundingBox!.max.x - picture.boundingBox!.min.x).toBeCloseTo(4.5);
      expect(picture.boundingBox!.max.y - picture.boundingBox!.min.y).toBeCloseTo(6.5);
      expect([d.imageWidth, d.imageHeight]).toEqual([5, 7]);
      const geometry = duoBoardGeometry(d)!;
      const material = new MeshBasicMaterial();
      const mesh = new Mesh(geometry, material);
      mesh.updateMatrixWorld(true);
      expect(new Raycaster(new Vector3(0, 0, 10), new Vector3(0, 0, -1)).intersectObject(mesh).length).toBeGreaterThan(0);
      expect(geometry.boundingBox!.max.z - geometry.boundingBox!.min.z).toBeCloseTo(0.25);
      picture.dispose(); geometry.dispose(); material.dispose();
    });
    it('cuts a real 5.5 by 7.5 board hole and passes a rear-loading inner frame through it', () => {
      const d = duo('back');
      buildProfile(d);
      const board = duoBoardLayout(d)!, inner = innerFrameLayouts(d)[0];
      expect([board.holeWidth, board.holeHeight]).toEqual([5.5, 7.5]);
      expect(clearOpening(d)).toEqual({ width: 4.5, height: 6.5 });
      expect([inner.outerWidth, inner.outerHeight]).toEqual([5.5, 7.5]);
      expect(inner.baseZ).toBeLessThan(board.backZ);
      expect(inner.baseZ + inner.frame.stockThickness - board.frontZ).toBeCloseTo(0.125);
      const geometry = duoBoardGeometry(d)!;
      const material = new MeshBasicMaterial(), mesh = new Mesh(geometry, material);
      mesh.updateMatrixWorld(true);
      const ray = (x: number) => new Raycaster(new Vector3(x, 0, 10), new Vector3(0, 0, -1)).intersectObject(mesh);
      expect(ray(0)).toHaveLength(0);
      expect(ray(2.74)).toHaveLength(0);
      expect(ray(2.76).length).toBeGreaterThan(0);
      const picture = artworkGeometry(d);
      expect(picture.boundingBox!.max.x - picture.boundingBox!.min.x).toBeCloseTo(4.5);
      expect(picture.boundingBox!.max.y - picture.boundingBox!.min.y).toBeCloseTo(6.5);
      expect(picture.getAttribute('uv').getX(0)).toBeCloseTo(0.05);
      expect(frameRailLengths(d, 'duo-inner')[0]).toEqual({ leg: 'Top', longPoint: 5.5, shortPoint: 4.5 });
      geometry.dispose(); material.dispose(); picture.dispose();
    });
    it('recalculates both windows with artwork/rabbet edits and persists each mode without changing legacy designs', () => {
      const d = duo('back');
      d.imageWidth = 7; d.imageHeight = 5;
      d.duoFrame!.holeClearance = 0.375;
      d.innerFrames[0].loading = { kind: 'back-loader', rabbetWidth: 0.125, rabbetDepth: 0.375 };
      expect(clearOpening(d)).toEqual({ width: 6.75, height: 4.75 });
      expect([duoBoardLayout(d)!.holeWidth, duoBoardLayout(d)!.holeHeight]).toEqual([7.75, 5.75]);
      expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
      const front = duo('front');
      expect(parseDesign(JSON.parse(JSON.stringify(front)))).toEqual(front);
      expect(parseDesign(initialDesign()).duoFrame).toBeUndefined();
    });
    it('adjusts inner and outer wood heights independently of the through-board front projection', () => {
      const d = duo('back');
      d.stockThickness = 1.25;
      d.innerFrames[0].stockThickness = 1;
      d.duoFrame!.frontProjection = 0.25;
      buildProfile(d);
      const board = duoBoardLayout(d)!, inner = innerFrameLayouts(d)[0];
      const outerRail = railGeometry(buildProfile(d), d, 0);
      const innerRail = railGeometry(buildMoldingProfile(inner.frame.stockWidth, inner.frame.stockThickness,
        inner.frame.operations, inner.frame.loading), { ...inner.frame, openingWidth: inner.openingWidth,
        openingHeight: inner.openingHeight }, 0, inner.baseZ);
      outerRail.computeBoundingBox(); innerRail.computeBoundingBox();
      expect(outerRail.boundingBox!.max.z - outerRail.boundingBox!.min.z).toBeCloseTo(1.25);
      expect(innerRail.boundingBox!.max.z - innerRail.boundingBox!.min.z).toBeCloseTo(1);
      expect(innerRail.boundingBox!.max.z - board.frontZ).toBeCloseTo(0.25);
      expect(innerRail.boundingBox!.min.z).toBeLessThan(board.backZ);
      expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
      const front: Design = { ...d, duoFrame: { ...d.duoFrame!, mount: 'front' } };
      buildProfile(front);
      const frontInner = innerFrameLayouts(front)[0];
      expect(frontInner.baseZ).toBeCloseTo(board.frontZ);
      expect(frontInner.baseZ + frontInner.frame.stockThickness - board.frontZ).toBeCloseTo(1);
      expect(front.stockThickness).toBe(1.25);
      outerRail.dispose(); innerRail.dispose();
    });
    it('rejects an obstructed or impossible assembly rather than clipping or replacing invalid settings', () => {
      const d = duo('back');
      expect(() => buildProfile({ ...d, duoFrame: { ...d.duoFrame!, boardThickness: 0.5 } })).toThrow('backboard thickness');
      expect(() => buildProfile({ ...d, openingWidth: 5.5 })).toThrow('surround');
      expect(() => buildProfile({ ...d, innerFrames: [{ ...d.innerFrames[0], stockWidth: 0.75 }] })).toThrow('pass through');
      expect(() => buildProfile({ ...d, duoFrame: { ...d.duoFrame!, frontProjection: 0.5 } })).toThrow('extend behind');
      expect(() => buildProfile({ ...d, imageThickness: 0.5 })).toThrow('inner rear rabbet');
      expect(() => buildProfile({ ...duo('front'), innerFrames: [] })).toThrow('exactly one');
      expect(() => parseDesign({ ...d, duoFrame: { ...d.duoFrame, mount: 'side' } })).toThrow('mount');
      expect(() => parseDesign({ ...d, duoFrame: { ...d.duoFrame, holeClearance: '0.25' } })).toThrow('numeric');
    });
  });
  it('keeps an 8-inch picture independent of an 8.5-inch opening with quarter-inch reveals', () => {
    const d = { ...initialDesign(), openingWidth: 8.5, openingHeight: 8.5,
      imageWidth: 8, imageHeight: 8, imageThickness: 0.75 };
    const picture = pictureGeometry(d), backing = backingGeometry(d);
    expect(picture.boundingBox!.min.x).toBeCloseTo(-4);
    expect(picture.boundingBox!.max.y).toBeCloseTo(4);
    expect(backing.boundingBox!.max.x - picture.boundingBox!.max.x).toBeCloseTo(0.25);
    expect(picture.boundingBox!.min.x - backing.boundingBox!.min.x).toBeCloseTo(0.25);
    expect(backing.boundingBox!.max.y - picture.boundingBox!.max.y).toBeCloseTo(0.25);
    expect(picture.boundingBox!.min.y - backing.boundingBox!.min.y).toBeCloseTo(0.25);
    expect(backing.boundingBox!.max.z).toBeLessThan(picture.boundingBox!.min.z);
    const restored = parseDesign(JSON.parse(JSON.stringify(d)));
    expect(restored.imageWidth).toBe(8);
    expect(restored.openingWidth).toBe(8.5);
    const { imageWidth, imageHeight, ...legacy } = d;
    expect(parseDesign(legacy).imageWidth).toBe(8.5);
    expect(parseDesign(legacy).imageHeight).toBe(8.5);
    expect(() => buildProfile({ ...d, imageWidth: 0 })).toThrow('Image width');
    expect(() => parseDesign({ ...d, imageHeight: '8' })).toThrow('numeric');
    picture.dispose();
    backing.dispose();
  });
  const inner = (id: string, overrides: Partial<InnerFrame> = {}): InnerFrame => ({
    id, name: id, stockWidth: 0.5, stockThickness: 0.375, gap: 0.125,
    frontSetback: 0.25, finish: '#123456', operations: [], ...overrides,
  });
  const mat = (id: string, overrides: Partial<MatBoard> = {}): MatBoard => ({
    id, name: id, stockWidth: 1, stockThickness: 0.0625, finish: '#fedcba', bevel: true, ...overrides,
  });
  describe('Loading construction and glued components', () => {
    const floater: LoadingStyle = { kind: 'floater', supportProjection: 0.75, supportThickness: 0.25, glueOverlap: 0.25 };
    it('rotates the cross-piece cutting cross-section without changing its physical miter dimensions', () => {
      const d = { ...initialDesign(), loading: { ...floater, joint: 'butt' as const } };
      const cross = moldingPieces(d, buildProfile(d))[1], rotated = rotateCutaway(cross);
      const lumber = { width: 0.25, thickness: 0.75 };
      expect(lumberCutaway(lumber, cross, cross.profile).fits).toBe(false);
      expect(lumberCutaway(lumber, rotated, rotated.profile)).toMatchObject({ fits: true, widthTrim: 0, backTrim: 0, removedArea: 0 });
      expect(area(rotated.profile)).toBeCloseTo(area(cross.profile));
      expect(pieceRailLengths(d, 'outer', cross)[0]).toEqual({ leg: 'Top', longPoint: 11.5, shortPoint: 10, startingBlank: 14 });
    });
    it('cuts two complementary pieces with the required lap and complete support-corner lengths', () => {
      const d = { ...initialDesign(), stockWidth: 1.25, stockThickness: 1.5, loading: floater,
        imageWidth: 11, imageHeight: 9, imageThickness: 1.25, lumber: { width: 1, thickness: 1.5 } };
      const profile = buildProfile(d), [upright, support] = moldingPieces(d, profile);
      expect(area(profile)).toBeCloseTo(0.9375);
      expect(area(upright.profile)).toBeCloseTo(0.6875);
      expect(area(support.profile)).toBeCloseTo(0.25);
      expect(area(upright.profile) + area(support.profile)).toBeCloseTo(area(profile));
      expect(support.stockWidth).toBe(1);
      expect(lumberCutaway(d.lumber, d, profile).fits).toBe(false);
      expect(lumberCutaway(d.lumber, upright, upright.profile).fits).toBe(true);
      expect(lumberCutaway(d.lumber, support, support.profile).fits).toBe(true);
      expect(pieceRailLengths(d, 'outer', upright)[0]).toEqual({ leg: 'Top', longPoint: 12.5, shortPoint: 11.5, startingBlank: 12.5 });
      expect(pieceRailLengths(d, 'outer', support)).toEqual([
        { leg: 'Top', longPoint: 12, shortPoint: 10, startingBlank: 12.5 }, { leg: 'Bottom', longPoint: 12, shortPoint: 10, startingBlank: 12.5 },
        { leg: 'Left', longPoint: 10, shortPoint: 8, startingBlank: 10.5 }, { leg: 'Right', longPoint: 10, shortPoint: 8, startingBlank: 10.5 },
      ]);
      const assembledSupport = support.profile.map(polygon => polygon.map(ring =>
        ring.map(([x, y]): [number, number] => [x + support.offsetX, y + support.offsetY])));
      const geometry = railGeometry(assembledSupport, d, 0);
      geometry.computeBoundingBox();
      expect(geometry.boundingBox!.max.x - geometry.boundingBox!.min.x).toBeCloseTo(12);
      const picture = pictureGeometry(d);
      expect(picture.boundingBox!.min.z).toBeCloseTo(0.25);
      expect(clearOpening(d)).toEqual({ width: 11.5, height: 9.5 });
      picture.dispose();
      geometry.dispose();
    });
    it('enforces exact floater minima and preserves glue-contact, support and outside-cover wood during machining', () => {
      const d = { ...initialDesign(), stockWidth: 1.25, stockThickness: 1.5, loading: floater };
      for (const change of [{ supportProjection: 0.74999 }, { supportThickness: 0.24999 }, { glueOverlap: 0.24999 }]) {
        expect(() => buildProfile({ ...d, loading: { ...floater, ...change } })).toThrow('at least');
      }
      expect(() => buildProfile({ ...d, stockWidth: 1.24999 })).toThrow('outside wood');
      expect(() => buildProfile({ ...d, stockThickness: 0.25 })).toThrow('greater than support');
      const bevel: StraightCut = { id: 'bevel', kind: 'line', x1: 0, y1: 0, x2: 0.125, y2: 0.125, remove: 'above' };
      expect(area(buildProfile({ ...d, operations: [bevel] }))).toBeCloseTo(area(buildProfile(d)) - 0.125 ** 2 / 2);
      for (const cut of [
        { ...bevel, x1: 0.25, x2: 0.5, y1: 1.25, y2: 1.25 },
        { ...bevel, x1: 0.5, x2: 1.25, y1: 1.4, y2: 1.4, remove: 'below' as const },
        { ...bevel, x1: 0, x2: 0.25, y1: 1.25, y2: 1.25, remove: 'below' as const },
      ]) expect(() => buildProfile({ ...d, operations: [cut] })).toThrow('required');
    });
    it('butts a support against thin unnotched walls and trims only floater heights to art plus support plus 1/8 inch', () => {
      for (const wall of [0.125, 0.25, 0.5]) {
        const d = fitFloaterHeights({ ...initialDesign(), stockWidth: wall + 0.75, imageThickness: 1,
          loading: { ...floater, joint: 'butt', fitArt: true },
          innerFrames: [inner('regular', { stockThickness: 0.625 })] });
        const profile = buildProfile(d), [upright, support] = moldingPieces(d, profile);
        expect(d.stockThickness).toBe(1.375);
        expect(d.innerFrames[0].stockThickness).toBe(0.625);
        expect(area(upright.profile)).toBeCloseTo(wall * 1.375);
        expect(support.stockWidth).toBe(0.75);
        expect(support.offsetX).toBe(wall);
        expect(pieceRailLengths(d, 'outer', support)[0].longPoint)
          .toBeCloseTo(pieceRailLengths(d, 'outer', upright)[0].shortPoint);
        const uprightLegs = pieceRailLengths(d, 'outer', upright), supportLegs = pieceRailLengths(d, 'outer', support);
        for (let i = 0; i < uprightLegs.length; i++) {
          expect(uprightLegs[i].longPoint - supportLegs[i].longPoint).toBeCloseTo(2 * wall);
          expect(supportLegs[i].startingBlank).toBe(uprightLegs[i].startingBlank);
          expect(supportLegs[i].startingBlank).toBe(uprightLegs[i].longPoint);
        }
        const single = { ...d, innerFrames: [] };
        expect(single.stockThickness - imageFront(single)).toBeCloseTo(0.125);
        const thicker = fitFloaterHeights({ ...single, imageThickness: 1.25 });
        expect(thicker.stockThickness).toBe(1.625);
        const changedBoard = fitFloaterHeights({ ...single, loading: { ...floater, joint: 'butt', fitArt: true, supportThickness: 0.375 } });
        expect(changedBoard.stockThickness).toBe(1.5);
        expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
        expect(() => buildProfile({ ...single, operations: [
          { id: 'joint', kind: 'line', x1: wall - 0.0001, x2: wall, y1: 1.25, y2: 1.25, remove: 'below' },
        ] })).toThrow('required');
      }
      const regular = { ...initialDesign(), loading: { kind: 'back-loader' as const, rabbetWidth: 0.25, rabbetDepth: 0.25 } };
      expect(fitFloaterHeights({ ...regular, imageThickness: 2 }).stockThickness).toBe(regular.stockThickness);
      expect(() => parseDesign({ ...initialDesign(), loading: { ...floater, joint: 'unknown' } })).toThrow('joint');
    });
    it('seats back-loaded artwork and mats in the rear recess and crops covered edges without stretching', () => {
      const loading: LoadingStyle = { kind: 'back-loader', rabbetWidth: 0.375, rabbetDepth: 0.375 };
      const d = { ...initialDesign(), loading, imageWidth: 10.5, imageHeight: 8.5, imageThickness: 0.125 };
      expect(area(buildProfile(d))).toBeCloseTo(1.5 - 0.375 ** 2);
      expect(imageFront(d)).toBeCloseTo(0.365);
      const image = artworkGeometry(d);
      expect(image.boundingBox!.max.x).toBeCloseTo(5);
      expect(Math.min(...Array.from(image.getAttribute('uv').array).filter((_, i) => i % 2 === 0)))
        .toBeCloseTo(0.5 - 5 / 10.5);
      const stack = { ...d, mats: [mat('board', { stockWidth: 0.5, stockThickness: 0.125 })] };
      const layout = matLayouts(stack)[0];
      expect(layout.outerWidth).toBe(10.75);
      expect(layout.baseZ + layout.mat.stockThickness).toBeCloseTo(loading.rabbetDepth);
      expect(clearOpening(stack)).toEqual({ width: 9.75, height: 7.75 });
      expect(clearOpening({ ...d, mats: [mat('narrow', { stockWidth: 0.125 })] })).toEqual({ width: 10, height: 8 });
      expect(() => buildProfile({ ...d, loading: { ...loading, rabbetDepth: 0.75 } })).toThrow('retaining lip');
      expect(() => buildProfile({ ...d, operations: [
        { id: 'lip', kind: 'line', x1: 1.625, x2: 2, y1: 0.05, y2: 0.05, remove: 'above' },
      ] })).toThrow('retaining lip');
      image.dispose();
    });
    it('round-trips independent loading styles and keeps legacy profiles unchanged', () => {
      const d = { ...initialDesign(), loading: floater,
        innerFrames: [inner('back', { loading: { kind: 'back-loader', rabbetWidth: 0.125, rabbetDepth: 0.125 } })] };
      const restored = parseDesign(JSON.parse(JSON.stringify(d)));
      expect(restored).toEqual(d);
      const layout = innerFrameLayouts(restored)[0];
      expect(layout.outerWidth).toBe(11.25);
      expect(layout.openingWidth).toBe(10.25);
      const legacy = { ...d, loading: undefined, innerFrames: [inner('plain')] };
      const parsedLegacy = parseDesign(JSON.parse(JSON.stringify(legacy)));
      expect(area(buildProfile(parsedLegacy))).toBe(1.5);
      expect(innerFrameLayouts(parsedLegacy)[0].outerWidth).toBe(9.75);
      expect(() => parseDesign({ ...d, loading: { kind: 'unknown' } })).toThrow('loading style');
      expect(() => parseDesign({ ...d, loading: null })).toThrow('loading style');
      expect(() => parseDesign({ ...d, loading: { ...floater, glueOverlap: '0.25' } })).toThrow('numeric');
      expect(() => parseDesign({ ...d, innerFrames: [inner('bad', { loading: floater })] })).toThrow('wall width');
    });
  });
  describe('Per-frame lumber references and cut-away dimensions', () => {
    it('fits both component blanks in one actual board with kerf, or requires separate blanks', () => {
      const d: Design = { ...initialDesign(), stockWidth: 0.875, stockThickness: 1.125, imageThickness: 0.75,
        loading: { kind: 'floater', joint: 'butt', supportProjection: 0.75, supportThickness: 0.25, glueOverlap: 0.25 },
        lumber: { width: 0.75, thickness: 1.5, kerf: 0.125 } };
      const [upright, cross] = moldingPieces(d, buildProfile(d));
      const shared = sharedLumberCutaway(d.lumber!, upright, cross)!;
      expect(shared.removedArea).toBeCloseTo(0.796875);
      expect(shared.x - upright.stockWidth).toBeCloseTo(0.125);
      expect(shared.profile.flat(2).every(([x, y]) => x >= 0 && x <= 0.75 && y >= 0 && y <= 1.5)).toBe(true);
      expect(sharedLumberCutaway({ width: 0.5, thickness: 1.125 }, upright, cross)).not.toBeNull();
      expect(sharedLumberCutaway({ width: 0.49999, thickness: 1.125 }, upright, cross)).toBeNull();
      expect(sharedLumberCutaway({ width: 0.25, thickness: 2 }, upright, cross)).toMatchObject({ x: 0, y: 1.25 });
      expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(() => parseDesign({ ...d, lumber: { ...d.lumber, kerf: 0 } })).toThrow('Saw kerf');
    });
    it('separates rough-lumber trimming from profile machining and explicitly flags insufficient stock', () => {
      const d = { ...initialDesign(), lumber: { width: 3, thickness: 1 },
        operations: [{ id: 'cut', kind: 'line' as const, x1: 0, y1: 0, x2: 0.5, y2: 0.5, remove: 'above' as const }] };
      const profile = buildProfile(d), plan = lumberCutaway(d.lumber, d, profile);
      expect(plan).toMatchObject({ fits: true, widthTrim: 1, backTrim: 0.25, machiningArea: 0.125, removedArea: 1.625 });
      expect(lumberCutaway({ width: 2, thickness: 0.75 }, d, profile))
        .toMatchObject({ fits: true, widthTrim: 0, backTrim: 0, removedArea: 0.125 });
      const small = { width: 1.9, thickness: 0.74 };
      const impossible = lumberCutaway(small, d, profile);
      expect(impossible.fits).toBe(false);
      expect(impossible.removedArea).toBeNull();
      expect(impossible.errors).toEqual(['Lumber is 0.100 in too narrow.', 'Lumber is 0.010 in too thin.']);
      expect(area(buildProfile({ ...d, lumber: small }))).toBeCloseTo(area(profile));
      expect(() => lumberCutaway({ width: NaN, thickness: 1 }, d, profile)).toThrow('Lumber width');
    });
    describe('Shadow boxes and independent surface mounts', () => {
      const mounted: Design = { ...initialDesign(), stockThickness: 2, imageThickness: 0.125,
        loading: { kind: 'back-loader', rabbetWidth: 0.25, rabbetDepth: 1.5725 },
        shadowBox: { glazing: 'glass', glazingThickness: 0.125, clearance: 1 },
        mounting: { kind: 'surface', width: 10.5, height: 8.5, matboardThickness: 0.0625, finish: '#f6f1e4' } };
      it('positions glazing, paper, matboard and quarter-inch foam without overlap and round-trips each material', () => {
        for (const glazing of ['glass', 'clear-acrylic', 'reduced-reflection-acrylic'] as GlazingKind[]) {
          const d = { ...mounted, shadowBox: { ...mounted.shadowBox!, glazing } };
          buildProfile(d);
          expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
          const glass = glazingGeometry(d)!, paper = pictureGeometry(d), boards = mountingGeometries(d);
          expect(glass.boundingBox!.max.z - glass.boundingBox!.min.z).toBeCloseTo(0.125);
          expect(glass.boundingBox!.min.z - paper.boundingBox!.max.z).toBeCloseTo(1);
          expect(boards[0].geometry.boundingBox!.max.z).toBeCloseTo(paper.boundingBox!.min.z);
          expect(boards[0].geometry.boundingBox!.min.z).toBeCloseTo(boards[1].geometry.boundingBox!.max.z);
          expect(boards[1].geometry.boundingBox!.max.z - boards[1].geometry.boundingBox!.min.z).toBeCloseTo(0.25);
          expect(boards[1].geometry.boundingBox!.min.z).toBeCloseTo(0);
          glass.dispose(); paper.dispose(); boards.forEach(board => board.geometry.dispose());
        }
        const glass = glazingMaterial('glass'), reduced = glazingMaterial('reduced-reflection-acrylic');
        expect(reduced.specularIntensity).toBeLessThan(glass.specularIntensity);
        expect(reduced.depthWrite).toBe(false);
        glass.dispose(); reduced.dispose();
      });
      it('updates actual artwork clearance and thickness while rejecting impossible housings and window-mat collisions', () => {
        const d = { ...mounted, loading: { kind: 'back-loader' as const, rabbetWidth: 0.25, rabbetDepth: 1.8 },
          shadowBox: { glazing: 'clear-acrylic' as const, glazingThickness: 0.25, clearance: 1.1 } };
        buildProfile(d);
        expect(glazingLayout(d)!.backZ - imageFront(d)).toBeCloseTo(1.1);
        expect(() => buildProfile({ ...mounted, stockThickness: 1.5 })).toThrow('molding thickness');
        expect(() => buildProfile({ ...mounted, loading: { kind: 'back-loader', rabbetWidth: 0.25, rabbetDepth: 1.5 } })).toThrow('at least');
        expect(() => buildProfile({ ...mounted, shadowBox: { ...mounted.shadowBox!, clearance: 0.05 },
          mats: [mat('window', { stockThickness: 0.0625 })] })).toThrow('Window mats');
        expect(() => buildProfile({ ...mounted, innerFrames: [inner('too-forward')] })).toThrow('intersects');
        expect(() => parseDesign({ ...mounted, shadowBox: { ...mounted.shadowBox, glazing: 'unknown' } })).toThrow('glazing');
      });
      it('supports surface mounts without glazing and counts the whole stack in floater heights', () => {
        const regular = { ...mounted, shadowBox: undefined, loading: { kind: 'back-loader' as const, rabbetWidth: 0.25, rabbetDepth: 0.5 } };
        buildProfile(regular);
        expect(glazingGeometry(regular)).toBeNull();
        expect(artworkStackThickness(regular)).toBeCloseTo(0.4375);
        const floater = fitFloaterHeights({ ...mounted, shadowBox: undefined, stockWidth: 0.875,
          loading: { kind: 'floater', joint: 'butt', fitArt: true, supportProjection: 0.75, supportThickness: 0.25, glueOverlap: 0.25 } });
        buildProfile(floater);
        expect(floater.stockThickness - imageFront(floater)).toBeCloseTo(0.125);
        expect(() => buildProfile({ ...regular, mounting: { ...mounted.mounting!, width: 9 } })).toThrow('entire paper');
        expect(() => buildProfile({ ...regular, mounting: { ...mounted.mounting!, width: 11 } })).toThrow('do not fit');
        expect(parseDesign(initialDesign()).mounting).toBeUndefined();
      });
    });
    it('computes long/short-point leg lengths separately for nested frames, independent of mats', () => {
      const d = { ...initialDesign(), innerFrames: [inner('first'), inner('second', { stockWidth: 0.25, gap: 0.25 })],
        mats: [mat('liner')] };
      expect(frameRailLengths(d, 'outer')).toEqual([
        { leg: 'Top', longPoint: 14, shortPoint: 10 }, { leg: 'Bottom', longPoint: 14, shortPoint: 10 },
        { leg: 'Left', longPoint: 12, shortPoint: 8 }, { leg: 'Right', longPoint: 12, shortPoint: 8 },
      ]);
      const legs = frameRailLengths(d, 'second');
      expect(legs).toEqual([
        { leg: 'Top', longPoint: 8.25, shortPoint: 7.75 }, { leg: 'Bottom', longPoint: 8.25, shortPoint: 7.75 },
        { leg: 'Left', longPoint: 6.25, shortPoint: 5.75 }, { leg: 'Right', longPoint: 6.25, shortPoint: 5.75 },
      ]);
      const layout = innerFrameLayouts(d)[1];
      const geometry = railGeometry(buildMoldingProfile(layout.frame.stockWidth, layout.frame.stockThickness, []),
        { ...layout.frame, openingWidth: layout.openingWidth, openingHeight: layout.openingHeight }, 0);
      geometry.computeBoundingBox();
      expect(geometry.boundingBox!.max.x - geometry.boundingBox!.min.x).toBeCloseTo(legs[0].longPoint);
      const p = geometry.getAttribute('position'), inside: number[] = [];
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getY(i) - layout.openingHeight / 2) < 1e-5) inside.push(p.getX(i));
      }
      expect(Math.max(...inside) - Math.min(...inside)).toBeCloseTo(legs[0].shortPoint);
      expect(() => frameRailLengths(d, 'liner')).toThrow('wooden frame');
      geometry.dispose();
    });
    it('round-trips different lumber sizes for outer and inner frames, including legacy and invalid data', () => {
      const d = { ...initialDesign(), lumber: { width: 3.5, thickness: 1 },
        innerFrames: [inner('first', { lumber: { width: 0.75, thickness: 0.5 } }),
          inner('second', { lumber: { width: 1, thickness: 0.75 } })] };
      expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
      const withoutOuter = { ...d, lumber: undefined };
      const restored = parseDesign(JSON.parse(JSON.stringify(withoutOuter)));
      expect(restored.lumber).toBeUndefined();
      expect(restored.innerFrames[1].lumber).toEqual(d.innerFrames[1].lumber);
      expect(() => parseDesign({ ...d, lumber: { width: '3.5', thickness: 1 } })).toThrow('numeric');
      expect(() => parseDesign({ ...d, innerFrames: [inner('bad', { lumber: { width: 0, thickness: 1 } })] })).toThrow('Lumber width');
      expect(() => parseDesign({ ...d, lumber: null })).toThrow('lumber dimensions');
    });
  });
  describe('Nested frames and mat boards', () => {
    it('fits successive frames with independent gaps, depth, machining and exact miters', () => {
      const d = { ...initialDesign(), innerFrames: [inner('first', { operations: [pass('straight', {
        bit: bit('straight', { diameter: 0.125 }), y: 0.125,
      })] }), inner('second', { stockWidth: 0.25, gap: 0.25, frontSetback: 0, finish: '#abcdef' })] };
      const [first, second] = innerFrameLayouts(d);
      expect(first.outerWidth).toBe(9.75);
      expect(first.openingHeight).toBe(6.75);
      expect(first.baseZ).toBe(0.125);
      expect(second.outerWidth).toBe(8.25);
      expect(second.openingHeight).toBe(5.75);
      expect(second.baseZ).toBe(0.375);
      expect(clearOpening(d)).toEqual({ width: 7.75, height: 5.75 });
      expect(area(buildProfile(d))).toBe(1.5);
      expect(area(buildMoldingProfile(first.frame.stockWidth, first.frame.stockThickness, first.frame.operations)))
        .toBeCloseTo(0.5 * 0.375 - 0.125 ** 2);
      for (const layout of [first, second]) {
        for (let side = 0; side < 4; side++) {
          const geometry = railGeometry(buildMoldingProfile(layout.frame.stockWidth, layout.frame.stockThickness, layout.frame.operations),
            { ...layout.frame, openingWidth: layout.openingWidth, openingHeight: layout.openingHeight }, side, layout.baseZ);
          const positions = geometry.getAttribute('position');
          for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
            const u = side === 0 ? layout.outerHeight / 2 - y : side === 1 ? y + layout.outerHeight / 2
              : side === 2 ? x + layout.outerWidth / 2 : layout.outerWidth / 2 - x;
            expect(Math.abs(side < 2 ? x : y)).toBeCloseTo((side < 2 ? layout.outerWidth : layout.outerHeight) / 2 - u, 5);
            expect(z).toBeGreaterThanOrEqual(layout.baseZ - 1e-5);
            expect(z).toBeLessThanOrEqual(d.stockThickness - layout.frame.frontSetback + 1e-5);
          }
          geometry.dispose();
        }
      }
      const backing = backingGeometry({ ...d, innerFrames: [inner('deep', { frontSetback: 1 })] });
      expect(backing.boundingBox!.max.z).toBeCloseTo(-0.635);
      backing.dispose();
    });
    it('preserves separate profiles and validates all layers when resizing or opening a legacy project', () => {
      const d = { ...initialDesign(), innerFrames: [inner('a', { operations: [pass('straight', {
        bit: bit('straight', { diameter: 0.125 }), y: 0.125,
      })] }), inner('b', { finish: '#ffffff' })] };
      const restored = parseDesign(JSON.parse(JSON.stringify(d)));
      expect(restored).toEqual(d);
      expect(() => buildProfile({ ...d, innerFrames: [inner('narrow', { stockWidth: 0.1, operations: [pass('straight', { x: 0.125 })] })] }))
        .toThrow('narrow: Operation 1 does not remove');
      expect(() => buildProfile({ ...d, openingWidth: 1 })).toThrow('does not fit');
      expect(() => parseDesign({ ...d, innerFrames: [inner('a'), inner('a')] })).toThrow('unique');
      expect(() => parseDesign({ ...d, innerFrames: [inner('a', { finish: 'red' })] })).toThrow('finish');
      expect(() => parseDesign({ ...d, innerFrames: null })).toThrow('inner frames');
      for (const field of ['gap', 'frontSetback'] as const) {
        for (const value of [-1, NaN, 101]) {
          expect(() => buildProfile({ ...d, innerFrames: [inner('bad', { [field]: value })] })).toThrow(field === 'gap' ? 'gap' : 'setback');
        }
      }
      const { innerFrames, mats, ...legacy } = d;
      expect(parseDesign(legacy).innerFrames).toEqual([]);
      expect(parseDesign(legacy).mats).toEqual([]);
    });
    it('stacks full-size double mat boards with a lower reveal and white-core bevel faces', () => {
      const d = { ...initialDesign(), imageThickness: 0.25,
        innerFrames: [inner('wood', { gap: 0, stockWidth: 0.5 })],
        mats: [mat('top'), mat('bottom', { stockWidth: 0.25, finish: '#000000' })] };
      const [top, bottom] = matLayouts(d);
      expect(frameOpening(d)).toEqual({ width: 9, height: 7 });
      expect(top.outerWidth).toBe(bottom.outerWidth);
      expect(top.openingWidth).toBe(7);
      expect(bottom.openingWidth).toBe(6.5);
      expect(clearOpening(d)).toEqual({ width: 6.5, height: 4.5 });
      expect(top.baseZ).toBeCloseTo(bottom.baseZ + bottom.mat.stockThickness);
      expect(bottom.baseZ).toBeCloseTo(0.26);
      for (let side = 0; side < 4; side++) {
        const geometry = matRailGeometry(bottom, side);
        const bevels = geometry.groups.filter(group => group.materialIndex === 1);
        expect(bevels.length).toBeGreaterThan(0);
        const p = geometry.getAttribute('position');
        for (const group of bevels) {
          for (let i = group.start; i < group.start + group.count; i++) {
            const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
            const u = side === 0 ? bottom.outerHeight / 2 - y : side === 1 ? y + bottom.outerHeight / 2
              : side === 2 ? x + bottom.outerWidth / 2 : bottom.outerWidth / 2 - x;
            expect(u - (bottom.baseZ + bottom.mat.stockThickness - z)).toBeCloseTo(1.25 - 0.0625, 5);
          }
        }
        geometry.dispose();
        const square = matRailGeometry({ ...bottom, mat: { ...bottom.mat, bevel: false } }, side);
        expect(square.groups.some(group => group.materialIndex === 1)).toBe(false);
        square.dispose();
      }
      const single = { ...d, mats: [d.mats[0]] };
      expect(clearOpening(single).width).toBe(7);
      expect(matLayouts(single)[0].baseZ).toBeCloseTo(0.26);
      expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(() => parseDesign({ ...d, mats: [mat('a'), mat('b'), mat('c')] })).toThrow('maximum two');
      expect(() => parseDesign({ ...d, mats: [mat('wood')] })).toThrow('unique');
      expect(() => parseDesign({ ...d, mats: [{ ...mat('a'), bevel: 'yes' }] })).toThrow('Invalid mat');
      expect(() => buildProfile({ ...d, mats: [mat('a', { stockWidth: 0.0625 })] })).toThrow('bevel');
      expect(() => buildProfile({ ...d, mats: [mat('a', { stockWidth: 5 })] })).toThrow('does not fit');
    });
    it('crops covered artwork edges to the innermost window without stretching UVs or changing saved dimensions', () => {
      const d = { ...initialDesign(), imageWidth: 8, imageHeight: 8, imageThickness: 0.75,
        innerFrames: [inner('wood', { stockWidth: 0.5, gap: 0 })], mats: [mat('top')] };
      const geometry = artworkGeometry(d), body = pictureGeometry(d);
      const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
      expect(geometry.boundingBox!.max.x).toBeCloseTo(3.5);
      expect(body.boundingBox!.max.y).toBeCloseTo(2.5);
      for (let i = 0; i < p.count; i++) {
        expect(uv.getX(i)).toBeCloseTo(0.5 + p.getX(i) / 8);
        expect(uv.getY(i)).toBeCloseTo(0.5 + p.getY(i) / 8);
      }
      expect(parseDesign(JSON.parse(JSON.stringify(d))).imageWidth).toBe(8);
      geometry.dispose();
      body.dispose();
    });
  });
  it('positions solid picture thickness from the selected frame face', () => {
    const d = { ...initialDesign(), imageThickness: 1.25 };
    for (const alignment of ['front', 'back'] as const) {
      const g = pictureGeometry({ ...d, imageAlignment: alignment });
      expect(g.boundingBox!.min.x).toBeCloseTo(-d.imageWidth / 2);
      expect(g.boundingBox!.max.y).toBeCloseTo(d.imageHeight / 2);
      expect(g.boundingBox!.min.z).toBeCloseTo(alignment === 'front' ? -0.5 : 0);
      expect(g.boundingBox!.max.z).toBeCloseTo(alignment === 'front' ? 0.75 : 1.25);
      g.dispose();
    }
  });
  it('persists image dimensions, migrates flat designs and rejects invalid thickness', () => {
    const d = { ...initialDesign(), imageThickness: 0.375, imageAlignment: 'front' as const };
    const restored = parseDesign(JSON.parse(JSON.stringify(d)));
    expect(restored.imageThickness).toBe(0.375);
    expect(restored.imageAlignment).toBe('front');
    const { imageThickness, imageAlignment, ...legacy } = d;
    expect(parseDesign(legacy).imageThickness).toBe(0);
    expect(parseDesign(legacy).imageAlignment).toBe('back');
    for (const thickness of [-1, 101, NaN, Infinity]) {
      expect(() => buildProfile({ ...d, imageThickness: thickness })).toThrow('Image thickness');
    }
    expect(() => parseDesign({ ...d, imageThickness: '0.5' })).toThrow('numeric');
    expect(() => parseDesign({ ...d, imageAlignment: 'center' })).toThrow('alignment');
  });
  it('builds exact rail bounds and 45 degree miter planes at both ends', () => {
    const d = initialDesign();
    d.operations = [pass('corebox')];
    const profile = buildProfile(d);
    for (let side = 0; side < 4; side++) {
      const g = railGeometry(profile, d, side);
      const p = g.getAttribute('position');
      const W = d.openingWidth + 2 * d.stockWidth;
      const H = d.openingHeight + 2 * d.stockWidth;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const u = side === 0 ? H / 2 - y : side === 1 ? y + H / 2 : side === 2 ? x + W / 2 : W / 2 - x;
        const along = side < 2 ? Math.abs(x) : Math.abs(y);
        expect(u).toBeGreaterThanOrEqual(-1e-5);
        expect(u).toBeLessThanOrEqual(d.stockWidth + 1e-5);
        expect(along).toBeCloseTo((side < 2 ? W : H) / 2 - u, 5);
        expect(z).toBeGreaterThanOrEqual(-1e-5);
        expect(z).toBeLessThanOrEqual(d.stockThickness + 1e-5);
      }
      g.dispose();
    }
  });
});
