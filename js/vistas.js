// Vistas e cotas: cortes, fachadas automáticas (pelo norte verdadeiro), cotas presas ao modelo.

import { v2 } from './math.js';
import { caminho } from './geom.js';

const r4 = (v) => Math.round(v * 10000) / 10000;

// corte: linha a→b; olha-se para a direita da linha (as setas do símbolo apontam para lá)
export function camCorte(sec) {
  const u = v2.norm(v2.sub(sec.b, sec.a));
  return { o: sec.a, n: [u[1], -u[0]], cortar: sec.kind !== 'fachada' };
}

// quatro fachadas, a 1,5 m da caixa do modelo, nomeadas pelo norte verdadeiro
export function fachadasAuto(caixa, northAngle = 0) {
  if (!caixa) return [];
  const [mn, mx] = caixa, f = 1.5;
  const x0 = mn[0] - f, x1 = mx[0] + f, y0 = mn[1] - f, y1 = mx[1] + f;
  // direção de onde se olha a fachada → ponto cardeal da fachada (a fachada "Norte" é a face voltada para o norte)
  const na = (northAngle * Math.PI) / 180, norte = [-Math.sin(na), Math.cos(na)];
  const nome = (face) => {
    const ang = Math.atan2(face[0] * norte[1] - face[1] * norte[0], face[0] * norte[0] + face[1] * norte[1]) * 180 / Math.PI;
    const k = ((Math.round(ang / 45) % 8) + 8) % 8;
    return ['Norte', 'Nordeste', 'Leste', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste'][k];
  };
  // linhas desenhadas de modo que se olhe para dentro do modelo
  const defs = [
    { a: [x1, y0], b: [x0, y0], face: [0, -1] }, // de baixo, olhando para +y
    { a: [x1, y1], b: [x1, y0], face: [1, 0] },  // da direita, olhando para −x
    { a: [x0, y1], b: [x1, y1], face: [0, 1] },  // de cima, olhando para −y
    { a: [x0, y0], b: [x0, y1], face: [-1, 0] }, // da esquerda, olhando para +x
  ];
  return defs.map((d, i) => ({ id: 'FAC-' + i, cls: 'section', kind: 'fachada', a: d.a, b: d.b, name: `Fachada ${nome(d.face)}`, auto: true }));
}

// ponto de uma referência de cota: ponta de parede, centro de pilar, borda de abertura
export function pontoRef(modelo, ref) {
  if (!ref) return null;
  const el = modelo.el(ref.id);
  if (!el) return null;
  if (el.cls === 'wall' && (ref.k === 'a' || ref.k === 'b')) return el[ref.k];
  if (el.cls === 'column' && ref.k === 'p') return el.p;
  if (el.cls === 'opening' && (ref.k === 's0' || ref.k === 's1')) {
    const w = modelo.el(el.wall);
    if (!w) return null;
    const md = modelo.medidasAbertura(el), cm = caminho(w);
    return cm.P(el.s + (ref.k === 's0' ? -md.width / 2 : md.width / 2));
  }
  return null;
}

// as duas pontas da cota, já seguindo o modelo
export function resolverCota(modelo, c) {
  return [pontoRef(modelo, c.refA) || c.a, pontoRef(modelo, c.refB) || c.b];
}

// desenho da cota: linha, chamadas (extensões) e traços a 45°; o texto vai no meio
// k: tamanho dos traços e da folga do texto em relação à planta 1:50 (no detalhe 1:5, k = 0,1)
export function desenhoCota(pa, pb, off, k = 1) {
  const d = v2.dist(pa, pb);
  if (d < 1e-6) return null;
  const u = v2.norm(v2.sub(pb, pa)), n = v2.perp(u);
  const A = v2.add(pa, v2.mul(n, off)), B = v2.add(pb, v2.mul(n, off));
  const ex = 0.12 * k * Math.sign(off || 1), t = 0.08 * k;
  const segs = [[A, B]];
  for (const [p, q] of [[pa, A], [pb, B]]) {
    const g = v2.dist(p, q) > 0.1 * k ? v2.add(p, v2.mul(n, 0.06 * k * Math.sign(off || 1))) : p; // pequena folga do elemento
    segs.push([g, v2.add(q, v2.mul(n, ex))]);
  }
  const kt = v2.mul(v2.norm(v2.add(u, n)), t);
  for (const q of [A, B]) segs.push([v2.sub(q, kt), v2.add(q, kt)]);
  let ang = Math.atan2(u[1], u[0]);
  if (ang > Math.PI / 2 + 1e-6) ang -= Math.PI; else if (ang <= -Math.PI / 2 + 1e-6) ang += Math.PI; // texto sempre legível
  return { segs, texto: v2.add(v2.lerp(A, B, 0.5), v2.mul(n, 0.1 * k * Math.sign(off || 1))), ang, valor: d };
}

// cadeia de cotas de uma parede: pontas e bordas das aberturas, do lado de fora (off)
export function cotarParede(modelo, d, wid, off = -0.8) {
  const w = d.elements[wid];
  if (!w || Math.abs(w.bulge || 0) > 1e-6) return [];
  const refs = [{ id: wid, k: 'a', s: 0 }];
  for (const o of Object.values(d.elements)) {
    if (o.cls !== 'opening' || o.wall !== wid) continue;
    const md = modelo.medidasAbertura(o);
    refs.push({ id: o.id, k: 's0', s: o.s - md.width / 2 }, { id: o.id, k: 's1', s: o.s + md.width / 2 });
  }
  const L = v2.dist(w.a, w.b);
  refs.push({ id: wid, k: 'b', s: L });
  refs.sort((x, y) => x.s - y.s);
  const ids = [];
  const nova = (ra, rb, o) => {
    const id = modelo.novoId('COT');
    const pa = pontoRef(modelo, ra) || w.a, pb = pontoRef(modelo, rb) || w.b;
    d.elements[id] = { id, cls: 'dim', level: w.level, a: [r4(pa[0]), r4(pa[1])], b: [r4(pb[0]), r4(pb[1])], off: o,
      refA: { id: ra.id, k: ra.k }, refB: { id: rb.id, k: rb.k }, layer: 'L-COT' };
    ids.push(id);
  };
  for (let i = 0; i + 1 < refs.length; i++) if (refs[i + 1].s - refs[i].s > 0.005) nova(refs[i], refs[i + 1], off);
  if (refs.length > 2) nova(refs[0], refs[refs.length - 1], off + Math.sign(off) * 0.45); // total, mais afastada
  return ids;
}
