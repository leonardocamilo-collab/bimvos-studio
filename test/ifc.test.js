import { Modelo } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { exportarIFC, guidDe, str } from '../js/ifc.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const m = new Modelo();
m.operar('casa', (d) => {
  const p = [[0,0],[6,0],[6,4],[0,4]];
  const w = p.map((a, i) => m.criarParede(d, a, p[(i+1)%4], { type: 'ALV-19' }));
  m.criarParede(d, [3,0], [3,4], { bulge: 0.6 });
  m.criarAbertura(d, w[0], 'J-120', 1.5); m.criarAbertura(d, w[2], 'P-80', 1.0);
  m.criarLaje(d, p, { level: 'N0', type: 'PS-05' });
});
const txt = exportarIFC(m, construirTudo(m), { data: new Date('2026-11-30T12:00:00Z') });
const ls = txt.split('\n');
ok(ls[0] === 'ISO-10303-21;' && txt.includes("FILE_SCHEMA(('IFC4'));") && txt.trim().endsWith('END-ISO-10303-21;'), 'cabeçalho e fim STEP');
const ents = ls.filter((l) => /^#\d+=/.test(l));
const ids = new Set(ents.map((l) => l.match(/^#(\d+)/)[1]));
const refs = [...txt.matchAll(/#(\d+)(?![=\d])/g)].map((r) => r[1]);
ok(refs.every((r) => ids.has(r)), `todas as referências existem (${ents.length} entidades)`);
ok(ents.every((l) => (l.match(/'/g) || []).length % 2 === 0 && l.endsWith(');')), 'textos fechados e linhas terminadas');
const conta = (t) => ents.filter((l) => l.includes('=' + t + '(')).length;
ok(conta('IFCWALL') === 5 && conta('IFCDOOR') === 1 && conta('IFCWINDOW') === 1 && conta('IFCSLAB') === 1, 'paredes, porta, janela e laje');
ok(conta('IFCOPENINGELEMENT') === 2 && conta('IFCRELVOIDSELEMENT') === 2 && conta('IFCRELFILLSELEMENT') === 2, 'vãos furam as paredes e recebem as esquadrias');
ok(conta('IFCBUILDINGSTOREY') === 3, 'três pavimentos');
ok(guidDe('a').length === 22 && guidDe('a') === guidDe('a') && guidDe('a') !== guidDe('b') && /^[0-3]/.test(guidDe('xyz')), 'GUID de 22 caracteres, estável e único');
const gs = ents.map((l) => (l.match(/^#\d+=IFC\w+\('([0-9A-Za-z_$]{22})'/) || [])[1]).filter(Boolean);
ok(new Set(gs).size === gs.length, `GUIDs sem repetição (${gs.length})`);
ok(str('Térreo') === "'T\\X2\\00E9\\X0\\rreo'" && str("d'água") === "'d''\\X2\\00E1\\X0\\gua'", 'acentos e apóstrofo codificados');
ok(!/[^\x00-\x7F]/.test(txt), 'arquivo só com ASCII');
const pol = ents.find((l) => l.includes('IFCPOLYLINE'));
ok(pol && /IFCPOLYLINE\(\(#\d+(,#\d+){3,}\)\)/.test(pol), 'contorno das paredes em polilinha fechada');

// ---- três esquemas, objetos, camadas e localização ----
m.operar('obj', (d) => { m.criarObjeto(d, 'OB-CAMA-C', [2, 2], { rot: 90 }); m.criarObjeto(d, 'OB-BACIA', [5, 3]); m.criarObjeto(d, 'OB-GEL', [1, 3]); });
m.operar('local', (d) => { d.project.northAngle = 20; d.project.survey.e = 482300.5; d.project.survey.n = 7422100.25; });
const nargs = (l) => { const c = l.slice(l.indexOf('(') + 1, l.lastIndexOf(')')); let n = 1, p = 0, q = false;
  for (const ch of c) { if (ch === "'") q = !q; else if (!q && ch === '(') p++; else if (!q && ch === ')') p--; else if (!q && p === 0 && ch === ',') n++; } return n; };
// número de atributos por entidade em cada esquema
const ARIDADE = {
  IFC2X3: { IFCWALLSTANDARDCASE: 8, IFCDOOR: 10, IFCWINDOW: 10, IFCOPENINGELEMENT: 8, IFCSLAB: 9, IFCSITE: 14, IFCBUILDING: 12, IFCBUILDINGSTOREY: 10, IFCPROJECT: 9,
    IFCMATERIAL: 1, IFCMATERIALLAYER: 3, IFCMATERIALLAYERSET: 2, IFCMATERIALLAYERSETUSAGE: 4, IFCQUANTITYLENGTH: 4, IFCQUANTITYAREA: 4, IFCQUANTITYVOLUME: 4,
    IFCFURNISHINGELEMENT: 8, IFCFLOWTERMINAL: 8, IFCOWNERHISTORY: 8, IFCPRESENTATIONLAYERASSIGNMENT: 4, IFCFACETEDBREP: 1 },
  IFC4: { IFCWALL: 9, IFCDOOR: 13, IFCWINDOW: 13, IFCOPENINGELEMENT: 9, IFCSLAB: 9, IFCSITE: 14, IFCPROJECT: 9, IFCMATERIAL: 3, IFCMATERIALLAYER: 7, IFCMATERIALLAYERSET: 3,
    IFCMATERIALLAYERSETUSAGE: 5, IFCQUANTITYLENGTH: 5, IFCFURNITURE: 9, IFCSANITARYTERMINAL: 9, IFCELECTRICAPPLIANCE: 9, IFCMAPCONVERSION: 8, IFCPROJECTEDCRS: 7, IFCPOSTALADDRESS: 10 },
  IFC4X3: { IFCWALL: 9, IFCDOOR: 13, IFCFURNITURE: 9, IFCMAPCONVERSION: 10, IFCPROJECTEDCRS: 7 },
};
for (const esq of ['IFC2X3', 'IFC4', 'IFC4X3']) {
  const t = exportarIFC(m, construirTudo(m), { esquema: esq, data: new Date('2026-11-30T12:00:00Z') });
  const es = t.split('\n').filter((l) => /^#\d+=/.test(l));
  const idsE = new Set(es.map((l) => l.match(/^#(\d+)/)[1]));
  const okRefs = [...t.matchAll(/#(\d+)(?![=\d])/g)].every((r) => idsE.has(r[1]));
  const erros = [];
  for (const l of es) { const nome = l.match(/^#\d+=(\w+)\(/)[1]; const esp = ARIDADE[esq][nome]; if (esp && nargs(l) !== esp) erros.push(`${nome} ${nargs(l)}≠${esp}`); }
  const arq = { IFC2X3: 'IFC2X3', IFC4: 'IFC4', IFC4X3: 'IFC4X3_ADD2' }[esq];
  ok(t.includes(`FILE_SCHEMA(('${arq}'));`) && okRefs && !erros.length, `${esq}: esquema, referências e número de atributos ${erros.join(' ')}`);
  const tem = (n) => es.some((l) => l.includes('=' + n + '('));
  if (esq === 'IFC2X3') ok(tem('IFCWALLSTANDARDCASE') && tem('IFCFURNISHINGELEMENT') && tem('IFCFLOWTERMINAL') && !tem('IFCMAPCONVERSION'), 'IFC 2x3: parede padrão, mobiliário e louças nas classes do 2x3');
  else ok(tem('IFCFURNITURE') && tem('IFCSANITARYTERMINAL') && tem('IFCELECTRICAPPLIANCE') && tem('IFCMAPCONVERSION') && tem('IFCFACETEDBREP'), `${esq}: objetos em brep e ponto de levantamento`);
  ok(es.filter((l) => l.includes('IFCPRESENTATIONLAYERASSIGNMENT')).length === 3 && es.some((l) => /IFCSITE\(.*\(-23,-18,/.test(l)), `${esq}: camadas e latitude do terreno`);
}
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
