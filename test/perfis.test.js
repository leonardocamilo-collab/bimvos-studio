// 0.12: perfis (aço brasileiro, concreto, ordens clássicas) e a edição da parede por dentro
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { FAMILIAS, perfilPorId, secaoPerfil, areaSecao, miniaturaPerfil } from '../js/perfis.js';
import { tipoDoPerfil } from '../js/ui/bibliotecaPerfis.js';
import { classificarFace, empurrarFace, retanguloNaFace, direcaoAlvo, quadroParede } from '../js/edicaoParede.js';
import { exportarIFC } from '../js/ifc.js';
import { exportarDXF } from '../js/dxf.js';
import { exportarPDF } from '../js/pdf.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const vol = (s) => { let v = 0; const P = s.pos; for (let i = 0; i < P.length; i += 9) { const a = [P[i], P[i + 1], P[i + 2]], b = [P[i + 3], P[i + 4], P[i + 5]], c = [P[i + 6], P[i + 7], P[i + 8]]; v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return v; };

// ---------- catálogo ----------
const W = FAMILIAS.find((f) => f.id === 'W');
ok(W.itens.length === 88 && W.itens.some((x) => x.nome === 'W 200 x 15,0' && x.d === 200 && x.bf === 100), `W e HP Gerdau: ${W.itens.length} bitolas (W 200 x 15: d 200, bf 100)`);
ok(FAMILIAS.every((f) => f.itens.every((x) => secaoPerfil(perfilPorId(x.id)))), `todas as ${FAMILIAS.reduce((s, f) => s + f.itens.length, 0)} seções se desenham`);
const w200 = perfilPorId(W.itens.find((x) => x.nome === 'W 200 x 15,0').id);
ok(perto(areaSecao(secaoPerfil(w200)) * 7850, 15, 0.8), `W 200 x 15: área da seção dá ${(areaSecao(secaoPerfil(w200)) * 7850).toFixed(1)} kg/m (sem os raios de concordância)`);
const tubo = perfilPorId('TQ-100-4.75'), st = secaoPerfil(tubo);
ok(st.furo && perto(areaSecao(st), 0.1 * 0.1 - 0.0905 * 0.0905, 1e-9), 'tubo quadrado: seção com o furo');
ok(miniaturaPerfil(w200).startsWith('<svg') && miniaturaPerfil(perfilPorId('ORD-COR')).includes('path'), 'miniaturas do perfil e da coluna');

// ---------- pilares e vigas ----------
const m = new Modelo(novoDocumento());
let ids = {};
m.operar('t', (d) => {
  const tp = tipoDoPerfil(m, d, w200.id, 'pilar'), tv = tipoDoPerfil(m, d, w200.id, 'viga'), tt = tipoDoPerfil(m, d, 'TC-168.3-7.11', 'pilar'), tc = tipoDoPerfil(m, d, 'ORD-COR', 'pilar', 0.5), td = tipoDoPerfil(m, d, 'ORD-DOR', 'pilar', 0.45);
  ids = { pw: m.criarPilar(d, [0, 0], { type: tp }), vw: m.criarViga(d, [0, 0], [6, 0], { type: tv }), pt: m.criarPilar(d, [3, 3], { type: tt }), pc: m.criarPilar(d, [6, 3], { type: tc }), pd: m.criarPilar(d, [9, 3], { type: td }) };
  ok(tipoDoPerfil(m, d, w200.id, 'pilar') === tp && d.columnTypes.filter((x) => x.perfil === w200.id).length === 1, 'o mesmo perfil reaproveita o tipo');
  ok(d.materials.some((x) => x.id === 'M-ACOE' && x.name === 'Aço estrutural'), 'material "Aço estrutural" criado com o perfil de aço');
});
const g = construirTudo(m);
const gp = g.get(ids.pw), gv = g.get(ids.vw), gt = g.get(ids.pt), gc = g.get(ids.pc), gd = g.get(ids.pd);
ok(perto(vol(gp.solid), gp.volume, 1e-6) && perto(gp.massa, 15 * gp.H, 1e-6), `pilar W 200 x 15: malha fechada (volume ${gp.volume.toFixed(4)} m³) e massa ${gp.massa.toFixed(1)} kg`);
ok(perto(vol(gv.solid), gv.volume, 1e-6) && perto(gv.z1 - gv.z0, 0.2, 1e-9) && perto(gv.L, 6), 'viga W 200: a seção corre ao longo do eixo, com 20 cm de altura e o topo no nível');
ok(gt.furos?.length === 1 && perto(vol(gt.solid), gt.volume, 1e-6), 'pilar tubular: furo em planta e malha com o vazio');
ok(gc.ordem === 'corintia' && vol(gc.solid) > 0 && gc.plan.length === 8 && gc.contorno.length === 144, 'coluna coríntia: malha fechada, plinto e ábaco em projeção, fuste com 24 caneluras em planta');
ok(gd.ordem === 'dorica' && gd.plan.length === 4, 'coluna dórica (grega): sem base, ábaco em projeção');
const ifc = exportarIFC(m, g, { esquema: 'IFC4' });
const txt = typeof ifc === 'string' ? ifc : ifc.texto || new TextDecoder().decode(ifc.bytes || ifc);
ok(txt.includes("IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,'W 200 x 15,0'") && txt.includes('IFCARBITRARYPROFILEDEFWITHVOIDS') && txt.includes('IFCFACETEDBREP') && txt.includes("'BIMVOS_Perfil'") && txt.includes('NetWeight'), 'IFC: perfil nomeado, tubo com vazio, coluna clássica em brep, pset do perfil e massa');
const dx = exportarDXF(m, g, { niveis: [m.doc.levels[0].id] }).texto;
ok((dx.match(/\nPOLYLINE\n8\nS-PILAR/g) || []).length >= 5, 'DXF: os pilares de perfil em polilinha, o tubo com o contorno do furo');
const pdf = Array.from(exportarPDF(m, g, { niveis: [m.doc.levels[0].id], formato: 'A3' }).bytes, (b) => String.fromCharCode(b)).join('');
ok(pdf.length > 3000, 'PDF da planta com perfis');

// ---------- parede por dentro ----------
const m2 = new Modelo(novoDocumento());
let wid; m2.operar('p', (d) => { wid = m2.criarParede(d, [0, 0], [5, 0]); });
let g2 = construirTudo(m2).get(wid);
const v0 = vol(g2.solid), Q = quadroParede(m2, m2.el(wid));
// clique na face esquerda (+N) no meio
const pEsq = Q.mundo(2.5, Q.t / 2, 1.2), N3 = [Q.N[0], Q.N[1], 0];
let c = classificarFace(m2, m2.el(wid), pEsq, N3);
ok(c.tipo === 'lado' && c.lado === 'esq' && !c.relevo, 'clique na face lateral sem retângulo: a face inteira');
m2.operar('ret', (d) => { retanguloNaFace(m2, d, wid, 'esq', 1, 0.5, 2, 1.5); });
c = classificarFace(m2, m2.el(wid), Q.mundo(1.5, Q.t / 2, 1), N3);
ok(c.tipo === 'lado' && c.relevo === 'R1', 'clique dentro do retângulo desenhado: pega o retângulo');
m2.operar('nicho', (d) => { empurrarFace(m2, d, wid, c, -0.06); });
g2 = construirTudo(m2).get(wid);
ok(perto(vol(g2.solid), v0 - 1 * 1 * 0.06, 1e-6), 'empurrar 6 cm para dentro: nicho de 1 × 1 m (volume confere)');
const cPil = { tipo: 'lado', lado: 'dir', relevo: null };
m2.operar('ret2', (d) => { retanguloNaFace(m2, d, wid, 'dir', 3, 0, 3.3, Q.H); });
m2.operar('pil', (d) => { empurrarFace(m2, d, wid, { ...cPil, relevo: 'R2' }, 0.15); });
g2 = construirTudo(m2).get(wid);
ok(perto(vol(g2.solid), v0 - 0.06 + 0.3 * Q.H * 0.15, 1e-6), 'puxar 15 cm para fora: pilastra de 30 cm (volume confere)');
ok(g2.contorno.length > 4, `planta: o contorno no plano de corte já mostra o nicho e a pilastra (${g2.contorno.length} pontos)`);
c = classificarFace(m2, m2.el(wid), Q.mundo(3.3, -(Q.t / 2 + 0.07), 1), [Q.u[0], Q.u[1], 0]);
ok(c.tipo === 'borda' && c.relevo === 'R2' && c.borda === 's1', 'a lateral da pilastra é a borda do relevo (alarga a pilastra)');
m2.operar('larg', (d) => { empurrarFace(m2, d, wid, c, 0.1); });
ok(perto(m2.el(wid).relevos.find((r) => r.id === 'R2').s1, 3.4), 'alargar a pilastra em 10 cm');
ok(classificarFace(m2, m2.el(wid), Q.mundo(2, 0, Q.H), [0, 0, 1]).tipo === 'topo', 'topo: altura');
const cb = classificarFace(m2, m2.el(wid), Q.mundo(5, 0, 1), [Q.u[0], Q.u[1], 0]);
ok(cb.tipo === 'ponta' && cb.ponta === 'b' && direcaoAlvo(m2, m2.el(wid), cb)[0] > 0.99, 'ponta b: comprimento, para a frente');
m2.operar('alt', (d) => { empurrarFace(m2, d, wid, { tipo: 'topo' }, 0.3); });
ok(perto(m2.alturaParede(m2.el(wid)), Q.H + 0.3), 'puxar o topo: +30 cm de altura');
m2.operar('pa', (d) => { d.elements.ABX = { id: 'ABX', cls: 'opening', wall: wid, type: d.openingTypes[0].id, s: 4 }; });
m2.operar('ca', (d) => { empurrarFace(m2, d, wid, { tipo: 'ponta', ponta: 'a' }, 0.5); });
const wf = m2.el(wid);
ok(perto(wf.a[0], -0.5) && perto(wf.relevos[0].s0, 1.5) && perto(m2.el('ABX').s, 4.5), 'puxar a ponta a: a parede cresce para trás e o nicho, a pilastra e a porta ficam no lugar');
m2.operar('esp', (d) => { empurrarFace(m2, d, wid, { tipo: 'lado', lado: 'esq', relevo: null }, 0.03); });
ok(m2.el(wid).relevos.some((r) => r.inteira && perto(r.d, 0.03)), 'face inteira puxada 3 cm (revestimento)');
m2.operar('esp0', (d) => { const r = d.elements[wid].relevos.find((x) => x.inteira); empurrarFace(m2, d, wid, { tipo: 'lado', lado: 'esq', relevo: r.id }, -0.03); });
ok(!m2.el(wid).relevos.some((r) => r.inteira), 'voltar a face ao plano apaga o relevo da face inteira');
m2.operar('fundo', (d) => { empurrarFace(m2, d, wid, { tipo: 'lado', lado: 'esq', relevo: 'R1' }, -1); });
ok(m2.el(wid).relevos.find((r) => r.id === 'R1').d > -Q.t, 'o nicho não atravessa a parede');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
