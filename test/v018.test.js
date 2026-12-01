// 0.18: métodos geométricos (retângulo girado), seleção por janela/cruzada/polígono, rótulos editáveis
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { retanguloGirado } from '../js/tools.js';
import { selecionarPorRetangulo, selecionarPorPoligono, dentroPoligono2 } from '../js/selecaoArea.js';
import { desenhoAnotacao, curvaChamada, estiloTexto } from '../js/anotacoes.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

// retângulo girado: aresta a→b, largura perpendicular pelo terceiro ponto
const R = retanguloGirado([0, 0], [3, 4], [10, 0]);
const L1 = Math.hypot(R[1][0] - R[0][0], R[1][1] - R[0][1]), L2 = Math.hypot(R[2][0] - R[1][0], R[2][1] - R[1][1]);
ok(perto(L1, 5) && perto(L2, 8), `retângulo girado: lados 5 × ${L2.toFixed(3)} (largura = projeção perpendicular)`);
ok(perto((R[1][0] - R[0][0]) * (R[2][0] - R[1][0]) + (R[1][1] - R[0][1]) * (R[2][1] - R[1][1]), 0), 'retângulo girado: cantos em esquadro');

// seleção por área
const segs = new Map([['A', [[10, 10, 50, 10]]], ['B', [[40, 40, 200, 40]]], ['C', [[300, 300, 320, 320]]]]);
const jan = selecionarPorRetangulo(segs, 0, 0, 100, 100);
ok(jan.janela && jan.ids.join() === 'A', 'janela (esquerda → direita): só o que fica inteiro dentro');
const cru = selecionarPorRetangulo(segs, 100, 100, 0, 0);
ok(!cru.janela && cru.ids.sort().join() === 'A,B', 'cruzada (direita → esquerda): o que toca');
const cru2 = selecionarPorRetangulo(new Map([['D', [[-10, 50, 200, 50]]]]), 100, 0, 50, 100);
ok(cru2.ids.join() === 'D', 'cruzada pega a linha que atravessa sem ter ponta dentro');
ok(dentroPoligono2(5, 5, [[0, 0], [10, 0], [10, 10], [0, 10]]) && !dentroPoligono2(15, 5, [[0, 0], [10, 0], [10, 10], [0, 10]]), 'ponto no polígono');
ok(selecionarPorPoligono(segs, [[0, 0], [120, 0], [60, 120]]).join() === 'A', 'polígono (laço): o que fica dentro');

// rótulo: estilo, linha curva, sem linha, ombro, ponta, entrelinha
const m = new Modelo(novoDocumento());
const base = { cls: 'anot', kind: 'etiqueta', p: [0, 0], q: [2, 1], txt: 'Linha 1|Linha 2', conteudo: 'livre', level: m.doc.levels[0].id };
const g = construirTudo(m);
const d0 = desenhoAnotacao(m, g, base);
ok(d0.textos.every((t) => t.estilo === null), 'rótulo sem estilo continua igual');
const d1 = desenhoAnotacao(m, g, { ...base, fonte: 'serif', negrito: '1', cor: '#ff0000', mascara: '1' });
ok(d1.textos[0].estilo.fonte === 'serif' && d1.textos[0].estilo.negrito && d1.textos[0].estilo.cor === '#ff0000' && d1.textos[0].estilo.mascara, 'fonte, negrito, cor e máscara chegam ao texto');
const d2 = desenhoAnotacao(m, g, { ...base, linha: 'curva', ponta: 'nada' });
ok(d2.segs.length > d0.segs.length, `linha de chamada curva amostrada (${d2.segs.length} segmentos)`);
const d3 = desenhoAnotacao(m, g, { ...base, linha: 'sem' });
ok(d3.segs.length === 0, 'sem linha: nem chamada, nem ombro, nem ponta');
const d4 = desenhoAnotacao(m, g, { ...base, ombro: '0', ponta: 'nada' }), d5 = desenhoAnotacao(m, g, { ...base, ponta: 'nada' });
ok(d4.segs.length === d5.segs.length - 1, 'sem ombro tira a linha sob o texto');
const dy = (d) => Math.abs(d.textos[0].p[1] - d.textos[1].p[1]);
ok(perto(dy(desenhoAnotacao(m, g, { ...base, entrelinha: 2 })), 0.4) && perto(dy(d0), 0.29), 'entrelinha ajusta a distância entre as linhas');
const pt = (d) => Math.hypot(d.segs.at(-1)[1][0] - d.segs.at(-1)[0][0], d.segs.at(-1)[1][1] - d.segs.at(-1)[0][1]);
ok(pt(desenhoAnotacao(m, g, { ...base, ponta: 'seta', tamPonta: 2 })) > pt(desenhoAnotacao(m, g, { ...base, ponta: 'seta' })) * 1.9, 'tamanho da ponta');
ok(desenhoAnotacao(m, g, { ...base, corLinha: '#0000ff', espLinha: 0.35 }).corLinha === '#0000ff', 'cor e espessura da linha de chamada');
const cv = curvaChamada([[0, 0], [1, 1], [2, 0]]);
ok(cv.length > 10 && perto(cv[0][0], 0) && perto(cv.at(-1)[0], 2), 'curva começa e termina nos pontos do rótulo');
ok(estiloTexto({}) === null && estiloTexto({ italico: '1' }).italico, 'estilo do texto');

// parede em retângulo: quatro paredes
m.operar('r', (d) => { const P = retanguloGirado([0, 0], [4, 0], [0, 3]); P.forEach((q, i) => m.criarParede(d, q, P[(i + 1) % 4], {})); });
ok(m.elementos.filter((e) => e.cls === 'wall').length === 4, 'retângulo de paredes: 4 paredes fechadas');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
