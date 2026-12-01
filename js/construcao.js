// Geometria dos elementos de Construção da 0.6: cobertura, escada, guarda-corpo, parede cortina e terreno.
// Cada função devolve { solid, frame?, glass?, plan, pegada, ...medidas } como as de geom.js.

import { MalhaBuilder, area2d, earcut2d } from './geom.js';
import { pontosComPlataformas, tin, curvasPrincipais, corteAterro } from './terreno.js';
import { v2, intersectLines } from './math.js';

const EPS = 1e-7;

// ---------- ajudantes ----------
// caixa orientada: eixo da base a→b, largura w (centrada), de z0 a z1
export function caixaAo(mb, a, b, w, z0, z1) {
  if (v2.dist(a, b) < 1e-6 || z1 - z0 < 1e-6) return;
  const n = v2.mul(v2.perp(v2.norm(v2.sub(b, a))), w / 2);
  prismaEm(mb, [v2.add(a, n), v2.sub(a, n), v2.sub(b, n), v2.add(b, n)], z0, z1);
}
export function prismaEm(mb, pts, z0, z1) {
  if (area2d(pts) < 0) pts = [...pts].reverse();
  mb.polyPlano(pts.map((p) => [p[0], p[1], z1]), [0, 0, 1]);
  mb.polyPlano([...pts].reverse().map((p) => [p[0], p[1], z0]), [0, 0, -1]);
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; mb.poly([[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]]); }
}
// perfil 2D (u,v) extrudado de w0 a w1; map(u, v, w) → [x, y, z]
export function extrudarPerfil(mb, perfil, map, w0, w1) {
  let pf = perfil;
  if (area2d(pf) < 0) pf = [...pf].reverse();
  const tris = earcut2d(pf);
  const face = (w, inv) => {
    for (const t of tris) {
      const pts = (inv ? [t[0], t[2], t[1]] : t).map((k) => map(pf[k][0], pf[k][1], w));
      mb.poly(pts);
    }
  };
  face(w0, false); face(w1, true);
  for (let i = 0; i < pf.length; i++) {
    const p = pf[i], q = pf[(i + 1) % pf.length];
    mb.poly([map(p[0], p[1], w0), map(p[0], p[1], w1), map(q[0], q[1], w1), map(q[0], q[1], w0)]);
  }
}
// recorta um polígono pelo semiplano a·x + b·y + c ≥ 0
function recortar(pts, a, b, c) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const fp = a * p[0] + b * p[1] + c, fq = a * q[0] + b * q[1] + c;
    if (fp >= -EPS) out.push(p);
    if ((fp >= -EPS) !== (fq >= -EPS)) { const t = fp / (fp - fq); out.push(v2.lerp(p, q, t)); }
  }
  return out.filter((p, i) => v2.dist(p, out[(i + 1) % out.length]) > 1e-6);
}
export function ccw(pts) { return area2d(pts) < 0 ? [...pts].reverse() : pts; }
// desloca um polígono convexo para fora (cada lado pela sua distância)
export function deslocar(pts, ds) {
  const P = ccw(pts), n = P.length;
  const lin = P.map((p, i) => { const q = P[(i + 1) % n], u = v2.norm(v2.sub(q, p)), nf = [u[1], -u[0]]; return { p: v2.add(p, v2.mul(nf, ds[i] ?? ds)), u }; });
  return lin.map((l, i) => { const ant = lin[(i - 1 + n) % n]; return intersectLines(ant.p, ant.u, l.p, l.u) || l.p; });
}
const areaPlana3 = (pts) => {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
  return Math.hypot(nx, ny, nz) / 2;
};

// =====================================================================
// COBERTURA: águas planas, uma por lado ativo; o telhado é o envelope de baixo dos planos
//   kind: 'quatro' (todos os lados), 'duas' (os dois lados mais compridos opostos), 'uma' (o lado 0), 'plana'
//   slope em %, beiral (m), espessura (m), base = topo do nível + offset
// =====================================================================
export function ladosAtivos(pts, kind, lado = 0) {
  const P = ccw(pts), n = P.length;
  if (kind === 'quatro') return P.map(() => true);
  if (kind === 'uma') return P.map((_, i) => i === (lado % n));
  if (kind === 'duas') {
    // o lado escolhido e o mais paralelo e oposto a ele
    const L = P.map((p, i) => v2.dist(p, P[(i + 1) % n]));
    let a = lado % n;
    if (lado < 0) a = L.indexOf(Math.max(...L));
    const ua = v2.norm(v2.sub(P[(a + 1) % n], P[a]));
    let b = -1, melhor = 0;
    for (let i = 0; i < n; i++) { if (i === a) continue; const u = v2.norm(v2.sub(P[(i + 1) % n], P[i])); const d = -v2.dot(u, ua); if (d > melhor + 1e-6) { melhor = d; b = i; } }
    return P.map((_, i) => i === a || i === b);
  }
  return P.map(() => false);
}

export function geometriaCobertura(modelo, r) {
  if (!r.pts || r.pts.length < 3) return null;
  const P = ccw(r.pts), n = P.length;
  const base = modelo.topoNivel(r.level) + (r.offset || 0);
  const tg = (r.kind === 'plana' ? 0 : (r.slope ?? 30)) / 100, beiral = r.beiral ?? 0.5, esp = r.thickness ?? 0.12;
  const ativos = ladosAtivos(P, r.kind || 'quatro', r.lado ?? -1);
  // plano de cada água ativa: z = base + tg·d(p), d = distância para dentro a partir do lado desenhado
  const planos = [];
  P.forEach((p, i) => {
    if (!ativos[i]) return;
    const q = P[(i + 1) % n], u = v2.norm(v2.sub(q, p)), ni = v2.perp(u); // para dentro (ccw)
    planos.push({ i, a: ni[0] * tg, b: ni[1] * tg, c: base - tg * v2.dot(ni, p) });
  });
  const z = (p) => planos.length ? Math.min(...planos.map((pl) => pl.a * p[0] + pl.b * p[1] + pl.c)) : base;
  const contorno = deslocar(P, P.map(() => beiral));
  const faces = [];
  if (!planos.length) faces.push({ pts: contorno, pl: null });
  for (const pl of planos) {
    let f = contorno;
    for (const o of planos) if (o !== pl) f = recortar(f, o.a - pl.a, o.b - pl.b, o.c - pl.c); // pl ≤ o
    if (f.length >= 3 && Math.abs(area2d(f)) > 1e-6) faces.push({ pts: f, pl });
  }
  const mb = new MalhaBuilder();
  const zf = (p, pl) => pl ? pl.a * p[0] + pl.b * p[1] + pl.c : base;
  let areaReal = 0;
  for (const f of faces) {
    const top = f.pts.map((p) => [p[0], p[1], zf(p, f.pl)]);
    const pts2 = ccw(f.pts);
    const t3 = pts2.map((p) => [p[0], p[1], zf(p, f.pl)]);
    for (const [a, b, c] of earcut2d(pts2)) mb.poly([t3[a], t3[b], t3[c]]);
    for (const [a, b, c] of earcut2d(pts2)) mb.poly([t3[a], t3[c], t3[b]].map((p) => [p[0], p[1], p[2] - esp]));
    areaReal += areaPlana3(top);
  }
  // bordas do beiral (testeira)
  for (let i = 0; i < contorno.length; i++) {
    const p = contorno[i], q = contorno[(i + 1) % contorno.length];
    const k = 6; // amostra o lado (o telhado pode quebrar no meio)
    for (let s = 0; s < k; s++) {
      const a = v2.lerp(p, q, s / k), b = v2.lerp(p, q, (s + 1) / k), za = z(a), zb = z(b);
      mb.poly([[a[0], a[1], za - esp], [b[0], b[1], zb - esp], [b[0], b[1], zb], [a[0], a[1], za]]);
    }
  }
  // planta: contorno do beiral, linha das paredes e as arestas das águas (cumeeira e espigões)
  const plan = contorno.map((p, i) => [p, contorno[(i + 1) % contorno.length]]);
  const arestas = new Map();
  for (const f of faces) for (let i = 0; i < f.pts.length; i++) {
    const a = f.pts[i], b = f.pts[(i + 1) % f.pts.length];
    const k = [a, b].map((p) => `${Math.round(p[0] * 1000)},${Math.round(p[1] * 1000)}`).sort().join('|');
    arestas.set(k, (arestas.get(k) || 0) + 1);
    if (arestas.get(k) === 2) plan.push([a, b]);
  }
  const areaProj = Math.abs(area2d(contorno));
  const zs = faces.flatMap((f) => f.pts.map((p) => zf(p, f.pl)));
  return { solid: mb.finalizar(20), plan, pegada: contorno, contorno, area: areaReal, areaProjecao: areaProj, aguas: planos.length,
    z0: Math.min(...zs) - esp, z1: Math.max(...zs), cumeeira: Math.max(...zs) - base, inclinacaoGraus: Math.atan(tg) * 180 / Math.PI, zEm: z };
}

// =====================================================================
// ESCADA: reta, em L ou em U, calculada pelo desnível (Blondel: 63 ≤ 2e + p ≤ 64 cm)
//   a = início, dir = direção da subida; width; kind; vira = 1 (esquerda) ou −1 (direita)
// =====================================================================
export function calculoEscada(desnivel, alvoEspelho = 0.175) {
  const n = Math.max(2, Math.ceil(desnivel / alvoEspelho - 1e-6));
  const e = desnivel / n;
  const p = Math.min(0.32, Math.max(0.25, Math.round((0.635 - 2 * e) * 1000) / 1000));
  return { n, e, p, blondel: 2 * e + p, ok: 2 * e + p >= 0.63 - 1e-6 && 2 * e + p <= 0.65 + 1e-6 && e <= 0.18 + 1e-6 && p >= 0.28 - 1e-6 };
}

export function lancesEscada(modelo, s) {
  const z0 = modelo.nivel(s.level).elevation;
  const H = s.height ?? (modelo.topoNivel(s.level) - z0);
  const c = calculoEscada(H, s.riser || 0.175);
  const p = s.tread || c.p, W = s.width ?? 1.2, u = v2.norm(s.dir || [1, 0]), lado = v2.mul(v2.perp(u), s.vira === -1 ? -1 : 1);
  const lances = [];
  // cada lance: R espelhos e R − 1 pisos; o último espelho chega ao patamar ou ao piso de cima
  if ((s.kind === 'L' || s.kind === 'U') && c.n >= 4) {
    const R1 = Math.ceil(c.n / 2), R2 = c.n - R1;
    const b1 = v2.add(s.a, v2.mul(u, (R1 - 1) * p));
    lances.push({ a: s.a, u, ladoW: lado, R: R1, z: z0 });
    const zp = z0 + R1 * c.e;
    let pat;
    if (s.kind === 'L') {
      pat = [b1, v2.add(b1, v2.mul(u, W)), v2.add(v2.add(b1, v2.mul(u, W)), v2.mul(lado, W)), v2.add(b1, v2.mul(lado, W))];
      lances.push({ a: v2.add(b1, v2.mul(lado, W)), u: lado, ladoW: u, R: R2, z: zp });
    } else {
      const gap = s.vao ?? 0.1;
      pat = [b1, v2.add(b1, v2.mul(u, W)), v2.add(v2.add(b1, v2.mul(u, W)), v2.mul(lado, 2 * W + gap)), v2.add(b1, v2.mul(lado, 2 * W + gap))];
      lances.push({ a: v2.add(b1, v2.mul(lado, W + gap)), u: v2.mul(u, -1), ladoW: lado, R: R2, z: zp });
    }
    return { c, p, W, lances, patamar: { pts: pat, z: zp }, H, z0 };
  }
  lances.push({ a: s.a, u, ladoW: lado, R: c.n, z: z0 });
  return { c, p, W, lances, patamar: null, H, z0 };
}

export function geometriaEscada(modelo, s) {
  const E = lancesEscada(modelo, s);
  const { c, p, W } = E;
  const mb = new MalhaBuilder(), plan = [], esp = 0.12;
  const pegadas = [];
  const inc = c.e / p, cosA = 1 / Math.hypot(1, inc), desc = esp / cosA;
  let comp = 0;
  for (const [k, l] of E.lances.entries()) {
    const R = l.R, z = l.z, fim = (R - 1) * p;
    comp += fim;
    // a extrusão precisa de um referencial direito (u × largura = +z); senão as faces saem viradas
    const dir = v2.cross(l.u, l.ladoW) > 0, a0 = dir ? l.a : v2.add(l.a, v2.mul(l.ladoW, W)), lw = dir ? l.ladoW : v2.mul(l.ladoW, -1);
    const mapa = (uu, vv, w) => { const xy = v2.add(v2.add(a0, v2.mul(l.u, uu)), v2.mul(lw, w)); return [xy[0], xy[1], vv]; };
    if (R <= 1) continue;
    const pf = [[0, z]];
    for (let i = 1; i < R; i++) { pf.push([(i - 1) * p, z + i * c.e]); pf.push([i * p, z + i * c.e]); }
    // o último espelho encosta na borda do piso de cima: uma chapa de 2 cm fecha o degrau
    pf[pf.length - 1] = [fim - 0.02, z + (R - 1) * c.e];
    pf.push([fim - 0.02, z + R * c.e], [fim, z + R * c.e]);
    // laje da escada (waist): espessura medida abaixo dos cantos internos dos degraus
    pf.push([fim, z + (R - 1) * c.e - desc]);
    const u0 = desc / inc;
    if (u0 < fim) pf.push([u0, z]); else pf.push([fim, z]);
    extrudarPerfil(mb, pf.filter((q, i) => i === 0 || v2.dist(q, pf[i - 1]) > 1e-6), mapa, 0, W);
    // planta: contorno, pisos, linha de percurso com o círculo no início e a seta na chegada
    const A = l.a, B = v2.add(A, v2.mul(l.u, fim)), C = v2.add(B, v2.mul(l.ladoW, W)), D = v2.add(A, v2.mul(l.ladoW, W));
    pegadas.push([A, B, C, D]);
    plan.push([A, B], [B, C], [C, D], [D, A]);
    for (let i = 1; i < R - 1; i++) { const q = v2.add(A, v2.mul(l.u, i * p)); plan.push([q, v2.add(q, v2.mul(l.ladoW, W))]); }
    const m0 = v2.add(A, v2.mul(l.ladoW, W / 2)), m1 = v2.add(B, v2.mul(l.ladoW, W / 2));
    plan.push([m0, m1]);
    if (k === E.lances.length - 1) for (const sg of [1, -1]) plan.push([v2.add(m1, v2.add(v2.mul(l.u, -0.2), v2.mul(l.ladoW, 0.1 * sg))), m1]);
    if (k === 0) for (let i = 0; i < 12; i++) { const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2, r = 0.06; plan.push([v2.add(m0, [Math.cos(a0) * r, Math.sin(a0) * r]), v2.add(m0, [Math.cos(a1) * r, Math.sin(a1) * r])]); }
  }
  if (E.patamar) {
    prismaEm(mb, E.patamar.pts, E.patamar.z - esp, E.patamar.z);
    pegadas.push(E.patamar.pts);
    E.patamar.pts.forEach((q, i) => plan.push([q, E.patamar.pts[(i + 1) % 4]]));
  }
  const area = pegadas.reduce((acc, q) => acc + Math.abs(area2d(q)), 0);
  return { solid: mb.finalizar(30), plan, pegada: pegadas.flat(), pegadas, area, degraus: c.n, espelho: c.e, piso: p, blondel: 2 * c.e + p, ok: c.ok && p >= 0.28 - 1e-6,
    H: E.H, largura: W, comprimento: comp, lances: E.lances.length, z0: E.z0, z1: E.z0 + E.H };
}

// =====================================================================
// GUARDA-CORPO: corrimão no topo, montantes a cada ≤ 1,5 m e vidro ou barras (vão ≤ 11 cm, NBR 14718)
// =====================================================================
export function geometriaGuardaCorpo(modelo, g) {
  if (!g.pts || g.pts.length < 2) return null;
  const z0 = modelo.nivel(g.level).elevation + (g.offset || 0), H = g.height ?? 1.1;
  const solid = new MalhaBuilder(), glass = new MalhaBuilder(), plan = [];
  let L = 0;
  for (let i = 0; i < g.pts.length - 1; i++) {
    const a = g.pts[i], b = g.pts[i + 1], d = v2.dist(a, b);
    if (d < 1e-4) continue;
    L += d;
    const u = v2.norm(v2.sub(b, a));
    caixaAo(solid, v2.sub(a, v2.mul(u, 0.025)), v2.add(b, v2.mul(u, 0.025)), 0.05, z0 + H - 0.05, z0 + H); // corrimão
    const nm = Math.max(1, Math.ceil(d / 1.5));
    for (let k = 0; k <= nm; k++) { if (k === 0 && i > 0) continue; const q = v2.lerp(a, b, k / nm); caixaAo(solid, v2.sub(q, v2.mul(u, 0.02)), v2.add(q, v2.mul(u, 0.02)), 0.04, z0, z0 + H - 0.05); }
    if ((g.kind || 'vidro') === 'vidro') {
      caixaAo(glass, v2.add(a, v2.mul(u, 0.03)), v2.sub(b, v2.mul(u, 0.03)), 0.012, z0 + 0.05, z0 + H - 0.08);
    } else {
      caixaAo(solid, a, b, 0.03, z0 + 0.08, z0 + 0.11); // travessa de baixo
      const nb = Math.max(1, Math.round(d / 0.12));
      for (let k = 1; k < nb; k++) { const q = v2.lerp(a, b, k / nb); caixaAo(solid, v2.sub(q, v2.mul(u, 0.009)), v2.add(q, v2.mul(u, 0.009)), 0.018, z0 + 0.11, z0 + H - 0.05); }
    }
    const n = v2.mul(v2.perp(u), 0.025);
    plan.push([v2.add(a, n), v2.add(b, n)], [v2.sub(a, n), v2.sub(b, n)]);
  }
  const g2 = glass.pos.length ? glass.finalizar(30) : null;
  return { solid: solid.finalizar(30), glass: g2, plan, pegada: g.pts, L, H, z0, z1: z0 + H };
}

// =====================================================================
// PAREDE CORTINA: grade de montantes (verticais) e travessas (horizontais) com vidro
// =====================================================================
export function grade(L, H, mod, trav) {
  const nx = Math.max(1, Math.round(L / Math.max(0.3, mod))), ny = Math.max(1, Math.round(H / Math.max(0.3, trav)));
  return { nx, ny, dx: L / nx, dy: H / ny };
}
export function geometriaCortina(modelo, cw) {
  const L = v2.dist(cw.a, cw.b);
  if (L < 0.05) return null;
  const t = modelo.tipoCortina(cw.type);
  const z0 = modelo.nivel(cw.level).elevation + (cw.offset || 0);
  const H = cw.height ?? (modelo.topoNivel(cw.level) - z0);
  const u = v2.norm(v2.sub(cw.b, cw.a));
  const G = grade(L, H, cw.mod ?? t.mod, cw.trav ?? t.trav);
  const frame = new MalhaBuilder(), glass = new MalhaBuilder();
  const mw = t.mw, md = t.md, tw = t.tw, td = t.td;
  for (let i = 0; i <= G.nx; i++) {
    const q = v2.add(cw.a, v2.mul(u, i * G.dx)), s0 = i === 0 ? 0 : -mw / 2, s1 = i === G.nx ? 0 : mw / 2;
    caixaAo(frame, v2.add(q, v2.mul(u, s0)), v2.add(q, v2.mul(u, s1)), md, z0, z0 + H);
  }
  for (let j = 0; j <= G.ny; j++) {
    const z = z0 + j * G.dy, za = j === 0 ? z : z - tw / 2, zb = j === G.ny ? z : z + tw / 2;
    for (let i = 0; i < G.nx; i++) {
      const a = v2.add(cw.a, v2.mul(u, i * G.dx + (i === 0 ? 0 : mw / 2))), b = v2.add(cw.a, v2.mul(u, (i + 1) * G.dx - (i === G.nx - 1 ? 0 : mw / 2)));
      caixaAo(frame, a, b, td, j === 0 ? z : za, j === 0 ? z + tw : j === G.ny ? z : zb);
    }
  }
  for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) {
    const a = v2.add(cw.a, v2.mul(u, i * G.dx + mw / 2)), b = v2.add(cw.a, v2.mul(u, (i + 1) * G.dx - mw / 2));
    caixaAo(glass, a, b, 0.012, z0 + j * G.dy + tw / 2, z0 + (j + 1) * G.dy - tw / 2);
  }
  const n = v2.mul(v2.perp(u), md / 2);
  const plan = [[v2.add(cw.a, n), v2.add(cw.b, n)], [v2.sub(cw.a, n), v2.sub(cw.b, n)], [cw.a, cw.b]];
  for (let i = 0; i <= G.nx; i++) { const q = v2.add(cw.a, v2.mul(u, i * G.dx)); plan.push([v2.add(q, n), v2.sub(q, n)]); }
  const contorno = [v2.add(cw.a, n), v2.add(cw.b, n), v2.sub(cw.b, n), v2.sub(cw.a, n)];
  return { solid: frame.finalizar(30), glass: glass.finalizar(30), plan, pegada: contorno, contorno: ccw(contorno), L, H, z0, z1: z0 + H,
    area: L * H, paineis: G.nx * G.ny, montantes: G.nx + 1, travessas: G.ny + 1, perfilM: (G.nx + 1) * H, perfilT: (G.ny + 1) * L };
}

// =====================================================================
// TERRENO: contorno + pontos cotados → triangulação de Delaunay → superfície, saia e curvas de nível
// =====================================================================
export function delaunay(P) {
  const n = P.length;
  if (n < 3) return [];
  let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
  for (const p of P) { minx = Math.min(minx, p[0]); miny = Math.min(miny, p[1]); maxx = Math.max(maxx, p[0]); maxy = Math.max(maxy, p[1]); }
  const d = Math.max(maxx - minx, maxy - miny) * 20 + 1, cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
  const pts = [...P.map((p) => [p[0], p[1]]), [cx - d, cy - d], [cx + d, cy - d], [cx, cy + d]];
  let tris = [[n, n + 1, n + 2]];
  const circ = (t) => {
    const [a, b, c] = t.map((k) => pts[k]);
    const D = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (Math.abs(D) < 1e-12) return { x: 0, y: 0, r2: Infinity };
    const A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, C = c[0] ** 2 + c[1] ** 2;
    const x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / D, y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / D;
    return { x, y, r2: (a[0] - x) ** 2 + (a[1] - y) ** 2 };
  };
  let cs = tris.map(circ);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const ruins = [], bons = [], csb = [];
    tris.forEach((t, k) => { const c = cs[k]; if ((p[0] - c.x) ** 2 + (p[1] - c.y) ** 2 < c.r2 - 1e-12) ruins.push(t); else { bons.push(t); csb.push(c); } });
    const borda = new Map();
    for (const t of ruins) for (let e = 0; e < 3; e++) {
      const a = t[e], b = t[(e + 1) % 3], k = a < b ? `${a},${b}` : `${b},${a}`;
      if (borda.has(k)) borda.delete(k); else borda.set(k, [a, b]);
    }
    tris = bons; cs = csb;
    for (const [a, b] of borda.values()) { const t = [a, b, i]; tris.push(t); cs.push(circ(t)); }
  }
  return tris.filter((t) => t.every((k) => k < n)).map((t) => (area2d(t.map((k) => P[k])) < 0 ? [t[0], t[2], t[1]] : t));
}

function dentro(p, pol) {
  let c = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const a = pol[i], b = pol[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

export function geometriaTerreno(modelo, t) {
  if (!t.pts || t.pts.length < 3) return null;
  const zb = modelo.nivel(t.level).elevation;
  const borda = t.pts.map((p) => [p[0], p[1], p[2] ?? 0]);
  const original = [...borda, ...(t.pontos || []).filter((p) => dentro(p, borda))];
  const todos = pontosComPlataformas(modelo, t, original); // plataformas achatam a superfície (Revit: Building Pad)
  const T = tin(todos);
  const tris = T.tris.filter((tr) => { const c = [0, 1].map((k) => (todos[tr[0]][k] + todos[tr[1]][k] + todos[tr[2]][k]) / 3); return dentro(c, borda); });
  const mb = new MalhaBuilder();
  const P3 = todos.map((p) => [p[0], p[1], zb + p[2]]);
  for (const tr of tris) mb.poly(tr.map((k) => P3[k]));
  const zmin = Math.min(...P3.map((p) => p[2])) - (t.esp ?? 1);
  const B = ccw(borda);
  for (let i = 0; i < B.length; i++) {
    const a = B[i], b = B[(i + 1) % B.length];
    mb.poly([[a[0], a[1], zmin], [b[0], b[1], zmin], [b[0], b[1], zb + b[2]], [a[0], a[1], zb + a[2]]]);
  }
  mb.polyPlano([...B].reverse().map((p) => [p[0], p[1], zmin]), [0, 0, -1]);
  const solid = mb.finalizar(12);
  // curvas de nível (planta)
  const eq = t.equidistancia || 1, plan = [], curvas = [];
  const zs = todos.map((p) => p[2]);
  const z0 = Math.ceil(Math.min(...zs) / eq) * eq, z1 = Math.max(...zs);
  for (let zc = z0; zc <= z1 + 1e-9; zc += eq) {
    for (const tr of tris) {
      const q = tr.map((k) => todos[k]), cortes = [];
      for (let e = 0; e < 3; e++) {
        const a = q[e], b = q[(e + 1) % 3];
        if ((a[2] - zc) * (b[2] - zc) < 0 || (Math.abs(a[2] - zc) < 1e-9 && Math.abs(b[2] - zc) > 1e-9)) { const s = (zc - a[2]) / (b[2] - a[2]); cortes.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]); }
      }
      if (cortes.length >= 2 && v2.dist(cortes[0], cortes[1]) > 1e-6) { const s = [cortes[0], cortes[1]]; s.z = Math.round(zc * 1e6) / 1e6; plan.push(s); curvas.push(zc); }
    }
  }
  B.forEach((p, i) => plan.push([p, B[(i + 1) % B.length]]));
  const area = Math.abs(area2d(borda));
  let area3 = 0;
  for (const tr of tris) area3 += areaPlana3(tr.map((k) => P3[k]));
  // volume acima do nível de referência (para movimento de terra)
  let vol = 0;
  for (const tr of tris) { const q = tr.map((k) => todos[k]); vol += Math.abs(area2d(q)) * (q[0][2] + q[1][2] + q[2][2]) / 3; }
  const { grossas, rotulos } = curvasPrincipais(plan, eq, t.principal || 5, (modelo.doc.project?.geo?.Z0 || 0) + zb);
  // movimento de terra de cada plataforma: superfície original × plataforma
  const movimento = {};
  const pads = modelo.elementos.filter((e) => e.cls === 'pad' && e.host === t.id && e.pts?.length >= 3);
  if (pads.length) { const O = tin(original); for (const pd of pads) movimento[pd.id] = corteAterro(pd.pts, O.zEm, () => pd.z ?? 0); }
  const dentroB = (p) => dentro(p, borda);
  return { solid, plan, grossas, rotulos, pegada: borda, area, areaSuperficie: area3, volume: vol, triangulos: tris.length, pontos: todos.length, zMin: Math.min(...zs), zMax: z1, curvas: new Set(curvas).size, z0: zmin, z1: zb + z1, movimento,
    zRel: (p) => (dentroB(p) ? T.zEm(p) : null), zEm: (p) => { if (!dentroB(p)) return null; const z = T.zEm(p); return z == null ? null : zb + z; } };
}

// =====================================================================
// CLARABOIA: sobre uma cobertura (segue a água) ou uma laje (que ganha o furo); caixilho de 15 cm e vidro
// =====================================================================
export function cantosClaraboia(s) {
  const r = ((s.rot || 0) * Math.PI) / 180, u = [Math.cos(r), Math.sin(r)], n = v2.perp(u), w = (s.w ?? 0.9) / 2, d = (s.d ?? 0.9) / 2;
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => v2.add(s.p, v2.add(v2.mul(u, x), v2.mul(n, y))));
}
export function geometriaClaraboia(modelo, s) {
  const host = modelo.el(s.host);
  const cs = cantosClaraboia(s);
  let zEm;
  if (host?.cls === 'roof') { const g = geometriaCobertura(modelo, host); zEm = g ? g.zEm : () => modelo.topoNivel(s.level); }
  else if (host?.cls === 'slab') { const z = modelo.nivel(host.level).elevation + (host.offset || 0); zEm = () => z; }
  else { const z = modelo.topoNivel(s.level); zEm = () => z; }
  const zs = cs.map(zEm), curb = 0.15, aro = 0.06;
  const solid = new MalhaBuilder(), glass = new MalhaBuilder();
  // caixilho: anel entre o contorno e o contorno recuado, da água até 15 cm acima
  const c = s.p, dentro = cs.map((q) => v2.add(q, v2.mul(v2.norm(v2.sub(c, q)), aro * Math.SQRT2)));
  const zi = dentro.map(zEm);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const A = [...cs[i], zs[i] - 0.02], B = [...cs[j], zs[j] - 0.02], A2 = [...cs[i], zs[i] + curb], B2 = [...cs[j], zs[j] + curb];
    const a = [...dentro[i], zi[i] - 0.02], b = [...dentro[j], zi[j] - 0.02], a2 = [...dentro[i], zi[i] + curb], b2 = [...dentro[j], zi[j] + curb];
    solid.poly([A, B, B2, A2]); solid.poly([b, a, a2, b2]); solid.poly([A2, B2, b2, a2]); solid.poly([a, b, B, A]);
  }
  glass.poly(dentro.map((q, i) => [q[0], q[1], zi[i] + curb - 0.01]));
  glass.poly([...dentro].reverse().map((q, k) => { const i = 3 - k; return [q[0], q[1], zi[i] + curb - 0.02]; }));
  const plan = [...cs.map((q, i) => [q, cs[(i + 1) % 4]]), ...dentro.map((q, i) => [q, dentro[(i + 1) % 4]]), [dentro[0], dentro[2]], [dentro[1], dentro[3]]];
  return { solid: solid.finalizar(40), glass: glass.finalizar(40), plan, pegada: cs, area: (s.w ?? 0.9) * (s.d ?? 0.9), z0: Math.min(...zs) - 0.02, z1: Math.max(...zs) + curb };
}
