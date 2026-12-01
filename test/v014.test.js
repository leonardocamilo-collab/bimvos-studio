// 0.14: marcas de detalhe na planta e no corte, detalhe em DXF, base de paredes e pilares (eixo azul),
// nós NURBS (curva, cópias, loft) com assar em superfície, rótulos e textos no corte
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { casaExemplo } from '../js/exemplo.js';
import { moverVertical } from '../js/edicao.js';
import { exportarIFC } from '../js/ifc.js';
import { exportarDXF, exportarDetalheDXF } from '../js/dxf.js';
import { novoDetalhe } from '../js/detalhes.js';
import { marcasDaVista, marcaNoPonto, folhaDoDetalhe } from '../js/marcasDetalhe.js';
import { avaliar, exemplo, assar, TIPOS, CATEGORIAS } from '../js/parametrico.js';
import { curvaBspline, reamostrar } from '../js/nosMais.js';
import { geometriaNurbs } from '../js/nurbs.js';
import { caixaModelo } from '../js/corteVetorial.js';
import { desenhoAnotacao } from '../js/anotacoes.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const zs = (P) => { let a = Infinity, b = -Infinity; for (let i = 2; i < P.length; i += 3) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); } return [a, b]; };

// ---------- marcas de detalhe ----------
{ const m = new Modelo(casaExemplo()); let g = construirTudo(m); const nv = m.niveisOrdenados()[0].id;
  let det;
  m.operar('d', (d) => { det = novoDetalhe(d, { tipo: 'planta', ref: nv }, 'Canto da sala'); det.caixa = [[1, 1], [3, 2.5]]; });
  let mk = marcasDaVista(m, 'planta', nv);
  ok(mk.length === 1 && mk[0].segs.length > 40 && mk[0].textos[0].txt === 'D01' && mk[0].textos[1].txt === '—', 'marca na planta: recorte tracejado, linha, bolha com D01 e prancha "—"');
  m.operar('f', (d) => { d.sheets = [{ id: 'F1', numero: 'A03', nome: 'Detalhes', formato: 'A3', vistas: [{ id: 'v', tipo: 'detalhe', ref: d.detalhes[0].id, escala: 10, x: 100, y: 100 }] }]; });
  mk = marcasDaVista(m, 'planta', nv);
  ok(folhaDoDetalhe(m, mk[0].det.id) === 'A03' && mk[0].textos[1].txt === 'A03', 'posto na prancha, a bolha mostra a prancha (A03)');
  ok(marcaNoPonto(mk, mk[0].centro)?.id === mk[0].det.id && marcaNoPonto(mk, [1, 1.8])?.id === mk[0].det.id && !marcaNoPonto(mk, [2, 1.8]), 'duplo clique: acha a marca na bolha e na borda do recorte (não no meio)');
  m.operar('o', (d) => { d.detalhes[0].marca = false; });
  ok(marcasDaVista(m, 'planta', nv).length === 0, 'marca oculta (Informações do detalhe) some da planta');
  m.operar('o2', (d) => { delete d.detalhes[0].marca; });
  const dxf = exportarDXF(m, g, { niveis: [nv] }).texto;
  ok(/\nD01\n/.test(dxf) && /\nA03\n/.test(dxf), 'DXF da planta leva a marca do detalhe (D01 / A03)');

  // detalhe de corte: a marca vai no corte (DXF) e o detalhe sai em DXF próprio
  const cx = caixaModelo(g), ym = (cx[0][1] + cx[1][1]) / 2 + 0.3;
  m.operar('s', (d) => { d.elements.SD = { id: 'SD', cls: 'section', kind: 'corte', name: 'Corte AA', level: nv, a: [cx[0][0] - 1, ym], b: [cx[1][0] + 1, ym] }; });
  g = construirTudo(m);
  let d2;
  m.operar('d2', (d) => { d2 = novoDetalhe(d, { tipo: 'corte', ref: 'SD' }, 'Encontro'); d2.escala = 5; d2.caixa = [[-1, 2], [0, 3.2]];
    d2.itens = [{ t: 'linha', a: [-1, 2.5], b: [0, 2.5], caneta: 'grossa' }, { t: 'poli', pts: [[-0.9, 2.1], [-0.5, 2.1], [-0.5, 2.2], [-0.9, 2.2]], fechada: true, trama: 'T-CON' },
      { t: 'linha', a: [-1, 2.6], b: [0, 2.6], caneta: 'fina', tracejado: 'tracejada' }, { t: 'texto', p: [-0.8, 3], txt: 'Impermeabilização', tam: 0.02 },
      { t: 'rotulo', a: [-0.7, 2.15], q: [-0.4, 2.4], txt: 'Laje|e = 12 cm' }, { t: 'cota', a: [-0.9, 2.05], b: [-0.76, 2.05] }, { t: 'comp', comp: 'pingadeira', p: [-0.3, 2.8] }]; });
  ok(marcasDaVista(m, 'corte', 'SD').length === 1 && marcasDaVista(m, 'planta', nv).length === 1, 'o detalhe do corte tem a marca no corte, não na planta');
  const dc = exportarDXF(m, g, { niveis: [], secoes: [m.el('SD')], caixa: cx }).texto;
  ok(/\nD02\n/.test(dc), 'DXF do corte leva a marca do detalhe D02');
  const r = exportarDetalheDXF(m, g, m.doc.detalhes[1], [m.el('SD')]);
  ok(r.entidades > 30 && r.cotas === 1 && r.textos === 2, `DXF do detalhe: ${r.entidades} entidades, 1 cota, 2 textos`);
  ok(r.camadas.includes('A-DET-GROSSA') && r.camadas.includes('A-DET-FINA-TRAC') && r.camadas.some((c) => c.endsWith('-TRAMA')), 'camadas por caneta, tracejada à parte e trama');
  ok(/\n14\n/.test(r.texto) && /ENCONTRO · 1:5|ENCONTRO \\U\+00B7 1:5/.test(r.texto), 'cota do detalhe em centímetros (14) e título com a escala');
  ok(/LTYPE[\s\S]*TRACEJADA/.test(r.texto) && /A-DET-FINA-TRAC\n70\n0\n62\n\d+\n6\nTRACEJADA/.test(r.texto), 'a camada tracejada usa o tipo de linha TRACEJADA');
}

// ---------- base de paredes e pilares (eixo azul) ----------
{ const m = new Modelo(novoDocumento()); let w, c;
  m.operar('a', (d) => { w = m.criarParede(d, [0, 0], [4, 0], { height: 2.8 }); c = m.criarPilar(d, [6, 0], { height: 3 }); });
  m.operar('v', (d) => { moverVertical(d, [w, c], 1.2); });
  const g = construirTudo(m), [zw0, zw1] = zs(g.get(w).solid.pos), [zc0, zc1] = zs(g.get(c).solid.pos);
  ok(perto(zw0, 1.2, 1e-6) && perto(zw1, 4.0, 1e-6), 'parede com base +1,20: de 1,20 a 4,00 (a altura continua 2,80)');
  ok(perto(zc0, 1.2, 1e-6) && perto(zc1, 4.2, 1e-6), 'pilar com base +1,20: de 1,20 a 4,20');
  const ifc = exportarIFC(m, g);
  ok((ifc.match(/IFCCARTESIANPOINT\(\(0\.,0\.,1\.2\)\)/g) || []).length >= 2 || (ifc.match(/IFCCARTESIANPOINT\(\(0\.?0*,0\.?0*,1\.2\)\)/g) || []).length >= 2, 'IFC: parede e pilar com o posicionamento local na base deslocada');
}

// ---------- nós NURBS ----------
{ const C = [[0, 0, 0], [2, 3, 0], [5, -1, 2], [8, 0, 0]], P = curvaBspline(C, 3, 30);
  ok(P.length === 31 && perto(P[0][0], 0) && perto(P[30][0], 8) && perto(P[30][2], 0), 'curva NURBS: começa e termina nos pontos de controle das pontas');
  const R = reamostrar({ pts: [[0, 0, 0], [10, 0, 0]], fechada: false }, 6);
  ok(R.length === 6 && perto(R[1][0], 2), 'reamostrar: pontos igualmente espaçados');
  ok(['curvaNurbs', 'curvaAltura', 'loft'].every((k) => TIPOS[k]?.cat === 'NURBS') && CATEGORIAS.includes('NURBS'), 'categoria NURBS na paleta: curva, copiar curva e loft');
  const m = new Modelo(novoDocumento());
  const gT = exemplo('torreLoft', {}), aT = avaliar(m, gT, {});
  const lf = aT.saidas.get('lf').g, zz = zs(lf.malha.pos);
  ok(!Object.keys(aT.erros).length && lf.malha.pos.length > 3000 && perto(zz[1], 28, 0.05), `torre torcida: loft por 8 círculos até 28 m (${lf.malha.pos.length / 9} triângulos)`);
  const gC = exemplo('cascaLoft', {}), aC = avaliar(m, gC, {});
  ok(!Object.keys(aC.erros).length && aC.saidas.get('div').q.length === 60, 'casca: curva NURBS → cópias → loft → dividir superfície em 60 quadros');
  let pid; m.operar('p', (d) => { pid = m.criarParam(d, gC); });
  let r; m.operar('assar', (d) => { r = assar(m, d, pid); });
  const sup = m.el(r.ids?.[0]);
  ok(r.criados === 1 && sup?.cls === 'nurbs' && sup.controle?.length === 4 && sup.controle[0].length === 20, 'assar o loft cria uma superfície NURBS com a rede de controle 3D (4 curvas × 20 pontos)');
  const gn = geometriaNurbs(m, sup);
  ok(gn && gn.solid.pos.length > 1000, 'a superfície assada tem malha (espessura) como as NURBS do Studio');
  const ifc = exportarIFC(m, construirTudo(m));
  ok(/IFCBUILDINGELEMENTPROXY/.test(ifc), 'a superfície assada vai para o IFC');
}

// ---------- rótulo e texto no corte ----------
{ const m = new Modelo(casaExemplo()); let g = construirTudo(m); const nv = m.niveisOrdenados()[0].id, cx = caixaModelo(g), ym = (cx[0][1] + cx[1][1]) / 2 + 0.3;
  m.operar('s', (d) => { d.elements.SD = { id: 'SD', cls: 'section', kind: 'corte', name: 'Corte AA', level: nv, a: [cx[0][0] - 1, ym], b: [cx[1][0] + 1, ym] }; });
  g = construirTudo(m);
  const w = m.paredes()[0];
  m.operar('r', (d) => { m.criarAnotacao(d, 'etiqueta', { vista: 'SD', ref: w.id, p: [-2, 1.5], q: [-1, 3.5], tam: 0.2, conteudo: 'camadas' }); m.criarAnotacao(d, 'texto', { vista: 'SD', p: [-3, 4], txt: 'COBERTURA METÁLICA', tam: 0.25 }); });
  const dc = exportarDXF(m, g, { niveis: [], secoes: [m.el('SD')], caixa: cx }).texto, dp = exportarDXF(m, g, { niveis: [nv] }).texto;
  ok(/COBERTURA METALICA|COBERTURA MET\\U\+00C1LICA/.test(dc) && !/COBERTURA MET/.test(dp), 'texto do corte vai no DXF do corte e não aparece na planta');
  ok(/Reboco|Bloco/.test(dc), 'rótulo de composição no corte: uma linha por camada da parede');
  const et = m.elementos.find((e) => e.kind === 'etiqueta' && e.vista === 'SD'), da = desenhoAnotacao(m, g, et);
  ok(perto(da.ancora[0], -2) && perto(da.ancora[1], 1.5), 'no corte, a ponta do rótulo fica onde se clicou (não na planta do elemento)');
}

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
