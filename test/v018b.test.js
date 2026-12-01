// 0.18.1: faces como no SketchUp — o triângulo clicado e os coplanares ligados a ele
import { faceNoPonto, orientacao } from '../js/faces.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
// caixa 2 × 1 × 3 (duas triangulações por face) + um quadrado solto no mesmo plano da face y=0, longe
const q = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
const P = [
  ...q([0, 0, 0], [2, 0, 0], [2, 0, 3], [0, 0, 3]), // frente (y = 0, normal −y)
  ...q([0, 0, 3], [2, 0, 3], [2, 1, 3], [0, 1, 3]), // topo
  ...q([5, 0, 0], [6, 0, 0], [6, 0, 1], [5, 0, 1]), // quadrado solto, coplanar à frente
];
const malha = { pos: new Float32Array(P) };
const n = [0, -1, 0];
const f = faceNoPonto(malha, { i: 0, n, p: [1, 0, 1] });
ok(f && Math.abs(f.area - 6) < 1e-6, `face da frente: 2 triângulos, área ${f?.area}`);
ok(f.bordas.length === 4, 'borda da face: 4 arestas (a diagonal interna fica de fora)');
const g = faceNoPonto(malha, { i: 36, n, p: [5.5, 0, 0.5] });
ok(g && Math.abs(g.area - 1) < 1e-6 && g.chave === f.chave, 'quadrado no mesmo plano é outra face (não está ligado)');
const t = faceNoPonto(malha, { i: 18, n: [0, 0, 1], p: [1, 0.5, 3] });
ok(t && Math.abs(t.area - 2) < 1e-6, 'topo: área 2');
ok(orientacao([0, -1, 0]).startsWith('Sul') && orientacao([0, 0, 1]).startsWith('Topo') && orientacao([1, 0, 0]).startsWith('Leste'), 'orientação da face');
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
