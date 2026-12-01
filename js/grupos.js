// GRUPOS E COMPONENTES (SketchUp): juntar elementos para mover, copiar e girar como um só; o componente guarda uma
// definição, e editar uma instância atualiza todas. Os membros continuam elementos BIM normais (paredes, lajes,
// objetos…), então quantitativos, plantas, PDF e IFC não mudam; cada membro leva e.grupo = id do grupo.
//   d.grupos[gid]     = { id, nome, tipo: 'grupo' | 'componente', def?, tf?: { p: [x, y], rot (graus) } }
//   d.definicoes[did] = { id, nome, elementos: [cópias em coordenadas locais] }

import { v2 } from './math.js';
import { transformar, prefixoDe } from './edicao.js';

const R = (v) => Math.round(v * 10000) / 10000;
const rot2 = (p, g) => { const a = (g * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };

export function membros(d, gid) {
  const base = Object.values(d.elements).filter((e) => e.grupo === gid).map((e) => e.id);
  const paredes = new Set(base);
  return [...base, ...Object.values(d.elements).filter((e) => e.cls === 'opening' && paredes.has(e.wall) && e.grupo !== gid).map((e) => e.id)];
}
const novoGid = (d, pre = 'GRP') => { let n = Object.keys(d.grupos || {}).length + 1; while (d.grupos?.[`${pre}-${n}`]) n++; return `${pre}-${n}`; };

// ponto base do grupo: canto inferior esquerdo da caixa dos membros (o eixo do componente no SketchUp)
export function pontoBase(d, ids, geos = null) {
  let mn = [Infinity, Infinity];
  const usa = (p) => { if (p && isFinite(p[0])) mn = [Math.min(mn[0], p[0]), Math.min(mn[1], p[1])]; };
  for (const id of ids) {
    const e = d.elements[id]; if (!e) continue;
    for (const k of ['a', 'b', 'p']) if (Array.isArray(e[k]) && typeof e[k][0] === 'number') usa(e[k]);
    for (const k of ['pts', 'caminho']) for (const q of e[k] || []) usa(q);
    for (const q of geos?.get(id)?.pegada || []) usa(q);
  }
  return isFinite(mn[0]) ? [R(mn[0]), R(mn[1])] : [0, 0];
}

export function criarGrupo(modelo, d, ids, nome = '') {
  d.grupos ||= {};
  const gid = novoGid(d);
  const lista = ids.map((id) => d.elements[id]).filter((e) => e && e.cls !== 'opening');
  d.grupos[gid] = { id: gid, nome: nome || `Grupo ${Object.keys(d.grupos).length + 1}`, tipo: 'grupo' };
  for (const e of lista) e.grupo = gid;
  return gid;
}

// componente: a definição guarda cópias em coordenadas locais (base na origem, sem rotação)
export function criarComponente(modelo, d, ids, nome = '') {
  d.grupos ||= {}; d.definicoes ||= {};
  const lista = ids.map((id) => d.elements[id]).filter((e) => e && e.cls !== 'opening');
  if (!lista.length) return null;
  const base = pontoBase(d, lista.map((e) => e.id));
  let n = Object.keys(d.definicoes).length + 1; while (d.definicoes[`DEF-${n}`]) n++;
  const did = `DEF-${n}`;
  const gid = novoGid(d, 'CMP');
  d.definicoes[did] = { id: did, nome: nome || `Componente ${n}`, elementos: [] };
  d.grupos[gid] = { id: gid, nome: d.definicoes[did].nome, tipo: 'componente', def: did, tf: { p: base, rot: 0 } };
  for (const e of lista) e.grupo = gid;
  guardarDefinicao(d, gid);
  return gid;
}

// lê a instância e reescreve a definição (sai da edição do componente)
export function guardarDefinicao(d, gid) {
  const g = d.grupos[gid]; if (!g?.def) return;
  const tf = g.tf || { p: [0, 0], rot: 0 };
  const paraLocal = (p) => rot2(v2.sub(p, tf.p), -(tf.rot || 0)).map(R);
  d.definicoes[g.def].elementos = membros(d, gid).map((id) => {
    const c = JSON.parse(JSON.stringify(d.elements[id]));
    delete c.grupo;
    if (c.cls !== 'opening') transformar(c, paraLocal, (-(tf.rot || 0) * Math.PI) / 180, false);
    return c;
  });
}

// cria os membros de uma instância a partir da definição
export function instanciar(modelo, d, did, tf, gid) {
  const def = d.definicoes[did], mapa = {}, ids = [];
  const paraMundo = (p) => v2.add(rot2(p, tf.rot || 0), tf.p).map(R);
  for (const c of def.elementos.filter((x) => x.cls !== 'opening')) {
    const n = JSON.parse(JSON.stringify(c));
    n.id = modelo.novoId(prefixoDe(c));
    transformar(n, paraMundo, ((tf.rot || 0) * Math.PI) / 180, false);
    n.grupo = gid;
    d.elements[n.id] = n; mapa[c.id] = n.id; ids.push(n.id);
  }
  for (const c of def.elementos.filter((x) => x.cls === 'opening' && mapa[x.wall])) {
    const n = JSON.parse(JSON.stringify(c));
    n.id = modelo.novoId(c.id.slice(0, 3)); n.wall = mapa[c.wall];
    d.elements[n.id] = n; ids.push(n.id);
  }
  return ids;
}

// depois de editar uma instância: guarda a definição e refaz as outras instâncias
export function sincronizarComponente(modelo, d, gid) {
  const g = d.grupos[gid]; if (!g?.def) return 0;
  guardarDefinicao(d, gid);
  let n = 0;
  for (const outro of Object.values(d.grupos)) {
    if (outro.id === gid || outro.def !== g.def) continue;
    for (const id of membros(d, outro.id)) delete d.elements[id];
    instanciar(modelo, d, g.def, outro.tf || { p: [0, 0], rot: 0 }, outro.id);
    n++;
  }
  return n;
}

// nova instância do mesmo componente, deslocada
export function novaInstancia(modelo, d, gid, dv = [2, 0]) {
  const g = d.grupos[gid]; if (!g?.def) return null;
  guardarDefinicao(d, gid);
  const nid = novoGid(d, 'CMP');
  const tf = { p: v2.add(g.tf.p, dv).map(R), rot: g.tf.rot || 0 };
  d.grupos[nid] = { ...g, id: nid, tf };
  instanciar(modelo, d, g.def, tf, nid);
  return nid;
}

export function explodir(d, gid) {
  for (const id of membros(d, gid)) delete d.elements[id]?.grupo;
  const def = d.grupos[gid]?.def;
  delete d.grupos[gid];
  if (def && !Object.values(d.grupos).some((g) => g.def === def)) delete d.definicoes[def]; // ninguém mais usa
}
// tornar único: a instância ganha uma definição só dela
export function tornarUnico(modelo, d, gid) {
  const g = d.grupos[gid]; if (!g?.def) return null;
  guardarDefinicao(d, gid);
  let n = Object.keys(d.definicoes).length + 1; while (d.definicoes[`DEF-${n}`]) n++;
  const did = `DEF-${n}`;
  d.definicoes[did] = { ...JSON.parse(JSON.stringify(d.definicoes[g.def])), id: did, nome: d.definicoes[g.def].nome + ' (único)' };
  g.def = did; g.nome = d.definicoes[did].nome;
  return did;
}
// grupo → componente
export function grupoEmComponente(modelo, d, gid) {
  const ids = membros(d, gid).filter((id) => d.elements[id].cls !== 'opening'), nome = d.grupos[gid].nome;
  explodir(d, gid);
  return criarComponente(modelo, d, ids, nome);
}

// mover, girar e copiar precisam carregar a base (tf) junto com os membros
export function aoMover(d, ids, dv) {
  const s = new Set(ids);
  for (const g of Object.values(d.grupos || {})) if (g.tf && membros(d, g.id).some((id) => s.has(id))) g.tf.p = v2.add(g.tf.p, dv).map(R);
}
export function aoGirar(d, ids, c, ang) {
  const s = new Set(ids);
  for (const g of Object.values(d.grupos || {})) if (g.tf && membros(d, g.id).some((id) => s.has(id))) { g.tf.p = v2.add(rot2(v2.sub(g.tf.p, c), (ang * 180) / Math.PI), c).map(R); g.tf.rot = R((g.tf.rot || 0) + (ang * 180) / Math.PI); }
}
export function contarInstancias(d, did) { return Object.values(d.grupos || {}).filter((g) => g.def === did).length; }
