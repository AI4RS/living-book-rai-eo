import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  COLORS,
  HELD_OUT,
  MAP,
  OVERALL,
  PASS_MARK,
  PRESETS,
  REGIONS,
  RELIABILITY,
  TEST_REGIONS,
  TEXT,
  averageScore,
  methodOfChoice,
  passMarkScore,
  passesFairness,
  passesReliability,
  problemsFor,
  project,
  unwarnedProblems,
} from "./floodAuditData";
import { WORLD_LAND_PATH } from "./worldLand";
// One entry per test image and Bolivia image: id, region, lat, lon (image
// centre), iouUnet, iouThresh (mean over the 5 runs; null when there is no
// score). Made from the experiment's results/*_chips.csv.
import IMAGES from "./floodAuditImages.json";

// Simulator: auditing an AI flood map (#/simulator). Four steps over the
// Sen1Floods11 results in floodAuditData.js; a world map above the steps
// recolours with each step's answer. React state only.
// The map has a Regions | Images toggle: in Images mode each test image is a
// dot coloured by its own score.

const fmt2 = (n) => n.toFixed(2);
const mark = (pass) => (pass ? "✓" : "✕");
const passWord = (pass) => (pass ? "pass" : "fail");
const passColor = (pass) => (pass ? COLORS.pass : COLORS.fail);
const byId = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

function useIsPhone() {
  const query = "(max-width: 639px)";
  const [isPhone, setIsPhone] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setIsPhone(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isPhone;
}

// Width of an element in CSS pixels, so charts draw text at its real size.
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

// Activates a focusable SVG element with Enter or Space, like a button.
const onActivateKey = (fn) => (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fn();
  }
};

// ---------------------------------------------------------------------------
// What each region looks like and says in the current step.

function reliabilityValue(region, view, measure) {
  return view === "pooled" && region.inTraining ? OVERALL[measure] : region[measure];
}

function regionView(region, step, s) {
  if (step === 1) {
    const pass = passesFairness(region, s.fairMethod, s.passPct);
    const score = region[s.fairMethod];
    return {
      fill: passColor(pass),
      suffix: ` ${mark(pass)}`,
      summary: `${TEXT.methods[s.fairMethod]} score ${fmt2(score)}, ${passWord(pass)}`,
      lines: [
        `${TEXT.methods[s.fairMethod]} score: ${fmt2(score)}` +
          (s.fairMethod === "unet" ? ` (range ${fmt2(region.ci[0])} to ${fmt2(region.ci[1])})` : ""),
        `Pass mark: ${fmt2(passMarkScore(s.fairMethod, s.passPct))}`,
        `${mark(pass)} ${passWord(pass)}`,
      ],
    };
  }
  if (step === 2) {
    const value = reliabilityValue(region, s.relView, s.relMeasure);
    const pass = passesReliability(value);
    const label = TEXT.step3.measures[s.relMeasure];
    const pooled = s.relView === "pooled" && region.inTraining;
    return {
      fill: passColor(pass),
      suffix: ` ${mark(pass)}`,
      summary: `${label} ${value}%, ${passWord(pass)}`,
      lines: [
        pooled
          ? `${label}, ${TEXT.step3.views.pooled.toLowerCase()}: ${value}%`
          : `${label}: ${value}%` +
            (s.relMeasure === "wrongWater"
              ? ` (range ${region.wrongWaterCI[0]} to ${region.wrongWaterCI[1]}%)`
              : ""),
        `${mark(pass)} ${passWord(pass)} (pass at ${RELIABILITY.passAt}%)`,
      ],
    };
  }
  if (step === 3) {
    const choice = s.choices[region.id];
    const method = methodOfChoice(choice);
    const problems = problemsFor(region, method);
    const warned = choice === "warn";
    const ring = problems.length > 0 && !warned;
    return {
      fill: method === "unet" ? COLORS.accent : COLORS.neutral,
      ring,
      badge: warned,
      // The method is named in the legend, tooltip and table; the label only
      // carries ✕ for a problem without a warning, so nearby labels fit.
      suffix: ring ? " ✕" : "",
      summary: `${TEXT.choices[choice]}, score ${fmt2(region[method])}${ring ? ", problem without warning" : ""}`,
      lines: [
        `Choice: ${TEXT.choices[choice]}`,
        `Score: ${fmt2(region[method])}`,
        `Problems: ${problems.length ? problems.map((p) => TEXT.problems[p]).join(", ") : TEXT.step4.none}`,
        ...(ring ? ["✕ problem and no warning"] : []),
      ],
    };
  }
  return {
    fill: COLORS.neutral,
    suffix: "",
    summary: `${region.testImages} test images`,
    lines: [],
  };
}

// ---------------------------------------------------------------------------
// World map.

function circleRadius(region, isPhone) {
  return MAP.radiusPerSqrtImage * Math.sqrt(region.testImages) * (isPhone ? MAP.phoneCircleFactor : 1);
}

function labelPlacement(pos, cx, cy, r, fs) {
  const gap = r + 2;
  if (pos === "left") return { x: cx - gap, y: cy + fs * 0.35, anchor: "end" };
  if (pos === "right") return { x: cx + gap, y: cy + fs * 0.35, anchor: "start" };
  if (pos === "above") return { x: cx, y: cy - gap - 1, anchor: "middle" };
  return { x: cx, y: cy + gap + fs * 0.8, anchor: "middle" };
}

// Per-image dots: start at each image's projected centre, then push dots
// apart until none overlap (on phones, neighbouring regions' dots touch too).
// Deterministic.
function layoutImageDots(radius) {
  const dots = IMAGES.map((image) => ({
    ...image,
    regionId: image.region.toLowerCase(),
    ...project(image.lat, image.lon),
  }));
  const minDist = 2 * radius + MAP.dotGap;
  for (let iter = 0; iter < 120; iter++) {
    let moved = false;
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const a = dots[i];
        const b = dots[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist >= minDist) continue;
        if (dist < 1e-6) {
          dx = Math.cos(i + j);
          dy = Math.sin(i + j);
          dist = 1;
        }
        const push = (minDist - dist) / 2 / dist;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return dots;
}

// Score 0..1 -> colour on the sequential ramp (linear between its steps).
function sequentialColor(score) {
  const ramp = COLORS.sequential;
  const t = Math.min(1, Math.max(0, score)) * (ramp.length - 1);
  const i = Math.min(ramp.length - 2, Math.floor(t));
  const f = t - i;
  const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  const a = rgb(ramp[i]);
  const b = rgb(ramp[i + 1]);
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
}

const imageScoreKey = (method) => (method === "thresh" ? "iouThresh" : "iouUnet");

function WorldMap({ step, state, selectedId, onSelect, isPhone }) {
  const [hoverId, setHoverId] = useState(null);
  const [focusId, setFocusId] = useState(null);
  const [mode, setMode] = useState("regions");
  const [tipImageId, setTipImageId] = useState(null);
  const tipId = hoverId ?? focusId ?? selectedId;
  const fs = isPhone ? MAP.phoneLabelSize : MAP.labelSize;
  const showImages = mode === "images";
  // Step 2 follows its method toggle; every other step shows the AI model.
  const dotMethod = step === 1 ? state.fairMethod : "unet";
  const dotRadius = isPhone ? MAP.phoneImageDotRadius : MAP.imageDotRadius;
  const dots = useMemo(() => layoutImageDots(dotRadius), [dotRadius]);
  // Images mode: each region's outline grows to enclose its dots, and its
  // label sits outside the outline.
  const clusterRadius = useMemo(() => {
    const out = {};
    for (const dot of dots) {
      const c = project(byId[dot.regionId].lat, byId[dot.regionId].lon);
      const d = Math.hypot(dot.x - c.x, dot.y - c.y) + dotRadius + 1.5;
      out[dot.regionId] = Math.max(out[dot.regionId] ?? 0, d);
    }
    return out;
  }, [dots, dotRadius]);

  const tipImage = showImages && tipImageId ? dots.find((d) => d.id === tipImageId) : null;
  const tipRegion = !tipImage && tipId ? byId[tipId] : null;
  const tipPos = tipImage ?? (tipRegion ? project(tipRegion.lat, tipRegion.lon) : null);
  const tipView = tipRegion ? regionView(tipRegion, step, state) : null;
  const scoreText = (v) => (v == null ? TEXT.map.noScore : fmt2(v));

  return (
    <div className="card relative overflow-hidden p-2 sm:p-3">
      <div className="mb-2 flex flex-wrap items-center gap-3 px-1">
        <span className="section-label">{TEXT.map.label}</span>
        <Toggle
          label={TEXT.map.label}
          value={mode}
          onChange={(m) => {
            setMode(m);
            setTipImageId(null);
          }}
          options={[
            ["regions", TEXT.map.modes.regions],
            ["images", TEXT.map.modes.images],
          ]}
        />
      </div>
      <svg
        viewBox={`0 0 ${MAP.width} ${MAP.height}`}
        className="block h-auto w-full"
        role="group"
        aria-label="World map of the 11 flood regions"
      >
        <rect
          width={MAP.width}
          height={MAP.height}
          fill="#ffffff"
          onClick={() => onSelect(null)}
        />
        <path d={WORLD_LAND_PATH} fill={COLORS.land} pointerEvents="none" />
        {REGIONS.map((region) => {
          const { x: cx, y: cy } = project(region.lat, region.lon);
          const baseR = circleRadius(region, isPhone);
          const r = showImages ? Math.max(baseR, clusterRadius[region.id] ?? 0) : baseR;
          const view = regionView(region, step, state);
          const selected = selectedId === region.id;
          const label = labelPlacement(region.labelPos, cx, cy, r, fs);
          const name = isPhone ? region.short : region.name;
          return (
            <g
              key={region.id}
              tabIndex={0}
              role="button"
              aria-pressed={selected}
              aria-label={`${region.name}${region.inTraining ? "" : ` (${TEXT.notInTraining.toLowerCase()})`}: ${view.summary}`}
              className="cursor-pointer focus:outline-none"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(selected ? null : region.id);
              }}
              onKeyDown={onActivateKey(() => onSelect(selected ? null : region.id))}
              onMouseEnter={() => setHoverId(region.id)}
              onMouseLeave={() => setHoverId(null)}
              onFocus={() => setFocusId(region.id)}
              onBlur={() => setFocusId(null)}
            >
              <circle cx={cx} cy={cy} r={r + 6} fill="transparent" />
              {(selected || focusId === region.id) && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + (view.ring ? 5.5 : 3.5)}
                  fill="none"
                  stroke="rgb(var(--color-ink))"
                  strokeWidth={1.4}
                />
              )}
              {view.ring && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 2.5}
                  fill="none"
                  stroke={COLORS.fail}
                  strokeWidth={1.8}
                />
              )}
              {showImages ? (
                // Images mode: the region circle becomes a thin outline in the
                // step's colour, behind the image dots.
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={view.fill}
                  strokeWidth={1.5}
                  strokeDasharray={region.inTraining ? undefined : "2.5 1.8"}
                  className="motion-safe:transition-colors motion-safe:duration-300"
                />
              ) : (
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={view.fill}
                  fillOpacity={0.9}
                  stroke={region.inTraining ? "#ffffff" : "rgb(var(--color-ink))"}
                  strokeWidth={region.inTraining ? 1 : 1.3}
                  strokeDasharray={region.inTraining ? undefined : "2.5 1.8"}
                  className="motion-safe:transition-colors motion-safe:duration-300"
                />
              )}
              {view.badge && (
                <text
                  x={cx + r * 0.75}
                  y={cy - r * 0.6}
                  fontSize={fs}
                  textAnchor="middle"
                  stroke="#ffffff"
                  strokeWidth={2.5}
                  paintOrder="stroke"
                  aria-hidden="true"
                >
                  ⚠
                </text>
              )}
              <text
                x={label.x}
                y={label.y}
                fontSize={fs}
                textAnchor={label.anchor}
                fill="rgb(var(--color-ink))"
                stroke="#ffffff"
                strokeWidth={fs / 3}
                strokeLinejoin="round"
                paintOrder="stroke"
                fontWeight={selected ? 700 : 500}
                aria-hidden="true"
              >
                {name}
                {view.suffix && (
                  <tspan fill={view.ring ? COLORS.fail : "rgb(var(--color-ink))"}>{view.suffix}</tspan>
                )}
              </text>
            </g>
          );
        })}
        {showImages && (
          <g aria-hidden="true">
            {dots.map((dot) => {
              const score = dot[imageScoreKey(dotMethod)];
              return (
                <circle
                  key={dot.id}
                  cx={dot.x}
                  cy={dot.y}
                  r={dotRadius}
                  fill={score == null ? "#ffffff" : sequentialColor(score)}
                  stroke={COLORS.dotStroke}
                  strokeWidth={score == null ? 0.7 : 0.35}
                  className="cursor-pointer motion-safe:transition-colors motion-safe:duration-300"
                  onMouseEnter={() => setTipImageId(dot.id)}
                  onMouseLeave={() => setTipImageId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setTipImageId(tipImageId === dot.id ? null : dot.id);
                  }}
                />
              );
            })}
          </g>
        )}
      </svg>

      {tipPos && (tipImage || tipRegion) && (
        <div
          role="status"
          className="pointer-events-none absolute z-10 w-52 border border-line-strong bg-surface px-3 py-2 text-xs leading-snug text-ink shadow-sm"
          style={{
            left: `${(tipPos.x / MAP.width) * 100}%`,
            top: `${(tipPos.y / MAP.height) * 100}%`,
            transform: `translate(${
              tipPos.x / MAP.width < 0.3 ? "-10%" : tipPos.x / MAP.width > 0.7 ? "-90%" : "-50%"
            }, ${tipPos.y / MAP.height < 0.45 ? "18px" : "calc(-100% - 18px)"})`,
          }}
        >
          {tipImage ? (
            <>
              <p className="font-semibold">{byId[tipImage.regionId]?.name ?? tipImage.region}</p>
              <p>
                {TEXT.map.image} {tipImage.id}
              </p>
              <p>
                {TEXT.methods.unet} score: {scoreText(tipImage.iouUnet)}
              </p>
              <p>
                {TEXT.methods.thresh} score: {scoreText(tipImage.iouThresh)}
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">{tipRegion.name}</p>
              <p>Test images: {tipRegion.testImages}</p>
              {!tipRegion.inTraining && <p>{TEXT.notInTraining}</p>}
              {tipView.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </>
          )}
        </div>
      )}

      <MapLegend step={step} />
      {showImages && <ImageLegend method={dotMethod} />}
    </div>
  );
}

function LegendDot({ color, dashed, children }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="12" height="12" aria-hidden="true">
        <circle
          cx="6"
          cy="6"
          r="5"
          fill={color}
          stroke={dashed ? "rgb(var(--color-ink))" : "none"}
          strokeDasharray={dashed ? "2 1.5" : undefined}
        />
      </svg>
      {children}
    </span>
  );
}

function ImageLegend({ method }) {
  const stops = COLORS.sequential;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5">
        {TEXT.map.dotLegend(method)}: 0
        <svg width="96" height="10" aria-hidden="true">
          <defs>
            <linearGradient id="image-score-ramp">
              {stops.map((c, i) => (
                <stop key={c} offset={`${(i / (stops.length - 1)) * 100}%`} stopColor={c} />
              ))}
            </linearGradient>
          </defs>
          <rect width="96" height="10" fill="url(#image-score-ramp)" />
        </svg>
        1
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="12" height="12" aria-hidden="true">
          <circle cx="6" cy="6" r="4.5" fill="#ffffff" stroke={COLORS.dotStroke} strokeWidth="1" />
        </svg>
        {TEXT.map.noScore}
      </span>
    </div>
  );
}

function MapLegend({ step }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-muted">
      {step === 0 && <LegendDot color={COLORS.neutral}>Region (size: number of test images)</LegendDot>}
      {(step === 1 || step === 2) && (
        <>
          <LegendDot color={COLORS.pass}>✓ pass</LegendDot>
          <LegendDot color={COLORS.fail}>✕ fail</LegendDot>
        </>
      )}
      {step === 3 && (
        <>
          <LegendDot color={COLORS.accent}>AI model</LegendDot>
          <LegendDot color={COLORS.neutral}>Thresholding</LegendDot>
          <span>⚠ warning label</span>
          <span className="inline-flex items-center gap-1.5">
            <svg width="14" height="14" aria-hidden="true">
              <circle cx="7" cy="7" r="5.5" fill="none" stroke={COLORS.fail} strokeWidth="1.8" />
            </svg>
            ✕ problem and no warning
          </span>
        </>
      )}
      <LegendDot color="#ffffff" dashed>
        {TEXT.notInTraining}
      </LegendDot>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared bits.

function Toggle({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          className="option-btn"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Callout({ kind = "info", title = TEXT.whatThisShows, children }) {
  return (
    <div className={`callout callout-${kind} max-w-prose`}>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 leading-relaxed">{children}</p>
    </div>
  );
}

function PrincipleLink({ principle }) {
  return (
    <p className="text-sm">
      <a className="link font-medium" href={principle.href}>
        {principle.label} →
      </a>
    </p>
  );
}

// A selectable chart row (an SVG <g>), linked to its map circle.
function ChartRow({ id, selected, onSelect, label, y, height, width, children }) {
  return (
    <g
      tabIndex={0}
      role="button"
      aria-pressed={selected}
      aria-label={label}
      className="cursor-pointer focus:outline-none [&:focus-visible>rect]:stroke-accent"
      onClick={() => onSelect(selected ? null : id)}
      onKeyDown={onActivateKey(() => onSelect(selected ? null : id))}
    >
      <rect
        x={0}
        y={y}
        width={width}
        height={height}
        fill={selected ? "rgb(var(--color-accent-tint))" : "transparent"}
        stroke="transparent"
        strokeWidth={2}
      />
      {children}
    </g>
  );
}

function RowLabel({ region, x, y, isNarrow }) {
  if (region.inTraining) {
    return (
      <text x={x} y={y + 4} fontSize={13} fill="rgb(var(--color-ink))">
        {region.name}
      </text>
    );
  }
  const [first, ...rest] = TEXT.boliviaRow.split(" ");
  return isNarrow ? (
    <text x={x} y={y - 3} fontSize={13} fill="rgb(var(--color-ink))">
      {first}
      <tspan x={x} dy={14} fontSize={11} fill="rgb(var(--color-muted))">
        {rest.join(" ")}
      </tspan>
    </text>
  ) : (
    <text x={x} y={y + 4} fontSize={13} fill="rgb(var(--color-ink))">
      {TEXT.boliviaRow}
    </text>
  );
}

// ---------------------------------------------------------------------------
// Step 1: Overall score.

function StepOverall({ onNext }) {
  const s = TEXT.step1;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          [s.unetCard, OVERALL.unet],
          [s.threshCard, OVERALL.thresh],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="section-label">{label}</p>
            <p className="mt-2 font-serif text-5xl font-bold text-ink">{fmt2(value)}</p>
            <p className="mt-2 text-sm text-muted">{s.cardSub}</p>
          </div>
        ))}
      </div>
      <p className="max-w-prose leading-relaxed">{s.sentence}</p>
      <button type="button" className="btn-primary" onClick={onNext}>
        {s.button}
      </button>
      <Callout>{TEXT.iou}</Callout>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2: Fairness.

function DotPlot({ method, passPct, selectedId, onSelect }) {
  const [ref, width] = useWidth();
  const isNarrow = width < 520;
  const labelW = isNarrow ? 92 : 170;
  const valueW = 62;
  const left = labelW;
  const right = Math.max(left + 40, width - valueW - 8);
  const x = (v) => left + v * (right - left);
  const top = 26;
  const rowH = 30;
  const rows = [...TEST_REGIONS].sort((a, b) => b[method] - a[method]);
  const dividerY = top + rows.length * rowH + 6;
  const boliviaY = dividerY + 6;
  const boliviaH = isNarrow ? 40 : rowH;
  const axisY = boliviaY + HELD_OUT.length * boliviaH + 6;
  const height = axisY + 22;
  const mark80 = passMarkScore(method, passPct);
  const pmX = x(mark80);

  const renderRow = (region, y, h) => {
    const score = region[method];
    const pass = passesFairness(region, method, passPct);
    const cy = y + h / 2;
    return (
      <ChartRow
        key={region.id}
        id={region.id}
        selected={selectedId === region.id}
        onSelect={onSelect}
        y={y}
        height={h}
        width={width}
        label={`${region.name}: score ${fmt2(score)}${
          method === "unet" ? `, range ${fmt2(region.ci[0])} to ${fmt2(region.ci[1])}` : ""
        }, ${passWord(pass)}`}
      >
        <RowLabel region={region} x={4} y={cy} isNarrow={isNarrow} />
        <line x1={left} x2={right} y1={cy} y2={cy} stroke="rgb(var(--color-line))" />
        {method === "unet" && (
          <line
            x1={x(region.ci[0])}
            x2={x(region.ci[1])}
            y1={cy}
            y2={cy}
            stroke={passColor(pass)}
            strokeWidth={2}
            strokeOpacity={0.6}
            className="motion-safe:transition-colors motion-safe:duration-300"
          />
        )}
        <circle
          cx={x(score)}
          cy={cy}
          r={6}
          fill={passColor(pass)}
          className="motion-safe:transition-colors motion-safe:duration-300"
        />
        <text x={width - 4} y={cy + 4} fontSize={13} textAnchor="end" fill="rgb(var(--color-ink))">
          {fmt2(score)}{" "}
          <tspan fill={passColor(pass)} fontWeight={700}>
            {mark(pass)}
          </tspan>
        </text>
      </ChartRow>
    );
  };

  return (
    <div ref={ref} className="w-full">
      {width > 0 && (
        <svg width={width} height={height} className="block" role="group" aria-label="Score per region">
          {rows.map((region, i) => renderRow(region, top + i * rowH, rowH))}
          <line x1={0} x2={width} y1={dividerY} y2={dividerY} stroke="rgb(var(--color-line-strong))" />
          {HELD_OUT.map((region, i) => renderRow(region, boliviaY + i * boliviaH, boliviaH))}
          <line
            x1={pmX}
            x2={pmX}
            y1={top - 6}
            y2={axisY}
            stroke="rgb(var(--color-ink))"
            strokeDasharray="4 3"
            pointerEvents="none"
          />
          <text
            x={Math.min(Math.max(pmX, left + 40), right - 40)}
            y={14}
            fontSize={12}
            textAnchor="middle"
            fill="rgb(var(--color-ink))"
            fontWeight={600}
          >
            {TEXT.step2.passMark} {fmt2(mark80)}
          </text>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <text key={t} x={x(t)} y={axisY + 14} fontSize={11} textAnchor="middle" fill="rgb(var(--color-muted))">
              {t === 0 || t === 1 ? t : t.toFixed(2)}
            </text>
          ))}
        </svg>
      )}
    </div>
  );
}

function StepFairness({ method, setMethod, passPct, setPassPct, selectedId, onSelect }) {
  const s = TEXT.step2;
  const fails = TEST_REGIONS.filter((r) => !passesFairness(r, method, passPct)).length;
  return (
    <div className="space-y-5">
      <p className="max-w-prose leading-relaxed">{s.howTo}</p>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-10">
        <div>
          <p className="section-label mb-2">{s.method}</p>
          <Toggle
            label={s.method}
            value={method}
            onChange={setMethod}
            options={[
              ["unet", TEXT.methods.unet],
              ["thresh", TEXT.methods.thresh],
            ]}
          />
        </div>
        <div className="max-w-sm flex-1">
          <label htmlFor="pass-mark" className="section-label">
            {s.passMark}
          </label>
          <div className="mt-2 flex items-center gap-3">
            <input
              id="pass-mark"
              type="range"
              min={PASS_MARK.min}
              max={PASS_MARK.max}
              step={PASS_MARK.step}
              value={passPct}
              onChange={(e) => setPassPct(Number(e.target.value))}
              aria-valuetext={`${passPct}% of ${fmt2(OVERALL[method])} = ${fmt2(passMarkScore(method, passPct))}`}
              className="min-h-11 w-full accent-accent"
            />
            <output htmlFor="pass-mark" className="whitespace-nowrap text-sm font-medium">
              {passPct}% of {fmt2(OVERALL[method])} = {fmt2(passMarkScore(method, passPct))}
            </output>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <p className="font-semibold" aria-live="polite">
          <span style={{ color: fails ? COLORS.fail : COLORS.pass }}>{mark(fails === 0)}</span>{" "}
          {s.counter(fails, TEST_REGIONS.length)}
        </p>
        <div className="mt-3">
          <DotPlot method={method} passPct={passPct} selectedId={selectedId} onSelect={onSelect} />
        </div>
        {method === "thresh" && <p className="mt-2 text-xs text-muted">{s.noInterval}</p>}
      </div>

      <Callout>{s.callout}</Callout>
      <PrincipleLink principle={s.principle} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 3: Uncertainty & reliability.

function BarChart({ view, measure, selectedId, onSelect }) {
  const [ref, width] = useWidth();
  const isNarrow = width < 520;
  const labelW = isNarrow ? 92 : 170;
  const valueW = 62;
  const left = labelW;
  const right = Math.max(left + 40, width - valueW - 8);
  const x = (v) => left + (v / 100) * (right - left);
  const top = 38;
  const rowH = 30;
  const bar = 14;
  const s = TEXT.step3;

  const mainRows =
    view === "pooled"
      ? [{ id: "pooled", name: s.pooledRow, value: OVERALL[measure], ci: OVERALL.wrongWaterCI, inTraining: true }]
      : [...TEST_REGIONS]
          .map((r) => ({ ...r, value: r[measure], ci: r.wrongWaterCI }))
          .sort((a, b) => b.value - a.value);
  const heldOut = HELD_OUT.map((r) => ({ ...r, value: r[measure], ci: r.wrongWaterCI }));

  const dividerY = top + mainRows.length * rowH + 6;
  const boliviaY = dividerY + 6;
  const boliviaH = isNarrow ? 40 : rowH;
  const axisY = boliviaY + heldOut.length * boliviaH + 6;
  const height = axisY + 22;
  const selectedInTraining = selectedId && byId[selectedId]?.inTraining;

  const renderRow = (row, y, h) => {
    const pass = passesReliability(row.value);
    const cy = y + h / 2;
    const isPooled = row.id === "pooled";
    const selected = isPooled ? Boolean(selectedInTraining) : selectedId === row.id;
    const ciText =
      measure === "wrongWater" ? `, range ${row.ci[0]} to ${row.ci[1]}%` : "";
    return (
      <ChartRow
        key={row.id}
        id={isPooled ? null : row.id}
        selected={selected}
        onSelect={isPooled ? () => onSelect(null) : onSelect}
        y={y}
        height={h}
        width={width}
        label={`${row.name}: ${row.value}%${ciText}, ${passWord(pass)}`}
      >
        <RowLabel region={row} x={4} y={cy} isNarrow={isNarrow} />
        <rect
          x={left}
          y={cy - bar / 2}
          width={Math.max(0, x(row.value) - left)}
          height={bar}
          fill={passColor(pass)}
          fillOpacity={0.85}
          className="motion-safe:transition-[width,fill] motion-safe:duration-300"
        />
        {measure === "wrongWater" && (
          <g stroke="rgb(var(--color-ink))" strokeWidth={1.2}>
            <line x1={x(row.ci[0])} x2={x(row.ci[1])} y1={cy} y2={cy} />
            <line x1={x(row.ci[0])} x2={x(row.ci[0])} y1={cy - 4} y2={cy + 4} />
            <line x1={x(row.ci[1])} x2={x(row.ci[1])} y1={cy - 4} y2={cy + 4} />
          </g>
        )}
        <text x={width - 4} y={cy + 4} fontSize={13} textAnchor="end" fill="rgb(var(--color-ink))">
          {row.value}%{" "}
          <tspan fill={passColor(pass)} fontWeight={700}>
            {mark(pass)}
          </tspan>
        </text>
      </ChartRow>
    );
  };

  return (
    <div ref={ref} className="w-full">
      {width > 0 && (
        <svg width={width} height={height} className="block" role="group" aria-label={s.measures[measure]}>
          <rect
            x={x(RELIABILITY.passAt)}
            y={top - 6}
            width={x(RELIABILITY.promised) - x(RELIABILITY.passAt)}
            height={axisY - top + 6}
            fill="rgb(var(--color-line-strong))"
            fillOpacity={0.45}
            pointerEvents="none"
          />
          {mainRows.map((row, i) => renderRow(row, top + i * rowH, rowH))}
          <line x1={0} x2={width} y1={dividerY} y2={dividerY} stroke="rgb(var(--color-line-strong))" />
          {heldOut.map((row, i) => renderRow(row, boliviaY + i * boliviaH, boliviaH))}
          <line
            x1={x(RELIABILITY.promised)}
            x2={x(RELIABILITY.promised)}
            y1={top - 18}
            y2={axisY}
            stroke="rgb(var(--color-ink))"
            strokeWidth={1.5}
            pointerEvents="none"
          />
          <text x={x(RELIABILITY.promised)} y={12} fontSize={12} textAnchor="end" fontWeight={600} fill="rgb(var(--color-ink))">
            {s.promise} ({RELIABILITY.promised}%)
          </text>
          <text x={x(RELIABILITY.passAt) - 3} y={28} fontSize={11} textAnchor="end" fill="rgb(var(--color-muted))">
            {s.tolerance} ({RELIABILITY.passAt}–{RELIABILITY.promised}%)
          </text>
          {[0, 25, 50, 75, 100].map((t) => (
            <text key={t} x={x(t)} y={axisY + 14} fontSize={11} textAnchor="middle" fill="rgb(var(--color-muted))">
              {t}%
            </text>
          ))}
        </svg>
      )}
    </div>
  );
}

function StepReliability({ view, setView, measure, setMeasure, selectedId, onSelect }) {
  const s = TEXT.step3;
  const callout =
    measure === "missedWater"
      ? s.callouts.missedWater
      : view === "pooled"
        ? s.callouts.pooledWrongWater
        : s.callouts.regionsWrongWater;
  return (
    <div className="space-y-5">
      <p className="max-w-prose leading-relaxed">{s.setup}</p>
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-10">
        <Toggle
          label="View"
          value={view}
          onChange={setView}
          options={[
            ["pooled", s.views.pooled],
            ["regions", s.views.regions],
          ]}
        />
        <Toggle
          label="Check"
          value={measure}
          onChange={setMeasure}
          options={[
            ["wrongWater", s.measures.wrongWater],
            ["missedWater", s.measures.missedWater],
          ]}
        />
      </div>
      <p className="max-w-prose text-sm text-muted">{s.measureHelp[measure]}</p>

      <div className="card p-4">
        <BarChart view={view} measure={measure} selectedId={selectedId} onSelect={onSelect} />
        <p className="mt-2 text-xs text-muted">{s.note}</p>
      </div>

      <Callout kind={callout.kind}>{callout.text}</Callout>
      <PrincipleLink principle={s.principle} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 4: Your decision.

function ProblemTags({ problems }) {
  if (!problems.length) return <span className="text-sm text-muted">{TEXT.step4.none}</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {problems.map((p) => (
        <span key={p} className="border border-risk/40 bg-risk-tint px-1.5 py-0.5 text-xs text-risk">
          ✕ {TEXT.problems[p]}
        </span>
      ))}
    </span>
  );
}

function ChoiceButtons({ region, choice, onChoose }) {
  return (
    <div role="group" aria-label={`Choice for ${region.name}`} className="flex flex-wrap gap-1.5">
      {Object.entries(TEXT.choices).map(([id, text]) => (
        <button
          key={id}
          type="button"
          className="option-btn px-2 text-xs"
          aria-pressed={choice === id}
          onClick={() => onChoose(region.id, id)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function DecisionRow({ region, choice, onChoose, selected, onSelect }) {
  const method = methodOfChoice(choice);
  const problems = problemsFor(region, method);
  return (
    <tr
      className={`border-t border-line align-top ${selected ? "bg-accent-tint" : ""} ${
        region.inTraining ? "" : "border-t-2 border-t-line-strong"
      }`}
    >
      <td className="py-2.5 pr-3">
        <button
          type="button"
          className="link text-left font-medium text-ink"
          aria-pressed={selected}
          onClick={() => onSelect(selected ? null : region.id)}
        >
          {region.inTraining ? region.name : TEXT.boliviaRow}
        </button>
        <div className="mt-2 md:hidden">
          <ChoiceButtons region={region} choice={choice} onChoose={onChoose} />
        </div>
        <div className="mt-2 md:hidden">
          <ProblemTags problems={problems} />
        </div>
      </td>
      <td className="hidden py-2.5 pr-3 md:table-cell">
        <ChoiceButtons region={region} choice={choice} onChoose={onChoose} />
      </td>
      <td className="py-2.5 pr-3 text-right font-medium tabular-nums md:text-left">{fmt2(region[method])}</td>
      <td className="hidden py-2.5 md:table-cell">
        <ProblemTags problems={problems} />
      </td>
    </tr>
  );
}

function StepDecision({ choices, setChoices, selectedId, onSelect }) {
  const s = TEXT.step4;
  const avg = averageScore(choices);
  const unwarned = unwarnedProblems(choices).length;
  const compare = [
    [s.compare.yours, avg, COLORS.accent],
    [s.compare.unet, averageScore(PRESETS[0].choices), COLORS.neutral],
    [s.compare.thresh, averageScore(PRESETS[1].choices), COLORS.neutral],
  ];
  const sameAs = (preset) => REGIONS.every((r) => preset.choices[r.id] === choices[r.id]);
  const onChoose = (id, choice) => setChoices({ ...choices, [id]: choice });
  const ordered = [...TEST_REGIONS, ...HELD_OUT];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="option-btn"
            aria-pressed={sameAs(preset)}
            onClick={() => setChoices(preset.choices)}
          >
            {preset.label}
          </button>
        ))}
        <button type="button" className="link ml-2 min-h-11 text-sm" onClick={() => setChoices(PRESETS[0].choices)}>
          {s.reset}
        </button>
      </div>

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
        <section aria-label="Results" className="card space-y-5 p-4 lg:order-2" aria-live="polite">
          <div>
            <p className="section-label">{s.average}</p>
            <p className="mt-1 font-serif text-4xl font-bold">{fmt2(avg)}</p>
          </div>
          <div className="space-y-2">
            {compare.map(([label, value, color]) => (
              <div key={label} className="text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">{label}</span>
                  <span className="font-medium tabular-nums">{fmt2(value)}</span>
                </div>
                <div className="mt-1 h-2.5 bg-subtle">
                  <div
                    className="h-full motion-safe:transition-all motion-safe:duration-300"
                    style={{ width: `${value * 100}%`, background: color }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div>
            <p className="section-label">{s.unwarned}</p>
            <p
              className="mt-1 font-serif text-4xl font-bold"
              style={{ color: unwarned > 0 ? COLORS.fail : COLORS.pass }}
            >
              {unwarned} <span className="text-2xl">{mark(unwarned === 0)}</span>
            </p>
          </div>
        </section>

        <div className="min-w-0 lg:order-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th scope="col" className="section-label pb-2 pr-3">{s.columns[0]}</th>
                <th scope="col" className="section-label hidden pb-2 pr-3 md:table-cell">{s.columns[1]}</th>
                <th scope="col" className="section-label pb-2 pr-3 text-right md:text-left">
                  <span className="md:hidden">Score</span>
                  <span className="hidden md:inline">{s.columns[2]}</span>
                </th>
                <th scope="col" className="section-label hidden pb-2 md:table-cell">{s.columns[3]}</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((region) => (
                <DecisionRow
                  key={region.id}
                  region={region}
                  choice={choices[region.id]}
                  onChoose={onChoose}
                  selected={selectedId === region.id}
                  onSelect={onSelect}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Callout>{s.callout}</Callout>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page.

export default function FloodAuditTab() {
  const isPhone = useIsPhone();
  const [step, setStep] = useState(0);
  const [fairMethod, setFairMethod] = useState("unet");
  const [passPct, setPassPct] = useState(PASS_MARK.default);
  const [relView, setRelView] = useState("pooled");
  const [relMeasure, setRelMeasure] = useState("wrongWater");
  const [choices, setChoices] = useState(PRESETS[0].choices);
  const [selectedId, setSelectedId] = useState(null);
  const headingRef = useRef(null);
  const moveFocus = useRef(false);

  const state = { fairMethod, passPct, relView, relMeasure, choices };
  const current = TEXT.steps[step];

  const goTo = (next, focus = true) => {
    moveFocus.current = focus;
    setStep(next);
  };

  useEffect(() => {
    if (moveFocus.current) headingRef.current?.focus();
    moveFocus.current = false;
  }, [step]);

  return (
    <div className="space-y-8">
      <div className="max-w-prose space-y-3 text-lg leading-relaxed">
        {TEXT.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <WorldMap
        step={step}
        state={state}
        selectedId={selectedId}
        onSelect={setSelectedId}
        isPhone={isPhone}
      />

      <div role="group" aria-label="Steps" className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {TEXT.steps.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className="option-btn text-left"
            aria-pressed={step === i}
            onClick={() => goTo(i, false)}
          >
            <span className="mr-1.5 font-semibold">{i + 1}</span>
            {s.tab}
          </button>
        ))}
      </div>

      <section aria-labelledby="step-heading" className="space-y-5">
        <div>
          <p className="section-label">
            Step {step + 1} of {TEXT.steps.length} · {current.tab}
          </p>
          <h2
            id="step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="mt-1 font-serif text-2xl font-bold leading-tight focus:outline-none md:text-3xl"
          >
            {current.question}
          </h2>
        </div>

        {step === 0 && <StepOverall onNext={() => goTo(1)} />}
        {step === 1 && (
          <StepFairness
            method={fairMethod}
            setMethod={setFairMethod}
            passPct={passPct}
            setPassPct={setPassPct}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}
        {step === 2 && (
          <StepReliability
            view={relView}
            setView={setRelView}
            measure={relMeasure}
            setMeasure={setRelMeasure}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}
        {step === 3 && (
          <StepDecision
            choices={choices}
            setChoices={setChoices}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        )}
      </section>

      <div className="flex justify-between gap-3 border-t border-line pt-5">
        <button type="button" className="btn-secondary disabled:cursor-not-allowed disabled:opacity-40" disabled={step === 0} onClick={() => goTo(step - 1)}>
          ← {TEXT.back}
        </button>
        <button
          type="button"
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-40"
          disabled={step === TEXT.steps.length - 1}
          onClick={() => goTo(step + 1)}
        >
          {TEXT.next} →
        </button>
      </div>

      <section aria-labelledby="sources-heading" className="space-y-1.5 text-sm text-muted">
        <h2 id="sources-heading" className="section-label">
          {TEXT.sources.heading}
        </h2>
        <p className="max-w-prose">
          {TEXT.sources.data}{" "}
          <a className="link" href={TEXT.sources.dataLink} target="_blank" rel="noreferrer">
            Sen1Floods11 on GitHub
          </a>
        </p>
        <p className="max-w-prose">{TEXT.sources.numbers}</p>
        <p className="max-w-prose">{TEXT.sources.passMarks}</p>
      </section>
    </div>
  );
}
