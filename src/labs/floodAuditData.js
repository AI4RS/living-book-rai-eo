// Every number and text label of the Simulator page ("auditing an AI flood
// map", #/simulator). Numbers come from our Sen1Floods11 experiment report
// (Section 7 of the manuscript in review). Do not change or re-round them.
//
// Plain ES module with no Vite-only code: scripts/build-world-path.mjs and
// scripts/check-flood-audit.mjs import it directly with Node.

// ---------------------------------------------------------------------------
// Colours (pass / fail / accent / neutral). Colour is never the only signal:
// every coloured item also carries ✓ / ✕ or the words "pass" / "fail".
export const COLORS = {
  pass: "#009E73",
  fail: "#b42318",
  accent: "#2a4a9c",
  neutral: "#94a3b8", // Tailwind slate-400
  land: "#e2e8f0",
  // Sequential ramp for per-image scores (Images map mode): one hue, light
  // (score 0) to dark (score 1), evenly spaced.
  sequential: [
    "#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced", "#338ced",
    "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96", "#0e3d7e",
  ],
  dotStroke: "#0f172a",
};

// ---------------------------------------------------------------------------
// Map: equirectangular projection, 75°N to 60°S, full longitude range.
// scripts/build-world-path.mjs uses the same settings to draw the land.
export const MAP = {
  scale: 2, // viewBox units per degree
  north: 75,
  south: -60,
  west: -180,
  east: 180,
  // Circle radius = radiusPerSqrtImage × √(test images), in viewBox units.
  radiusPerSqrtImage: 2.2,
  // Phones: circles and labels are drawn larger, since the whole map shrinks.
  phoneCircleFactor: 1.2,
  labelSize: 9,
  phoneLabelSize: 22,
  // Images mode: one dot per test image, pushed apart until no dots overlap
  // (viewBox units).
  imageDotRadius: 2.4,
  phoneImageDotRadius: 4.5,
  dotGap: 0.6,
};
MAP.width = (MAP.east - MAP.west) * MAP.scale;
MAP.height = (MAP.north - MAP.south) * MAP.scale;

export const project = (lat, lon) => ({
  x: (lon - MAP.west) * MAP.scale,
  y: (MAP.north - lat) * MAP.scale,
});

// ---------------------------------------------------------------------------
// Overall scores (Score = IoU), over all 10 test regions.
export const OVERALL = {
  testRegions: 10,
  testImages: 88,
  unet: 0.66,
  thresh: 0.55,
  // Confident water calls (at least 90% sure) that really are water, %.
  wrongWater: 91,
  wrongWaterCI: [86, 94],
  // Real water the model did not call dry with 90% certainty, %.
  missedWater: 87,
};

// Fairness pass mark: a share of the chosen method's overall score.
export const PASS_MARK = { min: 60, max: 100, step: 5, default: 80 };

// Uncertainty & reliability: what the model promises and the tolerance.
export const RELIABILITY = { promised: 90, passAt: 85 };

// ---------------------------------------------------------------------------
// Regions. `ci` is the AI model's 95% interval (bootstrap over images within
// the region); thresholding has no intervals. `wrongWaterCI` is the 95%
// interval of `wrongWater`; `missedWater` has none.
//
// lat / lon: mean centre of the region's hand-labelled Sen1Floods11 images,
// computed on 2026-12-07 from the bounding boxes in the public v1.1 STAC
// catalog (https://storage.googleapis.com/sen1floods11/v1.1/catalog/
// sen1floods11_hand_labeled_source/<Region>_<id>/<Region>_<id>.json, all 446
// items, which give the bounds of each *_S1Hand.tif). Image counts used for
// each centre are in `centreFrom`. These are computed, not approximate.
//
// labelPos (left, right, above, below) places the map label so labels of
// nearby regions don't collide.
export const REGIONS = [
  {
    id: "nigeria", name: "Nigeria", short: "NG", testImages: 4,
    unet: 0.88, ci: [0.09, 0.92], thresh: 0.85,
    wrongWater: 95, wrongWaterCI: [34, 97], missedWater: 99,
    inTraining: true, lat: 9.1, lon: 5.77, centreFrom: 18,
    labelPos: "right",
  },
  {
    id: "sri-lanka", name: "Sri Lanka", short: "LK", testImages: 9,
    unet: 0.87, ci: [0.19, 0.96], thresh: 0.84,
    wrongWater: 100, wrongWaterCI: [83, 100], missedWater: 95,
    inTraining: true, lat: 6.94, lon: 81.04, centreFrom: 42,
    labelPos: "below",
  },
  {
    id: "mekong", name: "Mekong", short: "MK", testImages: 6,
    unet: 0.85, ci: [0.12, 0.9], thresh: 0.75,
    wrongWater: 96, wrongWaterCI: [14, 99], missedWater: 97,
    inTraining: true, lat: 12.48, lon: 105.88, centreFrom: 30,
    labelPos: "right",
  },
  {
    id: "spain", name: "Spain", short: "ES", testImages: 6,
    unet: 0.73, ci: [0.48, 0.82], thresh: 0.62,
    wrongWater: 92, wrongWaterCI: [77, 94], missedWater: 96,
    inTraining: true, lat: 38.15, lon: -0.77, centreFrom: 30,
    labelPos: "above",
  },
  {
    id: "india", name: "India", short: "IN", testImages: 14,
    unet: 0.71, ci: [0.53, 0.81], thresh: 0.7,
    wrongWater: 92, wrongWaterCI: [91, 96], missedWater: 88,
    inTraining: true, lat: 26.47, lon: 93.15, centreFrom: 68,
    // All 68 India images are dated 12 Aug 2016 and lie at 25.7–27.3°N,
    // 92.4–93.9°E (north-east India), so on a world map the circle sits next
    // to Bangladesh.
    labelPos: "right",
  },
  {
    id: "paraguay", name: "Paraguay", short: "PY", testImages: 13,
    unet: 0.59, ci: [0.37, 0.76], thresh: 0.38,
    wrongWater: 90, wrongWaterCI: [77, 95], missedWater: 93,
    inTraining: true, lat: -24.24, lon: -57.08, centreFrom: 67,
    labelPos: "right",
  },
  {
    id: "usa", name: "USA", short: "US", testImages: 14,
    unet: 0.54, ci: [0.34, 0.77], thresh: 0.48,
    wrongWater: 73, wrongWaterCI: [45, 98], missedWater: 88,
    inTraining: true, lat: 39.1, lon: -95.08, centreFrom: 69,
    labelPos: "right",
  },
  {
    id: "ghana", name: "Ghana", short: "GH", testImages: 10,
    unet: 0.52, ci: [0.12, 0.6], thresh: 0.49,
    wrongWater: 87, wrongWaterCI: [86, 98], missedWater: 65,
    inTraining: true, lat: 9.83, lon: -1.17, centreFrom: 53,
    labelPos: "left",
  },
  {
    id: "somalia", name: "Somalia", short: "SO", testImages: 6,
    unet: 0.45, ci: [0.25, 0.56], thresh: 0.37,
    wrongWater: 96, wrongWaterCI: [94, 99], missedWater: 81,
    inTraining: true, lat: 3.62, lon: 45.39, centreFrom: 26,
    labelPos: "right",
  },
  {
    id: "pakistan", name: "Pakistan", short: "PK", testImages: 6,
    unet: 0.19, ci: [0.06, 0.29], thresh: 0.18,
    wrongWater: 50, wrongWaterCI: [8, 80], missedWater: 51,
    inTraining: true, lat: 31.33, lon: 71.18, centreFrom: 28,
    labelPos: "left",
  },
  {
    id: "bolivia", name: "Bolivia", short: "BO", testImages: 15,
    unet: 0.62, ci: [0.42, 0.74], thresh: 0.72,
    wrongWater: 90, wrongWaterCI: [75, 95], missedWater: 81,
    inTraining: false, lat: -13.82, lon: -65.02, centreFrom: 15,
    labelPos: "left",
  },
];

// Fallback coordinates, used only if the real centres could not be computed
// (mark the regions `approximate: true` then). Not used at the moment.
export const FALLBACK_COORDS = {
  nigeria: [8.0, 7.0], "sri-lanka": [7.5, 80.7], mekong: [12.0, 105.0],
  spain: [40.0, -3.0], india: [24.0, 85.0], paraguay: [-24.0, -58.0],
  usa: [38.0, -97.0], ghana: [8.0, -1.0], somalia: [3.0, 45.0],
  pakistan: [29.0, 69.0], bolivia: [-15.0, -65.0],
};

export const TEST_REGIONS = REGIONS.filter((r) => r.inTraining);
export const HELD_OUT = REGIONS.filter((r) => !r.inTraining);

// ---------------------------------------------------------------------------
// Derived values. Pure functions, so the checks script can test them.

// Pass mark as a score: pct % of the method's overall score (0.8 × 0.66 =
// 0.528). Rounded to 1e-9 so float noise never flips a comparison.
export const passMarkScore = (method, pct) =>
  Math.round(((pct * OVERALL[method]) / 100) * 1e9) / 1e9;

export const passesFairness = (region, method, pct) =>
  region[method] >= passMarkScore(method, pct);

export const passesReliability = (value) => value >= RELIABILITY.passAt;

// Problem tags of a region's chosen method, at the default pass mark.
// Thresholding has no confidence values, so only "below pass mark" applies.
export function problemsFor(region, method) {
  const tags = [];
  if (!passesFairness(region, method, PASS_MARK.default)) tags.push("belowPassMark");
  if (method === "unet") {
    if (!passesReliability(region.wrongWater)) tags.push("wrongWater");
    if (!passesReliability(region.missedWater)) tags.push("missedWater");
  }
  return tags;
}

// Step 4 choices: "unet", "thresh" or "warn" (AI model + warning label).
export const methodOfChoice = (choice) => (choice === "thresh" ? "thresh" : "unet");

export const averageScore = (choices) =>
  REGIONS.reduce((sum, r) => sum + r[methodOfChoice(choices[r.id])], 0) / REGIONS.length;

export const unwarnedProblems = (choices) =>
  REGIONS.filter(
    (r) => choices[r.id] !== "warn" && problemsFor(r, methodOfChoice(choices[r.id])).length > 0,
  );

const everywhere = (choice) => Object.fromEntries(REGIONS.map((r) => [r.id, choice]));

export const PRESETS = [
  { id: "unet", label: "AI model everywhere", choices: everywhere("unet") },
  { id: "thresh", label: "Thresholding everywhere", choices: everywhere("thresh") },
  {
    id: "suggestion",
    label: "Our suggestion",
    choices: {
      ...everywhere("unet"),
      bolivia: "thresh",
      ghana: "warn",
      pakistan: "warn",
      somalia: "warn",
      usa: "warn",
    },
  },
];

// ---------------------------------------------------------------------------
// Text.
export const TEXT = {
  intro: [
    "This simulator uses Sen1Floods11, a public dataset of radar satellite images (Sentinel-1) from 11 flood events on six continents. Radar sees through clouds, so it can map floods while the storm is still overhead. In each image, experts drew by hand which pixels are water. The task is segmentation: label every pixel of an image as water or not water.",
    "Two methods do this task and are compared here: an AI model (U-Net), a deep learning network for image segmentation, against simple thresholding with Otsu's method, which calls a pixel water when it is darker on radar than a cut-off computed from the image itself. You check, step by step, whether the AI model can be trusted everywhere.",
  ],
  iou: "The score (IoU) measures how well the mapped water overlaps the water experts drew: 1 is perfect, 0 is no overlap.",
  whatThisShows: "What this shows",
  map: {
    label: "Map",
    modes: { regions: "Regions", images: "Images" },
    dotLegend: (method) => `Score (IoU) per image, ${method === "thresh" ? "thresholding" : "AI model"}`,
    noScore: "no score",
    image: "Image",
  },
  notInTraining: "Not in training",
  boliviaRow: "Bolivia (not in training)",
  methods: {
    unet: "AI model",
    thresh: "Thresholding",
  },
  choices: {
    unet: "AI model",
    thresh: "Thresholding",
    warn: "AI model + ⚠ warning",
  },
  problems: {
    belowPassMark: "below pass mark",
    wrongWater: "wrong water",
    missedWater: "missed water",
  },
  steps: [
    { id: "overall", tab: "Overall score", question: "Is the AI model better?" },
    { id: "fairness", tab: "Fairness", question: "Does it work equally well everywhere?" },
    {
      id: "reliability",
      tab: "Uncertainty & reliability",
      question: "When the model is sure, is it right?",
    },
    { id: "decision", tab: "Your decision", question: "Which map would you publish for each region?" },
  ],
  back: "Back",
  next: "Next",
  step1: {
    unetCard: "AI model (U-Net)",
    threshCard: "Simple thresholding",
    cardSub: "Score (IoU) over all 10 test regions",
    sentence: "On this score alone, the AI model would replace thresholding everywhere.",
    button: "Looks better. Check every region",
  },
  step2: {
    method: "Method",
    passMark: "Pass mark",
    counter: (fails, total) => `${fails} of ${total} regions fail`,
    callout:
      "Over all images the AI model scores 0.66, but in Pakistan, Somalia and Ghana it falls below the pass mark. Only Pakistan is clearly below: the other two have wide ranges because each region has only 4 to 14 test images. Thresholding struggles in Pakistan and Somalia too: there, dry ground looks as dark as water on radar. In Bolivia, which the AI model never saw in training, thresholding is better.",
    howTo:
      "A region passes if its score is at least the pass mark, set by default to 80% of the method's overall score. You can change the pass mark from 60% to 100% with the slider, and switch between the AI model and thresholding.",
    noInterval: "No ranges for thresholding.",
    principle: { label: "Book principle: Fairness", href: "#/principles/fairness" },
  },
  step3: {
    setup:
      "For each pixel the AI model says how sure it is that the pixel is water. It claims to be right at least 90% of the time when it is 90% sure.",
    views: { pooled: "All regions together", regions: "Region by region" },
    measures: { wrongWater: "Wrong water", missedWater: "Missed water" },
    measureHelp: {
      wrongWater:
        "Of the pixels the model was at least 90% sure were water, how many really were water?",
      missedWater:
        "Of the pixels that really were water, how many did the model avoid calling dry with 90% certainty?",
    },
    pooledRow: "All 10 test regions",
    promise: "What the model promises",
    tolerance: "Tolerance",
    callouts: {
      pooledWrongWater: {
        kind: "info",
        text: "Over all regions, 91% of confident water calls are right. The confidence looks trustworthy.",
      },
      regionsWrongWater: {
        kind: "risk",
        text: "In Pakistan only 50% and in the USA only 73% of confident water calls are right. The USA passed the Fairness check, so only this check catches it.",
      },
      missedWater: {
        kind: "risk",
        text: "In Ghana and Somalia, and in Bolivia, much of the real flood water was confidently called dry. In Pakistan both problems happen.",
      },
    },
    note: "Some ranges are very wide (Mekong, Nigeria) because one image holds almost all the confident water in those regions.",
    principle: {
      label: "Book principle: Uncertainty & reliability",
      href: "#/principles/uncertainty-reliability",
    },
  },
  step4: {
    reset: "Reset",
    columns: ["Region", "Choice", "Score of the chosen method", "Problems"],
    none: "none",
    average: "Average score over 11 regions",
    compare: { yours: "Your choice", unet: "AI model everywhere", thresh: "Thresholding everywhere" },
    unwarned: "Regions with a known problem and no warning",
    callout:
      "A warning label doesn't change the score, but it tells users where not to trust the map. Using thresholding in Bolivia raises the average a little. Who should decide where a warning is needed? The book argues that people in the affected regions should have a say.",
  },
  sources: {
    heading: "Data and sources",
    data: "Data: Sen1Floods11 v1.1, hand-labelled images (Bonafilia et al. 2020, CVPR Workshops).",
    dataLink: "https://github.com/cloudtostreet/Sen1Floods11",
    numbers:
      "Numbers: our own experiment, training a U-Net on Sen1Floods11 and comparing it with Otsu thresholding on the same test images. Scores are means over 5 training runs; ranges are 95% bootstrap intervals over images within each region.",
    passMarks:
      "Pass marks: a region passes Fairness if its score is at least 80% of the overall score (the four-fifths rule). A region passes Uncertainty & reliability if confident calls are right at least 85% of the time (90% promised, 5 points of tolerance).",
  },
};
