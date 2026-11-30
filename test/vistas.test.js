import { Modelo } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { camCorte, fachadasAuto, resolverCota, desenhoCota, cotarParede, pontoRef } from '../js/vistas.js';
import { moverElementos } from '../js/edicao.js';
import { exportarPDF } from '../js/pdf.js';
import { casaExemplo } from '../js/exemplo.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

const c = camCorte({ a: [0, 0], b: [10, 0] });
ok(perto(c.n[0], 0) && perto(c.n[1], -1) && c.cortar, 'corte a→b olha para a direita da linha (as setas) e corta');
ok(!camCorte({ a: [0, 0], b: [1, 0], kind: 'fachada' }).cortar, 'fachada não corta');
const fs = fachadasAuto([[0, 0, 0], [10, 8, 3]], 0);
ok(fs.map((f) => f.name).join() === 'Fachada Sul,Fachada Leste,Fachada Norte,Fachada Oeste', 'quatro fachadas com o nome pelo norte');
ok(fachadasAuto([[0, 0, 0], [10, 8, 3]], 90)[0].name === 'Fachada Oeste', 'com o norte girado 90°, a de baixo vira Oeste');
for (const f of fs) { const k = camCorte(f); const centro = [5, 4], d = (centro[0] - f.a[0]) * k.n[0] + (centro[1] - f.a[1]) * k.n[1]; if (d <= 0) ok(false, `${f.name} olha para dentro do modelo`); }
ok(true, 'todas as fachadas olham para o modelo');

const m = new Modelo(casaExemplo());
const w0 = m.elementos.find((e) => e.cls === 'wall' && e.a[0] === 0 && e.a[1] === 0 && e.b[0] === 10).id;
const ids = m.operar('cotar', (d) => cotarParede(m, d, w0));
ok(ids.length === 8, `cotar a parede de 10 m com 3 vãos: 7 trechos + o total (${ids.length})`);
const soma = ids.slice(0, -1).reduce((s, id) => { const [a, b] = resolverCota(m, m.el(id)); return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
const [ta, tb] = resolverCota(m, m.el(ids[ids.length - 1]));
ok(perto(soma, 10, 1e-6) && perto(Math.hypot(tb[0] - ta[0], tb[1] - ta[1]), 10), 'os trechos somam 10,00 = a cota total');
// cota presa: a parede cresce e a cota acompanha; a porta anda e a cota da porta acompanha
const porta = m.elementos.find((e) => e.cls === 'opening' && e.wall === w0 && m.medidasAbertura(e).kind === 'door');
const cp = ids.find((id) => m.el(id).refA?.id === porta.id);
const [pa0] = resolverCota(m, m.el(cp));
m.operar('porta', (d) => { d.elements[porta.id].s += 0.5; });
const [pa1] = resolverCota(m, m.el(cp));
ok(perto(pa1[0] - pa0[0], 0.5, 1e-9), 'a porta anda 50 cm e a cota da porta vai junto');
m.operar('esticar', (d) => { for (const o of Object.values(d.elements)) if (o.cls === 'wall') for (const k of ['a', 'b']) if (o[k][0] === 10 && o[k][1] === 0) o[k] = [11, 0]; });
const [t2a, t2b] = resolverCota(m, m.el(ids[ids.length - 1]));
ok(perto(Math.hypot(t2b[0] - t2a[0], t2b[1] - t2a[1]), 11), 'a parede vai a 11 m e a cota total vira 11,00 sozinha');
ok(pontoRef(m, { id: 'nao-existe', k: 'a' }) === null && resolverCota(m, { a: [0, 0], b: [1, 0], refA: { id: 'x', k: 'a' } })[0][0] === 0, 'referência apagada: a cota fica nos pontos guardados');
const dc = desenhoCota([5, 0], [0, 0], 0.6);
ok(dc && perto(dc.valor, 5) && Math.abs(dc.ang) <= Math.PI / 2 + 1e-9 && dc.segs.length === 5, 'desenho da cota: linha, 2 chamadas, 2 traços; texto nunca de cabeça para baixo');

// prancha de corte com imagem (JPEG mínimo de 1 × 1)
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const r = exportarPDF(m, construirTudo(m), { formato: 'A3', niveis: ['N0'], cortes: [{ nome: 'Corte AA', jpeg, wpx: 1, hpx: 1, larguraM: 12, alturaM: 4, escala: 50, z0: -0.4, niveis: [{ nome: 'Térreo', cota: 0 }, { nome: 'Pavimento 1', cota: 3 }] }] });
const txt = Array.from(r.bytes, (b) => String.fromCharCode(b)).join('');
const xref = parseInt(txt.match(/startxref\n(\d+)/)[1], 10);
const linhas = txt.slice(xref).split('\n').slice(2).filter((l) => / 00000 n $/.test(l));
ok(r.paginas === 2 && txt.includes('/Subtype /Image') && txt.includes('/Filter /DCTDecode') && txt.includes('/Im1 Do') && txt.includes('(CORTE AA)'), 'prancha do corte: imagem JPEG em escala, título e carimbo');
ok(linhas.every((l, i) => txt.startsWith(`${i + 1} 0 obj`, parseInt(l, 10))), 'xref certa com a imagem binária');
ok(txt.includes('(A01/02)') && txt.includes('(A02/02)'), 'numeração das pranchas: planta e corte');
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
