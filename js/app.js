// BIMVOS Studio: liga o modelo, a geometria, o renderizador, as ferramentas e a interface.

import { Modelo, novoDocumento, CLASSES } from './model.js';
import { construirTudo, quantitativos, caminho } from './geom.js';
import { Renderer } from './renderer.js';
import { Ferramentas } from './tools.js';
import { exportarIFC } from './ifc.js';
import { fmt, parseNum, v2 } from './math.js';
import { casaExemplo } from './exemplo.js';

const $ = (s) => document.querySelector(s);
const ICONES = {
  selecionar: '<path d="M5 3l14 8-6 1.6L10.2 19 5 3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  mover: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  parede: '<path d="M3 17h18v3H3zM3 10h18v3H3zM8 13v4M15 13v4M11 6v4M5 3h14v3H5zM16 6v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  laje: '<path d="M3 10l9-5 9 5-9 5-9-5zM3 10v3l9 5 9-5v-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  porta: '<path d="M6 21V4h9v17M4 21h16M12 12.5h.01" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 4c3.5 2 5 5 5 9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1.5 2"/>',
  janela: '<rect x="4" y="5" width="16" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 5v14M4 12h16" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  medir: '<path d="M3 16l13-13 5 5L8 21z M7 12l2 2M10 9l2 2M13 6l2 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
};
const DOCK = [['selecionar', 'Selecionar', 'V'], ['mover', 'Mover', 'M'], '|', ['parede', 'Parede', 'W'], ['laje', 'Laje', 'S'], ['porta', 'Porta', 'D'], ['janela', 'Janela', 'J'], '|', ['medir', 'Medir', 'T']];
const ATALHOS = { v: 'selecionar', m: 'mover', w: 'parede', s: 'laje', d: 'porta', j: 'janela', t: 'medir' };
const CHAVE_LOCAL = 'bimvos-studio:projeto';

class App {
  constructor() {
    this.canvas = $('#vista');
    this.renderer = new Renderer(this.canvas);
    this.modelo = new Modelo(carregarLocal() || novoDocumento());
    this.nivelAtualId = this.modelo.doc.levels[0].id;
    this.selecao = new Set();
    this.hoverId = null;
    this.opcoesParede = { type: 'ALV-14', height: null };
    this.opcoesLaje = { type: 'LJ-12', offset: 0 };
    this.opcoesPorta = { type: 'P-80' };
    this.opcoesJanela = { type: 'J-120' };
    this.ui = new UI(this);
    this.ferramentas = new Ferramentas(this);
    this.modelo.ouvir(() => this.modeloMudou());
    this.modeloMudou(true);
    this.eventos();
    this.ferramentas.usar('selecionar');
    if (this.modelo.elementos.length) this.enquadrar();
    this.loop();
  }

  nivelAtual() { return this.modelo.nivel(this.nivelAtualId); }

  modeloMudou(inicio = false) {
    const ids = new Set(Object.keys(this.modelo.doc.elements));
    for (const id of [...this.selecao]) if (!ids.has(id)) this.selecao.delete(id);
    if (!this.modelo.doc.levels.some((l) => l.id === this.nivelAtualId)) this.nivelAtualId = this.modelo.doc.levels[0].id;
    this.geos = construirTudo(this.modelo);
    const itens = [];
    for (const [id, g] of this.geos) {
      const e = this.modelo.el(id);
      const cor = e.cls === 'wall' ? this.modelo.tipoParede(e.type).color : this.modelo.tipoLaje(e.type).color;
      itens.push({ id, geo: g, cor, nivel: e.level });
    }
    this.renderer.definirCena(itens);
    // aberturas: selecionáveis pela esquadria dentro da parede (o clique na esquadria seleciona a abertura)
    this.mapaAberturas();
    this.aplicarVisibilidade();
    this.marcarSelecao();
    this.ui.atualizar();
    if (!inicio) salvarLocal(this.modelo.doc);
    $('#vazio').style.display = this.modelo.elementos.length ? 'none' : '';
    this.pedirDesenho();
  }

  // a esquadria é desenhada junto da parede; guardamos onde está cada uma para escolher no clique
  mapaAberturas() {
    this.aberturasNaTela = [];
    for (const [id, g] of this.geos) {
      if (!g.aberturas) continue;
      for (const a of g.aberturas) {
        const sm = (a.s0 + a.s1) / 2;
        this.aberturasNaTela.push({ id: a.o.id, parede: id, c: g.caminho.P(sm), w: a.s1 - a.s0, z0: g.z0 + a.z0, z1: g.z0 + a.z1, T: g.caminho.T(sm) });
      }
    }
  }

  aberturaEm(x, y) {
    const r = this.renderer.raio(x, y);
    let melhor = null;
    for (const a of this.aberturasNaTela) {
      // plano vertical da abertura
      const n = [-a.T[1], a.T[0], 0];
      const den = n[0] * r.d[0] + n[1] * r.d[1];
      if (Math.abs(den) < 1e-6) continue;
      const t = ((a.c[0] - r.o[0]) * n[0] + (a.c[1] - r.o[1]) * n[1]) / den;
      if (t < 0) continue;
      const p = [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t];
      const u = (p[0] - a.c[0]) * a.T[0] + (p[1] - a.c[1]) * a.T[1];
      const dentro = Math.abs(u) <= a.w / 2 && (this.renderer.modo === 'planta' || (p[2] >= a.z0 && p[2] <= a.z1));
      if (dentro && (!melhor || t < melhor.t)) melhor = { id: a.id, t, parede: a.parede };
    }
    return melhor;
  }

  aplicarVisibilidade() {
    const planta = this.renderer.modo === 'planta';
    const nv = this.nivelAtual();
    this.renderer.nivelZ = nv.elevation;
    this.renderer.clip = nv.elevation + 1.2;
    const segs = [];
    for (const it of this.renderer.itens.values()) {
      it.oculto = planta && it.nivel !== this.nivelAtualId;
      const g = this.geos.get(it.id);
      if (planta && !it.oculto && g && g.plan) segs.push(...g.plan);
    }
    this.renderer.definirPlanta(segs, nv.elevation + 1.21);
    this.marcarSelecao?.();
    this.pedirDesenho();
  }

  modo(m) {
    this.renderer.modo = m;
    document.querySelectorAll('.segmentado button').forEach((b) => b.classList.toggle('ativo', b.dataset.modo === m));
    this.aplicarVisibilidade();
  }

  mudarNivel(id) {
    this.nivelAtualId = id;
    this.ui.atualizar();
    this.aplicarVisibilidade();
  }

  selecionar(id, somar = false) {
    // o clique na esquadria seleciona a porta/janela
    if (id && this.ultimoClique) {
      const ab = this.aberturaEm(this.ultimoClique[0], this.ultimoClique[1]);
      if (ab && ab.parede === id) id = ab.id;
    }
    if (!somar) this.selecao.clear();
    if (id) { if (somar && this.selecao.has(id)) this.selecao.delete(id); else this.selecao.add(id); }
    this.marcarSelecao();
    this.ui.atualizar();
  }

  // paredes e lajes ganham cor; porta/janela selecionada ganha um contorno próprio
  marcarSelecao() {
    const ids = new Set([...this.selecao].filter((id) => this.modelo.el(id)?.cls !== 'opening'));
    this.renderer.marcar(ids, this.hoverId);
    const segs = [];
    for (const a of this.aberturasNaTela || []) {
      if (!this.selecao.has(a.id)) continue;
      const n = [-a.T[1], a.T[0]], h = a.w / 2, e = 0.14;
      const q = (u, v) => [a.c[0] + a.T[0] * u + n[0] * v, a.c[1] + a.T[1] * u + n[1] * v];
      const cs = [q(-h, -e), q(h, -e), q(h, e), q(-h, e)];
      const z0 = this.renderer.modo === 'planta' ? this.nivelAtual().elevation + 1.21 : a.z0, z1 = this.renderer.modo === 'planta' ? z0 : a.z1;
      for (let i = 0; i < 4; i++) {
        const p = cs[i], r = cs[(i + 1) % 4];
        segs.push([[p[0], p[1], z0], [r[0], r[1], z0]], [[p[0], p[1], z1], [r[0], r[1], z1]], [[p[0], p[1], z0], [p[0], p[1], z1]]);
      }
    }
    this.renderer.destaque = segs.length ? [{ segs, cor: [0.42, 0.66, 0.0, 1] }] : [];
    this.pedirDesenho();
  }

  hover(id) {
    if (id === this.hoverId) return;
    this.hoverId = id;
    this.marcarSelecao();
  }

  apagarSelecao() {
    if (!this.selecao.size) return;
    const ids = [...this.selecao];
    this.modelo.operar('Apagar', (d) => this.modelo.remover(d, ids));
    this.selecao.clear();
    this.ui.atualizar();
  }

  temp(grupos, encaixe = null) {
    this.renderer.temp.linhas = grupos;
    const r = $('#rotulo');
    if (encaixe && encaixe.rotulo && this.ultimoMouse) {
      r.textContent = encaixe.rotulo;
      r.style.left = this.ultimoMouse[0] + 'px';
      r.style.top = this.ultimoMouse[1] + 'px';
      r.style.display = 'block';
    } else r.style.display = 'none';
    this.pedirDesenho();
  }

  vcb(rotulo, valor) {
    $('#vcbRotulo').textContent = rotulo || 'Medida';
    if (document.activeElement !== $('#vcb')) $('#vcb').value = valor || '';
  }

  dica(t) { $('#dica').textContent = t; }

  aviso(t) {
    const d = document.createElement('div');
    d.className = 'aviso';
    d.textContent = t;
    $('#avisos').appendChild(d);
    setTimeout(() => d.remove(), 2600);
  }

  pedirDesenho() { this.renderer.precisa = true; }

  loop() {
    const f = () => { if (this.renderer.precisa) this.renderer.desenhar(); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  caixa() {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const g of this.geos.values()) {
      const p = g.solid.pos;
      for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[i + k]); mx[k] = Math.max(mx[k], p[i + k]); }
    }
    return isFinite(mn[0]) ? [mn, mx] : null;
  }

  enquadrar() { this.renderer.enquadrar(this.caixa() || [[-5, -5, 0], [5, 5, 3]]); }

  // ---------- eventos ----------
  eventos() {
    const cv = this.canvas;
    let nav = null, espaco = false;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, shiftKey: e.shiftKey, altKey: e.altKey }; };
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      const p = pos(e);
      this.ultimoClique = [p.x, p.y];
      const planta = this.renderer.modo === 'planta';
      if (e.button === 1 || e.button === 2 || espaco || (e.button === 0 && e.altKey)) {
        nav = { x: e.clientX, y: e.clientY, tipo: (e.button === 1 || espaco || planta) ? 'pan' : 'orbita' };
        if (e.button === 0 && e.altKey && !planta) nav.tipo = 'orbita';
        cv.style.cursor = 'grabbing';
        return;
      }
      if (e.button === 0) {
        const ferr = this.ferramentas.atual;
        if (ferr.baixar) ferr.baixar(p);
      }
    });
    cv.addEventListener('pointermove', (e) => {
      const p = pos(e);
      this.ultimoMouse = [p.x, p.y];
      if (nav) {
        const dx = e.clientX - nav.x, dy = e.clientY - nav.y;
        nav.x = e.clientX; nav.y = e.clientY;
        if (nav.tipo === 'orbita') this.renderer.orbitar(dx, dy); else this.renderer.arrastar(dx, dy);
        return;
      }
      this.ferramentas.atual.mover?.(p);
    });
    const fim = (e) => {
      if (nav) { nav = null; cv.style.cursor = ''; return; }
      this.ferramentas.atual.soltar?.(pos(e));
    };
    cv.addEventListener('pointerup', fim);
    cv.addEventListener('pointercancel', fim);
    cv.addEventListener('dblclick', () => { const f = this.ferramentas.atual; if (f.tecla) f.tecla({ key: 'Enter' }); });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = pos(e);
      const pinça = e.ctrlKey;
      const trackpad = !pinça && (Math.abs(e.deltaX) > 0.5 || (e.deltaMode === 0 && Math.abs(e.deltaY) < 40 && !Number.isInteger(e.deltaY)));
      if (trackpad && !e.shiftKey) {
        if (e.altKey && this.renderer.modo === '3d') this.renderer.orbitar(-e.deltaX, -e.deltaY);
        else this.renderer.arrastar(-e.deltaX, -e.deltaY);
      } else {
        const k = Math.exp((pinça ? e.deltaY * 0.01 : Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * 0.0022));
        this.renderer.zoom(k, p.x, p.y);
      }
    }, { passive: false });
    window.addEventListener('resize', () => this.renderer.redimensionar());
    new ResizeObserver(() => this.renderer.redimensionar()).observe(cv);

    window.addEventListener('keydown', (e) => {
      const alvo = e.target;
      const digitando = alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'SELECT' || alvo.tagName === 'TEXTAREA') && alvo.id !== 'vcb';
      if (digitando) return;
      if (e.key === ' ') { espaco = true; if (alvo === document.body) e.preventDefault(); }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); const r = e.shiftKey ? this.modelo.redo() : this.modelo.undo(); if (r) this.aviso((e.shiftKey ? 'Refeito: ' : 'Desfeito: ') + r); return; }
      if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); const r = this.modelo.redo(); if (r) this.aviso('Refeito: ' + r); return; }
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); this.salvarArquivo(); return; }
      if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); this.selecao = new Set(this.modelo.elementos.filter((x) => x.cls !== 'opening').map((x) => x.id)); this.selecionar(null, true); return; }
      if (alvo.id === 'vcb') {
        if (e.key === 'Enter') { e.preventDefault(); const t = alvo.value; alvo.value = ''; alvo.blur(); this.ferramentas.atual.valor?.(t); }
        if (e.key === 'Escape') { alvo.value = ''; alvo.blur(); }
        return;
      }
      // dígitos vão direto para a caixa de medida, como no SketchUp
      if (/^[0-9.,;-]$/.test(e.key) && !mod) { const v = $('#vcb'); v.value = ''; v.focus(); return; }
      if (this.ferramentas.atual.tecla?.(e)) { e.preventDefault(); this.pedirDesenho(); return; }
      if (e.key === 'Escape') { this.ferramentas.usar('selecionar'); this.selecionar(null); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { this.apagarSelecao(); return; }
      const k = e.key.toLowerCase();
      if (ATALHOS[k] && !mod) { this.ferramentas.usar(ATALHOS[k]); return; }
      if (k === 'p' && !mod) { this.modo(this.renderer.modo === 'planta' ? '3d' : 'planta'); return; }
      if (k === 'z' && e.shiftKey) { this.enquadrar(); return; }
    });
    window.addEventListener('keyup', (e) => { if (e.key === ' ') espaco = false; });
  }

  // ---------- arquivos ----------
  baixar(nome, conteudo, tipo) {
    const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    const a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  nomeArquivo(ext) { return (this.modelo.doc.name || 'projeto').replace(/[\\/:*?"<>|]+/g, '_') + ext; }
  salvarArquivo() { this.baixar(this.nomeArquivo('.bimvos'), JSON.stringify(this.modelo.doc, null, 1), 'application/json'); this.aviso('Projeto salvo'); }
  exportarIFC() {
    const txt = exportarIFC(this.modelo, this.geos);
    this.baixar(this.nomeArquivo('.ifc'), txt, 'application/x-step');
    this.aviso('IFC 4 exportado');
  }
  abrirArquivo(texto) {
    try {
      const doc = JSON.parse(texto);
      if (doc.format !== 'bimvos-studio') throw new Error('não é um projeto do BIMVOS Studio');
      this.selecao.clear();
      this.modelo.substituir(doc);
      this.enquadrar();
      this.aviso('Projeto aberto');
    } catch (err) { this.aviso('Não abriu: ' + err.message); }
  }
  novo() { this.selecao.clear(); this.modelo.substituir(novoDocumento()); this.renderer.enquadrar([[-5, -5, 0], [5, 5, 3]]); }
  exemplo() { this.selecao.clear(); this.modelo.substituir(casaExemplo()); this.nivelAtualId = 'N0'; this.enquadrar(); this.aviso('Exemplo: casa térrea com varanda curva'); }
}

// ---------- interface ----------
class UI {
  constructor(app) {
    this.app = app;
    const dock = $('#dock');
    dock.innerHTML = DOCK.map((d) => d === '|' ? '<div class="div"></div>'
      : `<button data-f="${d[0]}" title="${d[1]} (${d[2]})"><svg viewBox="0 0 24 24">${ICONES[d[0]]}</svg><span>${d[1]}</span><kbd>${d[2]}</kbd></button>`).join('');
    dock.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) app.ferramentas.usar(b.dataset.f); });
    document.querySelectorAll('.segmentado button').forEach((b) => (b.onclick = () => app.modo(b.dataset.modo)));
    $('#nivel').onchange = (e) => app.mudarNivel(e.target.value);
    $('#bDesfazer').onclick = () => { const r = app.modelo.undo(); if (r) app.aviso('Desfeito: ' + r); };
    $('#bRefazer').onclick = () => { const r = app.modelo.redo(); if (r) app.aviso('Refeito: ' + r); };
    const nome = $('#nomeProjeto');
    nome.onchange = () => app.modelo.operar('Nome do projeto', (d) => { d.name = nome.value.trim() || 'Projeto sem título'; });
    nome.onkeydown = (e) => { if (e.key === 'Enter') nome.blur(); };
    const menu = $('#menuArquivo');
    $('#bArquivo').onclick = (e) => { e.stopPropagation(); menu.classList.toggle('aberto'); };
    document.addEventListener('click', () => menu.classList.remove('aberto'));
    menu.onclick = (e) => {
      const a = e.target.dataset.acao;
      if (a === 'novo') app.novo();
      if (a === 'exemplo') app.exemplo();
      if (a === 'abrir') $('#arquivo').click();
      if (a === 'salvar') app.salvarArquivo();
      if (a === 'ifc') app.exportarIFC();
      if (a === 'png') { app.renderer.desenhar(); app.canvas.toBlob((b) => app.baixar(app.nomeArquivo('.png'), b, 'image/png')); }
    };
    $('#arquivo').onchange = (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => app.abrirArquivo(t)); e.target.value = ''; };
    $('#bLicenca').onclick = () => $('#dlgLicenca').showModal();
    $('#bNovoNivel').onclick = () => app.modelo.operar('Novo nível', (d) => {
      const top = [...d.levels].sort((a, b) => b.elevation - a.elevation)[0];
      const id = 'N' + d.seq++;
      d.levels.push({ id, name: `Nível ${d.levels.length}`, elevation: Math.round((top.elevation + 3) * 100) / 100, height: 2.8 });
    });
    $('#bComecar').onclick = () => app.ferramentas.usar('parede');
    $('#bExemplo').onclick = () => app.exemplo();
  }

  ferramentaMudou(nome) {
    document.querySelectorAll('#dock button').forEach((b) => b.classList.toggle('ativo', b.dataset.f === nome));
    this.app.canvas.style.cursor = nome === 'selecionar' ? '' : 'crosshair';
    this.inspetor();
  }

  atualizar() {
    const m = this.app.modelo, d = m.doc;
    if (document.activeElement !== $('#nomeProjeto')) $('#nomeProjeto').value = d.name;
    $('#nivel').innerHTML = m.niveisOrdenados().reverse().map((l) => `<option value="${l.id}"${l.id === this.app.nivelAtualId ? ' selected' : ''}>${esc(l.name)}</option>`).join('');
    $('#bDesfazer').disabled = !m.desfazer.length;
    $('#bRefazer').disabled = !m.refazer.length;
    // níveis
    $('#listaNiveis').innerHTML = m.niveisOrdenados().reverse().map((l) => `<li data-n="${l.id}" class="${l.id === this.app.nivelAtualId ? 'ativo' : ''}"><span>${esc(l.name)}</span><span class="meta">${l.elevation >= 0 ? '+' : ''}${fmt(l.elevation)}</span></li>`).join('');
    $('#listaNiveis').querySelectorAll('li').forEach((li) => {
      li.onclick = () => this.app.mudarNivel(li.dataset.n);
      li.ondblclick = () => this.editarNivel(li.dataset.n);
    });
    // modelo
    const cont = (c) => m.elementos.filter((e) => e.cls === c).length;
    const portas = m.elementos.filter((e) => e.cls === 'opening' && m.medidasAbertura(e).kind === 'door').length;
    $('#listaElementos').innerHTML = [['Paredes', cont('wall'), 'wall'], ['Lajes', cont('slab'), 'slab'], ['Portas', portas, 'door'], ['Janelas', cont('opening') - portas, 'window']]
      .map(([n, k, c]) => `<li data-c="${c}"><span>${n}</span><span class="meta">${k}</span></li>`).join('');
    $('#listaElementos').querySelectorAll('li').forEach((li) => (li.onclick = () => {
      const c = li.dataset.c;
      this.app.selecao = new Set(m.elementos.filter((e) => (c === 'door' || c === 'window') ? e.cls === 'opening' && m.medidasAbertura(e).kind === c : e.cls === c).map((e) => e.id));
      this.app.selecionar(null, true);
    }));
    // quantitativos
    const q = quantitativos(m, this.app.geos || new Map());
    const soma = (f, k) => q.filter(f).reduce((s, l) => s + (l[k] || 0), 0);
    $('#quantitativos').innerHTML = [
      ['Paredes (comprimento)', fmt(soma((l) => l.cls === 'wall', 'comprimento')) + ' m'],
      ['Paredes (área líquida)', fmt(soma((l) => l.cls === 'wall', 'area')) + ' m²'],
      ['Alvenaria (volume)', fmt(soma((l) => l.cls === 'wall', 'volume')) + ' m³'],
      ['Lajes (área)', fmt(soma((l) => l.cls === 'slab', 'area')) + ' m²'],
      ['Concreto (volume)', fmt(soma((l) => l.cls === 'slab', 'volume')) + ' m³'],
      ['Esquadrias (área)', fmt(soma((l) => l.cls === 'opening', 'area')) + ' m²'],
    ].map(([a, b]) => `<span class="q-rot">${a}</span><span class="q-val">${b}</span>`).join('');
    this.inspetor();
  }

  // edição no próprio item da lista (nome e cota), sem janelas do navegador
  editarNivel(id) {
    const m = this.app.modelo, l = m.nivel(id);
    const li = document.querySelector(`#listaNiveis li[data-n="${id}"]`);
    if (!li) return;
    li.onclick = null;
    li.innerHTML = `<input class="ed-nome" value="${esc(l.name)}" aria-label="Nome do nível"><input class="ed-cota" value="${fmt(l.elevation)}" aria-label="Cota do nível">`;
    const [n, c] = li.querySelectorAll('input');
    n.focus(); n.select();
    const salvar = () => {
      const el = parseNum(c.value);
      m.operar('Editar nível', (d) => { const x = d.levels.find((v) => v.id === id); x.name = n.value.trim() || x.name; if (!isNaN(el)) x.elevation = el; });
      this.atualizar();
    };
    li.onkeydown = (e) => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') this.atualizar(); e.stopPropagation(); };
    li.addEventListener('focusout', () => setTimeout(() => { if (!li.contains(document.activeElement)) salvar(); }, 0));
  }

  // ---------- inspetor ----------
  inspetor() {
    const app = this.app, m = app.modelo, box = $('#inspetor');
    const sel = [...app.selecao].map((id) => m.el(id)).filter(Boolean);
    const f = app.ferramentas?.nomeAtual;
    let h = '';
    if (sel.length === 1) h = this.painelElemento(sel[0]);
    else if (sel.length > 1) {
      h = `<h2>${sel.length} elementos</h2><p class="sub">${[...new Set(sel.map((e) => CLASSES[e.cls].nome))].join(', ')}</p>`;
      const paredes = sel.filter((e) => e.cls === 'wall');
      if (paredes.length === sel.length) h += campoSel('Tipo', 'm_tipo', m.doc.wallTypes.map((t) => [t.id, t.name]), paredes.every((p) => p.type === paredes[0].type) ? paredes[0].type : '');
      h += '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    } else if (f === 'parede') {
      const o = app.opcoesParede;
      h = `<h2>Parede</h2><p class="sub">${app.ferramentas.lista.parede.arco ? 'Modo arco (A para reta)' : 'Modo reta (A para arco)'}</p>` +
        campoSel('Tipo', 'op_tipo', m.doc.wallTypes.map((t) => [t.id, `${t.name}`]), o.type) +
        campo('Altura', 'op_alt', o.height == null ? '' : fmt(o.height), 'até o nível de cima');
    } else if (f === 'laje') {
      const o = app.opcoesLaje;
      h = '<h2>Laje</h2><p class="sub">Contorno pelos cantos ou retângulo (R)</p>' + campoSel('Tipo', 'op_tipo', m.doc.slabTypes.map((t) => [t.id, t.name]), o.type) +
        campo('Topo (m)', 'op_off', fmt(o.offset), '0,00 = no nível');
    } else if (f === 'porta' || f === 'janela') {
      const kind = f === 'porta' ? 'door' : 'window', o = f === 'porta' ? app.opcoesPorta : app.opcoesJanela;
      h = `<h2>${f === 'porta' ? 'Porta' : 'Janela'}</h2><p class="sub">Passe sobre uma parede · F inverte o lado</p>` +
        campoSel('Tipo', 'op_tipo', m.doc.openingTypes.filter((t) => t.kind === kind).map((t) => [t.id, t.name]), o.type);
    }
    box.hidden = !h;
    box.innerHTML = h;
    if (!h) return;
    this.ligarInspetor(sel, f);
  }

  painelElemento(e) {
    const app = this.app, m = app.modelo, g = app.geos.get(e.id);
    const niveis = m.niveisOrdenados().map((l) => [l.id, l.name]);
    if (e.cls === 'wall') {
      const t = m.tipoParede(e.type);
      const area = g ? g.L * g.H - g.aberturas.reduce((s, a) => s + (a.s1 - a.s0) * (a.z1 - a.z0), 0) : 0;
      return `<h2>Parede</h2><p class="sub"><span class="etiqueta">IfcWall</span> ${e.id}</p>` +
        campoSel('Tipo', 'tipo', m.doc.wallTypes.map((x) => [x.id, x.name]), e.type) +
        campoSel('Nível', 'nivel', niveis, e.level) +
        campo('Comprimento', 'comp', g ? fmt(g.L) : '', '', !!Math.abs(e.bulge || 0)) +
        campo('Altura', 'alt', e.height == null ? '' : fmt(e.height), `${fmt(m.alturaParede(e))} (até o nível de cima)`) +
        campo('Flecha (curva)', 'flecha', fmt(e.bulge || 0), '0 = reta') +
        '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' +
        leitura('Espessura', fmt(t.thickness) + ' m') + leitura('Área líquida', fmt(area) + ' m²') + leitura('Volume', fmt(area * t.thickness, 3) + ' m³') +
        leitura('Aberturas', String(g ? g.aberturas.length : 0)) + '</div>' +
        '<div class="linha-acoes"><button class="botao" data-acao="inverter">Inverter sentido</button><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'slab') {
      const t = m.tipoLaje(e.type);
      return `<h2>Laje</h2><p class="sub"><span class="etiqueta">IfcSlab</span> ${e.id}</p>` +
        campoSel('Tipo', 'tipo', m.doc.slabTypes.map((x) => [x.id, x.name]), e.type) + campoSel('Nível', 'nivel', niveis, e.level) +
        campo('Topo (m)', 'off', fmt(e.offset || 0)) +
        '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' + leitura('Espessura', fmt(t.thickness) + ' m') +
        leitura('Área', fmt(g ? g.area : 0) + ' m²') + leitura('Volume', fmt((g ? g.area : 0) * t.thickness, 3) + ' m³') + leitura('Cantos', String(e.pts.length)) + '</div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'opening') {
      const md = m.medidasAbertura(e), t = m.tipoAbertura(e.type);
      return `<h2>${md.kind === 'door' ? 'Porta' : 'Janela'}</h2><p class="sub"><span class="etiqueta">${md.kind === 'door' ? 'IfcDoor' : 'IfcWindow'}</span> ${e.id} · na ${e.wall}</p>` +
        campoSel('Tipo', 'tipo', m.doc.openingTypes.filter((x) => x.kind === t.kind).map((x) => [x.id, x.name]), e.type) +
        campo('Largura', 'larg', e.width == null ? '' : fmt(e.width), fmt(t.width) + ' (do tipo)') +
        campo('Altura', 'altA', e.height == null ? '' : fmt(e.height), fmt(t.height) + ' (do tipo)') +
        campo('Peitoril', 'peit', e.sill == null ? '' : fmt(e.sill), fmt(t.sill) + ' (do tipo)') +
        campo('Posição', 'pos', fmt(e.s), 'centro, desde a ponta') +
        (md.kind === 'door' ? campoSel('Abre para', 'flip', [['0', 'Um lado'], ['1', 'Outro lado']], e.flip ? '1' : '0') + campoSel('Mão', 'mao', [['esquerda', 'Esquerda'], ['direita', 'Direita']], e.hand) : '') +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    return '';
  }

  ligarInspetor(sel, f) {
    const app = this.app, m = app.modelo, box = $('#inspetor');
    const v = (id) => box.querySelector('#' + id);
    const num = (id) => { const x = v(id); return x && x.value.trim() !== '' ? parseNum(x.value) : null; };
    box.querySelectorAll('[data-acao]').forEach((b) => (b.onclick = () => {
      if (b.dataset.acao === 'apagar') app.apagarSelecao();
      if (b.dataset.acao === 'inverter') m.operar('Inverter parede', (d) => { const w = d.elements[sel[0].id]; [w.a, w.b] = [w.b, w.a]; w.bulge = -(w.bulge || 0);
        Object.values(d.elements).forEach((o) => { if (o.cls === 'opening' && o.wall === w.id) o.s = caminho(w).L - o.s; }); });
    }));
    const ao = (id, fn) => { const x = v(id); if (x) x.onchange = () => fn(x.value); };
    if (sel.length === 1) {
      const e = sel[0], id = e.id;
      const mudar = (nome, fn) => m.operar(nome, (d) => fn(d.elements[id], d));
      ao('tipo', (x) => mudar('Tipo', (el) => { el.type = x; }));
      ao('nivel', (x) => mudar('Nível', (el) => { el.level = x; }));
      ao('alt', () => mudar('Altura', (el) => { el.height = num('alt'); }));
      ao('flecha', () => mudar('Curvatura', (el) => { el.bulge = num('flecha') || 0; }));
      ao('comp', () => { const L = num('comp'); if (L > 0) app.ferramentas.lista.selecionar.valor(String(L)); });
      ao('off', () => mudar('Topo da laje', (el) => { el.offset = num('off') || 0; }));
      ao('larg', () => mudar('Largura', (el) => { el.width = num('larg'); }));
      ao('altA', () => mudar('Altura', (el) => { el.height = num('altA'); }));
      ao('peit', () => mudar('Peitoril', (el) => { el.sill = num('peit'); }));
      ao('pos', () => mudar('Posição', (el) => { el.s = num('pos') ?? el.s; }));
      ao('flip', (x) => mudar('Lado da porta', (el) => { el.flip = x === '1'; }));
      ao('mao', (x) => mudar('Mão da porta', (el) => { el.hand = x; }));
    } else if (sel.length > 1) {
      ao('m_tipo', (x) => { if (x) m.operar('Tipo', (d) => sel.forEach((e) => { d.elements[e.id].type = x; })); });
    } else {
      if (f === 'parede') { ao('op_tipo', (x) => { app.opcoesParede.type = x; }); ao('op_alt', () => { app.opcoesParede.height = num('op_alt'); }); }
      if (f === 'laje') { ao('op_tipo', (x) => { app.opcoesLaje.type = x; }); ao('op_off', () => { app.opcoesLaje.offset = num('op_off') || 0; }); }
      if (f === 'porta') ao('op_tipo', (x) => { app.opcoesPorta.type = x; });
      if (f === 'janela') ao('op_tipo', (x) => { app.opcoesJanela.type = x; });
    }
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const campo = (rot, id, val, ph = '', soLeitura = false) => `<label class="campo"><span>${rot}</span><input id="${id}" value="${esc(val)}" placeholder="${esc(ph)}"${soLeitura ? ' disabled' : ''}></label>`;
const campoSel = (rot, id, ops, val) => `<label class="campo"><span>${rot}</span><select id="${id}">${val === '' ? '<option value="">(vários)</option>' : ''}${ops.map(([k, n]) => `<option value="${esc(k)}"${k === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
const leitura = (rot, val) => `<div class="campo"><span>${rot}</span><span class="leitura">${esc(val)}</span></div>`;

function carregarLocal() {
  try { const t = localStorage.getItem(CHAVE_LOCAL); const d = t && JSON.parse(t); return d && d.format === 'bimvos-studio' ? d : null; } catch { return null; }
}
let tSalvar = null;
function salvarLocal(doc) {
  clearTimeout(tSalvar);
  tSalvar = setTimeout(() => { try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify(doc)); } catch { /* sem armazenamento */ } }, 400);
}

window.addEventListener('DOMContentLoaded', () => {
  try { window.app = new App(); }
  catch (err) { document.body.insertAdjacentHTML('beforeend', `<div class="vazio" style="top:50%"><h1>Não foi possível abrir.</h1><p>${esc(err.message)}</p></div>`); console.error(err); }
});
