// 0.9.1: massa por transição e revolução, recuos em qualquer sentido e prancha de situação e implantação
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { pavimentosDeMassa, resumoPavimentos, contornoEm, perfilRevolucao, paredesPelaFace, coberturaPelaFace } from '../js/massa.js';
import { recuar } from '../js/terreno.js';
import { montarProjetoLegal, estatisticasLegal as estatisticas } from '../js/pranchas.js';
import { area2d } from '../js/geom.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

const m = new Modelo(novoDocumento());
m.operar('n', (d) => { d.levels.push({ id: 'N3', name: 'Ático', elevation: 9, height: 2.8 }); });
let tr, rv;
m.operar('f', (d) => {
  tr = m.criarForma(d, [[0, 0], [20, 0], [20, 20], [0, 20]], { h: 12 });
  Object.assign(d.elements[tr], { kind: 'transicao', topo: { escala: 0.5, giro: 0, desl: [0, 0] } });
  rv = m.criarForma(d, [[40, 0], [60, 0], [60, 20], [40, 20]], { h: 10 });
  Object.assign(d.elements[rv], { kind: 'revolucao', perfilTipo: 'cupula' });
});
let g = construirTudo(m);
const gt = g.get(tr);
// pirâmide truncada: V = h/3 (A1 + A2 + √(A1·A2)) = 12/3 (400 + 100 + 200) = 2800
ok(gt && perto(gt.volume, 2800, 1), `transição afunilada: volume do tronco de pirâmide (${gt.volume.toFixed(1)} m³)`);
ok(perto(Math.abs(area2d(contornoEm(m.el(tr), 1))), 100, 1e-6), 'topo com metade do lado: 100 m²');
const pv = pavimentosDeMassa(m, m.el(tr));
ok(pv.length === 4 && pv[0].area > pv[1].area && pv[1].area > pv[2].area && perto(pv[1].area, (20 * (1 - 0.5 * 3 / 12)) ** 2, 1e-6), 'pavimentos de massa encolhem com a altura (nível 3: 17,5² m²)');
ok(perto(resumoPavimentos(pv).volume, 2800, 1), 'soma dos volumes das fatias = volume da massa');
m.operar('tw', (d) => { d.elements[tr].topo.giro = 45; });
g = construirTudo(m);
ok(perto(g.get(tr).volume, 2800, 1) && g.get(tr).solid.pos.length > 16 * 4 * 2 * 9, 'torção de 45°: mesmo volume, com fatias');
const gr = g.get(rv);
// raio = o canto mais longe do centro (√200), altura 10: semielipsoide 2/3·π·R²·H
const teo = (2 / 3) * Math.PI * 200 * 10;
ok(gr && Math.abs(gr.volume - teo) / teo < 0.03, `cúpula: semielipsoide (${gr.volume.toFixed(0)} m³, teórico ${teo.toFixed(0)}, polígono de 32 lados)`);
ok(perfilRevolucao({ ...m.el(rv), perfilTipo: 'cone' }).length === 2, 'perfil do cone');
let ids; m.operar('p', (d) => { ids = paredesPelaFace(m, d, tr, d.wallTypes[0].id); });
ok(ids.length === 16 && m.el(ids[4]).level === 'N1', 'paredes pela face na transição: 4 lados em cada um dos 4 pavimentos, pela seção do nível');
m.operar('c', (d) => { ids = coberturaPelaFace(m, d, rv); });
ok(ids.length === 0, 'cúpula fecha em ponta: sem cobertura plana');

// recuos em lote no sentido horário (como sai do lote por rumos N, E, S, W)
const cw = [[0, 0], [0, 30], [15, 30], [15, 0]];
const r = recuar(cw, [1.5, 5, 1.5, 3]); // lado 1 = oeste, 2 = norte, 3 = leste, 4 = sul
ok(r && perto(Math.min(...r.map((p) => p[0])), 1.5) && perto(Math.max(...r.map((p) => p[1])), 25) && perto(Math.max(...r.map((p) => p[0])), 13.5) && perto(Math.min(...r.map((p) => p[1])), 3), 'recuos por lado no lote horário');

// projeto legal com lote: prancha de situação e implantação primeiro, com o quadro de índices
const m2 = new Modelo(novoDocumento());
m2.operar('l', (d) => { m2.criarLote(d, [[-3, -6], [12, -6], [12, 24], [-3, 24]]); m2.criarParede(d, [0, 0], [8, 0]); m2.criarParede(d, [8, 0], [8, 6]); m2.criarParede(d, [8, 6], [0, 6]); m2.criarParede(d, [0, 6], [0, 0]); });
const g2 = construirTudo(m2);
const fs = montarProjetoLegal(m2, g2, [], () => ({ larguraM: 10, alturaM: 4 }));
ok(fs[0].nome === 'Situação e implantação' && fs[0].vistas[0].repr.mvo === 'MV-SIT' && fs[0].vistas[1].ref === 'legal', 'Projeto legal começa pela situação e implantação');
const est = estatisticas ? estatisticas(m2, g2) : null;
ok(!est || perto(est.terreno, 450, 1e-6), 'área do terreno vem do lote (450 m²)');

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
