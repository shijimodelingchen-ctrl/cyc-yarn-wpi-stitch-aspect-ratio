/**
 * Deterministic reference calculators for:
 *  1. CYC 0-7 yarn weight classification (single strand, identical multi-strand, mixed-strand harmonic yield)
 *  2. Metric (mm) / inches / US / Old UK & Canada / Japanese knitting needle size conversions
 *  3. Non-square knitting stitch aspect ratio (e.g. 5:7 stockinette), square-grid distortion, cast-on, and pattern resizing
 *
 * Zero runtime dependencies. Matches the formulas used by Knitting Chart (https://knittingchart.com).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');

export const YARN_WEIGHTS = JSON.parse(readFileSync(join(DATA_DIR, 'cyc-yarn-weights.json'), 'utf8'));
export const NEEDLE_SIZES = JSON.parse(readFileSync(join(DATA_DIR, 'needle-sizes.json'), 'utf8'));
export const STITCH_ASPECT_BENCHMARKS = JSON.parse(
  readFileSync(join(DATA_DIR, 'stitch-aspect-benchmarks.json'), 'utf8')
);

export const YARDS_PER_METER = 1 / 0.9144;
export const GRAMS_PER_OUNCE = 28.3495;
export const CM_PER_INCH = 2.54;
const FOUR_INCHES_CM = 4 * CM_PER_INCH; // 10.16 cm

const isPos = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

// ---------------------------------------------------------------------------
// 1. CYC 0-7 Yarn Weight & Multi-Strand Math
// ---------------------------------------------------------------------------

/** Converts a ball-band length to meters. */
export const lengthInMeters = (length, unit = 'm') => (unit === 'yd' ? length * 0.9144 : length);

/** Converts a ball-band weight to grams. */
export const weightInGrams = (weight, unit = 'g') => (unit === 'oz' ? weight * GRAMS_PER_OUNCE : weight);

/** Converts meters to yards. */
export const metersToYards = (meters) => meters * YARDS_PER_METER;

/**
 * Label yield in meters per 100 g, adjusted for N identical strands held together.
 * Formula: ((lengthMeters / weightGrams) * 100) / strands
 */
export function metersPer100g({ length, lengthUnit = 'm', weight, weightUnit = 'g', strands = 1 }) {
  const meters = lengthInMeters(length, lengthUnit);
  const grams = weightInGrams(weight, weightUnit);
  if (!isPos(meters) || !isPos(grams) || !Number.isFinite(strands) || strands < 1) return null;
  return ((meters / grams) * 100) / strands;
}

/**
 * Combined yield in meters per 100 g when holding two or more DIFFERENT yarn weights together.
 * Harmonic reciprocal sum: 1 / (1/m1 + 1/m2 + ... + 1/mk).
 * For two strands this simplifies to (m1 * m2) / (m1 + m2).
 */
export function combineMixedStrands(metersPer100gList) {
  if (!Array.isArray(metersPer100gList) || metersPer100gList.length === 0) return null;
  let invSum = 0;
  for (const m of metersPer100gList) {
    if (!isPos(m)) return null;
    invSum += 1 / m;
  }
  return 1 / invSum;
}

const rangeOf = (w) => [w.meters_per_100g_min ?? 0, w.meters_per_100g_max ?? Infinity];

const distanceToRange = (w, value) => {
  const [min, max] = rangeOf(w);
  if (value < min) return min - value;
  if (value > max) return value - max;
  return 0;
};

/**
 * Classifies a yarn yield in meters per 100 g against CYC 0-7 ranges.
 * Mirrors sites/knittingchart.com/src/lib/sizes/yarn-label.ts:
 * - Overlapping boundary -> { kind: 'between', a, b }
 * - Gap between ranges -> { kind: 'between', a: finer, b: coarser }
 * - Single range within 10% of a neighbor's facing edge -> { kind: 'near', a, b }
 * - Otherwise -> { kind: 'single', a }
 */
export function classifyYarn(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new RangeError('A yarn weight needs a finite, non-negative number of meters per 100 g.');
  }

  const matches = YARN_WEIGHTS.filter((w) => {
    const [min, max] = rangeOf(w);
    return value >= min && value <= max;
  });

  if (matches.length >= 2) {
    return { kind: 'between', a: matches[0], b: matches[1] };
  }

  if (matches.length === 0) {
    const finer = YARN_WEIGHTS.filter((w) => w.meters_per_100g_min !== null && w.meters_per_100g_min > value).reduce(
      (best, w) => (!best || w.meters_per_100g_min < best.meters_per_100g_min ? w : best),
      undefined
    );
    const coarser = YARN_WEIGHTS.filter((w) => w.meters_per_100g_max !== null && w.meters_per_100g_max < value).reduce(
      (best, w) => (!best || w.meters_per_100g_max > best.meters_per_100g_max ? w : best),
      undefined
    );
    if (finer && coarser) return { kind: 'between', a: finer, b: coarser };

    const nearest = YARN_WEIGHTS.reduce((best, w) =>
      distanceToRange(w, value) < distanceToRange(best, value) ? w : best
    );
    return { kind: 'single', a: nearest };
  }

  const weight = matches[0];
  const lower = YARN_WEIGHTS.find((item) => item.category === weight.category - 1);
  const upper = YARN_WEIGHTS.find((item) => item.category === weight.category + 1);
  const near = [];

  if (lower && lower.meters_per_100g_min !== null) {
    const edge = lower.meters_per_100g_min;
    const gap = Math.abs(value - edge);
    if (gap <= edge * 0.1) near.push({ weight: lower, gap });
  }
  if (upper && upper.meters_per_100g_max !== null) {
    const edge = upper.meters_per_100g_max;
    const gap = Math.abs(value - edge);
    if (gap <= edge * 0.1) near.push({ weight: upper, gap });
  }

  if (near.length > 0) {
    near.sort((x, y) => x.gap - y.gap);
    return { kind: 'near', a: weight, b: near[0].weight };
  }

  return { kind: 'single', a: weight };
}

/** Estimates closest CYC weight category from stockinette stitches per 10 cm (4 inches). */
export function estimateYarnWeightFromGauge(stsPer10cm) {
  if (!isPos(stsPer10cm)) return null;
  const bands = [
    { category: 7, min: 1, max: 6.5 },
    { category: 6, min: 6.5, max: 11.5 },
    { category: 5, min: 11.5, max: 15.5 },
    { category: 4, min: 15.5, max: 20.5 },
    { category: 3, min: 20.5, max: 23.5 },
    { category: 2, min: 23.5, max: 26.5 },
    { category: 1, min: 26.5, max: 32.5 },
    { category: 0, min: 32.5, max: 80 },
  ];
  const hit = bands.find((b) => stsPer10cm >= b.min && stsPer10cm < b.max);
  if (!hit) return null;
  return YARN_WEIGHTS.find((w) => w.category === hit.category) ?? null;
}

// ---------------------------------------------------------------------------
// 2. US / Metric (mm) / Old UK / Japanese Needle Size Conversions
// ---------------------------------------------------------------------------

/** Millimeters to inches (2 decimal places). */
export const mmToInches = (mm) => (mm / 25.4).toFixed(2);

/** Exact lookup by millimeter diameter. */
export const findNeedleByMm = (mm) => NEEDLE_SIZES.find((row) => Math.abs(row.mm - mm) < 1e-9);

/** Exact lookup by regional label ('us' | 'uk' | 'jp'). */
export function findNeedleBySize(system, size) {
  const key = system === 'uk' ? 'uk_canada_old' : system === 'jp' ? 'japan' : system;
  return NEEDLE_SIZES.find((row) => row[key] === String(size));
}

/** Nearest labeled sizes below (finer) and above (thicker) a millimeter diameter in a given system. */
export function nearestNeedles(mm, system) {
  const key = system === 'uk' ? 'uk_canada_old' : system === 'jp' ? 'japan' : system;
  let finer;
  let thicker;
  for (const row of NEEDLE_SIZES) {
    const label = system === 'mm' ? String(row.mm) : row[key];
    if (!label) continue;
    if (row.mm < mm - 1e-9) {
      if (!finer || row.mm > finer.mm) finer = row;
    } else if (row.mm > mm + 1e-9) {
      if (!thicker || row.mm < thicker.mm) thicker = row;
    }
  }
  return { finer, thicker };
}

/** CYC yarn weight categories whose recommended needle range includes a millimeter diameter. */
export function yarnWeightsForNeedle(mm) {
  return YARN_WEIGHTS.filter(
    (w) => mm >= w.needle_min_mm && (w.needle_max_mm === null || mm <= w.needle_max_mm)
  );
}

// ---------------------------------------------------------------------------
// 3. Non-Square Knitting Stitch Aspect Ratio, Swatch Gauge & Pattern Resizer
// ---------------------------------------------------------------------------

/**
 * Height of one knitted stitch relative to its width (= stitches / rows).
 * Example: 20 sts x 28 rows per 10 cm -> 20 / 28 = 5/7 = 0.7143 (height is 71.4% of width).
 */
export function stitchAspect(stitches, rows) {
  if (!isPos(stitches) || !isPos(rows)) return null;
  return stitches / rows;
}

/** Physical dimensions of one stitch in millimeters from a 10 cm gauge count. */
export function stitchDimensionsMm(stitchesPer10cm, rowsPer10cm) {
  if (!isPos(stitchesPer10cm) || !isPos(rowsPer10cm)) return null;
  const widthMm = 100 / stitchesPer10cm;
  const heightMm = 100 / rowsPer10cm;
  return {
    widthMm,
    heightMm,
    heightToWidth: stitchesPer10cm / rowsPer10cm,
    widthToHeight: rowsPer10cm / stitchesPer10cm,
  };
}

/**
 * Calculates how much a motif drawn on square 1:1 graph paper distorts when knitted at a real gauge.
 * A 20 x 20 square motif at 20 sts x 28 rows / 10 cm knits 10.0 cm wide by 7.14 cm tall (-28.57% height).
 */
export function squareGridDistortion({ stitchesPer10cm, rowsPer10cm, gridStitches = 20, gridRows = 20 }) {
  if (!isPos(stitchesPer10cm) || !isPos(rowsPer10cm) || !isPos(gridStitches) || !isPos(gridRows)) return null;
  const finishedWidthCm = (gridStitches / stitchesPer10cm) * 10;
  const finishedHeightCm = (gridRows / rowsPer10cm) * 10;
  const heightToWidth = stitchesPer10cm / rowsPer10cm;
  const widthToHeight = rowsPer10cm / stitchesPer10cm;
  const verticalSquashPct = (1 - heightToWidth) * 100;
  const compensatedRowsForSquare = Math.round(gridStitches * widthToHeight);
  return {
    finishedWidthCm,
    finishedHeightCm,
    heightToWidth,
    widthToHeight,
    verticalSquashPct,
    compensatedRowsForSquare,
  };
}

/** Graph-paper cell height in mm that preserves true knitted stitch proportions for a chosen cell width. */
export function graphPaperCellHeight(cellWidthMm, stitchesPer10cm, rowsPer10cm) {
  if (!isPos(cellWidthMm) || !isPos(stitchesPer10cm) || !isPos(rowsPer10cm)) return null;
  return (cellWidthMm * stitchesPer10cm) / rowsPer10cm;
}

/** Normalizes any measured swatch (cm or inches) into standard gauge units and stitch width-to-height ratio. */
export function normalizeSwatchGauge({ stitches, rows, swatchWidth, swatchHeight, unit = 'cm' }) {
  if (!isPos(stitches) || !isPos(rows) || !isPos(swatchWidth) || !isPos(swatchHeight)) return null;
  const widthCm = unit === 'in' ? swatchWidth * CM_PER_INCH : swatchWidth;
  const heightCm = unit === 'in' ? swatchHeight * CM_PER_INCH : swatchHeight;
  const stsPerCm = stitches / widthCm;
  const rowsPerCm = rows / heightCm;
  const stsPer10cm = stsPerCm * 10;
  const rowsPer10cm = rowsPerCm * 10;
  const cyc = estimateYarnWeightFromGauge(stsPer10cm);
  return {
    stsPerCm,
    rowsPerCm,
    stsPerInch: stsPerCm * CM_PER_INCH,
    rowsPerInch: rowsPerCm * CM_PER_INCH,
    stsPer10cm,
    rowsPer10cm,
    stsPer4in: stsPerCm * FOUR_INCHES_CM,
    rowsPer4in: rowsPerCm * FOUR_INCHES_CM,
    stitchHeightToWidth: stsPerCm / rowsPerCm,
    stitchWidthToHeight: rowsPerCm / stsPerCm,
    suggestedWeight: cyc ? `${cyc.category} ${cyc.name}` : null,
  };
}

/** Cast-on stitches and total rows for target finished dimensions, with optional stitch-repeat rounding. */
export function calculateCastOn({ gauge, targetWidth, targetHeight, unit = 'cm', repeatMultiple = 1, edgeStitches = 0 }) {
  if (!gauge || !isPos(targetWidth) || !isPos(targetHeight)) return null;
  const widthCm = unit === 'in' ? targetWidth * CM_PER_INCH : targetWidth;
  const heightCm = unit === 'in' ? targetHeight * CM_PER_INCH : targetHeight;
  const exactStitches = widthCm * gauge.stsPerCm;
  const exactRows = heightCm * gauge.rowsPerCm;
  const rawRounded = Math.max(1, Math.round(exactStitches));
  const multiple = repeatMultiple > 1 ? Math.round(repeatMultiple) : 1;
  const edges = edgeStitches > 0 ? Math.round(edgeStitches) : 0;
  let castOnStitches = rawRounded;
  if (multiple > 1 || edges > 0) {
    const innerTarget = Math.max(multiple, exactStitches - edges);
    const repeats = Math.max(1, Math.round(innerTarget / multiple));
    castOnStitches = repeats * multiple + edges;
  }
  const totalRows = Math.max(1, Math.round(exactRows));
  const actualWidthCm = castOnStitches / gauge.stsPerCm;
  const actualHeightCm = totalRows / gauge.rowsPerCm;
  return {
    exactStitches,
    castOnStitches,
    repeatAdjustment: castOnStitches - rawRounded,
    exactRows,
    totalRows,
    actualWidthCm,
    actualWidthIn: actualWidthCm / CM_PER_INCH,
    actualHeightCm,
    actualHeightIn: actualHeightCm / CM_PER_INCH,
  };
}

/** Resizes a pattern when your measured swatch gauge differs from the pattern's stated gauge. */
export function calculatePatternResize({
  patternSts,
  patternRows,
  mySts,
  myRows,
  patternStitchCount,
  patternRowCount,
  desiredSize,
}) {
  if (
    !isPos(patternSts) ||
    !isPos(patternRows) ||
    !isPos(mySts) ||
    !isPos(myRows) ||
    !isPos(patternStitchCount) ||
    !isPos(patternRowCount) ||
    !isPos(desiredSize)
  ) {
    return null;
  }
  const widthScale = patternSts / mySts;
  const heightScale = patternRows / myRows;
  const widthDiffPercent = (widthScale - 1) * 100;
  const heightDiffPercent = (heightScale - 1) * 100;
  const actualWidthIfUnchanged = desiredSize * widthScale;
  const widthErrorInUnit = actualWidthIfUnchanged - desiredSize;
  const recommendedPatternSize = (mySts / patternSts) * desiredSize;
  const adjustedStitches = Math.max(1, Math.round(patternStitchCount * (mySts / patternSts)));
  const adjustedRows = Math.max(1, Math.round(patternRowCount * (myRows / patternRows)));
  const absPct = Math.abs(widthDiffPercent);
  let direction = 'match';
  let needleStepMm = '0 mm';
  if (absPct >= 2) {
    needleStepMm = absPct >= 12 ? '1.0 mm (2 US sizes)' : absPct >= 6 ? '0.5 mm (1 US size)' : '0.25 to 0.5 mm';
    direction = mySts < patternSts ? 'loose' : 'tight';
  }
  return {
    widthScale,
    heightScale,
    widthDiffPercent,
    heightDiffPercent,
    actualWidthIfUnchanged,
    widthErrorInUnit,
    recommendedPatternSize,
    adjustedStitches,
    adjustedRows,
    direction,
    needleStepMm,
  };
}
