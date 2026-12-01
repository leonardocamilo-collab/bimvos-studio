// TERRENO NO NÍVEL DO REVIT (Toposolid): plataforma (Building Pad), subdivisão (Sub-Divide), terreno proposto
// (Graded Region) com corte e aterro, curvas principais rotuladas e o lote (Property Line).
// Plataformas mudam a superfície do terreno que as hospeda; subdivisões seguem a superfície; o proposto compara com o existente.

import { MalhaBuilder, area2d } from './geom.js';
import { delaunay } from './construcao.js';
import { v2 } from './math.js';

export function dentroP(p, pol) {
  let c = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const a = pol[i], b = pol[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const densificar = (pol, passo) => {
  const out = [];
  for (let i = 0; i < pol.length; i++) {
    const a = pol[i], b = pol[(i + 1) % pol.length], n = Math.max(1, Math.ceil(v2.dist(a, b) / passo));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
};

// superfície interpolável (TIN) a partir de pontos [x, y, z] (z relativo ao nível)
export function tin(pts) {
  const tris = delaunay(pts);
  // grade de busca para não varrer todos os triângulos
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  for (const p of pts) { mn = [Math.min(mn[0], p[0]), Math.min(mn[1], p[1])]; mx = [Math.max(mx[0], p[0]), Math.max(mx[1], p[1])]; }
  const lado = Math.max(0.5, Math.sqrt(((mx[0] - mn[0]) * (mx[1] - mn[1])) / Math.max(1, tris.length / 2)));
  const grade = new Map();
  tris.forEach((t, k) => {
    const xs = t.map((i) => pts[i][0]), ys = t.map((i) => pts[i][1]);
    for (let i = Math.floor((Math.min(...xs) - mn[0]) / lado); i <= Math.floor((Math.max(...xs) - mn[0]) / lado); i++)
      for (let j = Math.floor((Math.min(...ys) - mn[1]) / lado); j <= Math.floor((Math.max(...ys) - mn[1]) / lado); j++) { const c = i + '|' + j; if (!grade.has(c)) grade.set(c, []); grade.get(c).push(k); }
  });
  const zEm = (p) => {
    const lista = grade.get(Math.floor((p[0] - mn[0]) / lado) + '|' + Math.floor((p[1] - mn[1]) / lado)) || [];
    for (const k of lista) {
      const [a, b, c] = tris[k].map((i) => pts[i]);
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(d) < 1e-14) continue;
      const l1 = ((b[1] - c[1]) * (p[0] - c[0]) + (c[0] - b[0]) * (p[1] - c[1])) / d, l2 = ((c[1] - a[1]) * (p[0] - c[0]) + (a[0] - c[0]) * (p[1] - c[1])) / d, l3 = 1 - l1 - l2;
      if (l1 >= -1e-9 && l2 >= -1e-9 && l3 >= -1e-9) return l1 * a[2] + l2 * b[2] + l3 * c[2];
    }
    return null;
  };
  return { tris, zEm };
}

// pontos do terreno depois das plataformas: tira os de dentro e põe o contorno da plataforma na cota dela
export function pontosComPlataformas(modelo, t, base) {
  const pads = modelo.elementos.filter((e) => e.cls === 'pad' && e.host === t.id && e.pts?.length >= 3);
  if (!pads.length) return base;
  let out = base.filter((p) => !pads.some((pd) => dentroP(p, pd.pts)));
  for (const pd of pads) for (const q of densificar(pd.pts, 0.6)) out.push([q[0], q[1], pd.z ?? 0]);
  // um ponto por dentro em grade grossa garante a triangulação plana
  for (const pd of pads) {
    let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
    for (const q of pd.pts) { mn = [Math.min(mn[0], q[0]), Math.min(mn[1], q[1])]; mx = [Math.max(mx[0], q[0]), Math.max(mx[1], q[1])]; }
    for (let x = mn[0] + 1.5; x < mx[0]; x += 3) for (let y = mn[1] + 1.5; y < mx[1]; y += 3) if (dentroP([x, y], pd.pts)) out.push([x, y, pd.z ?? 0]);
  }
  return out;
}

// corte e aterro entre duas superfícies (zA = existente, zB = proposto) dentro de um polígono, por amostragem em grade
export function corteAterro(pol, zA, zB, passo = 0.25) {
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  for (const q of pol) { mn = [Math.min(mn[0], q[0]), Math.min(mn[1], q[1])]; mx = [Math.max(mx[0], q[0]), Math.max(mx[1], q[1])]; }
  const area = (mx[0] - mn[0]) * (mx[1] - mn[1]);
  if (area / (passo * passo) > 400000) passo = Math.sqrt(area / 400000);
  let corte = 0, aterro = 0, A = 0;
  for (let x = mn[0] + passo / 2; x < mx[0]; x += passo) for (let y = mn[1] + passo / 2; y < mx[1]; y += passo) {
    const p = [x, y];
    if (!dentroP(p, pol)) continue;
    const a = zA(p), b = zB(p);
    if (a == null || b == null) continue;
    const dz = (a - b) * passo * passo;
    if (dz > 0) corte += dz; else aterro -= dz;
    A += passo * passo;
  }
  return { corte, aterro, liquido: corte - aterro, area: A };
}

// plataforma (Building Pad): placa com espessura, na cota z (relativa ao nível)
export function geometriaPlataforma(modelo, pd) {
  if (!pd.pts || pd.pts.length < 3) return null;
  let pts = pd.pts; if (area2d(pts) < 0) pts = [...pts].reverse();
  const zb = modelo.nivel(pd.level).elevation + (pd.z ?? 0), za = zb - (pd.esp ?? 0.3);
  const mb = new MalhaBuilder();
  mb.polyPlano(pts.map((p) => [p[0], p[1], zb + 0.003]), [0, 0, 1]);
  mb.polyPlano([...pts].reverse().map((p) => [p[0], p[1], za]), [0, 0, -1]);
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; mb.poly([[p[0], p[1], za], [q[0], q[1], za], [q[0], q[1], zb], [p[0], p[1], zb]]); }
  const area = Math.abs(area2d(pts));
  return { solid: mb.finalizar(30), plan: pts.map((p, i) => [p, pts[(i + 1) % pts.length]]), pegada: pts, area, volume: area * (zb - za), z0: za, z1: zb };
}

// subdivisão (Sub-Divide): polígono que segue a superfície do terreno, h acima dela, com material próprio
export function geometriaSubdivisao(modelo, s, gHost) {
  if (!gHost?.zEm || !s.pts || s.pts.length < 3) return null;
  let pol = s.pts; if (area2d(pol) < 0) pol = [...pol].reverse();
  const h = Math.max(0.005, s.h ?? 0.02);
  const borda = densificar(pol, 0.8);
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  for (const q of pol) { mn = [Math.min(mn[0], q[0]), Math.min(mn[1], q[1])]; mx = [Math.max(mx[0], q[0]), Math.max(mx[1], q[1])]; }
  const pts = [...borda];
  for (let x = mn[0] + 0.5; x < mx[0]; x += 1) for (let y = mn[1] + 0.5; y < mx[1]; y += 1) if (dentroP([x, y], pol)) pts.push([x, y]);
  const Z = pts.map((p) => gHost.zEm(p));
  if (Z.every((z) => z == null)) return null;
  const zr = Z.filter((z) => z != null), zm = zr.reduce((a, b) => a + b, 0) / zr.length;
  const P3 = pts.map((p, i) => [p[0], p[1], (Z[i] ?? zm) + h]);
  const tris = delaunay(pts.map((p) => [p[0], p[1], 0])).filter((t) => { const c = [0, 1].map((k) => (pts[t[0]][k] + pts[t[1]][k] + pts[t[2]][k]) / 3); return dentroP(c, pol); });
  const mb = new MalhaBuilder();
  for (const t of tris) mb.poly(t.map((k) => P3[k]));
  // borda: faixa vertical de h (para ler a espessura do piso)
  for (let i = 0; i < borda.length; i++) { const a = P3[i], b = P3[(i + 1) % borda.length]; mb.poly([[a[0], a[1], a[2] - h - 0.01], [b[0], b[1], b[2] - h - 0.01], [b[0], b[1], b[2]], [a[0], a[1], a[2]]]); }
  const area = Math.abs(area2d(pol));
  return { solid: mb.finalizar(35), plan: pol.map((p, i) => [p, pol[(i + 1) % pol.length]]), pegada: pol, area, z0: Math.min(...P3.map((p) => p[2])) - h, z1: Math.max(...P3.map((p) => p[2])) };
}

// curvas principais (a cada `cada` curvas) e rótulos de cota ao longo delas
export function curvasPrincipais(segs, eq, cada = 5, base = 0) {
  const grossas = [], rotulos = [];
  const porZ = new Map();
  for (const s of segs) { if (s.z == null) continue; const k = Math.round(s.z / eq); if (k % cada !== 0) continue; grossas.push(s); if (!porZ.has(s.z)) porZ.set(s.z, []); porZ.get(s.z).push(s); }
  for (const [z, lista] of porZ) {
    // um rótulo a cada ~25 m de curva
    let acum = 0;
    for (const s of lista) {
      const L = v2.dist(s[0], s[1]); acum += L;
      if (acum >= 25 || (rotulos.every((r) => r.z !== z) && acum > 2)) {
        acum = 0;
        const p = [(s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2];
        let ang = (Math.atan2(s[1][1] - s[0][1], s[1][0] - s[0][0]) * 180) / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
        rotulos.push({ p, z, txt: (base + z).toFixed(2).replace('.', ','), ang });
      }
    }
  }
  return { grossas, rotulos };
}

// lote (Property Line): área, perímetro e recuos para o envelope de zoneamento
export function geometriaLote(modelo, l) {
  if (!l.pts || l.pts.length < 3) return null;
  const pts = l.pts, z = modelo.nivel(l.level).elevation + 0.02;
  const plan = pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
  let perim = 0; for (const [a, b] of plan) perim += v2.dist(a, b);
  return { plan, pegada: pts, area: Math.abs(area2d(pts)), perimetro: perim, z0: z, z1: z, solid: null };
}

// polígono deslocado para dentro com recuo por lado (frente = lado 1, depois os demais em ordem)
export function recuar(pol, recuos) {
  const P = pol, sg = area2d(P) < 0 ? -1 : 1; // o recuo i vale para o lado i na ordem do lote, em qualquer sentido
  const n = P.length, linhas = [];
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], u = v2.norm(v2.sub(b, a)), nl = [-u[1] * sg, u[0] * sg], r = recuos[i] ?? recuos[recuos.length - 1] ?? 0;
    linhas.push([v2.add(a, v2.mul(nl, r)), u]);
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const [p1, d1] = linhas[(i - 1 + n) % n], [p2, d2] = linhas[i];
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9) { out.push(p2); continue; }
    const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
    out.push([p1[0] + d1[0] * t, p1[1] + d1[1] * t]);
  }
  return area2d(out) * sg > 1e-6 ? out : null;
}
