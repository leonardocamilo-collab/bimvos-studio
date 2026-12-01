// 0.6.2: anotações (cota de nível, texto, etiqueta, cota radial, cota de ângulo), elevação e câmera
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { desenhoAnotacao, cotaNoPonto, textoEtiqueta } from '../js/anotacoes.js';
import { camDeCamera, simboloCamera } from '../js/ferramentasDocumentacao.js';
import { moverElementos } from '../js/edicao.js';
import { camCorte } from '../js/vistas.js';
import { exportarPDF } from '../js/pdf.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-3) => Math.abs(a - b) < t;

const m = new Modelo(novoDocumento());
const ids = {};
m.operar('t', (d) => {
  const P = [[0, 0], [6, 0], [6, 4], [0, 4]];
  ids.w = P.map((a, i) => m.criarParede(d, a, P[(i + 1) % 4], { type: 'ALV-14' }));
  ids.arco = m.criarParede(d, [8, 0], [8, 6], { bulge: 1 });
  ids.laje = m.criarLaje(d, P, { type: 'LJ-12', offset: 0.15 });
  ids.jan = m.criarAbertura(d, ids.w[0], 'J-120', 3);
  ids.amb = m.criarAmbiente(d, [[0.07, 0.07], [5.93, 0.07], [5.93, 3.93], [0.07, 3.93]], { name: 'Sala', cat: 'social' });
  ids.nv = m.criarAnotacao(d, 'nivel', { p: [3, 2] });
  ids.nvFora = m.criarAnotacao(d, 'nivel', { p: [20, 20] });
  ids.nvFixa = m.criarAnotacao(d, 'nivel', { p: [20, 20], z: -0.5 });
  ids.tx = m.criarAnotacao(d, 'texto', { p: [1, 1], txt: 'SALA DE ESTAR', rot: 90 });
  ids.etW = m.criarAnotacao(d, 'etiqueta', { ref: ids.w[1], q: [8, 2] });
  ids.etJ = m.criarAnotacao(d, 'etiqueta', { ref: ids.jan, q: [3, -2] });
  ids.etA = m.criarAnotacao(d, 'etiqueta', { ref: ids.amb, q: [3, 5] });
  ids.ra = m.criarAnotacao(d, 'raio', { ref: ids.arco });
  ids.an = m.criarAnotacao(d, 'angulo', { p: [0, 0], a: [2, 0], b: [0, 3] });
  ids.el = m.criarCorte(d, [10, -2], [-2, -2], { kind: 'fachada' });
  ids.co = m.criarCorte(d, [3, -1], [3, 5], {});
});
const g = construirTudo(m);
const D = (k) => desenhoAnotacao(m, g, m.el(ids[k]));

const topo = 0.15;
ok(perto(cotaNoPonto(m, g, 'N0', [3, 2]), topo) && perto(cotaNoPonto(m, g, 'N0', [20, 20]), 0), `cota de nível lê o topo da laje (${topo.toFixed(2)}) e, fora dela, o nível`);
ok(D('nv').textos[0].txt === `+${topo.toFixed(2).replace('.', ',')}` && D('nvFixa').textos[0].txt === '−0,50', 'texto da cota de nível com sinal (+0,15 · −0,50)');
ok(D('nv').segs.length > 24, 'símbolo da cota de nível: círculo, quadrantes e linha');
ok(D('tx').textos[0].txt === 'SALA DE ESTAR' && perto(D('tx').textos[0].ang, Math.PI / 2), 'texto com rotação de 90°');
ok(textoEtiqueta(m, g, m.el(ids.w[1])) === 'Alvenaria 14 cm', 'etiqueta da parede: o tipo');
ok(/^J-120 · 1,20 × 1,20 · peitoril/.test(D('etJ').textos[0].txt), `etiqueta da janela: código, medidas e peitoril (${D('etJ').textos[0].txt})`);
ok(/Sala · \d+,\d\d m²/.test(D('etA').textos[0].txt), 'etiqueta do ambiente: número, nome e área');
m.operar('tipo', (d) => { d.elements[ids.w[1]].type = 'ALV-19'; });
ok(textoEtiqueta(m, g, m.el(ids.w[1])).startsWith('Alvenaria 19'), 'a etiqueta acompanha a troca de tipo');
const R = (36 / 4 + 1) / 2;
ok(perto(D('ra').R, R) && D('ra').textos[0].txt === `R ${R.toFixed(2).replace('.', ',')}`, `cota radial: R ${R.toFixed(2)} (corda 6, flecha 1)`);
ok(perto(D('an').graus, 90, 1e-6) && D('an').textos[0].txt === '90,0°', 'cota de ângulo: 90,0°');

// edição
m.operar('mover', (d) => moverElementos(d, [ids.tx, ids.an], [1, 1]));
ok(m.el(ids.tx).p[0] === 2 && m.el(ids.an).b[1] === 4, 'mover leva texto e cota de ângulo');

// elevação: vista sem cortar; corte continua com letra A
ok(m.el(ids.el).kind === 'fachada' && m.el(ids.el).name === 'Elevação 1' && camCorte(m.el(ids.el)).cortar === false, 'elevação desenhada: fachada sem corte, “Elevação 1”');
ok(m.el(ids.co).letra === 'A' && m.el(ids.co).name === 'Corte AA', 'o corte depois da elevação continua sendo o AA');

// câmera: olho em (0,0), olhando para +x, a 1,6 m
const cam = camDeCamera([0, 0], [5, 0], 1.6);
const olho = [cam.alvo[0] + cam.dist * Math.cos(cam.yaw), cam.alvo[1] + cam.dist * Math.sin(cam.yaw)];
ok(perto(olho[0], 0) && perto(olho[1], 0) && cam.alvo[2] === 1.6 && cam.pitch === 0, 'câmera: o olho fica no ponto clicado, na altura dos olhos');
ok(simboloCamera([0, 0], [5, 0]).length === 6, 'símbolo da câmera na planta: corpo e cone de visão');

// PDF da planta com as anotações
const pdf = exportarPDF(m, g, { niveis: ['N0'], escala: 50, formato: 'A3', data: new Date('2026-11-30T12:00:00Z') });
const txt = Array.from(pdf.bytes, (b) => String.fromCharCode(b)).join('');
ok(txt.includes('(SALA DE ESTAR)') && txt.includes('(90,0\\260)') && txt.includes('(R 5,00)'), 'o PDF da planta leva texto, cota de ângulo e cota radial');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
