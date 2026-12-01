// Biblioteca de objetos: formas paramétricas montadas com peças simples (caixas, cilindros, cilindros elípticos).
// Coordenadas locais: x na largura (centrada), y na profundidade (0 = fundo, encostado na parede), z para cima.
// O objeto é girado (rot, graus), espelhado (mirror) e posto no ponto p do nível.

import { MalhaBuilder } from './geom.js';
import { valores, avaliarObjeto, caixaPecas } from './bvo.js';

// Peças: { t:'caixa', a:[x0,y0,z0], b:[x1,y1,z1], parte } | { t:'cil', c:[x,y], rx, ry, z0, z1, parte, n }
// parte: 'solid' (material do objeto), 'frame' (metal/escuro), 'glass' (vidro), 'leaf' (madeira)
const cx = (w, d, z0, z1, parte = 'solid', x0 = -w / 2, y0 = 0) => ({ t: 'caixa', a: [x0, y0, z0], b: [x0 + w, y0 + d, z1], parte });
const cxAB = (x0, y0, z0, x1, y1, z1, parte = 'solid') => ({ t: 'caixa', a: [x0, y0, z0], b: [x1, y1, z1], parte });
const cil = (x, y, rx, ry, z0, z1, parte = 'solid', n = 24) => ({ t: 'cil', c: [x, y], rx, ry, z0, z1, parte, n });

export const FORMAS = {
  cama(w, d, h) {
    const hw = w / 2;
    return [cxAB(-hw, 0, 0, hw, d, 0.28, 'leaf'), cxAB(-hw + 0.02, 0.06, 0.28, hw - 0.02, d - 0.02, h, 'solid'),
      cxAB(-hw, 0, 0, hw, 0.05, 1.0, 'leaf'),
      ...(w > 1.1 ? [cxAB(-hw + 0.08, 0.1, h, -0.04, 0.45, h + 0.12), cxAB(0.04, 0.1, h, hw - 0.08, 0.45, h + 0.12)] : [cxAB(-hw + 0.1, 0.1, h, hw - 0.1, 0.45, h + 0.12)])];
  },
  armario(w, d, h) {
    const hw = w / 2, out = [cxAB(-hw, 0, 0.08, hw, d, h, 'leaf'), cxAB(-hw + 0.03, 0.03, 0, hw - 0.03, d - 0.05, 0.08, 'frame')];
    const portas = Math.max(1, Math.round(w / 0.5));
    for (let i = 1; i < portas; i++) { const x = -hw + (w * i) / portas; out.push(cxAB(x - 0.002, d, 0.1, x + 0.002, d + 0.003, h - 0.02, 'frame')); }
    return out;
  },
  sofa(w, d, h) {
    const hw = w / 2, br = 0.16;
    return [cxAB(-hw, 0, 0.12, hw, d, 0.42), cxAB(-hw + br, 0.05, 0.42, hw - br, d - 0.03, 0.5), cxAB(-hw, 0, 0.42, hw, 0.22, h),
      cxAB(-hw, 0, 0.42, -hw + br, d, 0.64), cxAB(hw - br, 0, 0.42, hw, d, 0.64),
      cxAB(-hw + 0.05, 0.05, 0, -hw + 0.1, 0.1, 0.12, 'frame'), cxAB(hw - 0.1, 0.05, 0, hw - 0.05, 0.1, 0.12, 'frame'),
      cxAB(-hw + 0.05, d - 0.1, 0, -hw + 0.1, d - 0.05, 0.12, 'frame'), cxAB(hw - 0.1, d - 0.1, 0, hw - 0.05, d - 0.05, 0.12, 'frame')];
  },
  mesa(w, d, h) {
    const hw = w / 2, e = 0.05, m = 0.06;
    return [cxAB(-hw, 0, h - 0.035, hw, d, h),
      ...[[-hw + m, m], [hw - m - e, m], [-hw + m, d - m - e], [hw - m - e, d - m - e]].map(([x, y]) => cxAB(x, y, 0, x + e, y + e, h - 0.035))];
  },
  mesaRedonda(w, d, h) {
    return [cil(0, d / 2, w / 2, d / 2, h - 0.035, h, 'solid', 40), cil(0, d / 2, 0.05, 0.05, 0.03, h - 0.035, 'frame', 16), cil(0, d / 2, 0.25, 0.25, 0, 0.03, 'frame', 32)];
  },
  cadeira(w, d, h) {
    const hw = w / 2, e = 0.035;
    return [cxAB(-hw, 0, 0.43, hw, d, 0.47), cxAB(-hw, 0, 0.47, hw, 0.04, h),
      ...[[-hw, 0], [hw - e, 0], [-hw, d - e], [hw - e, d - e]].map(([x, y]) => cxAB(x, y, 0, x + e, y + e, 0.43, 'leaf'))];
  },
  bancadaCuba(w, d, h) {
    const hw = w / 2;
    return [cxAB(-hw, 0, 0.1, hw, d - 0.02, h - 0.03, 'leaf'), cxAB(-hw + 0.02, 0.02, 0, hw - 0.02, d - 0.06, 0.1, 'frame'),
      cxAB(-hw, 0, h - 0.03, hw, d, h, 'solid'), cxAB(-0.25, 0.12, h, 0.25, 0.5, h + 0.004, 'solid'),
      cil(0, 0.06, 0.018, 0.018, h, h + 0.3, 'frame', 12), cxAB(-0.012, 0.06, h + 0.27, 0.012, 0.22, h + 0.3, 'frame')];
  },
  fogao(w, d, h) {
    const hw = w / 2, out = [cxAB(-hw, 0, 0, hw, d, h - 0.02), cxAB(-hw, 0, h - 0.02, hw, d, h, 'frame'), cxAB(-hw, 0, h, hw, 0.05, h + 0.1)];
    for (const [x, y] of [[-0.13, 0.18], [0.13, 0.18], [-0.13, 0.42], [0.13, 0.42]]) out.push(cil(x, y, 0.06, 0.06, h, h + 0.015, 'frame', 18));
    out.push(cxAB(-hw + 0.05, d, 0.12, hw - 0.05, d + 0.003, h - 0.25, 'glass'));
    return out;
  },
  geladeira(w, d, h) {
    const hw = w / 2;
    return [cxAB(-hw, 0, 0, hw, d, h), cxAB(-hw + 0.01, d, h * 0.62, hw - 0.01, d + 0.004, h * 0.62 + 0.006, 'frame'),
      cxAB(hw - 0.08, d, h * 0.66, hw - 0.06, d + 0.03, h * 0.9, 'frame'), cxAB(hw - 0.08, d, h * 0.3, hw - 0.06, d + 0.03, h * 0.55, 'frame')];
  },
  bacia(w, d, h) {
    const hw = w / 2;
    return [cxAB(-hw, 0, 0.38, hw, 0.18, h), cil(0, 0.43, hw * 0.92, 0.25, 0.0, 0.38, 'solid', 32), cil(0, 0.45, hw * 0.98, 0.25, 0.38, 0.41, 'solid', 32),
      cil(0, 0.43, hw * 0.55, 0.16, 0, 0.02, 'solid', 24)];
  },
  lavatorio(w, d, h) {
    const hw = w / 2;
    return [cxAB(-hw + 0.02, 0, 0.12, hw - 0.02, d - 0.04, h - 0.12, 'leaf'), cxAB(-hw, 0, h - 0.12, hw, d, h),
      cil(0, d * 0.55, hw * 0.65, d * 0.33, h, h + 0.004, 'solid', 28), cil(0, 0.06, 0.016, 0.016, h, h + 0.22, 'frame', 12),
      cxAB(-0.01, 0.06, h + 0.2, 0.01, 0.18, h + 0.22, 'frame')];
  },
  box(w, d, h) {
    const hw = w / 2;
    return [cxAB(-hw, 0, 0, hw, d, 0.03, 'solid'), cxAB(-hw, d - 0.01, 0.03, hw, d, h, 'glass'), cxAB(hw - 0.01, 0, 0.03, hw, d - 0.01, h, 'glass'),
      cil(-hw + 0.12, 0.1, 0.07, 0.07, h + 0.1, h + 0.12, 'frame', 16), cxAB(-hw + 0.11, 0, h + 0.1, -hw + 0.13, 0.1, h + 0.12, 'frame')];
  },
};

// transforma um ponto local em coordenadas do projeto
export function transformador(o, z0) {
  const r = ((o.rot || 0) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), m = o.mirror ? -1 : 1;
  return (x, y, z) => { const xx = x * m; return [o.p[0] + xx * c - y * s, o.p[1] + xx * s + y * c, z0 + z]; };
}

// peça importada (SketchUp): triângulos guardados no documento, postos pela mesma transformação
export function geometriaMalha(modelo, o, dados) {
  if (!dados) return null;
  const z0 = modelo.nivel(o.level).elevation + (o.z || 0);
  const T = transformador(o, z0);
  const { pos, idx } = dados;
  const mb = new MalhaBuilder();
  const tris = [];
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  const P = new Array(pos.length / 3);
  for (let i = 0; i < P.length; i++) {
    const q = T(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    P[i] = q;
    if (q[0] < mn[0]) mn[0] = q[0]; if (q[1] < mn[1]) mn[1] = q[1]; if (q[0] > mx[0]) mx[0] = q[0]; if (q[1] > mx[1]) mx[1] = q[1];
  }
  for (let i = 0; i < idx.length; i += 3) {
    const t = o.mirror ? [P[idx[i]], P[idx[i + 2]], P[idx[i + 1]]] : [P[idx[i]], P[idx[i + 1]], P[idx[i + 2]]];
    mb.poly(t);
    tris.push(t);
  }
  const g = { solid: mb.finalizar(25), tris, plan: [], L: 0 };
  // peça assada (brise, painel): em planta, as arestas de baixo
  if (o.origem === 'assado') { const ed = g.solid.edges; let zb = Infinity; for (let i = 2; i < ed.length; i += 3) zb = Math.min(zb, ed[i]); for (let i = 0; i < ed.length; i += 6) if (Math.abs(ed[i + 2] - zb) < 1e-3 && Math.abs(ed[i + 5] - zb) < 1e-3) g.plan.push([[ed[i], ed[i + 1]], [ed[i + 3], ed[i + 4]]]); }
  g.pegada = isFinite(mn[0]) ? [[mn[0], mn[1]], [mx[0], mn[1]], [mx[0], mx[1]], [mn[0], mx[1]]] : [];
  return g;
}

// objeto BIMVOS (.bvo): as peças saem dos parâmetros (padrão → tipo → instância)
export function valoresObjeto(t, inst = null) { return t.bvo ? valores(t.bvo, t.valores, inst?.params) : null; }
export function pecasObjeto(t, inst = null) {
  if (t.bvo) {
    try { return avaliarObjeto(t.bvo, valoresObjeto(t, inst)); } catch (e) { return [cx(t.w || 0.5, t.d || 0.5, 0, t.h || 0.5)]; }
  }
  const f = FORMAS[t.shape] || ((w, d, h) => [cx(w, d, 0, h)]);
  return f(t.w, t.d, t.h);
}
// medidas reais do objeto (para o .bvo, a caixa das peças; para os antigos, w × d × h)
export function medidasObjeto(t, inst = null) {
  if (!t.bvo) return { x0: -t.w / 2, x1: t.w / 2, y0: 0, y1: t.d, z0: 0, z1: t.h, w: t.w, d: t.d, h: t.h };
  const [mn, mx] = caixaPecas(pecasObjeto(t, inst));
  return { x0: mn[0], x1: mx[0], y0: mn[1], y1: mx[1], z0: mn[2], z1: mx[2], w: mx[0] - mn[0], d: mx[1] - mn[1], h: mx[2] - mn[2] };
}

export function geometriaObjeto(modelo, o) {
  const t = modelo.tipoObjeto(o.type);
  if (!t) return null;
  const z0 = modelo.nivel(o.level).elevation + (o.z || 0);
  const T = transformador(o, z0);
  const mbs = { solid: new MalhaBuilder(), frame: new MalhaBuilder(), glass: new MalhaBuilder(), leaf: new MalhaBuilder(), veg: new MalhaBuilder() };
  const plan = [];
  const tris = []; // para o IFC: triângulos em coordenadas do projeto
  const inv = !!o.mirror;
  const face = (mb, pts) => { const q = inv ? [...pts].reverse() : pts; mb.poly(q); tris.push(q); };
  const contorno = (pts2) => { for (let i = 0; i < pts2.length; i++) { const a = pts2[i], b = pts2[(i + 1) % pts2.length]; plan.push([[a[0], a[1]], [b[0], b[1]]]); } };
  for (const pc of pecasObjeto(t, o)) {
    const mb = mbs[pc.parte] || mbs.solid;
    if (pc.t === 'caixa') {
      const [x0, y0, z0l] = pc.a, [x1, y1, z1] = pc.b;
      const P = (x, y, z) => T(x, y, z);
      const v = [P(x0, y0, z0l), P(x1, y0, z0l), P(x1, y1, z0l), P(x0, y1, z0l), P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)];
      for (const f of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) face(mb, f.map((i) => v[i]));
      contorno([v[0], v[1], v[2], v[3]]);
    } else if (pc.t === 'prisma') {
      // contorno em planta extrudado (o sentido do contorno não importa)
      let pts = pc.pts; const ar = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (ar < 0) pts = [...pts].reverse();
      const base = pts.map(([x, y]) => T(x, y, pc.z0)), topo = pts.map(([x, y]) => T(x, y, pc.z1));
      face(mb, [...base].reverse()); face(mb, topo);
      for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; face(mb, [base[i], base[j], topo[j], topo[i]]); }
      contorno(base);
    } else if (pc.t === 'malha') {
      // geometria fixa (objeto salvo de uma seleção, como no 3D Warehouse)
      const s = pc.escala || [1, 1, 1], V = [];
      for (let i = 0; i < pc.pos.length; i += 3) V.push(T(pc.pos[i] * s[0], pc.pos[i + 1] * s[1], pc.pos[i + 2] * s[2]));
      for (let i = 0; i < pc.idx.length; i += 3) face(mb, [V[pc.idx[i]], V[pc.idx[i + 1]], V[pc.idx[i + 2]]]);
    } else {
      const n = pc.n || 24, base = [], topo = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const x = pc.c[0] + Math.cos(a) * pc.rx, y = pc.c[1] + Math.sin(a) * pc.ry;
        base.push(T(x, y, pc.z0)); topo.push(T(x, y, pc.z1));
      }
      face(mb, [...base].reverse());
      face(mb, topo);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(mb, [base[i], base[j], topo[j], topo[i]]); }
      contorno(base);
    }
  }
  const g = { plan, tris, L: 0 };
  for (const k of Object.keys(mbs)) { const m = mbs[k].finalizar(35); if (m.pos.length) g[k] = m; }
  if (!g.solid) g.solid = { pos: new Float32Array(0), nor: new Float32Array(0), edges: new Float32Array(0) };
  // para o clique na face (todas as partes juntas: madeira, metal, vidro e o material do objeto)
  { const ps = ['solid', 'frame', 'leaf', 'glass', 'veg'].map((k) => g[k]?.pos).filter((p) => p?.length); if (ps.length > 1) { const n = ps.reduce((s, p) => s + p.length, 0), pos = new Float32Array(n); let i = 0; for (const p of ps) { pos.set(p, i); i += p.length; } g.toque = { pos }; } }
  // caixa envolvente em planta, para seleção e encaixe
  const md = medidasObjeto(t, o);
  g.pegada = [T(md.x0, md.y0, 0), T(md.x1, md.y0, 0), T(md.x1, md.y1, 0), T(md.x0, md.y1, 0)].map((p) => [p[0], p[1]]);
  if (t.bvo) { g.medidas = md; g.valores = valoresObjeto(t, o); }
  return g;
}
