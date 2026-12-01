// 0.6.3: abertura (vão sem esquadria, furo na laje), tipos com camadas e pranchas-modelo
import { Modelo, novoDocumento, migrar } from '../js/model.js';
import { construirTudo, quantitativos } from '../js/geom.js';
import { exportarIFC } from '../js/ifc.js';
import { exportarCaderno, mestreDe } from '../js/pranchas.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const vol = (s) => { const p = s.pos; let v = 0; for (let i = 0; i < p.length; i += 9) { const a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], c = [p[i + 6], p[i + 7], p[i + 8]];
  v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return v; };

const m = new Modelo(novoDocumento());
const ids = {};
m.operar('t', (d) => {
  ids.w = m.criarParede(d, [0, 0], [6, 0], { type: 'ALV-14' });
  ids.vao = m.criarAbertura(d, ids.w, 'V-150', 3);
  ids.jan = m.criarAbertura(d, ids.w, 'J-60', 5);
  ids.laje = m.criarLaje(d, [[0, 0], [8, 0], [8, 6], [0, 6]], { type: 'LJ-12' });
  m.furarLaje(d, ids.laje, [[2, 2], [3.2, 2], [3.2, 4.8], [2, 4.8]]);
  m.furarLaje(d, ids.laje, [[6, 1], [6.4, 1], [6.4, 1.4], [6, 1.4]]);
});
const g = construirTudo(m);
ok(ids.vao.startsWith('VAO-'), 'o vão ganha o prefixo VAO');
const gw = g.get(ids.w);
ok(gw.aberturas.length === 2 && perto(gw.aberturas.find((a) => a.o.id === ids.vao).s1 - gw.aberturas.find((a) => a.o.id === ids.vao).s0, 1.5), 'a parede abre o vão de 1,50');
const furo = 1.2 * 2.8 + 0.4 * 0.4;
ok(perto(g.get(ids.laje).area, 48 - furo) && g.get(ids.laje).furos === 2, `laje com dois furos: ${(48 - furo).toFixed(2)} m² líquidos`);
ok(perto(vol(g.get(ids.laje).solid), (48 - furo) * 0.12, 1e-6), 'o sólido da laje furada é fechado e tem o volume certo');
ok(g.get(ids.laje).plan.length === 2 * 6, 'planta: contorno e X de vazio em cada furo');
const q = quantitativos(m, g).find((l) => l.id === ids.laje);
ok(perto(q.area, 48 - furo), 'quantitativos descontam os furos');
for (const esq of ['IFC2X3', 'IFC4']) {
  const t = exportarIFC(m, g, { esquema: esq, data: new Date('2026-11-30T12:00:00Z') });
  const es = t.split('\n');
  const conta = (n) => es.filter((l) => l.includes('=' + n + '(')).length;
  ok(conta('IFCOPENINGELEMENT') === 2 && conta('IFCRELFILLSELEMENT') === 1 && conta('IFCWINDOW') === 1 && conta('IFCDOOR') === 0, `${esq}: o vão abre a parede sem porta nem janela`);
  ok(conta('IFCARBITRARYPROFILEDEFWITHVOIDS') === 1, `${esq}: laje com o perfil vazado`);
}

// tipos: a espessura da parede é a soma das camadas
m.operar('camadas', (d) => { const t = d.wallTypes.find((x) => x.id === 'ALV-14'); t.layers.push(['Reboco', 0.03]); t.thickness = t.layers.reduce((s, c) => s + c[1], 0); });
ok(perto(construirTudo(m).get(ids.w).t, 0.17), 'mais uma camada de 3 cm: a parede passa a 17 cm');

// mestres
const v = novoDocumento(); delete v.masters; v.openingTypes = v.openingTypes.slice(0, 7);
const mg = migrar(v);
ok(mg.masters.length === 4 && mg.openingTypes.some((t) => t.kind === 'vao'), 'arquivos antigos ganham as pranchas-modelo e os tipos de vão');
m.operar('mestre', (d) => {
  const ms = d.masters.find((x) => x.id === 'MS-A3'); ms.escritorio = 'Atelier Camilo'; ms.responsavel = 'Leonardo Camilo'; ms.registro = 'CAU A000000-0'; ms.proprietario = 'Família Silva';
  d.sheets.push({ id: 'F1', numero: 'A01', nome: 'Planta', formato: 'A3', vistas: [{ id: 'v1', tipo: 'planta', ref: 'N0', escala: 50, x: 150, y: 150 }] });
  d.sheets.push({ id: 'F2', numero: 'A02', nome: 'Detalhe', formato: 'A4V', mestre: 'MS-A4V', vistas: [] });
});
ok(mestreDe(m, m.doc.sheets[0]).id === 'MS-A3' && mestreDe(m, m.doc.sheets[1]).id === 'MS-A4V', 'a prancha usa o mestre escolhido, ou o do formato');
const pdf = exportarCaderno(m, construirTudo(m), m.doc.sheets, new Map());
const txt = Array.from(pdf.bytes, (b) => String.fromCharCode(b)).join('');
ok(txt.includes('(ATELIER CAMILO)') && txt.includes('(Leonardo Camilo \\267 CAU A000000-0)') && txt.includes('Fam\\355lia Silva'), 'o carimbo traz o escritório, o responsável com o registro e o proprietário');
ok(txt.includes('/MediaBox [0 0 595.28 841.89]'), 'A4 vertical: 210 × 297 mm');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
