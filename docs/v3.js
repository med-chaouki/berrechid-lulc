Object.assign(words.en, {
  navMap: 'Map', navAnalytics: 'Analytics', navMethod: 'Method', downloads: 'Downloads',
  intro: 'Explore land cover across Berrechid Province through the three periods of 2025. Compare maps and review the limits of the classification.',
  about: 'about', realBuilt: 'Real built-up · 150-point check', areaTrend: 'Class areas across periods',
  compare: 'Compare periods', before: 'Before', after: 'After', swipe: 'Swipe position',
  areasCsv: 'Areas CSV', transitionsCsv: 'Transitions CSV',
  flow: ['Data', 'Preprocessing', 'NDVI rule', 'Classification', 'Validation'],
  flowText: ['Sentinel-1, Sentinel-2 and Dynamic World.', 'Cloud masking and period median composites.',
    'Vegetation + bare probability ≥ 0.65. NDVI ≥ 0.35 is vegetation, ≤ 0.25 is bare soil. Intermediate values are discarded.',
    'Random Forest, 200 trees per period.', 'Manual polygons and a separate check of 150 random points.']
});
Object.assign(words.fr, {
  navMap: 'Carte', navAnalytics: 'Analyses', navMethod: 'Méthode', downloads: 'Téléchargements',
  intro: 'Explorez l’occupation du sol de la province de Berrechid pendant les trois périodes de 2025. Comparez les cartes et consultez les limites de la classification.',
  about: 'environ', realBuilt: 'Bâti réel · contrôle de 150 points', areaTrend: 'Superficies par classe et période',
  compare: 'Comparer les périodes', before: 'Avant', after: 'Après', swipe: 'Position du curseur',
  areasCsv: 'Superficies CSV', transitionsCsv: 'Transitions CSV',
  flow: ['Données', 'Prétraitement', 'Règle NDVI', 'Classification', 'Validation'],
  flowText: ['Sentinel-1, Sentinel-2 et Dynamic World.', 'Masquage des nuages et composites médians par période.',
    'Probabilité végétation + sol nu ≥ 0,65. NDVI ≥ 0,35 pour la végétation, ≤ 0,25 pour le sol nu. Valeurs intermédiaires exclues.',
    'Forêt aléatoire, 200 arbres par période.', 'Polygones manuels et contrôle distinct de 150 points aléatoires.']
});

const byId = id => document.getElementById(id);
const chartPeriod = byId('chart-period');
const before = byId('before-period'), after = byId('after-period');
const compare = byId('compare'), swipe = byId('swipe');
const divider = document.createElement('div');
divider.className = 'swipe-divider';
divider.hidden = true;
const handle = document.createElement('button');
handle.type = 'button';
handle.className = 'swipe-handle';
handle.textContent = '↔';
divider.append(handle);
byId('map').append(divider);
let donut, trend, leftOverlay, rightOverlay;

function updateClip() {
  if (!compare.checked || !leftOverlay) return;
  const img = leftOverlay.getElement();
  if (!img) return;
  const rect = img.getBoundingClientRect(), mapRect = byId('map').getBoundingClientRect();
  if (!rect.width) return;
  const x = mapRect.left + mapRect.width * (+swipe.value / 100);
  const cut = Math.max(0, Math.min(100, 100 * (x - rect.left) / rect.width));
  img.style.clipPath = 'inset(0 ' + (100 - cut) + '% 0 0)';
  divider.style.left = swipe.value + '%';
}
function updateSwipe() {
  if (leftOverlay) { leftOverlay.remove(); leftOverlay = null; }
  if (rightOverlay) { rightOverlay.remove(); rightOverlay = null; }
  byId('compare-controls').hidden = !compare.checked;
  divider.hidden = !compare.checked;
  view.disabled = compare.checked;
  if (layer) layer.setOpacity(compare.checked ? 0 : +opacity.value);
  if (!compare.checked || !data) return;
  if (before.value === after.value) {
    const keys = Object.keys(data.periods);
    after.value = keys[(keys.indexOf(before.value) + 1) % keys.length];
  }
  const options = { opacity: +opacity.value };
  rightOverlay = L.imageOverlay('data/' + data.periods[after.value].image, data.bounds, { ...options, zIndex: 450 }).addTo(map);
  leftOverlay = L.imageOverlay('data/' + data.periods[before.value].image, data.bounds, { ...options, zIndex: 451 }).addTo(map);
  updateClip();
}
compare.onchange = updateSwipe;
before.onchange = after.onchange = updateSwipe;
swipe.oninput = updateClip;
let draggingSwipe = false, mapDragging = false;
handle.onpointerdown = event => {
  event.preventDefault();
  event.stopPropagation();
  draggingSwipe = true;
  mapDragging = map.dragging.enabled();
  if (mapDragging) map.dragging.disable();
  handle.setPointerCapture(event.pointerId);
};
handle.onpointermove = event => {
  if (!draggingSwipe) return;
  const rect = byId('map').getBoundingClientRect();
  swipe.value = Math.max(0, Math.min(100, 100 * (event.clientX - rect.left) / rect.width));
  updateClip();
};
handle.onlostpointercapture = () => {
  draggingSwipe = false;
  if (mapDragging) map.dragging.enable();
};
opacity.addEventListener('input', updateSwipe);
map.on('move zoom zoomend resize', updateClip);

function renderDonut() {
  if (!data || !data.periods[chartPeriod.value]) return;
  const t = words[language];
  if (donut) donut.destroy();
  donut = new Chart(byId('donut'), {
    type: 'doughnut',
    data: { labels: t.classes, datasets: [{ data: data.periods[chartPeriod.value].area_km2,
      backgroundColor: data.colors, borderColor: '#172438' }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#e5edf7' } } } }
  });
}
function renderTrend() {
  const t = words[language], keys = Object.keys(data.periods);
  if (trend) trend.destroy();
  trend = new Chart(byId('trend'), {
    type: 'line',
    data: { labels: keys, datasets: t.classes.map((label, i) => ({
      label, data: keys.map(k => data.periods[k].area_km2[i]), borderColor: data.colors[i],
      backgroundColor: data.colors[i], borderDash: i === 2 ? [6, 4] : [], tension: 0.15
    })) },
    options: { responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#e5edf7' } } },
      scales: { y: { beginAtZero: true, title: { display: true, text: 'km²', color: '#a8b8cc' },
        ticks: { color: '#a8b8cc' }, grid: { color: '#304158' } }, x: { ticks: { color: '#a8b8cc' } } } }
  });
}
function refreshV3() {
  const t = words[language];
  byId('method-flow').innerHTML = t.flow.map((step, i) =>
    '<article><h3>' + step + '</h3><p>' + t.flowText[i] + '</p></article>').join('');
  if (!data) return;
  const keys = Object.keys(data.periods);
  for (const select of [chartPeriod, before, after]) {
    const selected = select.value;
    select.replaceChildren(...keys.map(k => new Option(k, k)));
    select.value = keys.includes(selected) ? selected : keys[select === after ? 1 : 0];
  }
  renderDonut(); renderTrend();
  if (compare.checked) updateSwipe();
}
chartPeriod.onchange = renderDonut;
view.addEventListener('change', () => {
  if (data && data.periods[view.value]) { chartPeriod.value = view.value; renderDonut(); }
});

function downloadCsv(name, rows) {
  const csv = rows.map(row => row.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
byId('areas-csv').onclick = () => {
  if (!data) return;
  downloadCsv('areas.csv', [['period', 'class', 'area_km2'],
    ...Object.entries(data.periods).flatMap(([p, item]) => item.area_km2.map((v, i) => [p, data.classes[i], v]))]);
};
byId('transitions-csv').onclick = () => {
  if (!data) return;
  downloadCsv('transitions.csv', [['periods', 'from', 'to', 'area_km2'],
    ...Object.entries(data.changes).flatMap(([p, item]) => item.matrix_km2.flatMap((row, i) =>
      row.map((v, j) => [p, data.classes[i], data.classes[j], v])))]);
};

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-count]').forEach(el => {
  const value = +el.dataset.count, decimals = +(el.dataset.decimals || 0);
  const format = n => n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  if (reducedMotion) { el.textContent = format(value); return; }
  const start = performance.now();
  function tick(now) {
    const progress = Math.min(1, (now - start) / 650);
    el.textContent = format(value * (1 - Math.pow(1 - progress, 3)));
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
});
refreshV3();
