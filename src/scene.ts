import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { MultiPolygon } from 'polygon-clipping';
import { artworkStackThickness, buildMoldingProfile, clearOpening, duoBoardLayout, foamBackboardThickness, frameOpening, glazingLayout, imageFront, innerFrameLayouts, matLayouts, matProfile } from './profile';
import type { Design, GlazingKind, MatLayout } from './profile';
import { artworkPixel } from './color';
import { woodColors, woodPixels } from './wood';
import { photoPixels } from './woodPhotos';
import type { WoodAppearance } from './wood';

export function railGeometry(profile: MultiPolygon,
  d: Pick<Design, 'stockWidth' | 'stockThickness' | 'openingWidth' | 'openingHeight'>, side: number, baseZ = 0) {
  const shapes = profile.map((polygon) => {
    const shape = new THREE.Shape(polygon[0].map(([x, y]) => new THREE.Vector2(x, y)));
    shape.holes = polygon.slice(1).map((ring) => new THREE.Path(ring.map(([x, y]) => new THREE.Vector2(x, y))));
    return shape;
  });
  const g = new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false, steps: 1 });
  const p = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  const width = d.openingWidth + 2 * d.stockWidth;
  const height = d.openingHeight + 2 * d.stockWidth;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), depth = p.getY(i), t = p.getZ(i);
    const along = (t - 0.5) * ((side < 2 ? width : height) - 2 * u);
    uv.setXY(i, along / 8, (u + depth) / (d.stockWidth + d.stockThickness));
    if (side === 0) p.setXYZ(i, along, height / 2 - u, baseZ + d.stockThickness - depth);
    if (side === 1) p.setXYZ(i, -along, -height / 2 + u, baseZ + d.stockThickness - depth);
    if (side === 2) p.setXYZ(i, -width / 2 + u, along, baseZ + d.stockThickness - depth);
    if (side === 3) p.setXYZ(i, width / 2 - u, -along, baseZ + d.stockThickness - depth);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
export function matRailGeometry(layout: MatLayout, side: number) {
  const width = (layout.outerWidth - layout.openingWidth) / 2, thickness = layout.mat.stockThickness;
  const geometry = railGeometry(matProfile(layout), { stockWidth: width, stockThickness: thickness,
    openingWidth: layout.openingWidth, openingHeight: layout.openingHeight }, side, layout.baseZ);
  const positions = geometry.getAttribute('position');
  geometry.clearGroups();
  for (let i = 0; i < positions.count; i += 3) {
    let bevel = layout.mat.bevel;
    for (let j = i; j < i + 3 && bevel; j++) {
      const x = positions.getX(j), y = positions.getY(j), z = positions.getZ(j);
      const u = side === 0 ? layout.outerHeight / 2 - y : side === 1 ? y + layout.outerHeight / 2
        : side === 2 ? x + layout.outerWidth / 2 : layout.outerWidth / 2 - x;
      const depth = layout.baseZ + thickness - z;
      bevel = Math.abs(u - depth - (width - thickness)) < 1e-5;
    }
    geometry.addGroup(i, 3, bevel ? 1 : 0);
  }
  return geometry;
}
export function pictureGeometry(d: Design) {
  const front = imageFront(d);
  const size = visiblePictureSize(d);
  const geometry = new THREE.BoxGeometry(size.width, size.height, d.imageThickness);
  geometry.translate(0, 0, front - d.imageThickness / 2);
  geometry.computeBoundingBox();
  return geometry;
}
function visiblePictureSize(d: Design) {
  const opening = clearOpening(d);
  const crop = d.innerFrames.length > 0 || d.mats.length > 0 || d.loading?.kind === 'back-loader';
  return { width: crop ? Math.min(d.imageWidth, opening.width) : d.imageWidth,
    height: crop ? Math.min(d.imageHeight, opening.height) : d.imageHeight };
}
export function artworkGeometry(d: Design) {
  const size = visiblePictureSize(d);
  const geometry = new THREE.PlaneGeometry(size.width, size.height);
  const positions = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  // Crop the visible artwork without stretching its physical image rectangle.
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, 0.5 + positions.getX(i) / d.imageWidth, 0.5 + positions.getY(i) / d.imageHeight);
  }
  geometry.computeBoundingBox();
  return geometry;
}
export function backingGeometry(d: Design) {
  const depth = Math.min(0, imageFront(d) - artworkStackThickness(d), ...innerFrameLayouts(d).map(layer => layer.baseZ)) - 0.01;
  const opening = frameOpening(d);
  const geometry = new THREE.PlaneGeometry(opening.width, opening.height);
  geometry.translate(0, 0, depth);
  geometry.computeBoundingBox();
  return geometry;
}
export function mountingGeometries(d: Design) {
  if (!d.mounting) return [];
  const mount = d.mounting;
  let front = imageFront(d) - d.imageThickness;
  return [{ name: 'Mounting matboard', thickness: mount.matboardThickness, color: mount.finish },
    { name: 'Foam backboard', thickness: foamBackboardThickness, color: '#f6f6f2' }].map(layer => {
    const geometry = new THREE.BoxGeometry(mount.width, mount.height, layer.thickness);
    geometry.translate(0, 0, front - layer.thickness / 2);
    geometry.computeBoundingBox();
    front -= layer.thickness;
    return { ...layer, geometry };
  });
}
export function glazingGeometry(d: Design) {
  const layout = glazingLayout(d);
  if (!layout) return null;
  const geometry = new THREE.BoxGeometry(layout.width, layout.height, layout.thickness);
  geometry.translate(0, 0, (layout.frontZ + layout.backZ) / 2);
  geometry.computeBoundingBox();
  return geometry;
}
export function glazingMaterial(kind: GlazingKind) {
  const reduced = kind === 'reduced-reflection-acrylic';
  return new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, depthWrite: false,
    opacity: reduced ? 0.025 : kind === 'glass' ? 0.12 : 0.08, roughness: reduced ? 0.25 : 0.04,
    metalness: 0, ior: kind === 'glass' ? 1.52 : 1.49, specularIntensity: reduced ? 0.1 : 1,
    side: THREE.DoubleSide });
}
export function duoBoardGeometry(d: Design) {
  const board = duoBoardLayout(d);
  if (!board) return null;
  const shape = new THREE.Shape([
    new THREE.Vector2(-board.width / 2, -board.height / 2),
    new THREE.Vector2(board.width / 2, -board.height / 2),
    new THREE.Vector2(board.width / 2, board.height / 2),
    new THREE.Vector2(-board.width / 2, board.height / 2),
  ]);
  if (board.holeWidth) {
    shape.holes.push(new THREE.Path([
      new THREE.Vector2(-board.holeWidth / 2, -board.holeHeight / 2),
      new THREE.Vector2(-board.holeWidth / 2, board.holeHeight / 2),
      new THREE.Vector2(board.holeWidth / 2, board.holeHeight / 2),
      new THREE.Vector2(board.holeWidth / 2, -board.holeHeight / 2),
    ]));
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: board.thickness, bevelEnabled: false, steps: 1 });
  geometry.translate(0, 0, board.backZ);
  geometry.computeBoundingBox();
  return geometry;
}
function woodMaterial(a: WoodAppearance, perimeter: number) {
  const colors = woodColors(a);
  const source = photoPixels(a.photo);
  const rotated = a.photo && a.photo.turn % 2 !== 0;
  const width = source ? (rotated ? source.height : source.width) : 512;
  const height = source ? (rotated ? source.width : source.height) : 128;
  const texture = new THREE.DataTexture(woodPixels(a, width, height, source), width, height);
  if (a.photo) texture.repeat.set(8 / a.photo.length, perimeter / a.photo.length * width / height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ color: '#ffffff', map: texture, roughness: colors.roughness, metalness: 0 });
}
export function resizePreviewProjection(camera: THREE.PerspectiveCamera, width: number, height: number, referenceHeight: number) {
  camera.setViewOffset(width, referenceHeight, 0, (referenceHeight - height) / 2, width, height);
}
export class FrameScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1, 0.1, 2000);
  private controls: OrbitControls;
  private frame = new THREE.Group();
  private mounting = new THREE.Group();
  private glazing = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glazingMaterial('glass'));
  private duoBoard = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>(
    new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  private material = new THREE.MeshLambertMaterial({ color: '#906044' });
  private innerMaterials: (THREE.MeshLambertMaterial | THREE.MeshStandardMaterial)[] = [];
  private matCore = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  private backing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
  private key = new THREE.DirectionalLight('#ffffff', 2.1);
  private image: HTMLImageElement | null = null;
  private pictureCanvasSize = { width: 1, height: 1 };
  private pictureSize = { width: 1, height: 1 };
  private picture: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private pictureBody = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#d8cfbc', roughness: 0.9 }));
  private observer: ResizeObserver;
  private referenceHeight = 0;
  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor('#17272c');
    host.append(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label', 'Interactive assembled frame; drag to orbit and scroll to zoom');
    this.scene.add(this.frame, new THREE.HemisphereLight('#fff6de', '#60727a', 1.6));
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.radius = 2;
    this.key.shadow.bias = -0.0001;
    this.key.shadow.normalBias = 0.005;
    this.scene.add(this.key);
    const fill = new THREE.DirectionalLight('#b7d8ff', 1.1);
    fill.position.set(20, -8, 15);
    this.scene.add(fill);
    // Bias the rendered artwork above its backing without changing the physical fit.
    this.picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    this.picture.position.z = 0.005;
    this.scene.add(this.picture);
    this.scene.add(this.pictureBody);
    this.glazing.visible = false;
    this.duoBoard.visible = false;
    this.duoBoard.castShadow = this.duoBoard.receiveShadow = true;
    this.scene.add(this.mounting, this.glazing, this.duoBoard);
    this.picture.castShadow = true;
    this.pictureBody.castShadow = true;
    this.pictureBody.receiveShadow = true;
    this.backing.receiveShadow = true;
    this.scene.add(this.backing);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.renderer.setAnimationLoop(() => {
      if (this.controls.enabled) this.controls.update();
      this.renderer.render(this.scene, this.camera);
    });
  }
  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    if (!this.referenceHeight) this.referenceHeight = h;
    this.renderer.setSize(w, h);
    resizePreviewProjection(this.camera, w, h, this.referenceHeight);
  }
  update(d: Design, profile: MultiPolygon) {
    for (const mesh of [...this.frame.children]) {
      if (mesh instanceof THREE.Mesh) mesh.geometry.dispose();
      this.frame.remove(mesh);
    }
    for (const material of this.innerMaterials) {
      material.map?.dispose();
      material.dispose();
    }
    this.innerMaterials = [];
    this.material.color.set(d.finish);
    const outerMaterial = d.appearance?.mode === 'wood' ? woodMaterial(d.appearance, d.stockWidth + d.stockThickness) : this.material;
    if (outerMaterial !== this.material) this.innerMaterials.push(outerMaterial);
    for (let side = 0; side < 4; side++) {
      const rail = new THREE.Mesh(railGeometry(profile, d, side), outerMaterial);
      rail.castShadow = true;
      rail.receiveShadow = true;
      this.frame.add(rail);
    }
    const layouts = innerFrameLayouts(d);
    for (const layer of layouts) {
      const material = layer.frame.appearance?.mode === 'wood' ? woodMaterial(layer.frame.appearance, layer.frame.stockWidth + layer.frame.stockThickness)
        : new THREE.MeshLambertMaterial({ color: layer.frame.finish });
      this.innerMaterials.push(material);
      const innerProfile = buildMoldingProfile(layer.frame.stockWidth, layer.frame.stockThickness, layer.frame.operations, layer.frame.loading);
      for (let side = 0; side < 4; side++) {
        const rail = new THREE.Mesh(railGeometry(innerProfile, { ...layer.frame,
          openingWidth: layer.openingWidth, openingHeight: layer.openingHeight }, side, layer.baseZ), material);
        rail.castShadow = rail.receiveShadow = true;
        this.frame.add(rail);
      }
    }
    const mats = matLayouts(d);
    for (const layer of mats) {
      const material = new THREE.MeshLambertMaterial({ color: layer.mat.finish });
      this.innerMaterials.push(material);
      for (let side = 0; side < 4; side++) {
        const rail = new THREE.Mesh(matRailGeometry(layer, side), [material, this.matCore]);
        rail.castShadow = rail.receiveShadow = true;
        this.frame.add(rail);
      }
    }
    for (const mesh of [...this.mounting.children]) {
      if (mesh instanceof THREE.Mesh) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      this.mounting.remove(mesh);
    }
    for (const layer of mountingGeometries(d)) {
      const board = new THREE.Mesh(layer.geometry, new THREE.MeshLambertMaterial({ color: layer.color }));
      board.name = layer.name;
      board.castShadow = board.receiveShadow = true;
      this.mounting.add(board);
    }
    const glazing = glazingGeometry(d);
    this.glazing.visible = !!glazing;
    if (glazing && d.shadowBox) {
      this.glazing.geometry.dispose();
      this.glazing.geometry = glazing;
      this.glazing.material.dispose();
      this.glazing.material = glazingMaterial(d.shadowBox.glazing);
    }
    const board = duoBoardGeometry(d);
    this.duoBoard.visible = !!board;
    if (board && d.duoFrame) {
      this.duoBoard.geometry.dispose();
      this.duoBoard.geometry = board;
      this.duoBoard.material.color.set(d.duoFrame.finish);
    }
    this.picture.geometry.dispose();
    this.picture.geometry = artworkGeometry(d);
    this.pictureSize = { width: d.imageWidth, height: d.imageHeight };
    this.backing.geometry.dispose();
    this.backing.geometry = backingGeometry(d);
    const opening = frameOpening(d);
    this.backing.visible = !d.duoFrame && (layouts.length > 0 || mats.length > 0 || d.imageWidth < opening.width || d.imageHeight < opening.height);
    const span = Math.max(d.openingWidth + 2 * d.stockWidth, d.openingHeight + 2 * d.stockWidth,
      d.imageWidth, d.imageHeight, artworkStackThickness(d), d.stockThickness,
      d.mounting?.width ?? 0, d.mounting?.height ?? 0,
      ...layouts.map(layer => layer.frame.frontSetback + layer.frame.stockThickness),
      ...mats.map(layer => layer.baseZ + layer.mat.stockThickness));
    this.key.position.set(-span, span * 1.2, span * 2.5);
    const shadowCamera = this.key.shadow.camera;
    shadowCamera.left = shadowCamera.bottom = -span;
    shadowCamera.right = shadowCamera.top = span;
    shadowCamera.far = span * 6;
    shadowCamera.updateProjectionMatrix();
    this.pictureBody.geometry.dispose();
    this.pictureBody.geometry = pictureGeometry(d);
    this.pictureBody.visible = d.imageThickness > 0;
    this.picture.position.z = this.pictureBody.geometry.boundingBox!.max.z
      + (d.shadowBox || (d.innerFrames.at(-1) ?? d).loading?.kind === 'floater' ? 0.0001 : 0.005);
    this.picture.material.side = d.imageThickness > 0 ? THREE.FrontSide : THREE.DoubleSide;
    this.picture.material.needsUpdate = true;
    this.updatePicture();
  }
  setImage(image: HTMLImageElement | null) {
    this.image = image;
    this.updatePicture();
  }
  setColorPicking(enabled: boolean) {
    this.controls.enabled = !enabled;
    this.renderer.domElement.style.cursor = enabled ? 'crosshair' : '';
  }
  pickArtworkColor(clientX: number, clientY: number): string {
    if (!this.image) throw new Error('Choose an artwork image before picking a color.');
    const bounds = this.renderer.domElement.getBoundingClientRect();
    const pointer = new THREE.Vector2((clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (clientY - bounds.top) / bounds.height * 2);
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(pointer, this.camera);
    const objects: THREE.Object3D[] = [this.frame, this.picture, this.mounting];
    if (this.duoBoard.visible) objects.push(this.duoBoard);
    if (this.pictureBody.visible) objects.push(this.pictureBody);
    if (this.backing.visible) objects.push(this.backing);
    const hit = ray.intersectObjects(objects, true)[0];
    if (!hit || hit.object !== this.picture || !hit.uv) {
      throw new Error('Click the visible artwork, not the frame, gap or picture backing.');
    }
    const pixel = artworkPixel(hit.uv.x, hit.uv.y, this.image.naturalWidth, this.image.naturalHeight,
      this.pictureCanvasSize.width, this.pictureCanvasSize.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Your browser could not create the color sampling canvas.');
    ctx.fillStyle = '#f6f1e4';
    ctx.fillRect(0, 0, 1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.image, pixel.x, pixel.y, 1, 1, 0, 0, 1, 1);
    const rgba = ctx.getImageData(0, 0, 1, 1).data;
    return `#${[rgba[0], rgba[1], rgba[2]].map(n => n.toString(16).padStart(2, '0')).join('')}`;
  }
  private updatePicture() {
    const canvas = document.createElement('canvas');
    const ratio = this.pictureSize.width / this.pictureSize.height;
    canvas.width = ratio >= 1 ? 2048 : Math.max(1, Math.round(2048 * ratio));
    canvas.height = ratio >= 1 ? Math.max(1, Math.round(2048 / ratio)) : 2048;
    this.pictureCanvasSize = { width: canvas.width, height: canvas.height };
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser could not create the picture canvas.');
    ctx.fillStyle = '#f6f1e4';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (this.image) {
      const scale = Math.min(canvas.width / this.image.naturalWidth, canvas.height / this.image.naturalHeight);
      const w = this.image.naturalWidth * scale, h = this.image.naturalHeight * scale;
      ctx.drawImage(this.image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    } else {
      ctx.fillStyle = '#ded5c1';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(canvas.width * (0.15 + i * 0.09), canvas.height * 0.54, canvas.height * 0.3, 0, Math.PI * 2);
        ctx.strokeStyle = '#d1c3a9';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#786c56';
      ctx.font = `${Math.max(20, canvas.width / 26)}px Georgia`;
      ctx.textAlign = 'center';
      ctx.fillText('YOUR PICTURE HERE', canvas.width / 2, canvas.height / 2);
    }
    this.picture.material.map?.dispose();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.picture.material.map = texture;
    this.picture.material.needsUpdate = true;
  }
  reset(d: Design, front = false) {
    const layouts = innerFrameLayouts(d);
    const span = Math.max(d.openingWidth + 2 * d.stockWidth, d.openingHeight + 2 * d.stockWidth,
      ...layouts.map(layer => layer.frame.frontSetback + layer.frame.stockThickness),
      ...matLayouts(d).map(layer => layer.baseZ + layer.mat.stockThickness));
    const centerZ = Math.min(0, ...layouts.map(layer => layer.baseZ)) / 2;
    this.camera.position.set(front ? 0 : span * 0.6, front ? 0 : -span * 0.8, centerZ + span * 2.6);
    this.controls.target.set(0, 0, centerZ);
    this.controls.update();
  }
  snapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }
}
