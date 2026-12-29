# CYC 0–7 Yarn Weight (WPI), Knitting Needle Sizes & Non-Square 5:7 Stitch Aspect Ratio Reference

*Disclosure: I built [Knitting Chart](https://knittingchart.com/yarn-weight-chart?utm_source=vertical-probe&utm_medium=referral) (`knittingchart.com`). This MIT-licensed open dataset and zero-dependency Node.js module publishes the exact CYC 0–7 yarn weight tables, 41-row US/Metric/Old UK/Japanese needle conversion data, and non-square knitting stitch aspect ratio formulas behind our free browser calculators.*

Knitted stockinette stitches are wider than they are tall—commonly **5:7** (`20 sts × 28 rows` per 10 cm, where each stitch is `5.0 mm` wide by `3.57 mm` tall, or `1.40×` wider than tall). Drawing a `20 × 20` circle or Fair Isle motif on ordinary square `1:1` graph paper produces a knitted piece that is `10.0 cm` wide by only `7.14 cm` tall—a **28.6% vertical squash**. This repository provides clean JSON/CSV tables and deterministic offline verification tests for knitters, technical editors, and textile software builders.

Interactive browser tools (free, no sign-up, no watermark):
- **Yarn Weight Calculator & CYC 0–7 Chart**: [knittingchart.com/yarn-weight-chart](https://knittingchart.com/yarn-weight-chart?utm_source=vertical-probe&utm_medium=referral) · [1-Page Printable PDF](https://knittingchart.com/yarn-weight-chart.pdf)
- **Knitting Gauge Calculator & Pattern Resizer**: [knittingchart.com/knitting-gauge-calculator](https://knittingchart.com/knitting-gauge-calculator?utm_source=vertical-probe&utm_medium=referral)
- **Knitting Needle Size Converter (mm / US / UK / JP)**: [knittingchart.com/knitting-needle-size-chart](https://knittingchart.com/knitting-needle-size-chart?utm_source=vertical-probe&utm_medium=referral) · [1-Page Printable PDF](https://knittingchart.com/knitting-needle-size-chart.pdf)
- **Non-Square Knitting Graph Paper Generator**: [knittingchart.com/knitting-graph-paper](https://knittingchart.com/knitting-graph-paper?utm_source=vertical-probe&utm_medium=referral)

---

## 1. Non-Square Knitting Stitch Aspect Ratio Math (`5:7` vs `1:1`)

At a stockinette gauge of $S$ stitches and $R$ rows per $10\text{ cm}$:

- **Single stitch width**: $w = \frac{100}{S}\text{ mm}$
- **Single stitch height**: $h = \frac{100}{R}\text{ mm}$
- **Height-to-width ratio (`stitchAspect`)**: $\frac{h}{w} = \frac{S}{R}$
- **Width-to-height ratio (`stitchWidthToHeight`)**: $\frac{w}{h} = \frac{R}{S}$
- **Vertical squash error on `1:1` square paper**: $\left(1 - \frac{S}{R}\right) \times 100\%$
- **Compensated rows needed for a visually square motif**: $R_{\text{square}} = \text{round}\left(N_{\text{sts}} \times \frac{R}{S}\right)$

| Yarn Weight Preset | Typical Gauge (10 cm) | Stitch Size (mm) | Height : Width | Width : Height | `20×20` on `1:1` Paper | Vertical Squash | Rows for `20`-st Square |
|---|---:|---:|---:|---:|---:|---:|---:|
| CYC 1 Fingering | `28 × 36` | `3.57 × 2.78` | `0.778` | `1.29` | `7.1 × 5.6 cm` | `-22.2%` | `26 rows` |
| CYC 2 Sport | `24 × 32` | `4.17 × 3.13` | `0.750` (`3:4`) | `1.33` | `8.3 × 6.3 cm` | `-25.0%` | `27 rows` |
| CYC 3 DK | `22 × 30` | `4.55 × 3.33` | `0.733` | `1.36` | `9.1 × 6.7 cm` | `-26.7%` | `27 rows` |
| **CYC 4 Worsted (5:7)** | **`20 × 28`** | **`5.00 × 3.57`** | **`0.714` (`5:7`)** | **`1.40`** | **`10.0 × 7.1 cm`** | **`-28.6%`** | **`28 rows`** |
| CYC 4 Aran | `18 × 24` | `5.56 × 4.17` | `0.750` (`3:4`) | `1.33` | `11.1 × 8.3 cm` | `-25.0%` | `27 rows` |
| CYC 5 Bulky | `14 × 20` | `7.14 × 5.00` | `0.700` (`7:10`) | `1.43` | `14.3 × 10.0 cm` | `-30.0%` | `29 rows` |
| CYC 6 Super Bulky | `9 × 12` | `11.11 × 8.33` | `0.750` (`3:4`) | `1.33` | `22.2 × 16.7 cm` | `-25.0%` | `27 rows` |

Full machine-readable benchmark file: [`data/stitch-aspect-benchmarks.json`](data/stitch-aspect-benchmarks.json) and [`data/stitch-aspect-benchmarks.csv`](data/stitch-aspect-benchmarks.csv).

---

## 2. CYC 0–7 Standard Yarn Weight Table (WPI, m/100g & Regional Names)

Cross-checked against the Craft Yarn Council Standard Yarn Weight System, Ravelry, Skein Sisters, Wikipedia, and Knitting Naturally:

| CYC | Category | US Names | UK | AU / NZ | Stockinette (4 in / 10 cm) | Needles (mm / US) | Typical m / 100 g | WPI |
|---:|---|---|---|---|---|---|---|---|
| `0` | Lace | Lace, light fingering, thread | 1 ply, 2 ply | 2 ply | `33–40` sts | `1.5–2.25 mm` (US `000–1`) | `600+` | `18+` |
| `1` | Super Fine | Fingering, sock, baby | 4 ply | 4 ply | `27–32` sts | `2.25–3.25 mm` (US `1–3`) | `350–450` | `14` |
| `2` | Fine | Sport, baby | 5 ply, sport | 5 ply | `23–26` sts | `3.25–3.75 mm` (US `3–5`) | `250–350` | `12` |
| `3` | Light | DK, light worsted | DK (double knit) | 8 ply | `21–24` sts | `3.75–4.5 mm` (US `5–7`) | `200–250` | `11` |
| `4` | Medium | Worsted, aran, afghan | Aran | 10 ply | `16–20` sts | `4.5–5.5 mm` (US `7–9`) | `120–200` | `8–9` |
| `5` | Bulky | Chunky, craft, rug | Chunky | 12 ply | `12–15` sts | `5.5–8 mm` (US `9–11`) | `100–130` | `7` |
| `6` | Super Bulky | Super bulky, roving | Super chunky | 14 ply | `7–11` sts | `8–12.75 mm` (US `11–17`) | `≤ 100` | `5–6` |
| `7` | Jumbo | Jumbo, roving | — | — | `6 or fewer` | `12.75 mm+` (US `17+`) | `≤ 100` | `4 or fewer` |

### Holding Multiple Strands Together (Worked Examples)

- **Identical strands**: $\text{combined m/100g} = \frac{(\text{ball meters} \div \text{ball grams}) \times 100}{\text{strands}}$
  - `2 × 300 m/100g` Sport (`2 Fine`) → **`150 m/100g`** → squarely **CYC 4 Medium (Worsted/Aran)** (`8–9 WPI`).
  - `2 × 225 m/100g` DK (`3 Light`) → **`112.5 m/100g`** → **CYC 5 Bulky** (near 4 Medium), heavier than standard Worsted.
  - `2 × 400 m/100g` Fingering (`1 Super Fine`) → **`200 m/100g`** → exact border between **3 Light (DK)** and **4 Medium (Worsted)**.
- **Mixed weights (harmonic sum)**: $\text{combined m/100g} = \frac{m_1 \times m_2}{m_1 + m_2}$
  - `400 m/100g` Fingering + `840 m/100g` Lace silk mohair (`210 m / 25 g`) → **`271 m/100g`** → **CYC 2 Fine (Sport)** by raw mass.
  - `400 m/100g` Fingering + `225 m/100g` DK → **`144 m/100g`** → **CYC 4 Medium (Worsted/Aran)**.
- **Unlabeled mystery yarn (kitchen scale)**: measure `10 m`, weigh in grams, then compute `1000 / grams`. Example: `10 m` weighing `4.5 g` → **`222 m/100g`** → **CYC 3 Light (DK)** (`11 WPI`).

Full dataset: [`data/cyc-yarn-weights.json`](data/cyc-yarn-weights.json) and [`data/cyc-yarn-weights.csv`](data/cyc-yarn-weights.csv).

---

## 3. US / Metric (mm) / Old UK / Japanese Needle Size Collisions

The same integer label maps to completely different diameters across national sizing systems. Always compare by **millimeters**:

| Label Number | US Diameter | Old UK / Canada Diameter | Japanese (号) Diameter |
|---|---:|---:|---:|
| **`#10`** | **`6.0 mm`** (`0.24 in`) | **`3.25 mm`** (`0.13 in`) | **`5.1 mm`** (`0.20 in`) |
| `#8` | `5.0 mm` | `4.0 mm` | `4.5 mm` |
| `#7` | `4.5 mm` | `4.5 mm` | `4.2 mm` |
| `#6` | `4.0 mm` | `5.0 mm` | `3.9 mm` |
| `#4` | `3.5 mm` | `6.0 mm` | `3.3 mm` |

Japanese Clover sizing steps cleanly by `0.3 mm` from size `0` (`2.1 mm`) through size `15` (`6.6 mm`), while thicker needles are labeled directly in millimeters. Full 41-row table (`1.5 mm` to `35 mm`, including US brand half-sizes `1½` and `2½` and Tulip/CYC notes): [`data/needle-sizes.json`](data/needle-sizes.json) and [`data/needle-sizes.csv`](data/needle-sizes.csv).

---

## 4. Quickstart & Offline Verification Tests

Requires Node.js 18+ (zero external npm packages):

```bash
npm test
```

```js
import {
  metersPer100g,
  combineMixedStrands,
  classifyYarn,
  findNeedleBySize,
  squareGridDistortion,
  calculatePatternResize,
} from './src/index.mjs';

// 1. Two strands of Sport held together
const m100 = metersPer100g({ length: 300, lengthUnit: 'm', weight: 100, weightUnit: 'g', strands: 2 });
console.log(m100, classifyYarn(m100).a.name); // 150 'Medium'

// 2. Mixed Fingering + Lace Mohair (210 m / 25 g = 840 m/100g)
console.log(combineMixedStrands([400, 840]).toFixed(1)); // 271.0

// 3. Size #10 cross-system needle check
console.log({
  us10: findNeedleBySize('us', '10').mm, // 6
  uk10: findNeedleBySize('uk', '10').mm, // 3.25
  jp10: findNeedleBySize('jp', '10').mm, // 5.1
});

// 4. 5:7 stitch aspect distortion of a 20x20 motif drawn on square graph paper
console.log(squareGridDistortion({ stitchesPer10cm: 20, rowsPer10cm: 28, gridStitches: 20, gridRows: 20 }));
// { finishedWidthCm: 10, finishedHeightCm: 7.1428..., verticalSquashPct: 28.5714..., compensatedRowsForSquare: 28 }

// 5. Pattern resize when your swatch is looser (18 sts vs pattern 20 sts)
console.log(
  calculatePatternResize({
    patternSts: 20,
    patternRows: 28,
    mySts: 18,
    myRows: 26,
    patternStitchCount: 200,
    patternRowCount: 160,
    desiredSize: 100,
  })
);
```

---

## Scope & Practical Boundary

Ball-band meterage and WPI give a reliable starting weight, while actual knitted gauge and stitch aspect ratio depend on fiber halo (such as brushed silk mohair), yarn spin, needle material, and wet blocking—so knitters should always knit, wash, and measure a physical gauge swatch before casting on a fitted garment.

## License

MIT — see [`LICENSE`](LICENSE). Built and maintained by [Knitting Chart](https://knittingchart.com/yarn-weight-chart?utm_source=vertical-probe&utm_medium=referral) (`knittingchart.com`).
