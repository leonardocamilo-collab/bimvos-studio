// 0.7: superfície NURBS e nós paramétricos (fachada paramétrica)
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { nos, base, ponto, geometriaNurbs } from '../js/nurbs.js';
import { avaliar, exemplo, novoNo, TIPOS, geometriaParam } from '../js/parametrico.js';
import { exportarIFC } from '../js/ifc.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

// ---- NURBS ----
const k = nos(6, 3);
ok(k.length === 10 && k.slice(0, 4).every((x) => x === 0) && k.slice(6).every((x) => x === 1), 'vetor de nós fixado nas pontas (6 pontos, grau 3)');
ok([0, 0.13, 0.5, 0.77, 1].every((u) => perto([0, 1, 2, 3, 4, 5].reduce((s, i) => s + base(i, 3, u, k), 0), 1, 1e-9)), 'as funções de base somam 1 (partição da unidade)');
const P = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => [i, j, i === 0 && j === 0 ? 2 : 0]));
ok(perto(ponto(P, null, 3, 3, 0, 0)[2], 2) && perto(ponto(P, null, 3, 3, 1, 1)[0], 3), 'a superfície passa pelos cantos da rede de controle');
const m = new Modelo(novoDocumento());
const ids = {};
m.operar('t', (d) => {
  ids.plana = m.criarNurbs(d, [0, 0], 8, 4, { forma: 'onda', amplitude: 0, espessura: 0.1 });
  ids.onda = m.criarNurbs(d, [0, 10], 8, 4, { forma: 'onda', amplitude: 1, ondas: 1 });
  ids.sela = m.criarNurbs(d, [20, 0], 6, 6, { forma: 'sela', amplitude: 1 });
  ids.w = m.criarParede(d, [0, -5], [10, -5], { type: 'ALV-14' });
  ids.w2 = m.criarParede(d, [10, -5], [10, -1], { type: 'ALV-14' });
});
const gp = geometriaNurbs(m, m.el(ids.plana)), go = geometriaNurbs(m, m.el(ids.onda));
ok(perto(gp.area, 32, 1e-6) && perto(gp.volume, 3.2, 1e-6), 'amplitude 0: superfície plana de 8 × 4 = 32 m², 0,10 de espessura');
ok(go.area > 32 + 1 && go.z1 - go.z0 > 1, `onda: área maior que a projeção (${go.area.toFixed(2)} m²) e altura variando`);
const gs = geometriaNurbs(m, m.el(ids.sela));
ok(gs.z1 > m.el(ids.sela).base + 0.3 && gs.z0 < m.el(ids.sela).base - 0.3, 'sela: sobe nos lados opostos e desce nos outros');

// ---- nós ----
const g1 = exemplo('brisesAtrator', { parede: ids.w, ponto: [5, -5.4, 1.4] });
const r1 = avaliar(m, g1);
const q = r1.saidas.get('div').q;
ok(q.length === 30 && perto(q[0].du, 10 / 30) && q.every((x) => x.c[1] < -5), 'dividir parede: 30 quadros, do lado de fora (face externa automática)');
const t = r1.saidas.get('atr').t;
ok(t.length === 30 && Math.min(...t) < 0.1 && Math.max(...t) === 1, 'atrator: perto do ponto ≈ 0, longe = 1');
const rot = r1.saidas.get('rmp').r;
ok(perto(Math.max(...rot), 80 * (1 - Math.min(...t)), 1e-9) && perto(Math.min(...rot), 0), 'remapear invertido: as lâminas perto do atrator giram até 80°');
ok(r1.saidas.get('br').g.n === 30 && r1.saidas.get('br').g.malha.pos.length / 9 === 30 * 12, 'brises: 30 lâminas (12 triângulos cada)');
const g2 = exemplo('paineisOnda', { parede: ids.w });
const r2 = avaliar(m, g2);
ok(r2.saidas.get('pn').g.n === 14 * 6 && r2.saidas.get('rmp').r.every((a) => a >= 0.1 - 1e-9 && a <= 0.8 + 1e-9), 'painéis em onda: 84 painéis, abertura entre 0,10 e 0,80');
// lista curta e número se combinam; ciclo não trava
const g3 = { nos: [novoNo('serie', 0, 0, 's'), novoNo('remapear', 0, 0, 'r'), novoNo('remapear', 0, 0, 'r2')], fios: [{ de: 's', sai: 'l', para: 'r', ent: 't' }, { de: 'r2', sai: 'r', para: 'r2', ent: 't' }] };
g3.nos[0].p.n = 3; g3.nos[1].p.max = 2;
const r3 = avaliar(m, g3);
ok(r3.saidas.get('r').r.join() === '0,2,4', 'remapear recebe a lista da série');
ok(r3.saidas.has('r2'), 'um nó ligado a si mesmo não trava a avaliação');
ok(Object.values(TIPOS).every((T) => T.nome && T.cat && Array.isArray(T.params)), `${Object.keys(TIPOS).length} tipos de nó, todos com nome, categoria e parâmetros`);

// ---- elemento paramétrico no modelo ----
let prm, prm2;
m.operar('p', (d) => { prm = m.criarParam(d, g1, { level: 'N0' }); prm2 = m.criarParam(d, exemplo('brisesSuperficie', { nurbs: ids.onda })); });
const geos = construirTudo(m);
ok(geos.get(prm).pecas === 30 && geos.get(prm).material === 'M-MAD' && geos.get(prm2).pecas === 16, 'o elemento mostra o resultado vivo do grafo (30 brises, 16 na superfície)');
m.operar('colunas', (d) => { d.grafos[m.el(prm).grafo].nos.find((n) => n.id === 'cols').p.valor = 50; });
ok(geometriaParam(m, m.el(prm)).pecas === 50, 'mudou o número de colunas: 50 brises');
m.undo();
ok(geometriaParam(m, m.el(prm)).pecas === 30, 'desfazer volta a 30');
m.operar('apagar parede', (d) => { delete d.elements[ids.w]; });
ok(geometriaParam(m, m.el(prm)).pecas === 0, 'sem a parede, o paramétrico fica vazio (sem erro)');
m.undo();

// ---- IFC ----
for (const esq of ['IFC2X3', 'IFC4', 'IFC4X3']) {
  const tx = exportarIFC(m, construirTudo(m), { esquema: esq, data: new Date('2026-11-30T12:00:00Z') }).split('\n');
  const tem = (n) => tx.filter((l) => l.includes('=' + n + '(')).length;
  ok(esq === 'IFC2X3' ? tem('IFCBUILDINGELEMENTPROXY') >= 5 : tem('IFCSHADINGDEVICE') === 2 && tem('IFCBUILDINGELEMENTPROXY') === 3, `${esq}: brises ${esq === 'IFC2X3' ? 'e superfícies como proxy' : 'como IfcShadingDevice, superfícies como proxy'}`);
}

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
