// BIMVOS Studio: liga o modelo, a geometria, o renderizador, as ferramentas e a interface.

import { Modelo, novoDocumento, CLASSES, CATEGORIAS_AMBIENTE } from './model.js';
import { pontoRotulo, detectarAmbiente } from './ambientes.js';
import { camCorte, fachadasAuto, resolverCota, desenhoCota, cotarParede } from './vistas.js';
import { simboloCorte } from './tools.js';
import { posicaoSol, direcaoSol, horaTexto, rumo } from './sol.js';
import { exportarCaderno, conteudoFolha, caixaVista, nomeVista, arrumar, montarProjetoLegal, novaVista, areaUtil, escalaQueCabe, estatisticasLegal } from './pranchas.js';
import { pdfParaSvg } from './svgpdf.js';
const detectarAmbienteApp = (obs, p) => detectarAmbiente(obs, p, obs.flat());
import { construirTudo, quantitativos, caminho } from './geom.js';
import { Renderer } from './renderer.js';
import { FORMATOS as FORMATOS_PDF } from './pdf.js';
import { Ferramentas } from './tools.js';
import { exportarIFC, ESQUEMAS } from './ifc.js';
import { exportarPDF, FORMATOS, ESCALAS } from './pdf.js';
import { fmt, parseNum, v2 } from './math.js';
import { casaExemplo } from './exemplo.js';
import { importarSkp } from './importar.js';
import { formaEmLaje, formaEmParedes, reconhecer } from './edicao.js';

const $ = (s) => document.querySelector(s);
const ICONES = {
  selecionar: '<path d="M5 3l14 8-6 1.6L10.2 19 5 3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  mover: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  parede: '<path d="M3 17h18v3H3zM3 10h18v3H3zM8 13v4M15 13v4M11 6v4M5 3h14v3H5zM16 6v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  laje: '<path d="M3 10l9-5 9 5-9 5-9-5zM3 10v3l9 5 9-5v-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  porta: '<path d="M6 21V4h9v17M4 21h16M12 12.5h.01" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 4c3.5 2 5 5 5 9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1.5 2"/>',
  janela: '<rect x="4" y="5" width="16" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 5v14M4 12h16" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  medir: '<path d="M3 16l13-13 5 5L8 21z M7 12l2 2M10 9l2 2M13 6l2 2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  objeto: '<path d="M4 13h16v5H4zM6 13V9a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M6 18v2M18 18v2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>',
  eixos: '<path d="M5 19V5M5 19h14M5 5l-2 3M5 5l2 3M19 19l-3-2M19 19l-3 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5" cy="19" r="1.6" fill="currentColor"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  girar: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  espelhar: '<path d="M12 3v18" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2"/><path d="M9 7L3 17h6zM15 7l6 10h-6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  paralela: '<path d="M4 8h16M4 16h16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 9.5v5M10.5 13l1.5 1.5 1.5-1.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>',
  estender: '<path d="M3 12h11M20 4v16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M14 12h5M16 9.5l3 2.5-3 2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="1.5 1.5"/>',
  aparar: '<path d="M8 4v16M3 12h5M16 12h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8 12h8" stroke="currentColor" stroke-width="1.4" stroke-dasharray="1.5 2"/><circle cx="12" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M13.3 8.5L15 11M10.7 8.5L9 11" stroke="currentColor" stroke-width="1.3"/>',
  dividir: '<path d="M3 12h7M14 12h7M12 6v12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  cota: '<path d="M4 8v8M20 8v8M4 12h16M7 10.5l-3 1.5 3 1.5M17 10.5l3 1.5-3 1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  corte: '<path d="M5 4v16M19 4v16" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2"/><path d="M5 4h4M5 20h4M19 4h-4M19 20h-4M9 4l-2-2M9 20l-2 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  pilar: '<path d="M8 3h8v18H8zM6 3h12M6 21h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  viga: '<path d="M3 9h18v5H3zM5 14v6M19 14v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>',
  ambiente: '<path d="M4 4h16v16H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 10h8M8 14h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  forma: '<path d="M4 9l8-4 8 4v7l-8 4-8-4z M4 9l8 4 8-4 M12 13v7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  empurrar: '<path d="M4 15l8 4 8-4M4 15V11l8-4 8 4v4M12 3v8M9 6l3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>',
  apagar: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>',
};
const DOCK = [['selecionar', 'Selecionar', 'V'], '|', ['forma', 'Forma', 'R'], ['empurrar', 'Puxar', 'U'], '|', ['parede', 'Parede', 'W'], ['pilar', 'Pilar', 'I'], ['viga', 'Viga', 'G'], ['laje', 'Laje', 'S'], ['porta', 'Porta', 'D'], ['janela', 'Janela', 'J'], ['objeto', 'Objeto', 'O'], ['ambiente', 'Ambiente', 'Z'], '|', ['cota', 'Cota', 'H'], ['corte', 'Corte', 'N'], ['medir', 'Medir', 'T'], ['eixos', 'Eixo', 'Y']];
// barra de edição: aparece com algo selecionado ou com uma ferramenta de edição ativa
const EDICAO = [['mover', 'Mover', 'M'], ['copiar', 'Copiar', 'C'], ['girar', 'Girar', 'Q'], ['espelhar', 'Espelhar', 'K'], '|',
  ['paralela', 'Paralela', 'F'], ['estender', 'Estender', 'E'], ['aparar', 'Aparar', 'X'], ['dividir', 'Dividir', 'B'], '|', ['apagar', 'Apagar', 'Del']];
const FERR_EDICAO = new Set(['mover', 'copiar', 'girar', 'espelhar', 'paralela', 'estender', 'aparar', 'dividir']);
const ATALHOS = { v: 'selecionar', m: 'mover', c: 'copiar', w: 'parede', s: 'laje', d: 'porta', j: 'janela', o: 'objeto', t: 'medir', y: 'eixos',
  q: 'girar', k: 'espelhar', f: 'paralela', e: 'estender', x: 'aparar', b: 'dividir', r: 'forma', l: 'forma', u: 'empurrar', i: 'pilar', g: 'viga', z: 'ambiente', h: 'cota', n: 'corte' };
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
    this.opcoesObjeto = { type: 'OB-CAMA-C' };
    this.opcoesPilar = { type: 'PIL-14x30' };
    this.opcoesViga = { type: 'VIG-14x30', offset: 0 };
    this.opcoesAmbiente = { cat: 'social', nome: '' };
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
    this.renderer.definirCena(this.itensCena());
    this.renderer.ucs = this.modelo.doc.workAxes;
    if (this.renderer.sol.ativo) this.atualizarSol();
    // aberturas: selecionáveis pela esquadria dentro da parede (o clique na esquadria seleciona a abertura)
    this.mapaAberturas();
    this.aplicarVisibilidade();
    this.marcarSelecao();
    this.ui.atualizar();
    if (!inicio) salvarLocal(this.modelo.doc);
    $('#vazio').style.display = this.modelo.elementos.length && !this.emPrancha ? 'none' : (this.emPrancha ? 'none' : '');
    if (this.emPrancha) { if (this.folha()) this.desenharFolha(); else this.sairFolha(); }
    this.pedirDesenho();
  }

  // itens do renderizador: geometria, cor, nível
  itensCena() {
    const itens = [];
    for (const [id, g] of this.geos) {
      const e = this.modelo.el(id);
      const cor = e.cls === 'wall' ? this.modelo.tipoParede(e.type).color : e.cls === 'slab' ? this.modelo.tipoLaje(e.type).color
        : e.cls === 'mesh' || e.cls === 'mass' ? (e.color || '#e3e1dc')
        : e.cls === 'column' ? (this.modelo.material(this.modelo.tipoPilar(e.type).material)?.color || '#c9c9c4')
        : e.cls === 'beam' ? (this.modelo.material(this.modelo.tipoViga(e.type).material)?.color || '#c9c9c4')
        : e.cls === 'zone' ? ((CATEGORIAS_AMBIENTE.find((c) => c[0] === e.cat) || CATEGORIAS_AMBIENTE[0])[2])
        : (this.modelo.material(this.modelo.tipoObjeto(e.type).material)?.color || '#e8e6e1');
      itens.push({ id, geo: g, cor, nivel: e.level, dupla: e.cls === 'mesh' || (e.cls === 'mass' && !(Math.abs(e.h || 0) > 1e-4)) });
    }
    return itens;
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
      const el = this.modelo.el(it.id) || {};
      it.oculto = (planta && it.nivel !== this.nivelAtualId) || !this.modelo.visivel(el) || (!planta && el.cls === 'zone');
      const g = this.geos.get(it.id);
      if (planta && !it.oculto && g && g.plan) segs.push(...g.plan);
    }
    if (planta) {
      // símbolos de corte (em todos os níveis) e cotas do nível
      for (const e of this.modelo.elementos) {
        if (!this.modelo.visivel(e)) continue;
        if (e.cls === 'section') segs.push(...simboloCorte(e.a, e.b, 0).map(([p, q]) => [p, q]));
        if (e.cls === 'dim' && e.level === this.nivelAtualId) { const [pa, pb] = resolverCota(this.modelo, e), dc = desenhoCota(pa, pb, e.off); if (dc) segs.push(...dc.segs); }
      }
    }
    this.renderer.definirPlanta(segs, nv.elevation + 1.21);
    // no corte: linhas de nível
    if (this.renderer.modo === 'corte') this.linhasNivelCorte();
    this.marcarSelecao?.();
    this.pedirDesenho();
  }

  modo(m) {
    this.sairFolha?.();
    if (m !== '3d' && this.renderer.sol?.ativo) this.ligarSol(false);
    this.renderer.modo = m;
    if (m !== 'corte') this.vistaAtual = null;
    document.querySelectorAll('.segmentado button').forEach((b) => b.classList.toggle('ativo', b.dataset.modo === m));
    this.aplicarVisibilidade();
    this.ui?.atualizar();
  }

  // ---------- estudo de sol ----------
  ligarSol(ligar) {
    this.renderer.sol.ativo = ligar;
    $('#painelSol').hidden = !ligar;
    $('#bSol').classList.toggle('ativo', ligar);
    if (ligar && this.renderer.modo !== '3d') this.modo('3d');
    if (ligar) {
      if (!this.solEstado) { const h = new Date(); this.solEstado = { data: `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`, hora: 10 }; }
      $('#solData').value = this.solEstado.data;
      $('#solHora').value = this.solEstado.hora;
    } else this.pararSol();
    this.atualizarSol();
  }
  atualizarSol() {
    const r = this.renderer;
    r.sol.caixa = this.caixa();
    r.sol.zChao = Math.min(...this.modelo.doc.levels.map((l) => l.elevation));
    if (!r.sol.ativo || !this.solEstado) { this.pedirDesenho(); return; }
    const prj = this.modelo.doc.project, [ano, mes, dia] = this.solEstado.data.split('-').map(Number);
    const p = posicaoSol(prj.location, ano, mes, dia, this.solEstado.hora);
    r.sol.dir = direcaoSol(p.alt, p.az, prj.northAngle || 0);
    $('#solHoraTxt').textContent = horaTexto(this.solEstado.hora);
    $('#solLocal').textContent = prj.location.city || `${fmt(prj.location.lat, 2)}°, ${fmt(prj.location.lon, 2)}°`;
    $('#solInfo').innerHTML = p.alt > 0
      ? `<span>Altura <b>${fmt(p.alt, 1)}°</b></span><span>Azimute <b>${fmt(p.az, 1)}° ${rumo(p.az)}</b></span><span>Nasce <b>${horaTexto(p.nascer)}</b></span><span>Põe <b>${horaTexto(p.por)}</b></span>`
      : `<span>Sol abaixo do horizonte · nasce ${horaTexto(p.nascer)} · põe ${horaTexto(p.por)}</span>`;
    this.pedirDesenho();
  }
  pararSol() { clearInterval(this.solAnim); this.solAnim = null; const b = $('#solPlay'); if (b) b.textContent = '▶'; }

  // todas as vistas de corte: os cortes desenhados e as quatro fachadas automáticas
  secoes() {
    const cs = this.modelo.elementos.filter((e) => e.cls === 'section');
    return cs.concat(fachadasAuto(this.caixa(), this.modelo.doc.project?.northAngle || 0));
  }

  abrirCorte(id) {
    const s = this.secoes().find((x) => x.id === id);
    if (!s) return;
    this.sairFolha();
    const c = camCorte(s);
    Object.assign(this.renderer.cam3, c);
    this.vistaAtual = { id, nome: s.name };
    this.renderer.modo = 'corte';
    document.querySelectorAll('.segmentado button').forEach((b) => b.classList.remove('ativo'));
    this.renderer.enquadrarCorte(this.caixa() || [[-5, -5, 0], [5, 5, 3]]);
    if (this.ferramentas.nomeAtual !== 'selecionar') this.ferramentas.usar('selecionar');
    this.aplicarVisibilidade();
    this.ui.atualizar();
    this.aviso(s.name);
  }

  // linhas e cotas de nível no corte (vão de ponta a ponta do modelo projetado)
  linhasNivelCorte() {
    const cx = this.caixa();
    const c = this.renderer.cam3, u = [c.n[1], -c.n[0]];
    if (!cx) { this.renderer.fixas3d = []; return; }
    let s0 = Infinity, s1 = -Infinity;
    for (const x of [cx[0][0], cx[1][0]]) for (const y of [cx[0][1], cx[1][1]]) { const s = (x - c.o[0]) * u[0] + (y - c.o[1]) * u[1]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    s0 -= 1; s1 += 1.6;
    const P = (s, z) => [c.o[0] + u[0] * s, c.o[1] + u[1] * s, z];
    // um pouco à frente do plano, para ficar por cima
    const f = (p) => [p[0] - c.n[0] * 0.05, p[1] - c.n[1] * 0.05, p[2]];
    const segs = [];
    this.niveisCorte = [];
    for (const l of this.modelo.niveisOrdenados()) {
      for (let s = s0; s < s1; s += 0.5) segs.push([f(P(s, l.elevation)), f(P(Math.min(s + 0.3, s1), l.elevation))]);
      this.niveisCorte.push({ p: f(P(s1, l.elevation)), nome: l.name, cota: l.elevation });
    }
    this.renderer.fixas3d = [{ segs, cor: [0.1, 0.45, 0.85, 0.7] }];
  }

  mudarNivel(id) {
    this.nivelAtualId = id;
    this.ui.atualizar();
    this.aplicarVisibilidade();
  }

  selecionar(id, somar = false) {
    if (id && this.modelo.el(id) && this.modelo.travado(this.modelo.el(id))) { this.aviso('Camada travada: destrave para editar'); id = null; }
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

  // a rosa dos ventos acompanha a vista (planta e 3D)
  bussola() {
    const r = this.renderer, na = ((this.modelo.doc.project?.northAngle || 0) * Math.PI) / 180;
    const c = r.modo === 'planta' ? [r.cam2.centro[0], r.cam2.centro[1]] : [r.cam.alvo[0], r.cam.alvo[1]];
    const z = this.nivelAtual().elevation, k = r.modo === 'planta' ? r.cam2.escala * 50 : r.cam.dist * 0.05;
    const a = r.naTela([c[0], c[1], z]), b = r.naTela([c[0] - Math.sin(na) * k, c[1] + Math.cos(na) * k, z]);
    if (!a || !b) return;
    const ang = Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI;
    const el = $('#bussola');
    if (el) el.style.setProperty('--ang', ang.toFixed(1) + 'deg');
  }

  // textos sobre a vista: ambientes, cotas e letras de corte na planta; níveis no corte
  rotulosAmbientes() {
    const box = $('#rotulosAmb');
    if (!box) return;
    const modo = this.renderer.modo, planta = modo === 'planta', m = this.modelo;
    const z = this.nivelAtual().elevation, h = [];
    if (planta) {
      for (const e of m.elementos) {
        if (!m.visivel(e)) continue;
        if (e.cls === 'zone' && e.level === this.nivelAtualId) {
          const c = pontoRotulo(e.pts), t = this.renderer.naTela([c[0], c[1], z]), g = this.geos.get(e.id);
          if (t) h.push(`<div class="rot-amb${this.selecao.has(e.id) ? ' sel' : ''}" style="left:${t[0]}px;top:${t[1]}px"><b>${esc(e.name)}</b><span>${fmt(g ? g.area : 0)} m²</span></div>`);
        }
        if (e.cls === 'dim' && e.level === this.nivelAtualId) {
          const [pa, pb] = resolverCota(m, e), dc = desenhoCota(pa, pb, e.off);
          if (!dc) continue;
          const t = this.renderer.naTela([dc.texto[0], dc.texto[1], z]);
          if (t) h.push(`<div class="rot-cota${this.selecao.has(e.id) ? ' sel' : ''}" style="left:${t[0]}px;top:${t[1]}px;transform:translate(-50%,-50%) rotate(${(-dc.ang * 180 / Math.PI).toFixed(2)}deg)">${fmt(dc.valor)}</div>`);
        }
        if (e.cls === 'section') {
          for (const p of [e.a, e.b]) { const t = this.renderer.naTela([p[0], p[1], z]); if (t) h.push(`<div class="rot-corte" style="left:${t[0]}px;top:${t[1]}px">${esc(e.letra || '')}</div>`); }
        }
      }
    } else if (modo === 'corte') {
      for (const l of this.niveisCorte || []) {
        const t = this.renderer.naTela(l.p);
        if (t) h.push(`<div class="rot-nivel" style="left:${t[0]}px;top:${t[1]}px"><b>${esc(l.nome)}</b><span>${l.cota >= 0 ? '+' : ''}${fmt(l.cota)}</span></div>`);
      }
    }
    box.innerHTML = h.join('');
  }

  loop() {
    const f = () => { if (this.renderer.precisa) { this.renderer.desenhar(); this.bussola(); this.rotulosAmbientes(); } requestAnimationFrame(f); };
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
      const planta = this.renderer.modo !== '3d';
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
      if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); this.selecao = new Set(this.modelo.elementos.filter((x) => x.cls !== 'opening' && this.modelo.visivel(x) && !this.modelo.travado(x)).map((x) => x.id)); this.selecionar(null, true); return; }
      if (mod && e.key.toLowerCase() === 'p') { e.preventDefault(); this.ui.dialogoPDF(); return; }
      if (alvo.id === 'vcb') {
        if (e.key === 'Enter') { e.preventDefault(); const t = alvo.value; alvo.value = ''; alvo.blur(); this.ferramentas.atual.valor?.(t); }
        if (e.key === 'Escape') { alvo.value = ''; alvo.blur(); }
        return;
      }
      // dígitos vão direto para a caixa de medida, como no SketchUp
      // depois de copiar, "x3", "*3" ou "/3" fazem a matriz
      const matriz = this.ferramentas.atual.ultimaCopia && /^[x*\/]$/i.test(e.key);
      if ((/^[0-9.,;-]$/.test(e.key) || matriz) && !mod) { const v = $('#vcb'); v.value = ''; v.focus(); return; }
      if (this.ferramentas.atual.tecla?.(e)) { e.preventDefault(); this.pedirDesenho(); return; }
      if (mod) return;
      if (e.key === 'Escape') { this.ferramentas.usar('selecionar'); this.selecionar(null); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { this.apagarSelecao(); return; }
      const k = e.key.toLowerCase();
      if (ATALHOS[k] && !mod && !e.shiftKey) { if (ATALHOS[k] === 'forma') this.ferramentas.lista.forma.modo = k === 'l' ? 'contorno' : 'retangulo'; this.ferramentas.usar(ATALHOS[k]); return; }
      if (k === 'p' && !mod) { this.modo(this.renderer.modo === 'planta' ? '3d' : 'planta'); return; }
      if (e.key === 'Home' && this.renderer.modo === 'corte') { this.renderer.enquadrarCorte(this.caixa()); return; }
      if (k === 'z' && e.shiftKey) { if (this.renderer.modo === 'corte') this.renderer.enquadrarCorte(this.caixa()); else this.enquadrar(); return; }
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
  exportarIFC(esquema = 'IFC4') {
    const txt = exportarIFC(this.modelo, this.geos, { esquema });
    const suf = { IFC2X3: '_IFC2x3', IFC4: '_IFC4', IFC4X3: '_IFC4x3' }[esquema] || '';
    this.baixar(this.nomeArquivo(suf + '.ifc'), txt, 'application/x-step');
    this.aviso(`${ESQUEMAS[esquema].nome} exportado`);
  }
  async exportarPDF(op) {
    if (op.cortesIds?.length) {
      this.aviso('Desenhando os cortes e fachadas…');
      op.cortes = [];
      for (const id of op.cortesIds) { const img = await this.imagemCorte(id, op); if (img) op.cortes.push(img); }
    }
    const r = exportarPDF(this.modelo, this.geos, op);
    this.baixar(this.nomeArquivo('_pranchas.pdf'), r.bytes, 'application/pdf');
    this.aviso(`${r.paginas} prancha${r.paginas > 1 ? 's' : ''} em PDF`);
  }

  // extensão do corte/fachada (metros): ao longo da linha (s) e na altura (z)
  medidasCorte(id) {
    const s = this.secoes().find((x) => x.id === id), cx = this.caixa();
    if (!s || !cx) return null;
    const cam = camCorte(s), u = [cam.n[1], -cam.n[0]];
    let s0 = Infinity, s1 = -Infinity;
    for (const x of [cx[0][0], cx[1][0]]) for (const y of [cx[0][1], cx[1][1]]) { const v = (x - cam.o[0]) * u[0] + (y - cam.o[1]) * u[1]; s0 = Math.min(s0, v); s1 = Math.max(s1, v); }
    s0 -= 0.6; s1 += 0.6;
    const z0 = Math.min(cx[0][2], 0) - 0.4, z1 = cx[1][2] + 0.4;
    return { sec: s, cam, s0, s1, z0, z1, larguraM: s1 - s0, alturaM: z1 - z0 };
  }

  // corte/fachada em escala, renderizado fora da tela (200 dpi para publicar, menos para a prévia) e guardado em JPEG
  async imagemCorte(id, op, dpi = 200) {
    const md = this.medidasCorte(id);
    if (!md) return null;
    const { sec: s, cam, s0, s1, z0, z1 } = md;
    const [W, H] = FORMATOS_PDF[op.formato] || FORMATOS_PDF.A3;
    const larg = W - 2 * 15 - 40, alt = H - 2 * 15 - 34 - 25;
    const escala = op.escala || [25, 50, 75, 100, 125, 200, 250, 500].find((e) => ((s1 - s0) * 1000) / e <= larg && ((z1 - z0) * 1000) / e <= alt) || 500;
    const pxmm = dpi / 25.4, wpx = Math.max(8, Math.round(((s1 - s0) * 1000 / escala) * pxmm)), hpx = Math.max(8, Math.round(((z1 - z0) * 1000 / escala) * pxmm));
    const cv = document.createElement('canvas');
    cv.width = wpx; cv.height = hpx;
    const r = new Renderer(cv);
    r.W = wpx; r.H = hpx; r.dpr = 1; cv.width = wpx; cv.height = hpx;
    r.modo = 'corte'; r.mostrarGrade = false;
    Object.assign(r.cam3, cam, { centro: [(s0 + s1) / 2, (z0 + z1) / 2], escala: (s1 - s0) / wpx });
    r.definirCena(this.itensCena());
    for (const it of r.itens.values()) { const el = this.modelo.el(it.id) || {}; it.oculto = !this.modelo.visivel(el) || el.cls === 'zone'; }
    r.desenhar();
    const c2 = document.createElement('canvas');
    c2.width = wpx; c2.height = hpx;
    const ctx = c2.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, wpx, hpx); ctx.drawImage(cv, 0, 0);
    r.gl.getExtension('WEBGL_lose_context')?.loseContext();
    const blob = await new Promise((ok) => c2.toBlob(ok, 'image/jpeg', 0.9));
    const jpeg = new Uint8Array(await blob.arrayBuffer());
    return { nome: s.name, jpeg, url: URL.createObjectURL(blob), wpx, hpx, larguraM: s1 - s0, alturaM: z1 - z0, escala, z0, niveis: this.modelo.niveisOrdenados().map((l) => ({ nome: l.name, cota: l.elevation })) };
  }

  // ---------- Caderno de Pranchas ----------
  folha(id = this.folhaAtual) { return (this.modelo.doc.sheets || []).find((f) => f.id === id); }

  abrirFolha(id) {
    if (this.renderer.sol?.ativo) this.ligarSol(false);
    this.folhaAtual = id;
    this.vistaFolhaSel = null;
    this.emPrancha = true;
    this.selecao.clear();
    document.body.classList.add('modo-prancha');
    if (this.ferramentas.nomeAtual !== 'selecionar') this.ferramentas.usar('selecionar');
    this.desenharFolha();
    this.ui.atualizar();
  }

  sairFolha() {
    if (!this.emPrancha) return;
    this.emPrancha = false;
    this.folhaAtual = null;
    document.body.classList.remove('modo-prancha');
    $('#folha').innerHTML = '';
  }

  // imagens de corte para a prévia (100 dpi), refeitas quando o modelo muda
  imagensPrevia(folha) {
    this.cachePrevia ||= new Map();
    const mapa = new Map(), faltam = [];
    for (const v of folha.vistas.filter((x) => x.tipo === 'corte')) {
      const k = `${v.ref}|${v.escala}`, kv = `${k}|${this.modelo.versao}`;
      const img = this.cachePrevia.get(kv);
      if (img) mapa.set(k, img); else faltam.push({ v, kv, k });
    }
    if (faltam.length && !this.gerandoPrevia) {
      this.gerandoPrevia = true;
      (async () => {
        for (const f of faltam) { const img = await this.imagemCorte(f.v.ref, { formato: folha.formato, escala: f.v.escala }, 90); if (img) this.cachePrevia.set(f.kv, img); }
        this.gerandoPrevia = false;
        if (this.emPrancha) this.desenharFolha();
      })();
    }
    return mapa;
  }

  desenharFolha() {
    const f = this.folha();
    const box = $('#folha');
    if (!f) { box.innerHTML = ''; return; }
    const fs = this.modelo.doc.sheets, i = fs.indexOf(f), secs = this.secoes();
    const imgs = this.imagensPrevia(f);
    const c = conteudoFolha(this.modelo, this.geos, f, imgs, i + 1, fs.length, secs);
    const PT = 72 / 25.4;
    let svg = pdfParaSvg(c.conteudo, c.W, c.H, c.imagens);
    // retângulos das vistas, para selecionar e arrastar
    const rects = f.vistas.map((v) => {
      const b = caixaVista(this.modelo, this.geos, v, imgs.get(`${v.ref}|${v.escala}`));
      const pad = 4;
      return `<rect class="vista-alvo${this.vistaFolhaSel === v.id ? ' sel' : ''}" data-vt="${v.id}" x="${((b.x0 - pad) * PT).toFixed(1)}" y="${((c.H - b.y1 - pad) * PT).toFixed(1)}" width="${((b.x1 - b.x0 + 2 * pad) * PT).toFixed(1)}" height="${((b.y1 - b.y0 + 2 * pad + 12) * PT).toFixed(1)}" rx="6"/>`;
    }).join('');
    svg = svg.replace('</svg>', rects + '</svg>');
    box.innerHTML = `<div class="folha-papel" style="aspect-ratio:${c.W}/${c.H}">${svg}</div>`;
    const el = box.querySelector('svg');
    let arrasto = null;
    const emMm = (ev) => { const r = el.getBoundingClientRect(); return [((ev.clientX - r.left) / r.width) * c.W, c.H - ((ev.clientY - r.top) / r.height) * c.H]; };
    el.querySelectorAll('.vista-alvo').forEach((rc) => (rc.onpointerdown = (ev) => {
      ev.stopPropagation();
      el.setPointerCapture(ev.pointerId);
      const v = f.vistas.find((x) => x.id === rc.dataset.vt);
      this.vistaFolhaSel = v.id;
      el.querySelectorAll('.vista-alvo').forEach((x) => x.classList.toggle('sel', x === rc));
      arrasto = { v, rc, ini: emMm(ev), x: v.x, y: v.y, x0: +rc.getAttribute('x'), y0: +rc.getAttribute('y') };
      this.ui.inspetor();
    }));
    el.onpointermove = (ev) => {
      if (!arrasto) return;
      const p = emMm(ev), dx = p[0] - arrasto.ini[0], dy = p[1] - arrasto.ini[1];
      arrasto.rc.setAttribute('x', (arrasto.x0 + dx * PT).toFixed(1)); arrasto.rc.setAttribute('y', (arrasto.y0 - dy * PT).toFixed(1));
      arrasto.d = [dx, dy];
    };
    el.onpointerup = () => {
      const a = arrasto; arrasto = null;
      if (!a || !a.d || Math.hypot(a.d[0], a.d[1]) < 0.5) return;
      this.modelo.operar('Mover vista na prancha', (d) => { const v = d.sheets.find((x) => x.id === f.id).vistas.find((x) => x.id === a.v.id); v.x = Math.round(a.x + a.d[0]); v.y = Math.round(a.y + a.d[1]); });
    };
    el.onpointerdown = () => { this.vistaFolhaSel = null; el.querySelectorAll('.vista-alvo').forEach((x) => x.classList.remove('sel')); this.ui.inspetor(); };
  }

  novaFolha() {
    const n = (this.modelo.doc.sheets || []).length + 1;
    const id = this.modelo.operar('Nova prancha', (d) => { const f = { id: 'F' + d.seq++, numero: `A${String(n).padStart(2, '0')}`, nome: `Prancha ${n}`, formato: 'A3', vistas: [] }; d.sheets.push(f); return f.id; });
    this.abrirFolha(id);
  }

  // medidas dos cortes para a montagem automática (sem renderizar)
  imagensFalsas(folhas) {
    const mapa = new Map();
    for (const f of folhas) for (const v of f.vistas) if (v.tipo === 'corte') { const md = this.medidasCorte(v.ref); if (md) mapa.set(`${v.ref}|${v.escala}`, md); }
    return mapa;
  }

  projetoLegal() {
    const m = this.modelo;
    if (!m.paredes().length) { this.aviso('Modele as paredes antes de montar o Projeto legal'); return; }
    const secs = this.secoes();
    const folhas = montarProjetoLegal(m, this.geos, secs, (id) => this.medidasCorte(id) || { larguraM: 10, alturaM: 4 });
    const falsas = this.imagensFalsas(folhas);
    folhas.forEach((f) => arrumar(m, this.geos, f, falsas));
    m.operar('Projeto legal', (d) => { d.sheets = d.sheets.filter((f) => !f.legal).concat(folhas.map((f) => ({ ...f, legal: true }))); });
    const est = estatisticasLegal(m, this.geos);
    this.aviso(`Projeto legal: ${folhas.length} pranchas · área construída ${fmt(est.total)} m²`);
    this.abrirFolha(m.doc.sheets.find((f) => f.legal).id);
  }

  async publicarCaderno(ids = null) {
    const m = this.modelo, folhas = (m.doc.sheets || []).filter((f) => !ids || ids.includes(f.id));
    if (!folhas.length) { this.aviso('Nenhuma prancha no caderno'); return; }
    this.aviso('Publicando o caderno…');
    const imgs = new Map();
    for (const f of folhas) for (const v of f.vistas.filter((x) => x.tipo === 'corte')) {
      const k = `${v.ref}|${v.escala}`;
      if (!imgs.has(k)) { const img = await this.imagemCorte(v.ref, { formato: f.formato, escala: v.escala }, 200); if (img) imgs.set(k, img); }
    }
    const r = exportarCaderno(m, this.geos, folhas, imgs, this.secoes());
    this.baixar(this.nomeArquivo(ids ? `_${folhas[0].numero}.pdf` : '_caderno.pdf'), r.bytes, 'application/pdf');
    this.aviso(`Caderno publicado: ${r.paginas} prancha${r.paginas > 1 ? 's' : ''}`);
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
  // Forma → Elemento: reconhece peças do SketchUp (pela geometria) e converte formas
  reconhecerPecas(ids) {
    const m = this.modelo, conta = { parede: 0, laje: 0, forma: 0 };
    const pos = Object.fromEntries(ids.map((id) => [id, this.geos.get(id)?.solid.pos]).filter(([, p]) => p && p.length));
    const novos = m.operar('Reconhecer elementos', (d) => Object.entries(pos).map(([id, p]) => { const r = reconhecer(m, d, id, p); if (r) conta[r.tipo]++; return r?.id; }).filter(Boolean));
    this.selecao = new Set(novos); this.selecionar(null, true);
    this.aviso(`Reconhecido: ${conta.parede} parede(s), ${conta.laje} laje(s), ${conta.forma} forma(s)`);
  }
  converterForma(id, em, tipo) {
    const m = this.modelo;
    const novos = m.operar(em === 'laje' ? 'Forma em laje' : 'Forma em paredes', (d) => em === 'laje' ? formaEmLaje(m, d, id) : formaEmParedes(m, d, id, tipo));
    this.selecao = new Set(novos); this.selecionar(null, true);
    this.aviso(em === 'laje' ? 'A forma virou laje' : `A forma virou ${novos.length} paredes`);
  }

  async importarSketchUp(arquivo) {
    this.aviso(`Lendo ${arquivo.name}…`);
    try {
      const bytes = new Uint8Array(await arquivo.arrayBuffer());
      const r = await importarSkp(this.modelo, bytes, { level: this.nivelAtualId });
      this.selecao = new Set(r.ids);
      this.selecionar(null, true);
      this.enquadrar();
      this.aviso(`SketchUp importado: ${r.ids.length} peças, ${r.tris.toLocaleString('pt-BR')} triângulos, ${r.etiquetas} etiquetas`);
    } catch (err) {
      console.error(err);
      this.aviso('Não foi possível ler o .skp: ' + (err.message || err));
    }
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
    const bar = $('#barraEdicao');
    bar.innerHTML = EDICAO.map((d) => d === '|' ? '<div class="div"></div>'
      : `<button data-f="${d[0]}" title="${d[1]} (${d[2]})"><svg viewBox="0 0 24 24">${ICONES[d[0]]}</svg><span>${d[1]}</span></button>`).join('');
    bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f === 'apagar') app.apagarSelecao(); else app.ferramentas.usar(b.dataset.f); });
    const menuP = $('#menuProjeto');
    $('#bProjeto').onclick = (e) => { e.stopPropagation(); $('#menuArquivo').classList.remove('aberto'); menuP.classList.toggle('aberto'); };
    document.addEventListener('click', () => menuP.classList.remove('aberto'));
    menuP.onclick = (e) => {
      const a = e.target.dataset.acao;
      if (a === 'local') this.dialogoProjeto();
      if (a === 'materiais') this.dialogoMateriais();
      if (a === 'eixoReset') app.modelo.operar('Eixo de trabalho', (d) => { d.workAxes = { origin: [0, 0], angle: 0 }; });
    };
    $('#bSol').onclick = () => app.ligarSol(!app.renderer.sol.ativo);
    $('#solFechar').onclick = () => app.ligarSol(false);
    $('#solData').onchange = (e) => { app.solEstado.data = e.target.value; app.atualizarSol(); };
    $('#solHora').oninput = (e) => { app.solEstado.hora = parseFloat(e.target.value); app.atualizarSol(); };
    document.querySelectorAll('.sol-atalhos button').forEach((b) => (b.onclick = () => {
      const ano = (app.solEstado.data || '2026').slice(0, 4); app.solEstado.data = `${ano}-${b.dataset.d}`; $('#solData').value = app.solEstado.data; app.atualizarSol();
    }));
    $('#solPlay').onclick = () => {
      if (app.solAnim) { app.pararSol(); return; }
      $('#solPlay').textContent = '❚❚';
      app.solAnim = setInterval(() => {
        app.solEstado.hora += 0.1; if (app.solEstado.hora > 20) app.solEstado.hora = 5;
        $('#solHora').value = app.solEstado.hora; app.atualizarSol();
      }, 60);
    };
    $('#bSalvarVista').onclick = () => {
      if (app.renderer.modo !== '3d') app.modo('3d');
      const n = (app.modelo.doc.views || []).length + 1;
      app.modelo.operar('Salvar vista', (d) => { d.views ||= []; d.views.push({ id: 'V' + d.seq++, name: `Vista ${n}`, cam: JSON.parse(JSON.stringify(app.renderer.cam)) }); });
      app.aviso(`Vista ${n} salva no Mapa do Projeto`);
    };
    $('#bNovaCamada').onclick = () => app.modelo.operar('Nova camada', (d) => { d.layers.push({ id: 'L-' + d.seq++, name: `Camada ${d.layers.length + 1}`, visible: true, locked: false }); });
    document.querySelectorAll('.segmentado button').forEach((b) => (b.onclick = () => app.modo(b.dataset.modo)));
    $('#nivel').onchange = (e) => app.mudarNivel(e.target.value);
    $('#bDesfazer').onclick = () => { const r = app.modelo.undo(); if (r) app.aviso('Desfeito: ' + r); };
    $('#bRefazer').onclick = () => { const r = app.modelo.redo(); if (r) app.aviso('Refeito: ' + r); };
    const nome = $('#nomeProjeto');
    nome.onchange = () => app.modelo.operar('Nome do projeto', (d) => { d.name = nome.value.trim() || 'Projeto sem título'; });
    nome.onkeydown = (e) => { if (e.key === 'Enter') nome.blur(); };
    const menu = $('#menuArquivo');
    $('#bArquivo').onclick = (e) => { e.stopPropagation(); $('#menuProjeto').classList.remove('aberto'); menu.classList.toggle('aberto'); };
    document.addEventListener('click', () => menu.classList.remove('aberto'));
    menu.onclick = (e) => {
      const a = e.target.dataset.acao;
      if (a === 'novo') app.novo();
      if (a === 'exemplo') app.exemplo();
      if (a === 'abrir') $('#arquivo').click();
      if (a === 'skp') $('#arquivoSkp').click();
      if (a === 'salvar') app.salvarArquivo();
      if (a === 'ifc') this.dialogoIFC();
      if (a === 'pdf') this.dialogoPDF();
      if (a === 'png') { app.renderer.desenhar(); app.canvas.toBlob((b) => app.baixar(app.nomeArquivo('.png'), b, 'image/png')); }
    };
    $('#arquivo').onchange = (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => app.abrirArquivo(t)); e.target.value = ''; };
    $('#arquivoSkp').onchange = (e) => { const f = e.target.files[0]; if (f) app.importarSketchUp(f); e.target.value = ''; };
    $('#bLicenca').onclick = () => $('#dlgLicenca').showModal();
    $('#bComecar').onclick = () => app.ferramentas.usar('parede');
    $('#bExemplo').onclick = () => app.exemplo();
  }

  ferramentaMudou(nome) {
    document.querySelectorAll('#dock button, #barraEdicao button').forEach((b) => b.classList.toggle('ativo', b.dataset.f === nome));
    this.barra();
    this.app.canvas.style.cursor = nome === 'selecionar' ? '' : 'crosshair';
    this.inspetor();
  }

  atualizar() {
    const m = this.app.modelo, d = m.doc;
    if (document.activeElement !== $('#nomeProjeto')) $('#nomeProjeto').value = d.name;
    $('#nivel').innerHTML = m.niveisOrdenados().reverse().map((l) => `<option value="${l.id}"${l.id === this.app.nivelAtualId ? ' selected' : ''}>${esc(l.name)}</option>`).join('');
    $('#bDesfazer').disabled = !m.desfazer.length;
    $('#bRefazer').disabled = !m.refazer.length;
    // mapa do projeto: plantas, cortes, fachadas, 3D e vistas salvas
    const va = this.app.vistaAtual, modo = this.app.renderer.modo;
    const item = (attrs, nome, meta, ativo) => `<li ${attrs} class="${ativo ? 'ativo' : ''}"><span>${nome}</span><span class="meta">${meta}</span></li>`;
    const secs = this.app.secoes();
    $('#mapaProjeto').innerHTML =
      '<li class="grupo-mapa grupo-acao"><span>Plantas · níveis</span><button class="mini" id="bNovoNivel" title="Novo nível (dois cliques numa planta editam nome e cota)">+</button></li>' + m.niveisOrdenados().reverse().map((l) => item(`data-v="planta" data-n="${l.id}"`, esc(l.name), `${l.elevation >= 0 ? '+' : ''}${fmt(l.elevation)}`, modo === 'planta' && l.id === this.app.nivelAtualId)).join('') +
      '<li class="grupo-mapa">Cortes e fachadas</li>' + secs.map((s) => item(`data-v="corte" data-s="${s.id}"`, esc(s.name), s.kind === 'fachada' ? 'fachada' : 'corte', modo === 'corte' && va?.id === s.id)).join('') +
      '<li class="grupo-mapa">3D</li>' + item('data-v="3d"', 'Perspectiva', '', modo === '3d' && !this.app.vistaSalva && !this.app.emPrancha) +
      (d.views || []).map((v) => item(`data-v="salva" data-w="${v.id}"`, esc(v.name), 'vista', modo === '3d' && this.app.vistaSalva === v.id && !this.app.emPrancha)).join('') +
      '<li class="grupo-mapa grupo-acao"><span>Caderno de pranchas</span><button class="mini" id="bNovaFolha" title="Nova prancha">+</button></li>' +
      (d.sheets || []).map((f) => item(`data-v="folha" data-f="${f.id}"`, `${esc(f.numero)} · ${esc(f.nome)}`, f.formato, this.app.emPrancha && this.app.folhaAtual === f.id)).join('') +
      `<li data-v="legal" class="acao-mapa"><span>⚙︎ Montar Projeto legal</span><span class="meta"></span></li>` +
      ((d.sheets || []).length ? `<li data-v="publicar" class="acao-mapa"><span>⤓ Publicar caderno (PDF)</span><span class="meta"></span></li>` : '');
    $('#mapaProjeto').querySelectorAll('li[data-v]').forEach((li) => (li.onclick = () => {
      const v = li.dataset.v;
      this.app.vistaSalva = null;
      if (v === 'planta') { if (this.app.renderer.modo === 'planta') { if (li.dataset.n !== this.app.nivelAtualId) this.app.mudarNivel(li.dataset.n); } else { this.app.nivelAtualId = li.dataset.n; this.app.modo('planta'); } }
      if (v === 'corte') this.app.abrirCorte(li.dataset.s);
      if (v === '3d') this.app.modo('3d');
      if (v === 'folha') { this.app.abrirFolha(li.dataset.f); return; }
      if (v === 'legal') { this.app.projetoLegal(); return; }
      if (v === 'publicar') { this.app.publicarCaderno(); return; }
      if (v === 'salva') { const w = d.views.find((x) => x.id === li.dataset.w); if (w) { Object.assign(this.app.renderer.cam, JSON.parse(JSON.stringify(w.cam))); this.app.modo('3d'); this.app.vistaSalva = w.id; this.atualizar(); } }
    }));
    $('#mapaProjeto').querySelectorAll('li[data-v=planta]').forEach((li) => (li.ondblclick = () => this.editarNivel(li.dataset.n)));
    $('#bNovaFolha').onclick = (ev) => { ev.stopPropagation(); this.app.novaFolha(); };
    $('#bNovoNivel').onclick = (ev) => { ev.stopPropagation(); m.operar('Novo nível', (dd) => {
      const top = [...dd.levels].sort((a, b) => b.elevation - a.elevation)[0];
      const id = 'N' + dd.seq++;
      dd.levels.push({ id, name: `Nível ${dd.levels.length}`, elevation: Math.round((top.elevation + 3) * 100) / 100, height: 2.8 });
    }); };
    // camadas
    const ICO_OLHO = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
    const ICO_TRAVA = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
    $('#listaCamadas').innerHTML = d.layers.map((l) => {
      const n = m.elementos.filter((e) => e.layer === l.id).length;
      return `<li data-l="${l.id}" class="${l.visible === false ? 'apagada' : ''}"><span class="nome-c">${esc(l.name)}</span><span class="meta">${n}</span>
        <button class="mini olho${l.visible === false ? ' off' : ''}" data-x="vis" title="Mostrar/ocultar">${ICO_OLHO}</button>
        <button class="mini trava${l.locked ? ' on' : ''}" data-x="trava" title="Travar/destravar">${ICO_TRAVA}</button></li>`;
    }).join('');
    $('#listaCamadas').querySelectorAll('li').forEach((li) => {
      const id = li.dataset.l;
      li.querySelectorAll('button').forEach((b) => (b.onclick = (ev) => {
        ev.stopPropagation();
        m.operar(b.dataset.x === 'vis' ? 'Mostrar camada' : 'Travar camada', (dd) => { const l = dd.layers.find((x) => x.id === id); if (b.dataset.x === 'vis') l.visible = l.visible === false; else l.locked = !l.locked; });
        if (b.dataset.x === 'vis' || b.dataset.x === 'trava') for (const sid of [...this.app.selecao]) { const e = m.el(sid); if (e && (!m.visivel(e) || m.travado(e))) this.app.selecao.delete(sid); }
      }));
      li.onclick = () => { this.app.selecao = new Set(m.elementos.filter((e) => e.layer === id && m.visivel(e) && !m.travado(e)).map((e) => e.id)); this.app.selecionar(null, true); };
      li.ondblclick = () => this.renomearCamada(id);
    });
    // ambientes do nível (quadro de áreas)
    const zs = m.elementos.filter((e) => e.cls === 'zone' && e.level === this.app.nivelAtualId).sort((a, b) => String(a.number).localeCompare(String(b.number)));
    const geos = this.app.geos || new Map();
    const tot = zs.reduce((s, e) => s + (geos.get(e.id)?.area || 0), 0);
    $('#listaAmbientes').innerHTML = zs.length ? zs.map((e) => `<li data-z="${e.id}" class="${this.app.selecao.has(e.id) ? 'ativo' : ''}"><span><i class="pinta" style="background:${(CATEGORIAS_AMBIENTE.find((c) => c[0] === e.cat) || CATEGORIAS_AMBIENTE[0])[2]}"></i>${esc(e.number)} · ${esc(e.name)}</span><span class="meta">${fmt(geos.get(e.id)?.area || 0)} m²</span></li>`).join('') +
      `<li class="total"><span>Total do nível</span><span class="meta">${fmt(tot)} m²</span></li>` : '<li class="vazia"><span>Use Ambiente (Z) e clique dentro das paredes</span></li>';
    $('#listaAmbientes').querySelectorAll('li[data-z]').forEach((li) => (li.onclick = () => this.app.selecionar(li.dataset.z)));
    // modelo
    const cont = (c) => m.elementos.filter((e) => e.cls === c).length;
    const portas = m.elementos.filter((e) => e.cls === 'opening' && m.medidasAbertura(e).kind === 'door').length;
    $('#listaElementos').innerHTML = [['Paredes', cont('wall'), 'wall'], ['Lajes', cont('slab'), 'slab'], ['Portas', portas, 'door'], ['Janelas', cont('opening') - portas, 'window'], ['Pilares', cont('column'), 'column'], ['Vigas', cont('beam'), 'beam'], ['Objetos', cont('object'), 'object'], ['Ambientes', cont('zone'), 'zone'], ...(cont('mass') ? [['Formas', cont('mass'), 'mass']] : []), ...(cont('mesh') ? [['Peças do SketchUp', cont('mesh'), 'mesh']] : [])]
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
      ['Estrutura (volume)', fmt(soma((l) => l.cls === 'column' || l.cls === 'beam', 'volume')) + ' m³'],
      ['Ambientes (área útil)', fmt(soma((l) => l.cls === 'zone', 'area')) + ' m²'],
      ['Objetos', String(q.filter((l) => l.cls === 'object').length) + ' un'],
    ].map(([a, b]) => `<span class="q-rot">${a}</span><span class="q-val">${b}</span>`).join('');
    this.inspetor();
    this.barra();
  }

  barra() {
    const f = this.app.ferramentas?.nomeAtual;
    const mostrar = this.app.selecao.size > 0 || FERR_EDICAO.has(f);
    $('#barraEdicao').classList.toggle('visivel', mostrar);
  }

  renomearCamada(id) {
    const m = this.app.modelo, l = m.camada(id);
    const li = document.querySelector(`#listaCamadas li[data-l="${id}"]`);
    if (!li || !l) return;
    li.onclick = null;
    li.innerHTML = `<input class="ed-nome" value="${esc(l.name)}" aria-label="Nome da camada">`;
    const n = li.querySelector('input');
    n.focus(); n.select();
    const salvar = () => { m.operar('Renomear camada', (d) => { const x = d.layers.find((v) => v.id === id); x.name = n.value.trim() || x.name; }); this.atualizar(); };
    n.onkeydown = (e) => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') this.atualizar(); e.stopPropagation(); };
    n.onblur = salvar;
  }

  // ---------- diálogos ----------
  abrirDialogo(html, ligar) {
    const dlg = $('#dlg');
    dlg.innerHTML = html;
    dlg.showModal();
    dlg.querySelectorAll('[data-fechar]').forEach((b) => (b.onclick = () => dlg.close()));
    ligar?.(dlg);
  }

  dialogoProjeto() {
    const d = this.app.modelo.doc, p = d.project, l = p.location, s = p.survey;
    const c = (rot, id, v, ph = '') => `<label class="campo"><span>${rot}</span><input id="${id}" value="${esc(v)}" placeholder="${esc(ph)}"></label>`;
    this.abrirDialogo(`<h2>PROJETO</h2><p class="sub">Local, norte e ponto de levantamento. Vão para o IFC, o estudo de sol e as pranchas.</p>
      <div class="grade2">
        ${c('Nome', 'pNome', d.name)}${c('Autor', 'pAutor', d.author, 'Seu nome ou escritório')}
        ${c('Endereço', 'pEnd', l.address, 'Rua, número')}${c('Cidade', 'pCid', l.city)}
        ${c('Latitude', 'pLat', fmt(l.lat, 5), '-23,30450')}${c('Longitude', 'pLon', fmt(l.lon, 5), '-51,16960')}
        ${c('Altitude (m)', 'pAlt', fmt(l.alt, 1))}${c('Fuso (UTC)', 'pTz', String(l.tz))}
      </div>
      <div class="grupo"><div class="grupo-tit">NORTE E PONTO DE LEVANTAMENTO</div>
      <div class="grade2">
        ${c('Norte verdadeiro (°)', 'pNorte', fmt(p.northAngle, 2), '0 = para cima na planta')}${c('Sistema (EPSG)', 'pEpsg', String(s.epsg || ''), '31982')}
        ${c('Leste (E, m)', 'pE', fmt(s.e, 3))}${c('Norte (N, m)', 'pN', fmt(s.n, 3))}
        ${c('Cota (m)', 'pZ', fmt(s.z, 3))}${c('Nome do sistema', 'pCrs', s.crs || '')}
      </div></div>
      <div class="grupo"><div class="grupo-tit">TERRENO (PROJETO LEGAL)</div>
      <div class="grade2">
        ${c('Área do terreno (m²)', 'pTer', fmt(p.terreno?.area || 0), '360,00')}${c('Área permeável (m²)', 'pPerm', fmt(p.terreno?.permeavel || 0), '72,00')}
      </div></div>
      <div class="linha-acoes"><button class="botao" data-fechar>Cancelar</button><button class="botao primario" id="pSalvar">Salvar</button></div>`, (dlg) => {
      dlg.querySelector('#pSalvar').onclick = () => {
        const v = (id) => dlg.querySelector('#' + id).value.trim(), nn = (id, def) => { const x = parseNum(v(id)); return isNaN(x) ? def : x; };
        this.app.modelo.operar('Projeto', (dd) => {
          dd.name = v('pNome') || dd.name; dd.author = v('pAutor');
          const L = dd.project.location, S = dd.project.survey;
          L.address = v('pEnd'); L.city = v('pCid'); L.lat = nn('pLat', L.lat); L.lon = nn('pLon', L.lon); L.alt = nn('pAlt', L.alt); L.tz = nn('pTz', L.tz);
          dd.project.northAngle = nn('pNorte', 0);
          dd.project.terreno = { area: nn('pTer', 0), permeavel: nn('pPerm', 0) };
          S.e = nn('pE', 0); S.n = nn('pN', 0); S.z = nn('pZ', 0); S.epsg = parseInt(v('pEpsg'), 10) || null; S.crs = v('pCrs');
        });
        dlg.close();
        this.app.aviso('Projeto atualizado');
      };
    });
  }

  dialogoMateriais() {
    const m = this.app.modelo;
    const linhas = () => m.doc.materials.map((x) => `<tr data-m="${x.id}"><td><input type="color" value="${x.color}" data-k="color" aria-label="Cor"></td>
      <td><input value="${esc(x.name)}" data-k="name"></td><td><input value="${esc(x.category || '')}" data-k="category"></td>
      <td><input class="num" value="${x.priority}" data-k="priority" inputmode="numeric"></td></tr>`).join('');
    this.abrirDialogo(`<h2>MATERIAIS</h2><p class="sub">Materiais de construção. A prioridade (0 a 999) decide quem corta quem nas interseções, como no ArchiCAD.</p>
      <div class="tabela-rolar"><table class="tabela"><thead><tr><th></th><th>Nome</th><th>Categoria</th><th>Prioridade</th></tr></thead><tbody id="tMat">${linhas()}</tbody></table></div>
      <div class="linha-acoes"><button class="botao" id="mNovo">Novo material</button><button class="botao primario" data-fechar>Pronto</button></div>`, (dlg) => {
      const ligar = () => dlg.querySelectorAll('#tMat input').forEach((inp) => (inp.onchange = () => {
        const id = inp.closest('tr').dataset.m, k = inp.dataset.k;
        m.operar('Material', (d) => { const x = d.materials.find((y) => y.id === id); x[k] = k === 'priority' ? Math.max(0, Math.min(999, parseInt(inp.value, 10) || 0)) : inp.value; });
      }));
      ligar();
      dlg.querySelector('#mNovo').onclick = () => { m.operar('Novo material', (d) => d.materials.push({ id: 'M-' + d.seq++, name: 'Novo material', color: '#d9d6cf', priority: 500, category: '' })); dlg.querySelector('#tMat').innerHTML = linhas(); ligar(); };
    });
  }

  dialogoIFC() {
    this.abrirDialogo(`<h2>EXPORTAR IFC</h2><p class="sub">Escolha a versão pedida pelo cliente ou pela prefeitura.</p>
      <div class="opcoes-radio">
        <label><input type="radio" name="esq" value="IFC2X3"><span><b>IFC 2x3</b><small>Coordination View 2.0 · o mais aceito por órgãos públicos e softwares antigos</small></span></label>
        <label><input type="radio" name="esq" value="IFC4" checked><span><b>IFC 4</b><small>Reference View · materiais em camadas, ponto de levantamento</small></span></label>
        <label><input type="radio" name="esq" value="IFC4X3"><span><b>IFC 4.3</b><small>Versão ISO 16739-1:2024 · a mais nova</small></span></label>
      </div>
      <div class="linha-acoes"><button class="botao" data-fechar>Cancelar</button><button class="botao primario" id="iOk">Exportar</button></div>`, (dlg) => {
      dlg.querySelector('#iOk').onclick = () => { this.app.exportarIFC(dlg.querySelector('input[name=esq]:checked').value); dlg.close(); };
    });
  }

  dialogoPDF() {
    const m = this.app.modelo;
    const comAlgo = new Set(m.elementos.map((e) => e.level));
    const niveis = m.niveisOrdenados();
    this.abrirDialogo(`<h2>PRANCHAS EM PDF</h2><p class="sub">Uma planta por nível, em escala, com carimbo. Vetorial: imprime nítido em qualquer tamanho.</p>
      <div class="grade2">
        <label class="campo"><span>Formato</span><select id="fFmt">${Object.keys(FORMATOS).map((k) => `<option${k === 'A3' ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
        <label class="campo"><span>Escala</span><select id="fEsc"><option value="">Automática</option>${ESCALAS.map((e) => `<option value="${e}">1:${e}</option>`).join('')}</select></label>
      </div>
      <div class="grupo"><div class="grupo-tit">PLANTAS (UMA PRANCHA POR NÍVEL)</div>
      ${niveis.map((l) => `<label class="check"><input type="checkbox" data-k="n" value="${l.id}"${comAlgo.has(l.id) ? ' checked' : ''}> ${esc(l.name)}</label>`).join('')}</div>
      <div class="grupo"><div class="grupo-tit">CORTES E FACHADAS</div>
      ${this.app.secoes().map((s) => `<label class="check"><input type="checkbox" data-k="s" value="${s.id}"${s.kind === 'corte' ? ' checked' : ''}> ${esc(s.name)}</label>`).join('')}</div>
      <div class="linha-acoes"><button class="botao" data-fechar>Cancelar</button><button class="botao primario" id="fOk">Exportar PDF</button></div>`, (dlg) => {
      dlg.querySelector('#fOk').onclick = () => {
        const ns = [...dlg.querySelectorAll('.check input[data-k=n]:checked')].map((i) => i.value);
        const ss = [...dlg.querySelectorAll('.check input[data-k=s]:checked')].map((i) => i.value);
        if (!ns.length && !ss.length) { this.app.aviso('Escolha ao menos uma planta ou um corte'); return; }
        this.app.exportarPDF({ formato: dlg.querySelector('#fFmt').value, escala: parseInt(dlg.querySelector('#fEsc').value, 10) || null, niveis: niveis.map((l) => l.id).filter((id) => ns.includes(id)), cortesIds: ss });
        dlg.close();
      };
    });
  }

  // edição no próprio item da lista (nome e cota), sem janelas do navegador
  editarNivel(id) {
    const m = this.app.modelo, l = m.nivel(id);
    const li = document.querySelector(`#mapaProjeto li[data-v=planta][data-n="${id}"]`);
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
    if (app.emPrancha) { this.inspetorFolha(); return; }
    const sel = [...app.selecao].map((id) => m.el(id)).filter(Boolean);
    const f = app.ferramentas?.nomeAtual;
    let h = '';
    if (sel.length === 1) h = this.painelElemento(sel[0]);
    else if (sel.length > 1) {
      h = `<h2>${sel.length} elementos</h2><p class="sub">${[...new Set(sel.map((e) => CLASSES[e.cls].nome))].join(', ')}</p>`;
      const paredes = sel.filter((e) => e.cls === 'wall');
      if (paredes.length === sel.length) h += campoSel('Tipo', 'm_tipo', m.doc.wallTypes.map((t) => [t.id, t.name]), paredes.every((p) => p.type === paredes[0].type) ? paredes[0].type : '');
      const pecas = sel.filter((e) => e.cls === 'mesh' || e.cls === 'mass');
      if (pecas.length) h += `<div class="linha-acoes"><button class="botao primario" data-conv="reconhecer">Reconhecer ${pecas.length} peça${pecas.length > 1 ? 's' : ''}</button></div>`;
      const cs = sel.filter((e) => e.cls !== 'opening');
      if (cs.length) h += campoSel('Camada', 'm_camada', m.doc.layers.map((l) => [l.id, l.name]), cs.every((e) => e.layer === cs[0].layer) ? cs[0].layer : '');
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
    } else if (f === 'objeto') {
      const cats = [...new Set(m.doc.objectTypes.map((t) => t.cat))];
      h = '<h2>Biblioteca</h2><p class="sub">Escolha e passe perto de uma parede · R gira · F espelha</p>' + cats.map((c) => `<div class="grupo-tit">${esc(c.toUpperCase())}</div><div class="biblioteca">` +
        m.doc.objectTypes.filter((t) => t.cat === c).map((t) => `<button class="item-bib${t.id === app.opcoesObjeto.type ? ' ativo' : ''}" data-obj="${t.id}"><span>${esc(t.name)}</span><small>${fmt(t.w)} × ${fmt(t.d)} × ${fmt(t.h)}</small></button>`).join('') + '</div>').join('');
    } else if (f === 'pilar') {
      h = '<h2>Pilar</h2><p class="sub">Clique para pôr · R gira 90° · do nível até o de cima</p>' + campoSel('Tipo', 'op_tipo', m.doc.columnTypes.map((t) => [t.id, t.name]), app.opcoesPilar.type);
    } else if (f === 'viga') {
      h = '<h2>Viga</h2><p class="sub">Em cadeia, de apoio em apoio · o topo fica no nível de cima</p>' + campoSel('Tipo', 'op_tipo', m.doc.beamTypes.map((t) => [t.id, t.name]), app.opcoesViga.type) +
        campo('Topo (m)', 'op_off', fmt(app.opcoesViga.offset || 0), '0 = no nível de cima');
    } else if (f === 'ambiente') {
      const o = app.opcoesAmbiente;
      h = `<h2>Ambiente</h2><p class="sub">${app.ferramentas.lista.ambiente.modo === 'clique' ? 'Clique dentro do espaço fechado por paredes · L para desenhar o contorno' : 'Contorno à mão · L volta ao clique'}</p>` +
        campo('Nome', 'op_nome', o.nome, 'Ambiente N') + campoSel('Categoria', 'op_cat', CATEGORIAS_AMBIENTE.map(([k, n]) => [k, n]), o.cat);
    } else if (f === 'forma') {
      const md = app.ferramentas.lista.forma.modo;
      h = '<h2>Forma</h2><p class="sub">Estudo livre, como no SketchUp: desenhe, puxe (U) e depois transforme em laje ou paredes.</p>' +
        '<div class="segmentado largo">' + [['retangulo', 'Retângulo R'], ['contorno', 'Contorno L'], ['circulo', 'Círculo C']].map(([k, n]) => `<button data-modo-forma="${k}" class="${md === k ? 'ativo' : ''}">${n}</button>`).join('') + '</div>';
    } else if (f === 'empurrar') {
      h = '<h2>Empurrar/Puxar</h2><p class="sub">Clique numa forma ou parede, suba ou desça o mouse e clique de novo. Ou digite a distância e Enter: vale para a última forma desenhada.</p>';
    } else if (f === 'eixos') {
      const ua = m.doc.workAxes;
      h = `<h2>Eixo de trabalho</h2><p class="sub">Encaixes, eixos e grade seguem o eixo de trabalho, como os Eixos do SketchUp e o plano de edição do ArchiCAD.</p>` +
        leitura('Origem', `${fmt(ua.origin[0])} ; ${fmt(ua.origin[1])}`) + leitura('Ângulo', fmt(ua.angle, 1) + '°') +
        '<div class="linha-acoes"><button class="botao" data-acao="eixoReset">Voltar ao eixo do projeto</button></div>';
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

  // ---------- inspetor da prancha ----------
  inspetorFolha() {
    const app = this.app, m = app.modelo, box = $('#inspetor'), f = app.folha();
    if (!f) { box.hidden = true; return; }
    const secs = app.secoes();
    const v = f.vistas.find((x) => x.id === app.vistaFolhaSel);
    const escOps = ESCALAS.map((e) => [String(e), `1:${e}`]);
    let h;
    if (v) {
      h = `<h2>${esc(nomeVista(m, v, secs))}</h2><p class="sub">Vista na prancha ${esc(f.numero)} · arraste para mover</p>` +
        (v.tipo !== 'quadro' ? campoSel('Escala', 'vEsc', escOps, String(v.escala)) : '') +
        leitura('Posição', `${fmt(v.x, 0)} ; ${fmt(v.y, 0)} mm`) +
        `<div class="linha-acoes">${v.tipo === 'planta' ? '<button class="botao" data-fa="abrirVista">Abrir a planta</button>' : v.tipo === 'corte' ? '<button class="botao" data-fa="abrirVista">Abrir o corte</button>' : ''}<button class="botao perigo" data-fa="tirarVista">Tirar da prancha</button></div>`;
    } else {
      const ops = [...m.niveisOrdenados().map((l) => [`planta|${l.id}`, `Planta ${l.name}`]), ...secs.map((s) => [`corte|${s.id}`, s.name]),
        ['quadro|areas', 'Quadro de áreas'], ['quadro|esquadrias', 'Quadro de esquadrias'], ['quadro|legal', 'Estatísticas do projeto']];
      h = `<h2>${esc(f.numero)} · ${esc(f.nome)}</h2><p class="sub">${f.vistas.length} vista${f.vistas.length === 1 ? '' : 's'} · o carimbo mostra "Indicada" quando as escalas são diferentes</p>` +
        campo('Número', 'fNum', f.numero) + campo('Nome', 'fNome', f.nome) + campoSel('Formato', 'fFmt', Object.keys(FORMATOS).map((k) => [k, k]), f.formato) +
        '<div class="grupo"><div class="grupo-tit">PÔR UMA VISTA</div>' + campoSel('Vista', 'fAddV', ops, ops[0][0]) + campoSel('Escala', 'fAddE', escOps, '50') +
        '<div class="linha-acoes"><button class="botao primario" data-fa="addVista">Pôr na prancha</button></div></div>' +
        '<div class="linha-acoes"><button class="botao" data-fa="arrumar">Arrumar as vistas</button><button class="botao" data-fa="publicarFolha">PDF desta prancha</button></div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-fa="apagarFolha">Apagar a prancha</button></div>';
    }
    box.hidden = false;
    box.innerHTML = h;
    const mudarF = (nome, fn) => m.operar(nome, (d) => fn(d.sheets.find((x) => x.id === f.id)));
    const ao = (id, fn) => { const x = box.querySelector('#' + id); if (x) x.onchange = () => fn(x.value); };
    ao('vEsc', (x) => mudarF('Escala da vista', (ff) => { ff.vistas.find((y) => y.id === v.id).escala = parseInt(x, 10); }));
    ao('fNum', (x) => mudarF('Número da prancha', (ff) => { ff.numero = x.trim() || ff.numero; }));
    ao('fNome', (x) => mudarF('Nome da prancha', (ff) => { ff.nome = x.trim() || ff.nome; }));
    ao('fFmt', (x) => mudarF('Formato da prancha', (ff) => { ff.formato = x; }));
    box.querySelectorAll('[data-fa]').forEach((b) => (b.onclick = () => {
      const a = b.dataset.fa;
      if (a === 'tirarVista') { mudarF('Tirar vista', (ff) => { ff.vistas = ff.vistas.filter((y) => y.id !== v.id); }); app.vistaFolhaSel = null; this.inspetor(); }
      if (a === 'abrirVista') { if (v.tipo === 'planta') { app.nivelAtualId = v.ref; app.modo('planta'); } else app.abrirCorte(v.ref); }
      if (a === 'addVista') {
        const [tipo, ref] = box.querySelector('#fAddV').value.split('|');
        let escala = tipo === 'quadro' ? 0 : parseInt(box.querySelector('#fAddE').value, 10);
        const u = areaUtil(f.formato);
        const nv = novaVista(tipo, ref, escala, tipo === 'quadro' ? u.x0 : (u.x0 + u.x1) / 2, tipo === 'quadro' ? u.y1 : (u.y0 + u.y1) / 2);
        mudarF('Pôr vista', (ff) => { ff.vistas.push(nv); });
        app.vistaFolhaSel = nv.id; this.inspetor();
      }
      if (a === 'arrumar') { const fal = app.imagensFalsas([f]); mudarF('Arrumar vistas', (ff) => { arrumar(m, app.geos, ff, fal); }); }
      if (a === 'publicarFolha') app.publicarCaderno([f.id]);
      if (a === 'apagarFolha') { m.operar('Apagar prancha', (d) => { d.sheets = d.sheets.filter((x) => x.id !== f.id); }); app.sairFolha(); app.modo('planta'); }
    }));
  }

  painelElemento(e) {
    const app = this.app, m = app.modelo, g = app.geos.get(e.id);
    const niveis = m.niveisOrdenados().map((l) => [l.id, l.name]);
    const camadas = campoSel('Camada', 'camada', m.doc.layers.map((l) => [l.id, l.name]), e.layer || '');
    if (e.cls === 'wall') {
      const t = m.tipoParede(e.type);
      const area = g ? g.L * g.H - g.aberturas.reduce((s, a) => s + (a.s1 - a.s0) * (a.z1 - a.z0), 0) : 0;
      return `<h2>Parede</h2><p class="sub"><span class="etiqueta">IfcWall</span> ${e.id}</p>` +
        campoSel('Tipo', 'tipo', m.doc.wallTypes.map((x) => [x.id, x.name]), e.type) +
        campoSel('Nível', 'nivel', niveis, e.level) + camadas +
        campo('Comprimento', 'comp', g ? fmt(g.L) : '', '', !!Math.abs(e.bulge || 0)) +
        campo('Altura', 'alt', e.height == null ? '' : fmt(e.height), `${fmt(m.alturaParede(e))} (até o nível de cima)`) +
        campo('Flecha (curva)', 'flecha', fmt(e.bulge || 0), '0 = reta') +
        '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' +
        leitura('Espessura', fmt(t.thickness) + ' m') + leitura('Área líquida', fmt(area) + ' m²') + leitura('Volume', fmt(area * t.thickness, 3) + ' m³') +
        leitura('Aberturas', String(g ? g.aberturas.length : 0)) + '</div>' +
        '<div class="linha-acoes"><button class="botao" data-acao="cotarParede">Cotar a parede</button><button class="botao" data-acao="inverter">Inverter sentido</button></div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'slab') {
      const t = m.tipoLaje(e.type);
      return `<h2>Laje</h2><p class="sub"><span class="etiqueta">IfcSlab</span> ${e.id}</p>` +
        campoSel('Tipo', 'tipo', m.doc.slabTypes.map((x) => [x.id, x.name]), e.type) + campoSel('Nível', 'nivel', niveis, e.level) + camadas +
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
    if (e.cls === 'section') {
      return `<h2>${esc(e.name)}</h2><p class="sub">Corte ${e.id} · olha para o lado das setas</p>` + campo('Nome', 'snome', e.name) +
        leitura('Comprimento', fmt(Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1])) + ' m') +
        '<div class="linha-acoes"><button class="botao primario" data-acao="abrirCorte">Abrir o corte</button><button class="botao" data-acao="inverterCorte">Inverter lado</button></div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'dim') {
      const [pa, pb] = resolverCota(m, e);
      const presa = [e.refA, e.refB].filter(Boolean).length;
      return `<h2>Cota ${fmt(Math.hypot(pb[0] - pa[0], pb[1] - pa[1]))}</h2><p class="sub">${presa ? `Presa ao modelo (${presa} de 2 pontas): acompanha as mudanças` : 'Solta: não acompanha o modelo'}</p>` +
        campo('Afastamento', 'coff', fmt(e.off)) + campoSel('Nível', 'nivel', niveis, e.level) +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'column') {
      const t = m.tipoPilar(e.type);
      return `<h2>Pilar</h2><p class="sub"><span class="etiqueta">IfcColumn</span> ${e.id}</p>` +
        campoSel('Tipo', 'tipo', m.doc.columnTypes.map((x) => [x.id, x.name]), e.type) + campoSel('Nível', 'nivel', niveis, e.level) + camadas +
        campo('Altura', 'alt', e.height == null ? '' : fmt(e.height), `${fmt(g ? g.H : 0)} (até o nível de cima)`) + campo('Rotação (°)', 'rot', fmt(e.rot || 0, 1)) +
        '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' + leitura('Seção', t.shape === 'cir' ? `Ø ${fmt(t.w)}` : `${fmt(t.w)} × ${fmt(t.d)}`) +
        leitura('Volume', fmt(g ? g.volume : 0, 3) + ' m³') + leitura('Material', m.material(t.material)?.name || '—') + '</div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'beam') {
      const t = m.tipoViga(e.type);
      return `<h2>Viga</h2><p class="sub"><span class="etiqueta">IfcBeam</span> ${e.id}</p>` +
        campoSel('Tipo', 'tipo', m.doc.beamTypes.map((x) => [x.id, x.name]), e.type) + campoSel('Nível', 'nivel', niveis, e.level) + camadas +
        campo('Topo (m)', 'off', fmt(e.offset || 0), '0 = no nível de cima') +
        '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' + leitura('Seção', `${fmt(t.w)} × ${fmt(t.h)}`) + leitura('Vão', fmt(g ? g.L : 0) + ' m') +
        leitura('Volume', fmt(g ? g.volume : 0, 3) + ' m³') + '</div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'zone') {
      const nv = m.nivel(e.level), pe = m.topoNivel(e.level) - nv.elevation;
      return `<h2>${esc(e.name)}</h2><p class="sub"><span class="etiqueta">IfcSpace</span> ${e.id}</p>` +
        campo('Nome', 'znome', e.name) + campo('Número', 'znum', e.number) +
        campoSel('Categoria', 'zcat', CATEGORIAS_AMBIENTE.map(([k, n]) => [k, n]), e.cat) + campo('Piso', 'zpiso', e.floor || '', 'Ex.: porcelanato 60 × 60') + camadas +
        '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' + leitura('Área útil', fmt(g ? g.area : 0) + ' m²') + leitura('Perímetro', fmt(g ? g.perimetro : 0) + ' m') +
        leitura('Pé-direito', fmt(pe) + ' m') + leitura('Volume', fmt((g ? g.area : 0) * pe) + ' m³') + '</div>' +
        '<div class="linha-acoes"><button class="botao" data-acao="refazerAmb">Refazer pelo clique</button><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'mass') {
      const area = g ? g.area : 0;
      return `<h2>Forma</h2><p class="sub"><span class="etiqueta">estudo</span> ${e.id} · ${e.pts.length} cantos</p>` +
        campoSel('Nível', 'nivel', niveis, e.level) + camadas +
        campo('Altura (puxar)', 'fh', fmt(e.h || 0), '0 = só a face') + campo('Base sobre o nível', 'fz', fmt(e.z || 0)) +
        `<label class="campo"><span>Cor</span><input type="color" id="fcor" value="${e.color || '#e6e4de'}"></label>` +
        '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' + leitura('Área', fmt(area) + ' m²') + leitura('Volume', fmt(area * Math.abs(e.h || 0), 3) + ' m³') + '</div>' +
        '<div class="grupo"><div class="grupo-tit">FORMA → ELEMENTO</div>' +
        campoSel('Paredes do tipo', 'convTipo', m.doc.wallTypes.map((t) => [t.id, t.name]), app.opcoesParede.type) +
        '<div class="linha-acoes"><button class="botao" data-conv="laje">Virar laje</button><button class="botao" data-conv="paredes">Virar paredes</button></div>' +
        '<div class="linha-acoes"><button class="botao" data-conv="reconhecer">Reconhecer pela forma</button></div></div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'mesh') {
      const n = m.doc.meshes?.[e.mesh]?.n || 0;
      const props = Object.entries(e.props || {}).slice(0, 8);
      return `<h2>${esc(e.name)}</h2><p class="sub"><span class="etiqueta">IfcBuildingElementProxy</span> ${e.id} · do SketchUp</p>` +
        campoSel('Nível', 'nivel', niveis, e.level) + camadas +
        campo('Rotação (°)', 'rot', fmt(e.rot || 0, 1)) + campo('Altura sobre o nível', 'zob', fmt(e.z || 0)) +
        '<div class="grupo"><div class="grupo-tit">ORIGEM</div>' + leitura('Componente', e.def || '—') + leitura('Caminho', (e.path || '').replace(/^ROOT \/ ?/, '') || '—') +
        leitura('Triângulos', n.toLocaleString('pt-BR')) + props.map(([k, v]) => leitura(k, v)).join('') + '</div>' +
        '<div class="grupo"><div class="grupo-tit">FORMA → ELEMENTO</div><p class="sub">Reconhece pela geometria: placa vertical fina vira parede; placa deitada fina vira laje; o resto vira forma de estudo.</p>' +
        '<div class="linha-acoes"><button class="botao primario" data-conv="reconhecer">Reconhecer elemento</button></div></div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    if (e.cls === 'object') {
      const t = m.tipoObjeto(e.type), mt = m.material(t.material);
      const ifc = t.ifc;
      return `<h2>${esc(t.name)}</h2><p class="sub"><span class="etiqueta">${ifc}</span> ${e.id} · ${esc(t.cat)}</p>` +
        campoSel('Tipo', 'tipo', m.doc.objectTypes.filter((x) => x.cat === t.cat).map((x) => [x.id, x.name]), e.type) +
        campoSel('Nível', 'nivel', niveis, e.level) + camadas +
        campo('Rotação (°)', 'rot', fmt(e.rot || 0, 1)) + campo('Altura sobre o nível', 'zob', fmt(e.z || 0)) +
        campoSel('Espelhado', 'esp', [['0', 'Não'], ['1', 'Sim']], e.mirror ? '1' : '0') +
        '<div class="grupo"><div class="grupo-tit">MEDIDAS E MATERIAL</div>' + leitura('Largura', fmt(t.w) + ' m') + leitura('Profundidade', fmt(t.d) + ' m') +
        leitura('Altura', fmt(t.h) + ' m') + leitura('Material', mt ? mt.name : '—') + '</div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
    }
    return '';
  }

  ligarInspetor(sel, f) {
    const app = this.app, m = app.modelo, box = $('#inspetor');
    const v = (id) => box.querySelector('#' + id);
    const num = (id) => { const x = v(id); return x && x.value.trim() !== '' ? parseNum(x.value) : null; };
    box.querySelectorAll('[data-obj]').forEach((b) => (b.onclick = () => { app.opcoesObjeto.type = b.dataset.obj; this.inspetor(); }));
    box.querySelectorAll('[data-modo-forma]').forEach((b) => (b.onclick = () => { const t = app.ferramentas.lista.forma; t.modo = b.dataset.modoForma; t.pts = []; t.dicaModo(); this.inspetor(); }));
    box.querySelectorAll('[data-conv]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.conv;
      if (k === 'reconhecer') app.reconhecerPecas(sel.filter((e) => e.cls === 'mesh' || e.cls === 'mass').map((e) => e.id));
      else app.converterForma(sel[0].id, k, box.querySelector('#convTipo')?.value);
    }));
    box.querySelectorAll('[data-acao]').forEach((b) => (b.onclick = () => {
      if (b.dataset.acao === 'apagar') app.apagarSelecao();
      if (b.dataset.acao === 'abrirCorte') app.abrirCorte(sel[0].id);
      if (b.dataset.acao === 'inverterCorte') m.operar('Inverter corte', (d) => { const s = d.elements[sel[0].id]; [s.a, s.b] = [s.b, s.a]; });
      if (b.dataset.acao === 'cotarParede') { const n = m.operar('Cotar parede', (d) => cotarParede(m, d, sel[0].id)); app.aviso(n.length ? `${n.length} cotas presas à parede e aos vãos` : 'Só paredes retas por enquanto'); }
      if (b.dataset.acao === 'refazerAmb') {
        const z = sel[0];
        const o = app.ferramentas.lista.ambiente.obstaculos(z.level), c = pontoRotulo(z.pts), r = detectarAmbienteApp(o, c);
        if (r) m.operar('Refazer ambiente', (d) => { d.elements[z.id].pts = r.pts; }); else app.aviso('Não achei paredes fechadas em volta');
      }
      if (b.dataset.acao === 'eixoReset') { m.operar('Eixo de trabalho', (d) => { d.workAxes = { origin: [0, 0], angle: 0 }; }); app.ferramentas.usar('selecionar'); }
      if (b.dataset.acao === 'inverter') m.operar('Inverter parede', (d) => { const w = d.elements[sel[0].id]; [w.a, w.b] = [w.b, w.a]; w.bulge = -(w.bulge || 0);
        Object.values(d.elements).forEach((o) => { if (o.cls === 'opening' && o.wall === w.id) o.s = caminho(w).L - o.s; }); });
    }));
    const ao = (id, fn) => { const x = v(id); if (x) x.onchange = () => fn(x.value); };
    if (sel.length === 1) {
      const e = sel[0], id = e.id;
      const mudar = (nome, fn) => m.operar(nome, (d) => fn(d.elements[id], d));
      ao('tipo', (x) => mudar('Tipo', (el) => { el.type = x; }));
      ao('nivel', (x) => mudar('Nível', (el) => { el.level = x; }));
      ao('camada', (x) => mudar('Camada', (el) => { el.layer = x; }));
      ao('rot', () => mudar('Rotação', (el) => { el.rot = num('rot') ?? el.rot; }));
      ao('zob', () => mudar('Altura do objeto', (el) => { el.z = num('zob') || 0; }));
      ao('esp', (x) => mudar('Espelhar objeto', (el) => { el.mirror = x === '1'; }));
      ao('snome', (x) => mudar('Nome do corte', (el) => { el.name = x.trim() || el.name; }));
      ao('coff', () => mudar('Afastamento da cota', (el) => { el.off = num('coff') ?? el.off; }));
      ao('znome', (x) => mudar('Nome do ambiente', (el) => { el.name = x.trim() || el.name; }));
      ao('znum', (x) => mudar('Número do ambiente', (el) => { el.number = x.trim(); }));
      ao('zcat', (x) => mudar('Categoria do ambiente', (el) => { el.cat = x; }));
      ao('zpiso', (x) => mudar('Piso do ambiente', (el) => { el.floor = x.trim(); }));
      ao('fh', () => mudar('Altura da forma', (el) => { el.h = num('fh') ?? 0; }));
      ao('fz', () => mudar('Base da forma', (el) => { el.z = num('fz') ?? 0; }));
      ao('fcor', (x) => mudar('Cor da forma', (el) => { el.color = x; }));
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
      ao('m_camada', (x) => { if (x) m.operar('Camada', (d) => sel.forEach((e) => { if (e.cls !== 'opening') d.elements[e.id].layer = x; })); });
    } else {
      if (f === 'parede') { ao('op_tipo', (x) => { app.opcoesParede.type = x; }); ao('op_alt', () => { app.opcoesParede.height = num('op_alt'); }); }
      if (f === 'laje') { ao('op_tipo', (x) => { app.opcoesLaje.type = x; }); ao('op_off', () => { app.opcoesLaje.offset = num('op_off') || 0; }); }
      if (f === 'porta') ao('op_tipo', (x) => { app.opcoesPorta.type = x; });
      if (f === 'janela') ao('op_tipo', (x) => { app.opcoesJanela.type = x; });
      if (f === 'pilar') ao('op_tipo', (x) => { app.opcoesPilar.type = x; });
      if (f === 'viga') { ao('op_tipo', (x) => { app.opcoesViga.type = x; }); ao('op_off', () => { app.opcoesViga.offset = num('op_off') || 0; }); }
      if (f === 'ambiente') { ao('op_nome', (x) => { app.opcoesAmbiente.nome = x.trim(); }); ao('op_cat', (x) => { app.opcoesAmbiente.cat = x; }); }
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
