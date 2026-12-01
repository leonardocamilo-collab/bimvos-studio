// 0.11.1: tudo o que o Gestor de Atributos controla chega na documentação.
// Para cada atributo (canetas, tramas, vistas do modelo, sobreposição, combinação e regra, representação do elemento)
// muda-se o valor e confere-se o efeito na planta e no corte em PDF, no DXF e nas vistas do caderno de pranchas.
import { Modelo } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { casaExemplo } from '../js/exemplo.js';
import { exportarPDF } from '../js/pdf.js';
import { exportarDXF, aciDeHex } from '../js/dxf.js';
import { corteVetorial, caixaModelo } from '../js/corteVetorial.js';
import { paredesExternas, materialPorNome, hexRgb } from '../js/atributos.js';
import { conteudoFolha } from '../js/pranchas.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const PT = 72 / 25.4, n2 = (v) => (Math.round(v * 100) / 100).toString();
const RG = (h) => hexRgb(h).map(n2).join(' ');

const m = new Modelo(casaExemplo());
let g = construirTudo(m);
const cx = caixaModelo(g), ym = (cx[0][1] + cx[1][1]) / 2 + 0.3;
m.operar('c', (d) => { d.elements.SECT = { id: 'SECT', cls: 'section', kind: 'corte', name: 'Corte AA', level: 'N0', a: [cx[0][0] - 1, ym], b: [cx[1][0] + 1, ym] }; });
const refazer = () => { g = construirTudo(m); };
refazer();
const texto = (b) => Array.from(b, (x) => String.fromCharCode(x)).join('');
const planta = () => texto(exportarPDF(m, g, { niveis: ['N0'], escala: 50, formato: 'A3' }).bytes);
const corte = () => { const V = corteVetorial(m, g, m.el('SECT'), cx); return texto(exportarPDF(m, g, { niveis: [], formato: 'A3', cortes: [{ nome: 'Corte AA', vetor: V, externas: paredesExternas(m, g), larguraM: V.quadro.s1 - V.quadro.s0, alturaM: V.quadro.z1 - V.quadro.z0, escala: 50, z0: V.quadro.z0, s0: V.quadro.s0, niveis: [] }] }).bytes); };
const dxf = () => exportarDXF(m, g, { niveis: ['N0'], secoes: [m.el('SECT')], caixa: cx }).texto;
const repr = (k, v) => m.operar('r', (d) => { d.project.repr[k] = v; });
const tracos = (t) => (t.match(/ l S/g) || []).length;
const solidos = (t) => (t.match(/\nSOLID\n/g) || []).length;
const corCamada = (t, prefixo) => +(new RegExp(`LAYER\\n2\\n${prefixo}[^\\n]*\\n70\\n0\\n62\\n(\\d+)`).exec(t)?.[1] ?? -1);

// ---------- 1. CANETAS ----------
repr('mvo', 'MV-APR'); repr('sobre', 'SG-NADA');
m.operar('cn', (d) => { const cn = d.atributos.canetas.find((x) => x.id === d.project.repr.canetas) || d.atributos.canetas[0]; cn.papeis.corte = { cor: '#123456', peso: 0.77 }; cn.papeis.projecao = { cor: '#00aa00', peso: 0.21 }; });
let P = planta(), C = corte(), X = dxf();
ok(P.includes(`${RG('#123456')} RG`) && P.includes(`${n2(0.77 * PT)} w`), 'canetas → planta PDF: cor e peso do contorno cortado');
ok(C.includes(`${RG('#123456')} RG`) && C.includes(`${n2(0.77 * PT)} w`), 'canetas → corte PDF: cor e peso do contorno cortado');
ok(C.includes(`${RG('#00aa00')} RG`) && C.includes(`${n2(0.21 * PT)} w`), 'canetas → corte PDF: linhas em vista com a caneta de projeção');
ok(corCamada(X, 'A-PAREDE-PAREDES\\n') === aciDeHex('#123456') || corCamada(X, 'A-PAREDE-PAREDES') === aciDeHex('#123456'), `canetas → DXF: a camada das paredes ganha a cor da caneta (ACI ${aciDeHex('#123456')})`);

// ---------- 2. VISTAS DO MODELO (poché) ----------
m.operar('cn2', (d) => { const cn = d.atributos.canetas.find((x) => x.id === d.project.repr.canetas) || d.atributos.canetas[0]; cn.papeis.poche = { cor: '#3c3c3c', peso: 0 }; });
repr('mvo', 'MV-EST'); P = planta(); C = corte(); X = dxf();
ok(P.includes(`${RG('#3c3c3c')} rg`) && C.includes(`${RG('#3c3c3c')} rg`), 'vista "Estudo" (poché cheio) → planta e corte cheios com a cor da caneta');
const solCheio = solidos(X);
repr('mvo', 'MV-APR'); P = planta(); C = corte(); X = dxf();
ok(!C.includes(`${RG('#3c3c3c')} rg`) && tracos(C) > 0, 'vista "Aprovação" (trama do material) → o corte troca o poché pela trama');
ok(solCheio > solidos(X) && /-TRAMA\n/.test(X), `vista → DXF: cheio vira SOLID (${solCheio}); trama vira linhas na camada …-TRAMA`);
m.operar('mv', (d) => { d.atributos.mvo.push({ id: 'MV-VAZ', nome: 'Só contorno', op: { poche: 'vazio', camadas: false, mobiliario: false, ambientes: 'oculto', cotas: false, eixos: false, anotacoes: false } }); d.project.repr.mvo = 'MV-VAZ'; });
const Cv = corte(), Xv = dxf();
ok(tracos(Cv) < tracos(C) && solidos(Xv) === 0 && !/-TRAMA\n/.test(Xv), 'vista criada no Gestor ("só contorno") → nada de poché nem trama, no PDF e no DXF');

// ---------- 3. TRAMAS ----------
repr('mvo', 'MV-APR');
const nucleo = m.tipoParede(m.elementos.find((e) => e.cls === 'wall').type).layers.reduce((a, l) => (!a || l[1] > a[1] ? l : a), null)[0];
const tid = materialPorNome(m, nucleo)?.trama;
const antes = [tracos(planta()), tracos(corte()), (dxf().match(/\nLINE\n8\nA-PAREDE[^\n]*-TRAMA\n/g) || []).length];
m.operar('tr', (d) => { for (const t of d.atributos.tramas) if (t.linhas) t.linhas = t.linhas.map((l) => ({ ...l, esp: l.esp / 2 })); }); // todas: o corte pega alvenaria e concreto
const depois = [tracos(planta()), tracos(corte()), (dxf().match(/\nLINE\n8\nA-PAREDE[^\n]*-TRAMA\n/g) || []).length];
ok(depois[0] > antes[0] * 1.3, `tramas → planta PDF: metade do espaçamento, mais linhas (${antes[0]} → ${depois[0]})`);
const base = tracos(Cv); // sem trama (só contorno): o que sobra é a trama
ok(depois[1] - base > (antes[1] - base) * 1.5, `tramas → corte PDF (${antes[1] - base} → ${depois[1] - base} linhas de trama)`);
ok(depois[2] > antes[2] * 1.5, `tramas → DXF (${antes[2]} → ${depois[2]} linhas de trama)`);

// ---------- 4. SOBREPOSIÇÃO: combinação e regra ----------
repr('sobre', 'SG-CONC'); P = planta(); C = corte(); X = dxf();
ok(P.includes(`${RG('#ff9f0a')} rg`) && P.includes(`${RG('#ffd60a')} rg`), 'combinação "Cor conceitual" → planta PDF: externas laranja, internas amarelas');
ok(C.includes(`${RG('#ff9f0a')} rg`), 'combinação → corte PDF: as paredes externas cortadas em laranja');
ok(new RegExp(`\\nSOLID\\n8\\nA-PAREDE[^\\n]*-POCHE\\n62\\n${aciDeHex('#ff9f0a')}\\n`).test(X), `combinação → DXF: poché com a cor da regra (ACI ${aciDeHex('#ff9f0a')})`);
m.operar('rg', (d) => { d.atributos.regras.find((r) => r.id === 'R-EXT').entao.cor = '#00ff00'; });
ok(planta().includes(`${RG('#00ff00')} rg`) && corte().includes(`${RG('#00ff00')} rg`), 'mudar a cor da regra no Gestor muda a planta e o corte');
m.operar('cb', (d) => { d.atributos.regras.push({ id: 'R-TESTE', nome: 'Estrutura vermelha', se: { estrutural: true }, entao: { cor: '#ff0000', linha: '#880000' } }); d.atributos.sobreposicoes.push({ id: 'SG-TESTE', nome: 'Minha', regras: ['R-INT', 'R-TESTE'] }); d.project.repr.sobre = 'SG-TESTE'; });
P = planta(); C = corte();
ok(P.includes(`${RG('#ffd60a')} rg`) && !P.includes(`${RG('#00ff00')} rg`), 'combinação nova (Duplicar + marcar regras) vale só com as regras marcadas');
ok(C.includes(`${RG('#ff0000')} rg`) && C.includes(`${RG('#880000')} RG`), 'regra nova (estrutura) → corte PDF: a laje cortada em vermelho, com a linha da regra');
m.operar('dm', (d) => { d.elements[m.elementos.find((e) => e.cls === 'wall').id].reforma = 'demolir'; d.project.repr.sobre = 'SG-REF'; });
ok(planta().includes('[2 1] 0 d') && planta().includes(`${RG('#ffe14d')} rg`), 'reforma "a demolir" → amarelo tracejado na planta');
repr('sobre', 'SG-NADA');

// ---------- 5. REPRESENTAÇÃO DO ELEMENTO (Definições) ----------
const w = m.elementos.find((e) => e.cls === 'wall' && Math.abs(e.a[1] - e.b[1]) > 1); // uma parede que o corte atravessa
m.operar('re', (d) => { d.elements[w.id].repr = { fundoCorte: '#aa3300', linhaCorte: '#0000ff', pesoCorte: 0.9, tracejado: 'tracejada' }; });
C = corte(); X = dxf();
ok(C.includes(`${RG('#aa3300')} rg`) && C.includes(`${RG('#0000ff')} RG`) && C.includes(`${n2(0.9 * PT)} w`), 'Definições do elemento → corte PDF: fundo, linha e espessura próprios');
ok(new RegExp(`\\nSOLID\\n8\\nA-PAREDE[^\\n]*-POCHE\\n62\\n${aciDeHex('#aa3300')}\\n`).test(X), 'Definições do elemento → DXF: o fundo próprio no poché');

// ---------- 6. CADERNO DE PRANCHAS: cada vista com a sua representação ----------
m.operar('x', (d) => { delete d.elements[w.id].repr; d.project.repr.mvo = 'MV-APR'; });
const folha = (r) => ({ id: 'F', numero: 'A01', nome: 'T', formato: 'A3', vistas: [{ id: 'v', tipo: 'planta', ref: 'N0', x: 40, y: 40, escala: 100, repr: r }] });
const f1 = conteudoFolha(m, g, folha({ mvo: 'MV-EST' }), new Map(), 1, 1).conteudo, f2 = conteudoFolha(m, g, folha({ mvo: 'MV-APR', sobre: 'SG-CONC' }), new Map(), 1, 1).conteudo;
ok(f1.includes(`${RG('#3c3c3c')} rg`) && f2.includes(`${RG('#00ff00')} rg`) && !f1.includes(`${RG('#00ff00')} rg`), 'caderno: duas vistas da mesma planta, cada uma com a sua vista do modelo e sobreposição');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
