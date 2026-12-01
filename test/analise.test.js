// 0.11: análise solar (céu cumulativo + BVH), corte vetorial com linhas ocultas, DXF com cotas, blocos e poché
import { Modelo } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { casaExemplo } from '../js/exemplo.js';
import { lerEPW, ceuClaro, ceuCumulativo, tregenza, construirBVH, raioBate, amostrar, calcular, resumir, rosaDosVentos, cartaSolar, potencialFV, PERIODOS } from '../js/analiseSolar.js';
import { corteVetorial, caixaModelo, encadear } from '../js/corteVetorial.js';
import { exportarDXF } from '../js/dxf.js';
import { exportarPDF } from '../js/pdf.js';
import { cotasAltura } from '../js/documentar.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const loc = { lat: -23.3, lon: -51.17, tz: -3 };

// ---------- solar ----------
const T = tregenza();
ok(T.length === 145 && Math.abs(T.reduce((s, p) => s + p.ang, 0) - 2 * Math.PI) < 1e-9, 'Tregenza: 145 trechos que somam o hemisfério (2π sr)');
const cl = ceuClaro(loc), ceu = ceuCumulativo(cl, 0);
let h = 0; for (const p of ceu.trechos) h += p.E * Math.max(0, p.d[2]);
ok(Math.abs(h - ceu.ghi) / ceu.ghi < 0.01, `céu cumulativo: a face horizontal livre recebe a global horizontal (${(h / 1000).toFixed(0)} de ${(ceu.ghi / 1000).toFixed(0)} kWh/m²)`);
const chao = { pos: new Float32Array([0, 0, 0, 10, 0, 0, 10, 10, 0, 0, 0, 0, 10, 10, 0, 0, 10, 0]) };
const am = amostrar([{ id: 'p', malha: chao }], 1);
ok(am.n === 450 && Math.abs(am.area.reduce((a, b) => a + b, 0) - 100) < 1e-3, 'amostras: 450 triângulos (o lado maior em passos de 1 m) cobrindo os 100 m²');
const livre = await calcular(am, ceu, construirBVH(new Float32Array(0)));
const parede = [], q = (a, b, c, d) => parede.push(...a, ...b, ...c, ...a, ...c, ...d);
q([-5, 10.5, 0], [15, 10.5, 0], [15, 10.5, 20], [-5, 10.5, 20]); // muro alto ao norte (hemisfério sul: o sol passa pelo norte)
const bvh = construirBVH(new Float32Array(parede));
ok(raioBate(bvh, [5, 5, 1], [0, 1, 0]) && !raioBate(bvh, [5, 5, 1], [0, -1, 0]), 'BVH: o raio para o norte bate no muro; para o sul, não');
const somb = await calcular(am, ceu, bvh);
ok(somb.rad[0] < livre.rad[0] * 0.95 && somb.horas[0] < livre.horas[0], `o muro ao norte tira sol do pátio (${somb.rad[0].toFixed(0)} < ${livre.rad[0].toFixed(0)} kWh/m²)`);
const inv = ceuCumulativo(cl, 0, PERIODOS.inverno), ver = ceuCumulativo(cl, 0, PERIODOS.verao);
ok(inv.ghi < ver.ghi, 'inverno recebe menos que o verão em Londrina');
const r = resumir(am, livre.rad, 0, livre.ceuVisto);
ok(r.porDono.get('p').areaTopo > 99 && r.porOrientacao.length === 0, 'resumo: face voltada para cima conta como topo, sem orientação de fachada');
ok(Math.abs(potencialFV(1800, 100) - 1800 * 100 * 0.7 * 0.21 * 0.8) < 1e-6, 'potencial fotovoltaico');
ok(cartaSolar(loc).includes('polyline') && cartaSolar(loc).includes('>jun<'), 'carta solar com as trajetórias e os solstícios');

// EPW sintético (formato do EnergyPlus)
const dias = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], L = ['LOCATION,Londrina,PR,BRA,TESTE,838240,-23.33,-51.13,-3.0,569.0', 'DESIGN CONDITIONS,0', 'TYPICAL/EXTREME PERIODS,0', 'GROUND TEMPERATURES,0', 'HOLIDAYS/DAYLIGHT SAVINGS,No,0,0,0', 'COMMENTS 1,x', 'COMMENTS 2,x', 'DATA PERIODS,1,1,Data,Sunday, 1/ 1,12/31'];
for (let m = 1; m <= 12; m++) for (let d = 1; d <= dias[m - 1]; d++) for (let hh = 1; hh <= 24; hh++) { const s = Math.max(0, Math.sin(((hh - 6.5) / 12) * Math.PI)); L.push(`2010,${m},${d},${hh},60,X,22.0,15.0,70,94000,0,0,350,${Math.round(600 * s * s + 100 * s)},${Math.round(600 * s)},${Math.round(100 * s)},0,0,0,0,${hh % 3 ? 90 : 135},${(hh % 5) + 0.6},5,5,10,9999,9,999999999,20,0.1,0,88,0.2,0,1`); }
const epw = lerEPW(L.join('\n'));
ok(epw.horas.length === 8760 && epw.local.cidade === 'Londrina' && epw.local.lat === -23.33, 'EPW: 8760 horas, cidade e latitude');
const rosa = rosaDosVentos(epw);
ok(rosa.predominante === 'L' && rosa.svg.includes('<path'), `rosa dos ventos: predominante ${rosa.predominante}`);
let erro = ''; try { lerEPW('abc'); } catch (e) { erro = e.message; }
ok(/EPW/.test(erro), 'arquivo que não é EPW: mensagem clara');

// ---------- corte vetorial ----------
const m = new Modelo(casaExemplo());
let g = construirTudo(m);
const cx = caixaModelo(g), ym = (cx[0][1] + cx[1][1]) / 2 + 0.3;
m.operar('c', (d) => {
  d.elements.SECT = { id: 'SECT', cls: 'section', kind: 'corte', name: 'Corte AA', level: d.levels[0].id, a: [cx[0][0] - 1, ym], b: [cx[1][0] + 1, ym] };
  const w = Object.values(d.elements).find((e) => e.cls === 'wall');
  d.elements.DIMT = { id: 'DIMT', cls: 'dim', level: w.level, a: w.a, b: w.b, off: -0.8 };
});
g = construirTudo(m);
const V = corteVetorial(m, g, m.el('SECT'), cx);
ok(V.cortes.some((c) => c.cls === 'wall') && V.cortes.every((c) => c.laços.every((l) => l.length >= 3)), `corte: ${V.cortes.length} elementos cortados em laços fechados`);
ok(V.linhas.length > 50, `corte: ${V.linhas.length} linhas em vista`);
const fach = corteVetorial(m, g, { id: 'F', kind: 'fachada', a: [cx[1][0] + 2, cx[0][1] - 2], b: [cx[0][0] - 2, cx[0][1] - 2], name: 'F' }, cx);
ok(fach.cortes.length === 0 && fach.linhas.length > 20, 'fachada: nada cortado, só linhas em vista');
// linha oculta: uma caixa atrás de um muro não aparece
{
  const caixa2 = [[0, 0, 0], [10, 10, 3]];
  const mm = { elementos: [{ id: 'm', cls: 'wall' }, { id: 'b', cls: 'object' }], visivel: () => true, niveisOrdenados: () => [] };
  const prisma = (x0, y0, x1, y1, z1) => { const P = [], E = []; const v = [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    for (const [a, b, c, d] of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [0, 3, 2, 1]]) P.push(...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[d]);
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) E.push(...v[a], ...v[b]);
    return { solid: { pos: new Float32Array(P), edges: new Float32Array(E) } }; };
  const gg = new Map([['m', prisma(0, 2, 10, 2.2, 3)], ['b', prisma(4, 6, 5, 7, 1)]]);
  const F = corteVetorial(mm, gg, { kind: 'fachada', a: [10, 0], b: [0, 0] }, caixa2);
  ok(F.linhas.every((l) => l.id === 'm'), 'linhas ocultas: o objeto atrás do muro some da fachada');
}
ok(encadear([[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0, 0]]])[0].length === 3, 'encadear segmentos num laço');

// ---------- DXF ----------
m.operar('mv', (d) => { d.project.repr.mvo = 'MV-EST'; });
const dx = exportarDXF(m, g, { niveis: [m.doc.levels[0].id], secoes: [m.el('SECT')], caixa: cx });
const lin = dx.texto.split('\n'); if (lin[lin.length - 1] === '') lin.pop();
ok(lin.length % 2 === 0 && lin.every((l, i) => i % 2 || /^\s*-?\d+$/.test(l)), 'DXF bem formado: pares de código e valor');
ok(dx.desenhos === 2 && dx.blocos > 3 && /\nINSERT\n/.test(dx.texto), `DXF: planta e corte, ${dx.blocos} blocos de mobiliário (INSERT)`);
ok(/\nDIMENSION\n8\nA-COTA\n2\n\*D1\n/.test(dx.texto) && /\nBLOCK\n8\n0\n2\n\*D1\n70\n1\n/.test(dx.texto) && dx.texto.includes('DIMSTYLE'), 'DXF: cota DIMENSION com o bloco anônimo *D1 e o estilo');
ok(/\nSOLID\n8\nA-PAREDE[^\n]*-POCHE\n/.test(dx.texto), 'DXF: com a vista "Estudo", poché em SOLID');
ok(dx.texto.includes('\\U+00C9') || dx.texto.includes('PLANTA T\\U+00C9RREO'), 'DXF: acentos como \\U+00C9');
// cada BLOCK fecha com ENDBLK, cada POLYLINE com SEQEND
ok((dx.texto.match(/\nBLOCK\n/g) || []).length === (dx.texto.match(/\nENDBLK\n/g) || []).length && (dx.texto.match(/\nPOLYLINE\n/g) || []).length === (dx.texto.match(/\nSEQEND\n/g) || []).length, 'DXF: blocos e polilinhas fechados');

// ---------- PDF com corte vetorial ----------
const img = { nome: 'Corte AA', vetor: V, larguraM: V.quadro.s1 - V.quadro.s0, alturaM: V.quadro.z1 - V.quadro.z0, escala: 50, z0: V.quadro.z0, s0: V.quadro.s0, alturas: cotasAltura(m, g, m.el('SECT')), niveis: [] };
const pdf = Array.from(exportarPDF(m, g, { niveis: [], cortes: [img], formato: 'A3' }).bytes, (b) => String.fromCharCode(b)).join('');
ok(!pdf.includes('/XObject') && pdf.includes(' h f') && pdf.includes(' h S') && pdf.includes('(CORTE AA)'), 'PDF: corte vetorial (sem imagem), com poché e título');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
