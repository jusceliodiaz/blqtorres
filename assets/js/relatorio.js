/* O fragmento do link transporta somente IDs do catálogo, sem dados pessoais. */
'use strict';
const chapters = window.RibeirasVisitChapters;
const catalog = window.RIBEIRAS_LOTES;
const lotById = new Map(catalog.lots.map(lot => [lot.id, lot]));
const area = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const number = new Intl.NumberFormat('pt-BR');
const mapImage = new Image();

function parseReport(hash) {
  const match = /^#v1\.([0-9a-f]{1,2})\.([A-Z0-9,]{0,32})$/.exec(hash);
  if (!match) return null;
  const mask = Number.parseInt(match[1], 16);
  const ids = match[2] ? match[2].split(',') : [];
  if (ids.length > 3 || new Set(ids).size !== ids.length || !ids.every(id => lotById.has(id))) return null;
  return {
    points: chapters.flatMap(([, title], index) => mask & (1 << index) ? [{ title, index }] : []),
    lots: ids.map(id => lotById.get(id))
  };
}

function append(parent, tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  parent.append(element);
  return element;
}

function drawLot(canvas, lot) {
  const xs = lot.poly.map(point => point[0]);
  const ys = lot.poly.map(point => point[1]);
  const width = Math.max(180, (Math.max(...xs) - Math.min(...xs)) * 1.55, (Math.max(...ys) - Math.min(...ys)) * 2.5);
  const scale = canvas.width / width;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e5ddc9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2 - lot.c[0] * scale, canvas.height / 2 - lot.c[1] * scale);
  ctx.scale(scale, scale);
  ctx.drawImage(mapImage, 0, 0, catalog.img.w, catalog.img.h);
  ctx.beginPath();
  lot.poly.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = '#f2eee366';
  ctx.strokeStyle = '#fff8db';
  ctx.lineWidth = 3 / scale;
  ctx.fill();
  ctx.stroke();
  canvas.hidden = false;
}

function renderLot(parent, lot) {
  const card = append(parent, 'article');
  append(card, 'h3', 'Lote ' + lot.id);
  const canvas = append(card, 'canvas');
  canvas.width = 480;
  canvas.height = 300;
  canvas.hidden = true;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Localização do lote ' + lot.id + ' na implantação');
  if (mapImage.naturalWidth) drawLot(canvas, lot);
  else mapImage.addEventListener('load', () => drawLot(canvas, lot), { once: true });

  const details = append(card, 'dl');
  const metres = value => Number.isFinite(value) ? number.format(value) + ' m' : '—';
  const fields = [
    ['Quadra', lot.q],
    ['Área', area.format(lot.area) + ' m²'],
    ['Frente para a água', lot.agua ? 'Sim' : 'Não'],
    ['Junto à mata', lot.mata ? 'Sim' : 'Não'],
    ['Até o Social Club', metres(lot.clube)],
    ['Até o pórtico', metres(lot.portico)]
  ];
  for (const poi of catalog.pois || []) {
    if (poi.id !== 'social' && poi.id !== 'portico' && Number.isFinite(lot.dist?.[poi.id])) {
      fields.push(['Até ' + poi.name, metres(lot.dist[poi.id])]);
    }
  }
  for (const [label, value] of fields) {
    const row = append(details, 'div');
    append(row, 'dt', label);
    append(row, 'dd', value);
  }
  if (lot.imgdiff) append(card, 'p', 'A imagem desta área ainda mostra o desenho anterior.');
}

function renderReport() {
  const report = parseReport(location.hash);
  document.getElementById('report-error').hidden = !!report;
  document.getElementById('report').hidden = !report;
  const points = document.getElementById('points');
  const lots = document.getElementById('lots');
  points.replaceChildren();
  lots.replaceChildren();
  if (!report) return;
  document.getElementById('point-count').textContent = report.points.length
    ? report.points.length + ' de ' + chapters.length + ' pontos'
    : 'Nenhum ponto registrado nesta visita.';
  for (const point of report.points) {
    const row = append(points, 'li');
    append(row, 'b', String(point.index + 1).padStart(2, '0'));
    append(row, 'span', point.title);
  }
  document.getElementById('lot-summary').textContent = report.lots.length
    ? report.lots.map(lot => 'Lote ' + lot.id).join(' · ')
    : 'Nenhum lote comparado nesta visita.';
  document.getElementById('distance-note').hidden = !report.lots.length;
  for (const lot of report.lots) renderLot(lots, lot);
  if (report.lots.length && !mapImage.getAttribute('src')) mapImage.src = 'assets/img/lotes/implantacao.webp';
}

window.addEventListener('hashchange', renderReport);
renderReport();