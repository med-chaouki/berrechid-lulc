const words = {
  en: {
    independent: 'Independent project · Non-official',
    title: 'Berrechid Land Cover 2025',
    mapView: 'Map view', opacity: 'Layer opacity', limitations: 'Study limitations',
    caption: 'Sentinel-1 + Sentinel-2 · 10 m analysis, 30 m display',
    periods: ['March–April', 'May–June', 'July–September'],
    classes: ['Water', 'Vegetation', 'Built-up', 'Bare soil'],
    change: 'Change', areas: 'Class areas', accuracy: 'Accuracy on manual polygons',
    overall: 'Overall', producer: "Producer’s", user: "User’s", class: 'Class',
    sample: 'Accuracy is measured on a small set of manual polygons.',
    changed: 'Changed area', changeNote: 'Colour shows the new class of changed pixels.',
    gains: 'Gains', losses: 'Losses', transitions: 'Transitions', fromTo: 'From / to',
    areaNote: 'Areas are pixel counts without classification-error adjustment.',
    noData: 'Map data are unavailable. Build docs/data using scripts/prepare_web_data.py.',
    limits: [
      'A check of 150 random points suggests about 86 km² of real built-up (approximate). Only about 16% (P1) and 35% (P2, P3) of pixels mapped as built-up are really built. Built-up areas and changes are strongly overestimated.',
      'P1 misses about two thirds of reference bare-soil pixels, mostly mapped as vegetation or built-up.',
      'Pixels within a polygon are similar, so accuracy is probably optimistic. Water has only 60 test pixels.',
      'The NDVI thresholds and P1 reference correction were decided after initial test results. The test set is not fully independent of the method.',
      'Only P1 bare-soil polygons were reviewed individually. Other polygons are assumed valid for all periods.',
      'The P1 test set differs from P2 and P3, so scores are not directly comparable.',
      'Areas are pixel counts, without error adjustment. Changes combine seasonal dynamics and classification errors from both dates, especially for P1 bare soil.'
    ]
  },
  fr: {
    independent: 'Projet indépendant · Non officiel',
    title: 'Occupation du sol à Berrechid 2025',
    mapView: 'Vue cartographique', opacity: 'Opacité de la couche', limitations: 'Limites de l’étude',
    caption: 'Sentinel-1 + Sentinel-2 · Analyse à 10 m, affichage à 30 m',
    periods: ['Mars–avril', 'Mai–juin', 'Juillet–septembre'],
    classes: ['Eau', 'Végétation', 'Bâti', 'Sol nu'],
    change: 'Changement', areas: 'Superficies par classe', accuracy: 'Exactitude sur les polygones manuels',
    overall: 'Globale', producer: 'Producteur', user: 'Utilisateur', class: 'Classe',
    sample: 'L’exactitude est mesurée sur un petit ensemble de polygones manuels.',
    changed: 'Surface changée', changeNote: 'La couleur indique la nouvelle classe des pixels modifiés.',
    gains: 'Gains', losses: 'Pertes', transitions: 'Transitions', fromTo: 'De / vers',
    areaNote: 'Les superficies sont des comptages de pixels sans correction des erreurs de classification.',
    noData: 'Données cartographiques indisponibles. Exécutez scripts/prepare_web_data.py.',
    limits: [
      'Un contrôle de 150 points aléatoires suggère environ 86 km² de bâti réel (estimation approximative). Seuls environ 16 % (P1) et 35 % (P2, P3) des pixels cartographiés comme bâtis le sont réellement. Les superficies bâties et leurs changements sont fortement surestimés.',
      'En P1, environ deux tiers des pixels de référence du sol nu sont manqués, surtout classés en végétation ou en bâti.',
      'Les pixels d’un même polygone se ressemblent, ce qui rend l’exactitude probablement optimiste. L’eau compte seulement 60 pixels de test.',
      'Les seuils NDVI et la correction de référence P1 ont été décidés après les premiers résultats. Le test n’est pas entièrement indépendant de la méthode.',
      'Seuls les polygones de sol nu de P1 ont été examinés individuellement. Les autres sont supposés valides pour toutes les périodes.',
      'Le jeu de test P1 diffère de ceux de P2 et P3. Les scores ne sont donc pas directement comparables.',
      'Les superficies sont des comptages de pixels sans correction. Les changements combinent dynamique saisonnière et erreurs des deux dates, surtout pour le sol nu en P1.'
    ]
  }
};

const map = L.map('map').setView([33.27, -7.6], 10);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  { attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
const view = document.getElementById('view');
const opacity = document.getElementById('opacity');
const panel = document.getElementById('panel');
const params = new URLSearchParams(location.search); 
let language = params.get('lang') === 'fr' ? 'fr' : 'en', data, layer;
const pct = v => (100 * v).toFixed(1) + '%';
const table = (head, rows) => '<table><thead><tr>' + head.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
function bars(values) {
  const max = Math.max(...values, 1e-9);
  return words[language].classes.map((c, i) =>
    '<div class="row"><span>' + c + '</span><div class="track"><div class="bar" style="width:' +
    (100 * values[i] / max) + '%;background:' + data.colors[i] + '"></div></div><span>' +
    values[i].toFixed(1) + ' km²</span></div>').join('');
}
function show() {
  if (!data) return;
  const t = words[language], key = view.value, change = key.includes('_');
  const item = change ? data.changes[key] : data.periods[key];
  if (!item) return;
  if (layer) layer.remove();
  layer = L.imageOverlay('data/' + item.image, data.bounds, { opacity: +opacity.value }).addTo(map);
  if (change) {
    panel.innerHTML = '<p class="note">' + t.changeNote + ' ' + t.changed + ' · ' + item.changed_km2.toFixed(1) + ' km²</p>' +
      '<h2>' + t.gains + '</h2>' + bars(item.gain_km2) + '<h2>' + t.losses + '</h2>' + bars(item.loss_km2) +
      '<h2>' + t.transitions + ' (km²)</h2>' + table([t.fromTo, ...t.classes],
        item.matrix_km2.map((r, i) => [t.classes[i], ...r.map(v => v.toFixed(1))]));
  } else {
    const acc = data.accuracy[key];
    panel.innerHTML = '<h2>' + t.areas + '</h2>' + bars(item.area_km2) + '<p class="note">' + t.areaNote + '</p>' +
      '<h2>' + t.accuracy + '</h2><p>' + t.overall + ' ' + pct(acc.overall) + ' · Kappa ' + acc.kappa.toFixed(2) + '</p>' +
      table([t.class, t.producer, t.user], t.classes.map((c, i) => [c, pct(acc.producer[i]), pct(acc.user[i])])) +
      '<p class="note">' + t.sample + '</p>';
  }
}
function setLanguage(lang) {
  language = lang;
  const t = words[lang], selected = view.value;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t[el.dataset.i18n]; });
  ['en', 'fr'].forEach(l => document.getElementById(l).setAttribute('aria-pressed', String(l === lang)));
  document.getElementById('limits').innerHTML = t.limits.map(s => '<li>' + s + '</li>').join('');
  if (!data) return;
  view.replaceChildren();
  Object.keys(data.periods).forEach((p, i) => view.add(new Option(p + ' · ' + t.periods[i], p)));
  Object.keys(data.changes).forEach(k => view.add(new Option(t.change + ' ' + k.replace('_', ' → '), k)));
  if (selected) view.value = selected;
  show();
}
['en', 'fr'].forEach(l => document.getElementById(l).onclick = () => setLanguage(l));
view.onchange = show;
opacity.oninput = () => { if (layer) layer.setOpacity(+opacity.value); };
setLanguage('en');
async function start() {
  try {
    const res = await fetch('data/summary.json');
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
    setLanguage(language);
    if ([...view.options].some(o => o.value === params.get('view'))) { view.value = params.get('view'); show(); }
    map.fitBounds(data.bounds);
    const boundary = await fetch('data/boundary.geojson');
    if (boundary.ok) L.geoJSON(await boundary.json(), { style: { color: '#111', weight: 2, fill: false } }).addTo(map);
  } catch (e) {
    if (!data) panel.textContent = words[language].noData;
    else console.warn('Boundary could not be loaded', e);
  }
}
start();


map.on('resize', () => {
  if (data) map.fitBounds(data.bounds);
});
