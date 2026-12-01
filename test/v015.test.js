// 0.15: pontos especiais de encaixe (cantos, interseção, meio, perpendicular, centro, na aresta, vértices 3D),
// cursor inteligente e pontos de controle dos nós (alças, presos a pontos do modelo)
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { segmentosDoNivel, pontos3D, cursorDoEncaixe, cursorSeta, marcaDoEncaixe } from '../js/encaixes.js';
import { pontoDoModelo } from '../js/pontosModelo.js';
import { lerPontos, escreverPontos, pontosDaLista } from '../js/nosMais.js';
import { avaliar, exemplo, TIPOS, geometriaParam } from '../js/parametrico.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const tem = (L, q, t = 1e-3) => L.some((x) => Math.hypot(x.p[0] - q[0], x.p[1] - q[1]) < t);

const m = new Modelo(novoDocumento()); let w1, w2, c, s, wc;
m.operar('a', (d) => {
  w1 = m.criarParede(d, [0, 0], [6, 0]); w2 = m.criarParede(d, [3, -2], [3, 3]); // cruzam em (3, 0)
  c = m.criarPilar(d, [8, 2]); s = m.criarLaje(d, [[10, 0], [14, 0], [14, 4], [10, 4]]);
  wc = m.criarParede(d, [20, 0], [26, 0]); d.elements[wc].bulge = 1.5;
});
const g = construirTudo(m), nv = m.doc.levels[0].id, S = segmentosDoNivel(m, g, nv);
ok(tem(S.inter, [3, 0]), 'interseção dos eixos das paredes que se cruzam (3, 0)');
ok(S.inter.length >= 5, `interseções também entre eixos e faces (${S.inter.length})`);
const t = m.tipoParede(m.el(w1).type).thickness;
ok(tem(S.cantos, [0, t / 2]) && tem(S.cantos, [6, -t / 2]), 'cantos das faces das paredes (onde a face termina)');
ok(tem(S.centros, [8, 2]) && S.centros.some((x) => x.nome === 'Centro do arco'), 'centro do pilar e centro da parede em arco');
ok(S.segs.some((x) => x.nome === 'borda da laje' && perto(Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]), 4)), 'bordas da laje como arestas (meio e "na aresta")');
ok(segmentosDoNivel(m, g, nv) === S, 'segmentos em cache pela versão do modelo');
const P3 = pontos3D(m, g), H = m.alturaParede(m.el(w1));
ok(P3.v.some((v) => perto(v[0], 0, 1e-3) && perto(v[2], H, 1e-3)) && P3.m.length > 20, 'no 3D: vértices do topo da parede e meio das arestas');
ok(/svg/.test(decodeURIComponent(cursorDoEncaixe('intersecao'))) && cursorDoEncaixe('ponta') !== cursorDoEncaixe('aresta') && /7 7, crosshair$/.test(cursorDoEncaixe('meio')), 'cursor inteligente: uma forma por encaixe, ponto quente na mira');
ok(cursorSeta(true) !== cursorSeta(false), 'Seta com ✓ sobre um elemento');
ok(marcaDoEncaixe('intersecao', [0, 0], 0, 1).length === 2 && marcaDoEncaixe('ponta', [0, 0], 0, 1).length === 4 && marcaDoEncaixe('meio', [0, 0], 0, 1).length === 3, 'marca na vista: X na interseção, quadrado no vértice, triângulo no meio');

// pontos do modelo pelo nome
ok(JSON.stringify(pontoDoModelo(m, `${w1}:b`)) === '[6,0]' && JSON.stringify(pontoDoModelo(m, `${w1}:m`)) === '[3,0]' && JSON.stringify(pontoDoModelo(m, `${s}:v2`)) === '[14,4]', 'ponto do modelo: ponta, meio da parede e vértice da laje');
const mc = pontoDoModelo(m, `${wc}:m`); ok(perto(mc[0], 23) && perto(Math.abs(mc[1]), 1.5), 'meio da parede em arco fica no arco (flecha)');

// nós: Ponto preso a um ponto do modelo, Pontos de controle, Pontos do elemento
ok(JSON.stringify(lerPontos('0, 0, 3; 4 0 5; 1,5 2 3')) === '[[0,0,3],[4,0,5],[1.5,2,3]]' && escreverPontos([[1, 2, 3.14159]]) === '1, 2, 3.142', 'lista de pontos: ler e escrever (vírgula decimal também)');
const gr = { nos: [{ id: 'p', tipo: 'ponto', x: 0, y: 0, p: { x: 0, y: 0, z: 2, liga: `${w1}:b` } }, { id: 'pc', tipo: 'pontosControle', x: 0, y: 0, p: { pts: '0, 0, 0; 1, 1, 1', ligas: { 1: `${c}:p` } } }, { id: 'pe', tipo: 'pontosElemento', x: 0, y: 0, p: { ref: s } }], fios: [] };
let r = avaliar(m, gr).saidas;
ok(JSON.stringify(r.get('p').p) === '[6,0,2]', 'Ponto preso à ponta da parede: segue a parede (x, y) e guarda a altura');
ok(JSON.stringify(r.get('pc').p[1]) === '[8,2,1]', 'Pontos de controle: um deles preso ao centro do pilar');
ok(r.get('pe').p.length === 4 && r.get('pe').c.fechada, 'Pontos do elemento: os vértices da laje e a curva fechada');
m.operar('mv', (d) => { d.elements[w1].b = [7, 1]; d.elements[c].p = [9, 3]; });
r = avaliar(m, gr).saidas;
ok(JSON.stringify(r.get('p').p) === '[7,1,2]' && JSON.stringify(r.get('pc').p[1]) === '[9,3,1]', 'mudou o modelo: os pontos presos acompanham');
const ex = exemplo('cascaPontos', {}), a = avaliar(m, ex);
ok(!Object.keys(a.erros).length && a.saidas.get('lf').g.malha.pos.length > 1000 && ['pontosControle', 'pontosElemento'].every((k) => TIPOS[k]), 'exemplo: superfície pelos pontos de controle (duas curvas NURBS e loft)');

{ let id; m.operar('pp', (d) => { id = m.criarParam(d, exemplo('cascaPontos', {})); });
  const gp = geometriaParam(m, m.el(id)); ok(gp && gp.solid.pos.length > 100000, `malha grande do paramétrico (${gp?.solid.pos.length / 9} triângulos) sem estourar a pilha`); }

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
