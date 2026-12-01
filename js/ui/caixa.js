// Caixa de ferramentas (embaixo, ao centro), em grupos: cada grupo mostra as ferramentas prontas
// e o seu catálogo completo (o que já existe e o que vem) num menu do próprio grupo.

import { GRUPOS, FERRAMENTAS, EDICAO } from './catalogo.js';
import { ICONES } from './icones.js';

const $ = (s) => document.querySelector(s);
const ico = (id) => `<svg viewBox="0 0 24 24">${ICONES[id] || ''}</svg>`;

export function montarCaixa(app) {
  const dock = $('#dock');
  dock.innerHTML = GRUPOS.map((g) => {
    const prontas = g.ferramentas.filter((id) => FERRAMENTAS[id].pronta);
    const todas = g.ferramentas.map((id) => {
      const f = FERRAMENTAS[id];
      return `<button data-f="${id}"${f.pronta ? '' : ' disabled'} title="${f.desc || f.nome}">${ico(id)}<span>${f.nome}</span>${f.pronta ? (f.tecla ? `<kbd>${f.tecla}</kbd>` : '') : `<em>${f.versao}</em>`}</button>`;
    }).join('');
    return `<div class="grupo-caixa" data-g="${g.id}">
      <button class="rotulo-grupo" title="${g.nome}${g.ref ? ' · como no ' + g.ref : ''}">${g.curto || g.nome}<i>▾</i></button>
      <div class="itens">${prontas.length ? '' : `<button class="previa" data-previa="${g.id}" title="${g.nome}: em breve (${FERRAMENTAS[g.ferramentas[0]].versao})">${ico(g.ferramentas[0])}<span>${g.nome.split(' ')[0]}</span></button>`}${prontas.map((id) => { const f = FERRAMENTAS[id]; return `<button data-f="${id}" title="${f.nome}${f.tecla ? ` (${f.tecla})` : ''}${f.desc ? ' · ' + f.desc : ''}">${ico(id)}<span>${f.curto || f.nome}</span>${f.tecla ? `<kbd>${f.tecla}</kbd>` : ''}</button>`; }).join('')}</div>
      <div class="pop-grupo"><div class="pop-tit">${g.nome.toUpperCase()}${g.ref ? `<small>como no ${g.ref}</small>` : ''}</div>${todas}</div>
    </div>`;
  }).join('');
  dock.addEventListener('click', (e) => {
    const rg = e.target.closest('.rotulo-grupo');
    if (rg) {
      e.stopPropagation();
      const g = rg.parentElement, ja = g.classList.contains('aberto');
      dock.querySelectorAll('.grupo-caixa').forEach((x) => x.classList.remove('aberto'));
      if (!ja) g.classList.add('aberto');
      return;
    }
    const pv = e.target.closest('button[data-previa]');
    if (pv) { e.stopPropagation(); pv.closest('.grupo-caixa').querySelector('.rotulo-grupo').click(); return; }
    const b = e.target.closest('button[data-f]');
    if (b && !b.disabled) { dock.querySelectorAll('.grupo-caixa').forEach((x) => x.classList.remove('aberto')); app.ferramentas.usar(b.dataset.f); }
  });
  document.addEventListener('click', () => dock.querySelectorAll('.grupo-caixa').forEach((x) => x.classList.remove('aberto')));

  // barra de edição
  const bar = $('#barraEdicao');
  bar.innerHTML = EDICAO.map((d) => d === '|' ? '<div class="div"></div>'
    : `<button data-f="${d[0]}" title="${d[1]} (${d[2]})">${ico(d[0])}<span>${d[1]}</span></button>`).join('');
  bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f === 'apagar') app.apagarSelecao(); else app.ferramentas.usar(b.dataset.f); });
}
