// CORTE E FACHADA VETORIAIS (para DXF e PDF): o plano corta as malhas (contornos cortados = poché) e as
// arestas do que fica além do plano são desenhadas só onde ninguém as esconde. A ocultação é feita com um
// z-buffer em software (como os desenhos de linha oculta do ArchiCAD e do Revit, só que por amostragem).
// Coordenadas de saída: s ao longo da linha do corte (m) e z (cota, m).
import { v2 } from './math.js';

const SEM_CORTE = new Set(['zone', 'anot', 'section', 'grid', 'lote', 'dim', 'camera', 'guia']);

// medidas do corte a partir da caixa do modelo (o mesmo enquadramento da imagem de corte)
export function enquadrarCorte(sec, caixa) {
  const u0 = v2.norm(v2.sub(sec.b, sec.a)), n = [u0[1], -u0[0]], u = [n[1], -n[0]];
  let s0 = Infinity, s1 = -Infinity;
  for (const x of [caixa[0][0], caixa[1][0]]) for (const y of [caixa[0][1], caixa[1][1]]) { const v = (x - sec.a[0]) * u[0] + (y - sec.a[1]) * u[1]; s0 = Math.min(s0, v); s1 = Math.max(s1, v); }
  return { o: sec.a, n, u, cortar: sec.kind !== 'fachada', s0: s0 - 0.6, s1: s1 + 0.6, z0: Math.min(caixa[0][2], 0) - 0.4, z1: caixa[1][2] + 0.4 };
}

export function corteVetorial(modelo, geos, sec, caixa, { res = 0.02, tol = 0.04 } = {}) {
  const C = enquadrarCorte(sec, caixa), { o, n, u, cortar } = C;
  const S = (x, y) => (x - o[0]) * u[0] + (y - o[1]) * u[1], D = (x, y) => (x - o[0]) * n[0] + (y - o[1]) * n[1];
  // a grade não passa de ~3 milhões de células
  const largura = C.s1 - C.s0, altura = C.z1 - C.z0;
  res = Math.max(res, Math.sqrt((largura * altura) / 3e6));
  const W = Math.ceil(largura / res) + 1, H = Math.ceil(altura / res) + 1, zb = new Float32Array(W * H).fill(Infinity);
  const els = modelo.elementos.filter((e) => !SEM_CORTE.has(e.cls) && modelo.visivel(e) && geos.get(e.id));
  // pontos no sistema do corte: [s, z, d]
  const tri3 = (P, i) => [0, 3, 6].map((k) => [S(P[i + k], P[i + k + 1]), P[i + k + 2], D(P[i + k], P[i + k + 1])]);
  const recortar = (pol) => { // Sutherland–Hodgman contra d ≥ 0
    if (!cortar) return pol;
    const out = [];
    for (let i = 0; i < pol.length; i++) {
      const a = pol[i], b = pol[(i + 1) % pol.length];
      if (a[2] >= 0) out.push(a);
      if ((a[2] >= 0) !== (b[2] >= 0)) { const t = a[2] / (a[2] - b[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0]); }
    }
    return out;
  };
  const rasterTri = (a, b, c) => {
    const gx = (p) => (p[0] - C.s0) / res, gy = (p) => (p[1] - C.z0) / res;
    const ax = gx(a), ay = gy(a), bx = gx(b), by = gy(b), cx = gx(c), cy = gy(c);
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-12) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, w2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den, w3 = 1 - w1 - w2;
      if (w1 < -0.02 || w2 < -0.02 || w3 < -0.02) continue;
      const d = w1 * a[2] + w2 * b[2] + w3 * c[2], k = y * W + x;
      if (d < zb[k]) zb[k] = d;
    }
  };
  // 1) z-buffer de tudo o que é opaco além do plano (o vidro não esconde)
  for (const e of els) {
    const g = geos.get(e.id);
    for (const k of ['solid', 'frame', 'leaf']) {
      const P = g[k]?.pos; if (!P) continue;
      for (let i = 0; i < P.length; i += 9) {
        const pol = recortar(tri3(P, i));
        for (let j = 1; j + 1 < pol.length; j++) rasterTri(pol[0], pol[j], pol[j + 1]);
      }
    }
  }
  // 2) contornos cortados: a interseção de cada triângulo com o plano, encadeada em laços por elemento
  const cortes = [];
  if (cortar) for (const e of els) {
    const g = geos.get(e.id), segs = [];
    for (const k of ['solid', 'frame', 'leaf']) {
      const P = g[k]?.pos; if (!P) continue;
      for (let i = 0; i < P.length; i += 9) {
        const t = tri3(P, i).map((p) => [p[0], p[1], p[2] === 0 ? 1e-7 : p[2]]), q = [];
        for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3]; if ((a[2] > 0) !== (b[2] > 0)) { const f = a[2] / (a[2] - b[2]); q.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } }
        if (q.length === 2 && Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) > 1e-6) segs.push(q);
      }
    }
    if (segs.length) cortes.push({ id: e.id, cls: e.cls, laços: encadear(segs) });
  }
  // 3) arestas em vista: amostradas e testadas contra o z-buffer
  const linhas = [], vis = (s, z, d) => {
    const x = Math.floor((s - C.s0) / res), y = Math.floor((z - C.z0) / res);
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    return d <= zb[y * W + x] + tol;
  };
  for (const e of els) {
    const g = geos.get(e.id);
    for (const k of ['solid', 'frame', 'leaf', 'glass']) {
      const E = g[k]?.edges; if (!E) continue;
      for (let i = 0; i < E.length; i += 6) {
        let a = [S(E[i], E[i + 1]), E[i + 2], D(E[i], E[i + 1])], b = [S(E[i + 3], E[i + 4]), E[i + 5], D(E[i + 3], E[i + 4])];
        if (cortar) { if (a[2] < 0 && b[2] < 0) continue; if (a[2] < 0 || b[2] < 0) { const t = a[2] / (a[2] - b[2]), m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0]; if (a[2] < 0) a = m; else b = m; } }
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 1e-5) continue;
        const N = Math.max(1, Math.ceil(L / (res * 0.7)));
        let ini = null;
        for (let j = 0; j <= N; j++) {
          const t = j / N, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], ok = vis(p[0], p[1], p[2]);
          if (ok && !ini) ini = p;
          if ((!ok || j === N) && ini) { const fim = ok ? p : [a[0] + (b[0] - a[0]) * ((j - 1) / N), a[1] + (b[1] - a[1]) * ((j - 1) / N)]; if (Math.hypot(fim[0] - ini[0], fim[1] - ini[1]) > res * 0.5) linhas.push({ id: e.id, cls: e.cls, vidro: k === 'glass', a: [ini[0], ini[1]], b: [fim[0], fim[1]] }); ini = null; }
        }
      }
    }
  }
  return { cortes, linhas, quadro: C, niveis: modelo.niveisOrdenados().map((l) => ({ nome: l.name, cota: l.elevation })) };
}

// segmentos soltos → laços fechados (pontas coincidentes até 0,1 mm)
export function encadear(segs) {
  const ch = (p) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)}`, mapa = new Map();
  segs.forEach((s, i) => { for (const p of s) { const k = ch(p); if (!mapa.has(k)) mapa.set(k, []); mapa.get(k).push(i); } });
  const usado = new Uint8Array(segs.length), laços = [];
  for (let i = 0; i < segs.length; i++) {
    if (usado[i]) continue;
    usado[i] = 1;
    const laço = [segs[i][0], segs[i][1]];
    for (;;) {
      const k = ch(laço[laço.length - 1]), prox = (mapa.get(k) || []).find((j) => !usado[j]);
      if (prox == null) break;
      usado[prox] = 1;
      const s = segs[prox]; laço.push(ch(s[0]) === k ? s[1] : s[0]);
    }
    if (laço.length > 3 && ch(laço[0]) === ch(laço[laço.length - 1])) laço.pop();
    // tira os pontos alinhados (as malhas trianguladas deixam muitos)
    const limpo = laço.filter((p, j) => { const a = laço[(j - 1 + laço.length) % laço.length], b = laço[(j + 1) % laço.length]; return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-8; });
    if (limpo.length >= 3) laços.push(limpo);
  }
  return laços;
}

// caixa do modelo pelas malhas (o mesmo cálculo de App.caixa)
export function caixaModelo(geos) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const g of geos.values()) {
    if (!g.solid) { for (const q of g.pegada || []) for (let k = 0; k < 2; k++) { mn[k] = Math.min(mn[k], q[k]); mx[k] = Math.max(mx[k], q[k]); } continue; }
    const p = g.solid.pos;
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[i + k]); mx[k] = Math.max(mx[k], p[i + k]); }
  }
  return isFinite(mn[0]) ? [mn, mx] : null;
}
