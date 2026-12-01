// ABAS DAS VISTAS ABERTAS (como as abas do ArchiCAD: [0. Térreo] [3D / Tudo] [Elevação Sul]).
// Toda vista aberta pelo Navegador, pelos menus ou pelo teclado vira uma aba; a ativa é a da vista atual.

import { icone } from './icones.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = icone;
const MAX = 8;

export function chaveAtual(app) {
  if (app.emPrancha) return 'folha:' + app.folhaAtual;
  const m = app.renderer.modo;
  if (m === 'planta') return 'planta:' + app.nivelAtualId;
  if (m === 'corte') return 'corte:' + (app.vistaAtual?.id || '');
  return app.vistaSalva ? 'salva:' + app.vistaSalva : '3d';
}

function rotulo(app, k) {
  const [t, id] = k.split(':'), d = app.modelo.doc;
  if (t === 'planta') { const l = d.levels.find((x) => x.id === id); return l ? [`Planta · ${l.name}`, 'v_planta'] : null; }
  if (t === 'corte') { const s = app.secoes().find((x) => x.id === id); return s ? [s.name, s.kind === 'fachada' ? 'v_fachada' : 'v_corte'] : null; }
  if (t === 'folha') { const f = (d.sheets || []).find((x) => x.id === id); return f ? [`${f.numero} · ${f.nome}`, 'folha'] : null; }
  if (t === 'salva') { const v = (d.views || []).find((x) => x.id === id); return v ? [v.name, 'v_3d'] : null; }
  return [app.renderer.cam.orto ? '3D · Axonometria' : '3D · Tudo', 'v_3d'];
}

export function abrirChave(app, k) {
  const [t, id] = k.split(':');
  if (t !== 'folha' && app.emPrancha) app.sairFolha();
  app.vistaSalva = null;
  if (t === 'planta') { app.nivelAtualId = id; app.modo('planta'); }
  else if (t === 'corte') app.abrirCorte(id);
  else if (t === 'folha') app.abrirFolha(id);
  else if (t === 'salva') app.abrirVista(id);
  else app.modo('3d');
}

export function desenharAbas(app) {
  const el = $('#abasVistas');
  if (!el) return;
  app.abas ||= [];
  const atual = chaveAtual(app);
  app.abas = app.abas.filter((k) => rotulo(app, k)); // some o que foi apagado
  if (!app.abas.includes(atual)) { app.abas.push(atual); while (app.abas.length > MAX) app.abas.splice(app.abas.findIndex((k) => k !== atual), 1); }
  el.innerHTML = app.abas.map((k) => { const [n, i] = rotulo(app, k); return `<div class="aba-vista${k === atual ? ' ativa' : ''}" data-k="${esc(k)}" role="tab" title="${esc(n)}">${ico(i)}<span>${esc(n)}</span><button title="Fechar a aba">×</button></div>`; }).join('');
  el.querySelectorAll('.aba-vista').forEach((a) => {
    a.onclick = (ev) => {
      const k = a.dataset.k;
      if (ev.target.closest('button')) { fecharAba(app, k); return; }
      if (k !== chaveAtual(app)) abrirChave(app, k);
    };
    a.onauxclick = (ev) => { if (ev.button === 1) fecharAba(app, a.dataset.k); };
  });
}

export function fecharAba(app, k) {
  const i = app.abas.indexOf(k);
  if (i < 0 || app.abas.length === 1) return;
  app.abas.splice(i, 1);
  if (k === chaveAtual(app)) abrirChave(app, app.abas[Math.max(0, i - 1)]);
  else desenharAbas(app);
}

export function fecharOutras(app) { app.abas = [chaveAtual(app)]; desenharAbas(app); }
