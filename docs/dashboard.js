Object.assign(words.en, { studyArea: 'Study area', periodCount: 'Periods', classCount: 'Classes' });
Object.assign(words.fr, { studyArea: 'Zone étudiée', periodCount: 'Périodes', classCount: 'Classes' });

const map = L.map('map').setView([33.27, -7.6], 10);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  { attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
const view = document.getElementById('view');
const opacity = document.getElementById('opacity');
const transition = document.getElementById('transition-view');
const panel = document.getElementById('panel');
const params = new URLSearchParams(location.search);
let language = params.get('lang') === 'fr' ? 'fr' : 'en', data, layer;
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
      (i === 2 ? ' <span class="warning" title="' + t.limits[0] + '" aria-label="' + t.limits[0] + '">⚠</span>' : '') +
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
      '<h2>' + t.losses + ' (km²)</h2>' + table([t.class, 'km²'], t.classes.map((c,i) => [c, item.loss_km2[i].toFixed(1)]));
    transition.value = key;
    heatmap();
  } else {
    const acc = data.accuracy[key];
    panel.innerHTML = '<h2>' + t.accuracy + ' · ' + key + '</h2><p>' + t.overall + ' ' +
      pct(acc.overall) + ' · Kappa ' + acc.kappa.toFixed(2) + '</p>' +
      table([t.class, t.producer, t.user], t.classes.map((c,i) => [c, pct(acc.producer[i]), pct(acc.user[i])])) +
      '<p class="note">' + t.sample + '</p>';
  }
}
function setLanguage(lang) {
  language = lang;
  const t = words[lang], selected = view.value, selectedTransition = transition.value;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t[el.dataset.i18n]; });
  ['en', 'fr'].forEach(l => document.getElementById(l).setAttribute('aria-pressed', String(l === lang)));
  document.getElementById('limits').innerHTML = t.limits.map(s => '<li>' + s + '</li>').join('');
  if (!data) return;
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
  chart(); show(); heatmap();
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
    map.fitBounds(data.bounds);
    const boundary = await fetch('data/boundary.geojson');
    if (boundary.ok) L.geoJSON(await boundary.json(), { style: { color: '#14B8A6', weight: 2, fill: false } }).addTo(map);
  } catch (e) {
    if (!data) panel.textContent = words[language].noData;
    else console.warn('Boundary could not be loaded', e);
  }
}
start();
map.on('resize', () => { if (data) map.fitBounds(data.bounds); });
