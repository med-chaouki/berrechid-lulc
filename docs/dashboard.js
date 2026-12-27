Object.assign(words.en, {
  studyArea: 'Study area', periodCount: 'Periods', classCount: 'Classes',
  builtWarning: 'Built-up is strongly overestimated.',
  accuracyNote: 'Measured on manual polygons only. A separate check of 150 random points found that only about 16% (P1) and 35% (P2, P3) of mapped built-up is really built.',
  basemap: 'Basemap', streets: 'Streets', imagery: 'Esri World Imagery', reportLink: 'Study report',
  changeSummary: 'Change summary', changedShare: 'Changed area', netChange: 'Net change',
  largestTransition: 'Largest transition',
  confusion: 'Confusion matrix', referenceMap: 'Reference / map',
  matrixNote: 'Test pixels from manual polygons, not a province-wide check.',
  changeCaution: 'Includes classification errors. Built-up change is unreliable.'
});
Object.assign(words.fr, {
  studyArea: 'Zone étudiée', periodCount: 'Périodes', classCount: 'Classes',
  builtWarning: 'Le bâti est fortement surestimé.',
  accuracyNote: 'Mesurée uniquement sur les polygones manuels. Un contrôle distinct de 150 points aléatoires a révélé que seuls environ 16 % (P1) et 35 % (P2, P3) du bâti cartographié sont réellement bâtis.',
  basemap: 'Fond de carte', streets: 'Rues', imagery: 'Imagerie mondiale Esri', reportLink: 'Rapport de l’étude',
  changeSummary: 'Résumé des changements', changedShare: 'Surface modifiée', netChange: 'Variation nette',
  largestTransition: 'Transition principale',
  confusion: 'Matrice de confusion', referenceMap: 'Référence / carte',
  matrixNote: 'Pixels de test issus des polygones manuels, sans contrôle à l’échelle de la province.',
  changeCaution: 'Inclut des erreurs de classification. Les changements du bâti sont peu fiables.'
});

const map = L.map('map', { zoomSnap: 0.5 }).setView([33.27, -7.6], 10);
const legend = L.control({ position: 'bottomleft' });
legend.onAdd = () => document.getElementById('map-legend');
legend.addTo(map);
const baseLayers = {
  streets: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    { attribution: '&copy; OpenStreetMap contributors' }),
  imagery: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    { attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community' })
};
let activeBase = 'streets';
baseLayers[activeBase].addTo(map);
const basemap = document.getElementById('basemap');
basemap.onchange = () => {
  map.removeLayer(baseLayers[activeBase]);
  activeBase = basemap.value;
  baseLayers[activeBase].addTo(map);
};
const view = document.getElementById('view');
const opacity = document.getElementById('opacity');
const transition = document.getElementById('transition-view');
const panel = document.getElementById('panel');
const params = new URLSearchParams(location.search);
let language = params.get('lang') === 'fr' ? 'fr' : 'en', data, layer, provinceBounds;
function fitProvince() {
  if (provinceBounds) {
    map.fitBounds(provinceBounds, { padding: [12, 12], animate: false });
    if (window.innerWidth > 760) map.setZoom(map.getZoom() + 0.5, { animate: false });
  } else if (data) map.fitBounds(data.bounds);
}
const pct = v => (100 * v).toFixed(1) + '%';
const table = (head, rows, cls = '') => '<table class="' + cls + '"><thead><tr>' +
  head.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
function chart() {
  const t = words[language];
  const max = Math.max(...Object.values(data.periods).flatMap(p => p.area_km2));
  document.getElementById('area-chart').innerHTML = Object.entries(data.periods).map(([key, p]) =>
    '<div class="period-chart"><h3>' + key + ' · ' + t.periods[Number(key.slice(1)) - 1] + '</h3>' +
    t.classes.map((c, i) => '<div class="row"><span>' + c +
      (i === 2 ? ' <span class="warning" title="' + t.builtWarning + '" aria-label="' + t.builtWarning + '">⚠</span>' : '') +
      '</span><div class="track"><div class="bar" style="width:' + (100 * p.area_km2[i] / max) +
      '%;background:' + data.colors[i] + '"></div></div><span>' + p.area_km2[i].toFixed(1) + ' km²</span></div>').join('') +
    '</div>').join('');
}
function heatmap() {
  if (!data || !data.changes[transition.value]) return;
  const t = words[language], matrix = data.changes[transition.value].matrix_km2;
  const max = Math.max(...matrix.flat(), 1);
  const head = [t.fromTo, ...t.classes].map(h => '<th scope="col">' + h + '</th>').join('');
  const rows = matrix.map((r, i) => '<tr><th scope="row">' + t.classes[i] + '</th>' +
    r.map(v => '<td style="background:rgba(20,184,166,' + (0.08 + 0.65 * Math.sqrt(v / max)) + ')">' +
      v.toFixed(1) + '</td>').join('') + '</tr>').join('');
  document.getElementById('heatmap').innerHTML = '<table class="heat"><thead><tr>' + head +
    '</tr></thead><tbody>' + rows + '</tbody></table><p class="note">km²</p>';
  changeSummary();
}
function changeSummary() {
  const t = words[language], item = data.changes[transition.value], matrix = item.matrix_km2;
  const total = matrix.flat().reduce((a, b) => a + b, 0);
  const net = item.gain_km2.map((gain, i) => gain - item.loss_km2[i]);
  const scale = Math.max(...net.map(Math.abs), 1);
  let largest = { value: -1, from: 0, to: 0 };
  matrix.forEach((row, from) => row.forEach((value, to) => {
    if (from !== to && value > largest.value) largest = { value, from, to };
  }));
  const rows = net.map((v, i) => {
    const width = 50 * Math.abs(v) / scale;
    const sign = v > 0 ? '+' : v < 0 ? '−' : '';
    return '<div class="net-row"><span>' + t.classes[i] + '</span><div class="net-track">' +
      '<i style="' + (v < 0 ? 'right:50%' : 'left:50%') + ';width:' + width +
      '%;background:' + data.colors[i] + '"></i></div><span>' + sign + Math.abs(v).toFixed(1) + '</span></div>';
  }).join('');
  document.getElementById('change-summary').innerHTML =
    '<p><strong>' + t.changedShare + '</strong><br>' + item.changed_km2.toFixed(1) +
    ' km² · ' + (100 * item.changed_km2 / total).toFixed(1) + '%</p>' +
    '<p><strong>' + t.netChange + ' (km²)</strong></p>' + rows +
    '<p><strong>' + t.largestTransition + '</strong><br>' + t.classes[largest.from] + ' → ' +
    t.classes[largest.to] + ' · ' + largest.value.toFixed(1) + ' km²</p>';
}
function accuracyTable(key) {
  const t = words[language], acc = data.accuracy[key];
  return '<h2>' + t.accuracy + ' · ' + key + '</h2><p>' + t.overall + ' ' +
    pct(acc.overall) + ' · Kappa ' + acc.kappa.toFixed(2) + '</p>' +
    table([t.class, t.producer, t.user], t.classes.map((c,i) => [c, pct(acc.producer[i]), pct(acc.user[i])])) +
    '<p class="note">' + t.accuracyNote + '</p>';
}
function confusionMatrix(key) {
  const t = words[language], matrix = data.accuracy[key].matrix;
  const head = [t.referenceMap, ...t.classes].map(c => '<th scope="col">' + c + '</th>').join('');
  const rows = matrix.map((row, i) => {
    const total = row.reduce((a, b) => a + b, 0);
    return '<tr><th scope="row">' + t.classes[i] + '</th>' + row.map((count, j) => {
      const share = total ? count / total : 0;
      return '<td class="' + (i === j ? 'correct-cell' : '') + '" style="background-color:rgba(20,184,166,' +
        (0.08 + 0.55 * share) + ')">' + count + '<small>' + pct(share) + '</small></td>';
    }).join('') + '</tr>';
  }).join('');
  document.getElementById('matrix-panel').innerHTML = '<h2>' + t.confusion + ' · ' + key + '</h2>' +
    '<div class="matrix-scroll"><table class="confusion-table"><thead><tr>' + head +
    '</tr></thead><tbody>' + rows + '</tbody></table></div><p class="note">' + t.matrixNote + '</p>';
}
function show() {
  if (!data) return;
  const t = words[language], key = view.value, change = key.includes('_');
  const item = change ? data.changes[key] : data.periods[key];
  if (!item) return;
  if (layer) layer.remove();
  layer = L.imageOverlay('data/' + item.image, data.bounds, { opacity: +opacity.value }).addTo(map);
  if (change) {
    panel.innerHTML = '<h2>' + t.changed + '</h2><p>' + item.changed_km2.toFixed(1) +
      ' km²</p><p class="note">' + t.changeNote + '</p>' +
      '<h2>' + t.gains + ' (km²)</h2>' + table([t.class, 'km²'], t.classes.map((c,i) => [c, item.gain_km2[i].toFixed(1)])) +
      '<h2>' + t.losses + ' (km²)</h2>' + table([t.class, 'km²'], t.classes.map((c,i) => [c, item.loss_km2[i].toFixed(1)])) +
      accuracyTable(key.split('_')[1]);
    transition.value = key;
    heatmap();
  } else {
    panel.innerHTML = accuracyTable(key);
  }
  confusionMatrix(change ? key.split('_')[1] : key);
  if (typeof updateSwipe === 'function') updateSwipe();
}
function setLanguage(lang) {
  language = lang;
  const t = words[lang], selected = view.value, selectedTransition = transition.value;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t[el.dataset.i18n]; });
  ['en', 'fr'].forEach(l => document.getElementById(l).setAttribute('aria-pressed', String(l === lang)));
  document.getElementById('limits').innerHTML = t.limits.map(s => '<li>' + s + '</li>').join('');
  basemap.replaceChildren(new Option(t.streets, 'streets'), new Option(t.imagery, 'imagery'));
  basemap.value = activeBase;
  if (!data) return;
  document.getElementById('map-legend').innerHTML = t.classes.map((c, i) =>
    '<span><i style="background:' + data.colors[i] + '"></i>' + c + '</span>').join('');
  view.replaceChildren();
  transition.replaceChildren();
  Object.keys(data.periods).forEach((p, i) => view.add(new Option(p + ' · ' + t.periods[i], p)));
  Object.keys(data.changes).forEach(k => {
    const name = k.replace('_', ' → ');
    view.add(new Option(t.change + ' ' + name, k));
    transition.add(new Option(name, k));
  });
  if (selected) view.value = selected;
  if (selectedTransition) transition.value = selectedTransition;
  if (typeof refreshV3 === 'function') refreshV3();
  show(); heatmap();
}
['en', 'fr'].forEach(l => document.getElementById(l).onclick = () => setLanguage(l));
view.onchange = show;
transition.onchange = heatmap;
opacity.oninput = () => { if (layer) layer.setOpacity(+opacity.value); };
setLanguage(language);
async function start() {
  try {
    const res = await fetch('data/summary.json');
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
    setLanguage(language);
    if ([...view.options].some(o => o.value === params.get('view'))) { view.value = params.get('view'); show(); }
    fitProvince();
    const boundary = await fetch('data/boundary.geojson');
    if (boundary.ok) {
      const province = L.geoJSON(await boundary.json(), { style: { color: '#14B8A6', weight: 2, fill: false } }).addTo(map);
      if (province.getBounds().isValid()) {
        provinceBounds = province.getBounds();
        fitProvince();
      }
    }
  } catch (e) {
    if (!data) panel.textContent = words[language].noData;
    else console.warn('Boundary could not be loaded', e);
  }
}
start();
map.on('resize', fitProvince);
new ResizeObserver(() => map.invalidateSize()).observe(document.getElementById('map'));
