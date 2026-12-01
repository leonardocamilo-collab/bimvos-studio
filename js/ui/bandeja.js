// BANDEJA (à direita), como a Default Tray do SketchUp: painéis recolhíveis empilhados.
// Informações (Info Box do ArchiCAD · Entity Info do SketchUp) fica sempre em cima;
// os demais abrem e fecham, e o estado fica guardado no navegador.

import { PAINEIS } from './catalogo.js';
import { CATEGORIAS_AMBIENTE, CLASSES } from '../model.js';
import { quantitativos } from '../geom.js';
import { fmt } from '../math.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CHAVE = 'bimvos-studio:bandeja';

const ICO_OLHO = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const ICO_TRAVA = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

// conteúdo fixo de cada painel (o corpo é preenchido em desenharBandeja)
const CORPO = {
  info: '<div id="inspetor" class="inspetor"></div>',
  camadas: '<div class="barra-painel combo"><select id="comboCamadas" aria-label="Combinação de camadas" title="Combinação de camadas"></select><button class="mini" id="bSalvarCombo" title="Guardar as camadas visíveis como combinação">⊕</button><button class="mini" id="bNovaCamada" title="Nova camada">+</button></div><ul id="listaCamadas" class="lista camadas"></ul>',
  estrutura: '<ul id="arvore" class="lista arvore"></ul>',
  materiais: '<div class="barra-painel"><button class="botao pequeno" id="bEditarMat">Editar…</button></div><ul id="listaMateriais" class="lista"></ul>',
  biblioteca: '<div id="listaBiblioteca" class="bib-bandeja"></div>',
  ambientes: '<ul id="listaAmbientes" class="lista ambientes"></ul>',
  quantitativos: '<div id="quantitativos" class="quant"></div>',
};

function lerEstado() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } }
function gravarEstado(s) { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch { /* sem armazenamento */ } }

export function montarBandeja(ui) {
  const est = lerEstado();
  ui.paineisAbertos = Object.fromEntries(PAINEIS.map((p) => [p.id, est[p.id] ?? p.aberto]));
  $('#bandeja').innerHTML = PAINEIS.map((p) => `<section class="painel${ui.paineisAbertos[p.id] ? ' aberto' : ''}" data-p="${p.id}">
    <button class="cab-painel" title="${p.ref}"><i>›</i><span>${p.nome.toUpperCase()}</span><small id="cont-${p.id}"></small></button>
    <div class="corpo-painel">${CORPO[p.id]}</div></section>`).join('');
  $('#bandeja').querySelectorAll('.cab-painel').forEach((b) => (b.onclick = () => {
    const sec = b.parentElement, id = sec.dataset.p;
    ui.paineisAbertos[id] = !ui.paineisAbertos[id];
    sec.classList.toggle('aberto', ui.paineisAbertos[id]);
    gravarEstado(ui.paineisAbertos);
  }));
  $('#bNovaCamada').onclick = () => ui.app.modelo.operar('Nova camada', (d) => { d.layers.push({ id: 'L-' + d.seq++, name: `Camada ${d.layers.length + 1}`, grupo: 'Outras', visible: true, locked: false }); });
  $('#bEditarMat').onclick = () => ui.dialogoMateriais();
}

export function abrirPainel(ui, id) {
  ui.paineisAbertos[id] = true;
  document.querySelector(`#bandeja .painel[data-p="${id}"]`)?.classList.add('aberto');
  gravarEstado(ui.paineisAbertos);
}

export function desenharBandeja(ui) {
  const app = ui.app, m = app.modelo, d = m.doc;
  const geos = app.geos || new Map();
  const cont = (id, t) => { const el = $('#cont-' + id); if (el) el.textContent = t; };

  // ---- camadas: em pastas, com combinações (como no ArchiCAD) ----
  const combos = d.layerCombos || [];
  const bate = (c) => d.layers.every((l) => (l.visible !== false) === (!c.on || c.on.includes(l.id)));
  const cAtual = combos.find(bate);
  $('#comboCamadas').innerHTML = (cAtual ? '' : '<option value="">(personalizada)</option>') + combos.map((c) => `<option value="${c.id}"${c === cAtual ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  $('#comboCamadas').onchange = (ev) => { const c = combos.find((x) => x.id === ev.target.value); if (c) m.operar('Combinação de camadas', (dd) => { for (const l of dd.layers) l.visible = !c.on || c.on.includes(l.id); }); };
  $('#bSalvarCombo').onclick = () => {
    const nome = `Combinação ${combos.length + 1}`;
    m.operar('Nova combinação', (dd) => { dd.layerCombos ||= []; dd.layerCombos.push({ id: 'CB-' + dd.seq++, name: nome, on: dd.layers.filter((l) => l.visible !== false).map((l) => l.id) }); });
    app.aviso(`${nome} guardada · dois cliques no nome da pasta… ou renomeie em Projeto → Combinações`);
  };
  const pastas = [...new Set(d.layers.map((l) => l.grupo || 'Outras'))];
  ui.pastasFechadas ||= new Set();
  $('#listaCamadas').innerHTML = pastas.map((p) => {
    const ls = d.layers.filter((l) => (l.grupo || 'Outras') === p), vis = ls.filter((l) => l.visible !== false).length, fech = ui.pastasFechadas.has(p);
    return `<li class="pasta-cam${fech ? '' : ' aberta'}" data-pasta="${esc(p)}"><span><i>›</i>${esc(p)}</span><span class="meta">${vis}/${ls.length}</span>
      <button class="mini olho${vis ? '' : ' off'}" data-x="pvis" title="Mostrar/ocultar a pasta">${ICO_OLHO}</button></li>` +
      (fech ? '' : ls.map((l) => {
        const n = m.elementos.filter((e) => e.layer === l.id).length;
        return `<li data-l="${l.id}" class="cam${l.visible === false ? ' apagada' : ''}"><span class="nome-c">${esc(l.name)}</span><span class="meta">${n}</span>
          <button class="mini olho${l.visible === false ? ' off' : ''}" data-x="vis" title="Mostrar/ocultar">${ICO_OLHO}</button>
          <button class="mini trava${l.locked ? ' on' : ''}" data-x="trava" title="Travar/destravar">${ICO_TRAVA}</button></li>`;
      }).join(''));
  }).join('');
  cont('camadas', `${d.layers.filter((l) => l.visible !== false).length}/${d.layers.length}`);
  $('#listaCamadas').querySelectorAll('li.pasta-cam').forEach((li) => {
    const p = li.dataset.pasta;
    li.onclick = (ev) => {
      if (ev.target.closest('[data-x=pvis]')) { const ls = d.layers.filter((l) => (l.grupo || 'Outras') === p), ligar = !ls.some((l) => l.visible !== false); m.operar('Mostrar pasta', (dd) => dd.layers.forEach((l) => { if ((l.grupo || 'Outras') === p) l.visible = ligar; })); return; }
      if (ui.pastasFechadas.has(p)) ui.pastasFechadas.delete(p); else ui.pastasFechadas.add(p);
      desenharBandeja(ui);
    };
  });
  $('#listaCamadas').querySelectorAll('li.cam').forEach((li) => {
    const id = li.dataset.l;
    li.querySelectorAll('button').forEach((b) => (b.onclick = (ev) => {
      ev.stopPropagation();
      m.operar(b.dataset.x === 'vis' ? 'Mostrar camada' : 'Travar camada', (dd) => { const l = dd.layers.find((x) => x.id === id); if (b.dataset.x === 'vis') l.visible = l.visible === false; else l.locked = !l.locked; });
      for (const sid of [...app.selecao]) { const e = m.el(sid); if (e && (!m.visivel(e) || m.travado(e))) app.selecao.delete(sid); }
    }));
    li.onclick = () => { app.selecao = new Set(m.elementos.filter((e) => e.layer === id && m.visivel(e) && !m.travado(e)).map((e) => e.id)); app.selecionar(null, true); };
    li.ondblclick = () => ui.renomearCamada(id);
  });

  // ---- estrutura (Outliner): nível → classe → elementos ----
  ui.arvoreAberta ||= new Set([app.nivelAtualId]);
  const ORDEM = ['wall', 'column', 'beam', 'slab', 'opening', 'object', 'zone', 'mass', 'mesh', 'section', 'dim'];
  const nomeEl = (e) => e.name || (e.cls === 'zone' ? `${e.number} · ${e.name}` : e.cls === 'opening' ? e.type : e.type || CLASSES[e.cls]?.nome || e.cls) + ` · ${e.id}`;
  const nivelDe = (e) => e.level ?? m.el(e.wall)?.level;
  const linhasArv = [];
  for (const l of m.niveisOrdenados().reverse()) {
    const els = m.elementos.filter((e) => nivelDe(e) === l.id);
    const aberto = ui.arvoreAberta.has(l.id);
    linhasArv.push(`<li class="arv-n${aberto ? ' aberto' : ''}" data-arv="${l.id}"><span><i>›</i>${esc(l.name)}</span><span class="meta">${els.length}</span></li>`);
    if (!aberto) continue;
    for (const c of ORDEM) {
      const doTipo = els.filter((e) => e.cls === c);
      if (!doTipo.length) continue;
      const chave = l.id + ':' + c, ab = ui.arvoreAberta.has(chave);
      linhasArv.push(`<li class="arv-c${ab ? ' aberto' : ''}" data-arv="${chave}" data-sel="${c}" data-niv="${l.id}"><span><i>›</i>${esc(CLASSES[c]?.plural || CLASSES[c]?.nome || c)}</span><span class="meta">${doTipo.length}</span></li>`);
      if (ab) for (const e of doTipo) linhasArv.push(`<li class="arv-e${app.selecao.has(e.id) ? ' ativo' : ''}${m.visivel(e) ? '' : ' apagada'}" data-e="${e.id}"><span>${esc(nomeEl(e))}</span></li>`);
    }
  }
  $('#arvore').innerHTML = linhasArv.join('') || '<li class="vazia"><span>Modelo vazio</span></li>';
  cont('estrutura', m.elementos.length);
  $('#arvore').querySelectorAll('li[data-arv]').forEach((li) => (li.onclick = (ev) => {
    const k = li.dataset.arv;
    if (ev.target.closest('i') || !li.dataset.sel) { if (ui.arvoreAberta.has(k)) ui.arvoreAberta.delete(k); else ui.arvoreAberta.add(k); desenharBandeja(ui); return; }
    app.selecao = new Set(m.elementos.filter((e) => e.cls === li.dataset.sel && nivelDe(e) === li.dataset.niv && m.visivel(e) && !m.travado(e)).map((e) => e.id));
    app.selecionar(null, true);
  }));
  $('#arvore').querySelectorAll('li[data-e]').forEach((li) => (li.onclick = (ev) => app.selecionar(li.dataset.e, ev.shiftKey)));

  // ---- materiais ----
  $('#listaMateriais').innerHTML = d.materials.map((x) => `<li><span><i class="pinta" style="background:${esc(x.color)}"></i>${esc(x.name)}</span><span class="meta">${x.priority}</span></li>`).join('');
  cont('materiais', d.materials.length);

  // ---- biblioteca ----
  const cats = [...new Set(d.objectTypes.map((t) => t.cat))];
  $('#listaBiblioteca').innerHTML = cats.map((c) => `<div class="grupo-tit">${esc(String(c).toUpperCase())}</div><div class="biblioteca">` +
    d.objectTypes.filter((t) => t.cat === c).map((t) => `<button class="item-bib${t.id === app.opcoesObjeto?.type ? ' ativo' : ''}" data-obj="${t.id}"><span>${esc(t.name)}</span><small>${fmt(t.w)} × ${fmt(t.d)}</small></button>`).join('') + '</div>').join('');
  cont('biblioteca', d.objectTypes.length);
  $('#listaBiblioteca').querySelectorAll('[data-obj]').forEach((b) => (b.onclick = () => { app.opcoesObjeto.type = b.dataset.obj; app.ferramentas.usar('objeto'); desenharBandeja(ui); }));

  // ---- ambientes (quadro de áreas do nível) ----
  const zs = m.elementos.filter((e) => e.cls === 'zone' && e.level === app.nivelAtualId).sort((a, b) => String(a.number).localeCompare(String(b.number)));
  const tot = zs.reduce((s, e) => s + (geos.get(e.id)?.area || 0), 0);
  $('#listaAmbientes').innerHTML = zs.length ? zs.map((e) => `<li data-z="${e.id}" class="${app.selecao.has(e.id) ? 'ativo' : ''}"><span><i class="pinta" style="background:${(CATEGORIAS_AMBIENTE.find((c) => c[0] === e.cat) || CATEGORIAS_AMBIENTE[0])[2]}"></i>${esc(e.number)} · ${esc(e.name)}</span><span class="meta">${fmt(geos.get(e.id)?.area || 0)} m²</span></li>`).join('') +
    `<li class="total"><span>Total do nível</span><span class="meta">${fmt(tot)} m²</span></li>` : '<li class="vazia"><span>Use Ambiente (Z) e clique dentro das paredes</span></li>';
  cont('ambientes', zs.length ? `${fmt(tot)} m²` : '');
  $('#listaAmbientes').querySelectorAll('li[data-z]').forEach((li) => (li.onclick = () => app.selecionar(li.dataset.z)));

  // ---- quantitativos ----
  const q = quantitativos(m, geos);
  const soma = (f, k) => q.filter(f).reduce((s, l) => s + (l[k] || 0), 0);
  $('#quantitativos').innerHTML = [
    ['Paredes (comprimento)', fmt(soma((l) => l.cls === 'wall', 'comprimento')) + ' m'],
    ['Paredes (área líquida)', fmt(soma((l) => l.cls === 'wall', 'area')) + ' m²'],
    ['Alvenaria (volume)', fmt(soma((l) => l.cls === 'wall', 'volume')) + ' m³'],
    ['Lajes (área)', fmt(soma((l) => l.cls === 'slab', 'area')) + ' m²'],
    ['Concreto (volume)', fmt(soma((l) => l.cls === 'slab', 'volume')) + ' m³'],
    ['Esquadrias (área)', fmt(soma((l) => l.cls === 'opening', 'area')) + ' m²'],
    ['Estrutura (volume)', fmt(soma((l) => l.cls === 'column' || l.cls === 'beam', 'volume')) + ' m³'],
    ['Ambientes (área útil)', fmt(soma((l) => l.cls === 'zone', 'area')) + ' m²'],
    ['Objetos', String(q.filter((l) => l.cls === 'object').length) + ' un'],
  ].map(([a, b]) => `<span class="q-rot">${a}</span><span class="q-val">${b}</span>`).join('');
}
