// SUPERFÍCIE NURBS (lado Rhino do Studio): B-spline racional com vetor de nós uniforme fixado nas pontas.
// A rede de controle é uma grade sobre um retângulo em planta; a altura de cada ponto vem de uma forma
// pronta (onda, sela, cúpula) ou da tabela livre. A superfície ganha espessura e vira um elemento do modelo.

import { MalhaBuilder } from './geom.js';
import { v2 } from './math.js';

// vetor de nós uniforme fixado: n pontos, grau p
export function nos(n, p) {
  const k = [];
  for (let i = 0; i <= n + p; i++) k.push(i <= p ? 0 : i >= n ? 1 : (i - p) / (n - p));
  return k;
}
// função de base de Cox–de Boor N(i, p) em u
export function base(i, p, u, k) {
  if (p === 0) {
    if (u === 1) return k[i] < 1 && k[i + 1] === 1 ? 1 : 0; // ponta final fechada
    return k[i] <= u && u < k[i + 1] ? 1 : 0;
  }
  const a = k[i + p] - k[i], b = k[i + p + 1] - k[i + 1];
  return (a ? ((u - k[i]) / a) * base(i, p - 1, u, k) : 0) + (b ? ((k[i + p + 1] - u) / b) * base(i + 1, p - 1, u, k) : 0);
}
// ponto da superfície: P[i][j] = [x, y, z], W[i][j] = peso
export function ponto(P, W, p, q, u, v) {
  const nu = P.length, nv = P[0].length, ku = nos(nu, p), kv = nos(nv, q);
  let x = 0, y = 0, z = 0, s = 0;
  for (let i = 0; i < nu; i++) {
    const bu = base(i, p, u, ku);
    if (!bu) continue;
    for (let j = 0; j < nv; j++) {
      const b = bu * base(j, q, v, kv) * (W ? W[i][j] : 1);
      if (!b) continue;
      x += b * P[i][j][0]; y += b * P[i][j][1]; z += b * P[i][j][2]; s += b;
    }
  }
  return [x / s, y / s, z / s];
}

// alturas da rede de controle pela forma pronta
export function alturas(e) {
  const nu = e.nu ?? 6, nv = e.nv ?? 6, A = e.amplitude ?? 1, o = e.ondas ?? 1;
  const H = [];
  for (let i = 0; i < nu; i++) {
    H.push([]);
    for (let j = 0; j < nv; j++) {
      const s = i / (nu - 1), t = j / (nv - 1), x = 2 * s - 1, y = 2 * t - 1;
      let h = 0;
      if (e.forma === 'onda') h = A * Math.sin(2 * Math.PI * o * s);
      else if (e.forma === 'ondas2') h = A * Math.sin(2 * Math.PI * o * s) * Math.cos(Math.PI * o * t);
      else if (e.forma === 'sela') h = A * (x * x - y * y);
      else if (e.forma === 'cupula') h = A * (1 - (x * x + y * y) / 2);
      else h = e.livre?.[i]?.[j] ?? 0;
      H[i].push(h);
    }
  }
  return H;
}

export function rede(modelo, e) {
  if (e.controle) return e.controle; // rede 3D livre (loft dos nós paramétricos, assado)
  const nu = e.nu ?? 6, nv = e.nv ?? 6, r = ((e.rot || 0) * Math.PI) / 180, u = [Math.cos(r), Math.sin(r)], n = v2.perp(u);
  const z0 = modelo.nivel(e.level).elevation + (e.base ?? 3), H = alturas(e);
  return H.map((col, i) => col.map((h, j) => { const q = v2.add(e.p, v2.add(v2.mul(u, (e.w * i) / (nu - 1)), v2.mul(n, (e.d * j) / (nv - 1)))); return [q[0], q[1], z0 + h]; }));
}

// avaliador da superfície do elemento (para a malha e para os nós paramétricos)
export function superficie(modelo, e) {
  const P = rede(modelo, e), g = Math.min(e.grauU ?? 3, P.length - 1), gv = Math.min(3, P[0].length - 1);
  const S = (u, v) => ponto(P, null, g, gv, Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
  const d = 1e-3;
  const normal = (u, v) => {
    const a = S(Math.min(1, u + d), v), b = S(Math.max(0, u - d), v), c = S(u, Math.min(1, v + d)), f = S(u, Math.max(0, v - d));
    const du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dv = [c[0] - f[0], c[1] - f[1], c[2] - f[2]];
    const nn = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], l = Math.hypot(...nn) || 1;
    const ul = Math.hypot(...du) || 1, vl = Math.hypot(...dv) || 1;
    return { n: nn.map((x) => x / l), du: du.map((x) => x / ul), dv: dv.map((x) => x / vl) };
  };
  return { S, normal, P };
}

export function geometriaNurbs(modelo, e) {
  if (!e.controle && (!e.p || !(e.w > 0) || !(e.d > 0))) return null;
  const { S, normal, P } = superficie(modelo, e), N = e.resolucao ?? 28, t = e.espessura ?? 0.06;
  const top = [], bot = [];
  for (let i = 0; i <= N; i++) {
    top.push([]); bot.push([]);
    for (let j = 0; j <= N; j++) {
      const u = i / N, v = j / N, q = S(u, v), nn = normal(u, v).n;
      top[i].push(q); bot[i].push([q[0] - nn[0] * t, q[1] - nn[1] * t, q[2] - nn[2] * t]);
    }
  }
  const mb = new MalhaBuilder();
  let area = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const a = top[i][j], b = top[i + 1][j], c = top[i + 1][j + 1], d = top[i][j + 1];
    mb.poly([a, b, c]); mb.poly([a, c, d]);
    const A = bot[i][j], B = bot[i + 1][j], C = bot[i + 1][j + 1], D = bot[i][j + 1];
    mb.poly([A, C, B]); mb.poly([A, D, C]);
    const cr = (p, q, r) => { const x = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], y = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; return Math.hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]) / 2; };
    area += cr(a, b, c) + cr(a, c, d);
  }
  // bordas
  const borda = (pts, pb) => { for (let k = 0; k < pts.length - 1; k++) mb.poly([pts[k], pts[k + 1], pb[k + 1], pb[k]]); };
  borda(top.map((c) => c[0]), bot.map((c) => c[0]));
  borda(top.map((c) => c[N]).reverse(), bot.map((c) => c[N]).reverse());
  borda([...top[N]], [...bot[N]]);
  borda([...top[0]].reverse(), [...bot[0]].reverse());
  // planta: o contorno e a rede de controle
  const cont = [...top.map((c) => c[0]), ...top[N], ...top.map((c) => c[N]).reverse(), ...[...top[0]].reverse()].map((q) => [q[0], q[1]]);
  const plan = cont.map((q, k) => [q, cont[(k + 1) % cont.length]]);
  const zs = top.flat().map((q) => q[2]);
  return { solid: mb.finalizar(35), plan, pegada: cont, area, volume: area * t, controle: P, z0: Math.min(...zs) - t, z1: Math.max(...zs) };
}
