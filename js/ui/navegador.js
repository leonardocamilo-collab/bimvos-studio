// NAVEGADOR (à esquerda), como o do ArchiCAD: quatro mapas ligados entre si.
//  Projeto  → pontos de vista do modelo (plantas por nível, cortes, fachadas, 3D, listas)
//  Vistas   → vistas salvas: câmera + camadas visíveis de cada uma
//  Pranchas → caderno de pranchas
//  Publicar → conjuntos de saída (PDF, IFC, arquivo do projeto)

import { NAVEGADOR } from './catalogo.js';
import { fmt } from '../math.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const item = (attrs, nome, meta, ativo, extra = '') => `<li ${attrs} class="${ativo ? 'ativo' : ''}${extra}"><span>${nome}</span><span class="meta">${meta}</span></li>`;
const grupo = (nome, botao = '') => `<li class="grupo-mapa${botao ? ' grupo-acao' : ''}"><span>${nome}</span>${botao}</li>`;

export function montarNavegador(ui) {
  const abas = $('#abasNav');
  abas.innerHTML = NAVEGADOR.map((a) => `<button data-aba="${a.id}" title="${a.desc}">${a.nome}</button>`).join('');
  abas.onclick = (e) => { const b = e.target.closest('button'); if (b) { ui.abaNav = b.dataset.aba; desenharNavegador(ui); } };
  ui.abaNav ||= 'projeto';
}

export function desenharNavegador(ui) {
  const app = ui.app, m = app.modelo, d = m.doc;
  const aba = ui.abaNav || 'projeto', def = NAVEGADOR.find((a) => a.id === aba);
  document.querySelectorAll('#abasNav button').forEach((b) => b.classList.toggle('ativo', b.dataset.aba === aba));
  $('#tituloNav').textContent = def.titulo;
  const va = app.vistaAtual, modo = app.renderer.modo;
  let h = '';
  if (aba === 'projeto') {
    const secs = app.secoes();
    h = grupo('Plantas · níveis', '<button class="mini" data-x="novoNivel" title="Novo nível (dois cliques numa planta editam nome e cota)">+</button>') +
      m.niveisOrdenados().reverse().map((l) => item(`data-v="planta" data-n="${l.id}"`, esc(l.name), `${l.elevation >= 0 ? '+' : ''}${fmt(l.elevation)}`, modo === 'planta' && l.id === app.nivelAtualId && !app.emPrancha)).join('') +
      grupo('Cortes') + (secs.filter((s) => s.kind !== 'fachada').map((s) => item(`data-v="corte" data-s="${s.id}"`, esc(s.name), 'corte', modo === 'corte' && va?.id === s.id)).join('') || '<li class="vazia"><span>Ferramenta Corte (N)</span></li>') +
      grupo('Fachadas') + secs.filter((s) => s.kind === 'fachada').map((s) => item(`data-v="corte" data-s="${s.id}"`, esc(s.name), 'fachada', modo === 'corte' && va?.id === s.id)).join('') +
      grupo('3D') + item('data-v="3d"', 'Perspectiva', '', modo === '3d' && !app.vistaSalva && !app.emPrancha) +
      grupo('Listas e quadros') + item('data-v="quadro" data-q="areas"', 'Quadro de áreas', '') + item('data-v="quadro" data-q="esquadrias"', 'Quadro de esquadrias', '') +
      item('data-v="quadro" data-q="legal"', 'Estatísticas do projeto', '');
  }
  if (aba === 'vistas') {
    const vs = d.views || [];
    h = grupo('Vistas salvas', '<button class="mini" data-x="salvarVista" title="Salvar a vista atual (câmera e camadas)">+</button>') +
      (vs.length ? vs.map((v) => item(`data-v="salva" data-w="${v.id}"`, esc(v.name), v.layers ? `${Object.values(v.layers).filter(Boolean).length} cam.` : 'vista', modo === '3d' && app.vistaSalva === v.id && !app.emPrancha)).join('')
        : '<li class="vazia"><span>Enquadre o modelo e use + para guardar a câmera e as camadas visíveis</span></li>');
  }
  if (aba === 'pranchas') {
    h = grupo('Caderno de pranchas', '<button class="mini" data-x="novaFolha" title="Nova prancha">+</button>') +
      ((d.sheets || []).map((f) => item(`data-v="folha" data-f="${f.id}"`, `${esc(f.numero)} · ${esc(f.nome)}`, f.formato, app.emPrancha && app.folhaAtual === f.id)).join('') || '<li class="vazia"><span>Nenhuma prancha ainda</span></li>') +
      grupo('Montagem automática') + item('data-v="legal"', '⚙︎ Montar Projeto legal', '', false, ' acao-mapa') +
      grupo('Prancha-modelo') + item('data-v="breve"', 'Carimbo e moldura da BIMVOS', '0.6', false, ' em-breve');
  }
  if (aba === 'publicar') {
    const n = (d.sheets || []).length;
    h = grupo('Documentação') + item('data-v="publicar"', 'Caderno de pranchas (PDF)', n ? `${n} pr.` : '—', false, n ? '' : ' em-breve') + item('data-v="pdf"', 'Plantas e cortes avulsos (PDF)', '') +
      grupo('Modelo BIM') + item('data-v="ifc" data-e="IFC2X3"', 'IFC 2x3', 'CV 2.0') + item('data-v="ifc" data-e="IFC4"', 'IFC 4', 'RV 1.2') + item('data-v="ifc" data-e="IFC4X3"', 'IFC 4.3', 'ADD2') +
      grupo('Projeto') + item('data-v="salvar"', 'Arquivo do projeto (.bimvos)', '') + item('data-v="png"', 'Imagem da vista atual (PNG)', '') +
      grupo('Em breve') + item('data-v="breve"', 'DWG/DXF das plantas', '0.7', false, ' em-breve') + item('data-v="breve"', 'Enviar ao SketchUp (plugin)', '0.6', false, ' em-breve');
  }
  const ul = $('#mapaProjeto');
  ul.innerHTML = h;
  ul.querySelectorAll('[data-x]').forEach((b) => (b.onclick = (ev) => {
    ev.stopPropagation();
    if (b.dataset.x === 'novaFolha') app.novaFolha();
    if (b.dataset.x === 'salvarVista') app.salvarVista();
    if (b.dataset.x === 'novoNivel') m.operar('Novo nível', (dd) => {
      const top = [...dd.levels].sort((a, c) => c.elevation - a.elevation)[0];
      dd.levels.push({ id: 'N' + dd.seq++, name: `Nível ${dd.levels.length}`, elevation: Math.round((top.elevation + 3) * 100) / 100, height: 2.8 });
    });
  }));
  ul.querySelectorAll('li[data-v]').forEach((li) => (li.onclick = () => {
    const v = li.dataset.v;
    if (v === 'breve') return;
    if (['planta', 'corte', '3d', 'salva'].includes(v)) app.vistaSalva = null;
    if (v === 'planta') { if (app.emPrancha) app.sairFolha(); if (app.renderer.modo === 'planta') { if (li.dataset.n !== app.nivelAtualId) app.mudarNivel(li.dataset.n); } else { app.nivelAtualId = li.dataset.n; app.modo('planta'); } }
    if (v === 'corte') app.abrirCorte(li.dataset.s);
    if (v === '3d') app.modo('3d');
    if (v === 'salva') app.abrirVista(li.dataset.w);
    if (v === 'quadro') ui.dialogoQuadro(li.dataset.q);
    if (v === 'folha') app.abrirFolha(li.dataset.f);
    if (v === 'legal') app.projetoLegal();
    if (v === 'publicar' && (d.sheets || []).length) app.publicarCaderno();
    if (v === 'pdf') ui.dialogoPDF();
    if (v === 'ifc') app.exportarIFC(li.dataset.e);
    if (v === 'salvar') app.salvarArquivo();
    if (v === 'png') { app.renderer.desenhar(); app.canvas.toBlob((b) => app.baixar(app.nomeArquivo('.png'), b, 'image/png')); }
  }));
  ul.querySelectorAll('li[data-v=planta]').forEach((li) => (li.ondblclick = () => ui.editarNivel(li.dataset.n)));
  ul.querySelectorAll('li[data-v=salva]').forEach((li) => (li.ondblclick = () => ui.renomearVista(li.dataset.w)));
}
