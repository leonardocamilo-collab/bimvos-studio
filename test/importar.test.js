import fs from 'fs';
import { Modelo } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { importarSkp, dadosMalha } from '../js/importar.js';
import { exportarIFC } from '../js/ifc.js';
import { girar, copiar } from '../js/edicao.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const ler = (f) => new Uint8Array(fs.readFileSync(new URL('./fixtures/' + f, import.meta.url)));

for (const [f, ver] of [['capilla_quiroz_v17.skp', 'SketchUp 2017'], ['arcs_2021.skp', 'SketchUp 2021+'], ['SU_File.skp', 'SketchUp 2025']]) {
  const m = new Modelo();
  const r = await importarSkp(m, ler(f));
  const g = construirTudo(m);
  const malhas = m.elementos.filter((e) => e.cls === 'mesh');
  ok(r.ids.length > 0 && malhas.length === r.ids.length && malhas.every((e) => g.get(e.id)?.solid.pos.length), `${ver} (${f}): ${r.ids.length} peças, ${r.tris} triângulos, ${r.etiquetas} etiquetas`);
  const novas = m.doc.layers.filter((l) => l.name.startsWith('SKP · '));
  ok(novas.length === r.etiquetas && malhas.every((e) => m.camada(e.layer)), 'etiquetas viram camadas');
  // o projeto salvo (JSON) volta igual
  const m2 = new Modelo(JSON.parse(JSON.stringify(m.doc)));
  const g2 = construirTudo(m2);
  const a = g.get(malhas[0].id).solid.pos, b = g2.get(malhas[0].id).solid.pos;
  ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6), 'salvar e abrir mantém a geometria');
  if (f === 'capilla_quiroz_v17.skp') {
    // Z para cima: a capela fica em pé (altura maior que zero, base perto do chão)
    let zmin = Infinity, zmax = -Infinity;
    for (const e of malhas) { const p = g.get(e.id).solid.pos; for (let i = 2; i < p.length; i += 3) { zmin = Math.min(zmin, p[i]); zmax = Math.max(zmax, p[i]); } }
    ok(zmax - zmin > 2 && zmin > -1, `em pé, com Z para cima (altura ${(zmax - zmin).toFixed(2)} m)`);
    const id = malhas[0].id, antes = g.get(id).pegada[0];
    m.operar('girar', (d) => girar(d, [id], [0, 0], Math.PI));
    const depois = construirTudo(m).get(id).pegada;
    ok(Math.abs(depois[2][0] + antes[0]) < 1e-3, 'girar uma peça importada');
    const n = m.operar('copiar', (d) => copiar(m, d, [id], (p) => [p[0] + 5, p[1]]));
    ok(n.length === 1 && m.el(n[0]).mesh === m.el(id).mesh, 'copiar reaproveita a mesma geometria (como componente)');
    const ifc = exportarIFC(m, construirTudo(m), { esquema: 'IFC4' });
    ok((ifc.match(/=IFCBUILDINGELEMENTPROXY\(/g) || []).length === malhas.length + 1, 'peças vão para o IFC como IfcBuildingElementProxy');
  }
}
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
