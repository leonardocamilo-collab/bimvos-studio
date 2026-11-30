import { Modelo, dentroPoligono } from '../js/model.js';
import { construirTudo, quantitativos } from '../js/geom.js';
import { detectarAmbiente, pontoRotulo, areaPoligono } from '../js/ambientes.js';
import { exportarIFC } from '../js/ifc.js';
import { exportarPDF } from '../js/pdf.js';
import { casaExemplo } from '../js/exemplo.js';
import { girar, copiar } from '../js/edicao.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-3) => Math.abs(a - b) < t;

// ---- ambiente por clique na casa de exemplo ----
const m = new Modelo(casaExemplo());
let g = construirTudo(m);
const obs = m.paredes('N0').map((w) => g.get(w.id).contorno);
const ESPERADO = [['Cozinha', [7.5, 2], 4.235 * 4.035], ['Banho', [6.5, 6], 2.16 * 3.135], ['Quarto 2', [9, 6], 1.935 * 3.135]];
for (const [nome, p, area] of ESPERADO) {
  const r = detectarAmbiente(obs, p, obs.flat());
  ok(r && perto(r.area, area, 1e-3) && r.pts.length === 4, `${nome}: ${r ? r.area.toFixed(3) : '—'} m² (esperado ${area.toFixed(3)})`);
}
const salaQ = detectarAmbiente(obs, [2, 1.5], obs.flat());
ok(salaQ && salaQ.pts.length === 8 && perto(salaQ.area, 5.435 * 7.31 - 3.105 * 0.14, 1e-3), `sala + quarto em L em volta da meia-parede: ${salaQ.area.toFixed(3)} m²`);
ok(detectarAmbiente(obs, [11, 3], obs.flat()) === null, 'fora da casa: nenhum ambiente');
// sala com uma porta aberta continua fechada (o vão não vaza)
ok(m.elementos.some((e) => e.cls === 'opening'), 'a casa tem portas, e mesmo assim os ambientes fecham');
// sala girada 30°, com pilar solto no meio (furo descontado)
const a = Math.PI / 6, R = (q) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(R);
const ws = [box(-0.1, -0.1, 5.1, 0.1), box(4.9, -0.1, 5.1, 4.1), box(-0.1, 3.9, 5.1, 4.1), box(-0.1, -0.1, 0.1, 4.1), box(2, 2, 2.3, 2.3)];
const rg = detectarAmbiente(ws, R([1, 1]), []);
ok(rg && perto(rg.area, 4.8 * 3.8 - 0.09, 0.01), `sala girada 30° com pilar no meio: ${rg ? rg.area.toFixed(3) : '—'} m² (pilar descontado)`);
const L = [[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4]], pr = pontoRotulo(L);
ok(dentroPoligono(pr, L), `rótulo de um ambiente em L fica dentro dele (${pr.map((v) => v.toFixed(2))})`);

// ---- pilar, viga e ambientes no modelo ----
const ids = m.operar('estrutura', (d) => ({
  p1: m.criarPilar(d, [0, 0], { type: 'PIL-20x20', level: 'N0' }),
  p2: m.criarPilar(d, [10, 0], { type: 'PIL-D30', level: 'N0' }),
  v: m.criarViga(d, [0, 0], [10, 0], { type: 'VIG-14x40', level: 'N0' }),
  z: m.criarAmbiente(d, detectarAmbiente(obs, [7.5, 2], obs.flat()).pts, { level: 'N0', name: 'Cozinha', cat: 'servico' }),
}));
g = construirTudo(m);
ok(perto(g.get(ids.p1).H, 3) && perto(g.get(ids.p1).volume, 0.12, 1e-6), 'pilar 20 × 20 vai do térreo ao nível de cima (3,00 m, 0,12 m³)');
ok(perto(g.get(ids.p2).volume, Math.PI * 0.15 * 0.15 * 3, 0.01), 'pilar circular Ø 30');
ok(perto(g.get(ids.v).z1, 3) && perto(g.get(ids.v).z0, 2.6) && perto(g.get(ids.v).volume, 10 * 0.14 * 0.4, 1e-6), 'viga 14 × 40: topo no nível de cima, fundo a 2,60 m');
ok(perto(g.get(ids.z).area, 4.235 * 4.035, 1e-3) && m.el(ids.z).number === '01', 'ambiente com número automático e área útil');
const q = quantitativos(m, g);
ok(q.some((l) => l.cls === 'zone' && l.tipo === 'Cozinha') && q.filter((l) => l.cls === 'column').length === 2, 'quadro de áreas e estrutura nos quantitativos');
m.operar('girar', (d) => girar(d, [ids.p1, ids.v, ids.z], [0, 0], Math.PI / 2));
ok(perto(m.el(ids.v).b[1], 10) && perto(m.el(ids.p1).rot, 90), 'girar leva pilar, viga e ambiente');
m.undo();
const c = m.operar('copiar', (d) => copiar(m, d, [ids.p1], (p) => [p[0] + 5, p[1]]));
ok(m.el(c[0]).cls === 'column' && perto(m.el(c[0]).p[0], 5), 'copiar pilar');

// ---- IFC nos três esquemas ----
const nargs = (l) => { const s = l.slice(l.indexOf('(') + 1, l.lastIndexOf(')')); let n = 1, p = 0, qq = false;
  for (const ch of s) { if (ch === "'") qq = !qq; else if (!qq && ch === '(') p++; else if (!qq && ch === ')') p--; else if (!qq && p === 0 && ch === ',') n++; } return n; };
const AR = { IFC2X3: { IFCCOLUMN: 8, IFCBEAM: 8, IFCSPACE: 11 }, IFC4: { IFCCOLUMN: 9, IFCBEAM: 9, IFCSPACE: 11 }, IFC4X3: { IFCCOLUMN: 9, IFCBEAM: 9, IFCSPACE: 11 } };
g = construirTudo(m);
for (const esq of Object.keys(AR)) {
  const t = exportarIFC(m, g, { esquema: esq });
  const ls = t.split('\n').filter((l) => /^#\d+=/.test(l));
  const idsE = new Set(ls.map((l) => l.match(/^#(\d+)/)[1]));
  const refs = [...t.matchAll(/#(\d+)(?![=\d])/g)].every((r) => idsE.has(r[1]));
  const errs = ls.filter((l) => { const n = l.match(/^#\d+=(\w+)\(/)[1]; return AR[esq][n] && nargs(l) !== AR[esq][n]; });
  const conta = (n) => ls.filter((l) => l.includes('=' + n + '(')).length;
  ok(refs && !errs.length && conta('IFCCOLUMN') === 3 && conta('IFCBEAM') === 1 && conta('IFCSPACE') === 1 && t.includes('NetFloorArea'), `${esq}: 3 pilares, 1 viga, 1 ambiente com área (atributos certos)`);
}
const pdf = exportarPDF(m, g, { formato: 'A3', niveis: ['N0'] });
const txt = Array.from(pdf.bytes, (b) => String.fromCharCode(b)).join('');
ok(txt.includes('(COZINHA)') && txt.includes('[1.2 0.8] 0 d'), 'prancha com o nome do ambiente e a viga tracejada');
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
