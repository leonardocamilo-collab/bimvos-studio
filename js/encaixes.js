// PONTOS DE ENCAIXE (os "pontos especiais" e o cursor inteligente do ArchiCAD; as inferências do SketchUp):
// além das pontas e do meio das paredes, os cantos das faces, o meio de qualquer aresta, a interseção de
// eixos e arestas, a perpendicular a partir do ponto base, o centro dos arcos e pilares, o ponto na aresta
// e, no 3D, os vértices e o meio das arestas das malhas (topo da parede, quina da laje, cumeeira).
// O cursor muda de forma conforme o encaixe (vértice, aresta, meio, interseção, perpendicular, centro).
import { v2 } from './math.js';
import { caminho } from './geom.js';

// prioridades: vértice e interseção > centro, meio, perpendicular > na aresta
export const PRIO = { ponta: 3, intersecao: 3, centro: 2, meio: 2, perp: 2, aresta: 1, naParede: 1 };
export const NOMES = { ponta: 'Ponta', intersecao: 'Interseção', centro: 'Centro', meio: 'Meio', perp: 'Perpendicular', aresta: 'Na aresta', naParede: 'Na parede', vertice: 'Vértice' };

// segmentos de encaixe do nível (planta): eixos e faces das paredes, bordas de lajes, formas, coberturas,
// plataformas, vigas e pilares; arcos amostrados (com o centro). Em cache pela versão do modelo.
const cacheSeg = new Map();
export function segmentosDoNivel(modelo, geos, nivel) {
  const k = `${modelo.versao}|${nivel}`;
  if (cacheSeg.has(k)) return cacheSeg.get(k);
  cacheSeg.clear();
  const segs = [], centros = [], cantos = [];
  const anel = (pts, id, nome) => { if (!pts || pts.length < 2) return; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (v2.dist(a, b) > 1e-3) segs.push({ a, b, id, nome }); } };
  for (const e of modelo.elementos) {
    if (e.level !== nivel || !modelo.visivel(e)) continue;
    const g = geos.get(e.id);
    if (e.cls === 'wall') {
      const cm = caminho(e);
      if (cm.arco) { const n = 16; let ant = cm.P(0); for (let i = 1; i <= n; i++) { const q = cm.P((cm.L * i) / n); segs.push({ a: ant, b: q, id: e.id, nome: 'eixo da parede', arco: true }); ant = q; } centros.push({ p: cm.C, nome: 'Centro do arco' }); }
      else segs.push({ a: e.a, b: e.b, id: e.id, nome: 'eixo da parede', eixo: true });
      if (g?.contorno) { anel(g.contorno, e.id, 'face da parede'); for (const q of g.contorno) cantos.push({ p: q, nome: 'Canto da parede' }); }
    } else if (e.cls === 'column') { if (g?.contorno) { anel(g.contorno, e.id, 'face do pilar'); for (const q of g.contorno) cantos.push({ p: q, nome: 'Canto do pilar' }); } centros.push({ p: e.p, nome: 'Centro do pilar' }); }
    else if (e.cls === 'beam') segs.push({ a: e.a, b: e.b, id: e.id, nome: 'eixo da viga' });
    else if (['slab', 'mass', 'roof', 'pad', 'zone'].includes(e.cls) && e.pts) anel(e.pts, e.id, { slab: 'borda da laje', mass: 'borda da forma', roof: 'beiral', pad: 'borda do platô', zone: 'limite do ambiente' }[e.cls]);
    else if (e.cls === 'curtain') segs.push({ a: e.a, b: e.b, id: e.id, nome: 'cortina' });
  }
  // interseções (entre segmentos de elementos diferentes, ou eixo × face): no meio dos segmentos, não nas pontas
  const inter = [];
  const N = Math.min(segs.length, 1500);
  for (let i = 0; i < N; i++) {
    const s = segs[i], d = v2.sub(s.b, s.a);
    for (let j = i + 1; j < N; j++) {
      const t = segs[j]; if (t.id === s.id && !(s.eixo || t.eixo)) continue;
      const e2 = v2.sub(t.b, t.a), den = v2.cross(d, e2); if (Math.abs(den) < 1e-9) continue;
      const w = v2.sub(t.a, s.a), u = v2.cross(w, e2) / den, v = v2.cross(w, d) / den;
      if (u < -1e-6 || u > 1 + 1e-6 || v < -1e-6 || v > 1 + 1e-6) continue;
      const nasPontas = (u < 1e-4 || u > 1 - 1e-4) && (v < 1e-4 || v > 1 - 1e-4); if (nasPontas) continue;
      inter.push({ p: v2.add(s.a, v2.mul(d, u)), nome: `${s.nome} × ${t.nome}` });
    }
  }
  const r = { segs, centros, cantos, inter };
  cacheSeg.set(k, r);
  return r;
}

// pontos 3D das malhas (vértices e meio das arestas), para encaixar no ar no 3D. Em cache pela versão.
let cache3 = { k: null, v: null, m: null };
export function pontos3D(modelo, geos) {
  if (cache3.k === modelo.versao) return cache3;
  const vs = new Map(), ms = [];
  const chave = (x, y, z) => `${Math.round(x * 200)},${Math.round(y * 200)},${Math.round(z * 200)}`;
  let n = 0;
  for (const e of modelo.elementos) {
    if (!modelo.visivel(e) || e.cls === 'param' || e.cls === 'zone' || e.cls === 'terrain') continue;
    const ed = geos.get(e.id)?.solid?.edges; if (!ed) continue;
    for (let i = 0; i + 5 < ed.length && n < 60000; i += 6, n++) {
      for (const o of [0, 3]) { const c = chave(ed[i + o], ed[i + o + 1], ed[i + o + 2]); if (!vs.has(c)) vs.set(c, [ed[i + o], ed[i + o + 1], ed[i + o + 2]]); }
      const L = Math.hypot(ed[i + 3] - ed[i], ed[i + 4] - ed[i + 1], ed[i + 5] - ed[i + 2]);
      if (L > 0.15) ms.push([(ed[i] + ed[i + 3]) / 2, (ed[i + 1] + ed[i + 4]) / 2, (ed[i + 2] + ed[i + 5]) / 2]);
    }
  }
  cache3 = { k: modelo.versao, v: [...vs.values()], m: ms };
  return cache3;
}

// ---------- cursor inteligente (como o do ArchiCAD): a forma diz o que está debaixo do mouse ----------
// mira fina com o ponto quente em (7, 7) e, ao lado, o sinal do encaixe
const SINAL = {
  ponta: '<path d="M21 13v7M21 20l-6 4M21 20l6 4"/>', // "Mercedes": vértice
  vertice: '<path d="M21 13v7M21 20l-6 4M21 20l6 4"/>',
  aresta: '<path d="M15 19l4 4 8-9"/>', // ✓ na aresta
  naParede: '<path d="M15 19l4 4 8-9" stroke-width="2.6"/>', // ✓ grosso: no elemento
  meio: '<path d="M21 13l6 10H15z"/>', // triângulo: meio
  intersecao: '<path d="M15 14l12 10M27 14L15 24"/>', // X: interseção
  perp: '<path d="M15 24h12M21 24V13"/><path d="M21 21h3v3" stroke-width="1.2"/>', // ⊥
  centro: '<circle cx="21" cy="19" r="5.5"/><circle cx="21" cy="19" r="1" fill="#1b1a1a"/>',
  guia: '<path d="M15 19h12" stroke-dasharray="2 2"/><path d="M21 13v12" stroke-dasharray="2 2"/>',
  eixo: '<path d="M15 24L27 14M27 14h-5M27 14v5"/>',
};
const cacheCursor = new Map();
export function cursorDoEncaixe(tipo, cor = '#1b1a1a') {
  const k = `${tipo}|${cor}`;
  if (cacheCursor.has(k)) return cacheCursor.get(k);
  const s = SINAL[tipo];
  const mira = '<path d="M7 1v12M1 7h12"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round">`
    + `<g stroke="#fff" stroke-width="3.4">${mira}${s || ''}</g><g stroke="${cor}" stroke-width="1.5">${mira}${s || ''}</g></svg>`;
  const c = `url("data:image/svg+xml,${encodeURIComponent(svg)}") 7 7, crosshair`;
  cacheCursor.set(k, c);
  return c;
}

// a Seta: com um ✓ quando está sobre um elemento (clicar seleciona)
let setas = null;
export function cursorSeta(sobre) {
  if (!setas) {
    const seta = '<path d="M3 2v17l4.5-4.2 3 6.6 2.6-1.2-3-6.4H16z"/>', ck = '<path d="M17 22l3.2 3.2L28 17"/>';
    const mk = (extra) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" stroke-linejoin="round" stroke-linecap="round"><g fill="#1b1a1a" stroke="#fff" stroke-width="1.4">${seta}</g>${extra ? `<g fill="none" stroke="#fff" stroke-width="4.4">${ck}</g><g fill="none" stroke="#1b1a1a" stroke-width="2.4">${ck}</g>` : ''}</svg>`)}") 3 2, default`;
    setas = [mk(false), mk(true)];
  }
  return setas[sobre ? 1 : 0];
}

// marca do encaixe na vista (no lugar da cruz): quadrado no vértice, triângulo no meio, X na interseção…
export function marcaDoEncaixe(tipo, p, z, k) {
  const P = (x, y) => [p[0] + x * k, p[1] + y * k, z + 0.01], L = (pts, fechar = true) => { const out = []; for (let i = 0; i + 1 < pts.length; i++) out.push([pts[i], pts[i + 1]]); if (fechar) out.push([pts[pts.length - 1], pts[0]]); return out; };
  if (tipo === 'ponta' || tipo === 'vertice') return L([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)]);
  if (tipo === 'meio') return L([P(-1.1, -0.8), P(1.1, -0.8), P(0, 1.1)]);
  if (tipo === 'intersecao') return [[P(-1.1, -1.1), P(1.1, 1.1)], [P(-1.1, 1.1), P(1.1, -1.1)]];
  if (tipo === 'perp') return [[P(-1.2, -1), P(1.2, -1)], [P(0, -1), P(0, 1.2)], [P(0, -0.4), P(0.6, -0.4)], [P(0.6, -0.4), P(0.6, -1)]];
  if (tipo === 'centro') { const out = []; for (let i = 0; i < 16; i++) { const a0 = (i / 16) * 2 * Math.PI, a1 = ((i + 1) / 16) * 2 * Math.PI; out.push([P(Math.cos(a0), Math.sin(a0)), P(Math.cos(a1), Math.sin(a1))]); } return [...out, [P(-0.3, 0), P(0.3, 0)], [P(0, -0.3), P(0, 0.3)]]; }
  if (tipo === 'aresta' || tipo === 'naParede') return L([P(0, -1.1), P(1.1, 0), P(0, 1.1), P(-1.1, 0)]);
  return [[P(-1, 0), P(1, 0)], [P(0, -1), P(0, 1)]];
}
export const COR_ENCAIXE = { ponta: [0.1, 0.55, 0.15, 1], vertice: [0.1, 0.55, 0.15, 1], intersecao: [0.75, 0.1, 0.55, 1], meio: [0.1, 0.45, 0.85, 1], perp: [0.85, 0.45, 0.05, 1], centro: [0.45, 0.25, 0.8, 1], aresta: [0.85, 0.35, 0.1, 1], naParede: [0.85, 0.35, 0.1, 1] };

export { pontoDoModelo } from './pontosModelo.js';
