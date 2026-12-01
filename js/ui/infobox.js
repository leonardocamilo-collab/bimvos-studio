// BARRA DE INFORMAÇÕES (Info Box do ArchiCAD), logo abaixo dos menus.
// Com uma ferramenta ativa: o nome, o tipo, o método geométrico e uma medida principal.
// Com uma seleção: o elemento, o ID, o tipo, o nível e a camada (edita na hora).
// O painel completo continua em Bandeja → Informações (as "Definições" do ArchiCAD).

import { FERRAMENTAS } from './catalogo.js';
import { icone } from './icones.js';
import { CLASSES } from '../model.js';
import { ESTADOS_REFORMA } from '../atributos.js';
import { abrirDefinicoes, FERRAMENTA_CLASSE } from './definicoes.js';
const REFORMA_CLS = new Set(['wall', 'slab', 'column', 'beam', 'roof', 'stair', 'railing', 'curtain', 'opening', 'object', 'mass', 'sweep', 'skylight']);
import { fmt, parseNum } from '../math.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = icone;
const sel = (id, rot, ops, val) => `<label class="ib-campo">${rot ? `<span>${rot}</span>` : ''}<select id="${id}">${ops.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(val) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
const num = (id, rot, val, dica = '') => `<label class="ib-campo" title="${esc(dica)}"><span>${rot}</span><input id="${id}" value="${val == null ? '' : esc(fmt(val))}" placeholder="${esc(dica)}"></label>`;

// ícone de cada classe (para a seleção)
const ICO_CLASSE = { wall: 'parede', slab: 'laje', opening: 'porta', object: 'objeto', mesh: 'forma', mass: 'forma', column: 'pilar', beam: 'viga', zone: 'ambiente', section: 'corte', dim: 'cota',
  roof: 'cobertura', stair: 'escada', railing: 'guarda', curtain: 'cortina', terrain: 'terreno', anot: 'texto', skylight: 'claraboia', guia: 'guia', grid: 'grelha', sweep: 'siga' };

// tipos por ferramenta: [lista do documento, objeto de opções]
function tiposDe(app, f) {
  const d = app.modelo.doc;
  const T = {
    parede: [d.wallTypes, app.opcoesParede], laje: [d.slabTypes, app.opcoesLaje], pilar: [d.columnTypes, app.opcoesPilar], viga: [d.beamTypes, app.opcoesViga],
    porta: [d.openingTypes.filter((t) => t.kind === 'door'), app.opcoesPorta], janela: [d.openingTypes.filter((t) => t.kind === 'window'), app.opcoesJanela],
    abertura: [d.openingTypes.filter((t) => t.kind === 'vao'), app.opcoesVao],
    objeto: [d.objectTypes, app.opcoesObjeto], cortina: [d.curtainTypes, app.opcoes06.curtain],
  };
  return T[f] || null;
}

// métodos geométricos (como os da Info Box: reta/curva, retângulo/contorno/vara mágica…)
function metodosDe(app, f) {
  const t = app.ferramentas.lista[f];
  const M = (id, icone, rot, ativo, fazer) => ({ id, icone, rot, ativo, fazer });
  const contorno = (comVara) => [
    M('ret', 'm_ret', 'Retângulo', () => t.ret && !t.vara, () => t.metodo('ret')),
    ...(f === 'laje' ? [M('retGir', 'm_retgir', 'Retângulo girado', () => !!t.retGir, () => t.metodo('retGir'))] : []),
    M('contorno', 'm_poli', 'Contorno pelos cantos', () => !t.ret && !t.vara && !t.retGir, () => t.metodo('contorno')),
    ...(comVara ? [M('vara', 'm_vara', 'Vara mágica: clique dentro das paredes', () => !!t.vara, () => t.metodo('vara'))] : []),
  ];
  if (f === 'parede') return [['simples', 'm_reta', 'Simples (uma parede)'], ['cadeia', 'm_cadeia', 'Cadeia (polilinha)'], ['ret', 'm_ret', 'Retângulo'], ['retGir', 'm_retgir', 'Retângulo girado'], ['arco', 'm_arco', 'Arco (A)']].map(([k, i, r]) => M(k, i, r, () => t.modoGeo === k, () => t.metodo(k)));
  if (f === 'viga') return [['simples', 'm_reta', 'Simples'], ['cadeia', 'm_cadeia', 'Cadeia']].map(([k, i, r]) => M(k, i, r, () => t.modoGeo === k, () => t.metodo(k)));
  if (f === 'selecionar') return [['caixa', 'm_ret', 'Retângulo: da esquerda para a direita, o que fica dentro; da direita para a esquerda, o que toca'], ['poligono', 'm_poli', 'Polígono (laço): o que fica dentro']].map(([k, i, r]) => M(k, i, r, () => (t.metodoSel || 'caixa') === k, () => t.metodo(k)));
  if (f === 'laje' || f === 'cobertura') return contorno(true);
  if (f === 'terreno') return contorno(false);
  if (f === 'forma') return [M('retangulo', 'm_ret', 'Retângulo (R)', () => t.modo === 'retangulo', () => { t.modo = 'retangulo'; t.pts = []; t.dicaModo(); }),
    M('contorno', 'm_poli', 'Contorno (L)', () => t.modo === 'contorno', () => { t.modo = 'contorno'; t.pts = []; t.dicaModo(); }),
    M('circulo', 'm_circ', 'Círculo (C)', () => t.modo === 'circulo', () => { t.modo = 'circulo'; t.pts = []; t.dicaModo(); })];
  if (f === 'ambiente') return [M('clique', 'm_vara', 'Clique dentro das paredes', () => t.modo === 'clique', () => { t.modo = 'clique'; t.pts = []; t.dicaModo(); }),
    M('contorno', 'm_poli', 'Contorno pelos cantos (L)', () => t.modo === 'contorno', () => { t.modo = 'contorno'; t.pts = []; t.dicaModo(); })];
  if (f === 'abertura') return [M('parede', 'abertura', 'Vão na parede', () => t.modo === 'parede', () => t.metodo('parede')), M('laje', 'laje', 'Furo na laje (shaft, vão de escada)', () => t.modo === 'laje', () => t.metodo('laje'))];
  if (f === 'escada') { const o = app.opcoes06.stair; return [['reta', 'm_reta', 'Reta (I)'], ['L', 'm_l', 'Em L (L)'], ['U', 'm_u', 'Em U (U)']].map(([k, i, r]) => M(k, i, r, () => o.kind === k, () => { o.kind = k; })); }
  if (f === 'guarda') { const o = app.opcoes06.railing; return [['vidro', 'm_vidro', 'Vidro'], ['barras', 'm_barras', 'Barras']].map(([k, i, r]) => M(k, i, r, () => o.kind === k, () => { o.kind = k; })); }
  return null;
}

// a medida principal de cada ferramenta: [rótulo, ler, gravar, dica]
function medidaDe(app, f) {
  const o6 = app.opcoes06;
  const M = {
    parede: ['Altura', () => app.opcoesParede.height, (v) => { app.opcoesParede.height = v; }, 'até o nível'],
    laje: ['Topo', () => app.opcoesLaje.offset, (v) => { app.opcoesLaje.offset = v ?? 0; }, '0,00'],
    viga: ['Topo', () => app.opcoesViga.offset, (v) => { app.opcoesViga.offset = v ?? 0; }, '0,00'],
    cobertura: ['Inclinação %', () => o6.roof.slope, (v) => { if (v != null) o6.roof.slope = v; }, '30'],
    escada: ['Largura', () => o6.stair.width, (v) => { if (v > 0) o6.stair.width = v; }, '1,20'],
    guarda: ['Altura', () => o6.railing.height, (v) => { if (v > 0) o6.railing.height = v; }, '1,10'],
    cortina: ['Módulo', () => o6.curtain.mod, (v) => { o6.curtain.mod = v; }, 'do perfil'],
    terreno: ['Curvas a cada', () => o6.terrain.equidistancia, (v) => { if (v > 0) o6.terrain.equidistancia = v; }, '1,00'],
  };
  return M[f] || null;
}

export function desenharInfobox(app) {
  const box = $('#ibCampos');
  if (!box) return;
  const m = app.modelo, f = app.ferramentas?.nomeAtual || 'selecionar';
  const selc = [...app.selecao].map((id) => m.el(id)).filter(Boolean);
  let h = '';
  if (app.emPrancha) {
    const fl = app.folha?.();
    h = `<div class="ib-ferr">${ico('folha')}Prancha <small>${esc(fl ? fl.numero + ' · ' + fl.nome : '')}</small></div>`;
  } else if (selc.length === 1) {
    const e = selc[0], c = CLASSES[e.cls] || { nome: e.cls };
    const ka = e.cls === 'opening' ? m.tipoAbertura(e.type).kind : '', porta = ka === 'door';
    const nome = e.cls === 'opening' ? ({ door: 'Porta', window: 'Janela', vao: 'Vão' }[ka]) : e.cls === 'anot' ? ({ nivel: 'Cota de nível', texto: 'Texto', etiqueta: 'Etiqueta', raio: 'Cota radial', angulo: 'Cota de ângulo' }[e.kind] || c.nome) : c.nome, ic = e.cls === 'opening' ? (porta ? 'porta' : ka === 'vao' ? 'abertura' : 'janela') : (ICO_CLASSE[e.cls] || 'selecionar');
    h = `<div class="ib-ferr">${ico(ic)}${esc(nome)} <small>${esc(e.id)}</small></div>`;
    const tipos = { wall: m.doc.wallTypes, slab: m.doc.slabTypes, column: m.doc.columnTypes, beam: m.doc.beamTypes, curtain: m.doc.curtainTypes, object: m.doc.objectTypes,
      opening: m.doc.openingTypes.filter((t) => t.kind === m.tipoAbertura(e.type).kind) }[e.cls];
    if (tipos) h += sel('ibTipoSel', '', tipos.map((t) => [t.id, t.name]), e.type);
    if (e.level) h += sel('ibNivelSel', 'Nível', m.niveisOrdenados().map((l) => [l.id, l.name]), e.level);
    if (e.cls !== 'opening') h += sel('ibCamadaSel', 'Camada', m.doc.layers.map((l) => [l.id, l.name]), e.layer || '');
    if (REFORMA_CLS.has(e.cls)) h += sel('ibReforma', 'Reforma', ESTADOS_REFORMA, e.reforma || 'novo');
  } else if (selc.length > 1) {
    h = `<div class="ib-ferr">${ico('selecionar')}${selc.length} elementos <small>${[...new Set(selc.map((e) => CLASSES[e.cls]?.nome || e.cls))].slice(0, 3).join(', ')}</small></div>`;
    const cs = selc.filter((e) => e.cls !== 'opening');
    if (cs.length) h += sel('ibCamadaSel', 'Camada', [['', '(várias)'], ...m.doc.layers.map((l) => [l.id, l.name])], cs.every((e) => e.layer === cs[0].layer) ? cs[0].layer : '');
    const rf = selc.filter((e) => REFORMA_CLS.has(e.cls));
    if (rf.length) h += sel('ibReforma', 'Reforma', [['', '(vários)'], ...ESTADOS_REFORMA], rf.every((e) => (e.reforma || 'novo') === (rf[0].reforma || 'novo')) ? (rf[0].reforma || 'novo') : '');
  } else {
    const ft = FERRAMENTAS[f];
    h = `<div class="ib-ferr">${ico(f)}${esc(ft?.nome || f)}${ft?.tecla ? ` <small>${ft.tecla}</small>` : ''}</div>`;
    const tp = tiposDe(app, f);
    if (tp && tp[0]?.length) h += sel('ibTipo', '', tp[0].map((t) => [t.id, t.name]), tp[1].type);
    const mt = metodosDe(app, f);
    if (mt) h += `<div class="ib-metodo" role="radiogroup">${mt.map((x) => `<button data-met="${x.id}" class="${x.ativo() ? 'ativo' : ''}" title="${esc(x.rot)}">${ico(x.icone)}</button>`).join('')}</div>`;
    const md = medidaDe(app, f);
    if (md) h += num('ibMedida', md[0], md[1](), md[3]);
    if (f === 'selecionar') h += '<span class="ib-campo">Clique num elemento · Shift soma · arraste para selecionar por área</span>';
  }
  // botão de Definições (ArchiCAD: o ícone da ferramenta na Caixa de Informações abre as definições · Ctrl T)
  if (!app.emPrancha && (selc.length || FERRAMENTA_CLASSE[f])) h = `<button class="ib-def" id="ibDef" title="Definições do elemento · favoritos (Ctrl T)">${ico('definicoes')}</button>` + h;
  box.innerHTML = h;
  const bd = box.querySelector('#ibDef'); if (bd) bd.onclick = () => abrirDefinicoes(app.ui);
  // ligações
  const tp = tiposDe(app, f), md = medidaDe(app, f), mt = metodosDe(app, f);
  const q = (id) => box.querySelector('#' + id);
  if (q('ibTipo')) q('ibTipo').onchange = (ev) => { tp[1].type = ev.target.value; app.ui.inspetor(); };
  if (q('ibMedida')) q('ibMedida').onchange = (ev) => { const t = ev.target.value.trim(); const v = t === '' ? null : parseNum(t); if (t === '' || !isNaN(v)) { md[2](v); app.ui.inspetor(); } };
  box.querySelectorAll('[data-met]').forEach((b) => (b.onclick = () => { mt.find((x) => x.id === b.dataset.met)?.fazer(); desenharInfobox(app); app.ui.inspetor(); app.pedirDesenho(); }));
  if (selc.length === 1) {
    const id = selc[0].id;
    if (q('ibTipoSel')) q('ibTipoSel').onchange = (ev) => m.operar('Tipo', (d) => { d.elements[id].type = ev.target.value; });
    if (q('ibNivelSel')) q('ibNivelSel').onchange = (ev) => m.operar('Nível', (d) => { d.elements[id].level = ev.target.value; });
  }
  if (q('ibCamadaSel')) q('ibCamadaSel').onchange = (ev) => { const v = ev.target.value; if (v) m.operar('Camada', (d) => selc.forEach((e) => { if (e.cls !== 'opening') d.elements[e.id].layer = v; })); };
  if (q('ibReforma')) q('ibReforma').onchange = (ev) => { const v = ev.target.value; if (v) m.operar('Reforma', (d) => selc.forEach((e) => { if (REFORMA_CLS.has(e.cls)) d.elements[e.id].reforma = v; })); };
  // a edição acende com seleção
  $('#barraEdicao')?.classList.toggle('visivel', selc.length > 0);
}
