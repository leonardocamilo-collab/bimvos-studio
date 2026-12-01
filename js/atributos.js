// ATRIBUTOS E REPRESENTAÇÃO (0.8), como em Opções → Atributos do Elemento do ArchiCAD:
//  - Canetas & cores: conjuntos de canetas por papel (corte, projeção, mobiliário, cota…), peso em mm de papel
//  - Tramas: hachuras vetoriais em mm de papel (não mudam com a escala), recortadas no polígono
//  - Opções de vista do modelo: o que aparece e com quanto detalhe (estudo, aprovação, executivo, leiaute)
//  - Sobreposição gráfica: regras "se … então cor" combinadas (cor conceitual, tons de cinza, estrutural, reforma)
//  - Propriedades personalizadas e classificação, que vão para o IFC
// Tudo fica no documento (doc.atributos) e se migra para projetos antigos com `atributosPadrao`.

import { v2 } from './math.js';
import { areaConstruida } from './ambientes.js';
import { dentroPoligono } from './model.js';

// ---------- tramas ----------
// linhas: { ang (graus), esp (mm), desl (mm), traco: [cheio, vazio] em mm (opcional) }
export const TRAMAS_PADRAO = [
  { id: 'T-VAZIO', nome: 'Vazio', tipo: 'vazio' },
  { id: 'T-CHEIO', nome: 'Cheio', tipo: 'cheio' },
  { id: 'T-ALV', nome: 'Alvenaria (diagonal)', tipo: 'linhas', linhas: [{ ang: 45, esp: 1.0 }] },
  { id: 'T-CON', nome: 'Concreto (pontos)', tipo: 'linhas', linhas: [{ ang: 0, esp: 1.4, traco: [0.12, 1.3] }, { ang: 0, esp: 1.4, desl: 0.7, traco: [0.12, 1.3], fase: 0.65 }, { ang: 60, esp: 3.2, traco: [0.9, 3.6] }] },
  { id: 'T-CRU', nome: 'Cruzada (metal)', tipo: 'linhas', linhas: [{ ang: 45, esp: 0.8 }, { ang: 135, esp: 0.8 }] },
  { id: 'T-TER', nome: 'Terra', tipo: 'linhas', linhas: [{ ang: 45, esp: 1.6, traco: [1.2, 0.6] }, { ang: 135, esp: 3.2, traco: [0.6, 2.6] }] },
  { id: 'T-ISO', nome: 'Isolante', tipo: 'linhas', linhas: [{ ang: 60, esp: 1.2 }, { ang: 120, esp: 1.2 }] },
  { id: 'T-MAD', nome: 'Madeira', tipo: 'linhas', linhas: [{ ang: 0, esp: 0.7 }, { ang: 90, esp: 6, traco: [0.4, 3] }] },
  { id: 'T-PON', nome: 'Pontilhado fino (reboco, gesso)', tipo: 'linhas', linhas: [{ ang: 0, esp: 0.9, traco: [0.08, 0.9] }] },
  { id: 'T-VID', nome: 'Vidro', tipo: 'linhas', linhas: [{ ang: 45, esp: 4, traco: [1.5, 6] }] },
];
// trama sugerida pela categoria do material
export const TRAMA_DA_CATEGORIA = { Alvenaria: 'T-ALV', Estrutura: 'T-CON', Revestimento: 'T-PON', 'Estrutura leve': 'T-ISO', Piso: 'T-PON', Madeira: 'T-MAD', Vidro: 'T-VID', Metal: 'T-CRU', Terreno: 'T-TER', Cobertura: 'T-VAZIO', Louça: 'T-VAZIO', Acabamento: 'T-VAZIO' };

// segmentos de uma família de linhas paralelas recortados no polígono (par-ímpar). k = mm de papel por metro.
export function linhasTrama(poly, trama, k) {
  if (!trama || trama.tipo !== 'linhas' || !poly || poly.length < 3) return [];
  const out = [];
  for (const L of trama.linhas) {
    const a = (L.ang * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]];
    const esp = L.esp / k, desl = (L.desl || 0) / k;
    let t0 = Infinity, t1 = -Infinity, s0 = Infinity, s1 = -Infinity;
    for (const p of poly) { const t = v2.dot(p, n), s = v2.dot(p, u); t0 = Math.min(t0, t); t1 = Math.max(t1, t); s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    const inicio = Math.ceil((t0 - desl) / esp) * esp + desl;
    if ((t1 - inicio) / esp > 4000) continue; // proteção: polígono enorme numa escala pequena
    for (let t = inicio; t <= t1; t += esp) {
      // cruzamentos da reta {x·n = t} com as arestas
      const xs = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length], tp = v2.dot(p, n), tq = v2.dot(q, n);
        if ((tp <= t && tq > t) || (tq <= t && tp > t)) { const f = (t - tp) / (tq - tp); xs.push(v2.dot(p, u) + (v2.dot(q, u) - v2.dot(p, u)) * f); }
      }
      xs.sort((x, y) => x - y);
      const P = (s) => [n[0] * t + u[0] * s, n[1] * t + u[1] * s];
      for (let i = 0; i + 1 < xs.length; i += 2) {
        if (!L.traco) { out.push([P(xs[i]), P(xs[i + 1])]); continue; }
        const cheio = L.traco[0] / k, ciclo = (L.traco[0] + L.traco[1]) / k, fase = ((L.fase || 0) / k) + ((t / esp) % 2) * 0.37 * ciclo;
        let s = Math.floor((xs[i] - fase) / ciclo) * ciclo + fase;
        for (; s < xs[i + 1]; s += ciclo) { const a0 = Math.max(s, xs[i]), a1 = Math.min(s + cheio, xs[i + 1]); if (a1 > a0 + 1e-9) out.push([P(a0), P(a1)]); }
      }
    }
  }
  return out;
}

// ---------- canetas ----------
// papéis: o que cada caneta desenha (como os números de caneta das Preferências de Modelo do ArchiCAD)
export const PAPEIS = [
  ['corte', 'Contorno cortado (paredes, pilares)'], ['poche', 'Preenchimento do corte'], ['trama', 'Trama do corte'], ['camada', 'Linhas entre camadas da parede'],
  ['esquadria', 'Esquadrias'], ['projecao', 'Projeção (lajes, formas, beirais)'], ['mobiliario', 'Mobiliário e louças'], ['ambiente', 'Fundo dos ambientes'],
  ['cota', 'Cotas e linhas de chamada'], ['texto', 'Textos e rótulos'], ['eixo', 'Eixos da grelha'], ['simbolo', 'Símbolos de corte e norte'],
];
const P = (cor, peso) => ({ cor, peso });
export const CANETAS_PADRAO = [
  { id: 'CN-ARQ100', nome: 'Arquitetura 1:100', papeis: { corte: P('#000000', 0.35), poche: P('#9a9a9a', 0), trama: P('#555555', 0.05), camada: P('#555555', 0.1), esquadria: P('#000000', 0.18), projecao: P('#8c8c8c', 0.13), mobiliario: P('#555555', 0.1), ambiente: P('#e9f1dd', 0), cota: P('#0b5bb5', 0.13), texto: P('#000000', 0), eixo: P('#333333', 0.13), simbolo: P('#000000', 0.35) } },
  { id: 'CN-EXE50', nome: 'Executivo 1:50', papeis: { corte: P('#000000', 0.5), poche: P('#ffffff', 0), trama: P('#333333', 0.09), camada: P('#333333', 0.13), esquadria: P('#000000', 0.25), projecao: P('#666666', 0.18), mobiliario: P('#777777', 0.13), ambiente: P('#ffffff', 0), cota: P('#000000', 0.18), texto: P('#000000', 0), eixo: P('#000000', 0.18), simbolo: P('#000000', 0.5) } },
  { id: 'CN-CINZA', nome: 'Tons de cinza', papeis: { corte: P('#000000', 0.35), poche: P('#bdbdbd', 0), trama: P('#6b6b6b', 0.05), camada: P('#6b6b6b', 0.1), esquadria: P('#222222', 0.18), projecao: P('#9a9a9a', 0.13), mobiliario: P('#8a8a8a', 0.1), ambiente: P('#f2f2f2', 0), cota: P('#333333', 0.13), texto: P('#000000', 0), eixo: P('#555555', 0.13), simbolo: P('#000000', 0.35) } },
  { id: 'CN-APR', nome: 'Apresentação', papeis: { corte: P('#1b1a1a', 0.4), poche: P('#313329', 0), trama: P('#313329', 0), camada: P('#555555', 0.1), esquadria: P('#1b1a1a', 0.2), projecao: P('#a9ab9c', 0.13), mobiliario: P('#6f7163', 0.13), ambiente: P('#f4f8e8', 0), cota: P('#6f7163', 0.13), texto: P('#1b1a1a', 0), eixo: P('#a9ab9c', 0.13), simbolo: P('#1b1a1a', 0.4) } },
];

// ---------- opções de vista do modelo ----------
// poche: 'trama' | 'cheio' | 'vazio'; ambientes: 'cor' | 'contorno' | 'oculto'
export const MVO_PADRAO = [
  { id: 'MV-EST', nome: 'Plantas · Estudo preliminar', op: { poche: 'cheio', camadas: false, mobiliario: true, ambientes: 'cor', cotas: false, eixos: false, anotacoes: true } },
  { id: 'MV-APR', nome: 'Plantas · Aprovação', op: { poche: 'trama', camadas: false, mobiliario: false, ambientes: 'contorno', cotas: true, eixos: false, anotacoes: true } },
  { id: 'MV-EXE', nome: 'Plantas · Executivo', op: { poche: 'trama', camadas: true, mobiliario: false, ambientes: 'contorno', cotas: true, eixos: true, anotacoes: true } },
  { id: 'MV-LEI', nome: 'Leiaute', op: { poche: 'cheio', camadas: false, mobiliario: true, ambientes: 'cor', cotas: false, eixos: false, anotacoes: false } },
  { id: 'MV-SIT', nome: 'Situação e implantação', op: { poche: 'cheio', camadas: false, mobiliario: false, ambientes: 'oculto', cotas: false, eixos: false, anotacoes: false, implantacao: true } },
  { id: 'MV-COM', nome: 'Completo (tudo ligado)', op: { poche: 'trama', camadas: true, mobiliario: true, ambientes: 'cor', cotas: true, eixos: true, anotacoes: true } },
];
export const OPCOES_MVO = [
  ['poche', 'Paredes cortadas', [['trama', 'Com a trama do material'], ['cheio', 'Cheias (poché)'], ['vazio', 'Só o contorno']]],
  ['camadas', 'Camadas da parede (composição)', 'bool'],
  ['mobiliario', 'Mobiliário e louças', 'bool'],
  ['ambientes', 'Ambientes', [['cor', 'Fundo colorido'], ['contorno', 'Só o rótulo'], ['oculto', 'Ocultos']]],
  ['cotas', 'Cotas', 'bool'], ['eixos', 'Eixos da grelha', 'bool'], ['anotacoes', 'Textos e etiquetas', 'bool'], ['implantacao', 'Implantação (lote, recuos e projeção do edifício)', 'bool'],
];

// ---------- sobreposição gráfica ----------
// regra: { id, nome, se: { cls?: [..], externa?: bool, reforma?: 'existente'|'demolir'|'novo', estrutural?: bool, material?: id }, entao: { cor?, linha?, tracejado?: bool, ocultar?: bool } }
// a reforma pinta o que se constrói em obra (paredes, estrutura, esquadrias…), não o piso
const REFORMA_CLASSES = ['wall', 'column', 'beam', 'curtain', 'railing', 'stair', 'sweep', 'roof', 'object'];
export const REGRAS_PADRAO = [
  { id: 'R-EXT', nome: 'Paredes externas', se: { cls: ['wall'], externa: true }, entao: { cor: '#ff9f0a' } },
  { id: 'R-INT', nome: 'Paredes internas', se: { cls: ['wall'], externa: false }, entao: { cor: '#ffd60a' } },
  { id: 'R-EST', nome: 'Estrutura', se: { estrutural: true }, entao: { cor: '#0a84ff', linha: '#004a99' } },
  { id: 'R-NEST', nome: 'Não estrutural em cinza', se: { estrutural: false }, entao: { cor: '#e4e4e2', linha: '#9a9a9a' } },
  { id: 'R-CINZA', nome: 'Tudo em cinza', se: {}, entao: { cor: '#d2d2d0', linha: '#000000' } },
  { id: 'R-EXI', nome: 'Reforma · existente', se: { cls: REFORMA_CLASSES, reforma: 'existente' }, entao: { cor: '#bdbdbd', linha: '#000000' } },
  { id: 'R-DEM', nome: 'Reforma · a demolir', se: { cls: REFORMA_CLASSES, reforma: 'demolir' }, entao: { cor: '#ffe14d', linha: '#c9a400', tracejado: true } },
  { id: 'R-NOV', nome: 'Reforma · a construir', se: { cls: REFORMA_CLASSES, reforma: 'novo' }, entao: { cor: '#ff3b30', linha: '#b3261e' } },
];
export const SOBREPOSICOES_PADRAO = [
  { id: 'SG-NADA', nome: 'Sem sobreposição', regras: [] },
  { id: 'SG-CONC', nome: 'Cor conceitual', regras: ['R-EXT', 'R-INT'] },
  { id: 'SG-CINZA', nome: 'Tons de cinza', regras: ['R-CINZA'] },
  { id: 'SG-EST', nome: 'Estrutural', regras: ['R-EST', 'R-NEST'] },
  { id: 'SG-REF', nome: 'Reforma (existente · demolir · construir)', regras: ['R-EXI', 'R-DEM', 'R-NOV'] },
];
export const ESTADOS_REFORMA = [['novo', 'A construir'], ['existente', 'Existente'], ['demolir', 'A demolir']];
const ESTRUTURAIS = new Set(['column', 'beam', 'slab', 'stair']);

export function ehEstrutural(modelo, e) {
  if (ESTRUTURAIS.has(e.cls)) return true;
  if (e.cls === 'wall') { const t = modelo.tipoParede(e.type); return /concreto/i.test(t.name) || (t.layers || []).some((l) => /concreto/i.test(l[0])) || !!e.estrutural; }
  return !!e.estrutural;
}
export function regraVale(modelo, r, e, ctx = {}) {
  const s = r.se || {};
  if (s.cls && !s.cls.includes(e.cls)) return false;
  if (s.externa != null) { if (e.cls !== 'wall') return false; if (!!ctx.externas?.has(e.id) !== s.externa) return false; }
  if (s.reforma && (e.reforma || 'novo') !== s.reforma) return false;
  if (s.estrutural != null && ehEstrutural(modelo, e) !== s.estrutural) return false;
  if (s.material && e.material !== s.material) return false;
  return true;
}
// a última regra que vale ganha (como a ordem das regras do ArchiCAD, de baixo para cima)
export function sobreposicao(modelo, e, ctx = {}) {
  const at = modelo.doc.atributos, id = ctx.sobre ?? modelo.doc.project?.repr?.sobre;
  const combo = at?.sobreposicoes.find((x) => x.id === id);
  if (!combo || !combo.regras.length) return null;
  let res = null;
  for (const rid of combo.regras) { const r = at.regras.find((x) => x.id === rid); if (r && regraVale(modelo, r, e, ctx)) res = { ...(res || {}), ...r.entao }; }
  return res;
}

// paredes externas: um dos lados da parede (no meio dela) fica fora da área construída do nível
export function paredesExternas(modelo, geos) {
  const ext = new Set(), porNivel = {};
  for (const w of modelo.elementos.filter((e) => e.cls === 'wall')) (porNivel[w.level] ||= []).push(w);
  for (const ws of Object.values(porNivel)) {
    const obs = ws.map((w) => geos.get(w.id)?.contorno).filter(Boolean);
    let contornos = [];
    try { contornos = areaConstruida(obs, obs.flat()).contornos || []; } catch { contornos = []; }
    for (const w of ws) {
      const g = geos.get(w.id), cm = g?.caminho;
      if (!cm) continue;
      const L = cm.L ?? v2.dist(w.a, w.b), s = L / 2, P = cm.P(s), T = cm.T(s), d = (modelo.tipoParede(w.type).thickness || 0.15) / 2 + 0.2;
      const lados = [[P[0] - T[1] * d, P[1] + T[0] * d], [P[0] + T[1] * d, P[1] - T[0] * d]];
      if (lados.some((q) => !contornos.some((c) => dentroPoligono(q, c)))) ext.add(w.id);
    }
  }
  return ext;
}

// ---------- propriedades e classificação ----------
// definição: { id, nome, grupo, tipo: 'texto'|'numero'|'bool'|'lista', opcoes: [..], classes: ['wall', ...] (vazio = todas) }
export const PROPRIEDADES_PADRAO = [
  { id: 'PR-FASE', nome: 'Fase da obra', grupo: 'Gestão', tipo: 'lista', opcoes: ['Etapa 1', 'Etapa 2', 'Etapa 3'], classes: [] },
  { id: 'PR-FOGO', nome: 'Resistência ao fogo (TRRF, min)', grupo: 'Desempenho', tipo: 'numero', classes: ['wall', 'slab', 'column', 'beam'] },
  { id: 'PR-ACUS', nome: 'Isolamento acústico (Rw, dB)', grupo: 'Desempenho', tipo: 'numero', classes: ['wall', 'slab'] },
  { id: 'PR-FORN', nome: 'Fornecedor', grupo: 'Gestão', tipo: 'texto', classes: ['object', 'opening', 'curtain'] },
  { id: 'PR-SINAPI', nome: 'Código SINAPI', grupo: 'Orçamento', tipo: 'texto', classes: [] },
  { id: 'PR-ACESS', nome: 'Acessível (NBR 9050)', grupo: 'Desempenho', tipo: 'bool', classes: ['opening', 'zone', 'stair', 'object'] },
];
// sistemas de classificação: o de classes IFC vem pronto; o da NBR 15965 vem vazio para importar a tabela da empresa
export const CLASSIFICACOES_PADRAO = [
  { id: 'CL-IFC', nome: 'Classes IFC (BIMVOS)', edicao: 'IFC4', itens: [
    ['IfcWall', 'Parede'], ['IfcSlab', 'Laje'], ['IfcColumn', 'Pilar'], ['IfcBeam', 'Viga'], ['IfcRoof', 'Cobertura'], ['IfcStair', 'Escada'], ['IfcRailing', 'Guarda-corpo'],
    ['IfcCurtainWall', 'Parede cortina'], ['IfcDoor', 'Porta'], ['IfcWindow', 'Janela'], ['IfcSpace', 'Ambiente'], ['IfcFurniture', 'Mobiliário'], ['IfcSanitaryTerminal', 'Louça sanitária'],
    ['IfcCovering', 'Revestimento'], ['IfcShadingDevice', 'Brise'], ['IfcBuildingElementProxy', 'Elemento genérico']] },
  { id: 'CL-NBR', nome: 'ABNT NBR 15965 (importar a tabela)', edicao: '', itens: [] },
];
export function classesDaPropriedade(def, cls) { return !def.classes?.length || def.classes.includes(cls); }

// "código;nome" por linha (CSV com ; ou ,) ou o XML de classificação do ArchiCAD (<Item><ID>…</ID><Name>…</Name>)
export function lerTabelaClassificacao(txt) {
  const s = String(txt || '');
  if (/<\s*Item[\s>]/i.test(s)) {
    const itens = [];
    const re = /<Item>\s*<ID>([^<]+)<\/ID>\s*<Name>([^<]*)<\/Name>/gi;
    let m; while ((m = re.exec(s))) itens.push([m[1].trim(), m[2].trim()]);
    return itens;
  }
  return s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.search(/[;\t,]/); return i < 0 ? null : [l.slice(0, i).trim().replace(/^"|"$/g, ''), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; })
    .filter((x) => x && x[0] && !/^c[oó]digo$/i.test(x[0]));
}

// tipos de linha da representação por elemento (padrões de traço do PDF, em mm)
export const DASH = { tracejada: '[2 1] 0 d', pontilhada: '[0.4 0.8] 0 d', 'traco-ponto': '[3 1 0.5 1] 0 d' };

// ---------- padrão e migração ----------
const copia = (x) => JSON.parse(JSON.stringify(x));
export function atributosPadrao() {
  return { tramas: copia(TRAMAS_PADRAO), canetas: copia(CANETAS_PADRAO), mvo: copia(MVO_PADRAO), regras: copia(REGRAS_PADRAO), sobreposicoes: copia(SOBREPOSICOES_PADRAO),
    propriedades: copia(PROPRIEDADES_PADRAO), classificacoes: copia(CLASSIFICACOES_PADRAO) };
}
export function migrarAtributos(doc) {
  const pad = atributosPadrao();
  doc.atributos ||= pad;
  for (const k of Object.keys(pad)) { doc.atributos[k] ||= pad[k]; for (const x of pad[k]) if (!doc.atributos[k].some((y) => y.id === x.id)) doc.atributos[k].push(x); }
  doc.project ||= {};
  doc.project.repr ||= { mvo: 'MV-COM', sobre: 'SG-NADA', canetas: 'CN-ARQ100' };
  for (const m of doc.materials || []) if (!m.trama) m.trama = TRAMA_DA_CATEGORIA[m.category] || 'T-VAZIO';
}

// representação efetiva: a da vista (prancha) ou a do projeto
export function representacao(modelo, repr = null) {
  const at = modelo.doc.atributos, r = { ...modelo.doc.project?.repr, ...(repr || {}) };
  const mvo = at.mvo.find((x) => x.id === r.mvo) || at.mvo[at.mvo.length - 1];
  const canetas = at.canetas.find((x) => x.id === r.canetas) || at.canetas[0];
  return { ...r, op: mvo.op, mvo, canetas, caneta: (papel) => canetas.papeis[papel] || { cor: '#000000', peso: 0.18 }, trama: (id) => at.tramas.find((t) => t.id === id) };
}
export const hexRgb = (h) => { const s = String(h || '#000').replace('#', ''); const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

// trama de um material pelo nome (as camadas das paredes guardam o nome) ou pelo id
export function materialPorNome(modelo, nome) { return modelo.doc.materials.find((m) => m.name === nome || m.id === nome); }

// faixas das camadas de uma parede reta, entre as aberturas: [{ pts, material }]
export function faixasCamadas(modelo, w, g) {
  const t = modelo.tipoParede(w.type), cm = g?.caminho;
  if (!cm || !t.layers?.length) return [];
  const L = v2.dist(w.a, w.b);
  if (Math.abs(w.bulge || 0) > 1e-6 || L < 1e-6) return [];
  const cortes = [[0, L]];
  for (const a of [...(g.aberturas || [])].sort((x, y) => x.s0 - y.s0)) {
    const ult = cortes[cortes.length - 1];
    if (a.s0 > ult[0] && a.s1 < ult[1] && a.z0 < 1.3 && a.z1 > 1.0) { cortes.pop(); cortes.push([ult[0], a.s0], [a.s1, ult[1]]); } // só o que o plano de corte pega
  }
  const total = t.layers.reduce((s, l) => s + l[1], 0), out = [];
  let off = -total / 2;
  for (const [nome, esp] of t.layers) {
    for (const [s0, s1] of cortes) {
      const P = (s, o) => { const p = cm.P(s), T = cm.T(s); return [p[0] - T[1] * o, p[1] + T[0] * o]; };
      out.push({ pts: [P(s0, off), P(s1, off), P(s1, off + esp), P(s0, off + esp)], material: nome, divisa: off > -total / 2 + 1e-6 ? [P(s0, off), P(s1, off)] : null });
    }
    off += esp;
  }
  return out;
}
