import { Modelo } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { quadroAreas, quadroEsquadrias, estatisticasLegal, quadroLegal, conteudoFolha, exportarCaderno, montarProjetoLegal, arrumar, caixaVista, areaUtil, escalaQueCabe, novaVista } from '../js/pranchas.js';
import { detectarAmbiente } from '../js/ambientes.js';
import { fachadasAuto } from '../js/vistas.js';
import { pdfParaSvg } from '../js/svgpdf.js';
import { casaExemplo } from '../js/exemplo.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-3) => Math.abs(a - b) < t;

const m = new Modelo(casaExemplo());
let g = construirTudo(m);
const obs = m.paredes('N0').map((w) => g.get(w.id).contorno);
m.operar('ambientes', (d) => {
  for (const [nome, p, piso] of [['Cozinha', [7.5, 2], 'Porcelanato'], ['Banho', [6.5, 6], 'Cerâmica'], ['Quarto', [9, 6], '']]) m.criarAmbiente(d, detectarAmbiente(obs, p, obs.flat()).pts, { level: 'N0', name: nome });
  d.elements[Object.keys(d.elements).find((k) => d.elements[k].name === 'Cozinha')].floor = 'Porcelanato';
  d.project.terreno = { area: 300, permeavel: 60 };
});
g = construirTudo(m);

const qa = quadroAreas(m, g);
ok(qa.linhas.length === 3 && qa.total[4] === (17.088 + 6.772 + 6.066).toFixed(2).replace('.', ','), `quadro de áreas: 3 ambientes, total ${qa.total[4]} m²`);
const qe = quadroEsquadrias(m);
ok(qe.linhas.length === 7 && qe.total[4] === '12', `quadro de esquadrias: ${qe.linhas.length} tipos, 12 unidades`);
ok(qe.linhas.some((l) => l[0] === 'J-120' && l[4] === '4'), 'janelas de 120 × 120 agrupadas (4 unidades)');

const est = estatisticasLegal(m, g);
ok(est.porNivel.length === 1 && perto(est.total, 10.19 * 7.69), `área construída do térreo: ${est.total.toFixed(2)} m² (10,19 × 7,69, com as paredes; o muro do jardim fica de fora)`);
ok(perto(est.TO, est.projecao / 300) && perto(est.CA, est.total / 300) && perto(est.TP, 0.2), `TO ${(est.TO * 100).toFixed(1)}%, CA ${est.CA.toFixed(2)}, permeabilidade 20%`);
ok(quadroLegal(est).linhas.some((l) => l[0].startsWith('Taxa de ocupação') && l[1] === '26,1%'), 'quadro de estatísticas com a TO formatada');

ok(escalaQueCabe(10, 8, 200, 160) === 50 && escalaQueCabe(30, 20, 200, 160) === 200, 'escala que cabe na área');

// projeto legal de um clique
const secs = fachadasAuto([[-1.6, -1, 0], [12.2, 8.5, 3]], 0);
const folhas = montarProjetoLegal(m, g, secs, () => ({ larguraM: 14, alturaM: 4 }));
ok(folhas.length === 4 && folhas.map((f) => f.numero).join() === 'A01,A02,A03,A04', `Projeto legal: ${folhas.length} pranchas numeradas (${folhas.map((f) => f.nome).join(' | ')})`);
ok(folhas[0].vistas.length === 3 && folhas[0].vistas[0].tipo === 'planta' && folhas[1].vistas.length === 2, 'a primeira tem a planta, o quadro de áreas e as estatísticas; as fachadas vão de duas em duas');
const falsas = new Map(); for (const f of folhas) for (const v of f.vistas) if (v.tipo === 'corte') falsas.set(`${v.ref}|${v.escala}`, { larguraM: 14, alturaM: 4 });
folhas.forEach((f) => arrumar(m, g, f, falsas));
const u = areaUtil('A3');
let dentro = true;
for (const f of folhas) for (const v of f.vistas) { const b = caixaVista(m, g, v, falsas.get(`${v.ref}|${v.escala}`)); if (b.x0 < u.x0 - 1 || b.x1 > u.x1 + 1 || b.y0 < u.y0 - 40 || b.y1 > u.y1 + 1) dentro = false; }
ok(dentro, 'arrumar: todas as vistas dentro da área útil da folha');
// sobreposição entre vistas da mesma folha
let sobre = false;
for (const f of folhas) { const bs = f.vistas.map((v) => caixaVista(m, g, v, falsas.get(`${v.ref}|${v.escala}`))); for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], b = bs[j]; if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) sobre = true; } }
ok(!sobre, 'arrumar: as vistas não se sobrepõem');

// folha com escalas diferentes → "INDICADA"
const fm = { id: 'X', numero: 'A09', nome: 'Mista', formato: 'A3', vistas: [novaVista('planta', 'N0', 50, 150, 170), novaVista('planta', 'N0', 100, 330, 170)] };
const cf = conteudoFolha(m, g, fm, new Map(), 1, 1, secs);
ok(cf.escala === 'INDICADA' && cf.conteudo.includes('(INDICADA)'), 'carimbo mostra "INDICADA" com escalas diferentes');
// caderno em PDF
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const imgs = new Map([...falsas.keys()].map((k) => [k, { jpeg, wpx: 1, hpx: 1, larguraM: 14, alturaM: 4, escala: +k.split('|')[1], z0: -0.4, niveis: [{ nome: 'Térreo', cota: 0 }] }]));
const r = exportarCaderno(m, g, folhas, imgs, secs);
const txt = Array.from(r.bytes, (b) => String.fromCharCode(b)).join('');
const xref = parseInt(txt.match(/startxref\n(\d+)/)[1], 10);
const lx = txt.slice(xref).split('\n').slice(2).filter((l) => / 00000 n $/.test(l));
ok(r.paginas === 4 && (txt.match(/\/Subtype \/Image/g) || []).length === 4 && lx.every((l, i) => txt.startsWith(`${i + 1} 0 obj`, parseInt(l, 10))), 'caderno em PDF: 4 pranchas, 4 imagens de fachada, xref certa');
ok(txt.includes('(QUADRO DE \\301REAS)') && txt.includes('(ESTAT\\315STICAS DO PROJETO)') && txt.includes('(A01/04)'), 'quadros com título em caixa alta e numeração A01/04');

// prévia SVG fiel ao PDF
const svg = pdfParaSvg(cf.conteudo, 420, 297, []);
ok(svg.startsWith('<svg') && svg.includes('INDICADA') && (svg.match(/<path /g) || []).length > 50 && svg.includes('BIMVOS STUDIO'), `prévia SVG da prancha (${(svg.match(/<path /g) || []).length} traços)`);
const s2 = pdfParaSvg('BT /F2 10 Tf 10 20 Td (T\\351rreo \\(1\\)) Tj ET', 100, 100);
ok(s2.includes('>Térreo (1)<') && s2.includes('font-weight="700"'), 'texto WinAnsi com acentos e parênteses volta certo na prévia');
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
