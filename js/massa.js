// MASSA NO NÍVEL DO REVIT (Massing & Site): pavimentos de massa, modelar pela face e envelope de zoneamento.
//  - Pavimentos de massa: fatia da massa em cada nível que a corta (menos o que coincide com o topo, como no Revit),
//    com área, perímetro, volume até o próximo nível e área de fachada.
//  - Modelar pela face: paredes, lajes, cobertura e pele de vidro criadas sobre as faces da massa.
//  - Envelope de zoneamento: o volume permitido do lote (recuos por lado e gabarito), para o estudo de massa.

import { area2d, MalhaBuilder } from './geom.js';
import { v2 } from './math.js';
import { recuar } from './terreno.js';

const ccw = (p) => (area2d(p) < 0 ? [...p].reverse() : p);
const perimetro = (p) => p.reduce((s, q, i) => s + v2.dist(q, p[(i + 1) % p.length]), 0);

export function pavimentosDeMassa(modelo, f) {
  if (!f.pts || f.pts.length < 3 || !(Math.abs(f.h || 0) > 1e-4)) return [];
  const z0n = modelo.nivel(f.level).elevation + (f.z || 0);
  const za = Math.min(z0n, z0n + f.h), zb = Math.max(z0n, z0n + f.h);
  const niveis = modelo.niveisOrdenados();
  const H = zb - za, out = [];
  niveis.forEach((l, i) => {
    const z = l.elevation;
    if (z < za - 1e-6 || z >= zb - 1e-6) return; // o nível do topo não gera pavimento
    const zProx = Math.min(zb, niveis.slice(i + 1).find((x) => x.elevation > z + 1e-6)?.elevation ?? zb);
    const hh = zProx - z, t0 = (z - za) / H, t1 = (zProx - za) / H;
    const pol = contornoEm(f, t0), area = Math.abs(area2d(pol)), per = perimetro(pol);
    // volume e fachada da fatia, pela média de cinco seções (exato na extrusão)
    let a = 0, p = 0; for (let k = 0; k <= 4; k++) { const q = contornoEm(f, t0 + ((t1 - t0) * k) / 4), w = k === 0 || k === 4 ? 1 : k % 2 ? 4 : 2; a += w * Math.abs(area2d(q)); p += w * perimetro(q); }
    out.push({ nivel: l.id, nome: l.name, cota: z, area, perimetro: per, altura: hh, volume: (a / 12) * hh, fachada: (p / 12) * hh, contorno: pol });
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
  const ids = [];
  for (const pv of pavs) { const P = ccw(pv.contorno || f.pts); for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], u = v2.norm(v2.sub(b, a)), dentro = [-u[1], u[0]];
    const off = v2.mul(dentro, esp / 2);
    ids.push(modelo.criarParede(d, v2.add(a, off), v2.add(b, off), { level: pv.nivel, type: t.id, height: Math.round(pv.altura * 1000) / 1000 }));
  } }
  return ids;
}
// lajes pelos pavimentos de massa
export function lajesPelosPavimentos(modelo, d, fid, tipo) {
  const f = d.elements[fid];
  return pavimentosDeMassa(modelo, f).map((pv) => modelo.criarLaje(d, pv.contorno || f.pts, { level: pv.nivel, type: tipo || d.slabTypes[0].id }));
}
// cobertura pela face de cima: laje plana na cota do topo (no nível mais alto que está abaixo dela)
export function coberturaPelaFace(modelo, d, fid, kind = 'plana') {
  const f = d.elements[fid];
  const z0n = modelo.nivel(f.level).elevation + (f.z || 0), zb = Math.max(z0n, z0n + (f.h || 0));
  const nv = [...modelo.niveisOrdenados()].reverse().find((l) => l.elevation <= zb + 1e-6) || modelo.nivel(f.level);
  const topo = contornoEm(f, 1);
  if (Math.abs(area2d(topo)) < 0.5) return []; // cone e cúpula fecham em ponta: não há face de cima plana
  if (kind === 'plana') return [modelo.criarLaje(d, topo, { level: nv.id, offset: Math.round((zb - nv.elevation) * 1000) / 1000, type: d.slabTypes[0].id })];
  return [modelo.criarCobertura(d, topo, { level: nv.id, kind, beiral: 0.5, offset: Math.round((zb - nv.elevation) * 1000) / 1000 })];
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

// ---------- formas de massa além da extrusão (Revit: Blend e Revolve) ----------
// transição: o topo é o contorno da base escalado, girado e deslocado (torre afunilada, torcida, inclinada)
// revolução: perfil [r, z] girado em volta do centro da base (cúpula, cone, torre com cúpula, ou o perfil que se digitar)
export const PERFIS_REVOLUCAO = {
  cupula: (R, H) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * (Math.PI / 2); return [R * Math.cos(a), H * Math.sin(a)]; }),
  cone: (R, H) => [[R, 0], [0.001, H]],
  torre: (R, H) => [[R, 0], [R, H * 0.7], ...Array.from({ length: 6 }, (_, i) => { const a = ((i + 1) / 6) * (Math.PI / 2); return [R * Math.cos(a), H * 0.7 + H * 0.3 * Math.sin(a)]; })],
  hiperboloide: (R, H) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [R * (0.62 + 0.38 * Math.abs(2 * t - 1) ** 1.6), H * t]; }),
};
export const centroide = (pts) => { let a = 0, cx = 0, cy = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; } return Math.abs(a) < 1e-12 ? pts[0] : [cx / (3 * a), cy / (3 * a)]; };
export function perfilRevolucao(f) {
  if (Array.isArray(f.perfil) && f.perfil.length >= 2) return f.perfil;
  const c = centroide(f.pts), R = Math.max(...f.pts.map((p) => v2.dist(p, c)));
  return (PERFIS_REVOLUCAO[f.perfilTipo] || PERFIS_REVOLUCAO.cupula)(R, Math.abs(f.h || 0));
}
// contorno da massa na altura t (0 a 1 da altura) — para pavimentos, paredes e lajes pela face
export function contornoEm(f, t) {
  t = Math.max(0, Math.min(1, t));
  if (f.kind === 'transicao') {
    const c = centroide(f.pts), tp = f.topo || {}, s = 1 + ((tp.escala ?? 1) - 1) * t, g = (((tp.giro || 0) * Math.PI) / 180) * t, dd = v2.mul(tp.desl || [0, 0], t);
    const co = Math.cos(g), si = Math.sin(g);
    return f.pts.map((p) => { const x = (p[0] - c[0]) * s, y = (p[1] - c[1]) * s; return [c[0] + x * co - y * si + dd[0], c[1] + x * si + y * co + dd[1]]; });
  }
  if (f.kind === 'revolucao') {
    const pf = perfilRevolucao(f), H = Math.abs(f.h || 0), z = t * H, c = centroide(f.pts);
    let r = pf[pf.length - 1][0];
    for (let i = 0; i + 1 < pf.length; i++) if (z >= pf[i][1] - 1e-9 && z <= pf[i + 1][1] + 1e-9) { const u = (z - pf[i][1]) / Math.max(1e-9, pf[i + 1][1] - pf[i][1]); r = pf[i][0] + (pf[i + 1][0] - pf[i][0]) * u; break; }
    if (z > pf[pf.length - 1][1]) r = 0;
    return Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return [c[0] + Math.cos(a) * Math.max(0, r), c[1] + Math.sin(a) * Math.max(0, r)]; });
  }
  return f.pts;
}
const areaEm = (f, t) => Math.abs(area2d(contornoEm(f, t)));

export function geometriaFormaLivre(modelo, f) {
  const z0 = modelo.nivel(f.level).elevation + (f.z || 0), H = Math.abs(f.h), za = Math.min(z0, z0 + f.h);
  const mb = new MalhaBuilder();
  const tri = (a, b, c) => mb.poly([a, b, c]);
  let aneis;
  if (f.kind === 'transicao') {
    const n = Math.abs((f.topo?.giro || 0)) > 0.5 ? 16 : 1; // torção pede fatias
    aneis = Array.from({ length: n + 1 }, (_, i) => ({ z: za + (H * i) / n, pts: ccw(contornoEm(f, i / n)) }));
  } else {
    const pf = perfilRevolucao(f), c = centroide(f.pts);
    aneis = pf.map(([r, z]) => ({ z: za + z, pts: Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return [c[0] + Math.cos(a) * Math.max(0.001, r), c[1] + Math.sin(a) * Math.max(0.001, r)]; }) }));
  }
  for (let k = 0; k + 1 < aneis.length; k++) {
    const A = aneis[k], B = aneis[k + 1], n = A.pts.length;
    for (let i = 0; i < n; i++) {
      const a = [...A.pts[i], A.z], b = [...A.pts[(i + 1) % n], A.z], c = [...B.pts[(i + 1) % n], B.z], d = [...B.pts[i], B.z];
      tri(a, b, c); tri(a, c, d);
    }
  }
  const b0 = aneis[0], b1 = aneis[aneis.length - 1];
  mb.polyPlano([...b0.pts].reverse().map((p) => [p[0], p[1], b0.z]), [0, 0, -1]);
  if (Math.abs(area2d(b1.pts)) > 1e-4) mb.polyPlano(b1.pts.map((p) => [p[0], p[1], b1.z]), [0, 0, 1]);
  // volume por integração (Simpson) das áreas das fatias
  const N = 40; let vol = 0;
  for (let i = 0; i <= N; i++) { const w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2; vol += w * areaEm(f, i / N); }
  vol *= H / (3 * N);
  const base = ccw(contornoEm(f, 0)), todos = aneis.flatMap((a) => a.pts);
  const plan = [...base.map((p, i) => [p, base[(i + 1) % base.length]]), ...b1.pts.map((p, i) => [p, b1.pts[(i + 1) % b1.pts.length]])];
  return { solid: mb.finalizar(f.kind === 'revolucao' || Math.abs(f.topo?.giro || 0) > 0.5 ? 50 : 30), plan, area: Math.abs(area2d(base)), h: H, volume: vol, pegada: todos.length > 400 ? base : todos, z0: za, z1: za + H, kind: f.kind };
}
