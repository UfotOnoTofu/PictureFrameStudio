import { woods } from './wood';

export const workabilityLabels = { easy: '1 - Easy', moderate: '2 - Moderate', demanding: '3 - Demanding', variable: '4 - Variable', unverified: '5 - Unverified' };
export const stainBehaviorLabels = { even: 'Usually stains evenly (trial first)', conditioner: 'Blotch-prone / conditioner trial first',
  test: 'Finish-system trial needed', unverified: 'Stain behavior unverified' };
export const splinteringLabels = { low: 'Lower splinter tendency', prone: 'Splinter-prone', unverified: 'Splinter tendency not rated' };
export type Workability = keyof typeof workabilityLabels;
export const workabilityCodes: Record<Workability, number> = { easy: 1, moderate: 2, demanding: 3, variable: 4, unverified: 5 };
export type StainBehavior = keyof typeof stainBehaviorLabels;
export type Splintering = keyof typeof splinteringLabels;
export interface WoodProperties {
  costPerBF: number | null;
  workability: Workability;
  jankaLbf: number | null;
  stainBehavior: StainBehavior;
  splintering: Splintering;
  tools: string;
  crossGrain: string;
  staining: string;
  notes: string;
}
export type WoodPropertyOverrides = Record<string, WoodProperties>;
const workabilityRatings: Record<string, Workability> = {
  pine: 'easy', 'select-pine': 'easy', 'live-oak': 'demanding', 'white-oak': 'moderate', cherry: 'easy',
  maple: 'moderate', 'curly-maple': 'variable', poplar: 'easy', walnut: 'easy', mahogany: 'easy',
  padauk: 'easy', zebrawood: 'demanding', wenge: 'demanding', purpleheart: 'demanding',
  'african-mahogany': 'easy', 'african-padauk': 'easy', ash: 'moderate', bamboo: 'variable',
  basswood: 'easy', beli: 'easy', birch: 'easy', bocote: 'variable', 'bolivian-rosewood': 'moderate',
  hickory: 'demanding', lati: 'moderate', leopardwood: 'demanding', 'osage-orange': 'demanding',
  'peruvian-walnut': 'easy', 'red-oak': 'moderate', sapele: 'demanding', 'spanish-cedar': 'variable',
  yellowheart: 'moderate', canarywood: 'easy', bubinga: 'variable', ebony: 'demanding',
  'patagonian-rosewood': 'demanding', spruce: 'easy', larch: 'variable', aspen: 'easy',
  hornbeam: 'demanding', alder: 'easy', beech: 'moderate', 'european-oak': 'moderate',
  elm: 'demanding', pear: 'easy', lime: 'easy', 'european-ash': 'moderate',
};
const conditionerWoods = new Set(['pine', 'select-pine', 'cherry', 'maple', 'curly-maple', 'poplar', 'birch', 'spruce']);
const receptiveWoods = new Set(['live-oak', 'white-oak', 'red-oak', 'walnut', 'mahogany', 'ash',
  'peruvian-walnut', 'osage-orange', 'hickory', 'hornbeam', 'alder', 'european-oak', 'elm', 'european-ash']);
export const woodJanka: Record<string, number> = {
  pine: 540, 'select-pine': 380, 'live-oak': 2680, 'white-oak': 1350, cherry: 950, maple: 1450,
  poplar: 540, walnut: 1010, mahogany: 900, padauk: 1710, zebrawood: 1830, wenge: 1930, purpleheart: 2520,
  'african-mahogany': 850, 'african-padauk': 1710, ash: 1320, basswood: 410, beli: 1480, birch: 930,
  bocote: 2010, 'bolivian-rosewood': 1960, hickory: 1880, lati: 1200, leopardwood: 2150,
  'osage-orange': 2620, 'peruvian-walnut': 960, 'red-oak': 1220, sapele: 1360, 'spanish-cedar': 600,
  yellowheart: 1790, canarywood: 1520, bubinga: 2410, ebony: 3080, 'patagonian-rosewood': 3630,
  spruce: 380, larch: 740, aspen: 380, hornbeam: 1630, alder: 650, beech: 1450,
  'european-oak': 1120, elm: 990, pear: 1660, lime: 700, 'european-ash': 1480,
};
const priceSource = 'https://www.thewoodyard.com/current-pricing-list/';
export const woodPriceDate = '2026-12-04';
interface PriceReference { costPerBF: number; basis: string; source: string }
const price = (costPerBF: number, basis: string): PriceReference => ({ costPerBF, basis, source: priceSource });
export const woodPrices: Record<string, PriceReference> = {
  pine: price(3.75, 'White pine, 4/4; not a quote for every whitewood species or the Scots-pine photo.'),
  'white-oak': price(10, 'White oak, 4/4, ordinary stock; quartersawn and knotty grades differ.'),
  cherry: price(6.75, 'Retail Cherry, 4/4; not a verified quote for the European wild-cherry photo.'),
  maple: price(8.35, 'Hard maple, 4/4; not a quote for the Norway-maple photo or all soft maples.'),
  'curly-maple': price(16, 'Curly maple, 4/4; figure quality and maple species affect price.'),
  poplar: price(5.35, 'Retail Poplar, 4/4; not European aspen.'),
  walnut: price(16.50, 'Walnut, 4/4 regular stock; shorts and figured stock differ.'),
  mahogany: price(7.50, 'Honduran mahogany, 4/4; not African mahogany or every wood sold as mahogany.'),
  padauk: price(20, 'Retail Padauk, 4/4; confirm botanical species with supplier.'),
  zebrawood: price(28, 'Retail Zebra, 4/4.'),
  wenge: price(22, 'Wenge, 4/4.'),
  purpleheart: price(12, 'Retail Purple Heart, 4/4.'),
  ash: price(7.50, 'Retail Ash, 4/4; not a verified European-ash quote.'),
  basswood: price(5.95, 'Basswood, 4/4; not European small-leaved lime.'),
  bocote: price(28, 'Bocote, 4/4.'),
  'bolivian-rosewood': price(22, 'Bolivian Rosewood, 4/4 regular stock; select grade differs.'),
  hickory: price(6, 'Hickory, 4/4; knotty grade differs.'),
  leopardwood: price(25, 'Retail Leopard Wood, 4/4.'),
  'osage-orange': price(19, 'Osage Orange, 4/4.'),
  'peruvian-walnut': price(14.50, 'Peruvian Walnut, 4/4.'),
  'red-oak': price(6.10, 'Red Oak, 4/4.'),
  sapele: price(9.10, 'Sapele, 4/4.'),
  'spanish-cedar': price(11.25, 'Spanish Cedar, 4/4.'),
  yellowheart: price(20, 'Retail Yellow Heart, 4/4.'),
  canarywood: price(17, 'Retail Canary Wood, 4/4.'),
  beech: price(12.25, 'Euro Beech, 16/4 (4-inch rough stock), not 4/4; thickness affects price.'),
};
export const photographedWoodPrices: Record<string, string> = {
  cherry: 'Your photos show cherry S3S 13/16 in: 7.5 @ $7.99 ($59.93), and S3S 1-3/4 in: 12.2 @ $9.99 ($121.88).',
  'african-mahogany': 'Your photo shows African mahogany 15/16 in: 4.4 @ $12.99 ($57.16).',
  padauk: 'Your photo shows padauk shorts S2S 15/16 in: 1.7 @ $14.99 ($25.48).',
  leopardwood: 'Your photo shows leopardwood shorts S2S 15/16 in: 1.5 @ $19.99 ($29.98).',
};
export const stainPreparationSource = 'https://university.generalfinishes.com/videos/how-achieve-uniform-stain-color-using-water-based-pre-stain-conditioner-0';
export const workabilitySource = 'https://www.wood-database.com/wood-articles/wood-workability/';
interface WorkingReference {
  tools: string; crossGrain: string; staining: string; basis: string; sources: string[];
}
const unmeasuredCrossGrain = 'No measured cross-grain failure rate in the reference. Grain direction, sharpness and exit-edge support affect chipping.';
const unmeasuredStain = 'Clear finishing is generally cooperative, but stain uptake is not rated by this reference. Test the selected stain on matching scrap.';
const blotching = 'Blotch-prone: absorption can be uneven. Test the stain and compatible conditioner, gel stain or toner according to the finish manufacturer.';
function work(slug: string, tools: string, crossGrain = unmeasuredCrossGrain,
  staining = unmeasuredStain, basis = ''): WorkingReference {
  return { tools, crossGrain, staining, basis, sources: [`https://www.wood-database.com/${slug}/`] };
}
export const woodWorkingNotes: Record<string, WorkingReference> = {
  pine: work('scots-pine', 'Generally easy with hand and machine tools; other whitewoods vary.',
    unmeasuredCrossGrain, blotching, 'Scots-pine workability reference; whitewood is not a single species.'),
  'select-pine': work('eastern-white-pine', 'White-pine reference: easy to machine. Confirm the species behind the clear grade.',
    unmeasuredCrossGrain, blotching, 'Eastern white pine is a reference, not a botanical identification of all select pine.'),
  'live-oak': work('live-oak', 'Demanding cutting effort because of high density; harder to work than many other oaks.',
    unmeasuredCrossGrain, 'Reported to accept stain and finish well; trial the actual grain and finish.'),
  'white-oak': work('white-oak', 'Generally good machining results; tool wear is not quantified.',
    unmeasuredCrossGrain, 'Generally accepts stain well. Open grain remains visible; iron contact can discolor wet wood.'),
  cherry: work('black-cherry', 'Very cooperative, stable, generally clean machining.',
    unmeasuredCrossGrain, blotching, 'Black-cherry reference; the built-in photograph is European wild cherry, not black cherry.'),
  maple: work('hard-maple', 'Moderate effort; harder than soft maple. High-speed machining can scorch it.',
    'Wild or figured grain needs extra care; cross-grain chipping is setup-dependent.', blotching,
    'Hard-maple reference; the built-in photograph is Norway maple. Maple species differ.'),
  'curly-maple': { ...work('hard-maple', 'Variable: curl is figure, not a species. Density and machining effort depend on the maple.',
    'Grain reversals in figured wood increase tear-out risk; cross-grain splintering is not numerically rated.', blotching,
    'Maple workability plus curly-maple figure guidance; not a measured cutter-wear score.'),
    sources: ['https://www.wood-database.com/hard-maple/', 'https://www.wood-database.com/curly-maple/'] },
  poplar: work('poplar', 'Low cutting effort, but soft surfaces can become fuzzy during shaping or sanding.',
    'Fuzzy or ragged exit edges are a concern; low hardness does not guarantee clean machining.', blotching,
    'Commercial yellow-poplar reference, not European aspen.'),
  walnut: work('black-walnut', 'Generally easy with straight, regular grain.',
    'Irregular or figured grain can tear during surfacing; cross-cut exit edges still need care.',
    'Usually accepts stain well, although its natural color is commonly retained.'),
  mahogany: work('honduran-mahogany', 'Generally very easy; slight cutter dulling is reported.',
    'Figured or irregular sections may chip or tear during machining.',
    'Generally accepts stain and finish well.', 'Honduran/genuine mahogany reference; other marketed mahoganies can differ.'),
  padauk: work('african-padauk', 'Usually cooperative rather than exceptionally difficult.',
    'Interlocked and quartersawn sections can tear during planing.',
    'Open pores affect smooth finishes; some oil-based coatings can have curing problems. Stain uptake is not rated.',
    'African-padauk reference; confirm the species of generic padauk stock.'),
  zebrawood: work('zebrawood', 'Sawing is generally cooperative; planing and surfacing can be demanding.',
    'Interlocked grain commonly causes tear-out.',
    'Clear finishes are generally cooperative; large pores may require filling. Stain uptake is not rated.'),
  wenge: work('wenge', 'Demanding; reported to dull cutters. Density differences can make sanding uneven.',
    'Highly splinter-prone, including large splinters; unfinished edges deserve particular care.',
    'Large pores complicate a level finish; dark natural color limits visible light-colored stain effects. Stain uptake is not rated.'),
  purpleheart: work('purpleheart', 'Moderate cutter dulling; heat or dull tooling can release resin that gums tools.',
    'Grain orientation can make tear-out difficult to avoid during planing.',
    'Stain uptake is not rated; natural purple color and color changes make a matching trial especially important.'),
  'african-mahogany': work('african-mahogany', 'Generally cooperative; cutter wear is not quantified.',
    'Interlocked sections can tear during machining.', unmeasuredStain,
    'Khaya / African mahogany reference, not Honduran mahogany.'),
  'african-padauk': work('african-padauk', 'Generally cooperative cutting.',
    'Interlocked or quartersawn sections can tear during planing.',
    'Open pores and possible oil-based finish curing issues require a finish trial; stain uptake is not rated.'),
  ash: work('white-ash', 'Generally good results with hand and machine tools.', unmeasuredCrossGrain,
    'Generally accepts stain well; porous grain affects the appearance.', 'White-ash reference; other ash species differ.'),
  bamboo: work('bamboo', 'Potentially heavy cutter wear from silica; behavior depends on species and laminated product.',
    'Cross-cut fibers can split and pull out; end-grain tear-out is a specific concern.',
    'Generally accepts stain and finish, but trial the actual laminate and any adhesive/sealer.',
    'Bamboo reference; processed flooring, laminates and solid culms are not interchangeable.'),
  basswood: work('basswood', 'Very low hand-tool effort; softness can make machine-finished edges less crisp.',
    'Soft fibers may become fuzzy; easy carving does not imply clean cross-grain machining.'),
  beli: work('beli', 'Generally cooperative to machine; movement in service can be significant.',
    'Interlocked sections can tear.', unmeasuredStain),
  birch: work('downy-birch', 'Generally cooperative; wild grain can be troublesome.',
    'Wild-grained sections can tear during machining.', blotching,
    'Downy-birch reference matching the photograph; other birches differ.'),
  bocote: work('bocote', 'Generally machines well, but silica in some species can dull cutters.',
    unmeasuredCrossGrain, 'Natural oils and strong natural color warrant a finish trial; stain uptake is not rated.'),
  'bolivian-rosewood': work('pau-ferro', 'Fair workability; cutting edges can dull.',
    'Irregular grain can tear during machining.',
    'Finish compatibility should be tested; stain uptake is not rated.', 'Pau ferro / Bolivian rosewood reference.'),
  hickory: work('shagbark-hickory', 'Demanding; reported to blunt cutters.',
    'Tear-out is a common machining concern with insufficiently sharp edges.',
    'Generally accepts stain and finish.', 'Shagbark-hickory reference; hickory species vary.'),
  lati: work('lati', 'Higher cutting resistance and moderate cutter dulling.',
    unmeasuredCrossGrain, unmeasuredStain),
  leopardwood: work('leopardwood', 'Demanding because of high density.',
    'Planing tear-out is a specific concern; protect cross-cut exit edges too.', unmeasuredStain),
  'osage-orange': work('osage-orange', 'High cutting effort from hardness, but relatively little cutter dulling is reported.',
    unmeasuredCrossGrain, 'Generally accepts stain and finish; natural yellow/orange color affects the final result.'),
  'peruvian-walnut': work('peruvian-walnut', 'Generally cooperative with regular grain.',
    'Irregular or figured grain can tear during surfacing.', 'Generally accepts stain and finish.'),
  'red-oak': work('red-oak', 'Generally good machining results.', unmeasuredCrossGrain,
    'Generally accepts stain well. Open pores affect appearance; wet iron contact can discolor it.'),
  sapele: work('sapele', 'Planing/routing can be troublesome; slight cutter dulling.',
    'Interlocked grain can cause pronounced tear-out.',
    'Clear finishing is generally cooperative; stain uptake is not rated. Iron contact can cause discoloration.'),
  'spanish-cedar': work('spanish-cedar', 'Low cutting effort; gum pockets can clog cutting tools.',
    'Soft fibers can leave fuzzy surfaces and ragged edges.',
    'Oozing gum can complicate finishing; test the actual board and stain system.'),
  yellowheart: work('yellowheart', 'Generally cooperative, with moderate cutter dulling.',
    'Interlocked or figured grain raises machining difficulty.', unmeasuredStain),
  canarywood: work('canarywood', 'Generally easy with hand and machine tools.',
    'Wild or irregular grain can tear during planing.', unmeasuredStain),
  bubinga: work('bubinga', 'Often cooperative, but silica in some species can prematurely dull cutters.',
    'Figured and interlocked sections can tear during machining.',
    'Natural oils and density warrant a finishing trial; stain uptake is not rated.'),
  ebony: work('gaboon-ebony', 'High cutting effort and cutter dulling.',
    'Interlocked or irregular grain can tear.',
    'Natural oils can complicate bonding; clear finishing is generally cooperative. Stain uptake is not rated.',
    'Gaboon-ebony reference; ebony covers several species with different properties.'),
  'patagonian-rosewood': work('curupay', 'High cutting effort and pronounced cutter dulling.',
    'Irregular grain makes machining difficult.',
    'Stain acceptance is unverified in this reference; trial the actual board.',
    'Curupay / cebil reference commonly marketed as Patagonian rosewood.'),
  spruce: work('norway-spruce', 'Generally easy in knot-free sections; knots complicate cutting.',
    unmeasuredCrossGrain, 'Can stain inconsistently or blotch; test a manufacturer-compatible coloring system.'),
  larch: work('european-larch', 'Usually cooperative; resin can gum saw blades.',
    'Earlywood/latewood hardness differences can leave uneven sanded surfaces.',
    'Stain acceptance is not rated; resin and unequal grain hardness warrant a trial.'),
  aspen: work('european-aspen', 'Low cutting effort; fine fibers can become fuzzy.',
    'Fuzzy machining surfaces are a concern, though easy splitting is not reported.', unmeasuredStain),
  hornbeam: work('european-hornbeam', 'Demanding because of density and toughness.',
    unmeasuredCrossGrain, 'Reported to accept stain and finish well.'),
  alder: work('european-alder', 'Very cooperative cutting and sanding; softness makes dents easy.',
    'Usually straight grain, but wild growth can change machining behavior.',
    'Reported to accept stain well; still test for uneven absorption on the actual board.'),
  beech: work('european-beech', 'Generally good machining; movement with moisture needs allowance.',
    unmeasuredCrossGrain, unmeasuredStain),
  'european-oak': work('english-oak', 'Generally good results with hand and machine tools.',
    unmeasuredCrossGrain, 'Reported to accept stain well; wet iron contact can discolor it.'),
  elm: work('wych-elm', 'Challenging when grain interlocks, especially in quartersawn stock.',
    'Tear-out and fuzzy planed surfaces are concerns.',
    'Reported to accept stain and finish well.'),
  pear: work('pear', 'Generally easy to work with hand and machine tools.', unmeasuredCrossGrain, unmeasuredStain),
  lime: work('european-lime', 'Very low hand-tool effort; soft fibers need care during machining.',
    'Fuzzy surfaces can occur during planing and shaping.', unmeasuredStain),
  'european-ash': work('european-ash', 'Generally good hand- and machine-tool results.',
    unmeasuredCrossGrain, 'Reported to accept stain and finish well.'),
};
export function defaultWoodProperties(species: string): WoodProperties {
  if (!Object.hasOwn(woods, species)) throw new Error('Unknown wood species for working properties.');
  const ref = woodWorkingNotes[species];
  return { costPerBF: woodPrices[species]?.costPerBF ?? null,
    workability: workabilityRatings[species] ?? 'unverified',
    jankaLbf: woodJanka[species] ?? null,
    stainBehavior: conditionerWoods.has(species) ? 'conditioner' : receptiveWoods.has(species) ? 'even'
      : ref ? 'test' : 'unverified',
    splintering: species === 'wenge' || species === 'bamboo' ? 'prone' : 'unverified',
    tools: ref?.tools ?? 'Unverified for this exact species; enter your supplier or workshop observations.',
    crossGrain: ref?.crossGrain ?? 'Species-specific splintering/tear-out data is unverified. Test a matching offcut.',
    staining: ref?.staining ?? 'Species-specific stain acceptance is unverified. Test the complete finish on matching scrap.',
    notes: '' };
}
export function woodListLabel(species: string, overrides: WoodPropertyOverrides = {}) {
  if (!Object.hasOwn(woods, species)) throw new Error('Unknown wood species for list label.');
  const p = overrides[species] ?? defaultWoodProperties(species);
  const stain = { even: 'usually even', conditioner: 'conditioner trial', test: 'test finish', unverified: 'unverified' };
  const splinter = { low: 'lower tendency', prone: 'prone', unverified: 'not rated' };
  return `${woods[species].name} | Cost ${p.costPerBF === null ? 'unknown' : `${p.costPerBF.toFixed(2)} USD/BF`}`
    + ` | Work ${workabilityCodes[p.workability]} (see details below) | Dent ${p.jankaLbf === null ? 'unknown' : `${p.jankaLbf.toLocaleString('en-US')} Janka lbf`}`
    + ` | Stain ${stain[p.stainBehavior]} | Splinter ${splinter[p.splintering]}`;
}
export function parseWoodProperties(value: unknown): WoodProperties {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid wood properties.');
  const v = value as Record<string, unknown>;
  if (v.costPerBF !== null && (typeof v.costPerBF !== 'number' || !Number.isFinite(v.costPerBF) || v.costPerBF < 0)) {
    throw new Error('Wood cost must be a nonnegative USD/board-foot amount, or blank for unknown.');
  }
  const jankaLbf = Object.hasOwn(v, 'jankaLbf') ? v.jankaLbf : null;
  if (jankaLbf !== null && (typeof jankaLbf !== 'number' || !Number.isFinite(jankaLbf) || jankaLbf < 0)) {
    throw new Error('Janka dent resistance must be a nonnegative lbf value, or blank for unknown.');
  }
  const workability = Object.hasOwn(v, 'workability') ? v.workability : 'unverified';
  const stainBehavior = Object.hasOwn(v, 'stainBehavior') ? v.stainBehavior : 'unverified';
  const splintering = Object.hasOwn(v, 'splintering') ? v.splintering : 'unverified';
  if (!isWorkability(workability)) throw new Error('Unknown wood workability category.');
  if (!isStainBehavior(stainBehavior)) throw new Error('Unknown wood staining category.');
  if (!isSplintering(splintering)) throw new Error('Unknown wood splintering category.');
  const text = (key: string) => {
    if (typeof v[key] !== 'string' || v[key].length > 2000) throw new Error(`Wood ${key} must be text of at most 2000 characters.`);
    return v[key];
  };
  return { costPerBF: v.costPerBF, workability, jankaLbf, stainBehavior, splintering,
    tools: text('tools'), crossGrain: text('crossGrain'),
    staining: text('staining'), notes: text('notes') };
}
export function isWorkability(v: unknown): v is Workability {
  return typeof v === 'string' && Object.hasOwn(workabilityLabels, v);
}
export function isStainBehavior(v: unknown): v is StainBehavior {
  return typeof v === 'string' && Object.hasOwn(stainBehaviorLabels, v);
}
export function isSplintering(v: unknown): v is Splintering {
  return typeof v === 'string' && Object.hasOwn(splinteringLabels, v);
}
export interface WoodQuery {
  search: string;
  workability: Workability | 'all';
  stainBehavior: StainBehavior | 'all';
  splintering: Splintering | 'all' | 'exclude-prone';
  minCost: number | null; maxCost: number | null;
  minJanka: number | null; maxJanka: number | null;
  sort: 'name' | 'cost' | 'workability' | 'janka' | 'staining' | 'splintering';
  descending: boolean;
}
export function queryWoods(overrides: WoodPropertyOverrides, query: WoodQuery) {
  for (const [min, max, label] of [[query.minCost, query.maxCost, 'Cost'], [query.minJanka, query.maxJanka, 'Janka']] as const) {
    if ([min, max].some(n => n !== null && (!Number.isFinite(n) || n < 0))) throw new Error(`${label} filters must be nonnegative numbers or blank.`);
    if (min !== null && max !== null && min > max) throw new Error(`${label} minimum must not exceed maximum.`);
  }
  const within = (value: number | null, min: number | null, max: number | null) =>
    min === null && max === null || value !== null && (min === null || value >= min) && (max === null || value <= max);
  const workOrder: Record<Workability, number | null> = { easy: 0, moderate: 1, demanding: 2, variable: null, unverified: null };
  const stainOrder: Record<StainBehavior, number | null> = { even: 0, conditioner: 1, test: 2, unverified: null };
  const splinterOrder: Record<Splintering, number | null> = { low: 0, prone: 1, unverified: null };
  const value = (p: WoodProperties) => query.sort === 'cost' ? p.costPerBF : query.sort === 'janka' ? p.jankaLbf
    : query.sort === 'staining' ? stainOrder[p.stainBehavior] : query.sort === 'splintering' ? splinterOrder[p.splintering]
    : workOrder[p.workability];
  return Object.entries(woods).map(([species, wood]) => ({ species, name: wood.name,
    properties: overrides[species] ?? defaultWoodProperties(species) }))
    .filter(row => row.name.toLocaleLowerCase('en').includes(query.search.trim().toLocaleLowerCase('en'))
      && (query.workability === 'all' || (workabilityCodes[query.workability] <= 3
        ? workabilityCodes[row.properties.workability] <= workabilityCodes[query.workability]
        : row.properties.workability === query.workability))
      && (query.stainBehavior === 'all' || row.properties.stainBehavior === query.stainBehavior)
      && (query.splintering === 'all' || (query.splintering === 'exclude-prone'
        ? row.properties.splintering !== 'prone' : row.properties.splintering === query.splintering))
      && within(row.properties.costPerBF, query.minCost, query.maxCost)
      && within(row.properties.jankaLbf, query.minJanka, query.maxJanka))
    .sort((a, b) => {
      const name = a.name.localeCompare(b.name, 'en');
      if (query.sort === 'name') return query.descending ? -name : name;
      const left = value(a.properties), right = value(b.properties);
      if (left === null || right === null) return left === null ? right === null ? name : 1 : -1;
      return (query.descending ? right - left : left - right) || name;
    });
}
export function parseWoodPropertyOverrides(value: unknown): WoodPropertyOverrides {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid project wood properties.');
  return Object.fromEntries(Object.entries(value).map(([species, properties]) => {
    if (!Object.hasOwn(woods, species)) throw new Error(`Unknown wood properties species: ${species}.`);
    return [species, parseWoodProperties(properties)];
  }));
}
