// 0.6: cobertura, escada, guarda-corpo, parede cortina e terreno
import { Modelo, novoDocumento, migrar } from '../js/model.js';
import { construirTudo, quantitativos } from '../js/geom.js';
import { calculoEscada, delaunay, ladosAtivos } from '../js/construcao.js';
import { exportarIFC } from '../js/ifc.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-3) => Math.abs(a - b) < t;

const m = new Modelo(novoDocumento());
const ret = [[0, 0], [10, 0], [10, 8], [0, 8]];
const ids = {};
m.operar('t', (d) => {
  ids.q = m.criarCobertura(d, ret, { kind: 'quatro', slope: 30, beiral: 0.5 });
  ids.d = m.criarCobertura(d, ret, { kind: 'duas', slope: 30, beiral: 0.5, lado: 0 });
  ids.u = m.criarCobertura(d, ret, { kind: 'uma', slope: 10, beiral: 0.5, lado: 0 });
  ids.p = m.criarCobertura(d, ret, { kind: 'plana', beiral: 0 });
  ids.er = m.criarEscada(d, [0, 0], [1, 0], { kind: 'reta' });
  ids.eu = m.criarEscada(d, [5, 0], [1, 0], { kind: 'U' });
  ids.el = m.criarEscada(d, [9, 0], [0, 1], { kind: 'L' });
  ids.gv = m.criarGuardaCorpo(d, [[0, 0], [3, 0], [3, 2]], { kind: 'vidro' });
  ids.gb = m.criarGuardaCorpo(d, [[0, 0], [3, 0]], { kind: 'barras' });
  ids.c = m.criarCortina(d, [0, 0], [6, 0]);
  ids.t = m.criarTerreno(d, [[0, 0, 0], [20, 0, 0], [20, 15, 3], [0, 15, 2]], { pontos: [[10, 7, 4]] });
});
const g = construirTudo(m);
const G = (k) => g.get(ids[k]);

// cobertura: base no topo do térreo (3,00); cumeeira = 30 % × meia largura (4 m) = 1,20
ok(G('q').aguas === 4 && perto(G('q').cumeeira, 1.2) && perto(G('q').z1, 4.2), 'quatro águas: cumeeira 1,20 m acima da base');
ok(perto(G('q').areaProjecao, 11 * 9) && perto(G('q').area, 99 * Math.hypot(1, 0.3), 1e-2), 'área inclinada = projeção ÷ cos α (com beiral de 0,5 m)');
ok(G('d').aguas === 2 && perto(G('d').cumeeira, 1.2) && G('d').plan.length === 5, 'duas águas: cumeeira no meio, contorno + 1 linha de cumeeira na planta');
ok(G('q').plan.length === 4 + 5, 'quatro águas: contorno + 4 espigões + cumeeira na planta');
ok(G('u').aguas === 1 && perto(G('u').cumeeira, 0.1 * 8.5), 'uma água: sobe 10 % ao longo de 8 m + beiral');
ok(G('p').aguas === 0 && perto(G('p').area, 80), 'plana: área = contorno');
ok(ladosAtivos(ret, 'duas', -1).join() === 'true,false,true,false', 'duas águas pelos lados mais compridos');
const zq = G('q').zEm;
ok(perto(zq([5, 4]), 4.2) && perto(zq([0, 4]), 3) && perto(zq([-0.5, 4]), 2.85), 'altura da água: 3,00 na parede, 2,85 no beiral, 4,20 na cumeeira');

// escada: 3,00 m → 18 espelhos de 16,7 cm e piso de 30,2 cm (Blondel 63,5)
const c = calculoEscada(3);
ok(c.n === 18 && perto(c.e, 1 / 6) && perto(c.p, 0.302) && c.ok, 'cálculo: 18 × 16,7 cm, piso 30,2 cm, Blondel ok');
ok(!calculoEscada(3, 0.2).ok === false || calculoEscada(3, 0.2).e <= 0.2, 'espelho alvo respeitado');
ok(perto(G('er').comprimento, 17 * 0.302) && G('er').degraus === 18, 'escada reta: 17 pisos');
ok(G('eu').lances === 2 && perto(G('eu').comprimento, 2 * 8 * 0.302), 'escada em U: dois lances de 8 pisos e um patamar');
ok(G('el').lances === 2 && G('el').pegadas.length === 3, 'escada em L: dois lances e o patamar');
const zs = (k) => { const p = G(k).solid.pos; let mn = Infinity, mx = -Infinity; for (let i = 2; i < p.length; i += 3) { mn = Math.min(mn, p[i]); mx = Math.max(mx, p[i]); } return [mn, mx]; };
ok(perto(zs('er')[0], 0) && perto(zs('er')[1], 3), 'a escada vai do piso (0,00) ao nível de cima (3,00)');
const vol = (k) => { const p = G(k).solid.pos; let v = 0; for (let i = 0; i < p.length; i += 9) { const a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], c = [p[i + 6], p[i + 7], p[i + 8]];
  v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; } return v; };
ok(vol('er') > 1.2 && vol('eu') > 1.2 && vol('el') > 1.2, `sólidos fechados com faces para fora (volumes ${['er', 'eu', 'el'].map((k) => vol(k).toFixed(2)).join(', ')} m³)`);
ok(perto(zs('eu')[1], 3) && perto(zs('el')[1], 3), 'L e U chegam ao nível de cima');

// guarda-corpo
ok(perto(G('gv').L, 5) && G('gv').glass && perto(G('gv').z1, 1.1), 'guarda-corpo de vidro: 5 m, 1,10 m');
ok(!G('gb').glass && G('gb').solid.pos.length / 9 > 25 * 12 * 0.8, 'guarda-corpo de barras: barras a cada 12 cm');

// parede cortina: 6 m / 1,25 → 5 módulos; 3 m / 1,5 → 2 faixas
ok(G('c').paineis === 10 && G('c').montantes === 6 && G('c').travessas === 3 && perto(G('c').area, 18), 'cortina: 5 × 2 painéis, 6 montantes, 3 travessas');
ok(G('c').glass.pos.length > 0 && G('c').solid.pos.length > 0, 'cortina: caixilho e vidro');

// terreno
ok(delaunay([[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]]).length === 4, 'Delaunay: quadrado com ponto central → 4 triângulos');
ok(G('t').triangulos === 4 && perto(G('t').area, 300) && G('t').zMax === 4, 'terreno: 4 triângulos, 300 m², cota máxima 4');
ok(perto(G('t').zEm([10, 7]), 4) && perto(G('t').zEm([0, 0]), 0), 'terreno: cota interpolada nos pontos');
ok(G('t').curvas === 3, 'curvas de nível de 1 em 1 m (1, 2 e 3; o 4 é o topo)');

// edição: mover, girar e espelhar valem para as novas classes
{
  const { girar, espelhar, copiar } = await import('../js/edicao.js');
  const m2 = new Modelo(novoDocumento());
  let e1, c1;
  m2.operar('t', (d) => { e1 = m2.criarEscada(d, [0, 0], [1, 0], { kind: 'L' }); c1 = m2.criarCobertura(d, ret, {}); m2.criarTerreno(d, [[0, 0, 1], [5, 0, 1], [5, 5, 2]], {}); });
  const v0 = construirTudo(m2).get(e1).area;
  m2.operar('girar', (d) => girar(d, m2.elementos.map((e) => e.id), [0, 0], Math.PI / 2));
  const s = m2.el(e1), t = m2.elementos.find((e) => e.cls === 'terrain');
  ok(perto(s.dir[0], 0) && perto(s.dir[1], 1) && perto(m2.el(c1).pts[1][1], 10) && t.pts[2][2] === 2, 'girar 90°: a escada sobe em y, a cobertura gira, o terreno guarda as cotas');
  m2.operar('esp', (d) => espelhar(m2, d, [e1], [0, 0], [0, 1]));
  ok(m2.el(e1).vira === -1 && perto(construirTudo(m2).get(e1).area, v0), 'espelhar a escada em L troca o lado da volta');
  let novos;
  m2.operar('cp', (d) => { novos = copiar(m2, d, [c1, e1], (p) => [p[0] + 20, p[1]]); });
  ok(novos.length === 2 && novos.every((id) => /^(COB|ESC)-/.test(id)), 'copiar cria COB e ESC novos');
}
// quantitativos e migração
const q = quantitativos(m, g);
ok(['roof', 'stair', 'railing', 'curtain', 'terrain'].every((k) => q.some((l) => l.cls === k)), 'quantitativos das cinco classes');
const velho = novoDocumento(); delete velho.curtainTypes; velho.layers = velho.layers.slice(0, 8); velho.materials = velho.materials.slice(0, 12);
const mig = migrar(velho);
ok(mig.curtainTypes.length === 4 && mig.layers.some((l) => l.id === 'L-COB') && mig.materials.some((x) => x.id === 'M-TEL'), 'arquivos antigos ganham perfis, camadas e materiais novos');

// IFC nos três esquemas
const nargs = (l) => { const s = l.slice(l.indexOf('(') + 1, l.lastIndexOf(')')); let n = 1, p = 0, qq = false;
  for (const ch of s) { if (ch === "'") qq = !qq; else if (!qq && ch === '(') p++; else if (!qq && ch === ')') p--; else if (!qq && p === 0 && ch === ',') n++; } return n; };
const AR = { IFC2X3: { IFCROOF: 9, IFCSTAIR: 9, IFCRAILING: 9, IFCCURTAINWALL: 8, IFCBUILDINGELEMENTPROXY: 9 }, IFC4: { IFCROOF: 9, IFCSTAIR: 9, IFCRAILING: 9, IFCCURTAINWALL: 9, IFCGEOGRAPHICELEMENT: 9 } };
AR.IFC4X3 = AR.IFC4;
for (const esq of ['IFC2X3', 'IFC4', 'IFC4X3']) {
  const t = exportarIFC(m, g, { esquema: esq, data: new Date('2026-11-30T12:00:00Z') });
  const es = t.split('\n').filter((l) => /^#\d+=/.test(l));
  const idsE = new Set(es.map((l) => l.match(/^#(\d+)/)[1]));
  const refs = [...t.matchAll(/#(\d+)(?![=\d])/g)].every((r) => idsE.has(r[1]));
  const conta = (n) => es.filter((l) => l.includes('=' + n + '(')).length;
  const erros = es.filter((l) => { const n = l.match(/^#\d+=(\w+)\(/)[1]; return AR[esq][n] && nargs(l) !== AR[esq][n]; });
  const terr = esq === 'IFC2X3' ? 'IFCBUILDINGELEMENTPROXY' : 'IFCGEOGRAPHICELEMENT';
  ok(refs && !erros.length && conta('IFCROOF') === 4 && conta('IFCSTAIR') === 3 && conta('IFCRAILING') === 2 && conta('IFCCURTAINWALL') === 1 && conta(terr) === 1,
    `${esq}: cobertura, escada, guarda-corpo, cortina e terreno ${erros.map((l) => l.slice(0, 40)).join(' ')}`);
  ok(es.some((l) => l.includes('HALF_TURN_STAIR')) && es.some((l) => l.includes('HIP_ROOF')) && es.some((l) => /IFCRELCONTAINEDINSPATIALSTRUCTURE\(.*\),#\d+\);$/.test(l)), `${esq}: tipos (meia-volta, quatro águas) e terreno no IfcSite`);
}

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
