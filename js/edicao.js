// Operações de edição (chamadas dentro de modelo.operar): copiar, girar, espelhar, paralela (offset),
// estender, aparar e dividir. Funções puras sobre o documento, testadas em test/edicao.test.js.

import { v2 } from './math.js';
import { caminho } from './geom.js';
import { r4 } from './model.js';

const R2 = (p) => [r4(p[0]), r4(p[1])];

// aplica uma transformação de ponto a um elemento; ang (rad) para a rotação dos objetos; esp = espelhado
function transformar(el, f, ang = 0, esp = false) {
  if (el.cls === 'wall') {
    el.a = R2(f(el.a)); el.b = R2(f(el.b));
    if (esp) el.bulge = -(el.bulge || 0);
  } else if (el.cls === 'slab') el.pts = el.pts.map((p) => R2(f(p)));
  else if (el.cls === 'object' || el.cls === 'mesh') {
    el.p = R2(f(el.p));
    el.rot = norm360((esp ? -(el.rot || 0) : (el.rot || 0)) + (ang * 180) / Math.PI);
    if (esp) el.mirror = !el.mirror;
  }
}
const norm360 = (g) => Math.round((((g % 360) + 360) % 360) * 1000) / 1000;

// copia os elementos (as aberturas das paredes copiadas vão junto); devolve os ids novos
export function copiar(modelo, d, ids, f = (p) => p, ang = 0, esp = false) {
  const mapa = {};
  const lista = ids.map((id) => d.elements[id]).filter((e) => e && e.cls !== 'opening');
  for (const el of lista) {
    const pref = { wall: 'PAR', slab: 'LAJ', object: 'OBJ', mesh: 'MAL' }[el.cls];
    const novo = JSON.parse(JSON.stringify(el));
    novo.id = modelo.novoId(pref);
    transformar(novo, f, ang, esp);
    d.elements[novo.id] = novo;
    mapa[el.id] = novo.id;
  }
  for (const o of Object.values(d.elements)) {
    if (o.cls !== 'opening' || !mapa[o.wall]) continue;
    const n = JSON.parse(JSON.stringify(o));
    n.id = modelo.novoId(o.id.slice(0, 3));
    n.wall = mapa[o.wall];
    if (esp) n.flip = !n.flip;
    d.elements[n.id] = n;
  }
  return Object.values(mapa);
}

export function moverElementos(d, ids, dv) {
  const set = new Set(ids);
  for (const id of ids) {
    const el = d.elements[id];
    if (!el) continue;
    if (el.cls === 'opening') {
      if (set.has(el.wall)) continue;
      const w = d.elements[el.wall];
      el.s = Math.max(0, r4(el.s + v2.dot(dv, v2.norm(v2.sub(w.b, w.a)))));
    } else transformar(el, (p) => v2.add(p, dv));
  }
}

export const rotacao = (c, ang) => (p) => {
  const x = p[0] - c[0], y = p[1] - c[1], co = Math.cos(ang), si = Math.sin(ang);
  return [c[0] + x * co - y * si, c[1] + x * si + y * co];
};

export function girar(d, ids, c, ang) {
  const f = rotacao(c, ang);
  for (const id of ids) { const el = d.elements[id]; if (el && el.cls !== 'opening') transformar(el, f, ang); }
}

export const reflexao = (a, b) => (p) => {
  const u = v2.norm(v2.sub(b, a)), q = v2.sub(p, a), t = v2.dot(q, u);
  const proj = v2.add(a, v2.mul(u, t));
  return v2.sub(v2.mul(proj, 2), p);
};

export function espelhar(modelo, d, ids, a, b, manter = false) {
  const f = reflexao(a, b);
  const ang = 2 * Math.atan2(b[1] - a[1], b[0] - a[0]);
  if (manter) return copiar(modelo, d, ids, f, ang, true);
  for (const id of ids) {
    const el = d.elements[id];
    if (!el || el.cls === 'opening') continue;
    transformar(el, f, ang, true);
  }
  for (const o of Object.values(d.elements)) if (o.cls === 'opening' && ids.includes(o.wall)) o.flip = !o.flip;
  return ids;
}

// parede paralela a "dist" (+ à esquerda de a→b); arcos mantêm o centro (o raio muda)
export function paralela(modelo, d, id, dist) {
  const w = d.elements[id];
  const cm = caminho(w);
  const na = v2.perp(cm.T(0)), nb = v2.perp(cm.T(cm.L));
  const novo = JSON.parse(JSON.stringify(w));
  novo.id = modelo.novoId('PAR');
  novo.a = R2(v2.add(w.a, v2.mul(na, dist)));
  novo.b = R2(v2.add(w.b, v2.mul(nb, dist)));
  if (Math.abs(w.bulge || 0) > 1e-6) {
    const c0 = v2.dist(w.a, w.b), c1 = v2.dist(novo.a, novo.b);
    novo.bulge = r4((w.bulge || 0) * (c1 / c0));
  }
  d.elements[novo.id] = novo;
  return novo.id;
}

// interseção da reta da parede w com a parede alvo (as duas retas); devolve o ponto e o parâmetro em w
function cruzamento(w, alvo) {
  const d1 = v2.sub(w.b, w.a), d2 = v2.sub(alvo.b, alvo.a);
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(den) < 1e-9) return null;
  const q = v2.sub(alvo.a, w.a);
  const t = (q[0] * d2[1] - q[1] * d2[0]) / den; // em w (0..1 = dentro)
  const u = (q[0] * d1[1] - q[1] * d1[0]) / den; // no alvo
  return { p: v2.add(w.a, v2.mul(d1, t)), t, u };
}

const reta = (w) => Math.abs(w.bulge || 0) < 1e-6;

// leva a ponta (a ou b) da parede até a face/eixo da parede alvo; sem alvo, até a parede mais próxima à frente
export function estender(d, id, ponta, alvoId = null) {
  const w = d.elements[id];
  if (!reta(w)) return false;
  const outras = Object.values(d.elements).filter((o) => o.cls === 'wall' && o.id !== id && o.level === w.level && reta(o));
  let melhor = null;
  for (const o of alvoId ? outras.filter((x) => x.id === alvoId) : outras) {
    const c = cruzamento(w, o);
    if (!c) continue;
    if (!alvoId && (c.u < -1e-6 || c.u > 1 + 1e-6)) continue; // só paredes que de fato estão no caminho
    const alem = ponta === 'b' ? c.t - 1 : -c.t; // > 0: para fora da ponta
    if (!alvoId && alem <= 1e-6) continue;
    if (!melhor || Math.abs(alem) < Math.abs(melhor.alem)) melhor = { ...c, alem };
  }
  if (!melhor) return false;
  const antigo = w[ponta];
  const novo = R2(melhor.p);
  // as aberturas medem desde a ponta a: se a ponta a anda, elas acompanham
  if (ponta === 'a') {
    const dl = v2.dist(novo, w.b) - v2.dist(antigo, w.b);
    for (const o of Object.values(d.elements)) if (o.cls === 'opening' && o.wall === id) o.s = r4(o.s + dl);
  }
  w[ponta] = novo;
  return true;
}

// pontos (em metros desde a ponta a) onde as outras paredes cruzam esta
export function cortesNaParede(d, w) {
  const L = v2.dist(w.a, w.b);
  const ss = [];
  for (const o of Object.values(d.elements)) {
    if (o.cls !== 'wall' || o.id === w.id || o.level !== w.level || !reta(o)) continue;
    const c = cruzamento(w, o);
    if (!c || c.u < -1e-6 || c.u > 1 + 1e-6) continue;
    const s = c.t * L;
    if (s > 1e-4 && s < L - 1e-4) ss.push(s);
  }
  return ss.sort((a, b) => a - b);
}

// divide a parede no ponto s (m desde a ponta a); as aberturas ficam na parte em que estão
export function dividir(modelo, d, id, s) {
  const w = d.elements[id];
  if (!reta(w)) return null;
  const L = v2.dist(w.a, w.b);
  if (s <= 0.01 || s >= L - 0.01) return null;
  const p = R2(v2.add(w.a, v2.mul(v2.norm(v2.sub(w.b, w.a)), s)));
  const novo = JSON.parse(JSON.stringify(w));
  novo.id = modelo.novoId('PAR');
  novo.a = p;
  w.b = p;
  d.elements[novo.id] = novo;
  for (const o of Object.values(d.elements)) if (o.cls === 'opening' && o.wall === id && o.s > s) { o.wall = novo.id; o.s = r4(o.s - s); }
  return novo.id;
}

// apaga o trecho da parede entre os dois cruzamentos em volta do ponto clicado (como o Aparar do ArchiCAD)
export function aparar(modelo, d, id, sClique) {
  const w = d.elements[id];
  if (!reta(w)) return false;
  const L = v2.dist(w.a, w.b);
  const cs = cortesNaParede(d, w);
  if (!cs.length) return false;
  let lo = 0, hi = L;
  for (const s of cs) { if (s <= sClique) lo = s; else { hi = s; break; } }
  if (lo === 0 && hi === L) return false;
  const dir = v2.norm(v2.sub(w.b, w.a));
  const P = (s) => R2(v2.add(w.a, v2.mul(dir, s)));
  const fora = (o) => o.cls === 'opening' && o.wall === id && o.s > lo && o.s < hi;
  for (const o of Object.values(d.elements)) if (fora(o)) delete d.elements[o.id];
  if (lo === 0) { // tira o começo
    for (const o of Object.values(d.elements)) if (o.cls === 'opening' && o.wall === id) o.s = r4(o.s - hi);
    w.a = P(hi);
  } else if (hi === L) w.b = P(lo); // tira o fim
  else { // tira o meio: vira duas paredes
    const outra = dividir(modelo, d, id, hi);
    d.elements[id].b = P(lo);
    return outra;
  }
  return true;
}
