import { Modelo, novoDocumento, migrar } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { copiar, moverElementos, girar, espelhar, paralela, estender, aparar, dividir, cortesNaParede } from '../js/edicao.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-3) => Math.abs(a - b) < t;
const P = (p, q) => perto(p[0], q[0]) && perto(p[1], q[1]);
const vol = (pos) => { let v = 0; for (let i = 0; i < pos.length; i += 9) { const a = [pos[i], pos[i+1], pos[i+2]], b = [pos[i+3], pos[i+4], pos[i+5]], c = [pos[i+6], pos[i+7], pos[i+8]];
  v += (a[0]*(b[1]*c[2]-b[2]*c[1]) - a[1]*(b[0]*c[2]-b[2]*c[0]) + a[2]*(b[0]*c[1]-b[1]*c[0])) / 6; } return v; };

// migração de projeto antigo
const velho = novoDocumento(); delete velho.layers; delete velho.project; delete velho.materials; delete velho.objectTypes; velho.version = 1;
velho.elements['PAR-0001'] = { id: 'PAR-0001', cls: 'wall', level: 'N0', type: 'ALV-14', a: [0, 0], b: [1, 0], bulge: 0, height: null, name: '' };
migrar(velho);
ok(velho.version === 2 && velho.layers.length >= 4 && velho.elements['PAR-0001'].layer === 'L-PAR' && velho.project.location.lat, 'projeto antigo ganha camadas, local e materiais');

const m = new Modelo();
const ids = m.operar('base', (d) => {
  const w1 = m.criarParede(d, [0, 0], [6, 0]);
  const w2 = m.criarParede(d, [3, -2], [3, 2]); // cruza a w1 no meio
  const w3 = m.criarParede(d, [8, -1], [8, 3]); // à frente da ponta b da w1
  const j = m.criarAbertura(d, w1, 'J-120', 1.5);
  const p = m.criarAbertura(d, w1, 'P-80', 4.5);
  return { w1, w2, w3, j, p };
});
const E = (id) => m.doc.elements[id];

ok(cortesNaParede(m.doc, E(ids.w1)).length === 1 && perto(cortesNaParede(m.doc, E(ids.w1))[0], 3), 'acha o cruzamento da parede em 3,00 m');

m.operar('estender', (d) => estender(d, ids.w1, 'b'));
ok(P(E(ids.w1).b, [8, 0]), 'estender: a ponta vai até a parede da frente');

m.operar('aparar', (d) => aparar(m, d, ids.w1, 7));
ok(P(E(ids.w1).b, [3, 0]) && E(ids.p) === undefined && E(ids.j).wall === ids.w1, 'aparar: tira o trecho clicado e a porta que estava nele');

m.undo(); m.undo();
const nova = m.operar('dividir', (d) => dividir(m, d, ids.w1, 3));
ok(P(E(ids.w1).b, [3, 0]) && P(E(nova).a, [3, 0]) && E(ids.p).wall === nova && perto(E(ids.p).s, 1.5), 'dividir: a porta passa para a nova parede com a posição refeita');
m.undo();

const par = m.operar('paralela', (d) => paralela(m, d, ids.w1, 1));
ok(P(E(par).a, [0, 1]) && P(E(par).b, [6, 1]), 'paralela a 1,00 m (à esquerda)');
m.undo();

const copias = m.operar('copiar', (d) => copiar(m, d, [ids.w1], (p) => [p[0], p[1] + 5]));
const abs = m.elementos.filter((e) => e.cls === 'opening' && e.wall === copias[0]);
ok(copias.length === 1 && P(E(copias[0]).a, [0, 5]) && abs.length === 2, 'copiar leva as aberturas da parede');
m.undo();

m.operar('girar', (d) => girar(d, [ids.w1], [0, 0], Math.PI / 2));
ok(P(E(ids.w1).b, [0, 6]), 'girar 90° em torno da origem');
m.undo();

m.operar('espelhar', (d) => espelhar(m, d, [ids.w1], [0, 1], [10, 1]));
ok(P(E(ids.w1).a, [0, 2]) && P(E(ids.w1).b, [6, 2]) && E(ids.j).flip === true, 'espelhar no eixo y = 1 (aberturas invertem o lado)');
m.undo();

m.operar('mover', (d) => moverElementos(d, [ids.w1], [1, 1]));
ok(P(E(ids.w1).a, [1, 1]), 'mover');
m.undo();

// objetos da biblioteca
const ob = m.operar('objetos', (d) => m.doc.objectTypes.map((t, i) => m.criarObjeto(d, t.id, [i * 3, 10], { rot: 30 * i })));
const g = construirTudo(m);
let todos = true, fechados = true;
for (const id of ob) {
  const go = g.get(id), t = m.tipoObjeto(E(id).type);
  if (!go || !go.solid || !go.plan.length) todos = false;
  let v = 0; for (const k of ['solid', 'frame', 'glass', 'leaf']) if (go[k]) v += vol(go[k].pos);
  if (!(v > 0)) { fechados = false; console.log('   volume', t.name, v); }
}
ok(todos, `os ${ob.length} objetos da biblioteca têm geometria e planta`);
ok(fechados, 'peças dos objetos com normais para fora (volume positivo)');
const cama = ob[0];
m.operar('espelhar obj', (d) => espelhar(m, d, [cama], [0, 0], [0, 1]));
const ge = construirTudo(m).get(cama);
ok(E(cama).mirror === true && vol(ge.solid.pos) > 0, 'objeto espelhado continua com as faces para fora');

console.log(falhas ? `\n${falhas} falha(s)` : '\ntudo certo');
process.exit(falhas ? 1 : 0);
