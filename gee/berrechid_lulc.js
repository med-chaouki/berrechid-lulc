/*  Land Use / Land Cover - Berrechid Province, Morocco, March-September 2025
    Sentinel-2 + Sentinel-1, Random Forest, one model per period
    Training: Dynamic World pseudo-labels (+ NDVI rule) | Test: manual polygons */

// ===================== CONFIGURATION =====================
var ROOT = 'projects/lulc-518918/assets/';
var CRS = 'EPSG:32629';
var START = '2025-03-01';
var END = '2025-10-01';

var PERIODS = [
  {name: 'P1', start: '2025-03-01', end: '2025-05-01'},
  {name: 'P2', start: '2025-05-01', end: '2025-07-01'},
  {name: 'P3', start: '2025-07-01', end: '2025-10-01'}
];

var CLOUD_LIMIT = 30;
var DW_CONFIDENCE = 0.65;
var DW_MIN_OBS = 2;
var NDVI_VEG = 0.35;    // végétation : NDVI >= seuil
var NDVI_BARE = 0.25;   // sol nu : NDVI <= seuil (entre les deux : ignoré)
var POINTS_PER_CLASS = 1000;
var TEST_PIXELS_PER_POLY = 20;
var BUFFER_M = 60;
var RF_TREES = 200;
var SEED = 42;

// Visual correction of "bare soil" test polygons on the March-April image
var P1_VEG = [1, 2, 5, 6, 7, 8, 9, 10, 12, 13, 17, 27, 29];  // green -> vegetation
var P1_EXCLUDE = [18, 19, 20, 21, 30];                       // mixed -> removed
var FOLDER = 'Berrechid_LULC_2025';

var CLASSES = [0, 1, 2, 3];   // 0 water, 1 vegetation, 2 built-up, 3 bare soil
var PALETTE = ['#419BDF', '#397D49', '#C4281C', '#DFC35A'];

var roi = ee.FeatureCollection(ROOT + 'Berrechid').geometry();
var projection = ee.Projection(CRS).atScale(10);

// ===================== POLYGONES DE TEST =====================
var testPoly = ee.FeatureCollection(
  ['Water', 'Vegetation', 'Builtup', 'BareSoil'].map(function(name, id) {
    return ee.FeatureCollection(ROOT + 'Berrechid_' + name)
      .map(function(f) { return f.set('class', id); });
  })
).flatten();

// 0 autour des polygones de test : aucun pixel d'entraînement ici
var trainZone = ee.Image(1).byte().paint(
  testPoly.map(function(f) { return f.buffer(BUFFER_M); }), 0
);

// ===================== COLLECTIONS =====================
function maskS2(img) {
  var scl = img.select('SCL');
  var clear = scl.remap([0, 1, 3, 8, 9, 10, 11], [0, 0, 0, 0, 0, 0, 0], 1);
  return img.select(['B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B8A', 'B11', 'B12'])
    .multiply(0.0001)
    .updateMask(clear)
    .copyProperties(img, ['system:time_start']);
}

var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(roi)
  .filterDate(START, END)
  .filter(ee.Filter.lte('CLOUDY_PIXEL_PERCENTAGE', CLOUD_LIMIT))
  .map(maskS2);

var s1 = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filterBounds(roi)
  .filterDate(START, END)
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('orbitProperties_pass', 'DESCENDING'))
  .filter(ee.Filter.eq('relativeOrbitNumber_start', 154))
  .select(['VV', 'VH']);

// Dynamic World regroupé en 4 classes (ordre = IDs 0,1,2,3)
var dw = ee.ImageCollection('GOOGLE/DYNAMICWORLD/V1')
  .filterBounds(roi)
  .filterDate(START, END)
  .map(function(img) {
    var veg = img.select(['trees', 'grass', 'flooded_vegetation',
                          'crops', 'shrub_and_scrub'])
      .reduce(ee.Reducer.sum());
    return ee.Image.cat(img.select('water'), veg,
                        img.select('built'), img.select('bare'))
      .rename(['water', 'vegetation', 'built', 'bare'])
      .copyProperties(img, ['system:time_start']);
  });

// ===================== FONCTIONS =====================
function getPredictors(p) {
  var opt = s2.filterDate(p.start, p.end).median();
  var radar = s1.filterDate(p.start, p.end).median();

  var ndvi = opt.normalizedDifference(['B8', 'B4']).rename('NDVI');
  var mndwi = opt.normalizedDifference(['B3', 'B11']).rename('MNDWI');
  var ndbi = opt.normalizedDifference(['B11', 'B8']).rename('NDBI');
  var bsi = opt.expression(
    '((b("B11") + b("B4")) - (b("B8") + b("B2"))) / ' +
    '((b("B11") + b("B4")) + (b("B8") + b("B2")))'
  ).rename('BSI');

  return ee.Image.cat(opt, ndvi, mndwi, ndbi, bsi, radar).toFloat().clip(roi);
}

function getTrainSamples(p, predictors, seed) {
  var col = dw.filterDate(p.start, p.end);
  var prob = col.mean();

  var label = prob.toArray().arrayArgmax().arrayGet([0]).rename('class');

  // Eau et bâti : label DW confiant
  var waterBuilt = label.eq(0).or(label.eq(2))
    .and(prob.reduce(ee.Reducer.max()).gte(DW_CONFIDENCE));

  // Végétation / sol nu : DW donne la zone, le NDVI tranche
  // (DW "crops" contient aussi les champs récoltés)
  var land = prob.select('vegetation').add(prob.select('bare'))
    .gte(DW_CONFIDENCE);
  var ndvi = predictors.select('NDVI');

  var cls = ee.Image(-1)
    .where(waterBuilt, label)
    .where(land.and(ndvi.gte(NDVI_VEG)), 1)
    .where(land.and(ndvi.lte(NDVI_BARE)), 3)
    .toInt()
    .rename('class');

  var reliable = cls.gte(0)
    .and(col.select('water').count().gte(DW_MIN_OBS))
    .and(trainZone)
    .and(predictors.mask().reduce(ee.Reducer.min()));

  return predictors.addBands(cls.updateMask(reliable)).stratifiedSample({
    numPoints: POINTS_PER_CLASS,
    classBand: 'class',
    classValues: CLASSES,
    classPoints: CLASSES.map(function() { return POINTS_PER_CLASS; }),
    region: roi,
    projection: projection,
    seed: seed,
    dropNulls: true,
    tileScale: 8
  });
}

function getTestPixels(predictors, polygons, seed) {
  return polygons.map(function(poly) {
    return predictors.sample({
        region: poly.geometry(),
        projection: projection,
        tileScale: 4
      })
      .randomColumn('r', seed)
      .limit(TEST_PIXELS_PER_POLY, 'r')
      .map(function(px) { return px.set('class', poly.get('class')); });
  }).flatten();
}

// ===================== LABELS DE TEST P1 =====================
var isBare = ee.Filter.eq('class', 3);
var toFix = ee.Filter.and(isBare,
  ee.Filter.inList('sample_id', P1_VEG.concat(P1_EXCLUDE)));
var testPolyP1 = testPoly.filter(toFix.not()).merge(
  testPoly.filter(ee.Filter.and(isBare, ee.Filter.inList('sample_id', P1_VEG)))
    .map(function(f) { return f.set('class', 1); })
);

// ===================== CLASSIFICATION + EXPORTS =====================
// Nothing is computed in the console: start the tasks from the Tasks tab.
var rows = PERIODS.map(function(p, i) {
  var predictors = getPredictors(p);
  var train = getTrainSamples(p, predictors, SEED + i);
  var polygons = p.name === 'P1' ? testPolyP1 : testPoly;
  var test = getTestPixels(predictors, polygons, SEED + 100 + i);

  var rf = ee.Classifier.smileRandomForest({numberOfTrees: RF_TREES, seed: SEED + i})
    .train({features: train, classProperty: 'class',
            inputProperties: predictors.bandNames()});

  var cm = test.classify(rf).errorMatrix('class', 'classification', CLASSES);

  // 255 = outside the province (otherwise it would be read as 0 = water)
  Export.image.toDrive({
    image: predictors.classify(rf).toByte().clip(roi).unmask(255, false),
    description: 'Berrechid_LULC_' + p.name,
    folder: FOLDER,
    region: roi,
    scale: 10,
    crs: CRS,
    maxPixels: 1e10,
    formatOptions: {noData: 255}
  });

  return ee.Feature(null, {
    period: p.name,
    confusion_matrix: ee.String.encodeJSON(cm.array().toList()),
    overall_accuracy: cm.accuracy(),
    kappa: cm.kappa()
  });
});

Export.table.toDrive({
  collection: ee.FeatureCollection(rows),
  description: 'Berrechid_accuracy',
  folder: FOLDER,
  fileFormat: 'CSV',
  selectors: ['period', 'confusion_matrix', 'overall_accuracy', 'kappa']
});

[['Berrechid_boundary', ee.FeatureCollection([ee.Feature(roi)])],
 ['Berrechid_test_polygons', testPoly],
 ['Berrechid_test_polygons_P1', testPolyP1]].forEach(function(item) {
  Export.table.toDrive({
    collection: item[1], description: item[0],
    folder: FOLDER, fileFormat: 'GeoJSON'
  });
});

Map.centerObject(roi, 10);
print('Ready: open the Tasks tab and run the exports one by one.');
