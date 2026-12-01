// Propriedades personalizadas e classificação no painel Informações (Gestor de Propriedades e de Classificação do ArchiCAD).
// Valores ficam em e.props[idDaDefinição] e e.classif[idDoSistema] = código; tudo vai para o IFC.

import { fmt, parseNum } from '../math.js';
import { classesDaPropriedade } from '../atributos.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function htmlPropriedades(m, e) {
  const at = m.doc.atributos;
  if (!at || ['dim', 'section', 'anot', 'guia'].includes(e.cls)) return '';
  const defs = at.propriedades.filter((d) => classesDaPropriedade(d, e.cls));
  let h = '';
  const grupos = [...new Set(defs.map((d) => d.grupo || 'Geral'))];
  for (const g of grupos) {
    h += `<div class="grupo-tit">${esc(String(g).toUpperCase())}</div>`;
    for (const d of defs.filter((x) => (x.grupo || 'Geral') === g)) {
      const v = e.props?.[d.id];
      if (d.tipo === 'bool') h += `<label class="campo"><span>${esc(d.nome)}</span><select data-prop="${d.id}"><option value="">—</option><option value="1"${v === true ? ' selected' : ''}>Sim</option><option value="0"${v === false ? ' selected' : ''}>Não</option></select></label>`;
      else if (d.tipo === 'lista') h += `<label class="campo"><span>${esc(d.nome)}</span><select data-prop="${d.id}"><option value="">—</option>${(d.opcoes || []).map((o) => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
      else h += `<label class="campo"><span>${esc(d.nome)}</span><input data-prop="${d.id}" value="${esc(v == null ? '' : d.tipo === 'numero' ? fmt(v) : v)}"></label>`;
    }
  }
  h += '<div class="grupo-tit">CLASSIFICAÇÃO</div>';
  for (const s of at.classificacoes) {
    const v = e.classif?.[s.id] || '';
    h += s.itens.length
      ? `<label class="campo"><span>${esc(s.nome)}</span><select data-classif="${s.id}"><option value="">—</option>${s.itens.map(([c, n]) => `<option value="${esc(c)}"${c === v ? ' selected' : ''}>${esc(c)} · ${esc(n)}</option>`).join('')}</select></label>`
      : `<label class="campo"><span>${esc(s.nome)}</span><input data-classif="${s.id}" value="${esc(v)}" placeholder="código (importe a tabela no Gestor de atributos)"></label>`;
  }
  return `<div class="grupo props-el">${h}</div>`;
}

export function ligarPropriedades(app, box, e) {
  const m = app.modelo, id = e.id, at = m.doc.atributos;
  box.querySelectorAll('[data-prop]').forEach((x) => (x.onchange = () => {
    const d = at.propriedades.find((p) => p.id === x.dataset.prop);
    let v = x.value.trim();
    if (v === '') v = null;
    else if (d.tipo === 'numero') { v = parseNum(v); if (isNaN(v)) return; }
    else if (d.tipo === 'bool') v = v === '1';
    m.operar(d.nome, (doc) => { const el = doc.elements[id]; el.props ||= {}; if (v == null) delete el.props[d.id]; else el.props[d.id] = v; });
  }));
  box.querySelectorAll('[data-classif]').forEach((x) => (x.onchange = () => {
    const v = x.value.trim();
    m.operar('Classificação', (doc) => { const el = doc.elements[id]; el.classif ||= {}; if (v) el.classif[x.dataset.classif] = v; else delete el.classif[x.dataset.classif]; });
  }));
}
