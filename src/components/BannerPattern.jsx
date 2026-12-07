import { useLayoutEffect, useMemo, useRef, useState } from "react";

// Decorative "pixel mosaic" on the right of the blue banners (Home hero and the
// page banners), like a zoomed-in raster tile from a satellite image.
//
// - Square cells, 22px with a 2px gap (16.5px / 1.5px below 640px). Cells keep
//   their size in every banner; a short banner just shows a thinner, vertically
//   centered slice of the same mosaic.
// - Four tints of accent-soft (#D8E8F8) at increasing opacity, assigned from
//   smooth value noise so neighbouring cells correlate (fields, water, terrain)
//   instead of looking like static. About 2.5% brighter "highlight" cells and a
//   few empty "no-data" cells.
// - It covers the right 45% of the banner (35%, about half opacity and no
//   highlights below 1280px, where the text runs close to the right edge).
//   Fullest at the right edge; toward the left, cells are skipped more often
//   and get fainter, so the fade is pixelated rather than a gradient, and it
//   is gone well before the text column.
// - Deterministic: every cell's tint and random draws come from a fixed seed
//   and are counted from the right edge, so the pattern is the same on every
//   load and every screen; only how far left the fade reaches depends on the
//   banner's width.

const CELL = 22;
const GAP = 2;
const PITCH = CELL + GAP;
const MAX_COLS = 48;
const ROWS = 30;

const TINTS = [0.08, 0.16, 0.26, 0.38];
const HIGHLIGHT = 0.55;

// Banner width breakpoints (px). Below 1280px the text runs close to the right
// edge, so the mosaic is narrower and fainter there and has no highlights
// (keeping text over it at 4.5:1 contrast or better); below 640px its cells are
// smaller too.
const PHONE = 640;
const TABLET = 1280;
const SHARE = { desktop: 0.45, tablet: 0.35, phone: 0.35 };
const SCALE = { desktop: 1, tablet: 1, phone: 0.75 };
const STRENGTH = { desktop: 1, tablet: 0.55, phone: 0.5 };

// Small seeded PRNG (mulberry32).
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Value noise: random values on a coarse lattice, smoothly interpolated.
function valueNoise(random, spacing) {
  const w = Math.ceil(MAX_COLS / spacing) + 2;
  const lattice = Array.from({ length: w * (Math.ceil(ROWS / spacing) + 2) }, random);
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x / spacing);
    const j = Math.floor(y / spacing);
    const u = smooth(x / spacing - i);
    const v = smooth(y / spacing - j);
    const at = (di, dj) => lattice[(j + dj) * w + i + di];
    const top = at(0, 0) * (1 - u) + at(1, 0) * u;
    const bottom = at(0, 1) * (1 - u) + at(1, 1) * u;
    return top * (1 - v) + bottom * v;
  };
}

// Every possible cell, counted from the right edge (r = 0 is the rightmost
// column): its tint, whether it is a highlight, and two fixed random draws.
const GRID = (() => {
  const random = rng(20261207);
  const coarse = valueNoise(random, 7);
  const fine = valueNoise(random, 3);
  const grid = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let r = 0; r < MAX_COLS; r += 1) {
      const value = 0.65 * coarse(r, row) + 0.35 * fine(r, row);
      const tint = Math.min(3, Math.max(0, Math.floor((value - 0.2) / 0.15)));
      const roll = random();
      grid.push({ r, row, keep: random(), roll, base: roll > 0.975 ? HIGHLIGHT : TINTS[tint] });
    }
  }
  return grid;
})();

// The cells shown when the mosaic is `cols` columns wide; `highlights` false
// draws highlight cells at the brightest normal tint instead.
const cache = new Map();
function cellsFor(cols, highlights) {
  const key = `${cols}-${highlights}`;
  if (cache.has(key)) return cache.get(key);
  const cells = [];
  for (const { r, row, keep, roll, base } of GRID) {
    if (r >= cols) continue;
    const x = 1 - r / Math.max(1, cols - 1); // 0 at the left of the mosaic, 1 at the right
    const density = Math.min(1, Math.max(0, (x - 0.15) / 0.6)) ** 1.6;
    if (keep >= density) continue;
    if (density > 0.8 && roll > 0.94 && roll < 0.97) continue; // "no-data" gap
    cells.push({
      x: -(r + 1) * PITCH + GAP,
      y: row * PITCH,
      opacity: Math.round(Math.min(base, highlights ? HIGHLIGHT : TINTS[3]) * (0.45 + 0.55 * density) * 100) / 100,
    });
  }
  cache.set(key, cells);
  return cells;
}

export default function BannerPattern() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  // Track the banner's width (the SVG's parent).
  useLayoutEffect(() => {
    const banner = ref.current?.parentElement;
    if (!banner) return undefined;
    const update = () => setWidth(banner.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(banner);
    return () => observer.disconnect();
  }, []);

  const size = !width || width >= TABLET ? "desktop" : width <= PHONE ? "phone" : "tablet";
  const span = width * SHARE[size];
  const cols = Math.min(MAX_COLS, Math.floor(span / (PITCH * SCALE[size])));
  const highlights = size === "desktop";
  const cells = useMemo(() => cellsFor(cols, highlights), [cols, highlights]);

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      focusable="false"
      width={span}
      className="pointer-events-none absolute inset-y-0 right-0 h-full"
      style={{ opacity: STRENGTH[size] }}
    >
      {/* Anchored at the right edge, vertically centered. */}
      <svg x="100%" y="50%" overflow="visible">
        <g
          transform={`scale(${SCALE[size]}) translate(0 ${-(ROWS * PITCH - GAP) / 2})`}
          fill="#D8E8F8"
        >
          {cells.map(({ x, y, opacity }) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={CELL} height={CELL} fillOpacity={opacity} />
          ))}
        </g>
      </svg>
    </svg>
  );
}
