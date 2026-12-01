// CAIXA DE FERRAMENTAS em pé, à esquerda, como a Toolbox do ArchiCAD:
// seções recolhíveis (Seleção, Modelagem, Desenho livre, Ponto de vista, Documentação, Eixos e guias, Paramétrico),
// duas colunas com o nome de cada ferramenta. As previstas ficam em "+ n em breve", com a versão.
// Barra de edição: à direita da barra de informações (como Arrastar · Rotacionar · Espelhar · Multiplicar no ArchiCAD).

import { GRUPOS, FERRAMENTAS, EDICAO, PERFIS_CAIXA } from './catalogo.js';
import { icone } from './icones.js';

const $ = (s) => document.querySelector(s);
const ico = icone;
const CHAVE = 'bimvos-studio:caixa';
const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } };
const gravar = (s) => { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch { /* sem armazenamento */ } };

function botao(id) {
  const f = FERRAMENTAS[id];
  const dica = `${f.nome}${f.tecla ? ` (${f.tecla})` : ''}${f.desc ? ' · ' + f.desc : ''}${f.pronta ? '' : ` · chega na ${f.versao}`}`;
  return `<button data-f="${id}"${f.pronta ? '' : ' disabled'} title="${dica}">${ico(id)}<span>${f.curto || f.nome}</span>${f.pronta ? '' : `<em>${f.versao}</em>`}</button>`;
}

export function montarCaixa(app) {
  const est = ler();
  est.abertas ||= Object.fromEntries(GRUPOS.map((g) => [g.id, g.id !== 'parametrico']));
  const dock = $('#dock');
  const perfil = PERFIS_CAIXA[est.perfil] ? est.perfil : 'completo', P = PERFIS_CAIXA[perfil];
  const grupos = P.grupos ? P.grupos.map((g) => (typeof g === 'string' ? GRUPOS.find((x) => x.id === g) : g)).filter(Boolean) : GRUPOS;
  est.abertas[grupos.find((g) => !(g.id in est.abertas))?.id] ??= true;
  const seletor = `<div class="perfil-caixa"><select id="perfilCaixa" title="Perfil da caixa de ferramentas">${Object.entries(PERFIS_CAIXA).map(([k, p]) => `<option value="${k}"${k === perfil ? ' selected' : ''}>${p.nome}</option>`).join('')}</select></div>`;
  // Interiores: a biblioteca de mobiliário fica na própria caixa, por categoria
  const objs = app.modelo?.doc?.objectTypes || [];
  const biblioteca = P.biblioteca ? `<section class="secao aberta" data-g="biblio"><button class="cab-secao"><i>›</i>Biblioteca</button><div class="biblio-caixa">${[...new Set(objs.map((o) => o.cat))].map((cat) => `<div class="biblio-cat">${cat}</div>${objs.filter((o) => o.cat === cat).map((o) => `<button data-obj="${o.id}" title="${o.name} · ${o.w} × ${o.d} m">${o.name}</button>`).join('')}`).join('')}</div></section>` : '';
  dock.innerHTML = seletor + grupos.map((g) => {
    const prontas = g.ferramentas.filter((id) => FERRAMENTAS[id].pronta), breve = g.ferramentas.filter((id) => !FERRAMENTAS[id].pronta);
    const verTudo = est.tudo?.[g.id];
    return `<section class="secao${est.abertas[g.id] !== false ? ' aberta' : ''}" data-g="${g.id}">
      <button class="cab-secao" title="${g.nome}${g.ref ? ' · como no ' + g.ref : ''}"><i>›</i>${g.nome}</button>
      <div class="grade-ferr">${prontas.map(botao).join('')}${verTudo ? breve.map(botao).join('') : ''}${breve.length ? `<button class="ver-mais" data-mais="${g.id}">${verTudo ? 'mostrar menos' : `+ ${breve.length} em breve`}</button>` : ''}</div>
    </section>`;
  }).join('') + biblioteca;
  dock.querySelector('#perfilCaixa').onchange = (e) => { est.perfil = e.target.value; gravar(est); montarCaixa(app); app.aviso(`Perfil da caixa: ${PERFIS_CAIXA[est.perfil].nome}`); };
  // duplo clique na ferramenta abre as definições dela (como no ArchiCAD)
  dock.ondblclick = (e) => { const b = e.target.closest('button[data-f]'); if (b && !b.disabled) { app.ferramentas.usar(b.dataset.f); import('./definicoes.js').then((d) => d.abrirDefinicoes(app.ui)); } };
  dock.onclick = (e) => {
    const cab = e.target.closest('.cab-secao');
    if (cab) { const s = cab.parentElement; s.classList.toggle('aberta'); est.abertas[s.dataset.g] = s.classList.contains('aberta'); gravar(est); return; }
    const mais = e.target.closest('[data-mais]');
    if (mais) { est.tudo ||= {}; est.tudo[mais.dataset.mais] = !est.tudo[mais.dataset.mais]; gravar(est); montarCaixa(app); app.ui?.ferramentaMudou?.(app.ferramentas?.nomeAtual); return; }
    const ob = e.target.closest('button[data-obj]');
    if (ob) { app.opcoesObjeto.type = ob.dataset.obj; app.ferramentas.usar('objeto'); app.ui?.inspetor?.(); return; }
    const b = e.target.closest('button[data-f]');
    if (b && !b.disabled) app.ferramentas.usar(b.dataset.f);
  };
  // barra de edição
  const bar = $('#barraEdicao');
  bar.innerHTML = EDICAO.map((d) => d === '|' ? '<div class="div"></div>'
    : `<button data-f="${d[0]}" title="${d[1]} (${d[2]})">${ico(d[0])}<span>${d[1]}</span></button>`).join('');
  bar.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f === 'apagar') app.apagarSelecao(); else app.ferramentas.usar(b.dataset.f); };
}
