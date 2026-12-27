# Land Use / Land Cover Mapping and Change Detection
## Berrechid Province, Morocco, March-September 2025

## 1. Introduction and objectives
This study maps four land-cover classes (water, vegetation, built-up, bare soil) for three periods of 2025, assesses each map against manually digitised polygons, estimates class areas and describes changes between periods.

## 2. Study area
Berrechid Province, about 2,546.63 km². Projection: EPSG:32629 (UTM 29N). Grid: 10 m.

| Period | Dates |
|---|---|
| P1 | 1 March to 30 April 2025 |
| P2 | 1 May to 30 June 2025 |
| P3 | 1 July to 30 September 2025 |

## 3. Data
| Dataset | Total | Used |
|---|---|---|
| Sentinel-2 SR Harmonized | 211 | 138 (cloud cover 30% or less) |
| Sentinel-1 GRD | 171 | 54 (descending, relative orbit 154) |
| Dynamic World V1 | 192 | pseudo-labels only |

Manual reference: 30 polygons per class (120 in total).

## 4. Preprocessing
Sentinel-2 pixels flagged in the Scene Classification Layer (no data, defective, cloud shadow, medium and high probability cloud, cirrus, snow) are masked. A median composite is built for each period from Sentinel-2 and from Sentinel-1 VV and VH. B5, B6, B7, B8A, B11 and B12 are natively 20 m: the 10 m grid adds no detail to them.

## 5. Features
16 predictors per period: 10 Sentinel-2 bands, NDVI, MNDWI, NDBI, BSI, VV and VH.

## 6. Training data
Dynamic World classes are grouped into the four target classes (all vegetation types, including crops, form "vegetation") and averaged per period.

- Water and built-up: dominant Dynamic World class with probability of at least 0.65.
- Vegetation and bare soil: vegetation + bare probability of at least 0.65, then NDVI decides. 0.35 or more is vegetation, 0.25 or less is bare soil, values in between are discarded.
- At least 2 observations per pixel; pixels within 60 m of a test polygon are excluded.
- Stratified sample of 1,000 points per class and per period.

**Why the NDVI rule.** With Dynamic World labels alone, only 48 bare-soil samples passed the 0.65 threshold in P2, and 595 of 596 bare-soil test pixels were classified as vegetation. A likely explanation is that Dynamic World labels harvested fields as crops. The rule was introduced after seeing that test result.

## 7. Classification
One Random Forest (200 trees, fixed seed) per period. No post-processing.

## 8. Accuracy assessment
Up to 20 pixels are drawn from each manual polygon.

**P1 reference correction.** The same polygons served all periods, but many "bare soil" polygons were green in March-April (median polygon NDVI 0.55, against 0.18 in P2 and 0.16 in P3). After visual inspection, 13 were relabelled as vegetation and 5 mixed ones were removed. Before this correction, P1 overall accuracy was 71.2%.

| Period | Overall accuracy | Kappa |
|---|---|---|
| P1 | 89.7% | 0.83 |
| P2 | 97.9% | 0.97 |
| P3 | 96.4% | 0.95 |

### Producer's / user's accuracy
| Class | P1 | P2 | P3 |
|---|---|---|---|
| Water | 100 / 100 | 100 / 100 | 88.3 / 100 |
| Vegetation | 98.3 / 89.2 | 95.6 / 98.7 | 89.8 / 100 |
| Built-up | 98.7 / 89.5 | 100 / 98.3 | 100 / 97.7 |
| Bare soil | 34.3 / 90.0 | 97.8 / 96.5 | 100 / 92.1 |

### Confusion matrices (rows: reference, columns: map; water, vegetation, built-up, bare)
| Reference | P1 | P2 | P3 |
|---|---|---|---|
| Water | 60, 0, 0, 0 | 60, 0, 0, 0 | 53, 0, 0, 7 |
| Vegetation | 0, 814, 13, 1 | 0, 543, 4, 21 | 0, 510, 14, 44 |
| Built-up | 0, 0, 588, 8 | 0, 0, 596, 0 | 0, 0, 596, 0 |
| Bare soil | 0, 99, 56, 81 | 0, 7, 6, 583 | 0, 0, 0, 596 |

## 9. Areas
See [RESULTS_AREAS.md](RESULTS_AREAS.md), generated from the exported maps.

## 10. Change detection
Post-classification comparison of P1-P2, P2-P3 and P1-P3; transition matrices are in [RESULTS_AREAS.md](RESULTS_AREAS.md). Changes mix real seasonal dynamics with classification errors from both dates. Transitions involving bare soil in P1 are especially unreliable.

## 11. Limitations
- A check of 150 random points suggests about 86 km² of real built-up (approximate). Only about 16% (P1) and 35% (P2, P3) of pixels mapped as built-up are really built. Built-up areas and changes are strongly overestimated.
- P1 misses about two thirds of reference bare-soil pixels (mostly mapped as vegetation or built-up).
- Pixels from one polygon are similar to each other, so accuracy is probably optimistic. Water has only 60 test pixels.
- The NDVI thresholds and the P1 reference correction were decided after first test results, so the test set is not fully independent of the method.
- Only the P1 bare-soil polygons were reviewed one by one; the other polygons are assumed valid for every period.
- The P1 test set differs from P2 and P3, so their scores are not directly comparable.
- Areas are pixel counts, not error-adjusted estimates.

## 12. Conclusions
P2 and P3 maps agree closely with the reference polygons. P1 is usable for water and vegetation, with caution for bare soil. Built-up is strongly overestimated in all three periods. Next improvements include separate reference sets per period, spatially random validation points, and error-adjusted area estimates.
