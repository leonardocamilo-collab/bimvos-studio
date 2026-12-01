// 0.13: eixos e travas, esquadrias que abrem, chanfro e relevos no IFC, programação visual com "assar",
// rótulos com linha de chamada e detalhes construtivos
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { casaExemplo } from '../js/exemplo.js';
import { moverVertical } from '../js/edicao.js';
import { chanfrar, empurrarFace, retanguloNaFace } from '../js/edicaoParede.js';
import { exportarIFC } from '../js/ifc.js';
import { TIPOS, novoNo, avaliar, assar, exemplo } from '../js/parametrico.js';
import { compilarExpressao } from '../js/nosMais.js';
import { desenhoAnotacao, linhasRotulo } from '../js/anotacoes.js';
import { novoDetalhe, fundoDetalhe, itensDoComponente, COMPONENTES, desenharDetalhePDF, tamanhoDetalhe } from '../js/detalhes.js';
import { conteudoFolha } from '../js/pranchas.js';
import { caixaModelo } from '../js/corteVetorial.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const vol = (s) => { let v = 0; const P = s.pos; for (let i = 0; i < P.length; i += 9) { const a = [P[i], P[i + 1], P[i + 2]], b = [P[i + 3], P[i + 4], P[i + 5]], c = [P[i + 6], P[i + 7], P[i + 8]]; v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return v; };
const caixa = (P) => { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); } return [mn, mx]; };

// ---------- mover na vertical ----------
{ const m = new Modelo(novoDocumento()); let o, w, s;
  m.operar('a', (d) => { o = m.criarObjeto(d, d.objectTypes[0].id, [1, 1]); w = m.criarParede(d, [0, 0], [3, 0]); s = m.criarLaje(d, [[0, 0], [2, 0], [2, 2], [0, 2]]); });
  let n; m.operar('v', (d) => { n = moverVertical(d, [o, w, s], 0.75); });
  ok(n === 3 && perto(m.el(o).z, 0.75) && perto(m.el(s).offset, 0.75) && perto(m.el(w).base, 0.75), 'eixo azul: objeto, laje e parede (base) sobem 75 cm'); }

// ---------- esquadrias que abrem ----------
const m = new Modelo(novoDocumento());
let w, porta, jan;
m.operar('p', (d) => {
  w = m.criarParede(d, [0, 0], [6, 0]);
  porta = m.criarAbertura(d, w, d.openingTypes.find((t) => t.kind === 'door').id, 1.5);
  jan = m.criarAbertura(d, w, d.openingTypes.find((t) => t.kind === 'window').id, 4);
});
const folha = () => caixa(construirTudo(m).get(w).leaf.pos);
const f0 = folha();
m.operar('ab', (d) => { d.elements[porta].aberta = 1; });
const f1 = folha();
ok(f1[1][1] - f1[0][1] > 0.5 && f0[1][1] - f0[0][1] < 0.1, `porta de giro aberta 100 %: a folha gira 90° (profundidade ${(f1[1][1] - f1[0][1]).toFixed(2)} m)`);
const vid = () => caixa(construirTudo(m).get(w).glass.pos);
const v0 = vid();
m.operar('j', (d) => { d.elements[jan].aberta = 1; });
const v1 = vid();
ok(v1[1][0] - v1[0][0] < v0[1][0] - v0[0][0] - 0.2, 'janela de correr aberta: a folha corre por cima da outra (o vidro ocupa menos largura)');
m.operar('mx', (d) => { d.elements[jan].operacao = 'maximar'; d.elements[jan].aberta = 1; });
const v2x = vid();
ok(v2x[1][1] - v2x[0][1] > 0.3, 'maxim-ar aberta: o vidro sai do plano da parede (projeta para fora)');
m.operar('g', (d) => { delete d.elements[porta].aberta; delete d.elements[jan].aberta; d.project.aberturaGeral = 1; });
ok(folha()[1][1] - folha()[0][1] > 0.5, 'abertura geral do projeto (Vista → Abrir e fechar) vale para as esquadrias sem abertura própria');
m.operar('c', (d) => { d.elements[porta].operacao = 'correr'; });
const fc = folha();
ok(fc[1][1] - fc[0][1] < 0.1, 'porta de correr aberta: a folha anda ao longo da parede, sem girar');
let ifc = exportarIFC(m, construirTudo(m), { esquema: 'IFC4' });
let txt = typeof ifc === 'string' ? ifc : ifc.texto || '';
ok(/IFCDOOR\([^\n]*\.SLIDING_TO_(LEFT|RIGHT)\./.test(txt) && /IFCWINDOW\([^\n]*\.SINGLE_PANEL\./.test(txt), 'IFC: porta de correr como SLIDING, maxim-ar como SINGLE_PANEL');

// ---------- chanfro e relevos no IFC ----------
{ const m2 = new Modelo(novoDocumento()); let w2;
  m2.operar('p', (d) => { w2 = m2.criarParede(d, [0, 0], [5, 0]); });
  const g0 = construirTudo(m2).get(w2), V0 = vol(g0.solid);
  m2.operar('ch', (d) => { chanfrar(m2, d, w2, 'b', 'esq', 0.1); });
  const g1 = construirTudo(m2).get(w2);
  ok(perto(vol(g1.solid), V0 - 0.1 * 0.1 / 2 * g0.H, 1e-6) && g1.contornoBase.length === g0.contornoBase.length + 2, `chanfro de 10 cm na quina: corta o canto a 45° em toda a altura (volume e planta)`);
  m2.operar('r', (d) => { retanguloNaFace(m2, d, w2, 'esq', 1, 0.5, 2, 1.5); retanguloNaFace(m2, d, w2, 'dir', 3, 0, 3.3, g0.H); });
  m2.operar('n', (d) => { empurrarFace(m2, d, w2, { tipo: 'lado', lado: 'esq', relevo: 'R1' }, -0.05); empurrarFace(m2, d, w2, { tipo: 'lado', lado: 'dir', relevo: 'R2' }, 0.1); });
  const g2 = construirTudo(m2);
  const t2 = exportarIFC(m2, g2, { esquema: 'IFC4' }), s2 = typeof t2 === 'string' ? t2 : t2.texto || '';
  ok(s2.includes(".RECESS.") && (s2.match(/IFCRELVOIDSELEMENT/g) || []).length >= 1, 'IFC: o nicho vai como IfcOpeningElement RECESS, ligado à parede');
  const corpo = /IFCSHAPEREPRESENTATION\([^,]+,'Body','SweptSolid',\((#\d+,#\d+)\)\)/.exec(s2);
  ok(!!corpo, 'IFC: a pilastra entra no corpo da parede como mais uma extrusão');
  const vq = +(/IFCQUANTITYVOLUME\('NetVolume',\$,\$,([\d.]+)/.exec(s2)?.[1] || 0), esperado = 5 * g0.H * g0.t - 0.005 * g0.H + 0.3 * g0.H * 0.1 - 1 * 1 * 0.05;
  ok(perto(vq, esperado, 2e-3), `IFC: o volume líquido soma a pilastra e tira o nicho e o chanfro (${vq.toFixed(4)} m³)`);
  ok(s2.includes("'BIMVOS_Parede'"), 'IFC: pset com nichos, saliências e chanfros'); }

// ---------- programação visual ----------
ok(Object.keys(TIPOS).length >= 40 && ['expressao', 'grade', 'circulo', 'bimPilares', 'bimParedes', 'bimMassas'].every((k) => TIPOS[k]), `${Object.keys(TIPOS).length} tipos de nó (matemática, listas, geometria, BIM)`);
ok(perto(compilarExpressao('sin(x)^2 + cos(x)^2')(1.3, 0, 0, 0, 0), 1, 1e-9), 'expressão: sin² + cos² = 1');
let erro = ''; try { compilarExpressao('constructor.constructor("x")()'); } catch (e) { erro = e.message; }
ok(/não permitidos/.test(erro), 'expressão: código perigoso é recusado');
{ const m3 = new Modelo(novoDocumento()); let pid;
  m3.operar('p', (d) => { pid = m3.criarParam(d, exemplo('colunata', { ponto: [0, 0, 0] })); });
  const G1 = m3.el(pid).grafo, { saidas } = avaliar(m3, m3.doc.grafos[G1]);
  ok(saidas.get('pil').g.bim.length === 9, 'colunata: 9 pilares no meio círculo');
  let r; m3.operar('a', (d) => { r = assar(m3, d, pid); });
  ok(r.criados === 9 && m3.elementos.filter((e) => e.cls === 'column' && e.assado?.param === pid).length === 9, 'assar: viram 9 pilares de verdade, ligados ao nó');
  m3.operar('m', (d) => { d.grafos[G1].nos.find((n) => n.id === 'cir').p.n = 5; });
  m3.operar('a2', (d) => { r = assar(m3, d, pid); });
  ok(r.criados === 5 && r.apagados === 9 && m3.elementos.filter((e) => e.cls === 'column').length === 5, 'assar de novo substitui (5 no lugar dos 9)');
  let p2; m3.operar('t', (d) => { p2 = m3.criarParam(d, exemplo('torresAtrator', {})); });
  m3.operar('a3', (d) => { r = assar(m3, d, p2); });
  const hs = m3.elementos.filter((e) => e.cls === 'mass').map((e) => e.h);
  ok(r.criados === 30 && Math.max(...hs) > 50 && Math.min(...hs) < 20, `torres com atrator: 30 massas de ${Math.min(...hs).toFixed(0)} a ${Math.max(...hs).toFixed(0)} m`); }

// ---------- rótulos ----------
{ const mc = new Modelo(casaExemplo()), gc = construirTudo(mc), wc = mc.elementos.find((e) => e.cls === 'wall');
  const L = linhasRotulo(mc, gc, wc, { conteudo: 'camadas' });
  ok(L.length === mc.tipoParede(wc.type).layers.length && /cm$/.test(L[0]), `rótulo de composição: ${L.length} camadas (${L[0]})`);
  const da = desenhoAnotacao(mc, gc, { kind: 'etiqueta', ref: wc.id, q: [3, 3], pts: [[2, 2.5]], ponta: 'seta', conteudo: 'camadas', tam: 0.2 });
  ok(da.textos.length === L.length && da.segs.length >= 5, 'rótulo: linha com quebra, seta e uma linha de texto por camada');
  ok(linhasRotulo(mc, gc, wc, { conteudo: 'livre', txt: '{tipo}|e = {espessura}' })[1].startsWith('e = '), 'rótulo de texto livre com campos ({tipo}, {espessura})'); }

// ---------- detalhes construtivos ----------
{ const mc = new Modelo(casaExemplo()); let gc = construirTudo(mc); const cx = caixaModelo(gc), ym = (cx[0][1] + cx[1][1]) / 2 + 0.3;
  let det;
  mc.operar('s', (d) => { d.elements.SD = { id: 'SD', cls: 'section', kind: 'corte', name: 'Corte AA', level: 'N0', a: [cx[0][0] - 1, ym], b: [cx[1][0] + 1, ym] }; });
  gc = construirTudo(mc);
  mc.operar('d', (d) => { det = novoDetalhe(d, { tipo: 'corte', ref: 'SD' }, 'Encontro parede e laje'); });
  const secs = [mc.el('SD')];
  const f = fundoDetalhe(mc, gc, det, secs);
  ok(f.cortes.length > 3 && f.linhas.length > 20, `fundo do detalhe vem do corte (${f.cortes.length} laços cortados, ${f.linhas.length} linhas)`);
  const parede = f.cortes[0].pts, x0 = Math.min(...parede.map((p) => p[0])), z1 = Math.max(...parede.map((p) => p[1]));
  mc.operar('i', (d) => { const dd = d.detalhes[0]; dd.caixa = [[x0 - 0.3, z1 - 0.5], [x0 + 0.6, z1 + 0.3]]; dd.itens = [{ t: 'comp', comp: 'isolamento', p: [x0 - 0.2, z1], prm: { w: 0.5, h: 0.05 } }, { t: 'poli', pts: [[x0, z1], [x0 + 0.2, z1], [x0 + 0.2, z1 + 0.05], [x0, z1 + 0.05]], fechada: true, trama: 'T-CON' }, { t: 'rotulo', a: [x0, z1], q: [x0 + 0.3, z1 + 0.2], txt: 'Laje maciça|e = 12 cm' }, { t: 'cota', a: [x0, z1 - 0.4], b: [x0 + 0.19, z1 - 0.4] }]; });
  const f2 = fundoDetalhe(mc, gc, mc.doc.detalhes[0], secs);
  ok(f2.linhas.every((l) => l[0][0] >= x0 - 0.3 - 1e-6 && l[1][0] <= x0 + 0.6 + 1e-6), 'recorte: o fundo fica dentro da caixa do detalhe');
  ok(COMPONENTES.length >= 12 && itensDoComponente({ comp: 'isolamento', p: [0, 0], prm: { w: 1, h: 0.05 } }).length === 2, `${COMPONENTES.length} componentes de detalhe (isolamento: caixa e onda)`);
  const t = tamanhoDetalhe(mc, gc, mc.doc.detalhes[0], 5);
  ok(perto(t.w, 180, 1e-6) && perto(t.h, 160, 1e-6), 'em 1:5, 0,90 × 0,80 m viram 180 × 160 mm no papel');
  const c = []; desenharDetalhePDF(c, mc, gc, mc.doc.detalhes[0], 20, 20, 5, secs);
  const s = c.join('\n');
  ok(s.includes(' re W n') && s.includes('(Laje maci\\347a)') && s.includes(' f 0 g') && /\(19\)/.test(s), 'PDF do detalhe: recorte, trama, rótulo e cota em centímetros (19)');
  const fl = { id: 'F', numero: 'D01', nome: 'Detalhes', formato: 'A3', vistas: [{ id: 'v', tipo: 'detalhe', ref: det.id, escala: 5, x: 200, y: 150 }] };
  ok(conteudoFolha(mc, gc, fl, new Map(), 1, 1, secs).conteudo.includes('ENCONTRO PAREDE E LAJE'), 'o detalhe entra na prancha com o título'); }

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
