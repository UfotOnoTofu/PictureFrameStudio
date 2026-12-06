# Picture Frame Studio

A separate, local browser-based picture-frame designer. Nothing is connected
to StockAnalyzer. Images stay local unless you explicitly email them through
your configured Gmail account. Nothing is sent when opening or saving a project.

## Run

Double-click **Start Designer.cmd**. If the designer is already running, the
launcher opens its browser page and exits without starting another server.
Otherwise, keep the new terminal open while using the app; closing that server
terminal stops the local server. It serves only `127.0.0.1`, not your network.
Portable Node is installed in `.tools`. With Node on PATH:

```
npm install
npm run dev
npm test
npm run build
```

## Define a profile

All dimensions are decimal inches; inputs accept arbitrary decimal increments,
including an exact 45-degree angle. Start with rectangular stock.
X=0 is the outside edge, X increases toward the picture; Y=0 is the front/top
face and Y increases toward the back. Apply stock/opening dimensions to preview
a plain rectangular frame; no machining operations or bit editing are required.
The optional machining and bit-library sections start collapsed. Expand them
to add operations in order. Collapsing them does not remove existing cuts.
The stock width is the assembled rail width.

### Floater/front-loader and back-loader construction

Select a wooden frame and choose **Frame loading style**, then **Apply loading
style**. Existing projects and new frames remain **Custom / existing profile**
until explicitly changed. Styles are independent for each wooden frame and
are saved with the project; mats do not have construction presets.

**Floater** uses two separately machined, glued pieces: an outside upright and
a back support. New floater presets use a **butt joint**: the support meets the
upright's inside face without a recess. This accommodates 1/8-, 1/4- and
1/2-inch walls. The support is at least **3/4 inch wide and 1/4 inch thick**;
vertical glue-contact height equals the support thickness, at least 1/4 inch.
The optional **recessed lap** instead adds at least 1/4 inch of overlap to the
support strip, making it at least 1 inch wide; it requires at least 1/4 inch of
outside cover beyond the lap (at least 1/2-inch total upright width).
Old floater files without a joint setting retain their recessed-lap geometry.
These dimensional checks do not certify strength; wood, grain, adhesive,
loading and workholding must be assessed independently.

Molding width includes upright width **plus** inward support projection.
The opening inputs measure the **back-support opening**, not the larger front
opening between the uprights; the front opening is larger by twice the support
projection. Applying Floater sets the assembled molding width from the entered
upright wall width plus support projection, and automatically trims upright
height to **artwork/mounting stack thickness + support thickness + 1/8 inch**. For example,
1-inch art on a 1/4-inch support needs a 1-3/8-inch-high upright. The art rests
directly on the support, with its top 1/8 inch below the upright. Changing art
or support thickness recalculates the height and lumber trim. These height
rules apply only to floater presets; Custom and back-loader heights stay manual.
Legacy floater files without automatic height retain their saved height until
the Floater preset is explicitly reapplied. Existing machining is retained.
The display reports front/rear openings and warns when the support cannot reach
under the artwork or the artwork cannot front-load. Artwork rests on the
innermost floater support in the preview.

The assembled cross-section outlines the support/glue joint. Upright and
horizontal **cross piece (back support)** diagrams show their blanks and lumber
cut-away comparisons side by side (stacked on narrow screens). One compact
cut-length table shows the upright's finished long/short points, the cross
piece's finished long/short points, and an equal **starting blank for both**
pieces, for all four **45-degree
mitered** legs. With a butt joint the support's
long-point lengths match the upright's short-point lengths; with a recessed
lap they extend farther underneath the upright by the lap. Support short
points reach the back-support opening corners. The assembled profile stays visible.
For butt joints, the cross-piece finished long-point reduction is always
**twice the upright wall thickness**, not a fixed 1/4 inch. Both starting blanks
use the upright's long-point length as a minimum; add end-trimming allowance.
Their final miter lengths still differ. Do not use the common starting length
as the cross-piece's final saw-stop setting. For recessed laps, the reduction
is twice the support inset after subtracting glue overlap.
When the component blanks fit together in the defined lumber cross-section,
a shared cutting diagram shows both pieces and orange drop-off. Otherwise
two separate cutaways are shown.

The cross-piece cutting profile is rotated **90 degrees within the lumber**:
its support thickness runs across the lumber width and its support width runs
down the lumber thickness. Its assembled orientation and miter lengths do not
change. Rotation can fit a more suitably oriented blank; it does not reduce
the total removed area for an unchanged set of retained pieces.

**Back loader** removes a rectangular rear rabbet, leaving the front retaining
lip and outside wall. Defaults are **1/4-inch inward indent and 3/8-inch depth**.
Set rabbet width and depth; both must be smaller than
the molding's corresponding dimensions. The preview seats artwork/mats behind
the lip, crops the covered artwork without stretching it, and reports recess
size and artwork/stack fit warnings. Loading presets control artwork depth;
the original front/back alignment setting is retained for returning to Custom.

### Shadow boxes and surface mounting

The image loading menu also offers **Shadow box**, using the outer frame's
rear-loading rabbet with glazing behind its front lip. Choose **Glass**,
**Clear acrylic** or **Reduced-reflection acrylic**. Glazing thickness defaults
to **1/8 inch** and glazing-to-artwork clearance to **1 inch**; both are adjustable.
Selecting a new shadow box proposes the minimum rear depth for the entered
glazing, clearance and artwork/mounting stack, plus 0.01 inch seating clearance.
Set sufficiently deep molding first: its thickness must exceed the rear depth
to leave a front lip. The program rejects insufficient depth, inner frames
intersecting glazing and window mats consuming the artwork-to-glazing clearance.
Glazing material differences are illustrative, not calibrated optical simulations
or certifications of UV protection, safety or reflectance.
Floater alignment controls are disabled: select Custom in Frame loading style
before choosing Regular or Shadow box.

**Artwork mounting → Surface mount** is independent of frame type.
The stack is **paper → matboard → 1/4-inch foam backboard**.
Image thickness represents the paper only. Mounting matboard defaults to
**1/16 inch**, adjustable; foamboard stays 1/4 inch. Set board width/height
and matboard color to show a border around smaller paper. Both boards must
cover the paper and fit the frame loading opening. These are solid backing
boards, separate from optional window mats with cut openings.
Their thickness contributes to rear-depth warnings and automatic floater height.
Projects retain mounting and glazing settings; legacy projects add neither.

### Duo / frame in frame

Under **Stock & opening**, choose a Duo option in **Frame arrangement**, then
**Apply frame arrangement**:

- **Front mount (surface)** places the artwork, or its optional surface-mount
  board stack, directly on a solid backboard, with the inner frame attached
  on that board's front. There is no backboard hole. The inner rabbet overlaps
  the artwork edges, leaving a 4.5 x 6.5-inch visible window for 5 x 7 artwork
  with a 1/4-inch rabbet; original artwork dimensions are preserved.
- **Back mount (through board)** seats artwork in an inner frame's rear rabbet.
  The inner frame extends behind the backboard and projects through its hole.
  The hole is artwork size **plus twice the hole clearance**; the visible inner
  opening is artwork size **minus twice the inner rabbet width**. For 5 x 7-inch
  artwork with 1/4-inch clearance and rabbet width, these are **5.5 x 7.5 inches**
  and **4.5 x 6.5 inches**, respectively. The rear recess remains **5 x 7 inches**.

The 5 x 7 preset starts with an editable 11 x 13-inch outside size, 3/4-inch
outer molding width/depth, 1/4-inch backboard, and 1/4-inch-wide, 3/8-inch-deep
outer rabbet. Both modes start with 1/2-inch-wide, 3/4-inch-deep inner molding
and a 1/4-inch-wide, 3/8-inch-deep rear rabbet. Back mount defaults to 1/8-inch
front projection.
These are starting dimensions, not manufacturer measurements inferred from
the reference photo. Edit the actual dimensions before fabrication.

The backboard fits the outer rear recess and has its own color. The preview
uses a solid board with real thickness and, for Back mount, a real through-hole.
The inner frame must fit through that hole, reach behind the board, and leave
enough rabbet depth for the artwork/mounting stack. Widths, depths, color,
hole clearance and projection are adjustable. Inner dimensions follow artwork
size and its rabbet, rather than the ordinary inner-frame gap/setback rules.
Both **Outer frame height / depth** and **Inner frame height / depth** are
independently adjustable front-to-back wood dimensions. They are separate from
the overall top-to-bottom outside height and the inner frame's front projection.
Select the inner or outer frame to view its profile, lumber drop-off and miter
lengths. Existing projects acquire no Duo settings automatically.

Starting a Duo design replaces wooden profiles and window mats, but preserves
uploaded artwork, optional surface-mount boards and paint data. Editing an
existing Duo preserves its machining where valid; switching to Front mount
retains both frames and moves the inner frame onto the solid board front. Corrected
artwork is regenerated for changed dimensions; original image bytes remain
unchanged. Choosing the existing/other arrangement removes Duo construction
and returns inner frames to ordinary gap/setback layout. Separate rear
attachment/retention, fasteners, cutting tolerances and safe assembly must be
specified independently; they are not modeled or certified.

Additional cuts may shape other surfaces, but cannot remove the required
floater support/glue-contact/cover wood or the back-loader retaining lip.
Switching back to Custom removes only the construction preset, not the
existing machining operations or lumber references.

### Lumber cut-away and finished leg lengths

Select the outer frame or an individual inner wooden frame in **Frame being edited**.
The expanded **Source lumber - actual width & thickness** section exposes both
dimensions. Enter them, then **Show lumber cut-away**. Each wooden frame has its own
reference dimensions, retained when saving/opening a project. Mats do not have
lumber controls. Legacy files have no lumber reference.
Actual-size presets include 0.75 x 1.5 (1x2), 0.75 x 2.5 (1x3),
0.75 x 3.5 (1x4) and 1.5 x 3.5 (2x4) inches. Use **Rotate lumber 90 degrees**
to swap width/thickness, or enter another measured size. Presets use actual
dimensions rather than a uniform nominal-size subtraction.

For Custom and back-loader profiles, the cross-section overlays the finished
profile on an orange lumber rectangle. For glued floaters, this comparison is
shown below the assembled cross-section. A shared layout tries the upright
and rotated cross-piece blanks side by side or stacked, separated by the
entered **saw kerf** (default 1/8 inch). Among fitting layouts, the smallest
bounding rectangle is chosen to leave more contiguous off-cut space.
Orange is wood not retained, including kerf. If neither proposed arrangement
fits, separate component cutaways remain. This is a cross-section fit check,
not exhaustive nesting, a board-length allocation or a safe cutting sequence.
The outside/front origins coincide: excess width is trimmed from the inside
edge and excess thickness from the back. Dimension brackets identify these
trims; existing straight/router cuts also appear as orange removed material.
The readout separates profile-machining area from total removed cross-sectional
area. Curved areas use the existing segmented profile approximation.
Entering lumber dimensions does not resize the frame or add machining operations.
Lumber must have positive dimensions at most 100 inches. Too-narrow/thin lumber
is explicitly flagged as infeasible; frame edits remain possible so you can
adjust the design or update the lumber reference. Remove the reference without
changing the molding using **Remove lumber reference**.

Below the diagram, top/bottom/left/right legs show nominal outside **long-point**
and inside **short-point** lengths for 45-degree miters. Outside length equals
the selected frame's opening plus twice its molding width. At each end, the
long-to-short-point setback equals that width. Inner-frame lengths use their
own computed openings/gaps, not the outer frame or mat opening.
These are molding-blank dimensions before shaping; machining can recess actual
edges. Allow separately for saw kerf, end trimming and defects. No rough-board
length input, nesting/board allocation, or automated cutting sequence is added.

### Multiple nested frames

New designs start with only the outer frame: no inner frames and no mats.
In **Stock & opening**, expand **Inner frames & mat boards (optional)** only
when you want to add them. The optional controls start collapsed; collapsing
them never removes existing layers. Opening a saved project restores its layers.
Choose **Frame being edited**. Dimensions, optional
machining, cross-section, finish colors, artwork color picking and paint targets
apply only to that frame. The assembled preview always shows the whole stack.
**Add innermost frame** adds a separately shaped, four-rail molding and selects
it. Each frame keeps its own width, thickness, finish and operation snapshots;
the router-bit library is shared. New inner frames start rectangular, 0.25 inches
wide and 0.75 inches thick, with the selected frame's finish.

Inner frames are ordered outside inward. Their outer size equals the preceding
clear opening minus twice their **Gap from preceding frame**, and their clear
opening subtracts twice their molding width again. Gaps are equal on all four
sides. **Front setback** is measured from the OUTER frame's front: zero aligns
front faces; positive values recess the inner frame. Thickness extends backward
from that face. Widths/gaps must leave a positive opening in both directions.
Changing stock dimensions also revalidates every affected machining profile;
invalid edits leave the applied design unchanged.

Use **Move outward/inward** to reorder an inner frame or **Remove selected inner**
to delete it. Following frames refit the new preceding opening but keep their
profiles, gaps, setbacks and colors. Computed outer/opening sizes are shown for
the selected inner frame. Up to 100 inner frames and 100 operations per frame
can be saved. Legacy projects open with no inner frames.

Artwork stays at its independently entered physical dimensions; it is NOT
automatically resized. The clearance readout refers to the innermost opening.
If inner frames overlap the image, the preview crops covered artwork/body edges
to that opening without stretching the image or changing its saved dimensions.
An overlap warning explains how to enlarge the opening or reduce inner widths/gaps
to see the whole image. Image depth alignment remains relative to the outer
frame. Gaps reveal recessed backing in the OUTER frame's finish, below the
deepest frame/image back, with cast shadows. This is a visualization, not an
automatic mounting/joinery or collision calculation.
Save/open project retains all inner profiles, colors, spacing, ordering and depth.
The active editing target resets to the outer frame when opening a project.

### Single and double mats

Choose **Mat boards: None / Single mat / Double mats**, then select the upper or
lower mat in **Frame being edited**. Each board has its own finish; the spectrum,
monochromatic bands, custom color, artwork picker and paint tools work for mats
too. Wood machining controls are hidden while editing a mat.

Regular 4-ply board defaults to **approximately 1/16 inch (0.0625)** per board;
actual manufacturer thickness varies. A preset also offers approximately 1/8-inch
8-ply, or enter the actual thickness. Apply dimensions to commit a preset.
The optional **45-degree white-core bevel** exposes white along the opening;
turn it off for a square cut. The border/reveal must exceed the board thickness
when beveled.

The upper/single mat's **border width** runs inward from the innermost wooden
opening. With double mats, the lower mat's **reveal** adds to that border.
Opening dimensions are measured at the back/window edge; a 45-degree bevel
makes the front window larger by one board thickness per side. Both boards
have the same outer size, with the lower board extending under the upper board.
Defaults are a 1-inch upper border and a 0.25-inch lower reveal.
The lower board sits immediately ahead of the artwork front, and the upper
board stacks on it. Image alignment is still relative to the outer wooden frame;
thick artwork/mats can protrude, and the app does not automatically deepen a
rabbet or move the artwork.

Frame and mat borders reduce the clear opening without resizing the image.
Overlapping artwork is cropped in the preview, with an explicit clearance
warning. Increase the outer frame opening to retain the full image plus mat
borders. Save/open retains count, thickness, colors, widths and bevel choice;
legacy projects open with no mats. Switching to fewer mats removes the extra
board; switching to None removes both.

- **Straight cut:** enter start/end XY, or start XY, angle and vertical depth.
  Angle is measured down from +X. A 45-degree cut of depth 0.75 has horizontal
  travel 0.75; starting at X=0.25 ends at X=1.00. The cut removes above or below
  the segment only within its X span.
- **Router passes:** define the actual cutter dimensions in the library.
  Straight/rabbet and core-box bits use diameter and cutting height. V-groove
  bits also use an included angle. Round-over/cove use a profile radius; ogee
  uses two tangent quarter-circle radii. Diameter must accommodate twice the
  radial profile span; cutting height must accommodate its vertical height.
  These dimensions describe idealized envelopes, not bearing, shank or
  manufacturer-specific profiles.
- Router X is the **left envelope edge**, not the spindle centerline. Y is the
  **deepest tip**, measured from the selected entry face. Back passes mirror the
  vertical coordinates about the stock thickness. Mirror flips left/right.
  Round-over/cove/ogee are one-sided edge-profile envelopes. Preview the cutter
  before using it. Existing passes retain a copy of their original bit.
- Wood removal is polygon subtraction. Curves use 48 segments. Invalid/no-op
  cuts and cuts splitting the molding into multiple pieces are rejected,
  leaving the previous design intact. Removing a prerequisite operation may
  also be rejected if it makes later operations invalid.

The finish-color controls sit immediately below the assembled preview, above
the cross-section. Drag the bar at the bottom of the preview up or down to
change its height and reveal more controls. When the bar is focused, use the
up/down arrows or Home/End to resize it with the keyboard. Resizing the
preview crops or reveals the view without changing its zoom.
The frame uses four shaped rails with 45-degree miters and the specified clear
picture opening. Drag to orbit, wheel to zoom, right-drag to pan. Select a solid
finish by clicking or dragging in the continuous spectrum: horizontal position
sets hue, vertical position sets saturation (vivid at the top, neutral at the
bottom). The brightness slider spans black through full brightness. The marker,
swatches and custom picker stay synchronized. Focus the spectrum and use arrow
keys for fine adjustment, or Shift+arrow for larger steps.
Switch to **Monochromatic** for broad, clickable/drag-able near-white (80-100%),
full grayscale (0-100%), and near-black (0-20%) bands. The enlarged end ranges
make subtle neutrals easier to select, including exact white and black.
Arrow keys fine-tune each band; Home/End select its endpoints. Switching
Chromatic/Monochromatic modes leaves the current finish unchanged.
The original swatches and custom picker remain available. Solid-color mode
uses a matte, diffuse-only preview material: glossy specular
reflections do not wash pure black out to gray. Profile shading and gap shadows
remain. Rendering is illustrative: it is not a calibrated finish sample.

### Wood, stain, varnish and flaming previews

**Wood & finish**, beside Chromatic and Monochromatic, switches the selected
wooden frame to real photographic textures or labeled generated grain. Each inner/outer frame independently
retains its wood settings and its original solid color. Returning to Chromatic
restores that color; returning to Wood restores its species/finish settings.
Mats continue to use solid colors. Saved projects retain both modes.
Wood species and built-in photo choices are listed alphabetically by name.
The artwork overlay uses a render-only depth bias to prevent grid-like
z-fighting against its backing when orbiting or zooming out; physical artwork
height, thickness and rabbet/floater fit are unchanged.

**Wood properties**, beneath the species selector, provides editable **USD per
board foot**, **workability**, **dent resistance (Janka lbf)**,
**tool effort/edge wear**, **cross-grain splitting/tear-out**,
**stain acceptance/blotching**, and supplier/workshop notes. These are per-wood
project values: edits apply to every frame using that entry, without changing
geometry, photographic textures, colors or stain recipes. **Apply wood
properties** updates the project; **Save project** persists them. **Restore
reference values** removes that wood's overrides. Legacy files remain valid
and do not acquire overrides merely by viewing reference values.

**Wood list / parameters beside each name** is expanded by default and lists all woods with cost, workability,
Janka dent resistance, stain behavior and splinter tendency. Search by wood
name; combine minimum/maximum cost and hardness with category filters.
Sort any column category in either direction. Select a row's wood name to
use it on the active wooden frame, then edit its properties as needed.
The species dropdown also displays all five parameter summaries beside every
wood name and follows the same sort/filter controls as the table. A selected
wood outside the filters remains on the frame and is identified as such;
it is not offered as a matching dropdown choice or changed automatically.
Detailed tool-wear, sanding/cross-sawing, tear-out and staining notes
for the selected wood appear below the list, expanded without another click.
Selecting a name changes the wood; it is not required to reveal the row's
parameter overview. Your applied property edits immediately update both the
comparison table and dropdown labels.
Workability uses planning codes **1 Easy, 2 Moderate, 3 Demanding, 4 Variable,
5 Unverified**, with "see details below" in the dropdown. Codes 4/5 are not
measured difficulty ranks and sort after the rated categories in both directions.
Filtering by 1, 2 or 3 includes that difficulty and easier rated woods;
filtering by Variable or Unverified matches only that category.
Unknown numeric values sort last in both directions and are excluded only
when a numeric range is applied to that field. Range boundaries are inclusive;
invalid or reversed ranges report an error. Variable/unverified workability
sorts after Easy, Moderate and Demanding. Filters are session UI state, not
part of the saved project.

Stain categories distinguish **usually stains evenly (trial first)**,
**blotch-prone / conditioner trial first**, **finish-system trial needed**
and **unverified**. These are qualitative planning labels, not guarantees:
the compatible conditioner, gel stain or toner depends on the manufacturer
and the actual wood. Machining/surface-finish quality (sanding, cross-sawing,
fuzzy fibers and tear-out) remains separate from stain behavior.
**Splinter-prone** flags the reported concern for wenge and bamboo; other
entries are initially **not rated**, not asserted to have low splinter risk.
You may classify your own tested stock as having a lower tendency.
**Exclude known splinter-prone** hides that flag but retains unrated woods;
it does not certify every remaining wood as safe from splintering.

Janka values come from the linked Wood Database species references, checked
**2026-12-04**; higher lbf indicates greater side-grain indentation resistance,
not scratch resistance, machining ease, or a guaranteed dent-free finish.
Reference-species differences remain explicitly identified. No point estimate
is invented for curly maple (different species, reported 700-1450 lbf),
variable laminated-bamboo products or unverified common juniper.
Older wood-property records lacking the new categories open with those
categories unverified and Janka unknown, rather than inferring them from prose.

Price references are from [The Wood Yard's price list](https://www.thewoodyard.com/current-pricing-list/),
updated **December 2026**, checked **2026-12-04**. Each displays its specific
retail stock/thickness basis, not a guaranteed current/local quote or Rockler
price. Most use 4/4 stock; the available European-beech reference is 16/4.
Generic pine, maple, cherry, mahogany and ash references explicitly identify
the quoted stock, which may differ from the photographed botanical specimen.
Unverified species/grades have blank prices, not guessed substitutions or
zero-cost values. A user-entered zero is a genuine free-price override.
Tax, shipping, bulk discounts and waste are excluded. One BF is 144 cubic
inches; rough/nominal thickness is not necessarily finished stock thickness.
Per-piece turning-blank and veneer prices are not treated as lumber BF quotes.

Working notes paraphrase linked [Wood Database references](https://www.wood-database.com/wood-articles/wood-workability/),
checked **2026-12-04**, and distinguish reference species when a trade name
covers several woods. Common blotching cautions also use
[General Finishes' preparation guidance](https://university.generalfinishes.com/videos/how-achieve-uniform-stain-color-using-water-based-pre-stain-conditioner-0).
These are qualitative observations, not measured cutter-life estimates or
cross-grain failure probabilities. Surfacing tear-out is identified separately
from cross-cut fiber splitting. A cooperative clear finish does not establish
uniform stain absorption; missing stain-uptake data is labeled. Common juniper
has no verified species-specific working reference in this initial set.
Grain, knots, moisture, processing and cutter condition can change outcomes;
use suitable dust protection and test matching offcuts and the entire finish.

**Wood texture source** includes 16 real face-grain specimens: Scots pine,
Norway spruce, European larch, common juniper, aspen, hornbeam, downy birch,
alder, beech, pedunculate oak, wych elm, wild cherry, pear, Norway maple,
small-leaved lime and European ash. These are cropped from
[16 wood samples](https://commons.wikimedia.org/wiki/File:16_wood_samples.jpg)
by **Anonimski**, own work dated 13 April 2014, licensed under the
[CC0 1.0 public-domain dedication](https://creativecommons.org/publicdomain/zero/1.0/).
The original is bundled locally; no retailer photographs are copied and
previewing does not contact an image service. Crops exclude neighboring samples
and rotate the photographed grain along the rails. The author's English
description calls Betula pubescens "Silver Birch"; its scientific identification
and German description identify downy birch, used here.

Two additional knotty pine specimens are available in **Wood texture source**:
lacquered furniture pine by Kauraleipälaatikko,
[Knotty Pine Texture](https://commons.wikimedia.org/wiki/File:Knotty_Pine_Texture.jpg)
([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), and a
Swiss stone pine (*Pinus cembra*) wood scan by Achim Raschka,
[Wood pinus cembra](https://commons.wikimedia.org/wiki/File:Wood_pinus_cembra.jpg)
([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)).
The lacquered image already includes its original finish; neither image is a
calibrated raw-wood sample. Both are resized for the preview and may be rotated
or altered by the finish controls; saved projects embed the adjusted copy.

The built-in padauk veneer photograph is a separate specimen by Friedrich
Böhringer, [Paduk02.jpg](https://commons.wikimedia.org/wiki/File:Paduk02.jpg),
licensed under [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/).
It is resized for the preview and may be rotated or altered by finish controls.
The app links the author and license beside the selected photo. It depicts
Burmese padouk (*Pterocarpus indicus*), not African padauk; choose it as a
visual reference only, or upload a photograph of the exact wood you have.
No Rockler retailer photos are bundled without a confirmed reuse license.

Photo selection sets the corresponding wood entry and identifies the actual
specimen: European oak is not substituted for American white/live oak,
European ash is not white ash, aspen is not commercial yellow-poplar, and
Norway maple/wild cherry do not claim to depict American hard maple/black cherry.
The additional photo-specimen entries are not claims of Rockler availability.
Selecting a wood without a bundled specimen explicitly shows generated grain.
Legacy settings remain generated until a photo is selected; a new Wood-mode
selection starts with the Scots pine photograph.

Your local photographs provide additional cropped examples of African mahogany,
beli, bocote, cherry (light and dark), leopardwood, padauk (two samples),
purpleheart, walnut and wenge. Selecting one of these woods prefers your photo;
the **Wood texture source** menu retains the other samples. The original JPEGs
in Downloads are unchanged. Copies are cropped to remove labels/backgrounds,
rotated as needed and resized; lighting and wood identity follow the original
photo and filename, not independent species verification.

The wood detail panel also transcribes readable price labels in your cherry,
African-mahogany, padauk and leopardwood photos. The labels show quantities and
unit rates but do not explicitly identify the unit, so USD/BF is a possibility,
not a verified quote. Photo dates and current prices are unknown. These notes
do not replace the sortable supplier reference prices or your project overrides.

**Upload your own wood photo** accepts PNG, JPEG or WebP up to 20 MB and
100 megapixels. The upload status beside the button shows the selected photo
or an error. Use face grain without labels/backgrounds and preferably even
lighting. A local JPEG copy (white behind transparent pixels) is resized to
at most 1024 pixels per edge and embedded in the project; the original file
is untouched. Embedded wood copies are limited to 2 MB each, with the existing
40 MB project-file limit unchanged. Wood photos are independent of artwork.
**Photo rotation** aligns grain; **Photo repeat length** changes its visual
scale while preserving aspect ratio on the rails, not a measured lumber size.
There is no calibrated lighting removal or automatic seamless tiling.

At zero shade/flame, no stain/topcoat and 100% grain contrast, the texture uses
the normalized photograph's actual colors. All shade, stain, whitewash,
varnish and flaming overlays remain approximations, not photographs of those
products applied to that board. Each frame keeps its own photo, orientation,
scale and finish settings through save/open and chromatic-mode switching.
Invalid or undecodable photos leave the previous design intact.

Select a species/grade, natural shade, grain contrast and **Flaming / char
intensity (0-100%)**. The preview adds irregular patches of stronger and
lighter burning, with dark grain emphasized. The pattern is stable for the
same settings, including when a project is reopened. The illustrated order is
wood shade/grain, flame, stain, then topcoat. This is not a torch-temperature,
exposure-time, fire-safety or structural-strength model, and supplies no
physical flaming procedure.

The catalog includes the requested pine/whitewood, select pine, live oak,
white oak, cherry, maple, curly maple, poplar, walnut, mahogany, padauk,
zebrawood, wenge and purpleheart. Additional entries come from the
[Rockler wood catalog](https://www.rockler.com/wood), its species filter,
[exotic lumber](https://www.rockler.com/wood/exotic-lumber) and linked
turning-blank listings: African mahogany/padauk, ash, bamboo, basswood, beli,
birch, bocote, Bolivian/Patagonian rosewood, hickory, lati, leopardwood,
Osage orange, Peruvian walnut, red oak, sapele, Spanish cedar, yellowheart,
canarywood, bubinga and ebony. This is a catalog snapshot, not a stock check
or a guarantee of boards long enough for a frame. The requested pine,
select pine, live oak and poplar entries do not claim verified Rockler stock.
Colors are illustrative values; procedural textures do not copy vendor photos.

Commercial examples include General Finishes water-based dye stains (red,
blue, yellow, green, orange and traditional shades), its Water Based Wood
Stain Whitewash, High Performance water-based polyurethane and Arm-R-Seal
oil-based urethane varnish. Choose coverage and sheen; oil-based topcoat
previews add illustrative amber warmth. Coverage is a **visual** parameter,
not a manufacturer mixing dose. Natural variation, preparation, blotching,
age/UV changes, physical grain and char adhesion are not calibrated.

Choose a same-line color blend and final volume in **ml** to obtain scaled
quantities, or choose **GF Dye Stain Reducer** with a selected final-batch
fraction. A 100 ml batch with 20% reducer and a 25:75 red/blue stain blend is
20 ml red, 60 ml blue and 20 ml reducer. Quantities sum to the specified batch,
rounded to 0.01 ml; no density conversion is assumed. Proportions are chosen
by the user, **not reverse-engineered from screen RGB** or certified to match
the preview. Whitewash and dye lines are not blended here.

The explicit **GF 50:50 varnish glaze** uses the manufacturer's published
stain/High Performance ratio, not Arm-R-Seal. Follow the linked instructions,
including the base layer and protective topcoats. Other topcoats are separate
layers, not extra ingredients in the stain batch. Do not mix water-based
products with oil-based stains/sealers. Test matching scrap with the entire
finish schedule. Sources are linked in the interface:
[GF reducer guidance](https://generalfinishes.com/wood-finishes-retail/water-based-wood-stains-and-dye-stains/water-based-dye-stain-reducer),
[GF glaze guidance](https://university.generalfinishes.com/faqs/how-can-i-create-custom-glaze-wash-varnish-or-stain),
[Rockler dye colors](https://www.rockler.com/general-finishes-water-based-stain-reducer-stains),
[Whitewash](https://www.rockler.com/general-finishes-water-based-wood-stain-whitewash),
and [topcoats](https://www.rockler.com/shop-by-brand/general-finishes/general-finishes-wood-sealers).
Paint cards/email chips use a representative **approximate** wood-finish
color in Wood mode; they are not calibrated stain samples or tint formulas.

Choose an image from **Your picture** at the top of the left controls.
**Pick frame color from artwork** activates a crosshair in the 3D preview.
Click a small spot on the visible artwork to set the finish from that original
image pixel (or the corrected artwork when applied). It works in front and perspective views, without sampling lighting,
shadows or downscaled preview pixels. Frame, gap and cream-padding clicks are
rejected with a message; the picker remains active so you can try again.
Transparent image pixels are composited against the picture's cream background.
After a successful pick, normal orbit controls return. Escape or the active
picker button cancels without changing the finish. Save project keeps the result.
Images: PNG/JPEG/WebP, max 20 MB and 40 megapixels.

Import opens **Correct image perspective**, which locally detects a candidate
four-corner artwork outline. Review all four corners before applying: detection
can select the photographed frame/background instead of the artwork. Select a
corner and click its position, or edit its X/Y percentages. If no outline is
found, mark the corners manually. **Apply correction** rectifies the artwork to
the defined Image width/height ratio, with a maximum 2048-pixel longest edge.
Changing those dimensions regenerates the corrected image. **Cancel image
selection** discards a newly selected image and restores the previous artwork
(or leaves the frame empty); **Keep current image** accepts it without
correction. Cancelling correction for an already loaded image leaves it as-is.
**Use original image** removes an applied correction.
OpenCV loads on demand from the local designer server, without an image upload.
Projects retain the original image bytes and normalized corner coordinates,
not a second image; opening regenerates the correction locally. Preview/color
sampling use the corrected image, but email still attaches the original artwork.

Set the physical **Image width** and **Image height** independently of the clear
opening dimensions. The picture is centered, not stretched to fill the opening.
An 8 x 8 image in an 8.5 x 8.5 opening leaves exactly 0.25 inches on all four sides.
The clearance readout shows gaps or overlaps per side. Gaps reveal a recessed
surface in the outer frame finish; the rails and picture cast soft shadows
onto it. This backing is a visual representation, not an added machining pass.
The uploaded artwork fits without stretching inside the image rectangle;
cream padding appears only there when aspect ratios differ, not in the frame gap.
Set **Image thickness (inches)** and select
**Custom: front flush** (front at the frame's front, thickness extends backward),
**Custom: back aligned** (back at the frame's back, thickness extends forward), or
**Regular: 1/4-inch rear rabbet**, then
click **Apply image dimensions**. Orbit to see the neutral-colored solid edges
and backing. Zero thickness gives a flat picture. Thickness may exceed the
frame depth; this shows protrusion rather than automatically changing the frame.
The Regular choice creates an actual rear recess and front retaining lip in the
outer frame, rather than a floater. Its depth is adjustable beside the menu,
defaulting to **3/8 inch**. Existing back-loader widths/depths are preserved and
can also be adjusted in the selected frame's loading controls. Narrow molding or
a rabbet consuming the whole stock thickness is rejected without changing the
design. Applying a Custom alignment removes the outer back-loader preset.
Floater construction remains separate and disables this alignment menu when
the innermost frame is a floater.
Older designs without image dimensions retain their original full-opening picture
size. Older designs without thickness/alignment use zero thickness and back alignment.
**Save project** downloads one JSON file containing the original image, image
thickness/alignment, other dimensions, operations, bits, finish, paint settings
and supplied recipes. **Open project** restores it all, including the picture.
Saving offers an editable filename, initially the name of the JSON file you
opened (or the last name used to save). Cancel leaves that name unchanged.
New projects default to `frame-project.json`; a missing `.json` extension is
added automatically. Downloads do not silently overwrite the original file:
your browser controls the destination and may add a duplicate-name suffix.
Saving/opening involves no uploads. An embedded private photo makes the
project file private too. Maximum project file size is 40 MB; embedded images
retain the 20 MB / 40 megapixel limits. Older design-only JSON files still open
without a picture. Export view downloads a PNG of the current 3D view.

## Paint targets and mixing

Select Sherwin-Williams, Valspar, Behr, Benjamin Moore or Zinsser in the paint
panel, choose a total batch quantity and either grams or milliliters, then
**Apply paint settings**. **Save color-target card** creates a text card with
the selected company and screen hex/sRGB target. This does not identify an
official paint color or proprietary tint formula. Have a store match a physical
sample and evaluate a dried swatch under the intended lighting.

### Email the artwork, frame preview and paint chip

In the paint panel, **Send artwork, frame preview & paint chip** sends three
attachments through Gmail:

- The original artwork, unchanged (PNG, JPEG or WebP).
- A PNG of the current assembled 3D camera view, up to 1600 pixels on its longest edge.
- A PNG paint chip with the selected frame/mat color, hex/sRGB, paint company
  and a prominent warning that it is not a manufacturer tint formula.

The email also includes the target-card text. Select the frame/mat being
matched and set the camera view before sending. A loaded artwork image and
working 3D preview are required. Total attachments are limited to 24 MB;
oversized emails are rejected rather than silently omitting or altering artwork.
The recipient initially defaults to the configured sender; change it if needed.
Recipient and Gmail credentials are not part of the project JSON.

**One-time Gmail setup:** save your project first, then copy
`.env.local.example` to `.env.local` in the program folder. Edit it locally:

```ini
GMAIL_SENDER=your-address@gmail.com
GMAIL_APP_PASSWORD=your-16-character-app-password
```

Use an actual Gmail app password, not your normal Google password. See
[Google's app-password instructions](https://support.google.com/accounts/answer/185833?hl=en).
Two-step verification is required; some managed, security-key-only or Advanced
Protection accounts do not offer app passwords. Do not bypass account restrictions.
Google recommends Sign in with Google when supported; this local implementation
uses the app-password SMTP option you selected.

The private `.env.local` file contains a credential in plain text. Restrict access
to it and never share it, paste it into chat, or include it in a project/commit.
It is ignored by Git and blocked from browser access by Vite. Credentials are
read only by the local Node server and never put in browser code or email attachments.
Revoke the app password if you stop using it or it is exposed.

Changing settings may reload the app/server, so reopen your saved project
afterward. Click **Check email setup**. This checks local configuration only;
Gmail authenticates when sending. Click **Send** to explicitly transmit your
artwork/preview/chip via Gmail. Images are held in memory, not saved by the server.
There is no automatic send or retry. Success means Gmail accepted the message
for delivery, not proof it reached the inbox; check spam before retrying.
SMTP connection/authentication/rejection errors are shown explicitly without
logging the app password. This needs the local Node server; a static hosting
of `dist` alone cannot send email.

The optional **experimental** calculator normalizes idealized CMY + black/white
channel components to the batch total (rounded to 0.01 units). It is **not a
predictive pigment model or a paint-ready recipe**, has no manufacturer
calibration, and can produce very different physical colors. Its ratios are
the same for all companies. Use compatible materials from one product line for
small test swatches only. There is no grams-to-ml conversion.

No manufacturer recipes are bundled or inferred. To use manufacturer or
measured data you already have, import a JSON array with this structure:

```json
[
  {
    "name": "Your recorded swatch name",
    "brand": "Behr",
    "productLine": "Exact product line",
    "base": "Exact base",
    "sheen": "Satin",
    "targetHex": "#906044",
    "source": "Your manufacturer formula reference or measured experiment record",
    "basis": "measured",
    "unit": "g",
    "ingredients": [
      { "colorant": "Exact base product", "quantity": 90 },
      { "colorant": "Exact compatible colorant", "quantity": 10 }
    ]
  }
]
```

The numbers above illustrate the format only, **not a real mixing recipe**.
Use `manufacturer` or `measured` for basis and `g` or `ml` for unit.
Quantities must include **all ingredients, including base paint**, in the
same unit. Import replaces the current list (at most 100 recipes / 1 MB).
Select its company and recipe; **Use recipe target color** selects that recipe's
recorded target. Quantities appear only when its target and units match the
current selection. Different bases/product lines/sheens are never treated as
interchangeable. Scaling is proportional: respect the source's restrictions
and dispensing precision. Imported provenance is displayed but not independently
verified; supplying a source field does not certify a formula.

No automatic persistence: apply dimension changes and use **Save project**
before closing/reloading.
This is visualization, not a CNC/cut-list or woodworking safety tool. The
preview does not verify joinery strength, remaining stock thickness, bit
clearance, picture rebates, glass fit or workholding.
