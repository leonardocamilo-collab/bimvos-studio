// 0.6.4: vista interna, claraboia, linha guia e escala
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo, caminho } from '../js/geom.js';
import { vistasInternas, segmentosGuia, simboloInterna } from '../js/ferramentasAuxiliares.js';
import { escalar } from '../js/edicao.js';
import { camCorte } from '../js/vistas.js';
import { exportarIFC } from '../js/ifc.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

const m = new Modelo(novoDocumento());
// vista interna: sala de 5 × 4, norte para cima
const vs = vistasInternas(m, [[0, 0], [5, 0], [5, 4], [0, 4]], 'Sala', 'N0', 0);
ok(vs.length === 4 && vs.map((v) => v.name.split('parede ')[1]).join() === 'Norte,Leste,Sul,Oeste', 'quatro elevações interiores, nomeadas pela parede que mostram');
let idI;
m.operar('vi', (d) => { idI = m.criarCorte(d, vs[0].a, vs[0].b, { kind: 'interna', name: vs[0].name }); });
ok(m.el(idI).kind === 'interna' && !m.el(idI).letra?.match(/^[B-Z]/), 'a vista interna é guardada como interna (não vira corte)');
const n0 = camCorte({ ...vs[0], kind: 'interna' });
ok(perto(n0.n[0], 0) && perto(n0.n[1], 1) && n0.cortar && perto(vs[0].a[1], 0.05), 'a da parede Norte corta junto à face Sul e olha para o norte');
ok(perto(vs[0].caixa[1][2], 3) && perto(vs[0].caixa[1][0], 5), 'o quadro da vista é o ambiente, do piso ao nível de cima');
ok(vistasInternas(m, [[0, 0], [5, 0], [5, 4], [0, 4]], 'Sala', 'N0', 90)[0].name.endsWith('Leste'), 'com o norte girado 90° (anti-horário), a mesma parede passa a ser a Leste');
ok(simboloInterna(vs[0].caixa).length === 12, 'símbolo na planta: quadrado e quatro setas');

// claraboias
const ids = {};
m.operar('t', (d) => {
  ids.cob = m.criarCobertura(d, [[0, 0], [10, 0], [10, 8], [0, 8]], { kind: 'duas', slope: 30, lado: 0, beiral: 0.5 });
  ids.laje = m.criarLaje(d, [[20, 0], [26, 0], [26, 5], [20, 5]], { level: 'N1' });
  ids.c1 = m.criarClaraboia(d, [5, 2], { host: ids.cob, w: 0.9, d: 0.9 });
  ids.c2 = m.criarClaraboia(d, [23, 2.5], { host: ids.laje, level: 'N0', w: 1.2, d: 0.6, rot: 90 });
});
const g = construirTudo(m);
const zs = (s) => { const p = s.pos, z = []; for (let i = 2; i < p.length; i += 3) z.push(p[i]); return [Math.min(...z), Math.max(...z)]; };
const [a1, b1] = zs(g.get(ids.c1).solid);
ok(b1 - a1 > 0.3 && a1 > 3.3, `na cobertura, a claraboia segue a água (de ${a1.toFixed(2)} a ${b1.toFixed(2)})`);
ok(perto(g.get(ids.laje).area, 30 - 0.72) && g.get(ids.laje).furos === 1, 'na laje, a claraboia abre o furo (30 − 0,72 m²)');
ok(g.get(ids.c2).glass.pos.length > 0 && perto(g.get(ids.c2).area, 0.72), 'caixilho e vidro, 0,72 m² de luz');
for (const esq of ['IFC2X3', 'IFC4']) {
  const t = exportarIFC(m, g, { esquema: esq, data: new Date('2026-11-30T12:00:00Z') }).split('\n').filter((l) => l.includes('=IFCWINDOW('));
  const nargs = (l) => { const c = l.slice(l.indexOf('(') + 1, l.lastIndexOf(')')); let n = 1, p = 0, q = false; for (const ch of c) { if (ch === "'") q = !q; else if (!q && ch === '(') p++; else if (!q && ch === ')') p--; else if (!q && p === 0 && ch === ',') n++; } return n; };
  ok(t.length === 2 && t.every((l) => nargs(l) === (esq === 'IFC2X3' ? 10 : 13)) && (esq === 'IFC2X3' || t.every((l) => l.includes('.SKYLIGHT.'))), `${esq}: claraboias como IfcWindow${esq === 'IFC2X3' ? '' : ' SKYLIGHT'}`);
}

// linha guia
const sg = segmentosGuia({ a: [0, 0], b: [1, 1] });
ok(sg.length === 240 && perto(Math.hypot(...sg[0][0]), 60), 'a guia é tracejada e se estende 60 m para cada lado');

// escala: casa 6 × 4 com janela no meio, fator 2 a partir da origem
const e = new Modelo(novoDocumento());
let w, j, f;
e.operar('t', (d) => { w = e.criarParede(d, [0, 0], [6, 0]); j = e.criarAbertura(d, w, 'J-120', 3); f = e.criarForma(d, [[10, 0], [12, 0], [12, 2], [10, 2]], { h: 3 }); });
e.operar('escala', (d) => escalar(d, [w, j, f], [0, 0], 2));
ok(perto(caminho(e.el(w)).L, 12) && perto(e.el(j).s, 6), 'escala 2: a parede passa a 12 m e a janela continua no meio');
ok(perto(e.el(f).pts[1][0], 24) && perto(e.el(f).h, 6), 'a forma cresce em planta e na altura');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
