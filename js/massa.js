// MASSA NO NÍVEL DO REVIT (Massing & Site): pavimentos de massa, modelar pela face e envelope de zoneamento.
//  - Pavimentos de massa: fatia da massa em cada nível que a corta (menos o que coincide com o topo, como no Revit),
//    com área, perímetro, volume até o próximo nível e área de fachada.
//  - Modelar pela face: paredes, lajes, cobertura e pele de vidro criadas sobre as faces da massa.
//  - Envelope de zoneamento: o volume permitido do lote (recuos por lado e gabarito), para o estudo de massa.

import { area2d } from './geom.js';
import { v2 } from './math.js';
import { recuar } from './terreno.js';

const ccw = (p) => (area2d(p) < 0 ? [...p].reverse() : p);
const perimetro = (p) => p.reduce((s, q, i) => s + v2.dist(q, p[(i + 1) % p.length]), 0);

export function pavimentosDeMassa(modelo, f) {
  if (!f.pts || f.pts.length < 3 || !(Math.abs(f.h || 0) > 1e-4)) return [];
  const z0n = modelo.nivel(f.level).elevation + (f.z || 0);
  const za = Math.min(z0n, z0n + f.h), zb = Math.max(z0n, z0n + f.h);
  const niveis = modelo.niveisOrdenados();
  const area = Math.abs(area2d(f.pts)), per = perimetro(f.pts);
  const out = [];
  niveis.forEach((l, i) => {
    const z = l.elevation;
    if (z < za - 1e-6 || z >= zb - 1e-6) return; // o nível do topo não gera pavimento
    const zProx = Math.min(zb, niveis.slice(i + 1).find((x) => x.elevation > z + 1e-6)?.elevation ?? zb);
    const hh = zProx - z;
    out.push({ nivel: l.id, nome: l.name, cota: z, area, perimetro: per, altura: hh, volume: area * hh, fachada: per * hh });
  });
  return out;
}
export function resumoPavimentos(pavs) {
  return { pavimentos: pavs.length, area: pavs.reduce((s, p) => s + p.area, 0), volume: pavs.reduce((s, p) => s + p.volume, 0), fachada: pavs.reduce((s, p) => s + p.fachada, 0) };
}

// paredes pela face: em cada pavimento de massa, uma parede por lado, com a face externa na face da massa
export function paredesPelaFace(modelo, d, fid, tipo) {
  const f = d.elements[fid], pavs = pavimentosDeMassa(modelo, f);
  const t = d.wallTypes.find((x) => x.id === tipo) || d.wallTypes[0], esp = t.thickness || 0.15;
  const P = ccw(f.pts), ids = [];
  for (const pv of pavs) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], u = v2.norm(v2.sub(b, a)), dentro = [-u[1], u[0]];
    const off = v2.mul(dentro, esp / 2);
    ids.push(modelo.criarParede(d, v2.add(a, off), v2.add(b, off), { level: pv.nivel, type: t.id, height: Math.round(pv.altura * 1000) / 1000 }));
  }
  return ids;
}
// lajes pelos pavimentos de massa
export function lajesPelosPavimentos(modelo, d, fid, tipo) {
  const f = d.elements[fid];
  return pavimentosDeMassa(modelo, f).map((pv) => modelo.criarLaje(d, f.pts, { level: pv.nivel, type: tipo || d.slabTypes[0].id }));
}
// cobertura pela face de cima: laje plana na cota do topo (no nível mais alto que está abaixo dela)
export function coberturaPelaFace(modelo, d, fid, kind = 'plana') {
  const f = d.elements[fid];
  const z0n = modelo.nivel(f.level).elevation + (f.z || 0), zb = Math.max(z0n, z0n + (f.h || 0));
  const nv = [...modelo.niveisOrdenados()].reverse().find((l) => l.elevation <= zb + 1e-6) || modelo.nivel(f.level);
  if (kind === 'plana') return [modelo.criarLaje(d, f.pts, { level: nv.id, offset: Math.round((zb - nv.elevation) * 1000) / 1000, type: d.slabTypes[0].id })];
  return [modelo.criarCobertura(d, f.pts, { level: nv.id, kind, beiral: 0.5, offset: Math.round((zb - nv.elevation) * 1000) / 1000 })];
}
// pele de vidro pela face: um lado da massa (índice do lado, ou todos)
export function cortinaPelaFace(modelo, d, fid, lado = null, tipo) {
  const f = d.elements[fid], P = ccw(f.pts), pavs = pavimentosDeMassa(modelo, f);
  if (!pavs.length) return [];
  const h = pavs.reduce((s, p) => s + p.altura, 0), ids = [];
  const lados = lado == null ? P.map((_, i) => i) : [lado];
  for (const i of lados) ids.push(modelo.criarCortina(d, P[i], P[(i + 1) % P.length], { level: pavs[0].nivel, height: Math.round(h * 1000) / 1000, type: tipo || d.curtainTypes[0].id }));
  return ids;
}
// lado da massa mais perto de um ponto (para escolher a face no clique)
export function ladoMaisPerto(pts, p) {
  let melhor = 0, dm = Infinity;
  const P = ccw(pts);
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ab = v2.sub(b, a), t = Math.max(0, Math.min(1, v2.dot(v2.sub(p, a), ab) / v2.dot(ab, ab)));
    const dd = v2.dist(p, v2.add(a, v2.mul(ab, t)));
    if (dd < dm) { dm = dd; melhor = i; }
  }
  return melhor;
}

// envelope de zoneamento: lote recuado (frente, laterais, fundos) até o gabarito
export function envelopeZoneamento(modelo, d, loteId) {
  const l = d.elements[loteId];
  const pol = recuar(l.pts, l.recuos || [5, 1.5, 3, 1.5]);
  if (!pol) return null;
  const id = modelo.criarForma(d, pol, { level: l.level, h: l.gabarito ?? 10, color: '#cfe8ff' });
  d.elements[id].name = 'Envelope de zoneamento'; d.elements[id].envelope = loteId;
  return id;
}
// índices do estudo: área do envelope, projeção, CA potencial com os pavimentos da massa
export function indicesDoLote(modelo, geos, loteId) {
  const l = modelo.el(loteId), gl = geos.get(loteId);
  if (!gl) return null;
  const massas = modelo.elementos.filter((e) => e.cls === 'mass' && !e.envelope && Math.abs(e.h || 0) > 1e-4);
  const dentro = massas.filter((e) => e.pts.every((p) => pontoNoPol(p, l.pts)));
  const proj = dentro.reduce((s, e) => s + Math.abs(area2d(e.pts)), 0);
  const total = dentro.reduce((s, e) => s + resumoPavimentos(pavimentosDeMassa(modelo, e)).area, 0);
  return { lote: gl.area, projecao: proj, to: proj / gl.area, construida: total, ca: total / gl.area, massas: dentro.length };
}
function pontoNoPol(p, pol) {
  let c = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const a = pol[i], b = pol[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }
  // ponto sobre a borda conta como dentro
  if (!c) for (let i = 0; i < pol.length; i++) { const a = pol[i], b = pol[(i + 1) % pol.length], ab = v2.sub(b, a), t = v2.dot(v2.sub(p, a), ab) / v2.dot(ab, ab); if (t >= -1e-6 && t <= 1 + 1e-6 && v2.dist(p, v2.add(a, v2.mul(ab, t))) < 1e-4) return true; }
  return c;
}
