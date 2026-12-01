// DOCUMENTAÇÃO AUTOMÁTICA: o que um projeto legal precisa e o modelo já sabe.
//  - cotarPlanta: correntes de cotas externas nas quatro fachadas (vãos e paredes, e a total)
//  - ambientesAutomaticos: acha os ambientes fechados por paredes e dá nome pelo que há dentro
// Funções puras sobre o documento (dentro de modelo.operar); o que é automático leva auto: true e é refeito.

import { v2 } from './math.js';
import { detectarAmbiente, areaConstruida, areaPoligono, pontoRotulo } from './ambientes.js';
import { dentroPoligono, CAMADA_PADRAO, r4 } from './model.js';
import { pontoRef } from './vistas.js';

const DIST = [0.9, 1.45]; // afastamento das correntes (parcial e total), em m

// ---------- cotas externas ----------
export function cotarPlanta(modelo, geos, d, nivelId) {
  // apaga as cotas automáticas anteriores do nível
  for (const e of Object.values(d.elements)) if (e.cls === 'dim' && e.auto && e.level === nivelId) delete d.elements[e.id];
  const paredes = modelo.paredes(nivelId).filter((w) => Math.abs(w.bulge || 0) < 1e-6 && geos.get(w.id)?.contorno);
  if (!paredes.length) return [];
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  for (const w of paredes) for (const q of geos.get(w.id).contorno) { mn = [Math.min(mn[0], q[0]), Math.min(mn[1], q[1])]; mx = [Math.max(mx[0], q[0]), Math.max(mx[1], q[1])]; }
  const tol = 0.06, ids = [];
  // lados: eixo ao longo (0 = x, 1 = y), cota da face, sinal para fora
  const lados = [
    { ax: 0, face: mn[1], fora: -1 }, // sul
    { ax: 0, face: mx[1], fora: 1 },  // norte
    { ax: 1, face: mn[0], fora: -1 }, // oeste
    { ax: 1, face: mx[0], fora: 1 },  // leste
  ];
  for (const L of lados) {
    const o = 1 - L.ax; // coordenada perpendicular
    const daFace = paredes.filter((w) => { const c = geos.get(w.id).contorno; const ext = L.fora < 0 ? Math.min(...c.map((q) => q[o])) : Math.max(...c.map((q) => q[o])); return Math.abs(ext - L.face) < tol && Math.abs(w.a[o] - w.b[o]) < 0.01; });
    if (!daFace.length) continue;
    const marcas = new Set();
    for (const w of daFace) {
      const c = geos.get(w.id).contorno;
      marcas.add(r4(Math.min(...c.map((q) => q[L.ax])))); marcas.add(r4(Math.max(...c.map((q) => q[L.ax]))));
      for (const ab of Object.values(d.elements)) {
        if (ab.cls !== 'opening' || ab.wall !== w.id) continue;
        for (const k of ['s0', 's1']) { const q = pontoRef(modelo, { id: ab.id, k }); if (q) marcas.add(r4(q[L.ax])); }
      }
    }
    // paredes internas que chegam na fachada: as duas faces delas entram na corrente
    for (const w of paredes) {
      if (daFace.includes(w) || Math.abs(w.a[L.ax] - w.b[L.ax]) > 0.01) continue;
      const toca = [w.a, w.b].some((q) => Math.abs(q[o] - L.face) < 0.3);
      if (!toca) continue;
      const c = geos.get(w.id).contorno;
      marcas.add(r4(Math.min(...c.map((q) => q[L.ax])))); marcas.add(r4(Math.max(...c.map((q) => q[L.ax]))));
    }
    marcas.add(r4(L.ax === 0 ? mn[0] : mn[1])); marcas.add(r4(L.ax === 0 ? mx[0] : mx[1]));
    const xs = [...marcas].sort((a, b) => a - b).filter((x, i, arr) => i === 0 || x - arr[i - 1] > 0.04);
    const P = (x) => (L.ax === 0 ? [x, L.face] : [L.face, x]);
    // a→b no sentido crescente; o lado de fora é à direita (−) no sul e no leste, à esquerda (+) no norte e no oeste
    const sinal = L.ax === 0 ? (L.fora < 0 ? -1 : 1) : (L.fora < 0 ? 1 : -1);
    const nova = (x0, x1, dist) => {
      const id = modelo.novoId('COT');
      d.elements[id] = { id, cls: 'dim', level: nivelId, a: P(x0), b: P(x1), off: r4(sinal * dist), refA: null, refB: null, auto: true, layer: CAMADA_PADRAO.dim };
      ids.push(id);
    };
    if (xs.length > 2) for (let i = 0; i + 1 < xs.length; i++) nova(xs[i], xs[i + 1], DIST[0]);
    nova(xs[0], xs[xs.length - 1], xs.length > 2 ? DIST[1] : DIST[0]);
  }
  return ids;
}

// ---------- ambientes automáticos ----------
const PELO_OBJETO = [
  [['OB-BACIA', 'OB-BOX', 'OB-LAV'], 'Banheiro', 'molhado'],
  [['OB-FOG', 'OB-GEL', 'OB-BANC'], 'Cozinha', 'servico'],
  [['OB-TANQ', 'OB-MLAV'], 'Área de serviço', 'servico'],
  [['OB-CAMA-C', 'OB-CAMA-S', 'OB-ROUP'], 'Dormitório', 'intimo'],
  [['OB-SOFA3', 'OB-POLT', 'OB-RACK'], 'Estar', 'social'],
  [['OB-MESA6', 'OB-MESA4', 'OB-CAD'], 'Jantar', 'social'],
  [['OB-MESAT'], 'Escritório', 'intimo'],
];
const centro = (o, geos) => { const pg = geos?.get(o.id)?.pegada; if (!pg?.length) return o.p; return [pg.reduce((s, q) => s + q[0], 0) / pg.length, pg.reduce((s, q) => s + q[1], 0) / pg.length]; };
export function nomePeloConteudo(modelo, pts, nivelId, geos) {
  const dentro = modelo.elementos.filter((e) => e.cls === 'object' && e.level === nivelId && dentroPoligono(centro(e, geos), pts)).map((e) => e.type);
  const achados = PELO_OBJETO.filter(([tipos]) => tipos.some((t) => dentro.includes(t)));
  if (!achados.length) return Math.abs(areaPoligono(pts)) < 6 ? ['Circulação', 'circulacao'] : ['Ambiente', 'social'];
  const estar = achados.find((a) => a[1] === 'Estar'), jantar = achados.find((a) => a[1] === 'Jantar'), coz = achados.find((a) => a[1] === 'Cozinha');
  if (coz && (estar || jantar)) return ['Cozinha integrada', 'social'];
  if (estar && jantar) return ['Estar e jantar', 'social'];
  return [achados[0][1], achados[0][2]];
}

export function obstaculosDoNivel(modelo, geos, nivelId) {
  return modelo.elementos.filter((e) => e.level === nivelId && modelo.visivel(e) && (e.cls === 'wall' || e.cls === 'column') && geos.get(e.id)?.contorno).map((e) => geos.get(e.id).contorno);
}

export function ambientesAutomaticos(modelo, geos, d, nivelId, obstaculos = obstaculosDoNivel(modelo, geos, nivelId)) {
  const obs = obstaculos;
  if (!obs.length) return [];
  const existentes = Object.values(d.elements).filter((e) => e.cls === 'zone' && e.level === nivelId).map((e) => e.pts);
  const constr = areaConstruida(obs, obs.flat());
  const achados = [];
  const passo = 0.4;
  for (const cont of constr.contornos) {
    let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
    for (const q of cont) { mn = [Math.min(mn[0], q[0]), Math.min(mn[1], q[1])]; mx = [Math.max(mx[0], q[0]), Math.max(mx[1], q[1])]; }
    for (let x = mn[0] + passo / 2; x < mx[0]; x += passo) for (let y = mn[1] + passo / 2; y < mx[1]; y += passo) {
      const p = [x, y];
      if (!dentroPoligono(p, cont)) continue;
      if (obs.some((o) => dentroPoligono(p, o))) continue; // dentro de uma parede ou pilar
      if ([...existentes, ...achados].some((pts) => dentroPoligono(p, pts))) continue;
      const r = detectarAmbiente(obs, p, obs.flat());
      if (!r || !r.pts || r.pts.length < 3) continue;
      const area = Math.abs(areaPoligono(r.pts));
      if (area < 1.2) { achados.push(r.pts); continue; } // vão entre paredes: marcado para não repetir, mas não vira ambiente
      achados.push(r.pts);
      r.criar = true;
      r.area = area;
      achados[achados.length - 1].info = r;
    }
  }
  const ids = [];
  const contagem = {};
  for (const pts of achados) {
    if (!pts.info?.criar) continue;
    let [nome, cat] = nomePeloConteudo(modelo, pts, nivelId, geos);
    contagem[nome] = (contagem[nome] || 0) + 1;
    ids.push({ pts, nome, cat });
  }
  // numera os repetidos (Dormitório 1, Dormitório 2)
  const vistos = {};
  return ids.map((a) => { if (contagem[a.nome] > 1) { vistos[a.nome] = (vistos[a.nome] || 0) + 1; a.nome = `${a.nome} ${vistos[a.nome]}`; } return a; })
    .map((a) => modelo.criarAmbiente(d, a.pts, { level: nivelId, name: a.nome, cat: a.cat }));
}
export { pontoRotulo };

// ---------- cotas de altura no corte ----------
// Para um corte (sec com a, b): a corrente geral (níveis, topo das lajes e das paredes cortadas) e, em cada esquadria
// cortada pela linha, peitoril · altura · verga. s é a coordenada ao longo da imagem do corte (a mesma de medidasCorte).
export function cotasAltura(modelo, geos, sec) {
  const d = v2.norm(v2.sub(sec.b, sec.a)), n = [d[1], -d[0]], U = [n[1], -n[0]];
  const sDe = (p) => (p[0] - sec.a[0]) * U[0] + (p[1] - sec.a[1]) * U[1];
  const lado = (p) => (p[0] - sec.a[0]) * n[0] + (p[1] - sec.a[1]) * n[1];
  const geral = new Set(), aberturas = [];
  let sMin = Infinity;
  const niveis = modelo.niveisOrdenados().map((l) => r4(l.elevation));
  for (const w of modelo.elementos.filter((e) => e.cls === 'wall' && modelo.visivel(e))) {
    const g = geos.get(w.id); if (!g || Math.abs(w.bulge || 0) > 1e-6) continue;
    const la = lado(w.a), lb = lado(w.b);
    if (la * lb > 0 || Math.abs(la - lb) < 1e-9) continue; // a linha não corta a parede
    const t = la / (la - lb), L = v2.dist(w.a, w.b), sw = t * L;
    const p = v2.add(w.a, v2.mul(v2.sub(w.b, w.a), t));
    const el = modelo.nivel(w.level).elevation + (g.z0 || 0);
    geral.add(r4(el + g.H));
    sMin = Math.min(sMin, sDe(p));
    for (const ab of g.aberturas || []) {
      if (sw < ab.s0 - 1e-6 || sw > ab.s1 + 1e-6 || ab.m.kind === 'vao' && ab.z0 < 0.01 && ab.z1 >= g.H - 0.01) continue;
      const zs = [el, el + ab.z0, el + ab.z1, el + g.H].map(r4).filter((z, i, a) => i === 0 || z - a[i - 1] > 0.005);
      aberturas.push({ s: sDe(p), zs, nome: ab.m.nome });
    }
  }
  for (const e of modelo.elementos.filter((x) => x.cls === 'slab' && modelo.visivel(x))) {
    const g = geos.get(e.id); if (!g || g.z1 == null) continue;
    const pts = e.pts; let neg = false, pos = false;
    for (const q of pts) { const v = lado(q); if (v < 0) neg = true; if (v > 0) pos = true; }
    if (neg && pos) { geral.add(r4(g.z1)); if (g.z1 - g.z0 >= 0.08) geral.add(r4(g.z0)); }
  }
  const topo = Math.max(0, ...[...geral]);
  for (const z of niveis) if (z <= topo + 0.3) geral.add(z); // níveis até o topo do que foi cortado (a laje do nível de cima entra)
  const zs = [...geral].sort((a, b) => a - b).filter((z, i, a) => i === 0 || z - a[i - 1] > 0.04);
  return { geral: zs, aberturas, sMin };
}
