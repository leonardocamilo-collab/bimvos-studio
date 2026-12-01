// 0.7.2: sistema de grelha, Siga-me, cotas de altura no corte e licenças educacionais
import { Modelo, novoDocumento } from '../js/model.js';
import { casaExemplo } from '../js/exemplo.js';
import { construirTudo } from '../js/geom.js';
import { eixosGrelha, lerEspacamentos, nomeEixo, cruzamentosGrelha, desenhoGrelha } from '../js/grelha.js';
import { geometriaVarredura, contornoPerfil } from '../js/varredura.js';
import { cotasAltura } from '../js/documentar.js';
import { exportarIFC } from '../js/ifc.js';
import { exportarPDF } from '../js/pdf.js';
import { gerarCodigo, validarCodigo, ativarLicenca, estadoLicenca } from '../js/licenca.js';
import { moverElementos } from '../js/edicao.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

// ---- grelha ----
ok(JSON.stringify(lerEspacamentos('4 4,5 3x2')) === '[4,4.5,2,2,2]', 'espaçamentos: "4 4,5 3x2"');
ok(nomeEixo('A', 2) === 'C' && nomeEixo('A', 26) === 'AA' && nomeEixo('1', 3) === '4', 'nomes: C, AA, 4');
const eixos = eixosGrelha({ origem: [0, 0], x: [5.6, 2.3, 2.1], y: [3.6, 0.6, 3.3], ext: 1.5 });
ok(eixos.length === 8, '4 + 4 eixos');
ok(eixos[0].nome === '1' && eixos[4].nome === 'A' && perto(eixos[3].a[0], 10, 1e-9), 'eixo 4 em x = 10');
const m = new Modelo(casaExemplo());
let gid; m.operar('g', (d) => { gid = m.criarGrelha(d, eixos, { level: 'N0' }); });
const cr = cruzamentosGrelha(m.el(gid));
ok(cr.length === 16 && cr.some((c) => c.nome === '2-B' && perto(c.p[0], 5.6) && perto(c.p[1], 3.6)), '16 cruzamentos; 2-B em (5,6; 3,6)');
const dg = desenhoGrelha(m.el(gid));
ok(dg.textos.length === 16 && dg.tracos.length > 40, 'duas bolhas por eixo e traço-ponto');
m.operar('mv', (d) => moverElementos(d, [gid], [1, 0]));
ok(perto(m.el(gid).eixos[0].a[0], 1), 'mover a grelha move os eixos');

// ---- Siga-me ----
let sid; m.operar('s', (d) => { sid = m.criarVarredura(d, [[0, 0], [10, 0], [10, 7.5], [0, 7.5]], { level: 'N0', fechado: true, kind: 'platibanda', w: 0.19, h: 0.8, z: 2.88 }); });
let g = construirTudo(m);
const gs = g.get(sid);
ok(gs && perto(gs.L, 35, 1e-9), 'platibanda: 35 m de caminho');
ok(perto(gs.z0, 2.88, 1e-9) && gs.z1 > 3.6, 'platibanda sobre a parede (2,88 a 3,71)');
ok(gs.volume > 35 * 0.19 * 0.8, 'volume com o rufo');
const xs = gs.solid.pos.filter((_, i) => i % 3 === 0);
ok(Math.max(...xs) > 10.15 && Math.min(...xs) < -0.15, 'fechado e para fora (anti-horário)');
let rid; m.operar('r', (d) => { rid = m.criarVarredura(d, [[0, 0], [10, 0], [10, 7.5], [0, 7.5]], { level: 'N0', fechado: true, kind: 'rodape', w: 0.015, h: 0.07, lado: 'dentro' }); });
g = construirTudo(m);
const xr = g.get(rid).solid.pos.filter((_, i) => i % 3 === 0);
ok(Math.max(...xr) <= 10 + 1e-9 && Math.min(...xr) >= -1e-9, 'rodapé por dentro');
ok(contornoPerfil('circulo', 0.1).length === 16, 'perfil tubo: 16 lados');
let aid; m.operar('a', (d) => { aid = m.criarVarredura(d, [[0, -2], [4, -2], [4, -5]], { level: 'N0', kind: 'meiofio', w: 0.15, h: 0.3 }); });
g = construirTudo(m);
ok(g.get(aid) && perto(g.get(aid).L, 7, 1e-9) && g.get(aid).plan.length === 6, 'aberto: 7 m, planta com as pontas');

// ---- IFC ----
for (const esq of ['IFC2X3', 'IFC4']) {
  const ifc = exportarIFC(m, g, { esquema: esq });
  ok(/IFCGRID\(/.test(ifc) && (ifc.match(/IFCGRIDAXIS\(/g) || []).length === 8, `${esq}: IfcGrid com 8 IfcGridAxis`);
  ok(/'FootPrint','GeometricCurveSet'/.test(ifc), `${esq}: grelha em FootPrint`);
  ok((ifc.match(/IFCBUILDINGELEMENTPROXY\([^)]*Perfil platibanda/g) || []).length === 1, `${esq}: Siga-me como proxy com o perfil`);
  if (esq === 'IFC4') ok(/IFCGRID\([^;]*\.RECTANGULAR\.\);/.test(ifc), 'IFC4: grelha RECTANGULAR');
}

// ---- cotas de altura no corte ----
const m2 = new Modelo(casaExemplo()), g2 = construirTudo(m2);
const ca = cotasAltura(m2, g2, { a: [5, -2], b: [5, 9.5] });
ok(ca.geral.includes(0) && ca.geral.includes(2.88) && ca.geral.includes(3), 'corrente geral: 0 · 2,88 · 3,00');
ok(!ca.geral.includes(6), 'nível sem nada cortado fica de fora');
ok(ca.aberturas.length === 1 && JSON.stringify(ca.aberturas[0].zs) === '[0,1,2.2,2.88]', 'janela cortada: peitoril 1,00 · 1,20 · verga');
const cb = cotasAltura(m2, g2, { a: [-2, 1.4], b: [12, 1.4] });
ok(cb.aberturas.some((a) => JSON.stringify(a.zs) === '[0,2.1,2.88]'), 'porta cortada: 2,10 e bandeira');

// ---- licenças ----
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const cod = gerarCodigo('professor', rnd);
ok(/^EDU-P-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{2}$/.test(cod), `código de professor ${cod}`);
ok(validarCodigo(cod).ok && validarCodigo(cod).tipo === 'professor', 'código válido e com o tipo');
const errado = cod.slice(0, -1) + (cod.slice(-1) === 'A' ? 'B' : 'A');
ok(!validarCodigo(errado).ok, 'um caractere trocado é recusado');
const hoje = new Date(2026, 10, 30);
const at = ativarLicenca({ codigo: cod, nome: 'Ana', email: 'ana@uel.br', instituicao: 'UEL' }, hoje);
ok(at.ok && at.licenca.validade === '2027-11-30' && at.licenca.emailInstitucional, 'professor: um ano; e-mail institucional reconhecido');
ok(!ativarLicenca({ codigo: cod, nome: 'Ana', email: 'ana@uel.br', instituicao: '' }, hoje).ok, 'sem instituição não ativa');
const inst = ativarLicenca({ codigo: gerarCodigo('instituicao', rnd), nome: 'Lab', email: 'lab@uel.br', instituicao: 'UEL', assentos: '40' }, hoje);
ok(inst.ok && inst.licenca.validade === '2026-12-31' && inst.licenca.assentos === 40, 'instituição: até 31/12, 40 assentos');
ok(!estadoLicenca(at.licenca, new Date(2028, 0, 1)).ativa, 'vencida depois da validade');

// ---- marca educacional no PDF e no IFC ----
m2.doc.project.educacional = { tipo: 'aluno', instituicao: 'UEL', desde: '2026-11-30' };
const pdf = new TextDecoder('latin1').decode(exportarPDF(m2, g2, { formato: 'A3' }).bytes);
ok(/LICEN\\307A EDUCACIONAL BIMVOS STUDIO/.test(pdf) && pdf.includes('UEL'), 'PDF: marca no carimbo');
ok(/'Educacional'\);/.test(exportarIFC(m2, g2, { esquema: 'IFC4' })), 'IFC: marca no cabeçalho');

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
