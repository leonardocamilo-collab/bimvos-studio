// ANOTAÇÕES DA PLANTA (seção Documentação da caixa, como no ArchiCAD):
// cota de nível, texto, etiqueta (lê a informação do elemento), cota radial e cota de ângulo.
// desenhoAnotacao devolve linhas (para a tela e o PDF) e textos com posição, ângulo e tamanho.

import { v2, fmt } from './math.js';
import { caminho } from './geom.js';
import { CLASSES } from './model.js';

const sinal = (v) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v))}`;

// cota de nível: topo da laje sob o ponto (ou o nível)
export function cotaNoPonto(modelo, geos, nivelId, p) {
  let z = null;
  for (const e of modelo.elementos) {
    if (e.cls !== 'slab' || e.level !== nivelId || !modelo.visivel(e) || !dentro(p, e.pts)) continue;
    const zt = modelo.nivel(nivelId).elevation + (e.offset || 0); // topo da laje
    z = z == null ? zt : Math.max(z, zt);
  }
  return z ?? modelo.nivel(nivelId).elevation;
}
function dentro(p, pol) {
  let c = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const a = pol[i], b = pol[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

// o que a etiqueta escreve, pela classe do elemento
export function textoEtiqueta(modelo, geos, el) {
  if (!el) return '(elemento apagado)';
  const g = geos.get(el.id);
  switch (el.cls) {
    case 'wall': { const t = modelo.tipoParede(el.type); return `${t.name}`; }
    case 'slab': { const t = modelo.tipoLaje(el.type); return `${t.name} · ${fmt(g?.area || 0)} m²`; }
    case 'opening': { const md = modelo.medidasAbertura(el); return `${el.type} · ${fmt(md.width)} × ${fmt(md.height)}${md.kind === 'window' ? ` · peitoril ${fmt(md.sill)}` : ''}`; }
    case 'object': return modelo.tipoObjeto(el.type).name;
    case 'column': return modelo.tipoPilar(el.type).name;
    case 'beam': return modelo.tipoViga(el.type).name;
    case 'zone': return `${el.number} · ${el.name} · ${fmt(g?.area || 0)} m²`;
    case 'roof': return `Cobertura ${fmt(el.slope ?? 30, 0)} % · ${modelo.material(el.material)?.name || ''}`;
    case 'stair': return g ? `Escada · ${g.degraus} × ${fmt(g.espelho * 100, 1)} / ${fmt(g.piso * 100, 1)} cm` : 'Escada';
    case 'railing': return `Guarda-corpo ${el.kind} · h ${fmt(el.height ?? 1.1)}`;
    case 'curtain': return modelo.tipoCortina(el.type).name;
    case 'terrain': return `Terreno · ${fmt(g?.area || 0)} m²`;
    default: return CLASSES[el.cls]?.nome || el.cls;
  }
}

// ponto de apoio da etiqueta no elemento
export function pontoDoElemento(modelo, geos, el) {
  if (!el) return null;
  if (el.cls === 'wall') { const c = caminho(el); return c.P(c.L / 2); }
  if (el.cls === 'opening') { const w = modelo.el(el.wall); if (w) { const c = caminho(w); return c.P(Math.min(c.L, Math.max(0, el.s))); } }
  if (el.p) return el.p;
  if (el.a && el.b) return v2.lerp(el.a, el.b, 0.5);
  const pg = geos.get(el.id)?.pegada || el.pts;
  if (pg?.length) { const s = pg.reduce((acc, q) => [acc[0] + q[0], acc[1] + q[1]], [0, 0]); return [s[0] / pg.length, s[1] / pg.length]; }
  return null;
}

export function desenhoAnotacao(modelo, geos, e) {
  const segs = [], textos = [];
  const T = (p, txt, ang = 0, tam = 0.25, alinha = 'centro') => textos.push({ p, txt, ang, tam, alinha });
  if (e.kind === 'nivel' && e.p) {
    const z = e.z ?? cotaNoPonto(modelo, geos, e.level, e.p), r = 0.18, p = e.p;
    // símbolo: círculo com dois quadrantes (marca de nível em planta)
    for (let i = 0; i < 24; i++) { const a0 = (i / 24) * 2 * Math.PI, a1 = ((i + 1) / 24) * 2 * Math.PI; segs.push([[p[0] + r * Math.cos(a0), p[1] + r * Math.sin(a0)], [p[0] + r * Math.cos(a1), p[1] + r * Math.sin(a1)]]); }
    segs.push([[p[0] - r, p[1]], [p[0] + r, p[1]]], [[p[0], p[1] - r], [p[0], p[1] + r]]);
    for (let k = 1; k <= 5; k++) { const t = (k / 6) * r; segs.push([[p[0] + t, p[1]], [p[0] + t, p[1] + Math.sqrt(r * r - t * t)]], [[p[0] - t, p[1]], [p[0] - t, p[1] - Math.sqrt(r * r - t * t)]]); }
    segs.push([[p[0] + r, p[1]], [p[0] + r + 0.9, p[1]]]);
    T([p[0] + r + 0.45, p[1] + 0.17], sinal(z), 0, e.tam || 0.22);
    return { segs, textos, z };
  }
  if (e.kind === 'texto' && e.p) { T(e.p, e.txt || 'Texto', (e.rot || 0) * Math.PI / 180, e.tam || 0.25, 'esquerda'); return { segs, textos }; }
  if (e.kind === 'etiqueta') {
    const el = modelo.el(e.ref), a = pontoDoElemento(modelo, geos, el) || e.p, q = e.q || v2.add(a, [1.2, 0.8]);
    const txt = e.txt || textoEtiqueta(modelo, geos, el);
    const L = Math.max(1, txt.length * (e.tam || 0.2) * 0.55), dir = q[0] >= a[0] ? 1 : -1;
    segs.push([a, q], [q, [q[0] + dir * L, q[1]]]);
    const s = 0.06; segs.push([[a[0] - s, a[1] - s], [a[0] + s, a[1] + s]], [[a[0] - s, a[1] + s], [a[0] + s, a[1] - s]]);
    T([q[0] + dir * L / 2, q[1] + 0.14], txt, 0, e.tam || 0.2);
    return { segs, textos, ancora: a };
  }
  if (e.kind === 'raio') {
    const w = modelo.el(e.ref);
    if (!w) return { segs, textos };
    const c = caminho(w);
    if (!c.arco) { T(e.p || w.a, 'parede reta', 0, 0.2); return { segs, textos }; }
    const m = c.P(c.L / 2);
    segs.push([c.C, m]);
    const u = v2.norm(v2.sub(m, c.C)), n = v2.perp(u), ponta = (k) => v2.add(m, v2.add(v2.mul(u, -0.22), v2.mul(n, 0.07 * k)));
    segs.push([ponta(1), m], [ponta(-1), m]);
    const mid = v2.lerp(c.C, m, 0.55);
    let ang = Math.atan2(u[1], u[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
    T(v2.add(mid, v2.mul(v2.perp([Math.cos(ang), Math.sin(ang)]), 0.16)), `R ${fmt(c.R)}`, ang, e.tam || 0.22);
    return { segs, textos, R: c.R };
  }
  if (e.kind === 'angulo' && e.p && e.a && e.b) {
    const c = e.p, ua = v2.norm(v2.sub(e.a, c)), ub = v2.norm(v2.sub(e.b, c));
    let a0 = Math.atan2(ua[1], ua[0]), a1 = Math.atan2(ub[1], ub[0]);
    let d = a1 - a0; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
    const r = Math.min(v2.dist(c, e.a), v2.dist(c, e.b)) * 0.6;
    segs.push([c, e.a], [c, e.b]);
    const n = 24;
    for (let i = 0; i < n; i++) { const t0 = a0 + (d * i) / n, t1 = a0 + (d * (i + 1)) / n; segs.push([[c[0] + r * Math.cos(t0), c[1] + r * Math.sin(t0)], [c[0] + r * Math.cos(t1), c[1] + r * Math.sin(t1)]]); }
    const tm = a0 + d / 2;
    T([c[0] + (r + 0.3) * Math.cos(tm), c[1] + (r + 0.3) * Math.sin(tm)], `${fmt(Math.abs(d) * 180 / Math.PI, 1)}°`, 0, e.tam || 0.22);
    return { segs, textos, graus: Math.abs(d) * 180 / Math.PI };
  }
  return { segs, textos };
}
