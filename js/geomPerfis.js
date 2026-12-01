// Geometria dos pilares e vigas de perfil (aço, concreto, tubos) e das colunas clássicas.
// Extrusão de uma seção 2D (com furo, nos tubos) entre dois quadros; colunas por revolução com caneluras.
import { MalhaBuilder, earcut2d, normalPoly } from './geom.js';
import { perfilPorId, secaoPerfil, areaSecao, ORDENS, contornoFuste } from './perfis.js';
import { v2 } from './math.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// face plana com a orientação pedida (o renderizador usa o lado da face para o poché)
function face(mb, pts, n) { const nn = normalPoly(pts); if (!nn) return; mb.poly(dot(nn, n) < 0 ? [...pts].reverse() : pts); }
// tampa de uma seção qualquer (côncava): triangula no plano da seção e leva para 3D
function tampa(mb, sec, map, n) {
  const P = sec.map(map);
  for (const [a, b, c] of earcut2d(sec)) {
    const t = [P[a], P[b], P[c]], nt = normalPoly(t); if (!nt) continue;
    for (const p of dot(nt, n) < 0 ? [t[0], t[2], t[1]] : t) { mb.pos.push(p[0], p[1], p[2]); mb.nor.push(n[0], n[1], n[2]); }
  }
  mb.faces.push({ pts: P, n });
}

// extrusão: map0 e map1 levam (x, y) da seção para 3D nas duas pontas; eixo = direção de 0 para 1
export function extrudarSecao(sec, map0, map1, eixo) {
  const mb = new MalhaBuilder(), E = sec.ext, F = sec.furo;
  const lados = (pol, fora) => { for (let i = 0; i < pol.length; i++) { const a = pol[i], b = pol[(i + 1) % pol.length], q = [map0(a), map0(b), map1(b), map1(a)];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ns = [b[1] - a[1], -(b[0] - a[0])]; // normal 2D para fora (polígono anti-horário)
    const m0 = map0(mid), m1 = map0([mid[0] + ns[0] * 1e-3 * (fora ? 1 : -1), mid[1] + ns[1] * 1e-3 * (fora ? 1 : -1)]);
    face(mb, q, [m1[0] - m0[0], m1[1] - m0[1], m1[2] - m0[2]]); } };
  lados(E, true);
  if (F && F.length === E.length) {
    lados(F, false);
    for (const [map, n] of [[map0, eixo.map((v) => -v)], [map1, eixo]]) for (let i = 0; i < E.length; i++) { const j = (i + 1) % E.length; face(mb, [map(E[i]), map(E[j]), map(F[j]), map(F[i])], n); }
  } else { tampa(mb, E, map0, eixo.map((v) => -v)); tampa(mb, E, map1, eixo); }
  return mb.finalizar(35);
}

// anticlockwise
const ccw = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? [...P].reverse() : P; };

// ---------- pilar de perfil ----------
export function geometriaPilarPerfil(c, t, z0, z1) {
  const p = perfilPorId(t.perfil), sec = secaoPerfil(p);
  if (!sec) return null;
  if (p.forma === 'ORDEM') return colunaClassica(c, p, t, z0, z1);
  const r = ((c.rot || 0) * Math.PI) / 180, co = Math.cos(r), si = Math.sin(r);
  const P2 = (q) => [c.p[0] + q[0] * co - q[1] * si, c.p[1] + q[0] * si + q[1] * co];
  const s = { ext: ccw(sec.ext), furo: sec.furo ? ccw(sec.furo) : null };
  const solid = extrudarSecao(s, (q) => [...P2(q), z0], (q) => [...P2(q), z1], [0, 0, 1]);
  const contorno = s.ext.map(P2), A = areaSecao(sec);
  return { solid, contorno, furos: s.furo ? [s.furo.map(P2)] : [], pegada: contorno, plan: [], area: A, H: z1 - z0, volume: A * (z1 - z0), massa: p.kg ? p.kg * (z1 - z0) : null, perfil: p };
}

// ---------- viga de perfil: a seção corre ao longo do eixo, com o topo na cota da viga ----------
export function geometriaVigaPerfil(b, t, zt) {
  const p = perfilPorId(t.perfil), sec = secaoPerfil(p);
  if (!sec || p.forma === 'ORDEM') return null;
  const u = v2.norm(v2.sub(b.b, b.a)), n = v2.perp(u), L = v2.dist(b.a, b.b), zc = zt - sec.h / 2;
  const at = (o) => (q) => { const base = v2.add(o, v2.mul(n, q[0])); return [base[0], base[1], zc + q[1]]; };
  const s = { ext: ccw(sec.ext), furo: sec.furo ? ccw(sec.furo) : null };
  const solid = extrudarSecao(s, at(b.a), at(b.b), [u[0], u[1], 0]);
  const hw = sec.w / 2, contorno = [v2.add(b.a, v2.mul(n, hw)), v2.add(b.b, v2.mul(n, hw)), v2.sub(b.b, v2.mul(n, hw)), v2.sub(b.a, v2.mul(n, hw))];
  const A = areaSecao(sec);
  return { solid, contorno, pegada: contorno, plan: [], L, z0: zt - sec.h, z1: zt, volume: A * L, massa: p.kg ? p.kg * L : null, perfil: p };
}

// ---------- coluna clássica ----------
// D (módulo) = diâmetro do fuste na base; a altura da coluna vem do nível; o fuste é o que sobra entre a base e o capitel
function colunaClassica(c, p, t, z0, z1) {
  const o = ORDENS[p.ordem], D = (t.w || p.D / 1000), H = z1 - z0, R = D / 2;
  const hBase = o.base.length ? 0.5 * D : 0, hCap = o.hCap * D, hFuste = Math.max(0.2, H - hBase - hCap);
  const mb = new MalhaBuilder(), cx = c.p[0], cy = c.p[1], rot = ((c.rot || 0) * Math.PI) / 180;
  const N = (o.caneluras || 8) * 6;
  // anéis: cada um é um contorno polar fechado na cota z; costura anéis consecutivos
  const anel = (z, rFun) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * Math.PI + rot, r = rFun(a); return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]; });
  const costurar = (A, B) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; mb.poly([A[i], A[j], B[j], B[i]]); } };
  const tampaAnel = (A, cima) => { const cen = [cx, cy, A[0][2]]; for (let i = 0; i < N; i++) { const j = (i + 1) % N; mb.poly(cima ? [cen, A[i], A[j]] : [cen, A[j], A[i]]); } };
  // perfil de revolução (base e capitel) em módulos → anéis redondos (ou quadrados no plinto e no ábaco)
  const quadrado = (meia) => (a) => meia / Math.max(Math.abs(Math.cos(a - rot)), Math.abs(Math.sin(a - rot)));
  const redondo = (r) => () => r;
  const aneis = [];
  // base: o primeiro trecho (plinto) é quadrado
  o.base.forEach(([r, h], i) => aneis.push(anel(z0 + h * D, i <= 1 ? quadrado(r * D) : redondo(r * D))));
  // fuste: êntase (afina 1/6 no terço de cima) e caneluras
  const k = o.caneluras, prof = R * 0.06;
  const canel = (rr) => (a) => { if (!k) return rr; const f = (((a - rot) / (2 * Math.PI)) * k % 1 + 1) % 1; return o.aresta ? rr - prof * Math.sin(Math.PI * f) : f < 0.78 ? rr - prof * Math.sin((Math.PI * f) / 0.78) : rr; };
  const nf = 12;
  for (let i = 0; i <= nf; i++) { const t2 = i / nf, rr = R * (t2 < 1 / 3 ? 1 : 1 - (1 / 6) * ((t2 - 1 / 3) / (2 / 3)) ** 1.4); aneis.push(anel(z0 + hBase + t2 * hFuste, canel(rr))); }
  // capitel: o último trecho (ábaco) é quadrado; o coríntio ganha os lóbulos das folhas de acanto
  const zc = z0 + hBase + hFuste, nc = o.capitel.length;
  o.capitel.forEach(([r, h], i) => {
    const quad = i >= nc - 2;
    const fol = o.acanto && !quad && h > 0.1 ? (a) => r * D * (1 + 0.07 * Math.max(0, Math.cos(8 * (a - rot)))) : null;
    aneis.push(anel(zc + h * D, quad ? quadrado(r * D) : fol || redondo(r * D)));
  });
  tampaAnel(aneis[0], false);
  for (let i = 0; i + 1 < aneis.length; i++) costurar(aneis[i], aneis[i + 1]);
  tampaAnel(aneis[aneis.length - 1], true);
  // volutas jônicas: dois rolos nas laterais, sob o ábaco
  if (o.volutas) {
    const zv = zc + 0.12 * D, rv = 0.16 * D, ex = 0.56 * D, prof2 = 0.42 * D;
    for (const sg of [-1, 1]) {
      const centro = [cx + Math.cos(rot) * sg * ex, cy + Math.sin(rot) * sg * ex], dirY = [-Math.sin(rot), Math.cos(rot)];
      const anelV = (s) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * Math.PI, rr = rv * (1 - 0.12 * Math.abs(s)); return [centro[0] + Math.cos(rot) * Math.cos(a) * rr + dirY[0] * s * prof2, centro[1] + Math.sin(rot) * Math.cos(a) * rr + dirY[1] * s * prof2, zv + Math.sin(a) * rr]; });
      const ns = [-1, -0.6, 0, 0.6, 1].map(anelV);
      for (let i = 0; i + 1 < ns.length; i++) for (let j = 0; j < 16; j++) { const q = (j + 1) % 16; mb.poly([ns[i][j], ns[i][q], ns[i + 1][q], ns[i + 1][j]]); }
      for (const [A, cima] of [[ns[0], false], [ns[ns.length - 1], true]]) { const cen = A.reduce((s2, p2) => [s2[0] + p2[0] / 16, s2[1] + p2[1] / 16, s2[2] + p2[2] / 16], [0, 0, 0]); for (let j = 0; j < 16; j++) { const q = (j + 1) % 16; mb.poly(cima ? [cen, A[j], A[q]] : [cen, A[q], A[j]]); } }
    }
  }
  const solid = mb.finalizar(28);
  // planta: o fuste cortado (com as caneluras) e, em projeção, o plinto e o ábaco
  const pc = 1.2, tCorte = Math.max(0, Math.min(1, (pc - hBase) / hFuste));
  const r0 = ((a) => a)(0);
  const contorno = contornoFuste({ ...p, D: D * 1000 }, tCorte).map((q) => [cx + q[0] * Math.cos(rot) - q[1] * Math.sin(rot), cy + q[0] * Math.sin(rot) + q[1] * Math.cos(rot)]);
  const plan = [];
  const quadPlan = (meia) => { const q = [[-meia, -meia], [meia, -meia], [meia, meia], [-meia, meia]].map(([x, y]) => [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); for (let i = 0; i < 4; i++) plan.push([q[i], q[(i + 1) % 4]]); };
  if (o.base.length) quadPlan(o.base[0][0] * D);
  quadPlan(o.abaco * D);
  void r0;
  return { solid, contorno, pegada: contorno, plan, area: Math.PI * R * R, H, volume: Math.PI * R * R * H * 0.92, perfil: p, ordem: p.ordem };
}
