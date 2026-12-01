// Barra de menus, montada a partir do catálogo. Cada comando aponta para uma ação do app.

import { abrirBiblioteca, abrirEditor } from './biblioteca.js';
import { objetoModelo } from '../biblioteca.js';
import { MENUS, FERRAMENTAS } from './catalogo.js';
import { abrirInicio } from './inicio.js';
import { abrirPainel } from './bandeja.js';
import { fecharOutras } from './abas.js';
import { dialogoTipos } from './tipos.js';
import { abrirGestorAtributos } from './gestorAtributos.js';
import { dialogoImportarTerreno, dialogoLotePorRumos, dialogoLocalizacao } from './sitio.js';
import { lerAtalhos, teclaDe, rotulo as rotuloAtalho } from './atalhos.js';
import { abrirDefinicoes } from './definicoes.js';
import { abrirAnaliseSolar } from './painelSolar.js';
import { novoDetalheDialogo, listaDetalhes } from './editorDetalhe.js';
import { abrirBibliotecaPerfis } from './bibliotecaPerfis.js';
import { abrirConectarIA } from './conectarIA.js';
import { abrirPainelObra } from './painelObra.js';

// marcas (✓): ajudas de desenho e painéis visíveis
const PAINEL = { caixa: 'sem-caixa', navegador: 'sem-navegador', bandeja: 'sem-bandeja', infobox: 'sem-infobox', abas: 'sem-abas' };
const DESLIGADOS = new Set(['ocultarResto', 'ocultarSemelhantes']); // começam desligados
function marcado(app, k) {
  if (PAINEL[k]) return !document.body.classList.contains(PAINEL[k]);
  if (DESLIGADOS.has(k)) return app.ajudas[k] === true;
  if (k === 'planoCorte') return false;
  if (k === 'orto') return !!app.renderer.cam.orto;
  return app.ajudas[k] !== false;
}
function alternar(app, ui, k) {
  if (k === 'planoCorte') { ui.dialogoPlanoCorte(); return; }
  if (PAINEL[k]) { document.body.classList.toggle(PAINEL[k]); return; }
  if (k === 'orto') { app.axonometria(!app.renderer.cam.orto); app.aviso(app.renderer.cam.orto ? 'Axonometria: projeção paralela' : 'Perspectiva'); return; }
  if (DESLIGADOS.has(k)) { app.ajudas[k] = !app.ajudas[k]; app.aplicarAjudas?.(); app.aplicarVisibilidade(); app.renderer.precisa = true; app.aviso(`${app.ajudas[k] ? 'Ligado' : 'Desligado'}: ${k === 'ocultarResto' ? 'ocultar o resto do modelo na edição de grupo' : 'ocultar os outros componentes iguais'}`); return; }
  app.ajudas[k] = app.ajudas[k] === false;
  app.aplicarAjudas();
  app.aviso(`${app.ajudas[k] ? 'Ligado' : 'Desligado'}: ${{ grade: 'grade', origem: 'origem e eixos', pontos: 'encaixe nos pontos', meio: 'encaixe no meio', intersecao: 'encaixe na interseção', perp: 'encaixe perpendicular', centro: 'encaixe no centro', naParede: 'encaixe na face e nas arestas', eixos: 'trava nos eixos', guias: 'guias de alinhamento', passo: 'passo de 1 cm' }[k]}`);
}

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function comandos(app, ui) {
  return {
    novo: () => abrirInicio(app, 'novo'), exemplo: () => app.exemplo(), abrir: () => $('#arquivo').click(), salvar: () => app.salvarArquivo(),
    importarSkp: () => $('#arquivoSkp').click(), ifc: () => ui.dialogoIFC(), pdf: () => ui.dialogoPDF(), dxf: () => ui.dialogoDXF(),
    png: () => { app.renderer.desenhar(); app.canvas.toBlob((b) => app.baixar(app.nomeArquivo('.png'), b, 'image/png')); },
    desfazer: () => { const r = app.modelo.undo(); if (r) app.aviso('Desfeito: ' + r); },
    refazer: () => { const r = app.modelo.redo(); if (r) app.aviso('Refeito: ' + r); },
    selTudo: () => { app.selecao = new Set(app.modelo.elementos.filter((x) => x.cls !== 'opening' && app.modelo.visivel(x) && !app.modelo.travado(x)).map((x) => x.id)); app.selecionar(null, true); },
    apagar: () => app.apagarSelecao(),
    selSemelhantes: () => { const ref = [...app.selecao].map((id) => app.modelo.el(id)).filter(Boolean); if (!ref.length) { app.aviso('Selecione um elemento para achar os semelhantes'); return; } const chave = (e) => `${e.cls}|${e.type || e.kind || ''}`, ks = new Set(ref.map(chave)); app.selecao = new Set(app.modelo.elementos.filter((e) => ks.has(chave(e)) && app.modelo.visivel(e) && !app.modelo.travado(e)).map((e) => e.id)); app.selecionar(null, true); app.aviso(`Semelhantes: ${app.selecao.size} elementos`); },
    selInverter: () => { const ja = app.selecao; app.selecao = new Set(app.modelo.elementos.filter((e) => e.cls !== 'opening' && !ja.has(e.id) && app.modelo.visivel(e) && !app.modelo.travado(e)).map((e) => e.id)); app.selecionar(null, true); app.aviso(`Seleção invertida: ${app.selecao.size} elementos`); },
    selJanela: () => { app.ferramentas.usar('selecionar'); app.ferramentas.lista.selecionar.metodo('caixa'); },
    selPoligono: () => { app.ferramentas.usar('selecionar'); app.ferramentas.lista.selecionar.metodo('poligono'); },
    vista3d: () => { app.vistaSalva = null; app.modo('3d'); }, vistaPlanta: () => { app.vistaSalva = null; app.modo('planta'); },
    enquadrar: () => (app.renderer.modo === 'corte' ? app.renderer.enquadrarCorte(app.caixa()) : app.enquadrar()),
    campoVisao: () => app.painelCampoVisao(), conectarIA: () => abrirConectarIA(app), painelObra: () => abrirPainelObra(app), bibliotecaBimvos: () => abrirBiblioteca(app.ui), novoObjetoBvo: () => abrirEditor(app.ui, objetoModelo()),
    sol: () => app.ligarSol(!app.renderer.sol.ativo), analiseSolar: () => abrirAnaliseSolar(app), aberturas: () => app.painelAberturas(), novoDetalhe: () => novoDetalheDialogo(ui), detalhes: () => listaDetalhes(ui), salvarVista: () => app.salvarVista(),

    novaFolha: () => app.novaFolha(), projetoLegal: () => app.projetoLegal(), cotarPlanta: () => app.cotarPlantaAuto(), ambientesAuto: () => app.ambientesAuto(), publicar: () => app.publicarCaderno(),
    quadroAreas: () => ui.dialogoQuadro('areas'), quadroEsquadrias: () => ui.dialogoQuadro('esquadrias'), estatisticas: () => ui.dialogoQuadro('legal'),
    local: () => ui.dialogoProjeto(), materiais: () => abrirGestorAtributos(ui, 'materiais'), gestorAtributos: () => abrirGestorAtributos(ui, 'canetas'), definicoes: () => abrirDefinicoes(ui), bibPerfis: () => abrirBibliotecaPerfis(ui), criarGrupo: () => app.agrupar(false), criarComponente: () => app.agrupar(true), editarGrupo: () => app.editarGrupo(), sairGrupo: () => app.sairGrupo(), explodir: () => app.explodirGrupo(), tornarUnico: () => app.tornarUnicoGrupo(), importarTerreno: () => dialogoImportarTerreno(ui), loteRumos: () => dialogoLotePorRumos(ui), localizacao: () => dialogoLocalizacao(ui),
    eixoReset: () => app.modelo.operar('Eixo de trabalho', (d) => { d.workAxes = { origin: [0, 0], angle: 0 }; }),
    atalhos: () => ui.dialogoAtalhos(), catalogo: () => ui.dialogoCatalogo(), sobre: () => ui.dialogoLicencas('regras'), licencas: () => ui.dialogoLicencas(),
    inicio: () => abrirInicio(app), aprendizado: () => abrirInicio(app, 'aprender'), novidades: () => abrirInicio(app, 'novidades'),
    niveis: () => ui.dialogoNiveis(), planoCorte: () => ui.dialogoPlanoCorte(),
    atualizarAmbientes: () => app.atualizarAmbientes(),
    reconhecer: () => { const ids = [...app.selecao].filter((id) => ['mesh', 'mass'].includes(app.modelo.el(id)?.cls)); if (ids.length) app.reconhecerPecas(ids); else app.aviso('Selecione peças importadas ou formas'); },
    salvarVistaPrancha: () => app.salvarVistaNaPrancha(),
    camadasComb: () => { abrirPainel(ui, 'camadas'); document.querySelector('#comboCamadas')?.focus(); },
    caixaCompacta: () => { document.body.classList.toggle('caixa-compacta'); app.renderer.redimensionar?.(); },
    foco: () => document.body.classList.toggle('foco'),
    fecharAbas: () => fecharOutras(app),
    tipos: () => dialogoTipos(ui),
    apagarGuias: () => { const ids = app.modelo.elementos.filter((e) => e.cls === 'guia' && e.level === app.nivelAtualId).map((e) => e.id); if (!ids.length) { app.aviso('Nenhuma linha guia neste nível'); return; } app.modelo.operar('Apagar guias', (d) => ids.forEach((id) => delete d.elements[id])); app.aviso(`${ids.length} linha${ids.length > 1 ? 's' : ''} guia apagada${ids.length > 1 ? 's' : ''}`); },
  };
}

// um comando de qualquer origem: menu, atalho ou paleta
export function executarComando(app, ui, id) {
  if (id.startsWith('ferramenta:')) return app.ferramentas.usar(id.slice(11));
  if (id.startsWith('edicao:')) return app.ferramentas.usar(id.slice(7));
  if (id.startsWith('marca:')) return alternar(app, ui, id.slice(6));
  if (id.startsWith('estilo:')) return app.estilo3d(id.slice(7));
  if (id.startsWith('fundo:')) return app.fundo3d(id.slice(6));
  if (id.startsWith('at:')) return abrirGestorAtributos(ui, id.slice(3), { mvo: app.modelo.doc.project.repr?.mvo, sobre: app.modelo.doc.project.repr?.sobre, canetas: app.modelo.doc.project.repr?.canetas });
  if (id === 'alternarVista') return app.modo(app.renderer.modo === 'planta' ? '3d' : 'planta');
  if (id === 'abrir') return document.querySelector('#arquivo')?.click();
  const c = comandos(app, ui)[id];
  if (c) return c();
  app.aviso('Comando sem ação: ' + id);
}

export function montarMenus(app, ui) {
  const cmds = comandos(app, ui), mapa = lerAtalhos();
  const barra = $('#menus');
  const item = (it) => {
    if (it === '-') return '<hr>';
    let [id, rotulo, tecla, versao] = it;
    if (id.startsWith('ferramenta:')) {
      const f = FERRAMENTAS[id.slice(11)];
      rotulo = f.nome; tecla = f.tecla || ''; versao = f.pronta ? '' : f.versao;
    }
    if (id.startsWith('edicao:')) versao = '';
    const t2 = teclaDe(mapa, id); if (t2) tecla = rotuloAtalho(t2); // atalho do usuário, se houver
    const pronto = !versao, marca = id.startsWith('marca:') && id !== 'marca:planoCorte';
    return `<button data-cmd="${esc(id)}"${pronto ? '' : ' disabled'}${marca ? ' class="com-marca"' : ''}><span>${marca ? '<b class="marca">✓</b>' : ''}${esc(rotulo)}</span>${pronto ? (tecla ? `<kbd>${esc(tecla)}</kbd>` : '') : `<em>${esc(versao)}</em>`}</button>`;
  };
  barra.innerHTML = MENUS.map((m) => `<div class="menu-wrap"><button class="menu-bt" data-menu="${m.id}">${esc(m.nome)}</button><div class="menu" id="menu-${m.id}">${m.itens.map(item).join('')}</div></div>`).join('');
  const fechar = () => barra.querySelectorAll('.menu').forEach((x) => x.classList.remove('aberto'));
  const marcar = (menu) => menu.querySelectorAll('[data-cmd^="marca:"]').forEach((b) => b.classList.toggle('marcado', marcado(app, b.dataset.cmd.slice(6))));
  const marcarEstilo = (menu) => { menu.querySelectorAll('[data-cmd^="estilo:"]').forEach((b) => b.classList.toggle('marcado', (app.renderer.estilo || 'cores') === b.dataset.cmd.slice(7))); menu.querySelectorAll('[data-cmd^="fundo:"]').forEach((b) => { const f = app.renderer.fundo3d || 'branco', k = b.dataset.cmd.slice(6); b.classList.toggle('marcado', k === f || (k === 'cor' && f.startsWith('#'))); }); };
  let aberto = false;
  barra.querySelectorAll('.menu-bt').forEach((b) => {
    b.onclick = (e) => { e.stopPropagation(); const m = $('#menu-' + b.dataset.menu), ja = m.classList.contains('aberto'); fechar(); if (!ja) { marcar(m); marcarEstilo(m); m.classList.add('aberto'); aberto = true; } else aberto = false; };
    b.onmouseenter = () => { if (aberto && !$('#menu-' + b.dataset.menu).classList.contains('aberto')) { fechar(); marcar($('#menu-' + b.dataset.menu)); marcarEstilo($('#menu-' + b.dataset.menu)); $('#menu-' + b.dataset.menu).classList.add('aberto'); } };
  });
  document.addEventListener('click', () => { fechar(); aberto = false; });
  barra.querySelectorAll('[data-cmd]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation(); fechar(); aberto = false;
    void cmds;
    executarComando(app, ui, b.dataset.cmd);
  }));
}
