// DEFINIÇÕES DO ELEMENTO (ArchiCAD: Definições da Ferramenta/Seleção, com Favoritos):
// uma janela por classe com as seções Geometria e posicionamento · Planta e corte · Modelo · Classificação e propriedades,
// a miniatura do elemento e os Favoritos (com imagem). Vale para os selecionados ou, sem seleção, para o padrão da ferramenta.
// A representação de cada elemento (linhas, trama e fundo do corte, linhas e trama em vista, cor no 3D) entra nas plantas,
// no PDF e na tela — e a sobreposição gráfica, quando ligada, fica por cima dela (como no ArchiCAD).

import { fmt, parseNum } from '../math.js';
import { CLASSES } from '../model.js';
import { campos, htmlCampos, lerCampo, OPCOES06, FERR06 } from './paineis06.js';
import { htmlPropriedades, ligarPropriedades } from './propriedades.js';
import { ESTADOS_REFORMA, linhasTrama, DASH } from '../atributos.js';
import { perfilPorId, miniaturaPerfil } from '../perfis.js';
import { abrirBibliotecaPerfis } from './bibliotecaPerfis.js';
export { DASH };

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CHAVE_FAV = 'bimvos-studio:favoritos';

// ferramenta → classe e onde ficam as opções padrão no app
export const FERRAMENTA_CLASSE = { parede: 'wall', laje: 'slab', pilar: 'column', viga: 'beam', porta: 'opening', janela: 'opening', abertura: 'opening', objeto: 'object', ambiente: 'zone', forma: 'mass', ...FERR06 };
const OPCOES_APP = { parede: 'opcoesParede', laje: 'opcoesLaje', pilar: 'opcoesPilar', viga: 'opcoesViga', porta: 'opcoesPorta', janela: 'opcoesJanela', abertura: 'opcoesVao', objeto: 'opcoesObjeto', ambiente: 'opcoesAmbiente' };

// campos de geometria das classes clássicas (as da 0.6+ vêm de paineis06)
function camposGeometria(m, cls) {
  const tipos = (lista) => lista.map((t) => [t.id, t.name]);
  if (cls === 'wall') return [['type', 'Tipo (composição)', 'sel', tipos(m.doc.wallTypes)], ['height', 'Altura (m)', 'numVazio', 'até o nível de cima']];
  if (cls === 'slab') return [['type', 'Tipo', 'sel', tipos(m.doc.slabTypes)], ['offset', 'Deslocamento do topo (m)', 'num']];
  if (cls === 'column') return [['type', 'Tipo (perfil)', 'sel', tipos(m.doc.columnTypes)], ['height', 'Altura (m)', 'numVazio', 'até o nível de cima'], ['rot', 'Rotação (°)', 'num']];
  if (cls === 'beam') return [['type', 'Tipo (perfil)', 'sel', tipos(m.doc.beamTypes)], ['offset', 'Deslocamento (m)', 'num']];
  if (cls === 'opening') return [['type', 'Tipo', 'sel', tipos(m.doc.openingTypes)], ['flip', 'Abre para o outro lado', 'sel', [['', 'Não'], ['true', 'Sim']]]];
  if (cls === 'object') return [['type', 'Objeto', 'sel', (m.doc.objectTypes || []).map((t) => [t.id, t.name])], ['rot', 'Rotação (°)', 'num'], ['z', 'Altura sobre o nível (m)', 'num']];
  if (cls === 'mass') return [['h', 'Altura (m)', 'num'], ['z', 'Base sobre o nível (m)', 'num'], ['kind', 'Forma da massa', 'sel', [['extrusao', 'Extrusão'], ['transicao', 'Transição'], ['revolucao', 'Revolução']]]];
  if (cls === 'zone') return [['name', 'Nome', 'txt'], ['number', 'Número', 'txt'], ['cat', 'Categoria', 'sel', (m.doc.zoneCats || []).map((z) => [z.id, z.nome])], ['floor', 'Piso', 'txt']];
  return campos(m, cls) || [];
}

// representação por elemento: o que o ArchiCAD chama de "Planta e corte" e "Modelo"
export const REPR_CAMPOS = [
  ['linhaCorte', 'Linha do contorno cortado', 'cor'], ['pesoCorte', 'Espessura da linha cortada (mm)', 'num'],
  ['tramaCorte', 'Trama do corte', 'trama'], ['fundoCorte', 'Fundo do corte', 'corVazio'],
  ['linhaVista', 'Linha em vista (projeção)', 'cor'], ['pesoVista', 'Espessura da linha em vista (mm)', 'num'], ['tramaVista', 'Trama da superfície em vista', 'trama'],
  ['tracejado', 'Tipo de linha', 'sel', [['', 'Contínua'], ['tracejada', 'Tracejada'], ['pontilhada', 'Pontilhada'], ['traco-ponto', 'Traço-ponto']]],
  ['cor3d', 'Cor no 3D (sobrepõe o material)', 'corVazio'],
];

// ---------- miniaturas (axonometria simples, com a cor e a trama do elemento) ----------
const ISO = (x, y, z) => [60 + (x - y) * 0.866 * 10, 62 + (x + y) * 0.5 * 10 - z * 10];
function caixa(x0, y0, z0, dx, dy, dz, cor) {
  const P = (x, y, z) => ISO(x, y, z).map((v) => v.toFixed(1)).join(',');
  const topo = [P(x0, y0, z0 + dz), P(x0 + dx, y0, z0 + dz), P(x0 + dx, y0 + dy, z0 + dz), P(x0, y0 + dy, z0 + dz)];
  const fr = [P(x0, y0 + dy, z0), P(x0 + dx, y0 + dy, z0), P(x0 + dx, y0 + dy, z0 + dz), P(x0, y0 + dy, z0 + dz)];
  const ld = [P(x0 + dx, y0, z0), P(x0 + dx, y0 + dy, z0), P(x0 + dx, y0 + dy, z0 + dz), P(x0 + dx, y0, z0 + dz)];
  const tom = (k) => { const n = parseInt((cor || '#d8d6d0').slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.min(255, v * k))); return `rgb(${c.join(',')})`; };
  return `<polygon points="${fr.join(' ')}" fill="${tom(0.82)}" stroke="#2a2a28" stroke-width=".6"/><polygon points="${ld.join(' ')}" fill="${tom(0.68)}" stroke="#2a2a28" stroke-width=".6"/><polygon points="${topo.join(' ')}" fill="${tom(1.04)}" stroke="#2a2a28" stroke-width=".6"/>`;
}
export function miniatura(cls, cor = '#d8d6d0', trama = null, w = 120) {
  let s = '';
  if (cls === 'wall') s = caixa(-2.5, -0.4, 0, 6, 0.8, 4, cor);
  else if (cls === 'slab' || cls === 'pad') s = caixa(-3, -3, 0, 6, 6, 0.6, cor);
  else if (cls === 'column') s = caixa(-0.6, -0.6, 0, 1.2, 1.2, 5.5, cor);
  else if (cls === 'beam') s = caixa(-3.5, -0.4, 3, 7, 0.8, 1.2, cor);
  else if (cls === 'object') s = caixa(-2, -1.2, 1.2, 4, 2.4, 0.3, cor) + caixa(-1.9, -1.1, 0, 0.3, 0.3, 1.2, cor) + caixa(1.6, 0.8, 0, 0.3, 0.3, 1.2, cor);
  else if (cls === 'stair') s = Array.from({ length: 6 }, (_, i) => caixa(-2 + i * 0.7, -1.2, 0, 0.7, 2.4, 0.6 * (i + 1), cor)).join('');
  else if (cls === 'railing') s = caixa(-3, -0.1, 0, 6, 0.2, 0.2, cor) + Array.from({ length: 6 }, (_, i) => caixa(-3 + i * 1.15, -0.08, 0, 0.16, 0.16, 3, cor)).join('') + caixa(-3, -0.15, 3, 6, 0.3, 0.25, cor);
  else if (cls === 'curtain') s = caixa(-3, -0.1, 0, 6, 0.2, 4.5, '#bcd8e6') + Array.from({ length: 4 }, (_, i) => caixa(-3 + i * 2, -0.15, 0, 0.12, 0.3, 4.5, '#8e949a')).join('');
  else if (cls === 'opening') s = caixa(-2, -0.4, 0, 0.3, 0.8, 4, '#8e949a') + caixa(1.7, -0.4, 0, 0.3, 0.8, 4, '#8e949a') + caixa(-2, -0.4, 4, 4, 0.8, 0.3, '#8e949a') + caixa(-1.7, -0.05, 0, 3.4, 0.1, 4, cor);
  else if (cls === 'roof') { const P = (x, y, z) => ISO(x, y, z).map((v) => v.toFixed(1)).join(','); s = caixa(-3, -2.5, 0, 6, 5, 1.6, '#efece6') + `<polygon points="${[P(-3.4, -2.9, 1.6), P(3.4, -2.9, 1.6), P(3.4, 0, 4.2), P(-3.4, 0, 4.2)].join(' ')}" fill="${cor}" stroke="#2a2a28" stroke-width=".6"/><polygon points="${[P(-3.4, 0, 4.2), P(3.4, 0, 4.2), P(3.4, 2.9, 1.6), P(-3.4, 2.9, 1.6)].join(' ')}" fill="${cor}" opacity=".8" stroke="#2a2a28" stroke-width=".6"/>`; }
  else if (cls === 'terrain' || cls === 'subdiv') { const P = (x, y, z) => ISO(x, y, z).map((v) => v.toFixed(1)).join(','); s = `<polygon points="${[P(-3, -3, 0), P(3, -3, 0.8), P(3, 3, 2), P(0, 3, 1.2), P(-3, 3, 0.5)].join(' ')}" fill="${cor}" stroke="#2a2a28" stroke-width=".6"/>`; }
  else if (cls === 'zone') s = caixa(-3, -3, 0, 6, 6, 0.08, cor);
  else s = caixa(-2.5, -2.5, 0, 5, 5, 4, cor);
  // amostra da trama do corte no canto
  let am = '';
  if (trama?.tipo === 'linhas') am = linhasTrama([[0, 0], [26, 0], [26, 16], [0, 16]], trama, 0.25).map(([a, b]) => `<line x1="${(88 + a[0]).toFixed(1)}" y1="${(102 - a[1]).toFixed(1)}" x2="${(88 + b[0]).toFixed(1)}" y2="${(102 - b[1]).toFixed(1)}" stroke="#333" stroke-width=".5"/>`).join('');
  if (trama) am = `<rect x="88" y="86" width="26" height="16" fill="${trama.tipo === 'cheio' ? '#555' : '#fff'}" stroke="#999" stroke-width=".6"/>${am}`;
  return `<svg class="mini-el" viewBox="0 0 120 108" width="${w}" height="${(w * 108) / 120}">${s}${am}</svg>`;
}

// ---------- favoritos: do projeto (doc.favoritos) e da biblioteca do usuário (navegador) ----------
const lerLocais = () => { try { return JSON.parse(localStorage.getItem(CHAVE_FAV) || '[]'); } catch { return []; } };
const gravarLocais = (l) => { try { localStorage.setItem(CHAVE_FAV, JSON.stringify(l)); } catch { /* sem armazenamento */ } };
export function favoritosDe(m, cls) { return [...(m.doc.favoritos || []).map((f) => ({ ...f, onde: 'projeto' })), ...lerLocais().map((f) => ({ ...f, onde: 'meus' }))].filter((f) => f.cls === cls); }
const corDe = (m, cls, op) => {
  if (op.repr?.cor3d) return op.repr.cor3d;
  if (cls === 'wall') { const t = m.doc.wallTypes.find((x) => x.id === op.type); const nome = t?.layers?.reduce((a, l) => (!a || l[1] > a[1] ? l : a), null)?.[0]; return m.material(nome)?.color; }
  if (cls === 'column') return m.material(m.doc.columnTypes.find((x) => x.id === op.type)?.material)?.color;
  if (cls === 'beam') return m.material(m.doc.beamTypes.find((x) => x.id === op.type)?.material)?.color;
  if (cls === 'zone') return (m.doc.zoneCats || []).find((z) => z.id === op.cat)?.cor;
  if (op.material) return m.material(op.material)?.color;
  if (cls === 'roof') return '#b8674c';
  if (cls === 'terrain') return '#a8b98a';
  return op.color || '#d8d6d0';
};
const tramaDe = (m, cls, op) => {
  const id = op.repr?.tramaCorte || (cls === 'wall' ? m.material(m.doc.wallTypes.find((x) => x.id === op.type)?.layers?.reduce((a, l) => (!a || l[1] > a[1] ? l : a), null)?.[0])?.trama : null) || (cls === 'column' || cls === 'beam' || cls === 'slab' ? 'T-CON' : null);
  return id ? m.doc.atributos?.tramas.find((t) => t.id === id) : null;
};

// ---------- a janela ----------
export function abrirDefinicoes(ui, alvo = null, secao = 'geometria') {
  const app = ui.app, m = app.modelo;
  // alvo: elementos selecionados de uma classe ou, sem seleção, a ferramenta atual
  if (!alvo) {
    const sel = [...app.selecao].map((id) => m.el(id)).filter(Boolean).filter((e) => e.cls !== 'dim');
    const clsSel = [...new Set(sel.map((e) => e.cls))];
    if (sel.length && clsSel.length === 1) alvo = { cls: clsSel[0], ids: sel.map((e) => e.id) };
    else { const f = app.ferramentas.nomeAtual, cls = FERRAMENTA_CLASSE[f]; if (!cls) { app.aviso('Escolha uma ferramenta de elemento ou selecione elementos de um mesmo tipo'); return; } alvo = { cls, ferramenta: f }; }
  }
  const { cls } = alvo, nomeCls = CLASSES[cls]?.nome || cls;
  const els = (alvo.ids || []).map((id) => m.el(id));
  const base = els[0] || opcoesDaFerramenta(app, alvo.ferramenta, cls);
  const repr = { ...(els.length ? els[0].repr : app.reprPadrao?.[cls]) };
  const SECOES = [['geometria', 'Geometria e posicionamento'], ['planta', 'Planta e corte'], ['modelo', 'Modelo'], ['classif', 'Classificação e propriedades']];
  const tramas = [['', 'Do material'], ...(m.doc.atributos?.tramas || []).map((t) => [t.id, t.nome])];
  const reprHtml = (lista) => lista.map(([k, rot, tipo, ops]) => {
    const v = repr[k];
    if (tipo === 'cor' || tipo === 'corVazio') return `<label class="campo"><span>${rot}</span><span class="cor-campo"><input type="checkbox" data-rcor="${k}"${v ? ' checked' : ''} title="usar">${`<input type="color" data-r="${k}" value="${esc(v || '#000000')}"${v ? '' : ' disabled'}>`}<em>${v ? '' : tipo === 'corVazio' ? 'do material' : 'da caneta'}</em></span></label>`;
    if (tipo === 'trama') return `<label class="campo"><span>${rot}</span><select data-r="${k}">${tramas.map(([i, n]) => `<option value="${esc(i)}"${(v || '') === i ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    if (tipo === 'sel') return `<label class="campo"><span>${rot}</span><select data-r="${k}">${ops.map(([i, n]) => `<option value="${esc(i)}"${(v || '') === i ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    return `<label class="campo"><span>${rot}</span><input data-r="${k}" value="${v == null ? '' : fmt(v)}" placeholder="da caneta"></label>`;
  }).join('');
  let corpo = '';
  const tipoEst = cls === 'column' ? m.tipoPilar(base.type) : cls === 'beam' ? m.tipoViga(base.type) : null, perfilEst = tipoEst?.perfil ? perfilPorId(tipoEst.perfil) : null;
  if (secao === 'geometria') corpo = (tipoEst ? `<div class="df-perfil">${perfilEst ? miniaturaPerfil(perfilEst, 56) : ''}<div><b>${esc(perfilEst?.nome || 'Seção paramétrica')}</b><small>${perfilEst ? esc(perfilEst.kg ? String(perfilEst.kg).replace('.', ',') + ' kg/m' : '') : 'retangular ou circular, pelas medidas do tipo'}</small></div><button class="botao mini-bt" id="dfPerfil">Biblioteca de perfis…</button></div>` : '') + htmlCampos(camposGeometria(m, cls), base, 'df_') + (els.length ? `<label class="campo"><span>Reforma</span><select id="df_reforma">${ESTADOS_REFORMA.map(([k, n]) => `<option value="${k}"${(els[0].reforma || 'novo') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>` : '');
  if (secao === 'planta') corpo = `<div class="grupo-tit">CORTE (O QUE O PLANO DE CORTE PEGA)</div>${reprHtml(REPR_CAMPOS.slice(0, 4))}<div class="grupo-tit">VISTA (PROJEÇÃO, ACIMA OU ABAIXO DO CORTE)</div>${reprHtml(REPR_CAMPOS.slice(4, 8))}<p class="sub">Vazio = vem da caneta e do material. A sobreposição gráfica, quando ligada, fica por cima destas escolhas.</p>`;
  if (secao === 'modelo') corpo = reprHtml(REPR_CAMPOS.slice(8)) + (('material' in base) ? `<label class="campo"><span>Material</span><select id="df_material">${m.doc.materials.map((x) => `<option value="${x.id}"${x.id === base.material ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : '<p class="sub">O material vem do tipo (composição ou perfil). Troque o tipo em Geometria ou edite em Projeto → Tipos.</p>');
  if (secao === 'classif') corpo = els.length === 1 ? htmlPropriedades(m, els[0]) : '<p class="sub">Classificação e propriedades valem por elemento: selecione um.</p>';
  const favs = favoritosDe(m, cls);
  const titulo = els.length ? `${els.length} ${els.length > 1 ? CLASSES[cls]?.plural || nomeCls : nomeCls} selecionad${els.length > 1 ? 'os' : 'o'}` : `Padrão da ferramenta ${nomeCls}`;
  ui.abrirDialogo(`<h2>DEFINIÇÕES · ${esc(nomeCls.toUpperCase())}</h2><p class="sub">${esc(titulo)} · ${esc(CLASSES[cls]?.ifc || '')}</p>
    <div class="df-favs"><div class="grupo-tit">FAVORITOS</div><div class="df-grade">${favs.map((f) => `<button class="df-fav" data-fav="${esc(f.id)}" title="${esc(f.nome)} · ${f.onde === 'meus' ? 'minha biblioteca' : 'deste projeto'}">${miniatura(cls, corDe(m, cls, f.op), tramaDe(m, cls, f.op), 84)}<span>${esc(f.nome)}</span><i data-favdel="${esc(f.id)}" title="Apagar">×</i></button>`).join('') || '<p class="sub">Nenhum favorito ainda. Ajuste as definições e salve.</p>'}</div>
      <div class="linha-acoes esq"><input id="dfFavNome" placeholder="Nome do favorito" value="${esc(nomeCls)} ${favs.length + 1}"><select id="dfFavOnde"><option value="projeto">neste projeto</option><option value="meus">na minha biblioteca</option></select><button class="botao" id="dfFavSalvar">Salvar como favorito</button></div></div>
    <div class="df-corpo"><nav class="df-arvore">${SECOES.map(([k, n]) => `<button class="${k === secao ? 'ativo' : ''}" data-dfsec="${k}">${n}</button>`).join('')}<div class="df-mini">${perfilEst ? miniaturaPerfil(perfilEst, 130) : miniatura(cls, corDe(m, cls, { ...base, repr }), tramaDe(m, cls, { ...base, repr }), 140)}</div></nav>
    <div class="df-campos">${corpo}</div></div>
    <div class="linha-acoes"><button class="botao primario" id="dfOk">${els.length ? 'Aplicar à seleção' : 'Usar como padrão'}</button><button class="botao" data-fechar>Fechar</button></div>`, (dlg) => {
    dlg.classList.add('largo');
    // lê o que está na tela (só a seção aberta) e devolve { op, repr }
    const ler = () => {
      const op = {}, r = { ...repr };
      if (secao === 'geometria') for (const c of camposGeometria(m, cls)) { const v = lerCampo(dlg, 'df_', c); if (v !== undefined) op[c[0]] = c[0] === 'flip' ? v === 'true' : v; }
      dlg.querySelectorAll('[data-r]').forEach((x) => { const k = x.dataset.r, t = REPR_CAMPOS.find((c) => c[0] === k)?.[2]; if ((t === 'cor' || t === 'corVazio') && !dlg.querySelector(`[data-rcor="${k}"]`).checked) { delete r[k]; return; } const v = t === 'num' ? parseNum(x.value) : x.value; if (v === '' || (t === 'num' && isNaN(v))) delete r[k]; else r[k] = v; });
      const mat = dlg.querySelector('#df_material'); if (mat) op.material = mat.value;
      return { op, r };
    };
    dlg.querySelectorAll('[data-rcor]').forEach((x) => (x.onchange = () => { const c = dlg.querySelector(`[data-r="${x.dataset.rcor}"]`); c.disabled = !x.checked; }));
    dlg.querySelectorAll('[data-dfsec]').forEach((b) => (b.onclick = () => { aplicar(false); abrirDefinicoes(ui, alvo, b.dataset.dfsec); }));
    const aplicar = (fechar = true) => {
      const { op, r } = ler();
      if (els.length) {
        m.operar(`Definições · ${nomeCls}`, (d) => { for (const e of els) { const x = d.elements[e.id]; Object.assign(x, op); if (Object.keys(r).length) x.repr = { ...r }; else delete x.repr; const rf = dlg.querySelector('#df_reforma'); if (rf) x.reforma = rf.value; } });
      } else {
        Object.assign(opcoesDaFerramenta(app, alvo.ferramenta, cls), op);
        app.reprPadrao ||= {}; app.reprPadrao[cls] = Object.keys(r).length ? { ...r } : undefined;
        try { localStorage.setItem('bimvos-studio:reprPadrao', JSON.stringify(app.reprPadrao)); } catch { /* sem armazenamento */ }
      }
      Object.assign(repr, r);
      if (fechar) { dlg.close(); ui.atualizar(); app.aviso(els.length ? 'Definições aplicadas' : `Padrão da ferramenta ${nomeCls} atualizado`); }
    };
    dlg.querySelector('#dfOk').onclick = () => aplicar(true);
    if (secao === 'classif' && els.length === 1) ligarPropriedades(app, dlg, els[0]);
    dlg.querySelector('#dfPerfil')?.addEventListener('click', () => abrirBibliotecaPerfis(ui, cls === 'beam' ? 'viga' : 'pilar'));
    dlg.querySelector('#dfFavSalvar').onclick = () => {
      aplicar(false);
      const { op, r } = ler(), b2 = els[0] || opcoesDaFerramenta(app, alvo.ferramenta, cls);
      const snap = {}; for (const c of camposGeometria(m, cls)) if (b2[c[0]] !== undefined) snap[c[0]] = b2[c[0]];
      if (b2.material) snap.material = b2.material;
      const fav = { id: 'FAV-' + Date.now().toString(36), cls, nome: dlg.querySelector('#dfFavNome').value.trim() || nomeCls, op: { ...snap, ...op, repr: Object.keys(r).length ? r : undefined } };
      if (dlg.querySelector('#dfFavOnde').value === 'meus') gravarLocais([...lerLocais(), fav]);
      else m.operar('Novo favorito', (d) => { (d.favoritos ||= []).push(fav); });
      abrirDefinicoes(ui, alvo, secao);
    };
    dlg.querySelectorAll('[data-favdel]').forEach((x) => (x.onclick = (ev) => {
      ev.stopPropagation(); const id = x.dataset.favdel;
      if (lerLocais().some((f) => f.id === id)) gravarLocais(lerLocais().filter((f) => f.id !== id)); else m.operar('Apagar favorito', (d) => { d.favoritos = (d.favoritos || []).filter((f) => f.id !== id); });
      abrirDefinicoes(ui, alvo, secao);
    }));
    dlg.querySelectorAll('[data-fav]').forEach((b) => (b.onclick = () => {
      const f = favs.find((x) => x.id === b.dataset.fav); if (!f) return;
      const { repr: rf, ...op } = f.op;
      if (els.length) m.operar(`Favorito · ${f.nome}`, (d) => { for (const e of els) { Object.assign(d.elements[e.id], op); if (rf) d.elements[e.id].repr = { ...rf }; else delete d.elements[e.id].repr; } });
      else { Object.assign(opcoesDaFerramenta(app, alvo.ferramenta, cls), op); app.reprPadrao ||= {}; app.reprPadrao[cls] = rf ? { ...rf } : undefined; }
      app.aviso(`Favorito "${f.nome}" ${els.length ? 'aplicado à seleção' : 'virou o padrão da ferramenta'}`);
      abrirDefinicoes(ui, alvo, secao);
    }));
  });
}

export function opcoesDaFerramenta(app, f, cls) {
  if (OPCOES_APP[f]) return app[OPCOES_APP[f]];
  if (FERR06[f]) return (app.opcoes06[FERR06[f]] ||= {});
  if (cls === 'mass') return (app.opcoesForma ||= { h: 0, z: 0, kind: 'extrusao' });
  return (app.opcoes06[cls] ||= {});
}
export { OPCOES06 };
