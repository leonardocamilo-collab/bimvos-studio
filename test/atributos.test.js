// 0.8: atributos e representação — canetas, tramas, vistas do modelo, sobreposição, propriedades, classificação
import { Modelo, novoDocumento, migrar } from '../js/model.js';
import { casaExemplo } from '../js/exemplo.js';
import { construirTudo } from '../js/geom.js';
import { exportarPDF } from '../js/pdf.js';
import { exportarIFC } from '../js/ifc.js';
import { linhasTrama, paredesExternas, sobreposicao, representacao, faixasCamadas, lerTabelaClassificacao, atributosPadrao, ehEstrutural } from '../js/atributos.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const texto = (r) => new TextDecoder('latin1').decode(r.bytes);

// ---- tramas ----
const quad = [[0, 0], [1, 0], [1, 1], [0, 1]];
const horiz = linhasTrama(quad, { tipo: 'linhas', linhas: [{ ang: 0, esp: 2 }] }, 20); // 2 mm a 1:50 = 10 cm
ok(horiz.length >= 10 && horiz.length <= 11 && horiz.every(([a, b]) => perto(a[0], 0) && perto(b[0], 1)), 'trama horizontal: 10 linhas de 1 m num quadrado de 1 m a 1:50');
const diag = linhasTrama(quad, { tipo: 'linhas', linhas: [{ ang: 45, esp: 1 }] }, 20);
ok(diag.length > 20 && diag.every(([a, b]) => [a, b].every((p) => p[0] > -1e-9 && p[0] < 1 + 1e-9 && p[1] > -1e-9 && p[1] < 1 + 1e-9)), 'diagonal recortada dentro do polígono');
const U = [[0, 0], [3, 0], [3, 3], [2, 3], [2, 1], [1, 1], [1, 3], [0, 3]];
const emU = linhasTrama(U, { tipo: 'linhas', linhas: [{ ang: 0, esp: 4 }] }, 20);
ok(emU.some(([a, b]) => a[1] > 1.5 && b[0] - a[0] < 1.01) && !emU.some(([a, b]) => a[1] > 1.5 && a[0] < 1.5 && b[0] > 1.5), 'polígono côncavo (U): par-ímpar não atravessa o vão');
const tr = linhasTrama(quad, { tipo: 'linhas', linhas: [{ ang: 0, esp: 2, traco: [1, 1] }] }, 20);
ok(tr.length > horiz.length && tr.every(([a, b]) => b[0] - a[0] <= 0.05 + 1e-9), 'tracejado: pedaços de 1 mm (5 cm a 1:50)');

// ---- documento e migração ----
const m = new Modelo(casaExemplo());
ok(m.doc.atributos.canetas.length >= 4 && m.doc.atributos.mvo.length >= 5 && m.doc.atributos.sobreposicoes.length >= 5, 'atributos padrão no documento');
ok(m.doc.materials.find((x) => x.id === 'M-BC14').trama === 'T-ALV' && m.doc.materials.find((x) => x.id === 'M-CON').trama === 'T-CON', 'trama pela categoria do material');
const velho = novoDocumento(); delete velho.atributos; delete velho.project.repr;
ok(migrar(velho).atributos && velho.project.repr.mvo === 'MV-COM', 'projeto antigo ganha os atributos e a vista completa');
let g = construirTudo(m);

// ---- paredes externas e sobreposição ----
const ext = paredesExternas(m, g), ws = m.paredes('N0');
ok(ws.slice(0, 4).every((w) => ext.has(w.id)) && ws.slice(4, 8).every((w) => !ext.has(w.id)), 'as 4 do contorno são externas, as divisórias não');
const w0 = ws[0], w5 = ws[5];
ok(sobreposicao(m, w0, { externas: ext, sobre: 'SG-CONC' }).cor === '#ff9f0a' && sobreposicao(m, w5, { externas: ext, sobre: 'SG-CONC' }).cor === '#ffd60a', 'cor conceitual: externa laranja, interna amarela');
ok(sobreposicao(m, w0, { sobre: 'SG-NADA' }) === null, 'sem sobreposição: nada muda');
m.operar('r', (d) => { d.elements[w5.id].reforma = 'demolir'; d.elements[w0.id].reforma = 'existente'; });
ok(sobreposicao(m, m.el(w5.id), { sobre: 'SG-REF' }).cor === '#ffe14d' && sobreposicao(m, m.el(w5.id), { sobre: 'SG-REF' }).tracejado, 'reforma: demolir em amarelo e tracejado');
ok(sobreposicao(m, m.el(ws[1].id), { sobre: 'SG-REF' }).cor === '#ff3b30', 'reforma: sem estado = a construir (vermelho)');
let pid; m.operar('p', (d) => { pid = m.criarPilar(d, [2, 2], { level: 'N0' }); });
ok(ehEstrutural(m, m.el(pid)) && !ehEstrutural(m, w0) && sobreposicao(m, m.el(pid), { sobre: 'SG-EST' }).cor === '#0a84ff', 'estrutural: pilar azul, alvenaria não');

// ---- camadas das paredes ----
g = construirTudo(m);
const fx = faixasCamadas(m, w0, g.get(w0.id));
ok(fx.length >= 3 && new Set(fx.map((f) => f.material)).size === 2, `faixas das camadas da parede externa (${fx.length}, entre as aberturas)`);
const larg = (f) => Math.hypot(f.pts[3][0] - f.pts[0][0], f.pts[3][1] - f.pts[0][1]);
ok(fx.filter((f) => f.material === 'Bloco cerâmico 14').every((f) => perto(larg(f), 0.14, 1e-6)), 'bloco de 14 cm no meio');

// ---- PDF por representação ----
const pdfs = {};
for (const [k, repr] of [['est', { mvo: 'MV-EST' }], ['exe', { mvo: 'MV-EXE', canetas: 'CN-EXE50' }], ['ref', { mvo: 'MV-APR', sobre: 'SG-REF' }]]) pdfs[k] = texto(exportarPDF(m, g, { formato: 'A3', escala: 50, repr }));
const linhas = (s) => (s.match(/ l S/g) || []).length;
ok(linhas(pdfs.exe) > linhas(pdfs.est) + 300, `executivo tem as tramas (${linhas(pdfs.exe)} linhas contra ${linhas(pdfs.est)})`);
ok(/1 0\.23 0\.19 rg/.test(pdfs.ref) && /1 0\.88 0\.3 rg/.test(pdfs.ref), 'reforma no PDF: vermelho e amarelo');
ok(!/Cama/.test(pdfs.exe) && representacao(m, { mvo: 'MV-EXE' }).op.mobiliario === false, 'executivo sem mobiliário');
ok(/0\.5 w/.test(pdfs.exe.replace(/(\d)\.(\d{2})\d* w/g, '$1.$2 w')) || /1\.42 w/.test(pdfs.exe), 'executivo 1:50: corte com caneta de 0,5 mm');

// ---- propriedades e classificação no IFC ----
const itens = lerTabelaClassificacao('codigo;nome\n3E.01;Paredes externas\n3E.02;Paredes internas\n');
ok(itens.length === 2 && itens[0][0] === '3E.01', 'CSV de classificação lido (cabeçalho ignorado)');
const xml = lerTabelaClassificacao('<BuildingInformation><Classification><Item><ID>A.10</ID><Name>Fundação</Name></Item></Classification></BuildingInformation>');
ok(xml.length === 1 && xml[0][1] === 'Fundação', 'XML de classificação do ArchiCAD lido');
m.operar('c', (d) => {
  d.atributos.classificacoes.find((c) => c.id === 'CL-NBR').itens = itens;
  d.elements[w0.id].props = { 'PR-FOGO': 60, 'PR-FASE': 'Etapa 1' };
  d.elements[w0.id].classif = { 'CL-NBR': '3E.01', 'CL-IFC': 'IfcWall' };
  d.elements[ws[1].id].classif = { 'CL-NBR': '3E.01' };
});
g = construirTudo(m);
for (const esq of ['IFC2X3', 'IFC4']) {
  const ifc = exportarIFC(m, g, { esquema: esq });
  ok(/IFCPROPERTYSET\([^;]*'BIMVOS_Propriedades'/.test(ifc) && /'Resist[^']*',\$,IFCREAL\(60/.test(ifc), `${esq}: conjunto BIMVOS_Propriedades com o TRRF`);
  const ref = ifc.match(/#(\d+)=IFCCLASSIFICATIONREFERENCE\(\$,'3E\.01'/);
  ok(ref && new RegExp(`IFCRELASSOCIATESCLASSIFICATION\\([^;]*\\(#\\d+,#\\d+\\),#${ref[1]}\\)`).test(ifc), `${esq}: 3E.01 associado às duas paredes`);
  ok((ifc.match(/IFCCLASSIFICATION\(/g) || []).length === 2, `${esq}: dois sistemas de classificação`);
}
ok(Object.keys(atributosPadrao()).length === 7, 'sete coleções de atributos');

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
