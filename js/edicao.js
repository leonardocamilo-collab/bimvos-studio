// Operações de edição (chamadas dentro de modelo.operar): copiar, girar, espelhar, paralela (offset),
// estender, aparar e dividir. Funções puras sobre o documento, testadas em test/edicao.test.js.

import { v2 } from './math.js';
import { caminho } from './geom.js';
import { r4 } from './model.js';
import { aoMover, aoGirar } from './grupos.js';

const R2 = (p) => [r4(p[0]), r4(p[1])];

// aplica uma transformação de ponto a um elemento; ang (rad) para a rotação dos objetos; esp = espelhado
export function transformar(el, f, ang = 0, esp = false) {
  if (el.cls === 'wall') {
    el.a = R2(f(el.a)); el.b = R2(f(el.b));
    if (esp) el.bulge = -(el.bulge || 0);
  } else if (el.cls === 'slab' || el.cls === 'mass' || el.cls === 'zone' || el.cls === 'pad' || el.cls === 'subdiv' || el.cls === 'lote') el.pts = el.pts.map((p) => R2(f(p)));
  else if (el.cls === 'beam' || el.cls === 'section') { el.a = R2(f(el.a)); el.b = R2(f(el.b)); }
  else if (el.cls === 'dim') { el.a = R2(f(el.a)); el.b = R2(f(el.b)); el.refA = null; el.refB = null; if (esp) el.off = -el.off; }
  else if (el.cls === 'column') { el.p = R2(f(el.p)); el.rot = norm360((esp ? -(el.rot || 0) : (el.rot || 0)) + (ang * 180) / Math.PI); }
  else if (el.cls === 'roof' || el.cls === 'railing') el.pts = el.pts.map((p) => R2(f(p)));
  else if (el.cls === 'terrain') { el.pts = el.pts.map((p) => [...R2(f(p)), p[2]]); el.pontos = (el.pontos || []).map((p) => [...R2(f(p)), p[2]]); }
  else if (el.cls === 'sweep') { el.caminho = el.caminho.map((p) => R2(f(p))); if (esp) el.caminho.reverse(); }
  else if (el.cls === 'grid') el.eixos = el.eixos.map((x) => ({ ...x, a: R2(f(x.a)), b: R2(f(x.b)) }));
  else if (el.cls === 'curtain' || el.cls === 'guia') { el.a = R2(f(el.a)); el.b = R2(f(el.b)); }
  else if (el.cls === 'nurbs') { el.p = R2(f(el.p)); el.rot = norm360((esp ? -(el.rot || 0) : (el.rot || 0)) + (ang * 180) / Math.PI); }
  else if (el.cls === 'skylight') { el.p = R2(f(el.p)); el.rot = norm360((esp ? -(el.rot || 0) : (el.rot || 0)) + (ang * 180) / Math.PI); }
  else if (el.cls === 'anot') { for (const k of ['p', 'q', 'a', 'b']) if (el[k]) el[k] = R2(f(el[k])); if (el.kind === 'texto') el.rot = norm360((el.rot || 0) + (ang * 180) / Math.PI); }
  else if (el.cls === 'stair') {
    const o = f([0, 0]), d = v2.norm(v2.sub(f(el.dir), o));
    el.a = R2(f(el.a)); el.dir = R2(d);
    if (esp) el.vira = el.vira === -1 ? 1 : -1;
  }
  else if (el.cls === 'object' || el.cls === 'mesh') {
    el.p = R2(f(el.p));
    el.rot = norm360((esp ? -(el.rot || 0) : (el.rot || 0)) + (ang * 180) / Math.PI);
    if (esp) el.mirror = !el.mirror;
  }
}
const norm360 = (g) => Math.round((((g % 360) + 360) % 360) * 1000) / 1000;

const PREFIXOS = { wall: 'PAR', slab: 'LAJ', object: 'OBJ', mesh: 'MAL', mass: 'FOR', column: 'PIL', beam: 'VIG', zone: 'AMB', section: 'COR', dim: 'COT', roof: 'COB', stair: 'ESC', railing: 'GCO', curtain: 'PCT', terrain: 'TER', anot: 'ANO', skylight: 'CLA', guia: 'GUI', grid: 'GRE', sweep: 'SIG', nurbs: 'NUR', param: 'PRM', pad: 'PLT', subdiv: 'SUB', lote: 'LOT' };
export const prefixoDe = (el) => PREFIXOS[el.cls] || String(el.id).slice(0, 3);

// copia os elementos (as aberturas das paredes copiadas vão junto); devolve os ids novos.
// Grupos copiados viram grupos novos; componente copiado vira outra instância da mesma definição.
export function copiar(modelo, d, ids, f = (p) => p, ang = 0, esp = false) {
  const mapa = {}, mapaG = {};
  const lista = ids.map((id) => d.elements[id]).filter((e) => e && e.cls !== 'opening');
  for (const el of lista) {
    const novo = JSON.parse(JSON.stringify(el));
    novo.id = modelo.novoId(prefixoDe(el));
    transformar(novo, f, ang, esp);
    if (el.grupo && d.grupos?.[el.grupo]) {
      if (!mapaG[el.grupo]) {
        const g = d.grupos[el.grupo], pre = g.def ? 'CMP' : 'GRP';
        let n = Object.keys(d.grupos).length + 1; while (d.grupos[`${pre}-${n}`]) n++;
        const ng = { ...JSON.parse(JSON.stringify(g)), id: `${pre}-${n}` };
        if (ng.tf) { ng.tf.p = R2(f(g.tf.p)); ng.tf.rot = norm360((g.tf.rot || 0) + (ang * 180) / Math.PI); }
        if (esp && ng.def) { delete ng.def; delete ng.tf; ng.tipo = 'grupo'; ng.nome += ' (espelhado)'; } // espelhado não é a mesma definição
        d.grupos[ng.id] = ng; mapaG[el.grupo] = ng.id;
      }
      novo.grupo = mapaG[el.grupo];
    }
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
  aoMover(d, ids, dv);
}

export const rotacao = (c, ang) => (p) => {
  const x = p[0] - c[0], y = p[1] - c[1], co = Math.cos(ang), si = Math.sin(ang);
  return [c[0] + x * co - y * si, c[1] + x * si + y * co];
};

export function girar(d, ids, c, ang) {
  const f = rotacao(c, ang);
  for (const id of ids) { const el = d.elements[id]; if (el && el.cls !== 'opening') transformar(el, f, ang); }
  aoGirar(d, ids, c, ang);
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
  // componente espelhado deixa de ser a mesma definição: vira grupo
  for (const g of Object.values(d.grupos || {})) if (g.def && ids.some((id) => d.elements[id]?.grupo === g.id)) { delete g.def; delete g.tf; g.tipo = 'grupo'; g.nome += ' (espelhado)'; }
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

// ---------------- Forma → Elemento ----------------

// tipo de parede/laje com a espessura mais próxima; se nenhum chega a 1 cm, cria um tipo novo
export function tipoPorEspessura(d, lista, esp, rotulo, prefixo) {
  let melhor = null;
  for (const t of d[lista]) if (!melhor || Math.abs(t.thickness - esp) < Math.abs(melhor.thickness - esp)) melhor = t;
  if (melhor && Math.abs(melhor.thickness - esp) <= 0.01) return melhor.id;
  const cm = Math.round(esp * 100);
  const id = `${prefixo}-${cm}`;
  if (!d[lista].some((t) => t.id === id)) {
    const base = { id, name: `${rotulo} ${cm} cm`, thickness: r4(esp), color: lista === 'wallTypes' ? '#eceae4' : '#dcdad4' };
    if (lista === 'wallTypes') base.layers = [['Bloco cerâmico 14', r4(esp)]];
    d[lista].push(base);
  }
  return id;
}

// forma → laje com o mesmo contorno; espessura = altura da forma (mín. 5 cm), topo no alto da forma
export function formaEmLaje(modelo, d, id) {
  const f = d.elements[id];
  const h = Math.abs(f.h || 0), esp = Math.max(0.05, Math.min(h || 0.12, 0.6));
  const topo = (f.z || 0) + Math.max(0, f.h || 0);
  const nova = modelo.criarLaje(d, f.pts, { level: f.level, offset: r4(topo), type: tipoPorEspessura(d, 'slabTypes', esp, 'Laje', 'LJ') });
  delete d.elements[id];
  return [nova];
}

// forma → paredes nos lados do contorno, com o eixo recuado para dentro (a face de fora fica no contorno)
export function formaEmParedes(modelo, d, id, tipo) {
  const f = d.elements[id];
  const t = modelo.tipoParede(tipo || d.wallTypes[0].id);
  let pts = f.pts;
  let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) pts = [...pts].reverse(); // anti-horário: o "dentro" fica à esquerda
  const off = t.thickness / 2, n = pts.length;
  const lin = pts.map((a, i) => { const b = pts[(i + 1) % n]; const u = v2.norm(v2.sub(b, a)), nn = v2.perp(u); return { p: v2.add(a, v2.mul(nn, off)), u }; });
  const cantos = lin.map((l, i) => {
    const k = lin[(i - 1 + n) % n];
    const den = k.u[0] * l.u[1] - k.u[1] * l.u[0];
    if (Math.abs(den) < 1e-9) return l.p;
    const q = v2.sub(l.p, k.p), s = (q[0] * l.u[1] - q[1] * l.u[0]) / den;
    return v2.add(k.p, v2.mul(k.u, s));
  });
  const h = Math.abs(f.h || 0) > 0.05 ? r4(Math.abs(f.h)) : null;
  const ids = cantos.map((a, i) => modelo.criarParede(d, a, cantos[(i + 1) % n], { level: f.level, type: t.id, height: h }));
  delete d.elements[id];
  return ids;
}

// fecho convexo (cadeia monótona) e o retângulo de menor área que o contém
export function fechoConvexo(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-12) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 1e-12) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
export function retanguloMinimo(pts) {
  const h = fechoConvexo(pts);
  let melhor = null;
  for (let i = 0; i < h.length; i++) {
    const u = v2.norm(v2.sub(h[(i + 1) % h.length], h[i]));
    if (!isFinite(u[0])) continue;
    const n = v2.perp(u);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const q of h) { const a = v2.dot(q, u), b = v2.dot(q, n); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const ar = (a1 - a0) * (b1 - b0);
    if (!melhor || ar < melhor.area - 1e-9) melhor = { area: ar, u, n, a0, a1, b0, b1 };
  }
  if (!melhor) return null;
  const { u, n, a0, a1, b0, b1 } = melhor;
  const P = (a, b) => v2.add(v2.mul(u, a), v2.mul(n, b));
  const comp = a1 - a0, larg = b1 - b0;
  // eixo ao longo do lado maior
  return comp >= larg
    ? { comp, larg, a: P(a0, (b0 + b1) / 2), b: P(a1, (b0 + b1) / 2), cantos: [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)], hull: h }
    : { comp: larg, larg: comp, a: P((a0 + a1) / 2, b0), b: P((a0 + a1) / 2, b1), cantos: [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)], hull: h };
}

// reconhece uma peça (importada do SketchUp ou forma) pela geometria: parede, laje ou forma
export function classificar(pos, zNivel) {
  const pts = [];
  let zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i < pos.length; i += 3) { pts.push([pos[i], pos[i + 1]]); zmin = Math.min(zmin, pos[i + 2]); zmax = Math.max(zmax, pos[i + 2]); }
  const r = retanguloMinimo(pts);
  if (!r) return null;
  const alt = zmax - zmin;
  const base = { ...r, zmin: zmin - zNivel, zmax: zmax - zNivel, alt };
  if (r.larg <= 0.6 && alt >= 1.0 && r.comp >= r.larg * 2) return { tipo: 'parede', ...base };
  if (alt <= 0.5 && r.larg >= alt * 3 && r.comp >= alt * 3) return { tipo: 'laje', ...base };
  return { tipo: 'forma', ...base };
}

// aplica o reconhecimento: troca a peça pelo elemento BIM
export function reconhecer(modelo, d, id, pos) {
  const el = d.elements[id];
  const zN = modelo.nivel(el.level).elevation;
  const c = classificar(pos, zN);
  if (!c) return null;
  const R = (p) => [r4(p[0]), r4(p[1])];
  let novo;
  if (c.tipo === 'parede') {
    const tipo = tipoPorEspessura(d, 'wallTypes', c.larg, 'Parede', 'PAR');
    novo = modelo.criarParede(d, R(c.a), R(c.b), { level: el.level, type: tipo, height: r4(c.zmax) });
  } else if (c.tipo === 'laje') {
    const tipo = tipoPorEspessura(d, 'slabTypes', Math.max(0.03, c.alt), 'Laje', 'LJ');
    novo = modelo.criarLaje(d, c.cantos.map(R), { level: el.level, type: tipo, offset: r4(c.zmax) });
  } else {
    novo = modelo.criarForma(d, c.hull.map(R), { level: el.level, z: r4(c.zmin), h: r4(c.alt), color: el.color });
  }
  const nome = el.name;
  delete d.elements[id];
  if (nome && d.elements[novo]) d.elements[novo].name = nome;
  return { id: novo, tipo: c.tipo, medidas: c };
}

// escala (como a Escala do SketchUp): os pontos se afastam da base pelo fator; formas também crescem na altura.
// Espessuras e seções vêm dos tipos e não mudam.
export function escalar(d, ids, base, k) {
  const f = (p) => [base[0] + (p[0] - base[0]) * k, base[1] + (p[1] - base[1]) * k];
  for (const id of ids) {
    const el = d.elements[id];
    if (!el || el.cls === 'opening') continue;
    transformar(el, f);
    if (el.cls === 'mass') { el.h = r4((el.h || 0) * k); el.z = r4((el.z || 0) * k); }
    if (el.cls === 'wall') el.bulge = r4((el.bulge || 0) * k);
    if (el.cls === 'skylight') { el.w = r4(el.w * k); el.d = r4(el.d * k); }
  }
  // portas e janelas acompanham a parede escalada pela posição
  for (const o of Object.values(d.elements)) if (o.cls === 'opening' && ids.includes(o.wall)) o.s = r4(o.s * k);
}

// mover na vertical (eixo azul, como no SketchUp): só o que tem altura própria sobe ou desce.
// Paredes, pilares, ambientes e escadas ficam presos ao nível (para subir, troque o nível deles).
const CAMPO_Z = { wall: 'base', column: 'base', object: 'z', mass: 'z', pad: 'z', slab: 'offset', beam: 'offset', roof: 'offset', sweep: 'z', nurbs: 'z', param: 'z', skylight: 'z' };
export function moverVertical(d, ids, dz) {
  let n = 0;
  for (const id of ids) {
    const el = d.elements[id], k = el && CAMPO_Z[el.cls];
    if (!k) continue;
    el[k] = r4((el[k] || 0) + dz); n++;
  }
  return n;
}
