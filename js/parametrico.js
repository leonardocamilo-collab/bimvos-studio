// NÓS PARAMÉTRICOS (lado Grasshopper do Studio): um grafo de nós ligados por fios.
// Cada nó recebe valores (número, lista, pontos, quadros) e devolve valores; os nós de Componente
// geram a geometria. Um elemento "param" do modelo mostra o resultado vivo do grafo.
// Listas e números se combinam como no Grasshopper: o número vale para todos os itens.

import { MalhaBuilder, caminho } from './geom.js';
import { v2 } from './math.js';
import { superficie } from './nurbs.js';
import { NOS_MAIS } from './nosMais.js';
import { pontoDoModelo } from './pontosModelo.js';
import { paraB64 } from './importar.js';

const V = (x, k) => (Array.isArray(x) ? (x.length ? x[k % x.length] : 0) : x);
const N3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const soma = (...vs) => vs.reduce((s, x) => [s[0] + x[0], s[1] + x[1], s[2] + x[2]], [0, 0, 0]);
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// caixa num referencial local (centro c, eixos unitários u, v, n e meias medidas)
export function caixaLocal(mb, c, u, v, n, hu, hv, hn) {
  const P = (a, b, d) => soma(c, mul(u, a * hu), mul(v, b * hv), mul(n, d * hn));
  const k = [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1), P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)];
  for (const f of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) mb.poly(f.map((i) => k[i]));
}
const girar = (a, eixo, ang) => { // Rodrigues
  const c = Math.cos(ang), s = Math.sin(ang), d = a[0] * eixo[0] + a[1] * eixo[1] + a[2] * eixo[2], x = cruz(eixo, a);
  return [a[0] * c + x[0] * s + eixo[0] * d * (1 - c), a[1] * c + x[1] * s + eixo[1] * d * (1 - c), a[2] * c + x[2] * s + eixo[2] * d * (1 - c)];
};

// ---------- tipos de nó ----------
// entradas: [nome, rótulo, padrão]; params: [chave, rótulo, tipo, padrão, extra]; calc(ent, par, ctx) → { saída: valor }
export const TIPOS = {
  numero: { nome: 'Número', cat: 'Entrada', entradas: [], saidas: [['n', 'número']],
    params: [['valor', 'Valor', 'deslizar', 10], ['min', 'Mín.', 'num', 0], ['max', 'Máx.', 'num', 100], ['passo', 'Passo', 'num', 1]],
    calc: (e, p) => ({ n: +p.valor }) },
  ponto: { nome: 'Ponto', cat: 'Entrada', entradas: [], saidas: [['p', 'ponto']],
    params: [['x', 'x', 'num', 0], ['y', 'y', 'num', 0], ['z', 'z', 'num', 1.5], ['liga', 'Preso a', 'liga', '']],
    // a alça do ponto aparece no modelo (arraste com os encaixes); solta num ponto de um elemento, fica presa a ele e o segue
    calc: (e, p, ctx) => { const q = ctx?.modelo && pontoDoModelo(ctx.modelo, p.liga); return { p: q ? [q[0], q[1], +p.z] : [+p.x, +p.y, +p.z] }; } },
  parede: { nome: 'Parede', cat: 'Entrada', entradas: [], saidas: [['w', 'parede']], params: [['ref', 'Parede', 'parede', '']],
    calc: (e, p, ctx) => { const w = ctx.modelo.el(p.ref); return { w: w && w.cls === 'wall' ? w : null }; } },
  superficie: { nome: 'Superfície', cat: 'Entrada', entradas: [], saidas: [['s', 'superfície']], params: [['ref', 'NURBS', 'nurbs', '']],
    calc: (e, p, ctx) => { const s = ctx.modelo.el(p.ref); return { s: s && s.cls === 'nurbs' ? s : null }; } },
  serie: { nome: 'Série', cat: 'Lógica', entradas: [], saidas: [['l', 'lista']], params: [['inicio', 'Início', 'num', 0], ['passo', 'Passo', 'num', 1], ['n', 'Quantos', 'num', 10]],
    calc: (e, p) => ({ l: Array.from({ length: Math.max(0, Math.min(2000, Math.round(+p.n))) }, (_, k) => +p.inicio + k * +p.passo) }) },
  atrator: { nome: 'Atrator', cat: 'Lógica', entradas: [['q', 'quadros'], ['p', 'ponto']], saidas: [['t', '0 a 1']], params: [['raio', 'Raio (m)', 'num', 4]],
    calc: (e, p) => { const qs = e.q || [], a = e.p || [0, 0, 0], r = Math.max(0.01, +p.raio); return { t: qs.map((q) => Math.min(1, Math.hypot(q.c[0] - a[0], q.c[1] - a[1], q.c[2] - a[2]) / r)) }; } },
  seno: { nome: 'Onda (seno)', cat: 'Lógica', entradas: [['q', 'quadros']], saidas: [['t', '0 a 1']], params: [['ondas', 'Ondas', 'num', 2], ['fase', 'Fase', 'num', 0], ['vertical', 'Também na altura', 'sel', '0', [['0', 'não'], ['1', 'sim']]]],
    calc: (e, p) => ({ t: (e.q || []).map((q) => (Math.sin(2 * Math.PI * (+p.ondas * (q.s + (p.vertical === '1' ? q.t : 0)) + +p.fase)) + 1) / 2) }) },
  remapear: { nome: 'Remapear', cat: 'Lógica', entradas: [['t', 'valores'], ['a', 'mín.'], ['b', 'máx.']], saidas: [['r', 'valores']], params: [['min', 'Mín.', 'num', 0], ['max', 'Máx.', 'num', 1], ['inverter', 'Inverter', 'sel', '0', [['0', 'não'], ['1', 'sim']]]],
    calc: (e, p) => { const a = e.a ?? +p.min, b = e.b ?? +p.max, t = e.t ?? 0, f = (x) => { const y = p.inverter === '1' ? 1 - x : x; return a + y * (b - a); }; return { r: Array.isArray(t) ? t.map(f) : f(t) }; } },
  dividirParede: { nome: 'Dividir parede', cat: 'Geometria', entradas: [['w', 'parede'], ['nu', 'colunas'], ['nv', 'linhas']], saidas: [['q', 'quadros']],
    params: [['nu', 'Colunas', 'num', 12], ['nv', 'Linhas', 'num', 1], ['afast', 'Afastamento (m)', 'num', 0.3], ['lado', 'Face', 'sel', 'auto', [['auto', 'externa'], ['1', 'esquerda'], ['-1', 'direita']]], ['base', 'Começa em (m)', 'num', 0], ['topo', 'Altura (m)', 'num', 0]],
    calc: (e, p, ctx) => {
      const w = e.w;
      if (!w || Math.abs(w.bulge || 0) > 1e-4) return { q: [] };
      const cm = caminho(w), L = cm.L, u2 = cm.T(0);
      let lado = +p.lado || 1;
      if (p.lado === 'auto' || p.lado == null) { // a face externa: a que se afasta do centro das paredes do nível
        const ps = ctx.modelo.paredes(w.level).flatMap((x) => [x.a, x.b]), c = ps.reduce((acc, q) => [acc[0] + q[0] / ps.length, acc[1] + q[1] / ps.length], [0, 0]);
        lado = v2.dot(v2.sub(v2.lerp(w.a, w.b, 0.5), c), v2.perp(u2)) >= 0 ? 1 : -1;
      }
      const n2 = v2.mul(v2.perp(u2), lado);
      const t = ctx.modelo.tipoParede(w.type).thickness, z0 = ctx.modelo.nivel(w.level).elevation + (+p.base || 0);
      const H = +p.topo > 0 ? +p.topo : ctx.modelo.alturaParede(w) - (+p.base || 0);
      const nu = Math.max(1, Math.min(400, Math.round(e.nu ?? +p.nu))), nv = Math.max(1, Math.min(100, Math.round(e.nv ?? +p.nv)));
      const off = t / 2 + (+p.afast || 0), q = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const s = (i + 0.5) / nu, tt = (j + 0.5) / nv, c2 = v2.add(cm.P(s * L), v2.mul(n2, off));
        q.push({ c: [c2[0], c2[1], z0 + tt * H], u: [u2[0], u2[1], 0], v: [0, 0, 1], n: [n2[0], n2[1], 0], du: L / nu, dv: H / nv, s, t: tt, i, j });
      }
      return { q };
    } },
  dividirSuperficie: { nome: 'Dividir superfície', cat: 'Geometria', entradas: [['s', 'superfície'], ['nu', 'colunas'], ['nv', 'linhas']], saidas: [['q', 'quadros']],
    params: [['nu', 'Colunas', 'num', 10], ['nv', 'Linhas', 'num', 10], ['afast', 'Afastamento (m)', 'num', 0]],
    calc: (e, p, ctx) => {
      if (!e.s) return { q: [] };
      const { S, normal } = superficie(ctx.modelo, e.s), nu = Math.max(1, Math.min(200, Math.round(e.nu ?? +p.nu))), nv = Math.max(1, Math.min(200, Math.round(e.nv ?? +p.nv))), q = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const s = (i + 0.5) / nu, t = (j + 0.5) / nv, c = S(s, t), fr = normal(s, t);
        const a = S(i / nu, t), b = S((i + 1) / nu, t), cc = S(s, j / nv), dd = S(s, (j + 1) / nv);
        q.push({ c: soma(c, mul(fr.n, +p.afast || 0)), u: fr.du, v: fr.dv, n: fr.n, du: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), dv: Math.hypot(dd[0] - cc[0], dd[1] - cc[1], dd[2] - cc[2]), s, t, i, j });
      }
      return { q };
    } },
  brises: { nome: 'Brises', cat: 'Componente', entradas: [['q', 'quadros'], ['r', 'rotação (°)'], ['p', 'profundidade']], saidas: [['g', 'geometria']], gera: true,
    params: [['esp', 'Espessura (m)', 'num', 0.04], ['prof', 'Profundidade (m)', 'num', 0.3], ['rot', 'Rotação (°)', 'num', 0], ['sentido', 'Lâminas', 'sel', 'v', [['v', 'verticais'], ['h', 'horizontais']]], ['cor', 'Material', 'sel', 'M-MAD', [['M-MAD', 'madeira'], ['M-ALU', 'alumínio'], ['M-CON', 'concreto']]]],
    calc: (e, p) => {
      const mb = new MalhaBuilder(), qs = e.q || [];
      qs.forEach((q, k) => {
        const ang = ((e.r != null ? V(e.r, k) : +p.rot) * Math.PI) / 180, prof = e.p != null ? V(e.p, k) : +p.prof;
        const vert = p.sentido !== 'h', eixo = N3(vert ? q.v : q.u), lado = vert ? q.u : q.v, comp = vert ? q.dv : q.du;
        const nr = girar(q.n, eixo, ang), lr = girar(lado, eixo, ang);
        caixaLocal(mb, q.c, lr, eixo, nr, Math.max(0.005, +p.esp / 2), comp / 2 * 0.999, Math.max(0.01, prof / 2));
      });
      return { g: { malha: mb, n: qs.length, tipo: 'brise', material: p.cor } };
    } },
  paineis: { nome: 'Painéis perfurados', cat: 'Componente', entradas: [['q', 'quadros'], ['a', 'abertura (0 a 1)']], saidas: [['g', 'geometria']], gera: true,
    params: [['esp', 'Espessura (m)', 'num', 0.03], ['abertura', 'Abertura (0 a 1)', 'num', 0.5], ['junta', 'Junta (m)', 'num', 0.01], ['cor', 'Material', 'sel', 'M-ALU', [['M-ALU', 'alumínio'], ['M-MAD', 'madeira'], ['M-CON', 'concreto']]]],
    calc: (e, p) => {
      const mb = new MalhaBuilder(), qs = e.q || [];
      qs.forEach((q, k) => {
        const a = Math.max(0, Math.min(0.95, e.a != null ? V(e.a, k) : +p.abertura)), hu = q.du / 2 - +p.junta / 2, hv = q.dv / 2 - +p.junta / 2, hn = +p.esp / 2;
        if (hu <= 0 || hv <= 0) return;
        const iu = hu * Math.sqrt(a), iv = hv * Math.sqrt(a); // a = fração de área aberta
        if (a < 0.01) { caixaLocal(mb, q.c, q.u, q.v, q.n, hu, hv, hn); return; }
        const fu = (hu - iu) / 2, fv = (hv - iv) / 2;
        caixaLocal(mb, soma(q.c, mul(q.u, -(iu + fu))), q.u, q.v, q.n, fu, hv, hn);
        caixaLocal(mb, soma(q.c, mul(q.u, iu + fu)), q.u, q.v, q.n, fu, hv, hn);
        caixaLocal(mb, soma(q.c, mul(q.v, -(iv + fv))), q.u, q.v, q.n, iu, fv, hn);
        caixaLocal(mb, soma(q.c, mul(q.v, iv + fv)), q.u, q.v, q.n, iu, fv, hn);
      });
      return { g: { malha: mb, n: qs.length, tipo: 'painel', material: p.cor } };
    } },
};
Object.assign(TIPOS, NOS_MAIS);
export const CATEGORIAS = ['Entrada', 'Matemática', 'Listas', 'Lógica', 'Geometria', 'NURBS', 'Componente', 'BIM'];

export function novoNo(tipo, x = 0, y = 0, id) {
  const T = TIPOS[tipo];
  return { id: id || 'n' + Math.random().toString(36).slice(2, 8), tipo, x, y, p: Object.fromEntries(T.params.map(([k, , , pad]) => [k, pad])) };
}

// avalia o grafo: memoriza cada nó; os fios levam a saída de um nó à entrada de outro
export function avaliar(modelo, grafo, extra = {}) {
  const memo = new Map(), erros = {};
  const ctx = { modelo, ...extra };
  const calc = (id, pilha = new Set()) => {
    if (memo.has(id)) return memo.get(id);
    const no = grafo.nos.find((n) => n.id === id);
    if (!no || pilha.has(id)) return {};
    pilha.add(id);
    const T = TIPOS[no.tipo], e = {};
    for (const f of grafo.fios.filter((x) => x.para === id)) { const r = calc(f.de, pilha); e[f.ent] = r[f.sai]; }
    let out = {};
    try { out = T ? T.calc(e, no.p, ctx) : {}; } catch (err) { erros[id] = err.message; }
    memo.set(id, out);
    pilha.delete(id);
    return out;
  };
  for (const n of grafo.nos) calc(n.id);
  return { saidas: memo, erros };
}

// resumo de uma saída para mostrar no nó (como o painel do Grasshopper)
export function resumo(v) {
  if (v == null) return '—';
  if (typeof v === 'boolean') return v ? 'verdadeiro' : 'falso';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(2);
  if (v.malha && v.bim) return `${v.bim.length} ${v.tipo}`;
  if (v.controle) return `superfície ${v.controle.length} × ${v.controle[0].length}`;
  if (v.pts) return `curva · ${v.pts.length} pontos`;
  if (Array.isArray(v) && v[0]?.pts) return `${v.length} curvas`;
  if (Array.isArray(v) && Array.isArray(v[0]) && typeof v[0][0] === 'number') return `${v.length} pontos`;
  if (Array.isArray(v) && typeof v[0] === 'number' && v.length <= 4) return v.map((x) => (Number.isInteger(x) ? x : x.toFixed(2))).join(' · ');
  if (Array.isArray(v)) return v.length && v[0]?.c ? `${v.length} quadros` : `${v.length} valores`;
  if (v.malha) return `${v.n} peças`;
  if (v.cls === 'wall') return v.id;
  if (v.cls === 'nurbs') return v.id;
  if (Array.isArray(v) || v.length === 3) return `(${v.map((x) => x.toFixed(1)).join('; ')})`;
  return 'ok';
}

// geometria do elemento "param": a soma das malhas dos nós de Componente
export function geometriaParam(modelo, e) {
  const g = (modelo.doc.grafos || {})[e.grafo];
  if (!g) return null;
  const z0n = modelo.nivel(e.level).elevation;
  const { saidas } = avaliar(modelo, g, { alturaNivel: modelo.topoNivel(e.level) - z0n, nivel: e.level });
  const mb = new MalhaBuilder();
  let pecas = 0, tipo = null, material = null;
  for (const n of g.nos) {
    if (!TIPOS[n.tipo]?.gera) continue;
    if (e.previaBIM === false) continue; // já assado: os elementos de verdade estão no modelo (a prévia some, como no Grasshopper)
    const r = saidas.get(n.id)?.g;
    if (!r) continue;
    for (const k of ['pos', 'nor', 'faces']) { const de = r.malha[k] || [], para = mb[k]; for (let i = 0; i < de.length; i++) para.push(de[i]); } // sem spread: malhas grandes estouram a pilha
    pecas += r.n; tipo ||= r.tipo; material ||= r.material;
  }
  if (!mb.pos.length) return { solid: mb.finalizar(30), plan: [], pegada: [], pecas: 0, tipo, material, z0: 0, z1: 0 };
  const P = mb.pos;
  const plan = [];
  let z0 = Infinity, z1 = -Infinity;
  for (let i = 2; i < P.length; i += 3) { z0 = Math.min(z0, P[i]); z1 = Math.max(z1, P[i]); }
  const solid = mb.finalizar(30);
  // planta: as arestas que ficam na faixa da altura de corte não se veem; desenhamos a projeção das arestas de baixo
  const ed = solid.edges;
  for (let i = 0; i < ed.length; i += 6) if (Math.abs(ed[i + 2] - z0) < 1e-3 && Math.abs(ed[i + 5] - z0) < 1e-3) plan.push([[ed[i], ed[i + 1]], [ed[i + 3], ed[i + 4]]]);
  return { solid, plan, pegada: [], pecas, tipo, material, z0, z1 };
}

// definições prontas (como os exemplos do Grasshopper)
export function exemplo(nome, ref) {
  const n = (tipo, x, y, id, p = {}) => { const no = novoNo(tipo, x, y, id); Object.assign(no.p, p); return no; };
  const f = (de, sai, para, ent) => ({ de, sai, para, ent });
  if (nome === 'brisesAtrator') {
    return { nome: 'Brises com atrator', nos: [
      n('parede', 20, 40, 'w', { ref: ref.parede || '' }),
      n('numero', 20, 150, 'cols', { valor: 30, min: 4, max: 80, passo: 1 }),
      n('dividirParede', 250, 40, 'div', { nv: 1, afast: 0.35 }),
      n('ponto', 250, 260, 'pt', ref.ponto ? { x: ref.ponto[0], y: ref.ponto[1], z: ref.ponto[2] } : {}),
      n('atrator', 480, 140, 'atr', { raio: 4 }),
      n('remapear', 690, 140, 'rmp', { min: 0, max: 80, inverter: '1' }),
      n('brises', 900, 40, 'br', { prof: 0.3, esp: 0.04 }),
    ], fios: [f('w', 'w', 'div', 'w'), f('cols', 'n', 'div', 'nu'), f('div', 'q', 'atr', 'q'), f('pt', 'p', 'atr', 'p'), f('atr', 't', 'rmp', 't'), f('div', 'q', 'br', 'q'), f('rmp', 'r', 'br', 'r')] };
  }
  if (nome === 'paineisOnda') {
    return { nome: 'Painéis perfurados em onda', nos: [
      n('parede', 20, 40, 'w', { ref: ref.parede || '' }),
      n('dividirParede', 250, 40, 'div', { nu: 14, nv: 6, afast: 0.15 }),
      n('seno', 480, 140, 'sen', { ondas: 1.5, vertical: '1' }),
      n('remapear', 690, 140, 'rmp', { min: 0.1, max: 0.8 }),
      n('paineis', 900, 40, 'pn', {}),
    ], fios: [f('w', 'w', 'div', 'w'), f('div', 'q', 'sen', 'q'), f('sen', 't', 'rmp', 't'), f('div', 'q', 'pn', 'q'), f('rmp', 'r', 'pn', 'a')] };
  }
  if (nome === 'brisesSuperficie') {
    return { nome: 'Brises na superfície NURBS', nos: [
      n('superficie', 20, 40, 's', { ref: ref.nurbs || '' }),
      n('dividirSuperficie', 250, 40, 'div', { nu: 16, nv: 1, afast: 0.15 }),
      n('seno', 480, 140, 'sen', { ondas: 1 }),
      n('remapear', 690, 140, 'rmp', { min: 0.15, max: 0.6 }),
      n('brises', 900, 40, 'br', { sentido: 'v', esp: 0.05, cor: 'M-ALU' }),
    ], fios: [f('s', 's', 'div', 's'), f('div', 'q', 'sen', 'q'), f('sen', 't', 'rmp', 't'), f('div', 'q', 'br', 'q'), f('rmp', 'r', 'br', 'p')] };
  }
  if (nome === 'colunata') {
    return { nome: 'Colunata em arco', nos: [
      n('ponto', 20, 40, 'c', { x: ref.ponto?.[0] ?? 0, y: ref.ponto?.[1] ?? 0, z: 0 }),
      n('numero', 20, 170, 'r', { valor: 8, min: 2, max: 30, passo: 0.5 }),
      n('circulo', 260, 60, 'cir', { n: 9, a0: 0, arco: 180 }),
      n('bimPilares', 520, 40, 'pil', {}),
    ], fios: [f('c', 'p', 'cir', 'c'), f('r', 'n', 'cir', 'r'), f('cir', 'p', 'pil', 'p')] };
  }
  if (nome === 'torresAtrator') {
    return { nome: 'Torres com atrator', nos: [
      n('grade', 20, 40, 'gr', { nx: 6, ny: 5, dx: 9, dy: 9 }),
      n('ponto', 20, 230, 'at', { x: 20, y: 15, z: 0 }),
      n('atratorPontos', 260, 120, 'atr', { raio: 35 }),
      n('remapear', 480, 120, 'rmp', { min: 6, max: 60, inverter: '1' }),
      n('retangulos', 260, 300, 'ret', { w: 6, d: 6 }),
      n('bimMassas', 700, 120, 'mas', {}),
    ], fios: [f('gr', 'p', 'atr', 'p'), f('at', 'p', 'atr', 'a'), f('atr', 't', 'rmp', 't'), f('gr', 'p', 'ret', 'p'), f('ret', 'c', 'mas', 'c'), f('rmp', 'r', 'mas', 'h')] };
  }
  if (nome === 'muroOnda') {
    return { nome: 'Muro em onda', nos: [
      n('senoide', 20, 40, 'sen', { L: 24, A: 1.2, ondas: 2, n: 25 }),
      n('polilinha', 280, 40, 'pl', {}),
      n('bimParedes', 520, 40, 'par', { h: 2.2 }),
    ], fios: [f('sen', 'p', 'pl', 'p'), f('pl', 'c', 'par', 'c')] };
  }
  if (nome === 'pergolado') {
    return { nome: 'Pergolado (pilares, vigas em expressão)', nos: [
      n('grade', 20, 40, 'gr', { nx: 4, ny: 3, dx: 3.5, dy: 3 }),
      n('bimPilares', 300, 40, 'pil', { h: 2.6 }),
      n('intervalo', 20, 230, 'int', { a: 0, b: 10.5, n: 24 }),
      n('numero', 260, 380, 'y3', { valor: 3, min: 0, max: 10, passo: 0.5 }),
      n('expressao', 260, 230, 'ex', { f: '2.8 + 0.25*sin(x/2)' }),
      n('pontosXYZ', 500, 260, 'xyz', {}),
      n('caixas', 720, 230, 'cx', { w: 0.08, d: 7, h: 0.2, cor: 'M-MAD' }),
    ], fios: [f('gr', 'p', 'pil', 'p'), f('int', 'l', 'xyz', 'x'), f('ex', 'r', 'xyz', 'z'), f('int', 'l', 'ex', 'x'), f('y3', 'n', 'xyz', 'y'), f('xyz', 'p', 'cx', 'p')] };
  }
  if (nome === 'cascaPontos') {
    return { nome: 'Superfície por pontos de controle', nos: [
      n('pontosControle', 20, 40, 'pa', { pts: '0, 0, 3; 4, 0, 5; 8, 0, 5.5; 12, 0, 3' }),
      n('pontosControle', 20, 260, 'pb', { pts: '0, 8, 3; 4, 8, 2; 8, 8, 2.5; 12, 8, 4' }),
      n('curvaNurbs', 280, 40, 'ca', { grau: 3, n: 30 }),
      n('curvaNurbs', 280, 260, 'cb', { grau: 3, n: 30 }),
      n('juntar', 520, 150, 'jt', {}),
      n('loft', 740, 120, 'lf', { tipo: 'reto', m: 20, res: 24, esp: 0.08, cor: 'M-MAD' }),
    ], fios: [f('pa', 'p', 'ca', 'p'), f('pb', 'p', 'cb', 'p'), f('ca', 'c', 'jt', 'a'), f('cb', 'c', 'jt', 'b'), f('jt', 'l', 'lf', 'c')] };
  }
  if (nome === 'torreLoft') {
    return { nome: 'Torre torcida (loft NURBS)', nos: [
      n('ponto', 20, 40, 'c', { x: ref.ponto?.[0] ?? 0, y: ref.ponto?.[1] ?? 0, z: 0 }),
      n('circulo', 240, 40, 'cir', { r: 6, n: 16 }),
      n('curvaAltura', 470, 40, 'cop', { dz: 4, n: 7, esc: 0.92, giro: 10 }),
      n('loft', 720, 40, 'lf', { tipo: 'suave', m: 16, res: 32, esp: 0.08, cor: 'M-VID' }),
    ], fios: [f('c', 'p', 'cir', 'c'), f('cir', 'c', 'cop', 'c'), f('cop', 'c', 'lf', 'c')] };
  }
  if (nome === 'cascaLoft') {
    return { nome: 'Cobertura em casca (curva NURBS + loft)', nos: [
      n('intervalo', 20, 40, 'x', { a: 0, b: 20, n: 5 }),
      n('expressao', 20, 220, 'z', { f: '3 + 2.5*sin(PI*x/20)' }),
      n('pontosXYZ', 250, 60, 'xyz', {}),
      n('curvaNurbs', 470, 60, 'cn', { grau: 3, n: 40 }),
      n('curvaAltura', 690, 60, 'cop', { dz: 0, dy: 4, n: 3 }),
      n('loft', 920, 60, 'lf', { tipo: 'suave', m: 20, res: 30, esp: 0.1, cor: 'M-CON' }),
      n('dividirSuperficie', 1150, 60, 'div', { nu: 10, nv: 6, afast: 0.12 }),
    ], fios: [f('x', 'l', 'xyz', 'x'), f('x', 'l', 'z', 'x'), f('z', 'r', 'xyz', 'z'), f('xyz', 'p', 'cn', 'p'), f('cn', 'c', 'cop', 'c'), f('cop', 'c', 'lf', 'c'), f('lf', 's', 'div', 's')] };
  }
  return { nome: 'Definição vazia', nos: [], fios: [] };
}
export const EXEMPLOS = [['colunata', 'Colunata em arco (pilares)'], ['torresAtrator', 'Torres com atrator (massas)'], ['muroOnda', 'Muro em onda (paredes)'], ['pergolado', 'Pergolado com ripas em onda'], ['brisesAtrator', 'Brises com atrator (parede)'], ['paineisOnda', 'Painéis perfurados em onda (parede)'], ['brisesSuperficie', 'Brises na superfície NURBS'], ['cascaPontos', 'Superfície por pontos de controle (arraste as alças)'], ['torreLoft', 'Torre torcida (loft NURBS)'], ['cascaLoft', 'Cobertura em casca (curva NURBS + loft)']];


// peças soltas de uma malha (triângulos que se tocam pelos vértices = uma peça), para assar brise a brise
export function separarPecas(pos) {
  const nt = pos.length / 9, pai = Int32Array.from({ length: nt }, (_, i) => i), dono = new Map();
  const raiz = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const o = t * 9 + k * 3, ch = `${Math.round(pos[o] * 1e4)},${Math.round(pos[o + 1] * 1e4)},${Math.round(pos[o + 2] * 1e4)}`;
    if (dono.has(ch)) { const a = raiz(dono.get(ch)), b = raiz(t); if (a !== b) pai[a] = b; } else dono.set(ch, t);
  }
  const grupos = new Map();
  for (let t = 0; t < nt; t++) { const r = raiz(t); if (!grupos.has(r)) grupos.set(r, []); const G = grupos.get(r); for (let k = 0; k < 9; k++) G.push(pos[t * 9 + k]); }
  return [...grupos.values()];
}
const IFC_COMPONENTE = { brise: 'IFCSHADINGDEVICE', painel: 'IFCPLATE', caixas: 'IFCMEMBER', 'superfícies': 'IFCBUILDINGELEMENTPROXY' };
const NOME_PECA = { brise: 'Brise', painel: 'Painel', caixas: 'Peça' };

// ASSAR (bake): os nós BIM viram elementos do modelo, no nível do elemento paramétrico.
// Cada elemento guarda de onde veio (assado: { param, no }); assar de novo apaga os anteriores e cria os novos.
export function assar(modelo, d, elId) {
  const e = d.elements[elId], g = (d.grafos || {})[e?.grafo];
  if (!g) return { criados: 0, apagados: 0 };
  let apagados = 0;
  for (const [id, x] of Object.entries(d.elements)) if (x.assado?.param === elId) { if (x.cls === 'mesh' && d.meshes) delete d.meshes[x.mesh]; delete d.elements[id]; apagados++; }
  const z0 = modelo.nivel(e.level).elevation, { saidas } = avaliar(modelo, g, { alturaNivel: modelo.topoNivel(e.level) - z0, nivel: e.level });
  const ids = [], props = (no) => ({ level: e.level });
  for (const n of g.nos) {
    if (!TIPOS[n.tipo]?.bim) continue;
    for (const b of saidas.get(n.id)?.g?.bim || []) {
      let id = null;
      if (b.cls === 'column') id = modelo.criarPilar(d, b.p, { ...props(n), type: b.type, rot: b.rot, height: b.height });
      else if (b.cls === 'wall') id = modelo.criarParede(d, b.a, b.b, { ...props(n), type: b.type, height: b.height });
      else if (b.cls === 'slab') id = modelo.criarLaje(d, b.pts, { ...props(n), type: b.type, offset: b.offset });
      else if (b.cls === 'mass') id = modelo.criarForma(d, b.pts, { ...props(n), z: b.z - z0, h: b.h });
      else if (b.cls === 'object') id = modelo.criarObjeto(d, b.type, b.p, { ...props(n), rot: b.rot, z: b.z - z0 });
      else if (b.cls === 'nurbs') { // superfície do loft: vira um elemento NURBS com a rede de controle 3D
        const xs = b.controle.flat(), mn = [Math.min(...xs.map((q) => q[0])), Math.min(...xs.map((q) => q[1]))], mx = [Math.max(...xs.map((q) => q[0])), Math.max(...xs.map((q) => q[1]))];
        id = modelo.criarNurbs(d, mn, Math.max(0.01, mx[0] - mn[0]), Math.max(0.01, mx[1] - mn[1]), { ...props(n), espessura: b.espessura, material: b.material, forma: 'livre' });
        Object.assign(d.elements[id], { controle: b.controle, grauU: b.grauU, nu: b.controle.length, nv: b.controle[0].length, resolucao: 32 });
      }
      if (id) { d.elements[id].assado = { param: elId, no: n.id }; ids.push(id); }
    }
  }
  // componentes (brises, painéis, caixas…): cada peça solta vira um elemento de malha, com a classe IFC do componente
  for (const n of g.nos) {
    const T = TIPOS[n.tipo];
    if (!T?.gera || T.bim) continue;
    const r = saidas.get(n.id)?.g; if (!r?.malha?.pos?.length) continue;
    const pecas = separarPecas(r.malha.pos), muitas = pecas.length > 400, grupos = muitas ? [r.malha.pos] : pecas;
    const mt = modelo.material(r.material), ifc = IFC_COMPONENTE[r.tipo] || 'IFCBUILDINGELEMENTPROXY';
    grupos.forEach((P, k) => {
      let cx = 0, cy = 0; const nv = P.length / 3; for (let i = 0; i < P.length; i += 3) { cx += P[i]; cy += P[i + 1]; } cx /= nv; cy /= nv;
      const pos = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { pos[i] = P[i] - cx; pos[i + 1] = P[i + 1] - cy; pos[i + 2] = P[i + 2] - z0; }
      const idx = Uint32Array.from({ length: nv }, (_, i) => i), chave = 'M' + d.seq++;
      d.meshes ||= {}; d.meshes[chave] = { pos: paraB64(pos), idx: paraB64(idx), n: nv / 3 };
      const id = modelo.novoId('MAL');
      d.elements[id] = { id, cls: 'mesh', level: e.level, mesh: chave, p: [Math.round(cx * 1e4) / 1e4, Math.round(cy * 1e4) / 1e4], rot: 0, z: 0, mirror: false, color: mt?.color || '#b98a5e', opacity: 1,
        layer: e.layer, name: `${NOME_PECA[r.tipo] || T.nome} ${muitas ? '' : k + 1}`.trim(), def: `${g.nome || 'Paramétrico'} · ${T.nome}`, material: r.material, ifc, origem: 'assado', assado: { param: elId, no: n.id }, props: {} };
      ids.push(id);
    });
  }
  if (d.meshes) { const usadas = new Set(Object.values(d.elements).filter((x) => x.cls === 'mesh').map((x) => x.mesh)); for (const k of Object.keys(d.meshes)) if (!usadas.has(k) && /^M\d+$/.test(k) && Object.values(d.elements).every((x) => x.mesh !== k)) { /* malha importada sem elemento: fica (pode ser de um grupo) */ } void usadas; }
  e.previaBIM = false;
  return { criados: ids.length, apagados, ids };
}
