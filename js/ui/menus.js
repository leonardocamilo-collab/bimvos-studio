// Barra de menus, montada a partir do catálogo. Cada comando aponta para uma ação do app.

import { MENUS, FERRAMENTAS } from './catalogo.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function comandos(app, ui) {
  return {
    novo: () => app.novo(), exemplo: () => app.exemplo(), abrir: () => $('#arquivo').click(), salvar: () => app.salvarArquivo(),
    importarSkp: () => $('#arquivoSkp').click(), ifc: () => ui.dialogoIFC(), pdf: () => ui.dialogoPDF(),
    png: () => { app.renderer.desenhar(); app.canvas.toBlob((b) => app.baixar(app.nomeArquivo('.png'), b, 'image/png')); },
    desfazer: () => { const r = app.modelo.undo(); if (r) app.aviso('Desfeito: ' + r); },
    refazer: () => { const r = app.modelo.redo(); if (r) app.aviso('Refeito: ' + r); },
    selTudo: () => { app.selecao = new Set(app.modelo.elementos.filter((x) => x.cls !== 'opening' && app.modelo.visivel(x) && !app.modelo.travado(x)).map((x) => x.id)); app.selecionar(null, true); },
    apagar: () => app.apagarSelecao(),
    vista3d: () => app.modo('3d'), vistaPlanta: () => app.modo('planta'),
    enquadrar: () => (app.renderer.modo === 'corte' ? app.renderer.enquadrarCorte(app.caixa()) : app.enquadrar()),
    sol: () => app.ligarSol(!app.renderer.sol.ativo), salvarVista: () => app.salvarVista(),
    painelNavegador: () => document.body.classList.toggle('sem-navegador'), painelBandeja: () => document.body.classList.toggle('sem-bandeja'),
    novaFolha: () => app.novaFolha(), projetoLegal: () => app.projetoLegal(), publicar: () => app.publicarCaderno(),
    quadroAreas: () => ui.dialogoQuadro('areas'), quadroEsquadrias: () => ui.dialogoQuadro('esquadrias'), estatisticas: () => ui.dialogoQuadro('legal'),
    local: () => ui.dialogoProjeto(), materiais: () => ui.dialogoMateriais(),
    eixoReset: () => app.modelo.operar('Eixo de trabalho', (d) => { d.workAxes = { origin: [0, 0], angle: 0 }; }),
    atalhos: () => ui.dialogoAtalhos(), catalogo: () => ui.dialogoCatalogo(), sobre: () => $('#dlgLicenca').showModal(),
  };
}

export function montarMenus(app, ui) {
  const cmds = comandos(app, ui);
  const barra = $('#menus');
  const item = (it) => {
    if (it === '-') return '<hr>';
    let [id, rotulo, tecla, versao] = it;
    if (id.startsWith('ferramenta:')) {
      const f = FERRAMENTAS[id.slice(11)];
      rotulo = f.nome; tecla = f.tecla || ''; versao = f.pronta ? '' : f.versao;
    }
    if (id.startsWith('edicao:')) versao = '';
    const pronto = !versao;
    return `<button data-cmd="${esc(id)}"${pronto ? '' : ' disabled'}><span>${esc(rotulo)}</span>${pronto ? (tecla ? `<kbd>${esc(tecla)}</kbd>` : '') : `<em>${esc(versao)}</em>`}</button>`;
  };
  barra.innerHTML = MENUS.map((m) => `<div class="menu-wrap"><button class="menu-bt" data-menu="${m.id}">${esc(m.nome)}</button><div class="menu" id="menu-${m.id}">${m.itens.map(item).join('')}</div></div>`).join('');
  const fechar = () => barra.querySelectorAll('.menu').forEach((x) => x.classList.remove('aberto'));
  let aberto = false;
  barra.querySelectorAll('.menu-bt').forEach((b) => {
    b.onclick = (e) => { e.stopPropagation(); const m = $('#menu-' + b.dataset.menu), ja = m.classList.contains('aberto'); fechar(); if (!ja) { m.classList.add('aberto'); aberto = true; } else aberto = false; };
    b.onmouseenter = () => { if (aberto && !$('#menu-' + b.dataset.menu).classList.contains('aberto')) { fechar(); $('#menu-' + b.dataset.menu).classList.add('aberto'); } };
  });
  document.addEventListener('click', () => { fechar(); aberto = false; });
  barra.querySelectorAll('[data-cmd]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation(); fechar(); aberto = false;
    const id = b.dataset.cmd;
    if (id.startsWith('ferramenta:')) return app.ferramentas.usar(id.slice(11));
    if (id.startsWith('edicao:')) return app.ferramentas.usar(id.slice(7));
    cmds[id]?.();
  }));
}
