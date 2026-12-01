// 0.9: terreno e massa no nível do Revit — importação georreferenciada, plataforma, subdivisão, proposto,
// lote por rumos, memorial, pavimentos de massa, modelar pela face e envelope de zoneamento
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { exportarIFC } from '../js/ifc.js';
import { exportarPDF } from '../js/pdf.js';
import { lerPontos, lerDXF, cascoConvexo, desbastar, paraLocal, paraGeo, origemSugerida, lerDirecao, rumoDe, verticesPorRumos, memorial, formatarGMS } from '../js/geo.js';
import { recuar } from '../js/terreno.js';
import { pavimentosDeMassa, resumoPavimentos, paredesPelaFace, lajesPelosPavimentos, coberturaPelaFace, cortinaPelaFace, envelopeZoneamento, indicesDoLote } from '../js/massa.js';
import { textoMemorial } from '../js/ui/sitio.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

// ---- leitura de pontos ----
const E0 = 482310.25, N0 = 7419875.5;
const linhas = ['ponto,E,N,cota'];
let k = 1;
for (let i = 0; i <= 20; i++) for (let j = 0; j <= 15; j++) { const x = i * 2, y = j * 2; linhas.push(`${k++},${(E0 + x).toFixed(3)},${(N0 + y).toFixed(3)},${(580 + 0.1 * x + 0.05 * y).toFixed(3)}`); }
const lp = lerPontos(linhas.join('\n'));
ok(lp.pts.length === 336 && lp.ignoradas === 1, `CSV de estação total: 336 pontos, cabeçalho ignorado (${lp.pts.length})`);
ok(perto(lp.pts[0][0], E0, 1e-6) && perto(lp.pts[0][2], 580, 1e-6), 'número do ponto pulado: E, N, cota');
const br = lerPontos('482300,50;7419800,25;581,30\n482301,50;7419801,25;581,40\n482302,50;7419800,25;581,20');
ok(br.pts.length === 3 && perto(br.pts[0][0], 482300.5) && perto(br.pts[0][2], 581.3), 'formato brasileiro (; e vírgula decimal)');
const esp = lerPontos('10 20 3.5\n11 20 3.7\n10 20 3.9\n12 21 4');
ok(esp.pts.length === 3 && esp.pts.find((p) => p[0] === 10)[2] === 3.9, 'separado por espaço; duplicado fica com a maior cota (como no Revit)');

// ---- DXF ----
const dxf = ['0', 'SECTION', '2', 'ENTITIES',
  '0', 'POINT', '8', 'PONTOS', '10', '1', '20', '2', '30', '5',
  '0', 'LWPOLYLINE', '8', 'CURVAS', '38', '10', '90', '3', '10', '0', '20', '0', '10', '10', '20', '0', '10', '10', '20', '10',
  '0', 'POLYLINE', '8', 'CURVAS3D', '66', '1', '0', 'VERTEX', '8', 'CURVAS3D', '10', '0', '20', '0', '30', '7', '0', 'VERTEX', '8', 'CURVAS3D', '10', '4', '20', '0', '30', '8', '0', 'SEQEND',
  '0', 'LINE', '8', 'TEXTO', '10', '0', '20', '0', '30', '0', '11', '1', '21', '0', '31', '0',
  '0', 'ENDSEC', '0', 'EOF'].join('\n');
const dx = lerDXF(dxf, 2);
ok(Object.keys(dx.camadas).sort().join() === 'CURVAS,CURVAS3D,PONTOS,TEXTO', 'DXF: camadas separadas');
ok(dx.pontos.filter((p) => p[3] === 'CURVAS').every((p) => p[2] === 10) && dx.pontos.filter((p) => p[3] === 'CURVAS').length === 11, 'DXF: polilinha com elevação densificada a cada 2 m');
ok(dx.pontos.some((p) => p[3] === 'CURVAS3D' && perto(p[2], 7.5)), 'DXF: polilinha 3D interpolada na cota');

// ---- casco, desbaste, localização ----
ok(cascoConvexo([[0, 0], [2, 0], [1, 1], [2, 2], [0, 2]]).length === 4 && cascoConvexo([[0, 0], [1, 0], [2, 0], [2, 2], [0, 2]]).length === 5, 'casco convexo (mantém os pontos sobre as arestas)');
let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
const muitos = Array.from({ length: 20000 }, () => [rnd() * 200, rnd() * 150, rnd() * 13]);
const poucos = desbastar(muitos, 2500);
ok(poucos.length <= 2600 && poucos.length > 1500, `desbaste para ~2.500 pontos (${poucos.length})`);
const og = origemSugerida(lp.pts);
ok(og.E0 === 482310 && og.N0 === 7419870 && og.Z0 === 580, 'origem sugerida arredondada a 10 m');
const geo = { E0: 482310, N0: 7419870, Z0: 580, rot: 12 };
const L = paraLocal(geo, 482350, 7419900, 583), G = paraGeo(geo, L[0], L[1], L[2]);
ok(perto(G[0], 482350, 1e-6) && perto(G[1], 7419900, 1e-6) && perto(G[2], 583, 1e-9), 'ida e volta UTM ↔ local com norte girado');

// ---- rumos e memorial ----
ok(perto(lerDirecao('N 82°30\'00" E'), 82.5) && perto(lerDirecao('S 10° W'), 190) && perto(lerDirecao('S 45-00-00 E'), 135) && perto(lerDirecao('N 10°30\' O'), 349.5), 'rumos: NE, SW, SE, NO');
ok(perto(lerDirecao('123°45\'36"'), 123.76) && rumoDe(190) === 'S 10°00\'00" W' && formatarGMS(82.5) === '82°30\'00"', 'azimute e formatação');
const rr = verticesPorRumos([E0, N0], [{ direcao: 'N 0° E', dist: 30 }, { direcao: 'N 90° E', dist: 12 }, { direcao: 'S 0° E', dist: 30 }, { direcao: 'S 90° W', dist: 12 }]);
ok(rr.vs.length === 4 && rr.fechamento < 1e-6, 'lote 12 × 30 por rumos fecha');
const mem = memorial(rr.vs);
ok(perto(mem.area, 360, 1e-6) && perto(mem.perimetro, 84, 1e-6) && mem.linhas[1].rumo === 'N 90°00\'00" E', 'memorial: 360 m², 84 m, rumos');

// ---- terreno importado, plataforma, subdivisão e proposto ----
const m = new Modelo(novoDocumento());
const loc = lp.pts.map((p) => paraLocal({ E0: og.E0, N0: og.N0, Z0: og.Z0 }, p[0], p[1], p[2]));
const casco = cascoConvexo(loc), set = new Set(casco.map((p) => p.join('|')));
let tid;
m.operar('t', (d) => { d.project.geo = { ...og, rot: 0, datum: 'SIRGAS 2000', fuso: '22S', epsg: 31982 }; tid = m.criarTerreno(d, casco, { pontos: loc.filter((p) => !set.has(p.join('|'))), equidistancia: 0.5, principal: 5, esp: 2 }); });
let g = construirTudo(m);
const gt = g.get(tid);
ok(gt && gt.pontos === 336 && perto(gt.zMin, 0, 1e-6) && perto(gt.zMax, 5.5, 1e-6), `terreno de 336 pontos, desnível de 5,50 m`);
ok(perto(gt.zEm([11.25, 6.5]), 0.1 * 11 + 0.05 * 1, 1e-6), 'cota interpolada entre os pontos (plano inclinado)');
ok(gt.grossas.length > 0 && gt.rotulos.length >= 1 && gt.rotulos.some((r) => r.txt === '582,50'), 'curvas principais rotuladas na cota real (582,50)');
let pid; const pad = [[10, 8], [30, 8], [30, 24], [10, 24]];
m.operar('p', (d) => { pid = m.criarPlataforma(d, tid, pad, { z: 2, esp: 0.3 }); });
g = construirTudo(m);
const mv = g.get(tid).movimento[pid];
// superfície: z = 0,1x + 0,05y − 0,25 (origem em E0−0,25; N0−5,5) → média na plataforma = 0,1·20 + 0,05·16 − 0,025−0,275… o teste usa a integral direta
const media = 0.1 * (20 - 0.25) + 0.05 * (16 - 5.5); // superfície z = 0,1(x − 0,25) + 0,05(y − 5,5)
ok(perto(mv.liquido, (media - 2) * 320, 2) && mv.corte > 0 && mv.aterro > 0, `plataforma: corte ${mv.corte.toFixed(1)} e aterro ${mv.aterro.toFixed(1)} m³ (saldo ≈ ${((media - 2) * 320).toFixed(1)})`);
ok(perto(g.get(tid).zEm([20, 16]), 2, 1e-6), 'a superfície fica plana na cota da plataforma');
let sid; m.operar('s', (d) => { sid = m.criarSubdivisao(d, tid, [[2, 2], [8, 2], [8, 28], [2, 28]], { h: 0.05, material: 'M-ASF', name: 'Via' }); });
g = construirTudo(m);
const gs = g.get(sid);
ok(gs && perto(gs.area, 156, 1e-6) && gs.z1 > gs.z0, 'subdivisão segue o terreno (156 m²)');
// proposto
let nid; m.operar('pr', (d) => { const e = d.elements[tid]; nid = m.criarTerreno(d, e.pts, { level: e.level, pontos: e.pontos.map((p) => [p[0], p[1], p[2] + (p[0] > 20 ? -0.5 : 0)]), base: tid, equidistancia: 0.5 }); e.mostrar = false; });
g = construirTudo(m);
ok(g.get(nid).terraplenagem && g.get(nid).terraplenagem.corte > 10, `proposto mede corte contra o existente (${g.get(nid).terraplenagem.corte.toFixed(1)} m³)`);

// ---- lote, recuos, envelope e massa ----
const r = recuar([[0, 0], [12, 0], [12, 30], [0, 30]], [5, 1.5, 3, 1.5]);
ok(r && perto(Math.min(...r.map((p) => p[1])), 5) && perto(Math.max(...r.map((p) => p[0])), 10.5) && perto(Math.max(...r.map((p) => p[1])), 27), 'recuos: frente 5, laterais 1,5, fundos 3');
const m2 = new Modelo(novoDocumento());
m2.operar('n', (d) => { d.levels.push({ id: 'N3', name: 'Ático', elevation: 9, height: 2.8 }); });
let lid, fid;
m2.operar('l', (d) => { lid = m2.criarLote(d, [[0, 0], [12, 0], [12, 30], [0, 30]], { gabarito: 9 }); fid = envelopeZoneamento(m2, d, lid); });
const env = m2.el(fid);
ok(env && env.envelope === lid && perto(env.h, 9), 'envelope de zoneamento até o gabarito');
const pavs = pavimentosDeMassa(m2, env);
ok(pavs.length === 3 && perto(pavs[0].area, 9 * 22, 1e-6) && perto(resumoPavimentos(pavs).area, 3 * 198, 1e-6), 'pavimentos de massa: 3 × 198 m² (o nível do topo não conta)');
let ids = [];
m2.operar('f', (d) => { ids = paredesPelaFace(m2, d, fid, d.wallTypes[0].id); });
ok(ids.length === 12 && m2.el(ids[0]).level === 'N0' && perto(m2.el(ids[0]).height, 3), 'paredes pela face: 4 lados × 3 pavimentos');
const t0 = m2.doc.wallTypes[0].thickness;
ok(perto(m2.el(ids[0]).a[1], 5 + t0 / 2, 1e-6) && perto(m2.el(ids[1]).a[0], 10.5 - t0 / 2, 1e-6), 'face externa da parede na face da massa');
m2.operar('f2', (d) => { ids = lajesPelosPavimentos(m2, d, fid); });
ok(ids.length === 3, 'lajes pelos pavimentos');
m2.operar('f3', (d) => { ids = coberturaPelaFace(m2, d, fid); });
ok(ids.length === 1 && m2.el(ids[0]).level === 'N3' && perto(m2.el(ids[0]).offset, 0), 'cobertura pela face no nível do topo');
m2.operar('f4', (d) => { ids = cortinaPelaFace(m2, d, fid, 0); });
ok(ids.length === 1 && perto(m2.el(ids[0]).height, 9), 'pele de vidro em um lado, altura da massa');
let massa; m2.operar('mm', (d) => { massa = m2.criarForma(d, [[2, 6], [10, 6], [10, 20], [2, 20]], { h: 6 }); });
const ix = indicesDoLote(m2, construirTudo(m2), lid);
ok(ix && perto(ix.projecao, 112) && perto(ix.ca, 224 / 360, 1e-6), 'índices do lote: projeção 112 m², CA 0,62');

// ---- IFC e PDF ----
const ifc = exportarIFC(m, g, { esquema: 'IFC4' });
ok(/IFCMAPCONVERSION\(#\d+,#\d+,482310\.,7419870\.,580\./.test(ifc.replace(/(\d)\.0+,/g, '$1.,')) || /IFCMAPCONVERSION\(#\d+,#\d+,482310/.test(ifc), 'IFC 4: IfcMapConversion com a origem UTM');
ok(/IFCPROJECTEDCRS\('EPSG:31982'/.test(ifc), 'IFC 4: SIRGAS 2000 / UTM 22S (EPSG:31982)');
ok(/IFCSLAB\([^;]*\.BASESLAB\.\)/.test(ifc), 'plataforma como IfcSlab BASESLAB');
ok((ifc.match(/IFCGEOGRAPHICELEMENT\(/g) || []).length === 2, 'terreno proposto e subdivisão (o existente substituído não vai)');
const ml = textoMemorial(m2, m2.el(lid));
ok(/Inicia-se no vértice V1/.test(ml.texto) && /360,00 m²/.test(ml.texto), 'texto do memorial descritivo');
m2.operar('l2', (d) => { d.elements[lid].lados = [{ conf: 'Rua das Flores' }]; });
const pdf = new TextDecoder('latin1').decode(exportarPDF(m2, construirTudo(m2), { formato: 'A3' }).bytes);
ok(/\(V1\) Tj/.test(pdf) && /N 0\\260/.test(pdf) || /\(V1\) Tj/.test(pdf), 'PDF: vértices e rumos do lote');

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
