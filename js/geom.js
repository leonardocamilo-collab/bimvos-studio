// Geometria dos elementos BIM, refeita sempre a partir do modelo.
// Saída por elemento: { solid: Malha, glass: Malha?, leaf: Malha?, plan: [linhas 2D da planta] }
// Malha = { pos: Float32Array (triângulos), nor: Float32Array, edges: Float32Array (segmentos) }

import { v2, intersectLines, closestOnSegment } from './math.js';
import { geometriaObjeto, geometriaMalha } from './objetos.js';
import { dadosMalha } from './importar.js';
import { geometriaNurbs } from './nurbs.js';
import { geometriaVarredura, PERFIS } from './varredura.js';
import { geometriaFormaLivre } from './massa.js';
import { geometriaPlataforma, geometriaSubdivisao, geometriaLote, corteAterro } from './terreno.js';
import { geometriaParam } from './parametrico.js';
import { geometriaCobertura, geometriaEscada, geometriaGuardaCorpo, geometriaCortina, geometriaTerreno, geometriaClaraboia, cantosClaraboia } from './construcao.js';

import { perfilPorId, secaoPerfil } from './perfis.js';
import { geometriaPilarPerfil, geometriaVigaPerfil } from './geomPerfis.js';

const EPS = 1e-6;

// ---------- construtor de malha com arestas por vizinhança ----------
export class MalhaBuilder {
  constructor() { this.pos = []; this.nor = []; this.faces = []; }

  // polígono convexo (ou quad) com normais por vértice opcionais
  poly(pts, normais = null) {
    if (pts.length < 3) return;
    const n = normalPoly(pts);
    if (!n) return;
    for (let i = 1; i < pts.length - 1; i++) {
      for (const k of [0, i, i + 1]) {
        const p = pts[k];
        this.pos.push(p[0], p[1], p[2]);
        const nn = normais ? normais[k] : n;
        this.nor.push(nn[0], nn[1], nn[2]);
      }
    }
    this.faces.push({ pts, n });
  }

  // polígono qualquer (côncavo) horizontal: triangula por orelhas
  polyPlano(pts, n) {
    const tris = earcut2d(pts.map((p) => [p[0], p[1]]));
    for (const [a, b, c] of tris) {
      const t = [pts[a], pts[b], pts[c]];
      const nt = normalPoly(t);
      const inv = nt && n && (nt[0] * n[0] + nt[1] * n[1] + nt[2] * n[2]) < 0;
      for (const p of (inv ? [t[0], t[2], t[1]] : t)) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); }
    }
    this.faces.push({ pts, n });
  }

  // Arestas: contorno das faces; some a aresta entre duas faces quase no mesmo plano
  finalizar(anguloSuave = 30) {
    const lim = Math.cos(anguloSuave * Math.PI / 180);
    const chave = (p) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)},${Math.round(p[2] * 1e4)}`;
    const mapa = new Map();
    for (const f of this.faces) {
      for (let i = 0; i < f.pts.length; i++) {
        const a = f.pts[i], b = f.pts[(i + 1) % f.pts.length];
        const ka = chave(a), kb = chave(b);
        if (ka === kb) continue;
        const k = ka < kb ? ka + '|' + kb : kb + '|' + ka;
        let e = mapa.get(k);
        if (!e) { e = { a, b, ns: [] }; mapa.set(k, e); }
        e.ns.push(f.n);
      }
    }
    const ed = [];
    for (const e of mapa.values()) {
      let dura = e.ns.length !== 2;
      if (!dura) { const [n1, n2] = e.ns; dura = n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2] < lim; }
      if (dura) ed.push(e.a[0], e.a[1], e.a[2], e.b[0], e.b[1], e.b[2]);
    }
    return { pos: new Float32Array(this.pos), nor: new Float32Array(this.nor), edges: new Float32Array(ed) };
  }
}

export function normalPoly(pts) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(nx, ny, nz);
  return l < 1e-12 ? null : [nx / l, ny / l, nz / l];
}

// ---------- triangulação por orelhas (polígono simples 2D) ----------
export function area2d(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}

export function earcut2d(pts) {
  const n = pts.length;
  if (n < 3) return [];
  let idx = [...Array(n).keys()];
  if (area2d(pts) < 0) idx.reverse();
  const tris = [];
  const dentro = (p, a, b, c) => {
    const s1 = v2.cross(v2.sub(b, a), v2.sub(p, a)), s2 = v2.cross(v2.sub(c, b), v2.sub(p, b)), s3 = v2.cross(v2.sub(a, c), v2.sub(p, c));
    return s1 > -EPS && s2 > -EPS && s3 > -EPS;
  };
  let guarda = 0;
  while (idx.length > 3 && guarda++ < 10000) {
    let cortou = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      if (v2.cross(v2.sub(b, a), v2.sub(c, b)) <= EPS) continue; // reflexo
      let ok = true;
      for (const j of idx) {
        if (j === ia || j === ib || j === ic) continue;
        if (dentro(pts[j], a, b, c)) { ok = false; break; }
      }
      if (!ok) continue;
      tris.push([ia, ib, ic]);
      idx.splice(i, 1);
      cortou = true;
      break;
    }
    if (!cortou) break; // polígono degenerado: o que sobrou vira leque
  }
  if (idx.length >= 3) for (let i = 1; i < idx.length - 1; i++) tris.push([idx[0], idx[i], idx[i + 1]]);
  return tris;
}

// ---------- caminho da parede (reta ou arco pela flecha) ----------
export function caminho(w) {
  const a = w.a, b = w.b;
  const c = v2.dist(a, b);
  const h = w.bulge || 0;
  if (Math.abs(h) < 1e-4 || c < 1e-6) {
    const T = c < 1e-9 ? [1, 0] : v2.norm(v2.sub(b, a));
    return { arco: false, L: c, P: (s) => v2.add(a, v2.mul(T, s)), T: () => T, a, b };
  }
  const R = (c * c / 4 + h * h) / (2 * Math.abs(h));
  const n = v2.perp(v2.norm(v2.sub(b, a)));
  const m = v2.lerp(a, b, 0.5);
  const C = v2.add(m, v2.mul(n, h > 0 ? h - R : h + R));
  const phi = 4 * Math.atan(2 * Math.abs(h) / c);
  const dir = h > 0 ? -1 : 1; // flecha à esquerda: horário
  const th0 = Math.atan2(a[1] - C[1], a[0] - C[0]);
  return {
    arco: true, L: R * phi, R, C, phi, dir, a, b,
    P: (s) => { const t = th0 + dir * s / R; return [C[0] + R * Math.cos(t), C[1] + R * Math.sin(t)]; },
    T: (s) => { const t = th0 + dir * s / R; return [-Math.sin(t) * dir, Math.cos(t) * dir]; },
  };
}

// Projeção de um ponto no caminho: { s, d (distância), lado (+ esquerda) }
export function projetar(w, p) {
  const cm = caminho(w);
  if (!cm.arco) {
    const r = closestOnSegment(p, w.a, w.b);
    const lado = Math.sign(v2.cross(v2.sub(w.b, w.a), v2.sub(p, w.a)));
    return { s: r.t * cm.L, d: r.d, lado, ponto: r.p };
  }
  let melhor = null;
  const n = Math.max(24, Math.ceil(cm.L / 0.05));
  for (let i = 0; i <= n; i++) {
    const s = cm.L * i / n, q = cm.P(s), d = v2.dist(p, q);
    if (!melhor || d < melhor.d) melhor = { s, d, ponto: q };
  }
  const T = cm.T(melhor.s);
  melhor.lado = Math.sign(v2.cross(T, v2.sub(p, melhor.ponto)));
  return melhor;
}

// ---------- juntas entre paredes ----------
// Ponta de uma parede: em que ponto, para onde a parede vai (tangente para dentro dela)
function pontas(w) {
  const cm = caminho(w);
  return [
    { p: w.a, T: cm.T(0), fim: 0 },
    { p: w.b, T: v2.mul(cm.T(cm.L), -1), fim: 1 },
  ];
}

// Para cada parede e cada ponta: os pontos de esquerda/direita da seção (ou null = reto)
export function calcularJuntas(modelo, paredes) {
  const res = new Map();
  const esp = (w) => modelo.tipoParede(w.type).thickness;
  const tol = 0.002;
  for (const w of paredes) {
    const out = [null, null];
    for (const pt of pontas(w)) {
      const outras = [];
      for (const o of paredes) {
        if (o.id === w.id) continue;
        for (const po of pontas(o)) if (v2.dist(po.p, pt.p) < tol) outras.push({ o, po });
      }
      const t1 = esp(w) / 2;
      // a parede "sai" da ponta na direção T; esquerda N = perp(T)
      const N1 = v2.perp(pt.T);
      if (outras.length === 1) {
        const { o, po } = outras[0];
        const t2 = esp(o) / 2;
        const N2 = v2.perp(po.T);
        if (Math.abs(v2.cross(pt.T, po.T)) < 1e-3) continue; // colineares: reto
        const esq = intersectLines(v2.add(pt.p, v2.mul(N1, t1)), pt.T, v2.add(pt.p, v2.mul(N2, -t2)), po.T);
        const dir = intersectLines(v2.add(pt.p, v2.mul(N1, -t1)), pt.T, v2.add(pt.p, v2.mul(N2, t2)), po.T);
        const lim = 4 * Math.max(t1, t2);
        if (esq && dir && v2.dist(esq, pt.p) < lim && v2.dist(dir, pt.p) < lim) out[pt.fim] = { esq, dir };
      } else if (outras.length === 0) {
        // T: a ponta encosta no meio de outra parede reta: para na face dela
        for (const o of paredes) {
          if (o.id === w.id || o.level !== w.level || Math.abs(o.bulge || 0) > 1e-4) continue;
          const r = closestOnSegment(pt.p, o.a, o.b);
          if (r.d > tol || r.t < 0.001 || r.t > 0.999) continue;
          const To = v2.norm(v2.sub(o.b, o.a));
          const No = v2.perp(To);
          const lado = Math.sign(v2.dot(pt.T, No)) || 1;
          const face = v2.add(r.p, v2.mul(No, lado * esp(o) / 2));
          const esq = intersectLines(v2.add(pt.p, v2.mul(N1, t1)), pt.T, face, To);
          const dir = intersectLines(v2.add(pt.p, v2.mul(N1, -t1)), pt.T, face, To);
          if (esq && dir) out[pt.fim] = { esq, dir, t: true };
          break;
        }
      }
    }
    res.set(w.id, out);
  }
  return res;
}

// ---------- parede ----------
// A parede é uma grade (ao longo × altura): cada célula é cheia ou vazia (vão).
export function geometriaParede(modelo, w, junta) {
  const nv = modelo.nivel(w.level);
  const t = modelo.tipoParede(w.type).thickness;
  const H = modelo.alturaParede(w);
  const z0 = nv.elevation + (w.base || 0); // base deslocada do nível (Mover na vertical, ou Informações)
  const cm = caminho(w);
  const L = cm.L;
  if (L < 0.01) return null;
  const aberturas = modelo.aberturasDe(w.id).map((o) => {
    const m = modelo.medidasAbertura(o);
    const s0 = Math.max(0.0, o.s - m.width / 2), s1 = Math.min(L, o.s + m.width / 2);
    // abertura da folha (0 fechada … 1 aberta): a da esquadria ou a geral do projeto (Vista → Abrir e fechar esquadrias)
    const ab = Math.max(0, Math.min(1, o.aberta ?? modelo.doc.project?.aberturaGeral ?? 0));
    return { o, m, s0, s1, z0: Math.max(0, m.sill), z1: Math.min(H, m.sill + m.height), ab, op: operacaoDe(modelo, o) };
  }).filter((a) => a.s1 - a.s0 > 0.01 && a.z1 - a.z0 > 0.01);

  // pontos de quebra ao longo e na altura
  const ss = new Set([0, L]);
  aberturas.forEach((a) => { ss.add(a.s0); ss.add(a.s1); });
  // relevos (edição da parede por dentro): regiões de uma face com profundidade própria; d > 0 sai (saliência), d < 0 entra (nicho)
  const rel = cm.arco ? [] : (w.relevos || []).map((r) => ({ ...r, s0: Math.max(0, Math.min(L, r.s0)), s1: Math.max(0, Math.min(L, r.s1)), z0: Math.max(0, Math.min(H, r.z0)), z1: Math.max(0, Math.min(H, r.z1)) })).filter((r) => r.s1 - r.s0 > 1e-3 && r.z1 - r.z0 > 1e-3);
  rel.forEach((r) => { ss.add(r.s0); ss.add(r.s1); });
  // chanfros nas quinas das pontas: { ponta: 'a'|'b', lado: 'esq'|'dir', c } — o canto corta a 45° em toda a altura
  const chanfros = cm.arco ? [] : (w.chanfros || []).map((c) => ({ ...c, c: Math.max(0.005, Math.min(c.c, t * 0.95, L / 3)) }));
  for (const c of chanfros) ss.add(c.ponta === 'a' ? c.c : L - c.c);
  if (cm.arco) { const n = Math.max(8, Math.ceil(cm.phi / (Math.PI / 36))); for (let i = 1; i < n; i++) ss.add(L * i / n); }
  const S = [...ss].sort((x, y) => x - y).filter((v, i, arr) => i === 0 || v - arr[i - 1] > 1e-5);
  const zs = new Set([0, H]);
  aberturas.forEach((a) => { zs.add(a.z0); zs.add(a.z1); });
  rel.forEach((r) => { zs.add(r.z0); zs.add(r.z1); });
  const Z = [...zs].sort((x, y) => x - y).filter((v, i, arr) => i === 0 || v - arr[i - 1] > 1e-5);

  const cheia = (i, j) => {
    if (i < 0 || i >= S.length - 1 || j < 0 || j >= Z.length - 1) return false;
    const sm = (S[i] + S[i + 1]) / 2, zm = (Z[j] + Z[j + 1]) / 2;
    return !aberturas.some((a) => sm > a.s0 && sm < a.s1 && zm > a.z0 && zm < a.z1);
  };

  // seção em cada quebra: ponto esquerdo e direito (com as juntas nas pontas)
  const lados = S.map((s, k) => {
    const P = cm.P(s), N = v2.perp(cm.T(s));
    let esq = v2.add(P, v2.mul(N, t / 2)), dir = v2.add(P, v2.mul(N, -t / 2));
    if (k === 0 && junta && junta[0]) { esq = junta[0].esq; dir = junta[0].dir; }
    if (k === S.length - 1 && junta && junta[1]) {
      // na ponta b, a junta foi calculada com a parede "saindo" de b: esquerda e direita trocadas
      esq = junta[1].dir; dir = junta[1].esq;
    }
    return { esq, dir, N };
  });
  for (const c of chanfros) { // a quina recua c na ponta; o ponto a c da ponta continua no plano da face: a face entre os dois é o chanfro
    const k = c.ponta === 'a' ? 0 : S.length - 1, P = cm.P(S[k]), N = lados[k].N, sg = c.lado === 'dir' ? -1 : 1;
    lados[k][c.lado] = v2.add(P, v2.mul(N, sg * (t / 2 - c.c)));
  }

  const mb = new MalhaBuilder();
  const V = (p2, z) => [p2[0], p2[1], z0 + z];
  const nI = S.length - 1, nJ = Z.length - 1;
  // profundidade de cada face na célula: [esquerda, direita] (o último relevo que cobre a célula vale)
  const prof = (i, j) => {
    let eL = 0, eR = 0;
    const sm = (S[i] + S[i + 1]) / 2, zm = (Z[j] + Z[j + 1]) / 2;
    for (const r of rel) if (sm > r.s0 && sm < r.s1 && zm > r.z0 && zm < r.z1) { if (r.lado === 'dir') eR = r.d; else eL = r.d; }
    const min = -(t - 0.01); if (eL + eR < min) { const k = min / (eL + eR); eL *= k; eR *= k; } // o nicho não atravessa
    return [eL, eR];
  };
  const PL = (k, e) => (Math.abs(e) < 1e-9 ? lados[k].esq : v2.add(cm.P(S[k]), v2.mul(lados[k].N, t / 2 + e)));
  const PR = (k, e) => (Math.abs(e) < 1e-9 ? lados[k].dir : v2.add(cm.P(S[k]), v2.mul(lados[k].N, -(t / 2 + e))));
  if (rel.length) {
    const T3 = (() => { const T = cm.T(0); return [T[0], T[1], 0]; })(), N3 = [lados[0].N[0], lados[0].N[1], 0];
    const face = (pts, n) => { const nn = normalPoly(pts); if (!nn) return; mb.poly(nn[0] * n[0] + nn[1] * n[1] + nn[2] * n[2] < 0 ? [...pts].reverse() : pts); };
    const neg = (v) => v.map((x) => -x), UP = [0, 0, 1], DN = [0, 0, -1];
    for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) {
      if (!cheia(i, j)) continue;
      const za = Z[j], zb = Z[j + 1], [eL, eR] = prof(i, j);
      face([V(PL(i, eL), za), V(PL(i, eL), zb), V(PL(i + 1, eL), zb), V(PL(i + 1, eL), za)], N3);
      face([V(PR(i, eR), za), V(PR(i, eR), zb), V(PR(i + 1, eR), zb), V(PR(i + 1, eR), za)], neg(N3));
      // vizinhos: em cima, embaixo, antes e depois (tampa inteira se vazio; degrau se a profundidade muda)
      const viz = [[i, j + 1, 'z', zb, UP], [i, j - 1, 'z', za, DN], [i - 1, j, 's', i, neg(T3)], [i + 1, j, 's', i + 1, T3]];
      for (const [vi, vj, eixo, pos, n] of viz) {
        const tira = (A, B, lado) => { // A e B: profundidades (de/até) de um lado
          if (eixo === 'z') face(lado === 'L' ? [V(PL(i, A), pos), V(PL(i, B), pos), V(PL(i + 1, B), pos), V(PL(i + 1, A), pos)] : [V(PR(i, A), pos), V(PR(i, B), pos), V(PR(i + 1, B), pos), V(PR(i + 1, A), pos)], n);
          else face(lado === 'L' ? [V(PL(pos, A), za), V(PL(pos, B), za), V(PL(pos, B), zb), V(PL(pos, A), zb)] : [V(PR(pos, A), za), V(PR(pos, B), za), V(PR(pos, B), zb), V(PR(pos, A), zb)], n);
        };
        if (!cheia(vi, vj)) { // tampa: do lado direito ao esquerdo
          if (eixo === 'z') face([V(PL(i, eL), pos), V(PR(i, eR), pos), V(PR(i + 1, eR), pos), V(PL(i + 1, eL), pos)], n);
          else face([V(PL(pos, eL), za), V(PR(pos, eR), za), V(PR(pos, eR), zb), V(PL(pos, eL), zb)], n);
          continue;
        }
        const [eL2, eR2] = prof(vi, vj);
        if (eL > eL2 + 1e-9) tira(eL2, eL, 'L');
        if (eR > eR2 + 1e-9) tira(eR2, eR, 'R');
      }
    }
  } else
  for (let i = 0; i < nI; i++) {
    const A = lados[i], B = lados[i + 1];
    for (let j = 0; j < nJ; j++) {
      if (!cheia(i, j)) continue;
      const za = Z[j], zb = Z[j + 1];
      const nA = [A.N[0], A.N[1], 0], nB = [B.N[0], B.N[1], 0];
      const suave = cm.arco ? true : null;
      // face esquerda (normal +N) e direita (−N)
      mb.poly([V(A.esq, za), V(A.esq, zb), V(B.esq, zb), V(B.esq, za)], suave && [nA, nB, nB, nA]);
      mb.poly([V(A.dir, za), V(B.dir, za), V(B.dir, zb), V(A.dir, zb)], suave && [[-nA[0], -nA[1], 0], [-nB[0], -nB[1], 0], [-nB[0], -nB[1], 0], [-nA[0], -nA[1], 0]]);
      // em cima / embaixo da célula
      if (!cheia(i, j + 1)) mb.poly([V(A.esq, zb), V(A.dir, zb), V(B.dir, zb), V(B.esq, zb)]);
      if (!cheia(i, j - 1)) mb.poly([V(A.esq, za), V(B.esq, za), V(B.dir, za), V(A.dir, za)]);
      // laterais (ponta da parede ou ombreira do vão)
      if (!cheia(i - 1, j)) mb.poly([V(A.esq, za), V(A.dir, za), V(A.dir, zb), V(A.esq, zb)]);
      if (!cheia(i + 1, j)) mb.poly([V(B.esq, za), V(B.esq, zb), V(B.dir, zb), V(B.dir, za)]);
    }
  }
  const solid = mb.finalizar(30);
  // retângulos desenhados na face e ainda não puxados: só o contorno (como no SketchUp, antes do Empurrar/Puxar)
  const rasc = [];
  for (const r of rel.filter((x) => Math.abs(x.d) < 1e-4)) {
    const sg = r.lado === 'dir' ? -1 : 1, Q = (s, z) => { const P = cm.P(s), N = v2.perp(cm.T(s)); return [P[0] + N[0] * sg * (t / 2 + 0.002), P[1] + N[1] * sg * (t / 2 + 0.002), z0 + z]; };
    const c4 = [Q(r.s0, r.z0), Q(r.s1, r.z0), Q(r.s1, r.z1), Q(r.s0, r.z1)];
    for (let k = 0; k < 4; k++) rasc.push(...c4[k], ...c4[(k + 1) % 4]);
  }
  if (rasc.length) { const ed = new Float32Array(solid.edges.length + rasc.length); ed.set(solid.edges); ed.set(rasc, solid.edges.length); solid.edges = ed; }
  // contorno em planta na altura do plano de corte, com as saliências e os nichos que ele pega
  const contornoBase = [...lados.map((l) => l.esq), ...lados.map((l) => l.dir).reverse()];
  let contorno = contornoBase;
  if (rel.length) {
    const zc = modelo.doc.project?.planoCorte ?? 1.2, j = Math.max(0, Z.findIndex((z, k) => k < Z.length - 1 && zc >= z && zc < Z[k + 1]));
    const esq = [], dir = [], add = (arr, p) => { const u = arr[arr.length - 1]; if (!u || Math.hypot(u[0] - p[0], u[1] - p[1]) > 1e-6) arr.push(p); };
    for (let i = 0; i < nI; i++) { const [eL, eR] = cheia(i, j) ? prof(i, j) : [0, 0]; add(esq, PL(i, eL)); add(esq, PL(i + 1, eL)); add(dir, PR(i, eR)); add(dir, PR(i + 1, eR)); }
    contorno = [...esq, ...dir.reverse()];
  }

  // esquadrias
  const vidro = new MalhaBuilder(), folha = new MalhaBuilder(), caix = new MalhaBuilder();
  const plan = [];
  for (const a of aberturas) esquadria(cm, a, t, z0, caix, vidro, folha, plan);
  return {
    solid,
    frame: caix.faces.length ? caix.finalizar(30) : null,
    glass: vidro.faces.length ? vidro.finalizar(30) : null,
    leaf: folha.faces.length ? folha.finalizar(30) : null,
    plan, L, H, t, aberturas, z0,
    // contorno em planta (para o IFC e a seleção): lado esquerdo e o direito de volta
    contorno, contornoBase, relevos: rel, chanfros,
    // volume dos relevos (saliência soma, nicho tira), para os quantitativos e o IFC
    volumeRelevos: rel.reduce((s, r) => s + (r.s1 - r.s0) * (r.z1 - r.z0) * r.d - aberturas.reduce((q, a) => q + Math.max(0, Math.min(r.s1, a.s1) - Math.max(r.s0, a.s0)) * Math.max(0, Math.min(r.z1, a.z1) - Math.max(r.z0, a.z0)) * r.d, 0), 0)
      - chanfros.reduce((s, c) => s + (c.c * c.c / 2) * H, 0),
    caminho: cm,
  };
}

// Caixa orientada: centro c (2D), eixo u (2D unit), meias medidas hu (ao longo), hv (através), z0..z1
function caixaOrientada(mb, c, u, hu, hv, z0, z1) {
  const n = v2.perp(u);
  const P = (su, sv) => v2.add(c, v2.add(v2.mul(u, su), v2.mul(n, sv)));
  const q = [P(-hu, -hv), P(hu, -hv), P(hu, hv), P(-hu, hv)];
  const b = q.map((p) => [p[0], p[1], z0]), tp = q.map((p) => [p[0], p[1], z1]);
  mb.poly([b[3], b[2], b[1], b[0]]);
  mb.poly(tp);
  for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; mb.poly([b[i], b[k], tp[k], tp[i]]); }
}

// operação da esquadria: a da peça ou a do tipo (porta: giro; janela: correr)
export const OPERACOES = {
  door: [['giro', 'De giro (abrir)'], ['correr', 'De correr'], ['pivotante', 'Pivotante'], ['dupla', 'Duas folhas de giro']],
  window: [['correr', 'De correr (2 folhas)'], ['maximar', 'Maxim-ar'], ['basculante', 'Basculante'], ['abrir', 'De abrir (2 folhas)'], ['pivotante', 'Pivotante vertical'], ['fixa', 'Fixa']],
};
export function operacaoDe(modelo, o) { const t = modelo.tipoAbertura(o.type); return o.operacao || t.operacao || (t.kind === 'door' ? 'giro' : 'correr'); }

// caixa 3D por centro e três semieixos (folhas giradas em qualquer direção)
const v3s = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k] };
function caixa3D(mb, c, ex, ey, ez) {
  const P = (i, j, k) => v3s.add(c, v3s.add(v3s.mul(ex, i), v3s.add(v3s.mul(ey, j), v3s.mul(ez, k))));
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], b = q.map(([i, j]) => P(i, j, -1)), tp = q.map(([i, j]) => P(i, j, 1));
  const f = (pts, n) => { const nn = normalPoly(pts); if (!nn) return; mb.poly(nn[0] * n[0] + nn[1] * n[1] + nn[2] * n[2] < 0 ? [...pts].reverse() : pts); };
  const nz = ez, nx = ex, ny = ey, neg = (v) => v.map((x) => -x);
  f(tp, nz); f(b, neg(nz)); f([b[0], b[1], tp[1], tp[0]], neg(ny)); f([b[1], b[2], tp[2], tp[1]], nx); f([b[2], b[3], tp[3], tp[2]], ny); f([b[3], b[0], tp[0], tp[3]], neg(nx));
}
// painel de vidro com caixilho: canto O, eixo da largura A (unitário), da altura B (unitário), normal Nn
function painel(caix, vidro, O, A, B, Nn, W, H) {
  const c = v3s.add(O, v3s.add(v3s.mul(A, W / 2), v3s.mul(B, H / 2))), bar = 0.035, ep = 0.016;
  caixa3D(vidro, c, v3s.mul(A, W / 2 - bar), v3s.mul(Nn, 0.004), v3s.mul(B, H / 2 - bar));
  for (const [cc, hx, hz] of [[v3s.add(O, v3s.add(v3s.mul(A, bar / 2), v3s.mul(B, H / 2))), bar / 2, H / 2], [v3s.add(O, v3s.add(v3s.mul(A, W - bar / 2), v3s.mul(B, H / 2))), bar / 2, H / 2],
    [v3s.add(O, v3s.add(v3s.mul(A, W / 2), v3s.mul(B, bar / 2))), W / 2 - bar, bar / 2], [v3s.add(O, v3s.add(v3s.mul(A, W / 2), v3s.mul(B, H - bar / 2))), W / 2 - bar, bar / 2]])
    caixa3D(caix, cc, v3s.mul(A, hx), v3s.mul(Nn, ep), v3s.mul(B, hz));
}
// gira o vetor v em torno do eixo k (unitário), pelo ângulo a (Rodrigues)
function girar3(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)];
}

function esquadria(cm, a, t, zbase, caix, vidro, folha, plan) {
  const { o, m } = a;
  if (m.kind === 'vao') return; // vão sem esquadria: a parede só fica aberta
  const sm = (a.s0 + a.s1) / 2, w = a.s1 - a.s0;
  const c = cm.P(sm), u = cm.T(sm), n = v2.perp(u);
  const za = zbase + a.z0, zb = zbase + a.z1;
  const fr = 0.05; // largura do marco
  const pf = Math.min(t, 0.12) / 2; // profundidade do marco
  const U3 = [u[0], u[1], 0], N3 = [n[0], n[1], 0], Z3 = [0, 0, 1], ab = a.ab || 0, op = a.op;
  const sentido = o.flip ? -1 : 1, P3 = (p2, z) => [p2[0], p2[1], z];
  // marco: duas ombreiras e a verga (e o peitoril na janela)
  caixaOrientada(caix, v2.add(c, v2.mul(u, -w / 2 + fr / 2)), u, fr / 2, pf, za, zb);
  caixaOrientada(caix, v2.add(c, v2.mul(u, w / 2 - fr / 2)), u, fr / 2, pf, za, zb);
  caixaOrientada(caix, c, u, w / 2 - fr, pf, zb - fr, zb);
  if (m.kind === 'window') {
    caixaOrientada(caix, c, u, w / 2 - fr, pf, za, za + fr);
    const wi = w - 2 * fr, hi = (zb - fr) - (za + fr), z0 = za + fr;
    const p0 = v2.add(c, v2.mul(u, -w / 2 + fr)), p1 = v2.add(c, v2.mul(u, w / 2 - fr));
    if (op === 'correr') {
      // duas folhas desencontradas; a da direita corre por cima da outra (ab = 1: abre metade do vão)
      const desl = ab * wi / 2;
      painel(caix, vidro, P3(v2.add(v2.add(p0, v2.mul(n, 0.012)), [0, 0]), z0), U3, Z3, N3, wi / 2 + 0.02, hi);
      painel(caix, vidro, P3(v2.add(v2.add(c, v2.mul(u, -0.02 - desl)), v2.mul(n, -0.012)), z0), U3, Z3, N3, wi / 2 + 0.02, hi);
    } else if (op === 'fixa') painel(caix, vidro, P3(p0, z0), U3, Z3, N3, wi, hi);
    else if (op === 'maximar' || op === 'basculante') {
      // maxim-ar: gira pela travessa de cima e projeta para fora (até 45°); basculante: pelo eixo do meio (até 60°)
      const ang = ab * (op === 'maximar' ? Math.PI / 4 : Math.PI / 3) * sentido, k = U3;
      const B = girar3([0, 0, -1], k, -ang), Nn = girar3(N3, k, -ang);
      if (op === 'maximar') painel(caix, vidro, v3s.add(P3(p0, z0 + hi), [0, 0, 0]), U3, B, Nn, wi, hi), void 0;
      else { const meio = P3(p0, z0 + hi / 2); painel(caix, vidro, v3s.add(meio, v3s.mul(B, -hi / 2)), U3, B, Nn, wi, hi); }
    } else if (op === 'abrir') {
      // duas folhas de abrir, cada uma pela sua ombreira, para o lado escolhido
      const ang = ab * (Math.PI / 2) * 0.95;
      for (const [lado, base] of [[1, p0], [-1, p1]]) { const A = girar3(v3s.mul(U3, lado), Z3, lado * sentido * ang), Nn = girar3(N3, Z3, lado * sentido * ang);
        const O = lado > 0 ? P3(base, z0) : v3s.add(P3(base, z0), v3s.mul(A, 0)); painel(caix, vidro, O, A, Z3, Nn, wi / 2, hi); }
    } else if (op === 'pivotante') {
      const ang = ab * (Math.PI / 2), A = girar3(U3, Z3, ang * sentido), Nn = girar3(N3, Z3, ang * sentido), cen = P3(c, z0);
      painel(caix, vidro, v3s.add(cen, v3s.mul(A, -wi / 2)), A, Z3, Nn, wi, hi);
    }
    // planta: as duas linhas do vidro
    plan.push([v2.add(p0, v2.mul(n, 0.012)), v2.add(p1, v2.mul(n, 0.012))], [v2.add(p0, v2.mul(n, -0.012)), v2.add(p1, v2.mul(n, -0.012))]);
  } else {
    const wl = w - 2 * fr, lado = o.hand === 'direita' ? 1 : -1, hl = (zb - fr) - (za + 0.005);
    const dobr = v2.add(c, v2.add(v2.mul(u, lado * wl / 2), v2.mul(n, sentido * pf)));
    // folhas: cada uma é um painel (centro, direção da largura); a maçaneta vai a 7 cm da ponta livre
    const folhas = [];
    if (op === 'correr') { const d = ab * wl * 0.95; folhas.push({ c: v2.add(v2.add(c, v2.mul(u, lado * d)), v2.mul(n, sentido * (pf + 0.03))), dir: [-lado * u[0], -lado * u[1]], L: wl }); }
    else if (op === 'pivotante') { const piv = v2.add(c, v2.mul(u, lado * (wl / 2 - wl * 0.18))), ang = ab * Math.PI / 2 * sentido * lado; const d = [Math.cos(ang) * -lado * u[0] - Math.sin(ang) * -lado * u[1], Math.sin(ang) * -lado * u[0] + Math.cos(ang) * -lado * u[1]]; folhas.push({ c: v2.add(piv, v2.mul(d, wl / 2 - wl * 0.18)), dir: d, L: wl }); }
    else if (op === 'dupla') {
      for (const [ld, base] of [[1, v2.add(c, v2.add(v2.mul(u, wl / 2), v2.mul(n, sentido * pf)))], [-1, v2.add(c, v2.add(v2.mul(u, -wl / 2), v2.mul(n, sentido * pf)))]]) {
        const th = ab * Math.PI / 2, d = v2.add(v2.mul([-ld * u[0], -ld * u[1]], Math.cos(th)), v2.mul(n, sentido * Math.sin(th)));
        folhas.push({ c: v2.add(base, v2.mul(d, wl / 4)), dir: d, L: wl / 2 });
      }
    } else { // de giro: a folha gira na dobradiça até 90°
      const th = ab * Math.PI / 2, d = v2.add(v2.mul([-lado * u[0], -lado * u[1]], Math.cos(th)), v2.mul(n, sentido * Math.sin(th)));
      folhas.push({ c: ab > 0 ? v2.add(dobr, v2.mul(d, wl / 2)) : c, dir: ab > 0 ? d : [-lado * u[0], -lado * u[1]], L: wl });
    }
    for (const f of folhas) {
      const du = v2.norm(f.dir), dn = v2.perp(du);
      caixaOrientada(folha, f.c, du, f.L / 2, 0.018, za + 0.005, zb - fr);
      const pm = v2.add(f.c, v2.mul(du, f.L / 2 - 0.07));
      caixaOrientada(caix, v2.add(pm, v2.mul(dn, 0.04)), du, 0.06, 0.008, za + 1.04, za + 1.06);
      caixaOrientada(caix, v2.add(pm, v2.mul(dn, -0.04)), du, 0.06, 0.008, za + 1.04, za + 1.06);
    }
    void hl;
    // planta (símbolo convencional): a folha aberta a 90° com o arco do giro; na de correr, a folha e a seta
    if (op === 'correr') { const pp = v2.add(c, v2.mul(n, sentido * (pf + 0.03))); plan.push([v2.add(pp, v2.mul(u, -wl / 2)), v2.add(pp, v2.mul(u, wl / 2))]); return; }
    const aberta = v2.add(dobr, v2.mul(n, sentido * wl));
    plan.push([dobr, aberta]);
    const fechada = v2.add(c, v2.add(v2.mul(u, -lado * wl / 2), v2.mul(n, sentido * pf)));
    const arco = [];
    const ang0 = Math.atan2(fechada[1] - dobr[1], fechada[0] - dobr[0]);
    const ang1 = Math.atan2(aberta[1] - dobr[1], aberta[0] - dobr[0]);
    let d = ang1 - ang0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    for (let k = 0; k <= 16; k++) { const an = ang0 + d * k / 16; arco.push([dobr[0] + wl * Math.cos(an), dobr[1] + wl * Math.sin(an)]); }
    for (let k = 0; k < 16; k++) plan.push([arco[k], arco[k + 1]]);
  }
}

// ---------- laje ----------
export function geometriaLaje(modelo, s) {
  if (!s.pts || s.pts.length < 3) return null;
  const nv = modelo.nivel(s.level);
  const t = modelo.tipoLaje(s.type).thickness;
  const ztop = nv.elevation + (s.offset || 0), zbot = ztop - t;
  let pts = s.pts;
  if (area2d(pts) < 0) pts = [...pts].reverse();
  const mb = new MalhaBuilder();
  // furos (shafts, vão de escada): cada furo convexo é subtraído dos triângulos da laje
  const daClaraboia = modelo.elementos.filter((e) => e.cls === 'skylight' && e.host === s.id).map((e) => cantosClaraboia(e));
  const furos = [...(s.furos || []), ...daClaraboia].filter((f) => f.length >= 3).map((f) => (area2d(f) < 0 ? [...f].reverse() : f));
  let pecas = earcut2d(pts).map((tr) => tr.map((k) => pts[k]));
  for (const f of furos) {
    const novas = [];
    for (const pc of pecas) {
      let dentro = pc;
      for (let i = 0; i < f.length; i++) {
        const a = f[i], b = f[(i + 1) % f.length];
        // fora do lado i: à direita da aresta (o furo é CCW)
        const fora = recortarSemi(dentro, a, b, false);
        if (fora.length >= 3 && Math.abs(area2d(fora)) > 1e-9) novas.push(fora);
        dentro = recortarSemi(dentro, a, b, true);
        if (dentro.length < 3) break;
      }
    }
    pecas = novas;
  }
  for (const pc of pecas) {
    const q = area2d(pc) < 0 ? [...pc].reverse() : pc;
    for (let i = 1; i < q.length - 1; i++) {
      mb.poly([q[0], q[i], q[i + 1]].map((p) => [p[0], p[1], ztop]));
      mb.poly([q[0], q[i + 1], q[i]].map((p) => [p[0], p[1], zbot]));
    }
  }
  const borda = (anel, inv) => {
    for (let i = 0; i < anel.length; i++) {
      let p = anel[i], q = anel[(i + 1) % anel.length];
      if (inv) [p, q] = [q, p];
      mb.poly([[p[0], p[1], zbot], [q[0], q[1], zbot], [q[0], q[1], ztop], [p[0], p[1], ztop]]);
    }
  };
  borda(pts, false);
  furos.forEach((f) => borda(f, true));
  // planta: furo com o X de vazio
  const plan = [];
  for (const f of furos) { f.forEach((p, i) => plan.push([p, f[(i + 1) % f.length]])); if (f.length === 4) plan.push([f[0], f[2]], [f[1], f[3]]); }
  const area = Math.abs(area2d(pts)) - furos.reduce((acc, f) => acc + Math.abs(area2d(f)), 0);
  return { solid: mb.finalizar(30), area, t, plan, z0: zbot, z1: ztop, furos: furos.length };
}
function recortarSemi(pts, a, b, esquerda) {
  const out = [], d = v2.sub(b, a);
  const f = (p) => (esquerda ? 1 : -1) * v2.cross(d, v2.sub(p, a));
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], fp = f(p), fq = f(q);
    if (fp >= -1e-9) out.push(p);
    if ((fp >= -1e-9) !== (fq >= -1e-9)) out.push(v2.lerp(p, q, fp / (fp - fq)));
  }
  return out.filter((p, i) => v2.dist(p, out[(i + 1) % out.length]) > 1e-7);
}

// ---------- forma livre (massa) ----------
export function geometriaForma(modelo, f) {
  if (!f.pts || f.pts.length < 3) return null;
  if ((f.kind === 'transicao' || f.kind === 'revolucao') && Math.abs(f.h || 0) > 1e-4) return geometriaFormaLivre(modelo, f);
  const z0 = modelo.nivel(f.level).elevation + (f.z || 0);
  const za = Math.min(z0, z0 + (f.h || 0)), zb = Math.max(z0, z0 + (f.h || 0));
  let pts = f.pts;
  if (area2d(pts) < 0) pts = [...pts].reverse();
  const mb = new MalhaBuilder();
  const plan = pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
  if (zb - za < 1e-4) { // só a face (antes de empurrar/puxar)
    mb.polyPlano(pts.map((p) => [p[0], p[1], za + 0.002]), [0, 0, 1]);
    mb.polyPlano([...pts].reverse().map((p) => [p[0], p[1], za + 0.001]), [0, 0, -1]);
    return { solid: mb.finalizar(30), plan, area: Math.abs(area2d(pts)), h: 0, pegada: pts, z0: za, z1: za };
  }
  mb.polyPlano(pts.map((p) => [p[0], p[1], zb]), [0, 0, 1]);
  mb.polyPlano([...pts].reverse().map((p) => [p[0], p[1], za]), [0, 0, -1]);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    mb.poly([[p[0], p[1], za], [q[0], q[1], za], [q[0], q[1], zb], [p[0], p[1], zb]]);
  }
  const area = Math.abs(area2d(pts));
  return { solid: mb.finalizar(30), plan, area, h: zb - za, volume: area * (zb - za), pegada: pts, z0: za, z1: zb };
}

// ---------- pilar ----------
export function contornoPilar(modelo, c) {
  const t = modelo.tipoPilar(c.type), r = ((c.rot || 0) * Math.PI) / 180, co = Math.cos(r), si = Math.sin(r);
  const P = (x, y) => [c.p[0] + x * co - y * si, c.p[1] + x * si + y * co];
  if (t.perfil) { const s = secaoPerfil(perfilPorId(t.perfil)); if (s) return s.ext.map(([x, y]) => P(x, y)); }
  if (t.shape === 'cir') return Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return P(Math.cos(a) * t.w / 2, Math.sin(a) * t.d / 2); });
  return [P(-t.w / 2, -t.d / 2), P(t.w / 2, -t.d / 2), P(t.w / 2, t.d / 2), P(-t.w / 2, t.d / 2)];
}
function prisma(pts, za, zb, angulo = 30) {
  const mb = new MalhaBuilder();
  mb.polyPlano(pts.map((p) => [p[0], p[1], zb]), [0, 0, 1]);
  mb.polyPlano([...pts].reverse().map((p) => [p[0], p[1], za]), [0, 0, -1]);
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; mb.poly([[p[0], p[1], za], [q[0], q[1], za], [q[0], q[1], zb], [p[0], p[1], zb]]); }
  return mb.finalizar(angulo);
}
export function geometriaPilar(modelo, c) {
  const z0 = modelo.nivel(c.level).elevation + (c.base || 0);
  const z1 = c.height != null ? z0 + c.height : modelo.topoNivel(c.level);
  const tp = modelo.tipoPilar(c.type);
  if (tp.perfil) { const gp = geometriaPilarPerfil(c, tp, z0, z1); if (gp) return gp; }
  let pts = contornoPilar(modelo, c);
  if (area2d(pts) < 0) pts = [...pts].reverse();
  const area = Math.abs(area2d(pts));
  return { solid: prisma(pts, z0, z1, 40), contorno: pts, pegada: pts, plan: [], area, H: z1 - z0, volume: area * (z1 - z0) };
}

// ---------- viga ----------
export function contornoViga(modelo, b) {
  const t = modelo.tipoViga(b.type), sp = t.perfil ? secaoPerfil(perfilPorId(t.perfil)) : null;
  if (sp) { const u = v2.norm(v2.sub(b.b, b.a)), n = v2.mul(v2.perp(u), sp.w / 2); return [v2.add(b.a, n), v2.add(b.b, n), v2.sub(b.b, n), v2.sub(b.a, n)]; }
  const u = v2.norm(v2.sub(b.b, b.a)), n = v2.mul(v2.perp(u), t.w / 2);
  return [v2.add(b.a, n), v2.add(b.b, n), v2.sub(b.b, n), v2.sub(b.a, n)];
}
export function geometriaViga(modelo, b) {
  if (v2.dist(b.a, b.b) < 0.01) return null;
  const t = modelo.tipoViga(b.type);
  const zt = modelo.topoNivel(b.level) + (b.offset || 0), zb = zt - t.h;
  if (t.perfil) { const gp = geometriaVigaPerfil(b, t, zt); if (gp) return gp; }
  let pts = contornoViga(modelo, b);
  if (area2d(pts) < 0) pts = [...pts].reverse();
  const L = v2.dist(b.a, b.b);
  return { solid: prisma(pts, zb, zt), contorno: pts, pegada: pts, plan: [], L, z0: zb, z1: zt, volume: L * t.w * t.h };
}

// ---------- ambiente (zona): piso colorido na planta ----------
export function geometriaAmbiente(modelo, z) {
  if (!z.pts || z.pts.length < 3) return null;
  const e = modelo.nivel(z.level).elevation + 0.003;
  let pts = z.pts;
  if (area2d(pts) < 0) pts = [...pts].reverse();
  const mb = new MalhaBuilder();
  mb.polyPlano(pts.map((p) => [p[0], p[1], e]), [0, 0, 1]);
  const s = mb.finalizar(30);
  s.edges = new Float32Array(0); // sem arestas: o contorno é a parede
  const per = pts.reduce((acc, p, i) => acc + v2.dist(p, pts[(i + 1) % pts.length]), 0);
  return { solid: s, plan: [], pegada: pts, area: Math.abs(area2d(pts)), perimetro: per };
}

// ---------- tudo ----------
export function construirTudo(modelo) {
  const res = new Map();
  const porNivel = {};
  modelo.paredes().forEach((w) => (porNivel[w.level] ||= []).push(w));
  for (const lv of Object.keys(porNivel)) {
    const ps = porNivel[lv];
    const juntas = calcularJuntas(modelo, ps);
    for (const w of ps) {
      try { const g = geometriaParede(modelo, w, juntas.get(w.id)); if (g) res.set(w.id, g); } catch (e) { console.warn('parede', w.id, e); }
    }
  }
  modelo.elementos.filter((e) => e.cls === 'slab').forEach((s) => {
    try { const g = geometriaLaje(modelo, s); if (g) res.set(s.id, g); } catch (e) { console.warn('laje', s.id, e); }
  });
  modelo.elementos.filter((e) => e.cls === 'object').forEach((o) => {
    try { const g = geometriaObjeto(modelo, o); if (g) res.set(o.id, g); } catch (e) { console.warn('objeto', o.id, e); }
  });
  for (const [cls, fn] of [['column', geometriaPilar], ['beam', geometriaViga], ['zone', geometriaAmbiente], ['roof', geometriaCobertura], ['stair', geometriaEscada], ['railing', geometriaGuardaCorpo], ['curtain', geometriaCortina], ['pad', geometriaPlataforma], ['lote', geometriaLote], ['terrain', geometriaTerreno], ['skylight', geometriaClaraboia], ['nurbs', geometriaNurbs], ['param', geometriaParam], ['sweep', geometriaVarredura]]) {
    modelo.elementos.filter((e) => e.cls === cls).forEach((x) => {
      try { const g = fn(modelo, x); if (g) res.set(x.id, g); } catch (e) { console.warn(cls, x.id, e); }
    });
  }
  // depois do terreno: subdivisões seguem a superfície; o proposto mede corte e aterro contra o existente
  modelo.elementos.filter((e) => e.cls === 'subdiv').forEach((s) => { try { const g = geometriaSubdivisao(modelo, s, res.get(s.host)); if (g) res.set(s.id, g); } catch (e) { console.warn('subdiv', s.id, e); } });
  modelo.elementos.filter((e) => e.cls === 'terrain' && e.base && res.get(e.id) && res.get(e.base)).forEach((t) => {
    const gp = res.get(t.id), ge = res.get(t.base);
    try { gp.terraplenagem = corteAterro(gp.pegada, ge.zEm, gp.zEm, 0.5); } catch (e) { console.warn('terraplenagem', t.id, e); }
  });
  modelo.elementos.filter((e) => e.cls === 'mass').forEach((f) => {
    try { const g = geometriaForma(modelo, f); if (g) res.set(f.id, g); } catch (e) { console.warn('forma', f.id, e); }
  });
  modelo.elementos.filter((e) => e.cls === 'mesh').forEach((o) => {
    try { const g = geometriaMalha(modelo, o, dadosMalha(modelo.doc, o.mesh)); if (g) res.set(o.id, g); } catch (e) { console.warn('malha', o.id, e); }
  });
  return res;
}

// ---------- quantitativos ----------
export function quantitativos(modelo, geos) {
  const linhas = [];
  for (const e of modelo.elementos) {
    const g = geos.get(e.id);
    if (e.cls === 'wall' && g) {
      const vaos = g.aberturas.reduce((s, a) => s + (a.s1 - a.s0) * (a.z1 - a.z0), 0);
      const area = g.L * g.H - vaos;
      linhas.push({ id: e.id, cls: 'wall', tipo: modelo.tipoParede(e.type).name, nivel: modelo.nivel(e.level).name,
        comprimento: g.L, area, volume: area * g.t + (g.volumeRelevos || 0) });
    } else if (e.cls === 'slab' && g) {
      linhas.push({ id: e.id, cls: 'slab', tipo: modelo.tipoLaje(e.type).name, nivel: modelo.nivel(e.level).name, area: g.area, volume: g.area * g.t });
    } else if (e.cls === 'opening') {
      const m = modelo.medidasAbertura(e);
      const w = modelo.el(e.wall);
      linhas.push({ id: e.id, cls: 'opening', tipo: m.nome, nivel: w ? modelo.nivel(w.level).name : '', area: m.width * m.height, kind: m.kind });
    } else if (e.cls === 'object') {
      const t = modelo.tipoObjeto(e.type);
      linhas.push({ id: e.id, cls: 'object', tipo: t.name, nivel: modelo.nivel(e.level).name, cat: t.cat, un: 1 });
    } else if (e.cls === 'column' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'column', tipo: modelo.tipoPilar(e.type).name, nivel: modelo.nivel(e.level).name, volume: g.volume, altura: g.H }); }
    else if (e.cls === 'beam' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'beam', tipo: modelo.tipoViga(e.type).name, nivel: modelo.nivel(e.level).name, volume: g.volume, comprimento: g.L }); }
    else if (e.cls === 'zone' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'zone', tipo: e.name, numero: e.number, cat: e.cat, nivel: modelo.nivel(e.level).name, area: g.area, perimetro: g.perimetro }); }
    else if (e.cls === 'mass' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'mass', tipo: 'Forma', nivel: modelo.nivel(e.level).name, area: g.area, volume: g.volume || 0 }); }
    else if (e.cls === 'roof' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'roof', tipo: `Cobertura ${e.kind}`, nivel: modelo.nivel(e.level).name, area: g.area, areaProjecao: g.areaProjecao, volume: g.area * (e.thickness ?? 0.12) }); }
    else if (e.cls === 'stair' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'stair', tipo: `Escada ${e.kind}`, nivel: modelo.nivel(e.level).name, degraus: g.degraus, area: g.area, un: 1 }); }
    else if (e.cls === 'railing' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'railing', tipo: `Guarda-corpo (${e.kind})`, nivel: modelo.nivel(e.level).name, comprimento: g.L }); }
    else if (e.cls === 'curtain' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'curtain', tipo: modelo.tipoCortina(e.type).name, nivel: modelo.nivel(e.level).name, area: g.area, comprimento: g.L, paineis: g.paineis }); }
    else if (e.cls === 'terrain' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'terrain', tipo: 'Terreno', nivel: modelo.nivel(e.level).name, area: g.area, volume: g.volume }); }
    else if (e.cls === 'skylight' && geos.get(e.id)) linhas.push({ id: e.id, cls: 'skylight', tipo: `Claraboia ${e.w ?? 0.9} × ${e.d ?? 0.9}`, nivel: modelo.nivel(e.level).name, area: geos.get(e.id).area, un: 1 });
    else if (e.cls === 'pad' && geos.get(e.id)) { const g = geos.get(e.id), mv = geos.get(e.host)?.movimento?.[e.id]; linhas.push({ id: e.id, cls: 'pad', tipo: 'Plataforma', nivel: modelo.nivel(e.level).name, area: g.area, volume: g.volume, corte: mv?.corte, aterro: mv?.aterro }); }
    else if (e.cls === 'subdiv' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'subdiv', tipo: e.name || 'Subdivisão', nivel: modelo.nivel(e.level).name, area: g.area }); }
    else if (e.cls === 'lote' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'lote', tipo: e.name || 'Lote', nivel: modelo.nivel(e.level).name, area: g.area, comprimento: g.perimetro }); }
    else if (e.cls === 'sweep' && geos.get(e.id)) { const g = geos.get(e.id); linhas.push({ id: e.id, cls: 'sweep', tipo: PERFIS[e.kind]?.nome || 'Perfil', nivel: modelo.nivel(e.level).name, comprimento: g.L, volume: g.volume }); }
    else if (e.cls === 'nurbs' && geos.get(e.id)) linhas.push({ id: e.id, cls: 'nurbs', tipo: `Superfície ${e.forma}`, nivel: modelo.nivel(e.level).name, area: geos.get(e.id).area, volume: geos.get(e.id).volume });
    else if (e.cls === 'param' && geos.get(e.id)) linhas.push({ id: e.id, cls: 'param', tipo: e.name, nivel: modelo.nivel(e.level).name, un: geos.get(e.id).pecas });
    else if (e.cls === 'mesh') linhas.push({ id: e.id, cls: 'mesh', tipo: e.name, nivel: modelo.nivel(e.level).name, un: 1 });
  }
  return linhas;
}
