import { Modelo } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { formaEmLaje, formaEmParedes, classificar, reconhecer, retanguloMinimo } from '../js/edicao.js';
import { exportarIFC } from '../js/ifc.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-3) => Math.abs(a - b) < t;
const vol = (pos) => { let v = 0; for (let i = 0; i < pos.length; i += 9) { const a = [pos[i], pos[i+1], pos[i+2]], b = [pos[i+3], pos[i+4], pos[i+5]], c = [pos[i+6], pos[i+7], pos[i+8]];
  v += (a[0]*(b[1]*c[2]-b[2]*c[1]) - a[1]*(b[0]*c[2]-b[2]*c[0]) + a[2]*(b[0]*c[1]-b[1]*c[0])) / 6; } return v; };

const m = new Modelo();
const f = m.operar('forma', (d) => m.criarForma(d, [[0, 0], [6, 0], [6, 4], [0, 4]]));
let g = construirTudo(m).get(f);
ok(g && perto(g.area, 24) && g.h === 0, 'forma desenhada é só a face (24 m²)');
m.operar('puxar', (d) => { d.elements[f].h = 3; });
g = construirTudo(m).get(f);
ok(perto(vol(g.solid.pos), 72, 1e-2), 'puxar 3 m: volume 72 m³ com as faces para fora');
m.operar('baixo', (d) => { d.elements[f].h = -1; });
g = construirTudo(m).get(f);
ok(perto(vol(g.solid.pos), 24, 1e-2) && perto(g.z0, -1), 'empurrar para baixo (−1 m) também funciona');
m.undo();
ok(exportarIFC(m, construirTudo(m)).includes("'Forma de estudo'"), 'a forma vai para o IFC');

const ps = m.operar('paredes', (d) => formaEmParedes(m, d, f, 'ALV-19'));
const gp = construirTudo(m);
const L = ps.reduce((s, id) => s + gp.get(id).L, 0);
ok(ps.length === 4 && !m.el(f) && ps.every((id) => m.el(id).height === 3), 'forma vira 4 paredes com a altura da forma');
ok(perto(m.el(ps[0]).a[0], 0.095) && perto(m.el(ps[0]).a[1], 0.095), 'o eixo entra meia espessura: a face de fora fica no contorno');
m.undo();
const lj = m.operar('laje', (d) => { d.elements[f].h = 0.12; return formaEmLaje(m, d, f); });
ok(lj.length === 1 && m.el(lj[0]).cls === 'slab' && m.tipoLaje(m.el(lj[0]).type).id === 'LJ-12' && perto(m.el(lj[0]).offset, 0.12), 'forma de 12 cm vira laje maciça 12 cm com o topo no alto');

// retângulo mínimo girado
const ang = 0.5, R = (x, y) => [x * Math.cos(ang) - y * Math.sin(ang), x * Math.sin(ang) + y * Math.cos(ang)];
const r = retanguloMinimo([R(0, 0), R(5, 0), R(5, 0.15), R(0, 0.15), R(2, 0.1)]);
ok(perto(r.comp, 5) && perto(r.larg, 0.15), 'retângulo mínimo acha 5,00 × 0,15 numa peça girada');

// reconhecimento de peças (caixas como viriam do SketchUp)
const caixa = (x0, y0, z0, x1, y1, z1) => { const p = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) p.push(x, y, z); return new Float32Array(p); };
ok(classificar(caixa(0, 0, 0, 4, 0.14, 2.8), 0).tipo === 'parede', 'placa em pé, fina: parede');
ok(classificar(caixa(0, 0, 2.8, 5, 4, 2.92), 0).tipo === 'laje', 'placa deitada, fina: laje');
ok(classificar(caixa(0, 0, 0, 2, 2, 2), 0).tipo === 'forma', 'bloco: forma de estudo');
const m2 = new Modelo();
const pid = m2.operar('peça', (d) => { d.elements.X = { id: 'X', cls: 'mesh', level: 'N0', name: 'Parede SKP', layer: 'L-REF' }; return 'X'; });
const rr = m2.operar('reconhecer', (d) => reconhecer(m2, d, pid, caixa(1, 2, 0, 5, 2.17, 2.7)));
const w = m2.el(rr.id);
ok(rr.tipo === 'parede' && perto(m2.tipoParede(w.type).thickness, 0.17) && perto(w.height, 2.7) && perto(w.a[1], 2.085) && w.name === 'Parede SKP',
  'peça do SketchUp vira parede de 17 cm (tipo novo), 2,70 m, eixo no meio e o nome mantido');
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
