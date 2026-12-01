// 0.7.1: documentação automática (cotas externas e ambientes)
import { Modelo } from '../js/model.js';
import { casaExemplo } from '../js/exemplo.js';
import { construirTudo } from '../js/geom.js';
import { cotarPlanta, ambientesAutomaticos } from '../js/documentar.js';
import { resolverCota } from '../js/vistas.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };

const m = new Modelo(casaExemplo()); let g = construirTudo(m);
let ids = [];
m.operar('c', (d) => { ids = cotarPlanta(m, g, d, 'N0'); });
const cotas = ids.map((id) => m.el(id));
ok(cotas.length > 16, `cotas externas criadas (${cotas.length})`);
const comp = (e) => { const [p, q] = resolverCota(m, e); return Math.hypot(q[0] - p[0], q[1] - p[1]); };
const totais = cotas.filter((e) => Math.abs(e.off) > 1.2);
ok(totais.length === 4, 'uma cota total por fachada');
ok(totais.filter((e) => Math.abs(comp(e) - 10.19) < 0.01).length === 2 && totais.filter((e) => Math.abs(comp(e) - 7.69) < 0.01).length === 2, 'totais 10,19 × 7,69 (face externa)');
const sul = cotas.filter((e) => Math.abs(e.a[1] + 0.095) < 1e-6 && Math.abs(e.b[1] + 0.095) < 1e-6 && Math.abs(e.off) < 1.2);
ok(Math.abs(sul.reduce((s, e) => s + comp(e), 0) - 10.19) < 0.01, 'parciais do sul somam a total');
ok(sul.every((e) => e.off < 0), 'corrente do sul do lado de fora');
ok(cotas.every((e) => e.auto), 'cotas marcadas como automáticas');
let n2 = 0; m.operar('c2', (d) => { n2 = cotarPlanta(m, g, d, 'N0').length; });
ok(m.elementos.filter((e) => e.cls === 'dim' && e.auto).length === n2, 'refazer substitui, não duplica');

let amb = [];
m.operar('a', (d) => { amb = ambientesAutomaticos(m, g, d, 'N0'); });
const nomes = amb.map((id) => m.el(id).name);
ok(amb.length === 4, `4 ambientes fechados (${nomes.join(', ')})`);
ok(nomes.includes('Banheiro') && nomes.includes('Dormitório') && nomes.includes('Cozinha integrada'), 'nome pelo mobiliário');
ok(m.el(amb[nomes.indexOf('Banheiro')]).cat === 'molhado', 'banheiro na categoria área molhada');
g = construirTudo(m);
let mais = []; m.operar('a2', (d) => { mais = ambientesAutomaticos(m, g, d, 'N0'); });
ok(mais.length === 0, 'não repete ambientes já criados');

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
