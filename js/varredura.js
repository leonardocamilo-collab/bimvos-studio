// SIGA-ME (SketchUp Follow Me): um perfil 2D varrido ao longo de um caminho em planta, com cantos em meia-esquadria.
// Perfil em (u, v): u = para fora (à direita do sentido do caminho), v = para cima; em metros, a partir do caminho.
// Uso típico: rodapé, platibanda, rufo, cornija, calha, meio-fio, banco, mureta.

import { MalhaBuilder, area2d, earcut2d } from './geom.js';
import { v2 } from './math.js';

export const PERFIS = {
  retangulo: { nome: 'Retângulo', campos: ['w', 'h'], padrao: { w: 0.15, h: 0.4 } },
  rodape: { nome: 'Rodapé', campos: ['w', 'h'], padrao: { w: 0.015, h: 0.07 } },
  platibanda: { nome: 'Platibanda com rufo', campos: ['w', 'h'], padrao: { w: 0.19, h: 0.8 } },
  cornija: { nome: 'Cornija (moldura)', campos: ['w', 'h'], padrao: { w: 0.12, h: 0.18 } },
  calha: { nome: 'Calha em U', campos: ['w', 'h'], padrao: { w: 0.25, h: 0.15 } },
  meiofio: { nome: 'Meio-fio', campos: ['w', 'h'], padrao: { w: 0.15, h: 0.3 } },
  circulo: { nome: 'Tubo (círculo)', campos: ['w'], padrao: { w: 0.1 } },
};

// contorno do perfil (anti-horário em u, v)
export function contornoPerfil(kind, w, h) {
  switch (kind) {
    case 'circulo': { const r = w / 2; return Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return [r + r * Math.cos(t), r + r * Math.sin(t)]; }); }
    case 'platibanda': { const ab = Math.min(0.04, w / 4), rf = 0.03; return [[0, 0], [w, 0], [w, h], [w + ab, h], [w + ab, h + rf], [-ab, h + rf], [-ab, h], [0, h]]; }
    case 'cornija': return [[0, 0], [w * 0.35, 0], [w * 0.35, h * 0.3], [w * 0.7, h * 0.45], [w * 0.7, h * 0.7], [w, h * 0.8], [w, h], [0, h]];
    case 'calha': { const e = Math.min(0.012, w / 10); return [[0, 0], [w, 0], [w, h], [w - e, h], [w - e, e], [e, e], [e, h], [0, h]]; }
    case 'meiofio': return [[0, 0], [w, 0], [w, h * 0.85], [w * 0.75, h], [0, h]];
    default: return [[0, 0], [w, 0], [w, h], [0, h]];
  }
}

export function perfilDe(e) {
  if (e.pts?.length >= 3) return e.pts;
  const k = PERFIS[e.kind] ? e.kind : 'retangulo', p = PERFIS[k].padrao;
  return contornoPerfil(k, e.w ?? p.w, e.h ?? p.h ?? e.w ?? p.w);
}
// caminho no sentido em que o perfil fica do lado pedido: fechado → anti-horário = para fora; aberto → à direita
export function caminhoOrientado(e) {
  let c = e.caminho.map((p) => [p[0], p[1]]);
  if (e.fechado && c.length > 2) { if (area2d(c) < 0) c.reverse(); }
  if ((e.lado || 'fora') === 'dentro') c.reverse();
  return c;
}

// anéis do perfil em cada vértice do caminho (meia-esquadria pela bissetriz)
export function aneis(caminho, fechado, perfil, z0) {
  const P = caminho.filter((p, i, a) => i === 0 || v2.dist(p, a[i - 1]) > 1e-6);
  if (fechado && P.length > 2 && v2.dist(P[0], P[P.length - 1]) < 1e-6) P.pop();
  const n = P.length;
  if (n < 2) return [];
  const dir = (i) => v2.norm(v2.sub(P[(i + 1) % n], P[i]));
  const out = [];
  for (let i = 0; i < n; i++) {
    let d0, d1;
    if (fechado) { d0 = dir((i - 1 + n) % n); d1 = dir(i); } else { d0 = i === 0 ? dir(0) : dir(i - 1); d1 = i === n - 1 ? dir(n - 2) : dir(i); }
    const n0 = [d0[1], -d0[0]], n1 = [d1[1], -d1[0]]; // à direita
    let nm = v2.add(n0, n1); const L = Math.hypot(nm[0], nm[1]);
    nm = L < 1e-9 ? n0 : v2.mul(nm, 1 / L);
    const k = 1 / Math.max(0.2, v2.dot(nm, n0)); // limita a esquadria em ângulos muito agudos
    out.push(perfil.map(([u, v]) => [P[i][0] + nm[0] * u * k, P[i][1] + nm[1] * u * k, z0 + v]));
  }
  if (fechado) out.push(out[0]);
  return out;
}

export function geometriaVarredura(modelo, e) {
  if (!e.caminho || e.caminho.length < 2) return null;
  let perfil = perfilDe(e);
  if (area2d(perfil) < 0) perfil = [...perfil].reverse();
  const z0 = modelo.nivel(e.level).elevation + (e.z || 0);
  const R = aneis(caminhoOrientado(e), !!e.fechado, perfil, z0);
  if (R.length < 2) return null;
  const mb = new MalhaBuilder(), m = perfil.length;
  // o sentido das faces laterais depende de o perfil ficar à direita: com (u para a direita, v para cima) e perfil anti-horário,
  // a face p→q ao longo do caminho fica para fora
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < m; j++) {
    const a = R[i][j], b = R[i][(j + 1) % m], c = R[i + 1][(j + 1) % m], d = R[i + 1][j];
    mb.poly([a, d, c, b]);
  }
  if (!e.fechado) {
    const tris = earcut2d(perfil);
    for (const t of tris) { mb.poly([R[0][t[0]], R[0][t[1]], R[0][t[2]]]); const U = R[R.length - 1]; mb.poly([U[t[0]], U[t[2]], U[t[1]]]); }
  }
  // planta: as duas linhas extremas do perfil (min e max de u) ao longo do caminho
  const us = perfil.map((p) => p[0]), jMin = us.indexOf(Math.min(...us)), jMax = us.indexOf(Math.max(...us));
  const plan = [];
  for (let i = 0; i + 1 < R.length; i++) for (const j of [jMin, jMax]) plan.push([[R[i][j][0], R[i][j][1]], [R[i + 1][j][0], R[i + 1][j][1]]]);
  if (!e.fechado) for (const r of [R[0], R[R.length - 1]]) plan.push([[r[jMin][0], r[jMin][1]], [r[jMax][0], r[jMax][1]]]);
  let L = 0; for (let i = 0; i + 1 < e.caminho.length; i++) L += v2.dist(e.caminho[i], e.caminho[i + 1]);
  if (e.fechado && e.caminho.length > 2) L += v2.dist(e.caminho[e.caminho.length - 1], e.caminho[0]);
  const areaPerfil = Math.abs(area2d(perfil));
  const vs = perfil.map((p) => p[1]);
  return { solid: mb.finalizar(30), plan, L, volume: L * areaPerfil, areaPerfil, z0: z0 + Math.min(...vs), z1: z0 + Math.max(...vs), pegada: e.caminho };
}
