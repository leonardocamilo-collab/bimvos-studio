import { Modelo } from '../js/model.js';
import { construirTudo, caminho, quantitativos } from '../js/geom.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const vol = (pos) => { let v = 0; for (let i = 0; i < pos.length; i += 9) { const a = [pos[i], pos[i+1], pos[i+2]], b = [pos[i+3], pos[i+4], pos[i+5]], c = [pos[i+6], pos[i+7], pos[i+8]];
  v += (a[0]*(b[1]*c[2]-b[2]*c[1]) - a[1]*(b[0]*c[2]-b[2]*c[0]) + a[2]*(b[0]*c[1]-b[1]*c[0])) / 6; } return v; };
const m = new Modelo();
const ids = m.operar('casa', (d) => {
  const p = [[0,0],[6,0],[6,4],[0,4]];
  const w = p.map((a, i) => m.criarParede(d, a, p[(i+1)%4], { type: 'ALV-19' }));
  const meio = m.criarParede(d, [3,0], [3,4], { type: 'ALV-14' }); // T nas duas pontas
  m.criarAbertura(d, w[0], 'J-120', 1.5);
  m.criarAbertura(d, w[2], 'P-80', 1.0);
  m.criarLaje(d, p, { type: 'LJ-12', level: 'N1' });
  return { w, meio };
});
const g = construirTudo(m);
const ws = ids.w.map((id) => g.get(id));
ok(ws.every(Boolean), 'quatro paredes com geometria');
const H = 2.88, t = 0.19; // até embaixo da laje de 12 cm do nível de cima
const v0 = vol(ws[1].solid.pos);
ok(Math.abs(v0 - 4 * H * t) < 0.03, `parede sem vão, juntas em L: volume ${v0.toFixed(4)} ≈ ${(4*H*t).toFixed(4)} (normais para fora)`);
const vj = vol(ws[0].solid.pos);
const esperado = 6 * H * t - 1.2 * 1.2 * t;
ok(Math.abs(vj - esperado) < 0.03, `parede com janela: volume ${vj.toFixed(4)} ≈ ${esperado.toFixed(4)}`);
ok(ws[0].glass && ws[0].frame, 'janela com marco e vidro');
ok(ws[2].leaf && ws[2].plan.length > 10, 'porta com folha e o giro na planta');
const gm = g.get(ids.meio);
const vm = vol(gm.solid.pos);
const lm = 4 - 0.19; // em T nas duas pontas: para na face das paredes
ok(Math.abs(vm - lm * H * 0.14) < 0.01, `parede em T aparada na face: volume ${vm.toFixed(4)} ≈ ${(lm*H*0.14).toFixed(4)}`);
ok(ws[0].solid.edges.length / 6 >= 20 && ws[0].solid.edges.length / 6 < 60, `arestas da parede com janela: ${ws[0].solid.edges.length/6}`);
// arco
const m2 = new Modelo();
const wc = m2.operar('curva', (d) => m2.criarParede(d, [0,0], [4,0], { bulge: 1.0, type: 'ALV-14' }));
const cm = caminho(m2.el(wc));
const R = (16/4 + 1) / 2;
ok(Math.abs(cm.R - R) < 1e-9 && Math.abs(cm.P(cm.L/2)[1] - 1.0) < 1e-6, `arco pela flecha: R ${cm.R}, ápice em y = ${cm.P(cm.L/2)[1].toFixed(4)}`);
const gc = construirTudo(m2).get(wc);
const vc = vol(gc.solid.pos);
ok(Math.abs(vc - cm.L * 3.0 * 0.14) / vc < 0.01, // sem laje em cima: até o nível
   `parede curva: volume ${vc.toFixed(4)} ≈ ${(cm.L*3*0.14).toFixed(4)}`);
const gl = g.get(m.elementos.find((e) => e.cls === 'slab').id);
ok(Math.abs(vol(gl.solid.pos) - 24 * 0.12) < 1e-4 && Math.abs(gl.area - 24) < 1e-9, 'laje 6 × 4 × 0,12');
const q = quantitativos(m, g);
ok(q.filter((l) => l.cls === 'opening').length === 2, 'quantitativos com as aberturas');
// desfazer
m.undo();
ok(m.elementos.length === 0 && m.redo() && m.elementos.length === 8, 'desfazer e refazer a operação inteira');
ok(Math.abs(m.alturaParede(m.el(ids.w[1])) - 2.88) < 1e-9, 'parede de fora com o eixo na borda da laje também para embaixo dela');
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
