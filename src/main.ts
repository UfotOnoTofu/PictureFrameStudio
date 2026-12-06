import './style.css';
import { angleEndpoint, area, artworkStackThickness, bitLabels, bitWidth, buildMoldingProfile, buildProfile, clearOpening, cutterOutline, duoBoardLayout, fitFloaterHeights, floaterOverlap, foamBackboardThickness, frontOpeningExpansion, glazingLabels, initialDesign, innerFrameLayouts, matLayouts, matProfile, moldingPieces,
  operationLabel, validateBit } from './profile';
import type { Bit, BitKind, Design, DuoFrame, GlazingKind, InnerFrame, LoadingStyle, LumberDimensions, MatBoard, Operation, RouterPass, ShadowBox, SurfaceMount } from './profile';
import { frameRailLengths, lumberCutaway, pieceRailLengths, rotateCutaway, sharedLumberCutaway } from './lumber';
import { FrameScene } from './scene';
import { hexToHsv, hsvToHex } from './color';
import { defaultPaintSettings, experimentalMix, paintBrands, parsePaintSettings, parseRecipes, scaleIngredients } from './paint';
import type { PaintRecipe } from './paint';
import { parseProject } from './project';
import type { Project, ProjectImage } from './project';
import { paintChipImage, paintTargetText } from './paintChip';
import { detectArtworkCorners, parseCorners, rectifyPixels } from './perspective';
import type { ImageCorners } from './perspective';
import type { MultiPolygon, Ring } from 'polygon-clipping';
import { appearanceColor, defaultWoodAppearance, glazeSource, parseWoodAppearance, reducerSource, sheenRoughness,
  stainIngredients, stains, topcoats, woodPixels, woods } from './wood';
import { decodePicture, imageDataUrl, picturePixels, readImage } from './imageData';
import { builtInWoodPhoto, builtInWoodPhotos, defaultWoodPhoto, loadWoodPhoto, normalizedWoodPhoto, photoPixels, retainWoodPhotos,
  woodPhotoLicense, woodPhotoSource } from './woodPhotos';
import type { WoodPhoto } from './woodPhotos';
import { defaultWoodProperties, photographedWoodPrices, isSplintering, isStainBehavior, isWorkability, parseWoodProperties, queryWoods,
  splinteringLabels, stainBehaviorLabels, stainPreparationSource, woodJanka, woodPriceDate, woodPrices,
  woodListLabel, woodWorkingNotes, workabilityLabels, workabilitySource } from './woodProperties';
import type { WoodPropertyOverrides, WoodQuery } from './woodProperties';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Application root is missing.');
app.innerHTML = `
  <header class="masthead">
    <div><p class="eyebrow">THE LOCAL WORKSHOP</p><h1>Picture Frame Studio<span>01</span></h1></div>
    <nav aria-label="Project"><button id="save">Save project</button><button id="load">Open project</button>
      <button id="snapshot">Export view</button></nav>
  </header>
  <div id="notice" role="status" aria-live="polite">Ready. Your rectangular frame is shown. Machining operations are optional.</div>
  <main>
    <aside class="workbench">
      <section>
        <div class="section-title"><span>01</span><h2>Your picture</h2></div>
        <label class="file-label">Choose an image<input id="image" type="file" accept="image/png,image/jpeg,image/webp"></label>
        <p id="image-name" class="hint">PNG, JPEG or WebP. Embedded when saved; stays local unless you explicitly email it.</p>
        <button id="clear-image">Remove image</button>
        <button id="pick-artwork-color" aria-pressed="false" disabled>Pick frame color from artwork</button>
        <p class="hint">Activate the picker, then click a small spot on the artwork in the 3D preview. It samples the artwork image (corrected if applied), not the scene lighting. Escape cancels.</p>
        <div class="button-row"><button id="correct-image" disabled>Correct image perspective</button><button id="original-image" disabled>Use original image</button></div>
        <p class="hint">On import, automatic corner detection suggests an artwork outline. Review/adjust its four corners before applying. Correction uses your defined image width/height. The original stays in your project and is still the original email attachment.</p>
        <form id="picture-form">
          <div class="fields">
            <label>Image width (inches)<input id="image-width" type="number" step="any" min="0.001" max="100" value="10" required></label>
            <label>Image height (inches)<input id="image-height" type="number" step="any" min="0.001" max="100" value="8" required></label>
          </div>
          <label>Image thickness (inches)<input id="image-thickness" type="number" step="any" min="0" max="100" value="0" required></label>
          <label>Outer frame image loading / alignment<select id="image-alignment">
            <option value="back">Custom: back aligned (extends forward)</option>
            <option value="front">Custom: front flush (extends backward, no retaining lip)</option>
            <option value="rabbet">Regular: 1/4-inch rear rabbet (depth adjustable)</option>
            <option value="shadow-box">Shadow box: rear loading with front glazing</option>
          </select></label>
          <label id="image-rabbet-field" hidden>Rear rabbet depth (inches)<input id="image-rabbet-depth" type="number" min="0.001" max="100" step="any" value="0.375" disabled required></label>
          <div id="shadow-fields" hidden>
            <label>Glazing material<select id="glazing-material" disabled>${Object.entries(glazingLabels).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
            <div class="fields">
              <label>Glazing thickness (inches)<input id="glazing-thickness" type="number" min="0.001" max="100" step="any" value="0.125" disabled required></label>
              <label>Glazing-to-artwork clearance (inches)<input id="shadow-clearance" type="number" min="0.001" max="100" step="any" value="1" disabled required></label>
            </div>
            <p class="hint">Rear depth must hold glazing, clearance and the entire artwork/mounting stack. Increase molding thickness first; leave wood for the front lip. Optical differences are illustrative, not calibrated.</p>
          </div>
          <label>Artwork mounting<select id="mounting-style"><option value="none">No added mounting boards</option><option value="surface">Surface mount: paper on matboard over 1/4-inch foamboard</option></select></label>
          <div id="mounting-fields" class="fields" hidden>
            <label>Mounting board width (inches)<input id="mounting-width" type="number" min="0.001" max="100" step="any" disabled required></label>
            <label>Mounting board height (inches)<input id="mounting-height" type="number" min="0.001" max="100" step="any" disabled required></label>
            <label>Mounting matboard thickness (inches)<input id="mounting-thickness" type="number" min="0.001" max="100" step="any" value="0.0625" disabled required></label>
            <label>Mounting matboard color<input id="mounting-color" type="color" value="#f6f1e4" disabled></label>
            <p class="hint full">Image thickness is the paper only. Matboard and fixed 1/4-inch foamboard are added behind it. Board dimensions can exceed the paper to show a colored border, but must fit the frame.</p>
          </div>
          <button type="submit">Apply image dimensions</button>
        </form>
        <p id="picture-depth" class="hint">0 in thick / back aligned</p>
        <p id="picture-gap" class="hint"></p>
        <p id="assembly-summary" class="hint"></p>
        <p class="hint">Thickness represents the print or canvas; surface-mount boards are added separately. Construction presets control artwork depth; Custom uses the alignment above. Floater upright height is artwork/mounting stack plus support plus 1/8 inch. To switch a floater to Regular or Shadow box, first choose Custom in Frame loading style.</p>
        <p class="hint">The image is centered at its own physical dimensions, independently of the opening. Gaps reveal a recessed surface in the frame finish, with cast shadows. Cream padding only applies inside the image rectangle if its aspect ratio differs. Save project includes the picture and dimensions.</p>
      </section>
      <section><div class="section-title"><span>02</span><h2>Stock &amp; opening</h2><small>INCHES</small></div>
        <form id="duo-form">
          <label>Frame arrangement<select id="frame-arrangement">
            <option value="custom">Existing frame / other construction styles</option>
            <option value="duo-front">Duo / frame in frame — Front mount (surface)</option>
            <option value="duo-back">Duo / frame in frame — Back mount (through board)</option>
          </select></label>
          <div id="duo-fields" class="fields" hidden>
            <p class="hint full">Both modes have inner and outer frames. Front mount puts artwork and the inner frame on a solid backboard. Back mount loads artwork behind an inner frame that passes through the backboard hole. Sizes below are editable starting dimensions, not measurements inferred from the reference photo.</p>
            <label>Artwork width (in)<input id="duo-art-width" type="number" min="0.001" max="100" step="any" value="5" disabled required></label>
            <label>Artwork height (in)<input id="duo-art-height" type="number" min="0.001" max="100" step="any" value="7" disabled required></label>
            <label class="full">Artwork thickness (in)<input id="duo-art-thickness" type="number" min="0" max="100" step="any" value="0" disabled required></label>
            <label>Overall outside width (in)<input id="duo-outside-width" type="number" min="0.001" max="100" step="any" value="11" disabled required></label>
            <label>Overall outside height (in)<input id="duo-outside-height" type="number" min="0.001" max="100" step="any" value="13" disabled required></label>
            <label>Outer molding width (in)<input id="duo-outer-width" type="number" min="0.001" max="100" step="any" value="0.75" disabled required></label>
            <label>Outer frame height / depth (in)<input id="duo-outer-depth" type="number" min="0.001" max="100" step="any" value="0.75" disabled required></label>
            <label>Backboard thickness (in)<input id="duo-board-thickness" type="number" min="0.001" max="100" step="any" value="0.25" disabled required></label>
            <label>Backboard color<input id="duo-board-color" type="color" value="#ffffff" disabled></label>
            <label>Outer rabbet width (in)<input id="duo-outer-rabbet-width" type="number" min="0.001" max="100" step="any" value="0.25" disabled required></label>
            <label>Outer rabbet depth (in)<input id="duo-outer-rabbet-depth" type="number" min="0.001" max="100" step="any" value="0.375" disabled required></label>
            <label>Inner molding width (in)<input id="duo-inner-width" type="number" min="0.001" max="100" step="any" value="0.5" disabled required></label>
            <label>Inner frame height / depth (in)<input id="duo-inner-depth" type="number" min="0.001" max="100" step="any" value="0.75" disabled required></label>
            <label>Inner rabbet width (in)<input id="duo-rabbet-width" type="number" min="0.001" max="100" step="any" value="0.25" disabled required></label>
            <label>Inner rabbet depth (in)<input id="duo-rabbet-depth" type="number" min="0.001" max="100" step="any" value="0.375" disabled required></label>
            <label class="duo-back-field">Hole clearance beyond artwork, per side (in)<input id="duo-hole-clearance" type="number" min="0.001" max="100" step="any" value="0.25" disabled required></label>
            <label class="duo-back-field">Inner frame projection above backboard (in)<input id="duo-front-projection" type="number" min="0.001" max="100" step="any" value="0.125" disabled required></label>
            <p class="hint full">Frame height/depth is the wood's front-to-back dimension, adjustable independently for each frame. Overall outside height is the picture's top-to-bottom size. Back mount also lets you set how far the inner frame projects above the backboard.</p>
            <p class="hint full">Starting a Duo design replaces existing wooden profiles and window mats, but retains your uploaded artwork, mounting boards and paint data. Edits to an existing Duo preserve its frames and cuts where valid. Set the actual artwork thickness. Inner-frame attachment/retention, fasteners and fabrication tolerances are not modeled.</p>
          </div>
          <button id="apply-arrangement" type="submit">Apply frame arrangement</button>
        </form>
        <p id="duo-summary" class="hint" role="status" aria-live="polite"></p>
        <label>Frame being edited<select id="active-frame"><option value="outer">Outer frame</option></select></label>
        <p class="hint">Dimensions, cross-section, finish colors, artwork picker and paint targets apply to the selected frame or mat. Machining applies to wooden frames only. Inner frames are listed from outside inward.</p>
        <details id="optional-inserts" class="frame-options">
        <summary>Inner frames &amp; mat boards (optional)</summary>
        <p class="hint">New designs have only the outer frame. Add inner frames or choose mats here only if wanted.</p>
        <div class="button-row"><button id="add-inner">Add innermost frame</button><button id="remove-inner" disabled>Remove selected inner</button></div>
        <div class="button-row"><button id="move-inner-out" disabled>Move outward</button><button id="move-inner-in" disabled>Move inward</button></div>
        <label>Mat boards<select id="mat-count"><option value="0">None</option><option value="1">Single mat</option><option value="2">Double mats</option></select></label>
        <p class="hint">Regular 4-ply board defaults to about 1/16 inch thick per mat. Double mats have an upper border and a lower reveal, each with its own color. Boards stack against the artwork front, inside the innermost wooden frame.</p>
        </details>
        <h3 id="stock-target">Outer frame</h3>
        <form id="stock-form" class="fields">
          <label class="named-field full" hidden>Frame / mat name<input id="inner-name" maxlength="100" disabled required></label>
          <label><span id="stock-width-label">Molding width</span><input id="stock-width" type="number" step="any" min="0.0625" value="2" required></label>
          <label><span id="stock-thickness-label">Finished molding depth</span><input id="stock-thickness" type="number" step="any" min="0.0625" value="0.75" required></label>
          <label class="outer-field"><span id="opening-width-label">Outer frame opening width</span><input id="opening-width" type="number" step="any" min="0.25" value="10" required></label>
          <label class="outer-field"><span id="opening-height-label">Outer frame opening height</span><input id="opening-height" type="number" step="any" min="0.25" value="8" required></label>
          <label class="inner-field" hidden>Gap from preceding frame, per side<input id="inner-gap" type="number" step="any" min="0" max="100" disabled required></label>
          <label class="inner-field" hidden>Front setback from outer frame<input id="inner-setback" type="number" step="any" min="0" max="100" disabled required></label>
          <label class="mat-field full" hidden>Mat board thickness preset<select id="mat-thickness-preset" disabled>
            <option value="0.0625">Regular 4-ply — approximately 1/16 inch</option>
            <option value="0.125">8-ply — approximately 1/8 inch</option><option value="custom">Custom thickness above</option>
          </select></label>
          <label class="mat-field check full" hidden><input id="mat-bevel" type="checkbox" disabled> 45-degree white-core bevel</label>
          <button class="full" type="submit">Apply dimensions</button>
        </form>
        <div id="loading-controls">
          <form id="loading-form" class="fields">
            <label class="full">Frame loading style<select id="loading-style"><option value="custom">Custom / existing profile</option><option value="floater">Floater — front loader, glued L</option><option value="back-loader">Back loader — rear rabbet</option></select></label>
            <label class="floater-field full" hidden>Upright/support joint<select id="floater-joint" disabled><option value="butt">Butt joint — no recess in upright</option><option value="recessed">Recessed lap — thicker upright required</option></select></label>
            <label class="floater-field full" hidden>Upright wall width (in)<input id="upright-width" type="number" step="any" min="0.001" max="100" value="0.5" disabled required></label>
            <label class="floater-field" hidden>Support inward projection (in)<input id="support-projection" type="number" step="any" min="0.75" max="100" value="0.75" disabled required></label>
            <label class="floater-field" hidden>Support thickness (in)<input id="support-thickness" type="number" step="any" min="0.25" max="100" value="0.25" disabled required></label>
            <label class="floater-recessed-field full" hidden>Glue overlap under upright (in)<input id="glue-overlap" type="number" step="any" min="0.25" max="100" value="0.25" disabled required></label>
            <label class="back-loader-field" hidden>Rear rabbet width (in)<input id="rabbet-width" type="number" step="any" min="0.001" max="100" value="0.25" disabled required></label>
            <label class="back-loader-field" hidden>Rear rabbet depth (in)<input id="rabbet-depth" type="number" step="any" min="0.001" max="100" value="0.375" disabled required></label>
            <button class="full" type="submit">Apply loading style</button>
          </form>
          <p class="hint">Butt joints leave the upright unnotched, including 1/8-inch walls. The support meets its inside face: at least 3/4 inch wide and 1/4 inch thick, with at least 1/4 inch of vertical glue contact. Recessed laps add at least 1/4 inch of overlap to strip width and need 1/4 inch of outside cover. Both pieces have 45-degree mitered corners.</p>
          <p class="hint">Floater only: applying the style sets molding width to upright width plus support projection, and upright height to artwork/mounting stack plus support plus 1/8 inch. Art/mounting/support changes recalculate the height and lumber trim. Openings stay unchanged. Custom removes the construction preset and any shadow-box glazing, not the mounting boards. Minimum dimensions do not certify strength.</p>
          <p id="loading-summary" class="hint" role="status" aria-live="polite"></p>
        </div>
        <details id="lumber-controls" class="frame-options" open>
          <summary>Source lumber — actual width &amp; thickness</summary>
          <p class="hint">For the selected wooden frame only. Enter actual lumber dimensions, not nominal sizes such as “2 x 4”. This shows material to remove; it does not change your molding.</p>
          <form id="lumber-form" class="fields">
            <label class="full">Actual lumber size preset<select id="lumber-preset"><option value="custom">Custom dimensions below</option><option value="0.75,1.5">0.75 x 1.5 in (1x2)</option><option value="0.75,2.5">0.75 x 2.5 in (1x3)</option><option value="0.75,3.5">0.75 x 3.5 in (1x4)</option><option value="1.5,3.5">1.5 x 3.5 in (2x4)</option></select></label>
            <label>Source lumber width (inches)<input id="lumber-width" type="number" step="any" min="0.001" max="100" required></label>
            <label>Source lumber thickness (inches)<input id="lumber-thickness" type="number" step="any" min="0.001" max="100" required></label>
            <label id="lumber-kerf-field" class="full" hidden>Saw kerf for shared-blank layout (inches)<input id="lumber-kerf" type="number" step="any" min="0.001" max="100" value="0.125" disabled required></label>
            <button id="swap-lumber" class="full" type="button">Rotate lumber 90 degrees (swap dimensions)</button>
            <button class="full" type="submit">Show lumber cut-away</button>
          </form>
          <button id="clear-lumber" type="button" disabled>Remove lumber reference</button>
          <p class="hint">Orange shows wood not retained. Floater upright and cross piece share a cutting diagram only when their blanks fit with the entered saw kerf; otherwise two separate cutaways are shown. The assembled profile stays visible. Allow separately for board lengths, end trimming and safe cutting.</p>
        </details>
        <p id="inner-dimensions" class="hint"></p>
        <p class="hint">Each inner frame fits inside the preceding clear opening minus its gap, with four independently shaped, mitered rails. Zero setback aligns front faces. Positive setback recesses the front, measured from the OUTER frame, not the preceding frame. Dimensions are before machining; joinery is not checked.</p>
        <p class="hint">X runs from the outer edge toward the picture. Y runs down from the top face. Stock origin is the upper-left corner.</p>
      </section>
      <section><details id="machining">
        <summary>Machining operations (optional)</summary>
        <p id="machining-status" class="hint"></p>
        <div class="tabs" role="group" aria-label="Operation type">
          <button id="straight-tab" class="active" aria-pressed="true">Straight cut</button>
          <button id="router-tab" aria-pressed="false">Router pass</button>
        </div>
        <form id="line-form">
          <label>Define by<select id="line-mode"><option value="angle">Start, angle &amp; depth</option>
            <option value="endpoints">Start &amp; end points</option></select></label>
          <div class="fields compact">
            <label>Start X<input id="line-x1" type="number" step="any" value="0.25" required></label>
            <label>Start Y<input id="line-y1" type="number" step="any" value="0" required></label>
            <label class="angle-field">Angle (degrees)<input id="line-angle" type="number" min="0.1" max="89.9" step="any" value="45" required></label>
            <label class="angle-field">Vertical depth<input id="line-depth" type="number" min="0.001" step="any" value="0.375" required></label>
            <label class="endpoint-field" hidden>End X<input id="line-x2" type="number" step="any" value="0.625" disabled></label>
            <label class="endpoint-field" hidden>End Y<input id="line-y2" type="number" step="any" value="0.375" disabled></label>
          </div>
          <label>Remove wood<select id="line-remove"><option value="above">Above the segment (toward top)</option>
            <option value="below">Below the segment (toward back)</option></select></label>
          <p class="hint">Angle is measured down from +X. The cut is restricted to the segment's X span; it is not an infinite cutting plane.</p>
          <button class="primary full" type="submit">Add straight cut</button>
        </form>
        <form id="router-form" hidden>
          <label>Router bit<select id="pass-bit"></select></label>
          <div class="fields compact">
            <label>Left envelope X<input id="pass-x" type="number" step="any" value="0" required></label>
            <label>Deepest tip Y<input id="pass-y" type="number" step="any" value="0.25" required></label>
          </div>
          <label>Entry face<select id="pass-face"><option value="top">Top (Y measured from top)</option>
            <option value="back">Back (Y measured up from back)</option></select></label>
          <label class="check"><input id="pass-mirror" type="checkbox"> Mirror cutter left / right</label>
          <svg id="cutter" viewBox="0 0 360 160" aria-label="Selected bit cutting envelope"></svg>
          <p id="bit-caption" class="hint"></p>
          <button class="primary full" type="submit">Add router pass</button>
        </form>
        <ol id="operations" class="operations"></ol>
        <button id="undo" class="full">Undo last operation</button>
      </details>
      </section>
      <section><details id="bit-library"><summary>Router bit library (optional)</summary>
        <label>Edit saved bit<select id="library-bit"></select></label>
        <form id="bit-form">
          <label>Bit name<input id="bit-name" maxlength="100" required></label>
          <label>Profile<select id="bit-kind">${Object.entries(bitLabels).map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
          <div class="fields compact">
            <label>Cutter diameter<input id="bit-diameter" type="number" step="any" min="0.001" required></label>
            <label>Cutting height<input id="bit-height" type="number" step="any" min="0.001" required></label>
            <label id="radius-field">Profile radius<input id="bit-radius" type="number" step="any" min="0.001"></label>
            <label id="radius2-field">Second ogee radius<input id="bit-radius2" type="number" step="any" min="0.001"></label>
            <label id="vangle-field">Included V angle<input id="bit-angle" type="number" step="any" min="1" max="179"></label>
          </div>
          <p class="hint">Ogee uses two tangent quarter-circle arcs. Total radial width and profile height = R1 + R2. Cove / round-over use one radius. These are idealized cutting envelopes, not CNC instructions.</p>
          <div class="button-row"><button type="submit">Save bit</button><button id="new-bit" type="button">Save as new</button></div>
          <p class="hint">Saved operations keep their original bit dimensions. Editing a library bit affects new passes only.</p>
        </form>
      </details>
      </section>
    </aside>
    <div class="preview-column">
      <section class="view-panel">
        <div class="view-heading"><div><p class="eyebrow">ASSEMBLED PREVIEW</p><h2>Your assembled frame.</h2></div>
          <div class="button-row"><button id="front-view">Front</button><button id="orbit-view">Perspective</button></div></div>
        <div id="scene"><span id="scene-help">Drag to rotate &bull; Scroll to zoom &bull; Right-drag to pan</span></div>
        <div class="view-footer"><span id="dimensions"></span><span>45&deg; mitered corners</span></div>
        <div id="preview-resize" role="separator" aria-label="Resize preview height" aria-controls="scene" aria-orientation="horizontal" tabindex="0">Drag to resize preview <span aria-hidden="true">↕</span></div>
      </section>
      <section class="appearance">
        <div class="finish-section">
          <div class="section-title"><span>03</span><h2>Finish color</h2></div>
          <p id="finish-target" class="hint"></p>
          <div class="tabs" role="group" aria-label="Color selection mode">
            <button id="chromatic-mode" class="active" aria-pressed="true" aria-controls="chromatic-panel">Chromatic</button>
            <button id="monochromatic-mode" aria-pressed="false" aria-controls="monochromatic-panel">Monochromatic</button>
            <button id="wood-mode" aria-pressed="false" aria-controls="wood-panel">Wood &amp; finish</button>
          </div>
          <div id="wood-panel" hidden>
            <p class="hint">Real wood photographs or clearly labeled generated grain, with approximate shade, flame, stain and varnish overlays. Not a calibrated product swatch, stain-matching formula, aging simulation or safe flaming procedure. Each wooden frame keeps independent settings; mats use solid colors.</p>
            <label class="full">Wood species / grade<select id="wood-species">${Object.entries(woods).sort(([, a], [, b]) => a.name.localeCompare(b.name, 'en')).map(([id]) => `<option value="${id}">${woodListLabel(id)}</option>`).join('')}</select></label>
            <details id="wood-comparison" open>
              <summary>Wood list / parameters beside each name</summary>
              <div class="fields wood-comparison-filters">
                <label class="wood-filter-wide">Search wood names<input id="wood-search" type="search"></label>
                <label class="wood-filter-wide">Filter workability<select id="wood-filter-work"><option value="all">All workability categories</option>${Object.entries(workabilityLabels).map(([id, label]) => `<option value="${id}">${label}${id === 'moderate' || id === 'demanding' ? ' or easier' : ''}</option>`).join('')}</select></label>
                <label>Min cost (USD/BF)<input id="wood-min-cost" type="number" min="0" step="0.01"></label>
                <label>Max cost (USD/BF)<input id="wood-max-cost" type="number" min="0" step="0.01"></label>
                <label>Min Janka (lbf)<input id="wood-min-janka" type="number" min="0" step="1"></label>
                <label>Max Janka (lbf)<input id="wood-max-janka" type="number" min="0" step="1"></label>
                <label class="wood-filter-wide">Filter stain behavior<select id="wood-filter-stain"><option value="all">All stain categories</option>${Object.entries(stainBehaviorLabels).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
                <label class="wood-filter-wide">Filter splinter tendency<select id="wood-filter-splinter"><option value="all">All splinter categories</option><option value="exclude-prone">Exclude known splinter-prone (unrated woods may remain)</option>${Object.entries(splinteringLabels).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
                <label class="wood-filter-wide">Sort woods by<select id="wood-sort"><option value="name">Wood name</option><option value="cost">Cost</option><option value="workability">Workability</option><option value="janka">Dent resistance</option><option value="staining">Stain behavior</option><option value="splintering">Splinter tendency</option></select></label>
                <label class="wood-filter-wide">Sort direction<select id="wood-sort-direction"><option value="ascending">Ascending</option><option value="descending">Descending</option></select></label>
                <button id="wood-filter-clear" class="full" type="button">Clear wood filters</button>
              </div>
              <p class="hint">Workability filters 1–3 include that rating and easier ratings. Variable (4) and Unverified (5) filter only their own category; they are not difficulty ranks. See detailed machining/sanding/cross-sawing notes below.</p>
              <p id="wood-comparison-count" class="hint" role="status"></p>
              <div style="overflow:auto;max-height:420px"><table><thead><tr><th scope="col" id="wood-col-name">Wood / select</th><th scope="col" id="wood-col-cost">USD/BF</th><th scope="col" id="wood-col-workability">Workability overview</th><th scope="col" id="wood-col-janka">Janka lbf</th><th scope="col" id="wood-col-staining">Stain behavior</th><th scope="col" id="wood-col-splintering">Splinter tendency</th></tr></thead><tbody id="wood-comparison-rows"></tbody></table></div>
              <p class="hint">Reference values or your project overrides, not guaranteed current quotes. Higher Janka means greater resistance to indentation, not scratch resistance or easier machining. Unknown values sort last in either direction; applying a numeric range excludes woods with an unknown value in that range. Variable/unverified workability sorts after Easy, Moderate and Demanding. A stain-conditioner category means a compatible trial is recommended, not a requirement for every stain system. Unrated splinter tendency does not mean low risk.</p>
            </details>
            <details id="wood-properties" open>
              <summary id="wood-properties-summary">Selected wood details / editable properties</summary>
              <p id="wood-properties-origin" class="hint"></p>
              <form id="wood-properties-form" class="fields">
                <label class="full">Cost per board foot (USD)<input id="wood-cost" type="number" min="0" step="0.01" placeholder="Unknown / supplier quote needed"></label>
                <label>Workability category<select id="wood-workability">${Object.entries(workabilityLabels).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
                <label>Dent resistance (Janka lbf)<input id="wood-janka" type="number" min="0" step="1" placeholder="Unknown / variable"></label>
                <label class="full">Stain behavior category<select id="wood-stain-behavior">${Object.entries(stainBehaviorLabels).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
                <label class="full">Splinter tendency category<select id="wood-splintering">${Object.entries(splinteringLabels).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
                <label class="full">Tool effort / edge wear<textarea id="wood-tools" rows="2" maxlength="2000"></textarea></label>
                <label class="full">Cross-grain splitting / tear-out<textarea id="wood-cross-grain" rows="2" maxlength="2000"></textarea></label>
                <label class="full">Stain acceptance / blotching<textarea id="wood-staining" rows="3" maxlength="2000"></textarea></label>
                <label class="full">Your wood / supplier notes<textarea id="wood-property-notes" rows="2" maxlength="2000"></textarea></label>
                <button type="submit">Apply wood properties</button><button id="wood-properties-reset" type="button">Restore reference values</button>
              </form>
              <p id="wood-price-reference" class="hint"></p>
              <p id="wood-photo-price" class="hint"></p>
              <p class="hint"><a id="wood-price-link" target="_blank" rel="noopener noreferrer">Supplier price reference</a></p>
              <p id="wood-work-reference" class="hint"></p><p id="wood-work-links" class="hint"></p>
              <p id="wood-dent-reference" class="hint"></p>
              <p class="hint">Prices are planning references, not current quotes: grade, rough thickness, region and supplier affect cost. No tax, shipping, bulk discount or waste allowance is included. 1 BF = 12 x 12 x 1 inches; 4/4 means 1-inch rough thickness, not the finished thickness. These properties do not change the modeled dimensions or finish/mixing formula.</p>
              <p class="hint">Working notes are qualitative guidance, not measured tool-life or cross-grain failure probabilities. Grain, knots, moisture and cutter condition matter. Clear-finishing success is not the same as uniform stain absorption. Use suitable dust protection and test cuts and the complete finish on matching scrap. <a href="${workabilitySource}" target="_blank" rel="noopener noreferrer">Workability definitions</a> · <a href="${stainPreparationSource}" target="_blank" rel="noopener noreferrer">Manufacturer blotching guidance</a></p>
            </details>
            <form id="wood-form" class="fields">
              <label class="full">Wood texture source<select id="wood-photo"></select></label>
              <div class="full">
                <button id="wood-photo-upload" type="button" aria-describedby="wood-photo-upload-status">Upload your own wood photo</button>
                <input id="wood-photo-file" type="file" accept="image/png,image/jpeg,image/webp" hidden>
                <p id="wood-photo-upload-status" class="hint" role="status" aria-live="polite"></p>
              </div>
              <label id="wood-turn-field">Photo rotation<select id="wood-turn"><option value="0">0 degrees</option><option value="1">90 degrees</option><option value="2">180 degrees</option><option value="3">270 degrees</option></select></label>
              <label id="wood-length-field">Photo repeat length (in)<input id="wood-length" type="number" min="0.1" max="100" step="0.1" value="8"></label>
              <label>Wood shade: darker to lighter<input id="wood-shade" type="range" min="-100" max="100" step="1" value="0"></label>
              <label>Grain contrast (photo: 100% = original)<input id="wood-grain" type="range" min="0" max="100" step="1" value="70"></label>
              <label class="full" for="wood-flame">Flaming / char intensity: <output id="wood-flame-value">0%</output><input id="wood-flame" type="range" min="0" max="100" step="1" value="0"></label>
              <label class="full">Commercial stain / dye<select id="wood-stain">${Object.entries(stains).map(([id, s]) => `<option value="${id}">${s.name}</option>`).join('')}</select></label>
              <label>Second stain color<select id="wood-second"></select></label>
              <label>Second color fraction (%)<input id="wood-blend" type="range" min="0" max="100" step="1" value="0"></label>
              <label class="full">Illustrative stain coverage (not a mixing dose)<input id="wood-strength" type="range" min="0" max="100" step="1" value="70"></label>
              <label class="full">Mixing method<select id="wood-method"><option value="straight">Straight stain / same-line color blend</option><option value="reduced">GF stain + GF Dye Stain Reducer</option><option value="glaze">GF 50:50 stain + High Performance varnish glaze</option></select></label>
              <label id="wood-reducer-field" hidden>Reducer fraction of final batch (%)<input id="wood-reducer" type="range" min="0" max="90" step="10" value="20"></label>
              <label>Final stain/glaze batch (ml)<input id="wood-batch" type="number" min="0.01" max="1000000" step="0.01" value="100" required></label>
              <label class="full">Commercial topcoat / varnish<select id="wood-topcoat">${Object.entries(topcoats).map(([id, t]) => `<option value="${id}">${t.name}</option>`).join('')}</select></label>
              <label class="full">Illustrative topcoat sheen<select id="wood-sheen">${Object.keys(sheenRoughness).map(s => `<option value="${s}">${s}</option>`).join('')}</select></label>
              <button class="full" type="submit">Apply wood &amp; finish</button>
            </form>
            <canvas id="wood-swatch" width="512" height="128" style="width:100%;height:96px" aria-label="Illustrative wood and finish sample"></canvas>
            <p id="wood-description" class="hint"></p>
            <p id="wood-photo-description" class="hint"></p>
            <p class="hint"><a id="wood-photo-source" href="${woodPhotoSource}" target="_blank" rel="noopener noreferrer">Photo: Anonimski, 16 wood samples</a> <a id="wood-photo-license" href="${woodPhotoLicense}" target="_blank" rel="noopener noreferrer">CC0 1.0 public-domain dedication</a></p>
            <p class="hint">Flame is shown before stain/topcoat. Coverage is a visual control, not a recipe dose. Batch quantities follow your selected proportions, not reverse calculation from RGB. Test the entire finish on matching scrap wood; natural variation, preparation, blotching, aging and char adhesion are not predicted. Do not mix water-based products with oil-based finishes. Varnish is a separate topcoat unless the explicit GF 50:50 recipe is selected.</p>
            <pre id="wood-recipe"></pre>
            <p class="hint"><a id="wood-source" target="_blank" rel="noopener noreferrer">Wood catalog source</a> <a id="wood-stain-source" target="_blank" rel="noopener noreferrer">Stain product</a> <a id="wood-topcoat-source" target="_blank" rel="noopener noreferrer">Topcoat product</a> <a id="wood-recipe-source" target="_blank" rel="noopener noreferrer">Manufacturer mixing guidance</a></p>
            <p class="hint">Rockler catalog snapshot includes species sold as boards, veneers or turning blanks, not a guarantee of frame-length stock or current availability. Pine/whitewood, select pine, live oak and poplar are included by request; their Rockler listings have not been verified. Additional photo specimens are not Rockler stock claims. Photographs are not retailer images or calibrated finish swatches; generated patterns remain available for legacy designs and woods without a photo.</p>
          </div>
          <div id="chromatic-panel">
          <div id="spectrum" tabindex="0" role="group" aria-label="Continuous finish color spectrum" aria-describedby="spectrum-help">
            <span id="spectrum-marker"></span>
          </div>
          <p id="spectrum-help" class="hint">Click or drag anywhere: hue runs left to right, vivid colors to neutral top to bottom. Arrow keys adjust the point; Shift makes larger steps.</p>
          <label>Brightness<input id="brightness" type="range" min="0" max="100" step="0.1" value="100"></label>
          </div>
          <div id="monochromatic-panel" hidden>
            <p class="hint">Click or drag a band to choose a neutral finish. The enlarged light and dark ranges make subtle whites and blacks easier to select. Switching modes does not change your finish.</p>
            <label>Near-whites (80-100%)
              <input class="tone-band" id="tone-whites" type="range" min="80" max="100" step="0.1" value="100" style="--tone-start:#ccc;--tone-end:#fff">
            </label>
            <label>Full grayscale (0-100%)
              <input class="tone-band" id="tone-gray" type="range" min="0" max="100" step="0.1" value="100" style="--tone-start:#000;--tone-end:#fff">
            </label>
            <label>Near-blacks (0-20%)
              <input class="tone-band" id="tone-blacks" type="range" min="0" max="20" step="0.1" value="20" style="--tone-start:#000;--tone-end:#333">
            </label>
            <p class="hint">Left is darker; right is lighter. Arrow keys fine-tune; Home/End select each band's endpoints. Exact black and white are included.</p>
          </div>
          <div id="solid-finish-controls">
          <div id="palette" aria-label="Finish color grid"></div>
          <label class="color-label">Custom finish<input id="finish" type="color" value="#906044"><output id="finish-code">#906044</output></label>
          <p class="hint">Solid-color mode uses a matte finish without glossy highlights. Wood &amp; finish mode adds illustrative grain, stain and topcoat effects.</p>
          </div>
        </div>
      </section>
      <section class="profile-panel">
        <div class="section-title"><span>XY</span><h2>Cross-section</h2><small id="profile-area"></small></div>
        <p id="profile-target" class="hint"></p>
        <svg id="profile" viewBox="0 0 900 280" role="img" aria-label="Molding cross-section with X and Y coordinates"></svg>
        <div class="legend"><span><i class="wood-key"></i><span id="material-legend">Remaining material</span></span><span><i class="stock-key"></i><span id="stock-legend">Original stock</span></span><span id="waste-legend" hidden><i class="waste-key"></i>Cut-away material</span><span>Outer edge &rarr; Picture edge</span></div>
        <p id="lumber-summary" class="hint" role="status" aria-live="polite"></p>
        <div id="piece-plans" hidden></div>
        <div id="leg-lengths">
          <h3 id="leg-target">Finished leg lengths</h3>
          <table id="leg-table" class="rail-length-table"><thead id="rail-headers"><tr><th>Leg</th><th>Outside long point (in)</th><th>Inside short point (in)</th></tr></thead><tbody id="rail-lengths"></tbody></table>
          <p id="miter-setback" class="hint"></p>
          <p class="hint">Nominal molding-blank lengths, with 45-degree miters at both ends, before shaping the profile. Allow separately for saw kerf, end trimming and defects. Machined edges may recede from the nominal blank edges. No board-length allocation or automatic machining is added.</p>
        </div>
      </section>
      <section class="paint-panel">
        <div class="section-title"><span>04</span><h2>Paint matching &amp; mixing</h2></div>
        <p class="hint">No manufacturer tint formulas are bundled. Selecting a brand does not calibrate the color or produce its proprietary formula. A store should match a physical sample and make a test swatch.</p>
        <form id="paint-form">
          <div class="fields">
            <label>Paint company<select id="paint-brand">${paintBrands.map(b => `<option>${b}</option>`).join('')}</select></label>
            <label>Total batch quantity<input id="paint-batch" type="number" step="0.01" min="0.01" max="1000000" value="100" required></label>
            <label>Quantity units<select id="paint-unit"><option value="g">Grams (weight)</option><option value="ml">Milliliters (volume)</option></select></label>
          </div>
          <label class="check"><input id="paint-experimental" type="checkbox"> Show experimental CMY + black/white arithmetic</label>
          <button type="submit">Apply paint settings</button>
        </form>
        <p id="paint-target"></p>
        <button id="paint-card">Save color-target card</button>
        <h3>Email artwork, preview &amp; paint chip</h3>
        <p class="hint">Sends three attachments through your configured Gmail account: the original artwork, the current assembled frame view and a PNG chip for the selected frame/mat color. Only clicking Send transmits these images. The chip is a screen-color target, NOT a store tint formula.</p>
        <form id="email-form">
          <label>Recipient email<input id="email-recipient" type="email" maxlength="254" required autocomplete="email"></label>
          <button id="email-send" type="submit" disabled>Send artwork, frame preview &amp; paint chip</button>
        </form>
        <p id="email-status" class="hint" role="status" aria-live="polite">Checking local Gmail setup...</p>
        <p id="email-attachments" class="hint">Choose an artwork image to include all three attachments.</p>
        <details><summary>Gmail email setup (one time)</summary>
          <p class="hint">Save your project first. In the program folder, copy <code>.env.local.example</code> to <code>.env.local</code>. Edit it locally: set <code>GMAIL_SENDER</code> and <code>GMAIL_APP_PASSWORD</code>. This file contains a credential: keep it private, and never paste the password into chat or a project JSON.</p>
          <p class="hint">Use a 16-character Gmail app password, not your regular Google password. This requires two-step verification and an eligible account. <a href="https://support.google.com/accounts/answer/185833?hl=en" target="_blank" rel="noopener noreferrer">Google's app-password instructions</a>. Settings are used only by the local server. Editing settings may reload the app; reopen your saved project afterward.</p>
        </details>
        <button id="email-check" type="button">Check email setup</button>
        <div id="paint-experiment" hidden>
          <h3>Experimental only — not a paint-ready recipe</h3>
          <p class="hint">Idealized RGB channel decomposition, NOT a predictive pigment model. These normalized starting ratios ignore tint strength, opacity, binder and drying shifts; the resulting paint may look very different. Cyan/magenta/yellow are not red/blue/yellow. Use compatible materials from one product line for small test swatches only. No grams-to-ml conversion or brand-specific accuracy is implied.</p>
          <pre id="paint-estimate"></pre>
        </div>
        <h3>Supplied manufacturer / measured recipes</h3>
        <p class="hint">Import a JSON recipe list with source, product line, base, sheen, colorants and quantities. Data is user-supplied, not independently verified here. See the README for the format. Import replaces the current list; projects retain it.</p>
        <label class="file-label">Import recipe data<input id="paint-recipes" type="file" accept=".json,application/json"></label>
        <label>Supplied recipe<select id="paint-recipe"></select></label>
        <button id="paint-use-target">Use recipe target color</button>
        <pre id="paint-recipe-details"></pre>
      </section>
      <footer>VISUAL DESIGN STUDY &mdash; Verify tooling, workholding and joinery independently before machining.</footer>
    </div>
  </main>
  <input id="design-file" type="file" accept=".json,application/json" hidden>
  <dialog id="save-dialog" aria-labelledby="save-title">
    <form id="save-form">
      <h2 id="save-title">Save project</h2>
      <label>File name<input id="project-filename" type="text" maxlength="180" required></label>
      <p class="hint">Keep this name or enter a new one. The browser controls the download folder and may add a suffix if a file already exists.</p>
      <p id="save-error" role="alert"></p>
      <div class="button-row"><button id="save-cancel" type="button">Cancel</button><button type="submit">Save file</button></div>
    </form>
  </dialog>
  <dialog id="rectify-dialog" aria-labelledby="rectify-title">
    <form id="rectify-form">
      <h2 id="rectify-title">Make artwork rectangular</h2>
      <button id="rectify-cancel-selection" type="button" hidden>Cancel image selection</button>
      <p class="hint">Automatic detection may find a frame or background instead of the artwork. Check all four numbered corners. Select a corner and click its correct position, or edit its coordinates. The output fills the defined artwork dimensions without perspective skew.</p>
      <canvas id="rectify-canvas" aria-label="Original artwork with editable corner outline"></canvas>
      <div class="fields">
        <label class="full">Corner<select id="rectify-corner"><option value="0">1 — Top left</option><option value="1">2 — Top right</option><option value="2">3 — Bottom right</option><option value="3">4 — Bottom left</option></select></label>
        <label>X (% of image)<input id="rectify-x" type="number" min="0" max="100" step="any" required></label>
        <label>Y (% of image)<input id="rectify-y" type="number" min="0" max="100" step="any" required></label>
      </div>
      <p id="rectify-status" class="hint" role="status" aria-live="polite"></p>
      <div class="button-row"><button id="rectify-detect" type="button">Detect again</button><button id="rectify-cancel" type="button">Keep current image</button><button id="rectify-apply" type="submit">Apply correction</button></div>
    </form>
  </dialog>
`;

function el<T extends HTMLElement>(id: string) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing interface element: ${id}`);
  return node as T;
}
const input = (id: string) => el<HTMLInputElement>(id);
const select = (id: string) => el<HTMLSelectElement>(id);
const previewResize = el('preview-resize');
const previewScene = el('scene');
function syncPreviewResize() {
  const max = Math.max(120, window.innerHeight - 180);
  previewResize.setAttribute('aria-valuemin', '120');
  previewResize.setAttribute('aria-valuemax', String(max));
  previewResize.setAttribute('aria-valuenow', String(Math.round(previewScene.getBoundingClientRect().height)));
}
function setPreviewHeight(height: number) {
  const max = Math.max(120, window.innerHeight - 180);
  previewScene.style.setProperty('--preview-height', `${Math.min(max, Math.max(120, height))}px`);
  syncPreviewResize();
}
let previewDrag: { pointerId: number; y: number; height: number } | null = null;
previewResize.onpointerdown = event => {
  if (event.button !== 0) return;
  previewDrag = { pointerId: event.pointerId, y: event.clientY, height: previewScene.getBoundingClientRect().height };
  previewResize.setPointerCapture(event.pointerId);
  event.preventDefault();
};
previewResize.onpointermove = event => {
  if (previewDrag?.pointerId === event.pointerId) setPreviewHeight(previewDrag.height + event.clientY - previewDrag.y);
};
previewResize.onlostpointercapture = () => { previewDrag = null; };
previewResize.onkeydown = event => {
  const height = previewScene.getBoundingClientRect().height;
  if (event.key === 'ArrowUp') setPreviewHeight(height - 10);
  else if (event.key === 'ArrowDown') setPreviewHeight(height + 10);
  else if (event.key === 'Home') setPreviewHeight(120);
  else if (event.key === 'End') setPreviewHeight(window.innerHeight - 180);
  else return;
  event.preventDefault();
};
new ResizeObserver(syncPreviewResize).observe(previewScene);
window.addEventListener('resize', syncPreviewResize);
const num = (id: string) => {
  const value = input(id).valueAsNumber;
  if (!Number.isFinite(value)) throw new Error(`Enter a number for ${input(id).labels?.[0]?.textContent ?? id}.`);
  return value;
};
let design = initialDesign();
let activeFrameId = 'outer';
let spectrum = hexToHsv(design.finish);
let savedImage: ProjectImage | null = null;
let paint = defaultPaintSettings();
let recipes: PaintRecipe[] = [];
let woodPropertyOverrides: WoodPropertyOverrides = {};
let projectFilename = 'frame-project.json';
let projectLoadRequest = 0;
let pickingArtworkColor = false;
let gmailConfigured = false;
let emailSending = false;
let scene: FrameScene | null = null;
try {
  scene = new FrameScene(el('scene'));
} catch (error) {
  el('scene').textContent = '3D preview unavailable. Enable WebGL / hardware acceleration in your browser.';
  notify(error, true);
}
function notify(message: unknown, isError = false) {
  const text = message instanceof Error ? message.message : String(message);
  el('notice').textContent = text;
  el('notice').classList.toggle('error', isError);
}
function safe(action: () => void) {
  return () => { try { action(); } catch (error) { notify(error, true); } };
}
function activeMolding(): Design | InnerFrame {
  if (activeFrameId === 'outer') return design;
  const frame = design.innerFrames.find(frame => frame.id === activeFrameId);
  if (!frame) throw new Error('Select a wooden frame for machining operations.');
  return frame;
}
function activeMat() {
  return design.mats.find(mat => mat.id === activeFrameId);
}
function activeLayer(): Design | InnerFrame | MatBoard {
  return activeMat() ?? activeMolding();
}
function frameLabel() {
  if (activeFrameId === 'outer') return 'Outer frame';
  const index = design.innerFrames.findIndex(frame => frame.id === activeFrameId);
  if (index >= 0) return `Inner ${index + 1}: ${design.innerFrames[index].name}`;
  const mat = activeMat();
  if (!mat) throw new Error('Select an existing frame or mat.');
  return `${design.mats.length === 1 ? 'Single mat' : design.mats[0].id === mat.id ? 'Upper mat' : 'Lower mat'}: ${mat.name}`;
}
function commitMolding(changes: Partial<Pick<Design, 'stockWidth' | 'stockThickness' | 'finish' | 'operations' | 'lumber' | 'loading' | 'appearance'>>) {
  activeMolding();
  commit(activeFrameId === 'outer' ? { ...design, ...changes,
    ...(Object.hasOwn(changes, 'loading') && changes.loading?.kind !== 'back-loader' ? { shadowBox: undefined } : {}) }
    : { ...design, innerFrames: design.innerFrames.map(frame => frame.id === activeFrameId ? { ...frame, ...changes } : frame) });
}
function commitFinish(finish: string) {
  if (activeMat()) commit({ ...design, mats: design.mats.map(mat => mat.id === activeFrameId ? { ...mat, finish } : mat) });
  else {
    const appearance = activeMolding().appearance;
    commitMolding({ finish, ...(appearance ? { appearance: { ...appearance, mode: 'chromatic' } } : {}) });
  }
}
function selectedFinish() {
  return activeMat()?.finish ?? appearanceColor(activeMolding());
}
function syncFrames() {
  el('optional-inserts').hidden = !!design.duoFrame;
  select('active-frame').replaceChildren(new Option('Outer frame', 'outer'),
    ...design.innerFrames.map((frame, i) => new Option(`Inner ${i + 1}: ${frame.name}`, frame.id)),
    ...design.mats.map((mat, i) => new Option(`${i === 0 ? 'Upper' : 'Lower'} mat: ${mat.name}`, mat.id)));
  select('active-frame').value = activeFrameId;
  select('mat-count').value = `${design.mats.length}`;
  const index = design.innerFrames.findIndex(frame => frame.id === activeFrameId);
  el<HTMLButtonElement>('remove-inner').disabled = index < 0;
  el<HTMLButtonElement>('move-inner-out').disabled = index <= 0;
  el<HTMLButtonElement>('move-inner-in').disabled = index < 0 || index === design.innerFrames.length - 1;
  el<HTMLButtonElement>('add-inner').disabled = design.innerFrames.length >= 100;
  for (const id of ['stock-target', 'finish-target', 'profile-target']) el(id).textContent = frameLabel();
  el('stock-width-label').textContent = activeMat()
    ? (design.mats[0].id === activeFrameId ? 'Mat border width (per side)' : 'Lower mat reveal (per side)') : 'Molding width';
  el('stock-thickness-label').textContent = activeMat() ? 'Mat board thickness'
    : activeMolding().loading?.kind === 'floater' ? 'Finished upright height (automatic)'
    : design.duoFrame ? 'Selected frame height / depth' : 'Finished molding depth';
  const openingLabel = design.loading?.kind === 'floater' ? 'Outer back-support opening' : 'Outer frame opening';
  el('opening-width-label').textContent = `${openingLabel} width`;
  el('opening-height-label').textContent = `${openingLabel} height`;
  el('machining').parentElement!.hidden = !!activeMat();
  const layout = innerFrameLayouts(design).find(layer => layer.frame.id === activeFrameId);
  const mat = matLayouts(design).find(layer => layer.mat.id === activeFrameId);
  el('inner-dimensions').textContent = mat
    ? `Board size: ${mat.outerWidth.toFixed(3)} x ${mat.outerHeight.toFixed(3)} in. Back-edge opening: ${mat.openingWidth.toFixed(3)} x ${mat.openingHeight.toFixed(3)} in. Thickness presets apply when you apply dimensions.`
    : layout
    ? `Outer size: ${layout.outerWidth.toFixed(3)} x ${layout.outerHeight.toFixed(3)} in. Front opening: ${(layout.openingWidth + 2 * frontOpeningExpansion(layout.frame)).toFixed(3)} x ${(layout.openingHeight + 2 * frontOpeningExpansion(layout.frame)).toFixed(3)} in.`
    : `${design.innerFrames.length} inner frame(s). Adding frames reduces the clear opening; the image is not resized.`;
}
select('active-frame').onchange = safe(() => {
  setArtworkPicking(false);
  activeFrameId = select('active-frame').value;
  syncDimensions();
  refresh();
  notify(`Editing ${frameLabel()}. Applied dimensions and cuts are unchanged.`);
});
function syncDuoFields() {
  const kind = select('frame-arrangement').value;
  const duo = kind === 'duo-front' || kind === 'duo-back';
  el('duo-fields').hidden = !duo;
  el('duo-fields').querySelectorAll<HTMLInputElement>('input').forEach(field => { field.disabled = !duo; });
  document.querySelectorAll<HTMLElement>('.duo-back-field').forEach(field => {
    field.hidden = kind !== 'duo-back';
    field.querySelector<HTMLInputElement>('input')!.disabled = kind !== 'duo-back';
  });
}
select('frame-arrangement').onchange = syncDuoFields;
el('duo-form').onsubmit = async event => {
  event.preventDefault();
  try {
    const current = design, kind = select('frame-arrangement').value;
    if (kind === 'custom') {
      commit({ ...design, duoFrame: undefined });
      syncDimensions();
      notify('Duo construction removed. Existing profiles remain; inner frames now use the ordinary gap/setback layout.');
      return;
    }
    if (kind !== 'duo-front' && kind !== 'duo-back') throw new Error('Select a supported frame arrangement.');
    const mount = kind === 'duo-front' ? 'front' : 'back';
    const duoFrame: DuoFrame = { mount, boardThickness: num('duo-board-thickness'),
      holeClearance: num('duo-hole-clearance'), frontProjection: num('duo-front-projection'),
      finish: input('duo-board-color').value };
    const inner = design.duoFrame ? design.innerFrames[0] : undefined;
    const next: Design = { ...design, duoFrame, shadowBox: undefined, operations: design.duoFrame ? design.operations : [],
      mats: design.duoFrame ? design.mats : [],
      stockWidth: num('duo-outer-width'), stockThickness: num('duo-outer-depth'),
      openingWidth: num('duo-outside-width') - 2 * num('duo-outer-width'),
      openingHeight: num('duo-outside-height') - 2 * num('duo-outer-width'),
      imageWidth: num('duo-art-width'), imageHeight: num('duo-art-height'), imageThickness: num('duo-art-thickness'),
      loading: { kind: 'back-loader', rabbetWidth: num('duo-outer-rabbet-width'), rabbetDepth: num('duo-outer-rabbet-depth') },
      innerFrames: [{ id: inner?.id ?? crypto.randomUUID(), name: inner?.name ?? 'Duo inner frame',
        stockWidth: num('duo-inner-width'), stockThickness: num('duo-inner-depth'), gap: 0, frontSetback: 0,
        finish: inner?.finish ?? design.finish, operations: inner?.operations ?? [], ...(inner?.lumber ? { lumber: inner.lumber } : {}),
        ...(inner?.appearance ? { appearance: inner.appearance } : {}),
        loading: { kind: 'back-loader', rabbetWidth: num('duo-rabbet-width'), rabbetDepth: num('duo-rabbet-depth') } }] };
    buildProfile(next);
    const source = savedImage;
    const picture = source?.corners ? await projectPicture(source, next) : undefined;
    if (design !== current || savedImage !== source) throw new Error('Artwork or design changed while applying the Duo preset. Apply again.');
    commit(next, true, 'outer');
    if (picture) scene?.setImage(picture);
    syncDimensions();
    notify(`Duo ${mount === 'front' ? 'Front mount' : 'Back mount'} applied. Check the backboard and opening dimensions below.`);
  } catch (error) { notify(error, true); }
};
el('add-inner').onclick = safe(() => {
  let number = 1;
  while (design.innerFrames.some(frame => frame.name === `Inner frame ${number}`)) number++;
  const frame: InnerFrame = { id: crypto.randomUUID(), name: `Inner frame ${number}`,
    stockWidth: 0.25, stockThickness: 0.75, gap: 0, frontSetback: 0, finish: activeLayer().finish, operations: [] };
  commit({ ...design, innerFrames: [...design.innerFrames, frame] }, false, frame.id);
  setArtworkPicking(false);
  syncDimensions();
  notify('Innermost frame added and selected. Set its dimensions, optional cuts and finish. Check the image clearance below.');
});
el('remove-inner').onclick = safe(() => {
  if (!design.innerFrames.some(frame => frame.id === activeFrameId)) throw new Error('Select an inner frame to remove.');
  commit({ ...design, innerFrames: design.innerFrames.filter(frame => frame.id !== activeFrameId) }, false, 'outer');
  setArtworkPicking(false);
  syncDimensions();
  notify('Inner frame removed. Following frames now fit the preceding opening; their profiles and colors are unchanged.');
});
function moveInner(direction: number) {
  const index = design.innerFrames.findIndex(frame => frame.id === activeFrameId), destination = index + direction;
  if (index < 0 || destination < 0 || destination >= design.innerFrames.length) throw new Error('Cannot move the selected frame in that direction.');
  const frames = [...design.innerFrames];
  [frames[index], frames[destination]] = [frames[destination], frames[index]];
  commit({ ...design, innerFrames: frames });
  notify('Inner frame order updated. Check the clear opening and gaps; each frame keeps its profile and finish.');
}
el('move-inner-out').onclick = safe(() => moveInner(-1));
el('move-inner-in').onclick = safe(() => moveInner(1));
select('mat-count').onchange = safe(() => {
  const count = Number(select('mat-count').value);
  select('mat-count').value = `${design.mats.length}`;
  if (![0, 1, 2].includes(count)) throw new Error('Choose none, single or double mats.');
  const mats = design.mats.slice(0, count);
  while (mats.length < count) {
    const index = mats.length;
    mats.push({ id: crypto.randomUUID(), name: `Mat board ${index + 1}`, stockWidth: index === 0 ? 1 : 0.25,
      stockThickness: 0.0625, finish: index === 0 ? '#f5f0e7' : '#404946', bevel: true });
  }
  const target = count ? mats[count - 1].id : activeMat() ? 'outer' : activeFrameId;
  commit({ ...design, mats }, false, target);
  setArtworkPicking(false);
  syncDimensions();
  notify(`${count === 0 ? 'Mats removed' : count === 1 ? 'Single mat selected' : 'Double mats selected'}. Set each mat's width, thickness and color. Check the image clearance.`);
});
select('mat-thickness-preset').onchange = () => {
  if (select('mat-thickness-preset').value !== 'custom') input('stock-thickness').value = select('mat-thickness-preset').value;
};
input('stock-thickness').oninput = () => {
  if (activeMat()) select('mat-thickness-preset').value = ['0.0625', '0.125'].includes(input('stock-thickness').value)
    ? input('stock-thickness').value : 'custom';
};
function setArtworkPicking(enabled: boolean) {
  pickingArtworkColor = enabled;
  scene?.setColorPicking(enabled);
  const button = el<HTMLButtonElement>('pick-artwork-color');
  button.setAttribute('aria-pressed', String(enabled));
  button.classList.toggle('primary', enabled);
  button.textContent = enabled ? 'Cancel artwork color picking' : 'Pick frame color from artwork';
  el('scene-help').textContent = enabled ? 'Click an artwork spot. Escape cancels.'
    : 'Drag to rotate \u2022 Scroll to zoom \u2022 Right-drag to pan';
}
function syncArtworkPicker() {
  el<HTMLButtonElement>('correct-image').disabled = !savedImage || !scene;
  el<HTMLButtonElement>('original-image').disabled = !savedImage?.corners || !scene;
  el<HTMLButtonElement>('pick-artwork-color').disabled = !savedImage || !scene;
  syncEmailButton();
}
el('pick-artwork-color').onclick = safe(() => {
  if (pickingArtworkColor) {
    setArtworkPicking(false);
    notify('Artwork color picking cancelled. The finish is unchanged.');
    return;
  }
  if (!savedImage || !scene) throw new Error('Choose an artwork image before picking a color.');
  setArtworkPicking(true);
  el('scene').scrollIntoView({ block: 'center' });
  const canvas = el('scene').querySelector('canvas');
  if (canvas) {
    canvas.tabIndex = 0;
    canvas.focus({ preventScroll: true });
  }
  notify('Click a spot inside the artwork to use its color for the frame. Escape cancels.');
});
el('scene').addEventListener('click', event => {
  if (!pickingArtworkColor) return;
  safe(() => {
    if (!scene) throw new Error('3D preview is unavailable.');
    const finish = scene.pickArtworkColor(event.clientX, event.clientY);
    commitFinish(finish);
    setArtworkPicking(false);
    colorMode(hexToHsv(finish).s === 0);
    notify(`${frameLabel()} finish set to artwork color ${finish}. Save project to keep it.`);
  })();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && pickingArtworkColor) {
    event.preventDefault();
    setArtworkPicking(false);
    notify('Artwork color picking cancelled. The finish is unchanged.');
  }
});
const svgNS = 'http://www.w3.org/2000/svg';
function svgNode(tag: string, attrs: Record<string, string>, text = '') {
  const node = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.textContent = text;
  return node;
}
function svgPath(rings: Ring[], sx: (x: number) => number, sy: (y: number) => number) {
  return rings.map(ring => ring.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x)},${sy(y)}`).join(' ') + 'Z').join(' ');
}
function drawProfile(profile: MultiPolygon,
  molding: Pick<Design, 'stockWidth' | 'stockThickness' | 'finish' | 'loading'> = activeLayer(),
  lumber?: LumberDimensions, svg: Element = el('profile')) {
  svg.replaceChildren();
  const detailed = !!lumber || !!molding.loading;
  const component = svg.id !== 'profile';
  svg.setAttribute('viewBox', component ? '0 0 420 320' : detailed ? '0 0 900 320' : '0 0 900 280');
  const width = Math.max(molding.stockWidth, lumber?.width ?? 0);
  const thickness = Math.max(molding.stockThickness, lumber?.thickness ?? 0);
  const scale = Math.min((component ? 240 : detailed ? 650 : 780) / width, 170 / thickness);
  const sx = (x: number) => 70 + x * scale;
  const sy = (y: number) => 38 + y * scale;
  const divisions = Math.min(8, Math.floor(width * scale / 50));
  for (let i = 0; i <= divisions; i++) {
    const x = divisions ? width * i / divisions : width;
    svg.append(svgNode('line', { x1: `${sx(x)}`, x2: `${sx(x)}`, y1: '28',
      y2: `${sy(thickness) + 10}`, stroke: '#e1e4dc', 'stroke-width': '1' }));
    svg.append(svgNode('text', { x: `${sx(x)}`, y: `${sy(thickness) + 32}`, 'text-anchor': 'middle' }, x.toFixed(3)));
  }
  for (let i = 0; i <= 4; i++) {
    const y = thickness * i / 4;
    svg.append(svgNode('text', { x: '58', y: `${sy(y) + 4}`, 'text-anchor': 'end' }, y.toFixed(3)));
  }
  if (lumber) svg.append(svgNode('rect', { x: `${sx(0)}`, y: `${sy(0)}`, width: `${scale * lumber.width}`,
    height: `${scale * lumber.thickness}`, fill: '#f5ddc2', stroke: '#c16b32', 'stroke-width': '2', 'data-lumber': 'true' }));
  svg.append(svgNode('rect', { x: `${sx(0)}`, y: `${sy(0)}`, width: `${scale * molding.stockWidth}`,
    height: `${scale * molding.stockThickness}`, fill: lumber ? 'none' : '#f0e9df', stroke: '#818c86', 'stroke-dasharray': '5 4' }));
  for (const polygon of profile) svg.append(svgNode('path', { d: svgPath(polygon, sx, sy),
    fill: molding.finish, stroke: '#3e4c40', 'stroke-width': '1.6', 'fill-rule': 'evenodd' }));
  svg.append(svgNode('text', { x: '70', y: '20' }, 'X = 0, Y = 0'));
  svg.append(svgNode('text', { x: `${sx(width)}`, y: `${sy(thickness) + (detailed ? 82 : 58)}`,
    'text-anchor': 'end' }, 'X inward (inches)'));
  svg.append(svgNode('text', { x: '12', y: detailed ? '290' : '265' }, 'Y down'));
  if (lumber && lumber.width > molding.stockWidth) {
    const y = sy(thickness) + 48, left = sx(molding.stockWidth), right = sx(lumber.width);
    svg.append(svgNode('path', { d: `M${left},${y - 4}v8M${left},${y}H${right}M${right},${y - 4}v8`, stroke: '#c16b32', fill: 'none' }));
    svg.append(svgNode('text', { x: `${(left + right) / 2}`, y: `${y + 18}`, 'text-anchor': 'middle' },
      `Inside trim ${(lumber.width - molding.stockWidth).toFixed(3)} in`));
  }
  if (lumber && lumber.thickness > molding.stockThickness) {
    const x = sx(width) + 15, top = sy(molding.stockThickness), bottom = sy(lumber.thickness);
    svg.append(svgNode('path', { d: `M${x - 4},${top}h8M${x},${top}V${bottom}M${x - 4},${bottom}h8`, stroke: '#c16b32', fill: 'none' }));
    svg.append(svgNode('text', { x: `${x + 10}`, y: `${(top + bottom) / 2}` }, 'Back trim'));
    svg.append(svgNode('text', { x: `${x + 10}`, y: `${(top + bottom) / 2 + 18}` },
      `${(lumber.thickness - molding.stockThickness).toFixed(3)} in`));
  }
  const loading = molding.loading;
  if (loading?.kind === 'floater') {
    const wall = molding.stockWidth - loading.supportProjection, back = molding.stockThickness - loading.supportThickness;
    const overlap = floaterOverlap(loading);
    svg.append(svgNode('rect', { x: `${sx(wall - overlap)}`, y: `${sy(back)}`,
      width: `${scale * (loading.supportProjection + overlap)}`, height: `${scale * loading.supportThickness}`,
      fill: 'none', stroke: '#c16b32', 'stroke-width': '2', 'stroke-dasharray': '4 2', 'data-glue-joint': 'true' }));
    const labels = [loading.joint === 'butt' ? `Butt glue height ${loading.supportThickness.toFixed(3)} in` : `Glue lap ${overlap.toFixed(3)} in`,
      `Support ${(loading.supportProjection + overlap).toFixed(3)} x ${loading.supportThickness.toFixed(3)} in`,
      `Inward ${loading.supportProjection.toFixed(3)} in`, loading.joint === 'butt'
        ? `Unnotched wall ${wall.toFixed(3)} in` : `Outside cover ${(wall - overlap).toFixed(3)} in`];
    labels.forEach((text, i) => svg.append(svgNode('text', { x: `${Math.min(690, sx(width) + 25)}`, y: `${60 + i * 22}` }, text)));
  }
  if (loading?.kind === 'back-loader') {
    svg.append(svgNode('text', { x: '70', y: `${sy(thickness) + 55}` },
      `Rear rabbet ${loading.rabbetWidth.toFixed(3)} wide x ${loading.rabbetDepth.toFixed(3)} deep in`));
  }
  if (svg.id === 'profile') {
    el('waste-legend').hidden = !lumber;
    el('stock-legend').textContent = loading?.kind === 'floater' ? 'Assembled envelope (not a single blank)'
      : lumber ? 'Molding blank before shaping' : 'Original stock';
    el('profile-area').textContent = `${area(profile).toFixed(3)} sq in remaining`;
  }
}
function railRows(legs: { leg: string; longPoint: number; shortPoint: number }[],
  crossPieces?: { leg: string; longPoint: number; shortPoint: number; startingBlank: number }[]) {
  return legs.map((leg, index) => {
    const row = document.createElement('tr');
    const values = [leg.leg, leg.longPoint.toFixed(3), leg.shortPoint.toFixed(3)];
    if (crossPieces) {
      const cross = crossPieces[index];
      if (!cross || cross.leg !== leg.leg) throw new Error('Upright and cross-piece leg lengths do not match.');
      values.push(cross.longPoint.toFixed(3), cross.shortPoint.toFixed(3), cross.startingBlank.toFixed(3));
    }
    for (const value of values) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  });
}
function cutawayText(plan: ReturnType<typeof lumberCutaway>) {
  return plan.removedArea !== null
    ? `Inside-edge trim: ${plan.widthTrim.toFixed(3)} in. Back trim: ${plan.backTrim.toFixed(3)} in. Profile machining: ${plan.machiningArea.toFixed(3)} sq in; total cut-away cross-sectional area: ${plan.removedArea.toFixed(3)} sq in.`
    : `${plan.errors.join(' ')} No feasible cut-away plan.`;
}
function refreshLoading() {
  const mat = activeMat();
  el('loading-controls').hidden = !!mat;
  if (mat) return;
  const molding = activeMolding(), loading = molding.loading;
  const summary = el('loading-summary');
  summary.classList.remove('error');
  if (!loading) { summary.textContent = 'Custom profile; no loading construction preset applied.'; return; }
  const layout = innerFrameLayouts(design).find(layer => layer.frame.id === activeFrameId);
  const rearWidth = layout?.openingWidth ?? design.openingWidth, rearHeight = layout?.openingHeight ?? design.openingHeight;
  const expansion = 2 * frontOpeningExpansion(molding);
  const frontWidth = rearWidth + expansion, frontHeight = rearHeight + expansion;
  summary.textContent = `Front opening: ${frontWidth.toFixed(3)} x ${frontHeight.toFixed(3)} in. `
    + (loading.kind === 'floater'
      ? `Back-support opening: ${rearWidth.toFixed(3)} x ${rearHeight.toFixed(3)} in. Upright width: ${(molding.stockWidth - loading.supportProjection).toFixed(3)} in.`
      : `Rear loading recess: ${(rearWidth + 2 * loading.rabbetWidth).toFixed(3)} x ${(rearHeight + 2 * loading.rabbetWidth).toFixed(3)} in.`);
  if (loading.kind === 'floater' && loading.fitArt) {
    summary.textContent += ` Upright height: ${artworkStackThickness(design).toFixed(3)} artwork/mounting stack + ${loading.supportThickness.toFixed(3)} support + 0.125 top reveal = ${molding.stockThickness.toFixed(3)} in.`;
  }
  if (design.duoFrame && activeFrameId === 'outer') {
    summary.textContent += ' The rear rabbet retains the Duo backboard, not the smaller surface-mounted artwork or inner frame.';
    return;
  }
  if (activeFrameId !== (design.innerFrames.at(-1)?.id ?? 'outer')) return;
  const warnings: string[] = [];
  const retainedWidth = design.mounting?.width ?? design.imageWidth, retainedHeight = design.mounting?.height ?? design.imageHeight;
  if (loading.kind === 'floater') {
    if (retainedWidth > frontWidth || retainedHeight > frontHeight) warnings.push('Artwork/mounting boards are too large to front-load between the uprights.');
    if (retainedWidth <= rearWidth || retainedHeight <= rearHeight) warnings.push('The back support does not reach under the artwork/mounting boards on all four sides. Reduce the back-support opening or enlarge the supported area.');
  } else {
    if (retainedWidth > rearWidth + 2 * loading.rabbetWidth || retainedHeight > rearHeight + 2 * loading.rabbetWidth) warnings.push('Artwork/mounting boards are too large for the rear recess.');
    if (!design.mats.length && (retainedWidth <= frontWidth || retainedHeight <= frontHeight)) warnings.push('The front lip does not overlap the artwork/mounting boards on all four sides.');
    if (artworkStackThickness(design) + design.mats.reduce((sum, board) => sum + board.stockThickness, 0) + 0.01 > loading.rabbetDepth) warnings.push('Artwork/mounting/mat thickness exceeds the rear rabbet depth (including 0.01 in clearance).');
  }
  if (warnings.length) {
    summary.textContent += ` ${warnings.join(' ')}`;
    summary.classList.add('error');
  }
}
function refreshLumber(profile: MultiPolygon) {
  const mat = activeMat();
  el('material-legend').textContent = 'Remaining material';
  el('lumber-controls').hidden = !!mat;
  el('leg-lengths').hidden = !!mat;
  el('piece-plans').hidden = true;
  el('piece-plans').replaceChildren();
  el<HTMLButtonElement>('clear-lumber').disabled = !!mat || !activeMolding().lumber;
  const summary = el('lumber-summary');
  summary.classList.remove('error');
  if (mat) {
    summary.textContent = '';
    return;
  }
  const molding = activeMolding();
  const floater = molding.loading?.kind === 'floater';
  el('leg-target').textContent = `${floater ? 'Finished miters & equal starting blanks' : 'Finished leg lengths'} — ${frameLabel()}`;
  el('leg-table').classList.toggle('compact-legs', floater);
  el('rail-headers').innerHTML = floater
    ? '<tr><th rowspan="2">Leg</th><th colspan="2">Upright finished</th><th colspan="2">Cross piece finished</th><th rowspan="2">Starting blank<br>both (in)</th></tr><tr><th>Long (in)</th><th>Short (in)</th><th>Long (in)</th><th>Short (in)</th></tr>'
    : '<tr><th>Leg</th><th>Outside long point (in)</th><th>Inside short point (in)</th></tr>';
  el('miter-setback').textContent = `45-degree miter setback: ${molding.stockWidth.toFixed(3)} in from long point to short point at each end.`;
  el('rail-lengths').replaceChildren(...railRows(frameRailLengths(design, activeFrameId)));
  if (floater) {
    const pieces = moldingPieces(molding, profile), errors: string[] = [];
    const [upright, cross] = pieces;
    if (!upright || !cross) throw new Error('Floater upright or cross-piece geometry is missing.');
    el('rail-lengths').replaceChildren(...railRows(pieceRailLengths(design, activeFrameId, upright),
      pieceRailLengths(design, activeFrameId, cross)));
    el('miter-setback').textContent = `45-degree setback per end: upright ${upright.stockWidth.toFixed(3)} in; cross piece ${cross.stockWidth.toFixed(3)} in. Long = outside point; short = inside point.`;
    el('miter-setback').textContent += ` Cross-piece finished long points are ${(2 * cross.offsetX).toFixed(3)} in shorter than the upright${molding.loading?.kind === 'floater' && molding.loading.joint === 'butt'
      ? ' (twice the upright wall thickness)' : ' (twice the support inset, after glue overlap)'}. Start both pieces at the common blank length, plus extra end-trimming allowance; then cut their different finished miters. The starting-blank length is not the cross-piece final saw-stop setting.`;
    el('piece-plans').hidden = false;
    const shared = molding.lumber ? sharedLumberCutaway(molding.lumber, upright, cross) : null;
    if (shared && molding.lumber) {
      const card = document.createElement('div');
      card.className = 'piece-plan shared-plan';
      const title = document.createElement('h3');
      title.textContent = 'Upright + cross piece from one lumber cross-section';
      const diagram = svgNode('svg', { role: 'img', 'aria-label': 'Both floater pieces within one lumber blank', class: 'lumber-profile' });
      drawProfile(shared.profile, { stockWidth: shared.width, stockThickness: shared.thickness, finish: appearanceColor(molding) }, molding.lumber, diagram);
      const info = document.createElement('p');
      info.className = 'hint';
      info.textContent = `Source: ${molding.lumber.width.toFixed(3)} x ${molding.lumber.thickness.toFixed(3)} in. Upright: ${upright.stockWidth.toFixed(3)} x ${upright.stockThickness.toFixed(3)} in. Cross piece: ${cross.stockWidth.toFixed(3)} x ${cross.stockThickness.toFixed(3)} in, rotated 90 degrees for cutting. Saw kerf: ${shared.kerf.toFixed(3)} in. Total wood not retained (including kerf): ${shared.removedArea.toFixed(3)} sq in.`;
      card.append(title, diagram, info);
      el('piece-plans').append(card);
      summary.textContent = 'The assembled profile is above; the cutting layout below places both separate pieces in one source cross-section. Orange is drop-off/kerf. This checks cross-section fit only, not board-length allocation, cutting sequence, defects or safe workholding.';
      return;
    }
    for (const piece of pieces) {
      const card = document.createElement('div');
      card.className = 'piece-plan';
      const title = document.createElement('h3');
      title.textContent = piece === cross ? 'Cross piece (back support)' : 'Outside upright';
      const diagram = svgNode('svg', { role: 'img', 'aria-label': `${piece.name} lumber cross-section`, class: 'lumber-profile' });
      const cutting = piece === cross ? rotateCutaway(piece) : piece;
      drawProfile(cutting.profile, { ...cutting, finish: appearanceColor(molding) }, molding.lumber, diagram);
      const info = document.createElement('p');
      info.className = 'hint';
      info.textContent = `Piece blank: ${piece.stockWidth.toFixed(3)} x ${piece.stockThickness.toFixed(3)} in. 45-degree miter setback per end: ${piece.stockWidth.toFixed(3)} in. `;
      if (piece === cross) info.textContent += 'Cutting layout rotated 90 degrees; finished dimensions and lengths are unchanged. ';
      if (molding.lumber) {
        const plan = lumberCutaway(molding.lumber, cutting, cutting.profile);
        info.textContent += cutawayText(plan);
        if (!plan.fits) { info.classList.add('error'); errors.push(`${piece.name}: ${plan.errors.join(' ')}`); }
      }
      card.append(title, diagram, info);
      el('piece-plans').append(card);
    }
    summary.textContent = errors.length ? errors.join(' ') : 'Separate upright and cross-piece plans are below. The assembled profile is above.';
    if (molding.lumber) summary.textContent += ' The proposed shared-blank layouts do not fit with the saw kerf; each diagram uses a separate blank.';
    else summary.textContent += ' Enter actual lumber dimensions to show orange drop-off and check shared-blank fit.';
    summary.textContent += ' Each piece is compared separately with the entered lumber. This is not a layout proving both pieces can be recovered from one board; allow separately for kerf, trimming, defects and workholding.';
    summary.classList.toggle('error', errors.length > 0);
    return;
  }
  if (!molding.lumber) {
    summary.textContent = 'Enter the selected frame’s actual lumber width/thickness to show cut-away dimensions.';
    return;
  }
  const plan = lumberCutaway(molding.lumber, molding, profile);
  summary.classList.toggle('error', !plan.fits);
  if (!plan.fits) el('material-legend').textContent = 'Required profile (does not fit lumber)';
  summary.textContent = `Lumber: ${molding.lumber.width} x ${molding.lumber.thickness} in. ${cutawayText(plan)}`;
}
function refresh(resetView = false) {
  const profile = buildProfile(design);
  retainWoodPhotos(designWoodPhotos(design));
  const molding = activeLayer(), mat = activeMat();
  const matLayout = matLayouts(design).find(layer => layer.mat.id === activeFrameId);
  const operations = mat ? [] : activeMolding().operations;
  syncFrames();
  const selectedProfile = matLayout ? matProfile(matLayout) : activeFrameId === 'outer' ? profile
    : buildMoldingProfile(molding.stockWidth, molding.stockThickness, operations, activeMolding().loading);
  drawProfile(selectedProfile,
    matLayout ? { ...molding, stockWidth: (matLayout.outerWidth - matLayout.openingWidth) / 2 }
      : { ...molding, finish: selectedFinish() },
    mat || activeMolding().loading?.kind === 'floater' ? undefined : activeMolding().lumber);
  refreshLoading();
  refreshLumber(selectedProfile);
  scene?.update(design, profile);
  if (resetView) scene?.reset(design);
  const opening = clearOpening(design);
  el('dimensions').textContent = `${opening.width.toFixed(3)} x ${opening.height.toFixed(3)} in clear opening / ${design.openingWidth + 2 * design.stockWidth} x ${design.openingHeight + 2 * design.stockWidth} in outer`;
  input('finish').value = molding.finish;
  el('finish-code').textContent = molding.finish;
  syncSpectrum();
  syncWoodControls();
  refreshPaint();
  const imageLoading = (design.innerFrames.at(-1) ?? design).loading;
  el('picture-depth').textContent = `${design.imageThickness} in thick / ${design.duoFrame?.mount === 'front'
    ? 'surface mounted on solid Duo backboard' : imageLoading?.kind === 'floater'
    ? 'rests on floater support' : design.shadowBox ? 'behind shadow-box glazing' : imageLoading?.kind === 'back-loader' ? 'behind rear retaining lip / mats'
    : design.imageAlignment === 'front' ? 'front flush' : 'back aligned'}`;
  const gapX = (opening.width - design.imageWidth) / 2;
  el('assembly-summary').textContent = (design.mounting
    ? `Surface mount: ${design.imageThickness.toFixed(3)} paper + ${design.mounting.matboardThickness.toFixed(3)} matboard + 0.250 foamboard = ${artworkStackThickness(design).toFixed(3)} in. Boards: ${design.mounting.width.toFixed(3)} x ${design.mounting.height.toFixed(3)} in. ` : '')
    + (design.shadowBox ? `${glazingLabels[design.shadowBox.glazing]} glazing: ${design.shadowBox.glazingThickness.toFixed(3)} in thick; ${design.shadowBox.clearance.toFixed(3)} in behind-glazing clearance to the artwork.` : '');
  const board = duoBoardLayout(design);
  const inner = design.duoFrame ? innerFrameLayouts(design)[0] : undefined;
  el('duo-summary').textContent = board
    ? `Duo ${design.duoFrame!.mount === 'front' ? 'Front mount: solid board, surface-mounted artwork' : 'Back mount: inner frame passes through board'}. Backboard: ${board.width.toFixed(3)} x ${board.height.toFixed(3)} x ${board.thickness.toFixed(3)} in. `
      + (design.duoFrame!.mount === 'back'
        ? `Board hole: ${board.holeWidth.toFixed(3)} x ${board.holeHeight.toFixed(3)} in (${design.duoFrame!.holeClearance.toFixed(3)} beyond artwork per side). Front projection: ${design.duoFrame!.frontProjection.toFixed(3)} in. `
        : 'No backboard hole. Artwork and inner frame mount on the board front. ')
      + `Artwork / inner rear recess: ${design.imageWidth.toFixed(3)} x ${design.imageHeight.toFixed(3)} in. Visible frame opening: ${inner!.openingWidth.toFixed(3)} x ${inner!.openingHeight.toFixed(3)} in. Outer frame height/depth: ${design.stockThickness.toFixed(3)} in; inner: ${inner!.frame.stockThickness.toFixed(3)} in.`
    : '';
  const gapY = (opening.height - design.imageHeight) / 2;
  const clearance = (gap: number) => gap >= 0 ? `${gap.toFixed(3)} in gap` : `${(-gap).toFixed(3)} in overlap`;
  const inset = design.innerFrames.length > 0 || design.mats.length > 0;
  el('picture-gap').textContent = `At the innermost frame/mat opening — each left/right side: ${clearance(gapX)}. Each top/bottom side: ${clearance(gapY)}.`
    + (inset && (gapX < 0 || gapY < 0)
      ? ' Artwork overlaps the inner frame or mat: the preview crops the covered edges without resizing the image. Increase the outer opening or reduce frame/mat widths and gaps to show the whole image.' : '');
  el('picture-gap').classList.toggle('error', inset && (gapX < 0 || gapY < 0));
  for (const swatch of el('palette').querySelectorAll('button')) {
    swatch.setAttribute('aria-pressed', String(swatch.dataset.color === molding.finish));
  }
  const list = el('operations');
  list.replaceChildren();
  el('machining-status').textContent = `${frameLabel()}: ` + (operations.length
    ? `${operations.length} machining operation(s) applied. Collapsing this section keeps them applied.`
    : !mat && activeMolding().loading
    ? 'Construction preset applied; no additional machining operations.'
    : 'No machining applied. Use the rectangular profile as-is, or add cuts below.');
  for (const [index, op] of operations.entries()) {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = operationLabel(op);
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove operation ${index + 1}`);
    remove.onclick = safe(() => {
      commitMolding({ operations: activeMolding().operations.filter(o => o.id !== op.id) });
      notify('Operation removed.');
    });
    li.append(label, remove);
    list.append(li);
  }
  el<HTMLButtonElement>('undo').disabled = operations.length === 0;
}
function commit(next: Design, reset = false, frameId = activeFrameId) {
  next = fitFloaterHeights(next);
  buildProfile(next);
  if (frameId !== 'outer' && ![...next.innerFrames, ...next.mats].some(frame => frame.id === frameId)) throw new Error('Select an existing frame or mat.');
  design = next;
  activeFrameId = frameId;
  refresh(reset);
}
function syncLoadingFields() {
  const kind = select('loading-style').value;
  for (const [selector, shown] of [['.floater-field', kind === 'floater'], ['.back-loader-field', kind === 'back-loader'],
    ['.floater-recessed-field', kind === 'floater' && select('floater-joint').value === 'recessed']] as const) {
    document.querySelectorAll<HTMLElement>(selector).forEach(field => {
      field.hidden = !shown;
      field.querySelector<HTMLInputElement | HTMLSelectElement>('input,select')!.disabled = !shown;
    });
  }
}
function syncDimensions() {
  select('frame-arrangement').value = design.duoFrame ? `duo-${design.duoFrame.mount}` : 'custom';
  const duoInner = design.duoFrame ? design.innerFrames[0] : undefined;
  const outerRabbet = design.duoFrame && design.loading?.kind === 'back-loader' ? design.loading : undefined;
  const innerRabbet = duoInner?.loading?.kind === 'back-loader' ? duoInner.loading : undefined;
  for (const [id, value] of Object.entries({
    'duo-art-width': design.duoFrame ? design.imageWidth : 5,
    'duo-art-height': design.duoFrame ? design.imageHeight : 7,
    'duo-art-thickness': design.duoFrame ? design.imageThickness : 0,
    'duo-outside-width': design.duoFrame ? design.openingWidth + 2 * design.stockWidth : 11,
    'duo-outside-height': design.duoFrame ? design.openingHeight + 2 * design.stockWidth : 13,
    'duo-outer-width': design.duoFrame ? design.stockWidth : 0.75,
    'duo-outer-depth': design.duoFrame ? design.stockThickness : 0.75,
    'duo-board-thickness': design.duoFrame?.boardThickness ?? 0.25,
    'duo-board-color': design.duoFrame?.finish ?? '#ffffff',
    'duo-outer-rabbet-width': outerRabbet?.rabbetWidth ?? 0.25,
    'duo-outer-rabbet-depth': outerRabbet?.rabbetDepth ?? 0.375,
    'duo-inner-width': duoInner?.stockWidth ?? 0.5,
    'duo-inner-depth': duoInner?.stockThickness ?? 0.75,
    'duo-rabbet-width': innerRabbet?.rabbetWidth ?? 0.25,
    'duo-rabbet-depth': innerRabbet?.rabbetDepth ?? 0.375,
    'duo-hole-clearance': design.duoFrame?.holeClearance ?? 0.25,
    'duo-front-projection': design.duoFrame?.frontProjection ?? 0.125,
  })) input(id).value = `${value}`;
  syncDuoFields();
  const molding = activeLayer(), mat = activeMat();
  const inner = activeFrameId !== 'outer' && !mat, outer = activeFrameId === 'outer';
  input('stock-width').value = `${molding.stockWidth}`;
  input('stock-thickness').value = `${molding.stockThickness}`;
  const heightLoading = mat ? undefined : activeMolding().loading;
  input('stock-thickness').readOnly = heightLoading?.kind === 'floater' && !!heightLoading.fitArt;
  input('stock-width').min = mat ? '0.001' : '0.0625';
  input('stock-thickness').min = mat ? '0.001' : '0.0625';
  input('opening-width').value = `${design.openingWidth}`;
  input('opening-height').value = `${design.openingHeight}`;
  input('image-thickness').value = `${design.imageThickness}`;
  input('image-width').value = `${design.imageWidth}`;
  input('image-height').value = `${design.imageHeight}`;
  select('image-alignment').value = design.imageAlignment;
  if (design.loading?.kind === 'back-loader') select('image-alignment').value = 'rabbet';
  if (design.shadowBox) select('image-alignment').value = 'shadow-box';
  select('image-alignment').disabled = !!design.duoFrame || (design.innerFrames.at(-1) ?? design).loading?.kind === 'floater';
  select('image-alignment').options[2].textContent = design.loading?.kind === 'back-loader'
    ? `Regular: ${design.loading.rabbetWidth}-inch rear rabbet (depth adjustable)`
    : 'Regular: 1/4-inch rear rabbet (depth adjustable)';
  input('image-rabbet-depth').value = `${design.loading?.kind === 'back-loader' ? design.loading.rabbetDepth : 0.375}`;
  select('glazing-material').value = design.shadowBox?.glazing ?? 'glass';
  input('glazing-thickness').value = `${design.shadowBox?.glazingThickness ?? 0.125}`;
  input('shadow-clearance').value = `${design.shadowBox?.clearance ?? 1}`;
  select('mounting-style').value = design.mounting ? 'surface' : 'none';
  input('mounting-width').value = `${design.mounting?.width ?? design.imageWidth}`;
  input('mounting-height').value = `${design.mounting?.height ?? design.imageHeight}`;
  input('mounting-thickness').value = `${design.mounting?.matboardThickness ?? 0.0625}`;
  input('mounting-color').value = design.mounting?.finish ?? '#f6f1e4';
  syncMountingFields();
  syncImageRabbet();
  for (const [selector, shown] of [['.inner-field', inner && !design.duoFrame], ['.outer-field', outer],
    ['.named-field', !outer], ['.mat-field', !!mat]] as const) {
    document.querySelectorAll<HTMLElement>(selector).forEach(field => {
      field.hidden = !shown;
      field.querySelector<HTMLInputElement | HTMLSelectElement>('input,select')!.disabled = !shown;
    });
  }
  if (inner) {
    const frame = design.innerFrames.find(frame => frame.id === activeFrameId)!;
    input('inner-gap').value = `${frame.gap}`;
    input('inner-setback').value = `${frame.frontSetback}`;
  }
  if (!outer) input('inner-name').value = 'name' in molding ? molding.name : '';
  if (mat) {
    input('mat-bevel').checked = mat.bevel;
    select('mat-thickness-preset').value = [0.0625, 0.125].includes(mat.stockThickness) ? `${mat.stockThickness}` : 'custom';
  }
  input('lumber-width').disabled = !!mat;
  input('lumber-thickness').disabled = !!mat;
  if (!mat) {
    const loading = activeMolding().loading;
    select('loading-style').disabled = !!design.duoFrame;
    select('loading-style').value = loading?.kind ?? 'custom';
    select('loading-style').options[2].textContent = outer && design.shadowBox ? 'Shadow-box housing / rear rabbet' : 'Back loader — rear rabbet';
    select('floater-joint').value = loading?.kind === 'floater' ? loading.joint ?? 'recessed' : 'butt';
    input('upright-width').value = `${Math.max(0.125, molding.stockWidth - (loading?.kind === 'floater' ? loading.supportProjection : 0.75))}`;
    input('support-projection').value = `${loading?.kind === 'floater' ? loading.supportProjection : 0.75}`;
    input('support-thickness').value = `${loading?.kind === 'floater' ? loading.supportThickness : 0.25}`;
    input('glue-overlap').value = `${loading?.kind === 'floater' ? loading.glueOverlap : 0.25}`;
    input('rabbet-width').value = `${loading?.kind === 'back-loader' ? loading.rabbetWidth : 0.25}`;
    input('rabbet-depth').value = `${loading?.kind === 'back-loader' ? loading.rabbetDepth : 0.375}`;
    syncLoadingFields();
    input('lumber-width').value = `${activeMolding().lumber?.width ?? 0.75}`;
    input('lumber-thickness').value = `${activeMolding().lumber?.thickness ?? 1.5}`;
    input('lumber-kerf').value = `${activeMolding().lumber?.kerf ?? 0.125}`;
    el('lumber-kerf-field').hidden = loading?.kind !== 'floater';
    input('lumber-kerf').disabled = loading?.kind !== 'floater';
    syncLumberPreset();
  }
}
select('loading-style').onchange = syncLoadingFields;
select('floater-joint').onchange = syncLoadingFields;
el('loading-form').onsubmit = event => {
  event.preventDefault();
  safe(() => {
    const kind = select('loading-style').value;
    let loading: LoadingStyle | undefined;
    if (kind === 'floater') {
      const joint = select('floater-joint').value;
      if (joint !== 'butt' && joint !== 'recessed') throw new Error('Select a supported floater joint.');
      loading = { kind, joint, fitArt: true, supportProjection: num('support-projection'),
        supportThickness: num('support-thickness'), glueOverlap: num('glue-overlap') };
    }
    else if (kind === 'back-loader') loading = { kind, rabbetWidth: num('rabbet-width'), rabbetDepth: num('rabbet-depth') };
    else if (kind !== 'custom') throw new Error('Select a supported loading style.');
    commitMolding({ loading, ...(loading?.kind === 'floater'
      ? { stockWidth: num('upright-width') + loading.supportProjection } : {}) });
    syncDimensions();
    notify(`Loading style applied to ${frameLabel()}. Check the opening, support contact and piece lengths.`);
  })();
};
el('lumber-form').onsubmit = event => {
  event.preventDefault();
  safe(() => {
    const lumber = { width: num('lumber-width'), thickness: num('lumber-thickness'),
      ...(activeMolding().loading?.kind === 'floater' ? { kerf: num('lumber-kerf') } : {}) };
    commitMolding({ lumber });
    syncDimensions();
    const molding = activeMolding();
    const profile = buildMoldingProfile(molding.stockWidth, molding.stockThickness, molding.operations, molding.loading);
    const errors = moldingPieces(molding, profile).flatMap((piece, index) => {
      const cutting = molding.loading?.kind === 'floater' && index === 1 ? rotateCutaway(piece) : piece;
      const plan = lumberCutaway(lumber, cutting, cutting.profile);
      return plan.errors.map(error => `${piece.name}: ${error}`);
    });
    notify(errors.length ? errors.join(' ') : `Lumber cut-away updated for ${frameLabel()}. The molding is unchanged.`, errors.length > 0);
  })();
};
el('clear-lumber').onclick = safe(() => {
  commitMolding({ lumber: undefined });
  syncDimensions();
  notify('Lumber reference removed from the selected frame. The molding is unchanged.');
});
function syncLumberPreset() {
  const size = `${num('lumber-width')},${num('lumber-thickness')}`;
  select('lumber-preset').value = [...select('lumber-preset').options].some(option => option.value === size) ? size : 'custom';
}
select('lumber-preset').onchange = safe(() => {
  if (select('lumber-preset').value === 'custom') return;
  const [width, thickness] = select('lumber-preset').value.split(',').map(Number);
  if (!width || !thickness) throw new Error('Select a valid lumber preset.');
  input('lumber-width').value = `${width}`;
  input('lumber-thickness').value = `${thickness}`;
});
el('swap-lumber').onclick = safe(() => {
  const width = num('lumber-width'), thickness = num('lumber-thickness');
  input('lumber-width').value = `${thickness}`;
  input('lumber-thickness').value = `${width}`;
  syncLumberPreset();
});
for (const id of ['lumber-width', 'lumber-thickness']) input(id).onchange = safe(syncLumberPreset);
function syncMountingFields() {
  const surface = select('mounting-style').value === 'surface';
  el('mounting-fields').hidden = !surface;
  el('mounting-fields').querySelectorAll<HTMLInputElement>('input').forEach(field => { field.disabled = !surface; });
}
select('mounting-style').onchange = syncMountingFields;
function syncImageRabbet() {
  const shadow = select('image-alignment').value === 'shadow-box';
  const regular = !design.duoFrame && (select('image-alignment').value === 'rabbet' || shadow);
  el('image-rabbet-field').hidden = !regular;
  input('image-rabbet-depth').disabled = !regular;
  el('shadow-fields').hidden = !shadow;
  el('shadow-fields').querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select').forEach(field => { field.disabled = !shadow; });
}
select('image-alignment').onchange = safe(() => {
  syncImageRabbet();
  if (select('image-alignment').value === 'shadow-box' && !design.shadowBox) {
    input('image-rabbet-depth').value = `${num('glazing-thickness') + num('shadow-clearance') + num('image-thickness')
      + (select('mounting-style').value === 'surface' ? num('mounting-thickness') + foamBackboardThickness : 0) + 0.01}`;
  }
});
el('picture-form').onsubmit = async event => {
  event.preventDefault();
  try {
    const current = design;
    const alignment = select('image-alignment').value;
    let loading = design.loading;
    let shadowBox: ShadowBox | undefined;
    if (alignment === 'shadow-box') {
      const glazing = select('glazing-material').value;
      if (!Object.hasOwn(glazingLabels, glazing)) throw new Error('Select a supported glazing material.');
      shadowBox = { glazing: glazing as GlazingKind, glazingThickness: num('glazing-thickness'), clearance: num('shadow-clearance') };
    }
    if (!design.duoFrame && (alignment === 'rabbet' || alignment === 'shadow-box')) {
      const rabbetWidth = loading?.kind === 'back-loader' ? loading.rabbetWidth : 0.25;
      if (design.stockWidth <= rabbetWidth) throw new Error(`A ${rabbetWidth}-inch rear rabbet needs wider molding to leave an outside wall. Increase molding width first.`);
      loading = { kind: 'back-loader', rabbetWidth, rabbetDepth: num('image-rabbet-depth') };
    } else if (!design.duoFrame && loading?.kind === 'back-loader') loading = undefined;
    let mounting: SurfaceMount | undefined;
    if (select('mounting-style').value === 'surface') mounting = { kind: 'surface', width: num('mounting-width'),
      height: num('mounting-height'), matboardThickness: num('mounting-thickness'), finish: input('mounting-color').value };
    else if (select('mounting-style').value !== 'none') throw new Error('Select a supported artwork mounting style.');
    const next = fitFloaterHeights({ ...design, loading, shadowBox, mounting, imageWidth: num('image-width'), imageHeight: num('image-height'),
      imageThickness: num('image-thickness'), imageAlignment: select('image-alignment').value === 'front' ? 'front' : 'back' });
    buildProfile(next);
    const source = savedImage;
    const picture = source?.corners ? await projectPicture(source, next) : undefined;
    if (savedImage !== source || design !== current) throw new Error('Artwork or design changed while updating dimensions. Apply the dimensions again.');
    commit(next);
    if (picture) scene?.setImage(picture);
    syncDimensions();
    notify('Image dimensions and alignment updated. Clearances are shown below; orbit to see the recessed gap.');
  } catch (error) { notify(error, true); }
};
el('stock-form').onsubmit = event => {
  event.preventDefault();
  safe(() => {
    const stock = { stockWidth: num('stock-width'), stockThickness: num('stock-thickness') };
    const next = activeMat()
      ? { ...design, mats: design.mats.map(mat => mat.id === activeFrameId
        ? { ...mat, ...stock, name: input('inner-name').value.trim(), bevel: input('mat-bevel').checked } : mat) }
      : activeFrameId === 'outer'
      ? { ...design, ...stock, openingWidth: num('opening-width'), openingHeight: num('opening-height') }
      : { ...design, innerFrames: design.innerFrames.map(frame => frame.id === activeFrameId
        ? { ...frame, ...stock, name: input('inner-name').value.trim(), gap: num('inner-gap'), frontSetback: num('inner-setback') } : frame) };
    commit(next, true);
    syncDimensions();
    notify(`${frameLabel()} dimensions updated. Check the innermost image clearance.`);
  })();
};
function addOperation(op: Operation) {
  if (activeMolding().operations.length >= 100) throw new Error('Maximum 100 operations per frame.');
  commitMolding({ operations: [...activeMolding().operations, op] });
  notify(`Operation added to ${frameLabel()}. Cross-section and its four mitered rails updated.`);
}
el('line-form').onsubmit = event => {
  event.preventDefault();
  safe(() => {
    const x1 = num('line-x1'), y1 = num('line-y1');
    const [x2, y2] = select('line-mode').value === 'angle'
      ? angleEndpoint(x1, y1, num('line-angle'), num('line-depth'))
      : [num('line-x2'), num('line-y2')];
    addOperation({ id: crypto.randomUUID(), kind: 'line', x1, y1, x2, y2,
      remove: select('line-remove').value === 'above' ? 'above' : 'below' });
  })();
};
select('line-mode').onchange = () => {
  const angle = select('line-mode').value === 'angle';
  document.querySelectorAll<HTMLElement>('.angle-field').forEach(node => {
    node.hidden = !angle;
    node.querySelector('input')!.required = angle;
    node.querySelector('input')!.disabled = !angle;
  });
  document.querySelectorAll<HTMLElement>('.endpoint-field').forEach(node => {
    node.hidden = angle;
    node.querySelector('input')!.required = !angle;
    node.querySelector('input')!.disabled = angle;
  });
};
function tab(router: boolean) {
  el('line-form').hidden = router;
  el('router-form').hidden = !router;
  el('straight-tab').classList.toggle('active', !router);
  el('router-tab').classList.toggle('active', router);
  el('straight-tab').setAttribute('aria-pressed', String(!router));
  el('router-tab').setAttribute('aria-pressed', String(router));
}
el('straight-tab').onclick = () => tab(false);
el('router-tab').onclick = () => tab(true);
function selectedBit() {
  const bit = design.bits.find(b => b.id === select('pass-bit').value);
  if (!bit) throw new Error('Select a router bit first.');
  return bit;
}
function previewBit() {
  const svg = el('cutter');
  svg.replaceChildren();
  const bit = selectedBit();
  const ring = cutterOutline({ id: '', kind: 'router', bit, x: 0, y: bit.height, mirror: false, face: 'top' }, bit.height);
  const width = bitWidth(bit);
  const scale = Math.min(270 / width, 105 / bit.height);
  svg.append(svgNode('path', { d: svgPath([ring], x => 45 + x * scale, y => 18 + y * scale),
    fill: '#b8c5c7', stroke: '#425c61', 'stroke-width': '2' }));
  svg.append(svgNode('text', { x: '45', y: '149' }, `${width.toFixed(3)} in cutting span / ${bit.height} in height`));
  el('bit-caption').textContent = `X is the left edge of the ${width.toFixed(3)} in cutting envelope; Y locates its deepest point from the selected entry face.`;
}
function syncBits(selectedId?: string) {
  for (const id of ['pass-bit', 'library-bit']) {
    const node = select(id), old = selectedId ?? node.value;
    node.replaceChildren(...design.bits.map(bit => new Option(bit.name, bit.id)));
    if (design.bits.some(bit => bit.id === old)) node.value = old;
  }
  fillBitForm();
  previewBit();
}
function bitFields() {
  const kind = select('bit-kind').value;
  el('radius-field').hidden = !['roundover', 'cove', 'ogee'].includes(kind);
  el('radius2-field').hidden = kind !== 'ogee';
  el('vangle-field').hidden = kind !== 'vgroove';
}
function fillBitForm() {
  const b = design.bits.find(bit => bit.id === select('library-bit').value);
  if (!b) return;
  input('bit-name').value = b.name;
  select('bit-kind').value = b.kind;
  input('bit-diameter').value = `${b.diameter}`;
  input('bit-height').value = `${b.height}`;
  input('bit-radius').value = `${b.radius}`;
  input('bit-radius2').value = `${b.radius2}`;
  input('bit-angle').value = `${b.angle}`;
  bitFields();
}
function saveBit(asNew: boolean) {
  if (asNew && design.bits.length >= 100) throw new Error('Maximum 100 saved bits.');
  const b: Bit = {
    id: asNew ? crypto.randomUUID() : select('library-bit').value,
    name: input('bit-name').value.trim(), kind: select('bit-kind').value as BitKind,
    diameter: num('bit-diameter'), height: num('bit-height'), radius: num('bit-radius'),
    radius2: num('bit-radius2'), angle: num('bit-angle'),
  };
  validateBit(b);
  design.bits = asNew ? [...design.bits, b] : design.bits.map(bit => bit.id === b.id ? b : bit);
  syncBits(b.id);
  notify('Bit saved. Existing passes retain the cutter dimensions they were created with.');
}
select('library-bit').onchange = fillBitForm;
select('bit-kind').onchange = bitFields;
select('pass-bit').onchange = safe(previewBit);
el('bit-form').onsubmit = event => { event.preventDefault(); safe(() => saveBit(false))(); };
el('new-bit').onclick = safe(() => saveBit(true));
el('router-form').onsubmit = event => {
  event.preventDefault();
  safe(() => {
    const op: RouterPass = { id: crypto.randomUUID(), kind: 'router', bit: { ...selectedBit() },
      x: num('pass-x'), y: num('pass-y'), mirror: input('pass-mirror').checked,
      face: select('pass-face').value === 'back' ? 'back' : 'top' };
    addOperation(op);
  })();
};
el('undo').onclick = safe(() => {
  commitMolding({ operations: activeMolding().operations.slice(0, -1) });
  notify('Last operation undone.');
});
function syncSpectrum() {
  const finish = activeLayer().finish;
  if (hsvToHex(spectrum) !== finish.toLowerCase()) {
    const next = hexToHsv(finish);
    spectrum = { h: next.s === 0 ? spectrum.h : next.h,
      s: next.v === 0 ? spectrum.s : next.s, v: next.v };
  }
  el('spectrum').style.setProperty('--shade', `${1 - spectrum.v}`);
  el('spectrum-marker').style.left = `${spectrum.h / 360 * 100}%`;
  el('spectrum-marker').style.top = `${(1 - spectrum.s) * 100}%`;
  input('brightness').value = `${spectrum.v * 100}`;
  input('brightness').setAttribute('aria-valuetext', `${Math.round(spectrum.v * 100)} percent`);
  const neutral = hexToHsv(finish).s === 0;
  for (const band of document.querySelectorAll<HTMLInputElement>('.tone-band')) {
    const level = spectrum.v * 100;
    band.value = `${Math.max(Number(band.min), Math.min(Number(band.max), level))}`;
    const selected = neutral && level >= Number(band.min) && level <= Number(band.max);
    band.classList.toggle('unselected-tone', !selected);
    band.setAttribute('aria-valuetext', selected
      ? `${finish}, ${level.toFixed(1)} percent brightness`
      : `${band.value} percent brightness; current finish is outside this band`);
  }
}
let monochromaticMode = false;
function colorMode(monochromatic: boolean) {
  monochromaticMode = monochromatic;
  const appearance = activeMat() ? undefined : activeMolding().appearance;
  if (appearance?.mode === 'wood') commitMolding({ appearance: { ...appearance, mode: 'chromatic' } });
  else syncWoodControls();
}
function syncWoodControls() {
  const a = activeMat() ? defaultWoodAppearance() : activeMolding().appearance ?? defaultWoodAppearance();
  const wood = !activeMat() && activeMolding().appearance?.mode === 'wood';
  syncWoodProperties(a.species);
  el('wood-panel').hidden = !wood;
  el('solid-finish-controls').hidden = wood;
  el('chromatic-panel').hidden = wood || monochromaticMode;
  el('monochromatic-panel').hidden = wood || !monochromaticMode;
  el<HTMLButtonElement>('wood-mode').disabled = !!activeMat();
  for (const [id, active] of [['chromatic-mode', !wood && !monochromaticMode],
    ['monochromatic-mode', !wood && monochromaticMode], ['wood-mode', wood]] as const) {
    el(id).classList.toggle('active', active);
    el(id).setAttribute('aria-pressed', String(active));
  }
  for (const [id, value] of Object.entries({
    'wood-species': a.species, 'wood-stain': a.stain, 'wood-method': a.method,
    'wood-topcoat': a.topcoat, 'wood-sheen': a.sheen,
  })) select(id).value = value;
  select('wood-sheen').replaceChildren(...Object.keys(sheenRoughness)
    .filter(s => a.topcoat !== 'gf-arm-r-seal' || s !== 'matte').map(s => new Option(s, s)));
  select('wood-sheen').value = a.sheen;
  select('wood-second').replaceChildren(new Option('None', 'none'),
    ...Object.entries(stains).filter(([id, s]) => id !== 'none' && id !== a.stain && s.family === stains[a.stain].family)
      .map(([id, s]) => new Option(s.name, id)));
  select('wood-second').value = a.secondStain;
  for (const [id, value] of Object.entries({
    'wood-shade': a.shade * 100, 'wood-grain': a.grain * 100, 'wood-flame': a.flame * 100,
    'wood-blend': a.blend * 100, 'wood-strength': a.strength * 100, 'wood-reducer': a.reducer * 100, 'wood-batch': a.batch,
  })) input(id).value = `${value}`;
  input('wood-blend').disabled = a.secondStain === 'none';
  select('wood-sheen').disabled = a.topcoat === 'none';
  select('wood-topcoat').disabled = a.method === 'glaze';
  el('wood-reducer-field').hidden = a.method !== 'reduced';
  input('wood-reducer').disabled = a.method !== 'reduced';
  el('wood-flame-value').textContent = `${Math.round(a.flame * 100)}%`;
  select('wood-photo').replaceChildren(new Option('Generated grain (not a photograph)', 'none'),
    ...[...builtInWoodPhotos].sort((a, b) => a.name.localeCompare(b.name, 'en')).map(p => new Option(`Photo: ${p.name}`, p.id)),
    ...(a.photo && !a.photo.builtin ? [new Option(`Your photo: ${a.photo.name}`, 'uploaded')] : []));
  select('wood-photo').value = a.photo?.builtin ?? (a.photo ? 'uploaded' : 'none');
  el('wood-photo-upload-status').textContent = a.photo && !a.photo.builtin
    ? `Uploaded wood photo: ${a.photo.name}. Included when the project is saved.`
    : 'No uploaded wood photo selected. PNG, JPEG or WebP; maximum 20 MB and 100 megapixels.';
  el('wood-photo-upload-status').classList.remove('error');
  el('wood-turn-field').hidden = el('wood-length-field').hidden = !a.photo;
  select('wood-turn').value = `${a.photo?.turn ?? 0}`;
  input('wood-length').value = `${a.photo?.length ?? 8}`;
  const builtInPhoto = builtInWoodPhotos.find(p => p.id === a.photo?.builtin);
  el('wood-photo-source').hidden = el('wood-photo-license').hidden = !a.photo?.builtin || !!builtInPhoto?.personal;
  const photoSource = el<HTMLAnchorElement>('wood-photo-source');
  const photoLicense = el<HTMLAnchorElement>('wood-photo-license');
  photoSource.href = builtInPhoto?.source ?? woodPhotoSource;
  photoSource.textContent = builtInPhoto?.attribution ?? 'Photo: Anonimski, 16 wood samples';
  photoLicense.href = builtInPhoto?.license ?? woodPhotoLicense;
  photoLicense.textContent = builtInPhoto?.licenseName ?? 'CC0 1.0 public-domain dedication';
  el('wood-photo-description').textContent = a.photo
    ? `${builtInPhoto?.personal ? 'Your local photograph' : a.photo.builtin ? 'Actual photographed specimen' : 'Your uploaded photograph'}: ${a.photo.name}. `
      + 'Rotation aligns grain along the rails; repeat length sets the visual scale, not a measured board size. '
      + 'Zero shade/flame, no stain/topcoat and 100% grain preserve the normalized photo colors. '
      + 'A photograph cannot predict a commercial finish or turn one species into another.'
    : 'Generated grain, not a real wood photograph. Select a built-in specimen or upload a face-grain photo (PNG, JPEG or WebP, up to 20 MB). Copies are resized locally; originals are not changed.';
  if (!wood) return;
  const canvas = el<HTMLCanvasElement>('wood-swatch'), ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create the wood preview.');
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  pixels.data.set(woodPixels(a, canvas.width, canvas.height, photoPixels(a.photo)));
  ctx.putImageData(pixels, 0, 0);
  el('wood-description').textContent = `${woods[a.species].name}; shade ${Math.round(a.shade * 100)}%; grain ${Math.round(a.grain * 100)}%; flaming ${Math.round(a.flame * 100)}%; coverage ${Math.round(a.strength * 100)}%. Representative screen color: ${selectedFinish()} (approximate).`;
  const ingredients = stainIngredients(a);
  el('wood-recipe').textContent = ingredients.length
    ? `${a.method === 'glaze' ? 'Published GF 50:50 stain/High Performance carrier ratio; color proportions below are user-selected.' : 'User-selected proportions, not a manufacturer target-color formula.'}\n`
      + ingredients.map(i => `${i.colorant}: ${i.quantity.toFixed(2)} ml`).join('\n')
      + `\nFinal batch: ${a.batch.toFixed(2)} ml. No weight/density conversion or RGB-to-stain matching.\n`
      + 'Test the selected mix, wood and complete finishing schedule before using it. Separate topcoats are not included in this stain batch.'
      + (a.method === 'glaze' ? '\nGF guidance: apply a High Performance base layer before the glaze, then protect with 2-3 topcoats. Follow the linked manufacturer instructions.' : '')
    : 'No stain selected. No stain mixing quantities. Apply any selected topcoat separately according to its manufacturer.';
  for (const [id, url] of [
    ['wood-source', woods[a.species].source], ['wood-stain-source', stains[a.stain].source],
    ['wood-topcoat-source', topcoats[a.topcoat].source],
    ['wood-recipe-source', a.stain === 'none' ? undefined : a.method === 'glaze' ? glazeSource : reducerSource],
  ] as const) {
    const link = el<HTMLAnchorElement>(id);
    link.hidden = !url;
    if (url) link.href = url;
    else link.removeAttribute('href');
  }
}
function syncWoodProperties(species: string) {
  const properties = woodPropertyOverrides[species] ?? defaultWoodProperties(species);
  const price = woodPrices[species], work = woodWorkingNotes[species];
  const custom = Object.hasOwn(woodPropertyOverrides, species);
  const amount = properties.costPerBF === null ? 'price unknown'
    : `${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(properties.costPerBF)}/BF`;
  el('wood-properties-summary').textContent = `Selected wood details: ${woods[species].name} / ${amount}${custom ? ' (your values)' : ' (reference)'}`;
  input('wood-cost').value = properties.costPerBF === null ? '' : String(properties.costPerBF);
  input('wood-janka').value = properties.jankaLbf === null ? '' : String(properties.jankaLbf);
  select('wood-workability').value = properties.workability;
  select('wood-stain-behavior').value = properties.stainBehavior;
  select('wood-splintering').value = properties.splintering;
  for (const [id, value] of [
    ['wood-tools', properties.tools], ['wood-cross-grain', properties.crossGrain],
    ['wood-staining', properties.staining], ['wood-property-notes', properties.notes],
  ]) el<HTMLTextAreaElement>(id).value = value;
  el('wood-properties-origin').textContent = custom
    ? 'Your editable project values. Changes apply to this wood throughout this project; save the project to keep them. Original references remain below.'
    : 'Prefilled reference guidance. Edit for your actual supplier, grade and experience; save the project to keep your edits. Blank price means unknown, not free.';
  el('wood-price-reference').textContent = price
    ? `Reference ${price.costPerBF.toFixed(2)} USD/BF. ${price.basis} The Wood Yard list updated December 2026; checked ${woodPriceDate}. In-store base pricing, subject to change; not a Rockler quote.`
    : `No verified USD/BF quote for this exact entry/grade in the checked supplier list (${woodPriceDate}). Enter your own quote; no other species or turning-blank price was substituted.`;
  el('wood-photo-price').textContent = photographedWoodPrices[species]
    ? `${photographedWoodPrices[species]} The unit is not printed; the rate may be USD/BF. Confirm with the seller. Photo date unknown; not the sortable reference price.`
    : '';
  const link = el<HTMLAnchorElement>('wood-price-link');
  link.hidden = !price;
  if (price) link.href = price.source;
  else link.removeAttribute('href');
  el('wood-work-reference').textContent = work
    ? `Wood Database reference, checked ${woodPriceDate}. ${work.basis} Stain-blotching cautions for pine, cherry, poplar, birch and maple also follow the linked General Finishes guidance.`
    : 'No species-specific working reference verified for this entry. Enter your own observations; generic or related-species claims have not been presented as measured facts.';
  el('wood-work-links').replaceChildren(...(work?.sources ?? []).map((source, i) => {
    const anchor = document.createElement('a');
    anchor.href = source;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = `${i ? ' / ' : ''}Working reference ${i + 1}`;
    return anchor;
  }));
  el('wood-dent-reference').textContent = woodJanka[species] !== undefined
    ? `Reference Janka: ${woodJanka[species].toLocaleString('en-US')} lbf, from the linked species reference, checked ${woodPriceDate}. ${work?.basis ?? ''} This is side-grain indentation hardness, not a cutter-wear or cross-cutting score. Workability/stain categories are qualitative planning labels, not measured failure rates.`
    : `No unique verified Janka value for this entry/product. ${species === 'curly-maple' ? 'Curly maple spans different maple species (the reference gives 700-1450 lbf); no midpoint was invented.' : species === 'bamboo' ? 'Laminated bamboo products vary; obtain the actual product rating.' : 'Enter a verified supplier/species value if available.'}`;
  renderWoodComparison();
}
function optionalWoodNumber(id: string) {
  if (input(id).validity.badInput) throw new Error(`Enter a valid number for ${input(id).labels?.[0]?.textContent ?? id}.`);
  return input(id).value.trim() === '' ? null : num(id);
}
function renderWoodComparison() {
  const workability = select('wood-filter-work').value, stainBehavior = select('wood-filter-stain').value;
  const splintering = select('wood-filter-splinter').value, sort = select('wood-sort').value;
  const direction = select('wood-sort-direction').value;
  if (workability !== 'all' && !isWorkability(workability)) throw new Error('Select a supported workability filter.');
  if (stainBehavior !== 'all' && !isStainBehavior(stainBehavior)) throw new Error('Select a supported stain filter.');
  if (splintering !== 'all' && splintering !== 'exclude-prone' && !isSplintering(splintering)) throw new Error('Select a supported splinter filter.');
  if (sort !== 'name' && sort !== 'cost' && sort !== 'workability' && sort !== 'janka' && sort !== 'staining' && sort !== 'splintering') throw new Error('Select a supported wood sort category.');
  if (direction !== 'ascending' && direction !== 'descending') throw new Error('Select a supported sort direction.');
  const query: WoodQuery = { search: input('wood-search').value, workability, stainBehavior, splintering, sort,
    descending: direction === 'descending',
    minCost: optionalWoodNumber('wood-min-cost'), maxCost: optionalWoodNumber('wood-max-cost'),
    minJanka: optionalWoodNumber('wood-min-janka'), maxJanka: optionalWoodNumber('wood-max-janka') };
  const rows = queryWoods(woodPropertyOverrides, query);
  const selected = activeMat() ? defaultWoodAppearance().species : activeMolding().appearance?.species ?? defaultWoodAppearance().species;
  const outside = !rows.some(row => row.species === selected);
  const options = rows.map(row => new Option(woodListLabel(row.species, woodPropertyOverrides), row.species));
  if (outside) {
    const current = new Option(`${woodListLabel(selected, woodPropertyOverrides)} (outside filters)`, selected);
    current.hidden = true;
    options.unshift(current);
  }
  if (!rows.length) {
    const empty = new Option('No woods match these filters', '');
    empty.disabled = true;
    options.push(empty);
  }
  select('wood-species').replaceChildren(...options);
  select('wood-species').value = selected;
  el('wood-comparison-count').textContent = `${rows.length} of ${Object.keys(woods).length} woods match in the dropdown and table. Parameters are shown beside every name; details are below.`
    + (outside ? ` Current wood ${woods[selected].name} is outside the filters; it remains on the frame until you select a match.` : '');
  for (const category of ['name', 'cost', 'workability', 'janka', 'staining', 'splintering']) {
    el(`wood-col-${category}`).setAttribute('aria-sort', sort === category ? query.descending ? 'descending' : 'ascending' : 'none');
  }
  el('wood-comparison-rows').replaceChildren(...rows.map(row => {
    const tr = document.createElement('tr'), name = document.createElement('td'), button = document.createElement('button');
    button.type = 'button';
    button.textContent = row.name;
    button.setAttribute('aria-pressed', String(row.species === selected));
    button.onclick = () => {
      select('wood-species').value = row.species;
      select('wood-species').dispatchEvent(new Event('change', { bubbles: true }));
    };
    name.append(button);
    tr.append(name);
    const p = row.properties;
    for (const text of [p.costPerBF === null ? 'Unknown' : p.costPerBF.toFixed(2), workabilityLabels[p.workability],
      p.jankaLbf === null ? 'Unknown / variable' : p.jankaLbf.toLocaleString('en-US'),
      stainBehaviorLabels[p.stainBehavior], splinteringLabels[p.splintering]]) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.append(td);
    }
    return tr;
  }));
  if (!rows.length) {
    const tr = document.createElement('tr'), td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = 'No woods match. Clear or widen the filters.';
    tr.append(td);
    el('wood-comparison-rows').append(tr);
  }
}
for (const id of ['wood-search', 'wood-min-cost', 'wood-max-cost', 'wood-min-janka', 'wood-max-janka']) {
  input(id).oninput = safe(renderWoodComparison);
}
for (const id of ['wood-filter-work', 'wood-filter-stain', 'wood-filter-splinter', 'wood-sort', 'wood-sort-direction']) {
  select(id).onchange = safe(renderWoodComparison);
}
el('wood-filter-clear').onclick = safe(() => {
  for (const id of ['wood-search', 'wood-min-cost', 'wood-max-cost', 'wood-min-janka', 'wood-max-janka']) input(id).value = '';
  for (const id of ['wood-filter-work', 'wood-filter-stain', 'wood-filter-splinter']) select(id).value = 'all';
  renderWoodComparison();
});
el('wood-properties-form').onsubmit = event => {
  event.preventDefault();
  safe(() => {
    const species = activeMolding().appearance?.species ?? defaultWoodAppearance().species;
    if (species !== select('wood-species').value) throw new Error('Wait for wood selection to finish before applying its properties.');
    const properties = parseWoodProperties({
      costPerBF: optionalWoodNumber('wood-cost'),
      jankaLbf: optionalWoodNumber('wood-janka'),
      workability: select('wood-workability').value,
      stainBehavior: select('wood-stain-behavior').value,
      splintering: select('wood-splintering').value,
      tools: el<HTMLTextAreaElement>('wood-tools').value,
      crossGrain: el<HTMLTextAreaElement>('wood-cross-grain').value,
      staining: el<HTMLTextAreaElement>('wood-staining').value,
      notes: el<HTMLTextAreaElement>('wood-property-notes').value,
    });
    woodPropertyOverrides = { ...woodPropertyOverrides, [species]: properties };
    syncWoodProperties(species);
    notify(`Properties applied to ${woods[species].name} throughout this project. Save project to keep your edits; frame dimensions and finish are unchanged.`);
  })();
};
el('wood-properties-reset').onclick = safe(() => {
  const species = activeMolding().appearance?.species ?? defaultWoodAppearance().species;
  const next = { ...woodPropertyOverrides };
  delete next[species];
  woodPropertyOverrides = next;
  syncWoodProperties(species);
  notify(`Reference properties restored for ${woods[species].name}. Save project to keep this change.`);
});
function applyWoodForm() {
  activeMolding();
  const photo = activeMolding().appearance?.photo;
  const appearance = parseWoodAppearance({
    mode: 'wood', species: select('wood-species').value, shade: num('wood-shade') / 100,
    grain: num('wood-grain') / 100, flame: num('wood-flame') / 100, stain: select('wood-stain').value,
    secondStain: select('wood-second').value, blend: num('wood-blend') / 100, strength: num('wood-strength') / 100,
    method: select('wood-method').value, reducer: num('wood-reducer') / 100, topcoat: select('wood-topcoat').value,
    sheen: select('wood-sheen').value, batch: num('wood-batch'),
    ...(photo ? { photo: { ...photo,
      turn: Number(select('wood-turn').value), length: num('wood-length') } } : {}),
  });
  commitMolding({ appearance });
}
function designWoodPhotos(d: Design): (WoodPhoto | undefined)[] {
  return [d.appearance?.photo, ...d.innerFrames.map(f => f.appearance?.photo)];
}
let woodPhotoRequest = 0;
async function chooseWoodPhoto(id: string, species?: string) {
  const previous = design, target = activeFrameId, request = ++woodPhotoRequest;
  try {
    const a = activeMolding().appearance ?? defaultWoodAppearance();
    const { photo: oldPhoto, ...settings } = a;
    const photo = id === 'none' ? undefined : await builtInWoodPhoto(id);
    if (design !== previous || activeFrameId !== target || request !== woodPhotoRequest) {
      throw new Error('The frame changed while its photo was loading. The photo was not applied; select it again.');
    }
    const specimen = builtInWoodPhotos.find(p => p.id === id);
    commitMolding({ appearance: parseWoodAppearance({ ...settings, mode: 'wood',
      species: specimen?.species ?? species ?? a.species,
      ...(photo ? { photo, grain: 1 } : {}) }) });
    notify(photo ? `Real wood photograph selected: ${photo.name}. Finish and flame overlays remain approximate.`
      : `${woods[species ?? a.species].name}: generated grain selected, not a photograph. Upload your own photo if no matching specimen is listed.`);
  } catch (error) { notify(error, true); syncWoodControls(); }
  finally { retainWoodPhotos(designWoodPhotos(design)); }
}
el('wood-mode').onclick = () => {
  try {
    const a = activeMolding().appearance;
    if (a) commitMolding({ appearance: { ...a, mode: 'wood' } });
    else void chooseWoodPhoto('scots-pine');
  } catch (error) { notify(error, true); }
};
select('wood-photo').onchange = () => {
  if (select('wood-photo').value !== 'uploaded') void chooseWoodPhoto(select('wood-photo').value);
};
select('wood-species').onchange = () => {
  const species = select('wood-species').value;
  void chooseWoodPhoto(defaultWoodPhoto(species)?.id ?? 'none', species);
};
el('wood-photo-upload').onclick = () => input('wood-photo-file').click();
input('wood-photo-file').onchange = async () => {
  const previous = design, target = activeFrameId, request = ++woodPhotoRequest;
  try {
    const file = input('wood-photo-file').files?.[0];
    if (!file) return;
    el('wood-photo-upload-status').textContent = `Loading wood photo: ${file.name}…`;
    el('wood-photo-upload-status').classList.remove('error');
    if (file.size > 20 * 1024 * 1024) throw new Error('Wood photo exceeds 20 MB. Resize it first.');
    const image = await decodePicture(imageDataUrl(await readImage(file), 20, 'Wood photo upload'), 100);
    const photo = normalizedWoodPhoto(image, file.name);
    await loadWoodPhoto(photo);
    if (design !== previous || activeFrameId !== target || request !== woodPhotoRequest) {
      throw new Error('The frame changed while its photo was loading. The upload was not applied; choose it again.');
    }
    commitMolding({ appearance: parseWoodAppearance({ ...(activeMolding().appearance ?? defaultWoodAppearance()),
      mode: 'wood', photo, grain: 1 }) });
    notify(`Your wood photo is applied to ${frameLabel()} and will be embedded when saving. Original file unchanged; finish/flame effects remain approximate.`);
  } catch (error) {
    el('wood-photo-upload-status').textContent = `Wood photo not uploaded: ${error instanceof Error ? error.message : String(error)}`;
    el('wood-photo-upload-status').classList.add('error');
    notify(error, true);
  }
  finally { input('wood-photo-file').value = ''; retainWoodPhotos(designWoodPhotos(design)); }
};
el('wood-form').onsubmit = event => { event.preventDefault(); safe(applyWoodForm)(); };
for (const id of ['wood-shade', 'wood-grain', 'wood-flame', 'wood-blend', 'wood-strength', 'wood-reducer']) {
  input(id).oninput = safe(applyWoodForm);
}
for (const id of ['wood-second', 'wood-sheen', 'wood-turn']) select(id).onchange = safe(applyWoodForm);
input('wood-length').onchange = safe(applyWoodForm);
select('wood-topcoat').onchange = safe(() => {
  if (select('wood-topcoat').value === 'gf-arm-r-seal' && select('wood-sheen').value === 'matte') select('wood-sheen').value = 'satin';
  applyWoodForm();
});
input('wood-batch').onchange = safe(applyWoodForm);
select('wood-stain').onchange = safe(() => {
  const stain = stains[select('wood-stain').value], second = stains[select('wood-second').value];
  if (!stain) throw new Error('Select a supported commercial stain.');
  if (!second || second.family !== stain.family || select('wood-second').value === select('wood-stain').value) {
    select('wood-second').value = 'none';
    input('wood-blend').value = '0';
  }
  if (select('wood-stain').value === 'none') select('wood-method').value = 'straight';
  applyWoodForm();
});
select('wood-method').onchange = safe(() => {
  if (select('wood-method').value === 'glaze') select('wood-topcoat').value = 'gf-high-performance';
  applyWoodForm();
});
el('chromatic-mode').onclick = safe(() => colorMode(false));
el('monochromatic-mode').onclick = safe(() => colorMode(true));
for (const band of document.querySelectorAll<HTMLInputElement>('.tone-band')) {
  band.oninput = safe(() => {
    spectrum.s = 0;
    spectrum.v = band.valueAsNumber / 100;
    applySpectrum();
  });
}
function applySpectrum() {
  commitFinish(hsvToHex(spectrum));
}
function pickSpectrum(event: PointerEvent) {
  const bounds = el('spectrum').getBoundingClientRect();
  spectrum.h = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)) * 360;
  spectrum.s = 1 - Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  applySpectrum();
}
el('spectrum').onpointerdown = event => {
  if (event.button !== 0) return;
  el('spectrum').focus();
  el('spectrum').setPointerCapture(event.pointerId);
  safe(() => pickSpectrum(event))();
};
el('spectrum').onpointermove = event => {
  if (el('spectrum').hasPointerCapture(event.pointerId) && event.buttons === 1) {
    safe(() => pickSpectrum(event))();
  }
};
el('spectrum').onkeydown = event => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const step = event.shiftKey ? 10 : 1;
  if (event.key === 'ArrowLeft') spectrum.h = Math.max(0, spectrum.h - step);
  if (event.key === 'ArrowRight') spectrum.h = Math.min(360, spectrum.h + step);
  if (event.key === 'ArrowUp') spectrum.s = Math.min(1, spectrum.s + step / 100);
  if (event.key === 'ArrowDown') spectrum.s = Math.max(0, spectrum.s - step / 100);
  safe(applySpectrum)();
};
input('brightness').oninput = safe(() => {
  spectrum.v = num('brightness') / 100;
  applySpectrum();
});
const colors = ['#f5f0e7', '#ded8c8', '#b9b4a7', '#7d817c', '#404946', '#191f22',
  '#d8b98a', '#b68b58', '#906044', '#6b452f', '#4b3029', '#302321',
  '#e5c558', '#be9639', '#947436', '#b87e66', '#96544a', '#5c333b',
  '#a6b8aa', '#738d7a', '#355b4b', '#a8bdca', '#58768a', '#273e56'];
for (const color of colors) {
  const button = document.createElement('button');
  button.className = 'swatch';
  button.style.backgroundColor = color;
  button.dataset.color = color;
  button.title = color;
  button.setAttribute('aria-label', `Finish ${color}`);
  button.onclick = safe(() => commitFinish(color));
  el('palette').append(button);
}
input('finish').oninput = safe(() => commitFinish(input('finish').value));
function readPaintForm() {
  return parsePaintSettings({ brand: select('paint-brand').value, batch: num('paint-batch'),
    unit: select('paint-unit').value, experimental: input('paint-experimental').checked });
}
function targetCard() {
  return paintTargetText({ color: selectedFinish(), brand: paint.brand, frame: frameLabel() });
}
function syncEmailButton() {
  el<HTMLButtonElement>('email-send').disabled = emailSending || !gmailConfigured || !savedImage || !scene;
  el('email-send').textContent = emailSending ? 'Sending email...' : 'Send artwork, frame preview & paint chip';
  el('email-attachments').textContent = !scene ? 'A working 3D preview is required to email the assembled frame.'
    : !savedImage ? 'Choose an artwork image to include all three attachments.'
    : 'Includes the original artwork unchanged, the current camera view (up to 1600 pixels) and the selected color chip. Total attachments must be at most 24 MB.';
}
async function emailApi(path: string, body?: object) {
  const response = await fetch(path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  } : { cache: 'no-store' });
  let value: unknown;
  try { value = await response.json(); } catch {
    throw new Error('The local email service is unavailable. Restart the designer using Start Designer.cmd.');
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('The local email service returned an invalid response.');
  }
  if (!response.ok) {
    throw new Error('error' in value && typeof value.error === 'string'
      ? value.error : `The local email service failed (HTTP ${response.status}).`);
  }
  return value;
}
async function checkEmailSetup(showNotice = false) {
  gmailConfigured = false;
  syncEmailButton();
  try {
    const status = await emailApi('/api/paint-email/status');
    if (!('configured' in status) || status.configured !== true || !('sender' in status) || typeof status.sender !== 'string') {
      throw new Error('The local email service returned invalid setup information.');
    }
    gmailConfigured = true;
    if (!input('email-recipient').value) input('email-recipient').value = status.sender;
    el('email-status').textContent = `Gmail settings found for ${status.sender}. Gmail authenticates when you send; delivery has not been tested.`;
    el('email-status').classList.remove('error');
    if (showNotice) notify('Gmail settings found. Choose a recipient and send when ready.');
  } catch (error) {
    el('email-status').textContent = error instanceof Error ? error.message : String(error);
    el('email-status').classList.add('error');
    if (showNotice) notify(error, true);
  } finally { syncEmailButton(); }
}
async function previewEmailImage(dataUrl: string) {
  const image = await decodePicture(dataUrl);
  const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
  if (scale === 1) return dataUrl;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create the email preview image.');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}
el('email-check').onclick = () => { void checkEmailSetup(true); };
el('email-form').onsubmit = async event => {
  event.preventDefault();
  if (emailSending) return;
  try {
    if (!gmailConfigured) throw new Error('Configure Gmail locally and click Check email setup before sending.');
    if (!savedImage || !scene) throw new Error('Choose an artwork image and enable the 3D preview to email all three attachments.');
    emailSending = true;
    syncEmailButton();
    paint = readPaintForm();
    refreshPaint();
    const target = { color: selectedFinish(), brand: paint.brand, frame: frameLabel() };
    const artwork = savedImage.dataUrl, chip = paintChipImage(target), snapshot = scene.snapshot();
    const recipient = input('email-recipient').value.trim();
    const preview = await previewEmailImage(snapshot);
    const result = await emailApi('/api/paint-email', { recipient, target, artwork, chip, preview });
    if (!('ok' in result) || result.ok !== true || !('message' in result) || typeof result.message !== 'string') {
      throw new Error('The email service did not confirm Gmail acceptance. Check your inbox before retrying.');
    }
    el('email-status').textContent = `${target.color}: ${result.message}`;
    el('email-status').classList.remove('error');
    notify(result.message);
  } catch (error) {
    el('email-status').textContent = error instanceof Error ? error.message : String(error);
    el('email-status').classList.add('error');
    notify(error, true);
  } finally {
    emailSending = false;
    syncEmailButton();
  }
};
function selectedRecipe() {
  return recipes[Number(select('paint-recipe').value)];
}
function refreshPaint() {
  el('paint-target').textContent = `${frameLabel()} / ${paint.brand} / screen target ${selectedFinish()} / ${paint.batch} ${paint.unit} batch`;
  el('paint-experiment').hidden = !paint.experimental;
  el('paint-estimate').textContent = paint.experimental
    ? experimentalMix(selectedFinish(), paint.batch).map(i => `${i.colorant}: ${i.quantity.toFixed(2)} ${paint.unit}`).join('\n')
      + `\nTotal: ${paint.batch.toFixed(2)} ${paint.unit}\nSame idealized ratios for every company; not a manufacturer formula.`
    : '';
  const node = select('paint-recipe'), previous = node.value;
  node.replaceChildren(...recipes.flatMap((r, i) => r.brand === paint.brand
    ? [new Option(`${r.name} / ${r.targetHex} / ${r.unit}`, `${i}`)] : []));
  if ([...node.options].some(o => o.value === previous)) node.value = previous;
  node.disabled = !node.options.length;
  el<HTMLButtonElement>('paint-use-target').disabled = node.disabled;
  refreshRecipe();
}
function refreshRecipe() {
  const recipe = select('paint-recipe').disabled ? undefined : selectedRecipe();
  if (!recipe) {
    el('paint-recipe-details').textContent = 'No supplied recipe for this company. No verified mixing quantities are available.';
    return;
  }
  const header = `${recipe.name}\n${recipe.brand} / ${recipe.productLine} / ${recipe.base} / ${recipe.sheen}\n`
    + `Source (user-supplied ${recipe.basis}): ${recipe.source}\nTarget: ${recipe.targetHex}\n`;
  if (recipe.targetHex !== selectedFinish().toLowerCase()) {
    el('paint-recipe-details').textContent = header + 'This recipe is for a DIFFERENT color. Use its target color to show quantities.';
  } else if (recipe.unit !== paint.unit) {
    el('paint-recipe-details').textContent = header + `Select ${recipe.unit} and apply paint settings. No density conversion is available.`;
  } else {
    el('paint-recipe-details').textContent = header
      + scaleIngredients(recipe.ingredients, paint.batch).map(i => `${i.colorant}: ${i.quantity.toFixed(2)} ${paint.unit}`).join('\n')
      + `\nTotal: ${paint.batch.toFixed(2)} ${paint.unit}\nFollow the source's base, colorant and batch-scaling restrictions.`;
  }
}
el('paint-form').onsubmit = event => {
  event.preventDefault();
  safe(() => { paint = readPaintForm(); refreshPaint(); notify('Paint settings applied. No manufacturer calibration is assumed.'); })();
};
select('paint-recipe').onchange = safe(refreshRecipe);
el('paint-use-target').onclick = safe(() => {
  const recipe = selectedRecipe();
  if (!recipe || select('paint-recipe').disabled) throw new Error('Import and select a recipe first.');
  commitFinish(recipe.targetHex);
});
el('paint-card').onclick = safe(() => {
  paint = readPaintForm();
  refreshPaint();
  downloadText(targetCard(), 'paint-color-target.txt', 'text/plain');
  notify('Color-target card saved. It is not a manufacturer tint formula.');
});
input('paint-recipes').onchange = async () => {
  try {
    const file = input('paint-recipes').files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) throw new Error('Recipe data exceeds 1 MB.');
    recipes = parseRecipes(JSON.parse(await file.text()));
    refreshPaint();
    notify(`Imported ${recipes.length} supplied recipes. Select the corresponding company and apply paint settings.`);
  } catch (error) { notify(error, true); }
  finally { input('paint-recipes').value = ''; }
};
el('front-view').onclick = () => scene?.reset(design, true);
el('orbit-view').onclick = () => scene?.reset(design);
async function correctedImage(original: HTMLImageElement, corners: ImageCorners, dimensions: Design) {
  const pixels = await rectifyPixels(picturePixels(original), corners, dimensions.imageWidth, dimensions.imageHeight);
  const canvas = document.createElement('canvas');
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create the corrected artwork.');
  ctx.putImageData(pixels, 0, 0);
  return decodePicture(canvas.toDataURL('image/png'));
}
async function projectPicture(image: ProjectImage, dimensions: Design) {
  const original = await decodePicture(image.dataUrl);
  return image.corners ? correctedImage(original, image.corners, dimensions) : original;
}
let rectifySource: ProjectImage | null = null;
let rectifyOriginal: HTMLImageElement | null = null;
let rectifySession = 0;
let pendingImageSelection: { previous: ProjectImage | null; previousLabel: string } | null = null;
let rectifyCorners: ImageCorners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
function rectifyNotice(message: string, error = false) {
  el('rectify-status').textContent = message;
  el('rectify-status').classList.toggle('error', error);
}
function drawRectification() {
  if (!rectifyOriginal) throw new Error('Choose an artwork image first.');
  const canvas = el<HTMLCanvasElement>('rectify-canvas');
  const scale = Math.min(1, 720 / rectifyOriginal.naturalWidth, 420 / rectifyOriginal.naturalHeight);
  canvas.width = Math.max(1, Math.round(rectifyOriginal.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(rectifyOriginal.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not display the corner editor.');
  ctx.drawImage(rectifyOriginal, 0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#ffca28';
  ctx.lineWidth = 2;
  ctx.beginPath();
  rectifyCorners.forEach((p, i) => {
    if (i) ctx.lineTo(p.x * (canvas.width - 1), p.y * (canvas.height - 1));
    else ctx.moveTo(p.x * (canvas.width - 1), p.y * (canvas.height - 1));
  });
  ctx.closePath();
  ctx.stroke();
  ctx.font = 'bold 15px Segoe UI';
  rectifyCorners.forEach((p, i) => {
    const x = p.x * (canvas.width - 1), y = p.y * (canvas.height - 1);
    ctx.fillStyle = i === Number(select('rectify-corner').value) ? '#ffca28' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText(`${i + 1}`, Math.min(canvas.width - 15, x + 9), Math.max(17, y - 9));
  });
  const selected = rectifyCorners[Number(select('rectify-corner').value)];
  input('rectify-x').value = `${selected.x * 100}`;
  input('rectify-y').value = `${selected.y * 100}`;
}
async function autoCorners() {
  if (!rectifyOriginal || !rectifySource) throw new Error('Choose an artwork image first.');
  const source = rectifySource;
  const session = rectifySession;
  el<HTMLButtonElement>('rectify-apply').disabled = true;
  el<HTMLButtonElement>('rectify-detect').disabled = true;
  rectifyNotice('Detecting artwork corners locally…');
  try {
    const corners = await detectArtworkCorners(picturePixels(rectifyOriginal, 720));
    if (session !== rectifySession || savedImage !== source || !el<HTMLDialogElement>('rectify-dialog').open) return;
    if (corners) {
      rectifyCorners = corners;
      drawRectification();
      rectifyNotice('Outline detected. Check/adjust all four corners, then apply.');
    } else rectifyNotice('No clear four-corner outline found. Mark the artwork corners manually, or keep the current image.', true);
  } catch (error) {
    if (session === rectifySession && el<HTMLDialogElement>('rectify-dialog').open) {
      rectifyNotice(error instanceof Error ? error.message : String(error), true);
    }
  }
  finally {
    if (session === rectifySession) {
      el<HTMLButtonElement>('rectify-apply').disabled = false;
      el<HTMLButtonElement>('rectify-detect').disabled = false;
    }
  }
}
async function openRectification() {
  if (!savedImage || !scene) throw new Error('Choose an artwork image first.');
  const source = savedImage, session = ++rectifySession;
  const original = await decodePicture(source.dataUrl);
  if (savedImage !== source || session !== rectifySession) return;
  rectifySource = source;
  rectifyOriginal = original;
  rectifyCorners = source.corners ? parseCorners(source.corners)
    : [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  select('rectify-corner').value = '0';
  el<HTMLButtonElement>('rectify-apply').disabled = false;
  el<HTMLButtonElement>('rectify-detect').disabled = false;
  el<HTMLButtonElement>('rectify-cancel-selection').disabled = false;
  el<HTMLButtonElement>('rectify-cancel-selection').hidden = !pendingImageSelection;
  el<HTMLDialogElement>('rectify-dialog').showModal();
  drawRectification();
  if (!source.corners) await autoCorners();
  else rectifyNotice('Saved correction outline restored. Adjust it or detect again.');
}
function updateRectifyCorner() {
  const x = num('rectify-x') / 100, y = num('rectify-y') / 100;
  if (x < 0 || x > 1 || y < 0 || y > 1) throw new Error('Corner coordinates must be between 0 and 100 percent.');
  rectifyCorners[Number(select('rectify-corner').value)] = { x, y };
  drawRectification();
}
el('correct-image').onclick = async () => {
  try { await openRectification(); } catch (error) { notify(error, true); }
};
el('original-image').onclick = async () => {
  try {
    if (!savedImage || !scene) throw new Error('Choose an artwork image first.');
    const source = savedImage, original = await decodePicture(source.dataUrl);
    if (savedImage !== source) return;
    savedImage = { name: source.name, dataUrl: source.dataUrl };
    scene.setImage(original);
    syncArtworkPicker();
    notify('Original artwork restored. Perspective correction removed.');
  } catch (error) { notify(error, true); }
};
el('rectify-cancel').onclick = () => {
  rectifySession++;
  pendingImageSelection = null;
  el<HTMLDialogElement>('rectify-dialog').close();
};
async function cancelImageSelection() {
  const pending = pendingImageSelection;
  if (!pending) return;
  const session = ++rectifySession;
  const dialog = el<HTMLDialogElement>('rectify-dialog');
  el<HTMLButtonElement>('rectify-cancel-selection').disabled = true;
  el<HTMLButtonElement>('rectify-detect').disabled = true;
  el<HTMLButtonElement>('rectify-apply').disabled = true;
  rectifyNotice('Restoring previous image…');
  try {
    if (!scene) throw new Error('3D preview is unavailable.');
    const image = pending.previous ? await projectPicture(pending.previous, design) : null;
    if (session !== rectifySession || !dialog.open) return;
    savedImage = pending.previous;
    scene.setImage(image);
    pendingImageSelection = null;
    syncArtworkPicker();
    el('image-name').textContent = pending.previousLabel;
    dialog.close();
    notify(pending.previous ? 'Image selection cancelled. Previous artwork restored.' : 'Image selection cancelled. No image selected.');
  } catch (error) {
    if (session === rectifySession && dialog.open) {
      rectifyNotice(error instanceof Error ? error.message : String(error), true);
    }
  } finally {
    if (session === rectifySession && dialog.open) {
      el<HTMLButtonElement>('rectify-cancel-selection').disabled = false;
      el<HTMLButtonElement>('rectify-detect').disabled = false;
      el<HTMLButtonElement>('rectify-apply').disabled = false;
    }
  }
}
el('rectify-cancel-selection').onclick = () => { void cancelImageSelection(); };
el<HTMLDialogElement>('rectify-dialog').oncancel = event => {
  if (pendingImageSelection) {
    event.preventDefault();
    void cancelImageSelection();
  } else rectifySession++;
};
el('rectify-detect').onclick = () => { void autoCorners(); };
select('rectify-corner').onchange = safe(drawRectification);
for (const id of ['rectify-x', 'rectify-y']) input(id).onchange = () => {
  try { updateRectifyCorner(); } catch (error) { rectifyNotice(error instanceof Error ? error.message : String(error), true); }
};
el<HTMLCanvasElement>('rectify-canvas').onclick = event => {
  const canvas = el<HTMLCanvasElement>('rectify-canvas'), bounds = canvas.getBoundingClientRect();
  rectifyCorners[Number(select('rectify-corner').value)] = {
    x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
    y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
  };
  select('rectify-corner').value = `${(Number(select('rectify-corner').value) + 1) % 4}`;
  drawRectification();
};
el('rectify-form').onsubmit = async event => {
  event.preventDefault();
  const session = rectifySession, dimensions = design, source = rectifySource;
  el<HTMLButtonElement>('rectify-apply').disabled = true;
  try {
    if (!rectifyOriginal || !rectifySource || !scene || savedImage !== rectifySource) throw new Error('Artwork changed. Reopen perspective correction.');
    updateRectifyCorner();
    const corners = parseCorners(rectifyCorners);
    rectifyNotice('Correcting perspective locally…');
    const corrected = await correctedImage(rectifyOriginal, corners, dimensions);
    if (session !== rectifySession || !el<HTMLDialogElement>('rectify-dialog').open) return;
    if (savedImage !== source || design !== dimensions) throw new Error('Artwork or dimensions changed before correction completed. Reopen perspective correction.');
    savedImage = { ...rectifySource, corners };
    scene.setImage(corrected);
    pendingImageSelection = null;
    syncArtworkPicker();
    el<HTMLDialogElement>('rectify-dialog').close();
    notify(`Perspective corrected to ${design.imageWidth} x ${design.imageHeight} in. Original preserved; save the project to keep the correction.`);
  } catch (error) {
    if (session === rectifySession && el<HTMLDialogElement>('rectify-dialog').open) {
      rectifyNotice(error instanceof Error ? error.message : String(error), true);
    }
  }
  finally { if (session === rectifySession) el<HTMLButtonElement>('rectify-apply').disabled = false; }
};
input('image').onchange = async () => {
  const file = input('image').files?.[0];
  if (!file) return;
  try {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Choose a PNG, JPEG or WebP image.');
    if (file.size > 20 * 1024 * 1024) throw new Error('Image exceeds 20 MB. Resize it before loading.');
    if (!scene) throw new Error('3D preview is unavailable.');
    const dataUrl = await readImage(file);
    const image = await decodePicture(dataUrl);
    const previous = savedImage;
    const previousLabel = el('image-name').textContent ?? '';
    setArtworkPicking(false);
    scene.setImage(image);
    savedImage = { name: file.name, dataUrl };
    pendingImageSelection = { previous, previousLabel };
    syncArtworkPicker();
    el('image-name').textContent = `${file.name} / ${image.naturalWidth} x ${image.naturalHeight} px / included when saved`;
    notify('Image loaded locally. Save project to keep it with your dimensions. Nothing was uploaded.');
    await openRectification();
  } catch (error) {
    if (!el<HTMLDialogElement>('rectify-dialog').open) pendingImageSelection = null;
    notify(error, true);
  }
  finally { input('image').value = ''; }
};
el('clear-image').onclick = safe(() => {
  setArtworkPicking(false);
  scene?.setImage(null);
  savedImage = null;
  syncArtworkPicker();
  el('image-name').textContent = 'No image selected. Saved projects will not include a picture.';
});
function download(url: string, name: string) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
}
function downloadText(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  download(url, name);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
el('save').onclick = safe(() => {
  input('project-filename').value = projectFilename;
  el('save-error').textContent = '';
  el<HTMLDialogElement>('save-dialog').showModal();
  input('project-filename').select();
});
el('save-cancel').onclick = () => el<HTMLDialogElement>('save-dialog').close();
el('save-form').onsubmit = event => {
  event.preventDefault();
  try {
    let filename = input('project-filename').value.trim();
    if (!filename || /[/\\:*?"<>|\u0000-\u001f]/.test(filename) || /[. ]$/.test(filename)
      || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(filename)) {
      throw new Error('Use a valid file name without path separators, reserved device names, or these characters: : * ? " < > |. Do not end with a dot.');
    }
    if (!/\.json$/i.test(filename)) filename += '.json';
    paint = readPaintForm();
    const project: Project = { format: 'picture-frame-studio', version: 2, design, image: savedImage, paint, recipes,
      ...(Object.keys(woodPropertyOverrides).length ? { woodProperties: woodPropertyOverrides } : {}) };
    downloadText(JSON.stringify(project, null, 2), filename, 'application/json');
    projectFilename = filename;
    el<HTMLDialogElement>('save-dialog').close();
    notify(`Download requested as ${filename}, including dimensions and paint settings${savedImage ? ' and your embedded picture' : ' (no picture selected)'}.`);
  } catch (error) {
    el('save-error').textContent = error instanceof Error ? error.message : String(error);
  }
};
el('snapshot').onclick = safe(() => {
  if (!scene) throw new Error('3D preview is unavailable.');
  download(scene.snapshot(), 'frame-preview.png');
  notify('Rendered preview exported as PNG.');
});
el('load').onclick = () => input('design-file').click();
input('design-file').onchange = async () => {
  const previous = design, request = ++projectLoadRequest;
  try {
    const file = input('design-file').files?.[0];
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) throw new Error('Project file exceeds 40 MB.');
    const next = parseProject(JSON.parse(await file.text()));
    if (next.image && !scene) throw new Error('3D preview is unavailable; cannot load the embedded picture.');
    const photos = [...new Map(designWoodPhotos(next.design).filter((p): p is WoodPhoto => !!p).map(p => [p.dataUrl, p])).values()];
    const [image] = await Promise.all([next.image ? projectPicture(next.image, next.design) : null,
      Promise.all(photos.map(loadWoodPhoto))]);
    if (design !== previous || request !== projectLoadRequest) throw new Error('The project changed while loading. Open the file again; the previous design was preserved.');
    setArtworkPicking(false);
    commit(next.design, true, 'outer');
    scene?.setImage(image);
    savedImage = next.image;
    syncArtworkPicker();
    paint = next.paint;
    recipes = next.recipes;
    woodPropertyOverrides = next.woodProperties ?? {};
    syncWoodControls();
    select('paint-brand').value = paint.brand;
    input('paint-batch').value = `${paint.batch}`;
    select('paint-unit').value = paint.unit;
    input('paint-experimental').checked = paint.experimental;
    refreshPaint();
    syncDimensions();
    syncBits();
    projectFilename = file.name;
    el('image-name').textContent = savedImage ? `${savedImage.name} / restored from project`
      : 'This project has no embedded picture. Choose one to include when saving.';
    notify(savedImage ? 'Project opened with picture, dimensions and paint settings.' : 'Project opened. No picture was embedded.');
  } catch (error) { notify(error, true); }
  finally { input('design-file').value = ''; retainWoodPhotos(designWoodPhotos(design)); }
};
syncBits();
syncDimensions();
refresh(true);
void checkEmailSetup();
