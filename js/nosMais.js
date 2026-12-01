// NÓS da programação visual (Dynamo, Param-O do ArchiCAD, Grasshopper): matemática, listas, geometria e BIM.
// Tipos de valor: número, lista de números, pontos [[x, y, z]…], curva { pts, fechada } (ou lista de curvas),
// e os nós BIM, que mostram a prévia viva e, ao "assar", viram elementos de verdade (pilares, paredes, lajes,
// objetos, massas) — que continuam ligados ao nó: assar de novo substitui os anteriores.
import { MalhaBuilder } from './geom.js';
import { pontoDoModelo } from './pontosModelo.js';
import { nos as nosNurbs, base as baseNurbs, ponto as pontoNurbs } from './nurbs.js';

const V = (x, k) => (Array.isArray(x) ? (x.length ? x[k % x.length] : 0) : x);
const tam = (...xs) => Math.max(1, ...xs.map((x) => (Array.isArray(x) ? x.length : 1)));
const ehPontos = (x) => Array.isArray(x) && Array.isArray(x[0]) && typeof x[0][0] === 'number';
const curvas = (c) => (!c ? [] : Array.isArray(c) ? c.filter((x) => x && x.pts) : c.pts ? [c] : []);
const num = (v, pad = 0) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : pad; };
const ent = (e, k, p, kp = k) => e[k] ?? num(p[kp]);

// expressão segura: só números, variáveis x, y, z, t, i e as funções da Math
const PERMITIDO = /^[0-9a-zA-Z_+\-*/%^().,\s<>=?:!&|]*$/, PROIBIDO = /constructor|prototype|window|document|globalThis|import|eval|Function|this|=>|\[|\]/;
const cacheExpr = new Map();
export function compilarExpressao(f) {
  const src = String(f || 'x').replace(/\^/g, '**');
  if (!PERMITIDO.test(src) || PROIBIDO.test(src)) throw new Error('Expressão com caracteres não permitidos');
  if (!cacheExpr.has(src)) {
    const nomes = Object.getOwnPropertyNames(Math);
    // eslint-disable-next-line no-new-func
    cacheExpr.set(src, new Function('x', 'y', 'z', 't', 'i', ...nomes, `return (${src});`).bind(null));
    cacheExpr.get(src).nomes = nomes;
  }
  const fn = cacheExpr.get(src), args = Object.getOwnPropertyNames(Math).map((k) => Math[k]);
  return (x, y, z, t, i) => fn(x, y, z, t, i, ...args);
}

// lista de pontos escrita no nó: "x, y, z; x, y, z" (a vírgula decimal também vale com espaço: 1,5 0 3)
export function lerPontos(txt) {
  return String(txt || '').split(';').map((t) => t.trim()).filter(Boolean).map((t) => {
    const ns = t.includes(',') && !/\s/.test(t.replace(/,\s+/g, ',').trim()) ? t.split(',') : t.split(/[\s]+|,\s+/);
    const v = ns.map((x) => num(x.replace(',', '.'))); return [v[0] || 0, v[1] || 0, v[2] || 0];
  });
}
export const escreverPontos = (P) => P.map((q) => q.map((v) => +(+v).toFixed(3)).join(', ')).join('; ');
// pontos de controle de uma lista (cada um pode estar preso a um ponto do modelo)
export function pontosDaLista(modelo, p) {
  const P = lerPontos(p.pts), ligas = p.ligas || {};
  return P.map((q, i) => { const r = modelo && pontoDoModelo(modelo, ligas[i]); return r ? [r[0], r[1], q[2]] : q; });
}
// pontos de um elemento do modelo (pontas, vértices, centro), na cota do nível
export function pontosDoElemento(modelo, e) {
  if (!e) return { p: [], fechada: false };
  const z = modelo.nivel(e.level)?.elevation ?? 0, Z = (q) => [q[0], q[1], z + (e.z || 0)];
  if (e.pts) return { p: e.pts.map(Z), fechada: e.cls !== 'railing' };
  if (e.a && e.b) return { p: [Z(e.a), Z(e.b)], fechada: false };
  if (e.p) return { p: [Z(e.p)], fechada: false };
  return { p: [], fechada: false };
}

// prismas para as prévias BIM
function prisma(mb, pts, z0, z1) {
  if (pts.length < 3 || Math.abs(z1 - z0) < 1e-6) return;
  let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  const P = a < 0 ? [...pts].reverse() : pts, lo = Math.min(z0, z1), hi = Math.max(z0, z1);
  mb.polyPlano(P.map((p) => [p[0], p[1], hi]), [0, 0, 1]);
  mb.polyPlano([...P].reverse().map((p) => [p[0], p[1], lo]), [0, 0, -1]);
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; mb.poly([[p[0], p[1], lo], [q[0], q[1], lo], [q[0], q[1], hi], [p[0], p[1], hi]]); }
}
const ret = (c, w, d, rot = 0) => { const a = (rot * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [c[0] + x * co - y * si, c[1] + x * si + y * co]); };

// ---------- NURBS e loft ----------
// curva B-spline (vetor de nós uniforme fixado nas pontas) pelos pontos de controle, amostrada em n pontos
export function curvaBspline(C, grau = 3, n = 40) {
  if (!ehPontos(C) || C.length < 2) return [];
  const p = Math.max(1, Math.min(grau, C.length - 1)), k = nosNurbs(C.length, p), out = [];
  for (let s = 0; s <= n; s++) {
    const u = s / n; let x = 0, y = 0, z = 0, w = 0;
    for (let i = 0; i < C.length; i++) { const b = baseNurbs(i, p, u, k); if (!b) continue; x += b * C[i][0]; y += b * C[i][1]; z += b * C[i][2]; w += b; }
    out.push([x / w, y / w, z / w]);
  }
  return out;
}
// reamostra uma curva em m pontos igualmente espaçados (pelo comprimento)
export function reamostrar(c, m) {
  const P = c.fechada ? [...c.pts, c.pts[0]] : c.pts, L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  const tot = L[L.length - 1] || 1, out = [];
  for (let k = 0; k < m; k++) {
    const s = (tot * k) / (m - 1); let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const f = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1), a = P[i - 1], b = P[i];
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
  }
  return out;
}
// loft: rede de controle com uma fileira por curva; "reto" passa pelas curvas (grau 1 entre elas), "suave" é NURBS
export function redeLoft(cs, m = 16) { return cs.map((c) => reamostrar(c, m)); }
export function malhaLoft(rede, suave, res = 24, esp = 0) {
  const nu = rede.length, nv = rede[0].length, gu = suave ? Math.min(3, nu - 1) : 1, gv = Math.min(3, nv - 1);
  const S = (u, v) => pontoNurbs(rede, null, gu, gv, Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
  const NU = Math.max(nu - 1, Math.round(res * (nu - 1) / Math.max(1, nu - 1))) * (suave ? 1 : Math.max(1, Math.round(res / (nu - 1) / 2))), NV = res;
  const top = [];
  for (let i = 0; i <= NU; i++) { top.push([]); for (let j = 0; j <= NV; j++) top[i].push(S(i / NU, j / NV)); }
  const mb = new MalhaBuilder(); let area = 0;
  const nrm = (a, b, c) => { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; };
  // normal média por vértice (para dar espessura)
  const N = top.map((lin, i) => lin.map((q, j) => { const a = top[Math.min(NU, i + 1)][j], b = top[Math.max(0, i - 1)][j], c = top[i][Math.min(NV, j + 1)], d = top[i][Math.max(0, j - 1)];
    const n = nrm(q, [q[0] + a[0] - b[0], q[1] + a[1] - b[1], q[2] + a[2] - b[2]], [q[0] + c[0] - d[0], q[1] + c[1] - d[1], q[2] + c[2] - d[2]]), l = Math.hypot(...n) || 1; return n.map((x) => x / l); }));
  const bot = esp > 0 ? top.map((lin, i) => lin.map((q, j) => [q[0] - N[i][j][0] * esp, q[1] - N[i][j][1] * esp, q[2] - N[i][j][2] * esp])) : null;
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = top[i][j], b = top[i + 1][j], c = top[i + 1][j + 1], d = top[i][j + 1];
    mb.poly([a, b, c]); mb.poly([a, c, d]); area += Math.hypot(...nrm(a, b, c)) / 2 + Math.hypot(...nrm(a, c, d)) / 2;
    if (bot) { const A = bot[i][j], B = bot[i + 1][j], C = bot[i + 1][j + 1], D = bot[i][j + 1]; mb.poly([A, C, B]); mb.poly([A, D, C]); }
    else { mb.poly([a, c, b]); mb.poly([a, d, c]); } // sem espessura: as duas faces
  }
  if (bot) { // bordas
    const borda = (P, Q) => { for (let k = 0; k + 1 < P.length; k++) mb.poly([P[k], P[k + 1], Q[k + 1], Q[k]]); };
    borda(top[0], bot[0]); borda([...bot[NU]], [...top[NU]]);
    borda(bot.map((l) => l[0]), top.map((l) => l[0])); borda(top.map((l) => l[NV]), bot.map((l) => l[NV]));
  }
  return { mb, area };
}

const saidaBIM = (mb, bim, tipo, material) => ({ g: { malha: mb, n: bim.length, tipo, material, bim } });
const opDoc = (col) => ({ doc: col }); // o editor preenche as opções com os tipos do projeto

export const NOS_MAIS = {
  // ---------- entrada ----------
  booleano: { nome: 'Verdadeiro/Falso', cat: 'Entrada', entradas: [], saidas: [['b', 'sim/não']], params: [['v', 'Valor', 'sel', '1', [['1', 'Verdadeiro'], ['0', 'Falso']]]], calc: (e, p) => ({ b: p.v === '1' }) },
  intervalo: { nome: 'Intervalo', cat: 'Entrada', entradas: [['a', 'de'], ['b', 'até'], ['n', 'passos']], saidas: [['l', 'lista']], params: [['a', 'De', 'num', 0], ['b', 'Até', 'num', 10], ['n', 'Passos', 'num', 10]],
    calc: (e, p) => { const a = ent(e, 'a', p), b = ent(e, 'b', p), n = Math.max(1, Math.min(2000, Math.round(ent(e, 'n', p)))); return { l: Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n) }; } },
  nivel: { nome: 'Nível', cat: 'Entrada', entradas: [], saidas: [['z', 'cota'], ['h', 'altura']], params: [['ref', 'Nível', 'nivel', '']],
    calc: (e, p, ctx) => { const l = ctx.modelo.doc.levels.find((x) => x.id === p.ref) || ctx.modelo.niveisOrdenados()[0]; return { z: l.elevation, h: ctx.modelo.topoNivel(l.id) - l.elevation }; } },
  contorno: { nome: 'Contorno do modelo', cat: 'Entrada', entradas: [], saidas: [['c', 'curva']], params: [['ref', 'Elemento', 'contorno', '']],
    calc: (e, p, ctx) => { const el = ctx.modelo.el(p.ref); if (!el?.pts) return { c: null }; const z = ctx.modelo.nivel(el.level).elevation; return { c: { pts: el.pts.map((q) => [q[0], q[1], z]), fechada: true } }; } },

  pontosControle: { nome: 'Pontos de controle', cat: 'Entrada', entradas: [], saidas: [['p', 'pontos']], params: [['pts', 'Pontos (x, y, z; …) · arraste as alças no modelo', 'txt', '0, 0, 0; 6, 0, 4; 12, 0, 0']],
    calc: (e, p, ctx) => ({ p: pontosDaLista(ctx?.modelo, p) }) },
  pontosElemento: { nome: 'Pontos do elemento', cat: 'Entrada', entradas: [], saidas: [['p', 'pontos'], ['c', 'curva']], params: [['ref', 'Elemento', 'elemento', '']],
    calc: (e, p, ctx) => { const r = pontosDoElemento(ctx.modelo, ctx.modelo.el(p.ref)); return { p: r.p, c: r.p.length > 1 ? { pts: r.p, fechada: r.fechada } : null }; } },

  // ---------- matemática ----------
  expressao: { nome: 'Expressão', cat: 'Matemática', entradas: [['x', 'x'], ['y', 'y'], ['z', 'z']], saidas: [['r', 'resultado']], params: [['f', 'Fórmula (x, y, z, i, t; sin, cos, sqrt, PI…)', 'txt', 'sin(x)*2']],
    calc: (e, p) => { const fn = compilarExpressao(p.f), n = tam(e.x, e.y, e.z), lista = [e.x, e.y, e.z].some(Array.isArray);
      const r = Array.from({ length: n }, (_, i) => fn(num(V(e.x, i)), num(V(e.y, i)), num(V(e.z, i)), n > 1 ? i / (n - 1) : 0, i));
      return { r: lista ? r : r[0] }; } },
  operacao: { nome: 'Operação', cat: 'Matemática', entradas: [['a', 'a'], ['b', 'b']], saidas: [['r', 'resultado']], params: [['op', 'Operação', 'sel', '+', [['+', 'a + b'], ['-', 'a − b'], ['*', 'a × b'], ['/', 'a ÷ b'], ['^', 'a elevado a b'], ['min', 'menor'], ['max', 'maior'], ['%', 'resto']]], ['b', 'b (sem fio)', 'num', 1]],
    calc: (e, p) => { const n = tam(e.a, e.b), f = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => (b ? a / b : 0), '^': (a, b) => a ** b, min: Math.min, max: Math.max, '%': (a, b) => (b ? a % b : 0) }[p.op];
      const b = e.b ?? num(p.b), r = Array.from({ length: n }, (_, i) => f(num(V(e.a ?? 0, i)), num(V(b, i)))); return { r: Array.isArray(e.a) || Array.isArray(e.b) ? r : r[0] }; } },
  // ---------- listas ----------
  aleatorio: { nome: 'Aleatório', cat: 'Listas', entradas: [['n', 'quantos']], saidas: [['l', 'lista']], params: [['n', 'Quantos', 'num', 10], ['min', 'Mín.', 'num', 0], ['max', 'Máx.', 'num', 1], ['semente', 'Semente', 'num', 1]],
    calc: (e, p) => { let s = Math.max(1, Math.round(num(p.semente, 1))) * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280); const n = Math.min(5000, Math.round(ent(e, 'n', p))), a = num(p.min), b = num(p.max); return { l: Array.from({ length: n }, () => a + r() * (b - a)) }; } },
  item: { nome: 'Item da lista', cat: 'Listas', entradas: [['l', 'lista'], ['i', 'índice']], saidas: [['v', 'item']], params: [['i', 'Índice', 'num', 0]],
    calc: (e, p) => { const l = e.l || [], i = Math.round(ent(e, 'i', p)); return { v: l.length ? l[((i % l.length) + l.length) % l.length] : null }; } },
  sublista: { nome: 'Sublista', cat: 'Listas', entradas: [['l', 'lista']], saidas: [['l', 'lista']], params: [['ini', 'Início', 'num', 0], ['n', 'Quantos', 'num', 5], ['passo', 'De quanto em quanto', 'num', 1]],
    calc: (e, p) => { const l = e.l || [], out = []; for (let i = Math.round(num(p.ini)); i < l.length && out.length < num(p.n, 5); i += Math.max(1, Math.round(num(p.passo, 1)))) out.push(l[i]); return { l: out }; } },
  inverter: { nome: 'Inverter lista', cat: 'Listas', entradas: [['l', 'lista']], saidas: [['l', 'lista']], params: [], calc: (e) => ({ l: [...(e.l || [])].reverse() }) },
  juntar: { nome: 'Juntar listas', cat: 'Listas', entradas: [['a', 'lista A'], ['b', 'lista B']], saidas: [['l', 'lista']], params: [], calc: (e) => ({ l: [...(Array.isArray(e.a) ? e.a : e.a != null ? [e.a] : []), ...(Array.isArray(e.b) ? e.b : e.b != null ? [e.b] : [])] }) },
  comprimento: { nome: 'Quantos itens', cat: 'Listas', entradas: [['l', 'lista']], saidas: [['n', 'número']], params: [], calc: (e) => ({ n: Array.isArray(e.l) ? e.l.length : e.l == null ? 0 : 1 }) },

  // ---------- geometria ----------
  grade: { nome: 'Grade de pontos', cat: 'Geometria', entradas: [['o', 'origem'], ['nx', 'colunas'], ['ny', 'linhas']], saidas: [['p', 'pontos']],
    params: [['nx', 'Colunas', 'num', 5], ['ny', 'Linhas', 'num', 4], ['dx', 'Espaço x (m)', 'num', 3], ['dy', 'Espaço y (m)', 'num', 3]],
    calc: (e, p) => { const o = e.o || [0, 0, 0], nx = Math.min(200, Math.round(ent(e, 'nx', p))), ny = Math.min(200, Math.round(ent(e, 'ny', p))), out = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push([o[0] + i * num(p.dx), o[1] + j * num(p.dy), o[2]]); return { p: out }; } },
  pontosXYZ: { nome: 'Pontos por x, y, z', cat: 'Geometria', entradas: [['x', 'x'], ['y', 'y'], ['z', 'z']], saidas: [['p', 'pontos']], params: [],
    calc: (e) => { const n = tam(e.x, e.y, e.z); return { p: Array.from({ length: n }, (_, i) => [num(V(e.x ?? 0, i)), num(V(e.y ?? 0, i)), num(V(e.z ?? 0, i))]) }; } },
  circulo: { nome: 'Pontos em círculo', cat: 'Geometria', entradas: [['c', 'centro'], ['r', 'raio']], saidas: [['p', 'pontos'], ['c', 'curva']], params: [['r', 'Raio (m)', 'num', 6], ['n', 'Quantos', 'num', 12], ['a0', 'Começa em (graus)', 'num', 0], ['arco', 'Abertura (graus)', 'num', 360]],
    calc: (e, p) => { const c = e.c || [0, 0, 0], r = ent(e, 'r', p), n = Math.max(2, Math.min(2000, Math.round(num(p.n)))), arco = num(p.arco, 360), fech = Math.abs(arco - 360) < 1e-6;
      const pts = Array.from({ length: n }, (_, i) => { const a = ((num(p.a0) + (arco * i) / (fech ? n : n - 1)) * Math.PI) / 180; return [c[0] + V(r, i) * Math.cos(a), c[1] + V(r, i) * Math.sin(a), c[2]]; });
      return { p: pts, c: { pts, fechada: fech } }; } },
  espiral: { nome: 'Espiral', cat: 'Geometria', entradas: [['c', 'centro']], saidas: [['p', 'pontos']], params: [['n', 'Quantos', 'num', 24], ['r0', 'Raio inicial', 'num', 2], ['r1', 'Raio final', 'num', 8], ['voltas', 'Voltas', 'num', 2], ['h', 'Sobe (m)', 'num', 0]],
    calc: (e, p) => { const c = e.c || [0, 0, 0], n = Math.max(2, Math.min(2000, Math.round(num(p.n)))); return { p: Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = t * num(p.voltas) * 2 * Math.PI, r = num(p.r0) + (num(p.r1) - num(p.r0)) * t; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2] + t * num(p.h)]; }) }; } },
  senoide: { nome: 'Curva senoidal', cat: 'Geometria', entradas: [['o', 'origem']], saidas: [['p', 'pontos'], ['c', 'curva']], params: [['L', 'Comprimento (m)', 'num', 20], ['A', 'Amplitude (m)', 'num', 1.5], ['ondas', 'Ondas', 'num', 2], ['n', 'Pontos', 'num', 24], ['ang', 'Direção (graus)', 'num', 0]],
    calc: (e, p) => { const o = e.o || [0, 0, 0], n = Math.max(2, Math.min(2000, Math.round(num(p.n)))), a = (num(p.ang) * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], w = [-u[1], u[0]];
      const pts = Array.from({ length: n }, (_, i) => { const s = (num(p.L) * i) / (n - 1), y = num(p.A) * Math.sin((2 * Math.PI * num(p.ondas) * i) / (n - 1)); return [o[0] + u[0] * s + w[0] * y, o[1] + u[1] * s + w[1] * y, o[2]]; });
      return { p: pts, c: { pts, fechada: false } }; } },
  moverPontos: { nome: 'Mover pontos', cat: 'Geometria', entradas: [['p', 'pontos'], ['dx', 'dx'], ['dy', 'dy'], ['dz', 'dz']], saidas: [['p', 'pontos']], params: [['dx', 'dx', 'num', 0], ['dy', 'dy', 'num', 0], ['dz', 'dz', 'num', 0]],
    calc: (e, p) => ({ p: (e.p || []).map((q, i) => [q[0] + num(V(e.dx ?? num(p.dx), i)), q[1] + num(V(e.dy ?? num(p.dy), i)), q[2] + num(V(e.dz ?? num(p.dz), i))]) }) },
  girarPontos: { nome: 'Girar pontos', cat: 'Geometria', entradas: [['p', 'pontos'], ['c', 'centro'], ['a', 'ângulo']], saidas: [['p', 'pontos']], params: [['a', 'Ângulo (graus)', 'num', 15]],
    calc: (e, p) => { const c = e.c || [0, 0, 0]; return { p: (e.p || []).map((q, i) => { const a = (num(V(e.a ?? num(p.a), i)) * Math.PI) / 180, x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a), q[2]]; }) }; } },
  distancia: { nome: 'Distância', cat: 'Geometria', entradas: [['p', 'pontos'], ['a', 'ponto']], saidas: [['d', 'distâncias']], params: [],
    calc: (e) => { const a = e.a || [0, 0, 0]; return { d: (e.p || []).map((q) => Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2])) }; } },
  atratorPontos: { nome: 'Atrator de pontos', cat: 'Geometria', entradas: [['p', 'pontos'], ['a', 'atrator']], saidas: [['t', '0 a 1']], params: [['raio', 'Raio (m)', 'num', 10]],
    calc: (e, p) => { const a = e.a || [0, 0, 0], r = Math.max(0.01, num(p.raio, 10)); return { t: (e.p || []).map((q) => Math.min(1, Math.hypot(q[0] - a[0], q[1] - a[1]) / r)) }; } },
  polilinha: { nome: 'Polilinha', cat: 'Geometria', entradas: [['p', 'pontos']], saidas: [['c', 'curva']], params: [['fechada', 'Fechada', 'sel', '0', [['0', 'Aberta'], ['1', 'Fechada']]]], calc: (e, p) => ({ c: ehPontos(e.p) ? { pts: e.p, fechada: p.fechada === '1' } : null }) },
  dividirCurva: { nome: 'Dividir curva', cat: 'Geometria', entradas: [['c', 'curva'], ['n', 'partes']], saidas: [['p', 'pontos']], params: [['n', 'Partes', 'num', 10]],
    calc: (e, p) => { const c = curvas(e.c)[0]; if (!c) return { p: [] }; const P = c.fechada ? [...c.pts, c.pts[0]] : c.pts, L = []; let tot = 0; for (let i = 1; i < P.length; i++) { tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); L.push(tot); }
      const n = Math.max(1, Math.round(ent(e, 'n', p))), out = [];
      for (let k = 0; k <= n - (c.fechada ? 1 : 0); k++) { const s = (tot * k) / n; let i = L.findIndex((x) => x >= s - 1e-9); if (i < 0) i = L.length - 1; const s0 = i ? L[i - 1] : 0, f = (s - s0) / ((L[i] - s0) || 1), a = P[i], b = P[i + 1]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); }
      return { p: out }; } },
  retangulos: { nome: 'Retângulos em pontos', cat: 'Geometria', entradas: [['p', 'pontos'], ['w', 'largura'], ['d', 'profund.'], ['r', 'giro']], saidas: [['c', 'curvas']], params: [['w', 'Largura', 'num', 4], ['d', 'Profundidade', 'num', 4], ['r', 'Giro (graus)', 'num', 0]],
    calc: (e, p) => ({ c: (e.p || []).map((q, i) => ({ pts: ret(q, num(V(e.w ?? num(p.w), i)), num(V(e.d ?? num(p.d), i)), num(V(e.r ?? num(p.r), i))).map((x) => [x[0], x[1], q[2]]), fechada: true })) }) },


  // ---------- NURBS ----------
  curvaNurbs: { nome: 'Curva NURBS', cat: 'NURBS', entradas: [['p', 'pontos de controle']], saidas: [['c', 'curva'], ['p', 'pontos']], params: [['grau', 'Grau', 'num', 3], ['n', 'Amostras', 'num', 40]],
    calc: (e, p) => { const pts = curvaBspline(e.p, Math.round(num(p.grau, 3)), Math.max(4, Math.min(400, Math.round(num(p.n, 40))))); return { c: pts.length ? { pts, fechada: false } : null, p: pts }; } },
  curvaAltura: { nome: 'Copiar curva (subir, girar, escalar)', cat: 'NURBS', entradas: [['c', 'curva(s)'], ['dz', 'subir']], saidas: [['c', 'curvas']], params: [['dz', 'Subir por cópia (m)', 'num', 3], ['dx', 'Andar x por cópia', 'num', 0], ['dy', 'Andar y por cópia', 'num', 0], ['n', 'Cópias', 'num', 1], ['esc', 'Escala por cópia', 'num', 1], ['giro', 'Giro por cópia (graus)', 'num', 0]],
    calc: (e, p) => { const base = curvas(e.c), out = [], n = Math.max(1, Math.min(100, Math.round(num(p.n, 1))));
      for (const c of base) { const cx = c.pts.reduce((s2, q) => [s2[0] + q[0] / c.pts.length, s2[1] + q[1] / c.pts.length], [0, 0]); out.push(c);
        for (let k = 1; k <= n; k++) { const dz = num(V(e.dz ?? num(p.dz), k - 1)) * k, sc = num(p.esc, 1) ** k, a = (num(p.giro) * k * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
          out.push({ pts: c.pts.map((q) => { const x = (q[0] - cx[0]) * sc, y = (q[1] - cx[1]) * sc; return [cx[0] + x * co - y * si + num(p.dx) * k, cx[1] + x * si + y * co + num(p.dy) * k, q[2] + dz]; }), fechada: c.fechada }); } }
      return { c: out }; } },
  loft: { nome: 'Loft (superfície entre curvas)', cat: 'NURBS', gera: true, bim: true, entradas: [['c', 'curvas (2 ou mais)']], saidas: [['g', 'superfície'], ['s', 'superfície (para dividir)']],
    params: [['tipo', 'Passagem', 'sel', 'reto', [['reto', 'Passa pelas curvas'], ['suave', 'Suave (NURBS)']]], ['m', 'Pontos por curva', 'num', 16], ['res', 'Resolução', 'num', 24], ['esp', 'Espessura (m)', 'num', 0.05], ['cor', 'Material', 'sel', 'M-CON', [['M-CON', 'Concreto'], ['M-MAD', 'Madeira'], ['M-ALU', 'Alumínio'], ['M-ACO', 'Aço'], ['M-VID', 'Vidro']]]],
    calc: (e, p, ctx) => { const cs = curvas(e.c).filter((c) => c.pts.length >= 2); if (cs.length < 2) return { g: null, s: null };
      const rede = redeLoft(cs, Math.max(3, Math.min(60, Math.round(num(p.m, 16))))), suave = p.tipo === 'suave', { mb, area } = malhaLoft(rede, suave, Math.max(4, Math.min(80, Math.round(num(p.res, 24)))), Math.max(0, num(p.esp, 0.05)));
      const nivel = ctx?.nivel, s = { cls: 'nurbs', controle: rede, grauU: suave ? 3 : 1, level: nivel };
      return { g: { malha: mb, n: 1, tipo: 'superfícies', material: p.cor, area, bim: [{ cls: 'nurbs', controle: rede, grauU: suave ? 3 : 1, espessura: Math.max(0.005, num(p.esp, 0.05)), material: p.cor }] }, s }; } },

  // ---------- componentes (só geometria) ----------
  caixas: { nome: 'Caixas em pontos', cat: 'Componente', gera: true, entradas: [['p', 'pontos'], ['w', 'largura'], ['d', 'profund.'], ['h', 'altura'], ['r', 'giro']], saidas: [['g', 'geometria']],
    params: [['w', 'Largura', 'num', 0.5], ['d', 'Profundidade', 'num', 0.5], ['h', 'Altura', 'num', 1], ['r', 'Giro', 'num', 0], ['cor', 'Material', 'sel', 'M-MAD', [['M-MAD', 'Madeira'], ['M-ALU', 'Alumínio'], ['M-CON', 'Concreto'], ['M-ACO', 'Aço']]]],
    calc: (e, p) => { const mb = new MalhaBuilder(), P = e.p || []; P.forEach((q, i) => prisma(mb, ret(q, num(V(e.w ?? num(p.w), i)), num(V(e.d ?? num(p.d), i)), num(V(e.r ?? num(p.r), i))), q[2], q[2] + num(V(e.h ?? num(p.h), i)))); return { g: { malha: mb, n: P.length, tipo: 'caixas', material: p.cor } }; } },

  // ---------- BIM: viram elementos ao assar ----------
  bimPilares: { nome: 'Pilares em pontos', cat: 'BIM', gera: true, bim: true, entradas: [['p', 'pontos'], ['h', 'altura'], ['r', 'giro']], saidas: [['g', 'pilares']], params: [['tipo', 'Tipo de pilar', 'doc', '', 'columnTypes'], ['h', 'Altura (0 = até o nível de cima)', 'num', 0], ['r', 'Giro', 'num', 0]],
    calc: (e, p, ctx) => { const m = ctx.modelo, t = m.tipoPilar(p.tipo), mb = new MalhaBuilder(), bim = [], H = ctx.alturaNivel ?? 3;
      (e.p || []).forEach((q, i) => { const h = num(V(e.h ?? num(p.h), i)) || H, rot = num(V(e.r ?? num(p.r), i)); prisma(mb, ret(q, t.w, t.d || t.w, rot), q[2], q[2] + h); bim.push({ cls: 'column', p: [q[0], q[1]], z: q[2], type: t.id, rot, height: num(V(e.h ?? num(p.h), i)) || null }); });
      return saidaBIM(mb, bim, 'pilares', t.material); } },
  bimParedes: { nome: 'Paredes pela curva', cat: 'BIM', gera: true, bim: true, entradas: [['c', 'curva(s)'], ['h', 'altura']], saidas: [['g', 'paredes']], params: [['tipo', 'Tipo de parede', 'doc', '', 'wallTypes'], ['h', 'Altura (0 = até o nível de cima)', 'num', 0]],
    calc: (e, p, ctx) => { const m = ctx.modelo, t = m.tipoParede(p.tipo), mb = new MalhaBuilder(), bim = [], H = ctx.alturaNivel ?? 3;
      for (const c of curvas(e.c)) { const P = c.fechada ? [...c.pts, c.pts[0]] : c.pts; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; const h = num(e.h ?? num(p.h)) || H;
        const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1] * t.thickness / 2, u[0] * t.thickness / 2]; prisma(mb, [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], a[2], a[2] + h);
        bim.push({ cls: 'wall', a: [a[0], a[1]], b: [b[0], b[1]], type: t.id, height: num(e.h ?? num(p.h)) || null }); } }
      return saidaBIM(mb, bim, 'paredes', 'M-ALV'); } },
  bimLajes: { nome: 'Lajes pelo contorno', cat: 'BIM', gera: true, bim: true, entradas: [['c', 'curva(s) fechada(s)']], saidas: [['g', 'lajes']], params: [['tipo', 'Tipo de laje', 'doc', '', 'slabTypes'], ['off', 'Topo sobre o nível (m)', 'num', 0]],
    calc: (e, p, ctx) => { const m = ctx.modelo, t = m.tipoLaje(p.tipo), mb = new MalhaBuilder(), bim = [];
      for (const c of curvas(e.c)) { if (c.pts.length < 3) continue; const z = c.pts[0][2] + num(p.off); prisma(mb, c.pts, z - t.thickness, z); bim.push({ cls: 'slab', pts: c.pts.map((q) => [q[0], q[1]]), type: t.id, offset: num(p.off) }); }
      return saidaBIM(mb, bim, 'lajes', 'M-CON'); } },
  bimMassas: { nome: 'Massas pelo contorno', cat: 'BIM', gera: true, bim: true, entradas: [['c', 'curva(s) fechada(s)'], ['h', 'altura(s)']], saidas: [['g', 'massas']], params: [['h', 'Altura (m)', 'num', 12]],
    calc: (e, p) => { const mb = new MalhaBuilder(), bim = []; curvas(e.c).forEach((c, i) => { if (c.pts.length < 3) return; const h = num(V(e.h ?? num(p.h), i)), z = c.pts[0][2]; prisma(mb, c.pts, z, z + h); bim.push({ cls: 'mass', pts: c.pts.map((q) => [q[0], q[1]]), z, h }); });
      return saidaBIM(mb, bim, 'massas', 'M-GES'); } },
  bimObjetos: { nome: 'Objetos em pontos', cat: 'BIM', gera: true, bim: true, entradas: [['p', 'pontos'], ['r', 'giro']], saidas: [['g', 'objetos']], params: [['tipo', 'Objeto da biblioteca', 'doc', '', 'objectTypes'], ['r', 'Giro (graus)', 'num', 0]],
    calc: (e, p, ctx) => { const m = ctx.modelo, t = (m.doc.objectTypes || []).find((x) => x.id === p.tipo) || (m.doc.objectTypes || [])[0], mb = new MalhaBuilder(), bim = [];
      if (!t) return { g: null };
      (e.p || []).forEach((q, i) => { const rot = num(V(e.r ?? num(p.r), i)); prisma(mb, ret(q, t.w, t.d, rot), q[2], q[2] + t.h); bim.push({ cls: 'object', p: [q[0], q[1]], z: q[2], type: t.id, rot }); });
      return saidaBIM(mb, bim, 'objetos', t.material); } },
};
export const CATEGORIAS_MAIS = ['Matemática', 'Listas', 'NURBS', 'BIM'];
void opDoc;
