import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  YARN_WEIGHTS,
  NEEDLE_SIZES,
  STITCH_ASPECT_BENCHMARKS,
  metersPer100g,
  combineMixedStrands,
  classifyYarn,
  estimateYarnWeightFromGauge,
  mmToInches,
  findNeedleByMm,
  findNeedleBySize,
  nearestNeedles,
  yarnWeightsForNeedle,
  stitchAspect,
  stitchDimensionsMm,
  squareGridDistortion,
  graphPaperCellHeight,
  normalizeSwatchGauge,
  calculateCastOn,
  calculatePatternResize,
} from '../src/index.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');

const countCsvDataRows = (filename) =>
  readFileSync(join(DATA_DIR, filename), 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1).length;

test('datasets: CYC 0-7 yarn weights JSON and CSV stay in exact parity', () => {
  assert.equal(YARN_WEIGHTS.length, 8);
  assert.equal(countCsvDataRows('cyc-yarn-weights.csv'), 8);
  assert.deepEqual(
    YARN_WEIGHTS.map((w) => w.category),
    [0, 1, 2, 3, 4, 5, 6, 7]
  );
  assert.equal(YARN_WEIGHTS[3].name, 'Light');
  assert.equal(YARN_WEIGHTS[3].wpi, '11');
  assert.equal(YARN_WEIGHTS[4].name, 'Medium');
  assert.equal(YARN_WEIGHTS[4].wpi, '8–9');
});

test('datasets: 41 knitting needle size rows JSON and CSV stay in exact parity', () => {
  assert.equal(NEEDLE_SIZES.length, 41);
  assert.equal(countCsvDataRows('needle-sizes.csv'), 41);
  for (let i = 1; i < NEEDLE_SIZES.length; i++) {
    assert.ok(NEEDLE_SIZES[i].mm > NEEDLE_SIZES[i - 1].mm, `mm strictly ascending at row ${i}`);
  }
});

test('datasets: stitch aspect ratio benchmarks JSON and CSV stay in exact parity', () => {
  assert.equal(STITCH_ASPECT_BENCHMARKS.length, 7);
  assert.equal(countCsvDataRows('stitch-aspect-benchmarks.csv'), 7);
});

test('yarn weight: identical multi-strand ball-band math', () => {
  // 2 strands of 300 m / 100 g Sport -> 150 m / 100 g -> squarely CYC 4 Medium (Worsted / Aran)
  const twoSport = metersPer100g({ length: 300, lengthUnit: 'm', weight: 100, weightUnit: 'g', strands: 2 });
  assert.equal(twoSport, 150);
  const resSport = classifyYarn(twoSport);
  assert.equal(resSport.kind, 'single');
  assert.equal(resSport.a.category, 4);

  // 2 strands of 225 m / 100 g DK -> 112.5 m / 100 g -> CYC 5 Bulky near 4 Medium (NOT Worsted)
  const twoDk = metersPer100g({ length: 225, lengthUnit: 'm', weight: 100, weightUnit: 'g', strands: 2 });
  assert.equal(twoDk, 112.5);
  const resDk = classifyYarn(twoDk);
  assert.equal(resDk.kind, 'near');
  assert.equal(resDk.a.category, 5);
  assert.equal(resDk.b.category, 4);

  // 2 strands of 400 m / 100 g Fingering -> 200 m / 100 g -> border between 3 Light (DK) and 4 Medium (Worsted)
  const twoFingering = metersPer100g({ length: 400, lengthUnit: 'm', weight: 100, weightUnit: 'g', strands: 2 });
  assert.equal(twoFingering, 200);
  const resFingering = classifyYarn(twoFingering);
  assert.equal(resFingering.kind, 'between');
  assert.equal(resFingering.a.category, 3);
  assert.equal(resFingering.b.category, 4);
});

test('yarn weight: mixed-strand harmonic formula and kitchen-scale mystery yarn', () => {
  // Fingering (400 m/100g) + Lace silk mohair (210 m / 25 g = 840 m/100g) -> 270.97 m/100g -> 2 Fine (Sport)
  const mohairYield = metersPer100g({ length: 210, lengthUnit: 'm', weight: 25, weightUnit: 'g', strands: 1 });
  assert.equal(mohairYield, 840);
  const combinedMohair = combineMixedStrands([400, mohairYield]);
  assert.ok(Math.abs(combinedMohair - 270.9677) < 0.001);
  const matchMohair = classifyYarn(combinedMohair);
  assert.equal(matchMohair.a.category, 2);

  // Fingering (400 m/100g) + DK (225 m/100g) -> 144 m/100g -> 4 Medium (Worsted / Aran)
  const combinedDk = combineMixedStrands([400, 225]);
  assert.equal(combinedDk, 144);
  assert.equal(classifyYarn(combinedDk).a.category, 4);

  // Unlabeled mystery yarn: 10 m weighing 4.5 g -> 222.22 m/100g -> 3 Light (DK, 11 WPI)
  const mystery = metersPer100g({ length: 10, lengthUnit: 'm', weight: 4.5, weightUnit: 'g', strands: 1 });
  assert.ok(Math.abs(mystery - 222.2222) < 0.001);
  const matchMystery = classifyYarn(mystery);
  assert.equal(matchMystery.kind, 'single');
  assert.equal(matchMystery.a.category, 3);
  assert.equal(matchMystery.a.wpi, '11');
});

test('needle sizes: Size 10 cross-system collision trap (US vs Old UK vs Japan)', () => {
  const us10 = findNeedleBySize('us', '10');
  const uk10 = findNeedleBySize('uk', '10');
  const jp10 = findNeedleBySize('jp', '10');

  assert.equal(us10?.mm, 6);
  assert.equal(mmToInches(us10.mm), '0.24');
  assert.equal(uk10?.mm, 3.25);
  assert.equal(mmToInches(uk10.mm), '0.13');
  assert.equal(jp10?.mm, 5.1);
  assert.equal(mmToInches(jp10.mm), '0.20');

  // Nearest old UK needles around 3.5 mm (US 4 has no exact old UK size)
  const nearUk = nearestNeedles(3.5, 'uk');
  assert.equal(nearUk.finer?.uk_canada_old, '10');
  assert.equal(nearUk.finer?.mm, 3.25);
  assert.equal(nearUk.thicker?.uk_canada_old, '9');
  assert.equal(nearUk.thicker?.mm, 3.75);

  // Exact mm lookup & yarn weight recommendations for 4.5 mm (US 7 / UK 7 / JP 8)
  const n45 = findNeedleByMm(4.5);
  assert.equal(n45?.us, '7');
  assert.equal(n45?.uk_canada_old, '7');
  assert.equal(n45?.japan, '8');
  assert.deepEqual(
    yarnWeightsForNeedle(4.5).map((w) => w.category),
    [3, 4]
  );
});

test('non-square 5:7 stitch aspect ratio and square-grid distortion math', () => {
  // Classic 5:7 stockinette: 20 sts x 28 rows per 10 cm
  assert.ok(Math.abs(stitchAspect(20, 28) - 5 / 7) < 1e-12);
  const dim = stitchDimensionsMm(20, 28);
  assert.equal(dim.widthMm, 5);
  assert.ok(Math.abs(dim.heightMm - 3.5714) < 0.001);
  assert.ok(Math.abs(dim.widthToHeight - 1.4) < 1e-12);

  // Drawing a 20 x 20 circle on ordinary 1:1 square graph paper knits 10.0 cm wide x 7.14 cm tall (-28.57% squash)
  const dist = squareGridDistortion({ stitchesPer10cm: 20, rowsPer10cm: 28, gridStitches: 20, gridRows: 20 });
  assert.equal(dist.finishedWidthCm, 10);
  assert.ok(Math.abs(dist.finishedHeightCm - 7.1429) < 0.001);
  assert.ok(Math.abs(dist.verticalSquashPct - 28.5714) < 0.001);
  assert.equal(dist.compensatedRowsForSquare, 28);

  // Default DK gauge 22 x 30 -> 4.55 x 3.33 mm, cell height for 5 mm cellWidth = 3.67 mm
  const dkCellH = graphPaperCellHeight(5, 22, 30);
  assert.ok(Math.abs(dkCellH - 3.6667) < 0.001);
  assert.equal(estimateYarnWeightFromGauge(22)?.category, 3);
});

test('swatch gauge normalization, repeat cast-on, and pattern resizer', () => {
  const g = normalizeSwatchGauge({ stitches: 20, rows: 28, swatchWidth: 10, swatchHeight: 10, unit: 'cm' });
  assert.equal(g.stsPer10cm, 20);
  assert.equal(g.rowsPer10cm, 28);
  assert.ok(Math.abs(g.stitchWidthToHeight - 1.4) < 1e-12);
  assert.equal(g.suggestedWeight, '4 Medium');

  // 50 cm wide with 8-stitch repeat + 2 edge stitches -> 12*8 + 2 = 98 sts (49.0 cm)
  const cast = calculateCastOn({
    gauge: g,
    targetWidth: 50,
    targetHeight: 60,
    unit: 'cm',
    repeatMultiple: 8,
    edgeStitches: 2,
  });
  assert.equal(cast.castOnStitches, 98);
  assert.equal(cast.totalRows, 168);
  assert.equal(cast.actualWidthCm, 49);

  // Loose swatch: pattern 20 sts / 28 rows, knitter gets 18 sts / 26 rows on 100 cm chest -> +11.1% wider (111.1 cm)
  const resize = calculatePatternResize({
    patternSts: 20,
    patternRows: 28,
    mySts: 18,
    myRows: 26,
    patternStitchCount: 200,
    patternRowCount: 160,
    desiredSize: 100,
  });
  assert.equal(resize.direction, 'loose');
  assert.ok(Math.abs(resize.widthDiffPercent - 11.1111) < 0.001);
  assert.equal(resize.recommendedPatternSize, 90);
  assert.equal(resize.adjustedStitches, 180);
  assert.equal(resize.needleStepMm, '0.5 mm (1 US size)');
});
