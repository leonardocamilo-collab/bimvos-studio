// BIMVOS Studio: liga o modelo, a geometria, o renderizador, as ferramentas e a interface.

import { abrirBiblioteca, abrirEditor } from './ui/biblioteca.js';
import { propriedadesObjeto, servicosObjeto } from './biblioteca.js';
import { valoresObjeto, medidasObjeto } from './objetos.js';
import { Modelo, novoDocumento, CLASSES, CATEGORIAS_AMBIENTE } from './model.js';
import { pontoRotulo, detectarAmbiente } from './ambientes.js';
import { camCorte, fachadasAuto, resolverCota, desenhoCota, cotarParede } from './vistas.js';
import { simboloCorte } from './tools.js';
import { posicaoSol, direcaoSol, horaTexto, rumo } from './sol.js';
import { exportarCaderno, conteudoFolha, caixaVista, nomeVista, arrumar, montarProjetoLegal, novaVista, areaUtil, escalaQueCabe, estatisticasLegal, quadroDe, mestreDe } from './pranchas.js';
import { pdfParaSvg } from './svgpdf.js';
const detectarAmbienteApp = (obs, p) => detectarAmbiente(obs, p, obs.flat());
import { construirTudo, quantitativos, caminho } from './geom.js';
import { Renderer } from './renderer.js';
import { FORMATOS as FORMATOS_PDF, NOME_FORMATO } from './pdf.js';
import { Ferramentas, encaixar, marcarEncaixe, COR } from './tools.js';
import { exportarIFC, ESQUEMAS } from './ifc.js';
import { exportarDXF as montarDXF, exportarDetalheDXF } from './dxf.js';
import { corteVetorial } from './corteVetorial.js';
import { abrirAnaliseSolar } from './ui/painelSolar.js';
import { abrirEditorDetalhe, novoDetalheDialogo, listaDetalhes } from './ui/editorDetalhe.js';
import { ESCALAS_DETALHE, desenharDetalhePDF, tamanhoDetalhe } from './detalhes.js';
import { OPERACOES, operacaoDe } from './geom.js';
import { abrirBibliotecaPerfis } from './ui/bibliotecaPerfis.js';
import { exportarPDF, FORMATOS, ESCALAS } from './pdf.js';
import { fmt, parseNum, v2, mmDeFov, fovDeMm, grausDeFov } from './math.js';
import { casaExemplo } from './exemplo.js';
import { importarSkp } from './importar.js';
import { formaEmLaje, formaEmParedes, reconhecer, moverVertical } from './edicao.js';

const $ = (s) => document.querySelector(s);
import { ICONES, icone } from './ui/icones.js';
import { FERRAMENTAS, EDICAO, FERR_EDICAO, ATALHOS, GRUPOS, resumoCatalogo } from './ui/catalogo.js';
import { montarMenus, executarComando } from './ui/menus.js';
import { montarCaixa } from './ui/caixa.js';
import { montarNavegador, desenharNavegador } from './ui/navegador.js';
import { montarBandeja, desenharBandeja } from './ui/bandeja.js';
import { OPCOES06, FERR06, painelFerramenta06, painelElemento06, ligar06 } from './ui/paineis06.js';
import { desenharInfobox } from './ui/infobox.js';
import { desenhoAnotacao, FAMILIA_FONTE } from './anotacoes.js';
import { orientacao } from './faces.js';
// estilo CSS do texto das anotações (fonte, negrito, itálico, cor e máscara)
const cssTexto = (s) => !s ? '' : `${s.fonte ? `font-family:${FAMILIA_FONTE[s.fonte]};` : ''}${s.negrito ? 'font-weight:700;' : ''}${s.italico ? 'font-style:italic;' : ''}${s.cor ? `color:${s.cor};` : ''}${s.mascara ? 'background:#fff;padding:0 .15em;text-shadow:none;' : ''}`;
import { simboloCamera } from './ferramentasDocumentacao.js';
import { simboloInterna, segmentosGuia } from './ferramentasAuxiliares.js';
import { marcasDaVista, marcaNoPonto } from './marcasDetalhe.js';
import { cursorDoEncaixe } from './encaixes.js';
import { pontoDoModelo } from './pontosModelo.js';
import { lerPontos, escreverPontos, pontosDaLista } from './nosMais.js';
import { desenharAbas, fecharOutras } from './ui/abas.js';
import { abrirInicio, CHAVE_MINI } from './ui/inicio.js';
import { cotarPlanta, ambientesAutomaticos, cotasAltura } from './documentar.js';
import { htmlPropriedades, ligarPropriedades } from './ui/propriedades.js';
import { hexRgb, representacao, sobreposicao, paredesExternas, linhasTrama, faixasCamadas, materialPorNome } from './atributos.js';
import { TIPOS_LICENCA, lerLicenca, guardarLicenca, ativarLicenca, estadoLicenca, gerarCodigo, marcaEducacional, br as dataBr } from './licenca.js';
import { paraGeo, rumoDe, azimute } from './geo.js';
import { lerAtalhos, gravarAtalhos, atalhosPadrao, listaComandos, deEvento, normalizar, rotulo as rotuloTecla } from './ui/atalhos.js';
import { membros, criarGrupo, criarComponente, sincronizarComponente, explodir, tornarUnico, contarInstancias, novaInstancia, grupoEmComponente } from './grupos.js';
import { perfilRevolucao, pavimentosDeMassa, resumoPavimentos, paredesPelaFace, lajesPelosPavimentos, coberturaPelaFace, cortinaPelaFace } from './massa.js';
import { dialogoImportarTerreno, dialogoLocalizacao, dialogoLotePorRumos } from './ui/sitio.js';
import { desenhoGrelha, eixosGrelha, lerEspacamentos, cruzamentosGrelha } from './grelha.js';
const CHAVE_LOCAL = 'bimvos-studio:projeto';

// traço e vazio em metros de modelo (para linhas de divisa e o terreno existente)
function tracejar(segs, traco = 0.6, vazio = 0.3, ponto = 0) {
  const out = [];
  for (const s of segs) {
    const [a, b] = s, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (t) => [a[0] + u[0] * t, a[1] + u[1] * t];
    for (let t = 0; t < L; t += traco + vazio + (ponto ? ponto + vazio : 0)) {
      out.push([P(t), P(Math.min(L, t + traco))]);
      if (ponto && t + traco + vazio < L) out.push([P(t + traco + vazio), P(Math.min(L, t + traco + vazio + ponto))]);
    }
  }
  return out;
}
// linha dupla fina para ler a curva principal mais grossa na tela
function deslocarSegs(segs, d) {
  return segs.map(([a, b]) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / L * d, (b[0] - a[0]) / L * d]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]]; });
}

const FERR_DESENHO = new Set(['parede', 'laje', 'forma', 'pilar', 'viga', 'objeto', 'siga', 'nurbs', 'cobertura', 'plataforma']);

class App {
  constructor() {
    this.canvas = $('#vista');
    this.renderer = new Renderer(this.canvas);
    const guardado = carregarLocal();
    this.modelo = new Modelo(guardado || novoDocumento());
    this.nivelAtualId = this.modelo.doc.levels[0].id;
    this.selecao = new Set();
    this.hoverId = null;
    this.opcoesParede = { type: 'ALV-14', height: null };
    this.opcoesLaje = { type: 'LJ-12', offset: 0 };
    this.opcoesPorta = { type: 'P-80' };
    this.opcoesJanela = { type: 'J-120' };
    this.opcoesVao = { type: 'V-80' };
    this.opcoesObjeto = { type: 'OB-CAMA-C' };
    this.opcoesPilar = { type: 'PIL-14x30' };
    this.opcoes06 = OPCOES06();
    // ajudas de desenho (Vista): o que encaixa e o que aparece, como Visualização → Vínculos no ArchiCAD
    // elementos novos herdam a representação padrão da ferramenta (Definições → Usar como padrão)
    try { this.reprPadrao = JSON.parse(localStorage.getItem('bimvos-studio:reprPadrao') || '{}'); } catch { this.reprPadrao = {}; }
    { const m = this.modelo, op = m.operar.bind(m);
      m.operar = (nome, fn) => op(nome, (d) => {
        const antes = new Set(Object.keys(d.elements)); const r = fn(d), novos = [];
        for (const [id, e] of Object.entries(d.elements)) if (!antes.has(id)) { novos.push(id); if (!e.repr && this.reprPadrao?.[e.cls]) e.repr = { ...this.reprPadrao[e.cls] }; }
        // plano de desenho levantado pelo eixo azul: o que as ferramentas de desenho criam nasce nessa altura
        if (this.alturaDesenho && novos.length && FERR_DESENHO.has(this.ferramentas?.nomeAtual)) moverVertical(d, novos, this.alturaDesenho);
        return r; }); }
    this.ajudas = { grade: true, origem: true, pontos: true, meio: true, intersecao: true, perp: true, centro: true, naParede: true, eixos: true, guias: true, passo: true };
    try { Object.assign(this.ajudas, JSON.parse(localStorage.getItem('bimvos-studio:ajudas')) || {}); } catch { /* padrão */ }
    this.opcoesViga = { type: 'VIG-14x30', offset: 0 };
    this.opcoesAmbiente = { cat: 'social', nome: '' };
    try { this.renderer.estilo = localStorage.getItem('bimvos-studio:estilo3d') || 'cores'; this.renderer.fundo3d = localStorage.getItem('bimvos-studio:fundo3d') || 'branco'; } catch { this.renderer.estilo = 'cores'; this.renderer.fundo3d = 'branco'; }
    this.ui = new UI(this);
    this.ferramentas = new Ferramentas(this);
    this.modelo.ouvir(() => this.modeloMudou());
    this.modeloMudou(true);
    this.eventos();
    this.ferramentas.usar('selecionar');
    if (this.modelo.elementos.length) this.enquadrar();
    this.aplicarAjudas();
    this.loop();
    if (!guardado) abrirInicio(this);
  }

  aplicarAjudas() {
    this.renderer.mostrarGrade = this.ajudas.grade;
    this.renderer.mostrarOrigem = this.ajudas.origem;
    try { localStorage.setItem('bimvos-studio:ajudas', JSON.stringify(this.ajudas)); } catch { /* sem armazenamento */ }
    this.pedirDesenho();
  }

  // miniatura do projeto para o Início
  guardarMiniatura() {
    try {
      if (this.emPrancha || !this.modelo.elementos.length) return;
      this.renderer.desenhar();
      const c = document.createElement('canvas'), w = 360, h = Math.round(360 * this.canvas.height / this.canvas.width);
      c.width = w; c.height = h;
      const g = c.getContext('2d'); g.fillStyle = '#f5f5f7'; g.fillRect(0, 0, w, h); g.drawImage(this.canvas, 0, 0, w, h);
      localStorage.setItem(CHAVE_MINI, c.toDataURL('image/jpeg', 0.7));
    } catch { /* sem armazenamento */ }
  }

  nivelAtual() { return this.modelo.nivel(this.nivelAtualId); }

  modeloMudou(inicio = false) {
    const ids = new Set(Object.keys(this.modelo.doc.elements));
    for (const id of [...this.selecao]) if (!ids.has(id)) this.selecao.delete(id);
    if (!this.modelo.doc.levels.some((l) => l.id === this.nivelAtualId)) this.nivelAtualId = this.modelo.doc.levels[0].id;
    this.geos = construirTudo(this.modelo);
    if (this._facesSel?.length || this.faceHover) { this._facesSel = []; this.faceHover = null; this.renderer.faces = []; this.renderer.linhasFace = []; } // a geometria mudou: as faces antigas não valem mais
    this.renderer.definirCena(this.itensCena());
    this.renderer.ucs = this.modelo.doc.workAxes;
    if (this.renderer.sol.ativo) this.atualizarSol();
    // o mapa da análise solar fica velho quando o modelo muda: apaga e avisa (o painel guarda as opções)
    if (!inicio && this.renderer.analise && this.analiseSolar?.resultado) { this.analiseSolar.resultado = null; this.renderer.definirAnalise(null); this.aoSelecionarSolar?.(); this.aviso('O modelo mudou: recalcule a análise solar'); }
    // aberturas: selecionáveis pela esquadria dentro da parede (o clique na esquadria seleciona a abertura)
    this.mapaAberturas();
    this.aplicarVisibilidade();
    this.marcarSelecao();
    this.ui.atualizar();
    if (!inicio) { salvarLocal(this.modelo.doc); clearTimeout(this.tMini); this.tMini = setTimeout(() => this.guardarMiniatura(), 1500); }
    $('#vazio').style.display = this.modelo.elementos.length && !this.emPrancha ? 'none' : (this.emPrancha ? 'none' : '');
    if (this.emPrancha) { if (this.folha()) this.desenharFolha(); else this.sairFolha(); }
    this.pedirDesenho();
  }

  // itens do renderizador: geometria, cor, nível
  itensCena() {
    const itens = [], ctx = { externas: paredesExternas(this.modelo, this.geos) };
    for (const [id, g] of this.geos) {
      const e = this.modelo.el(id);
      if (!g.solid) continue;
      const sob = sobreposicao(this.modelo, e, ctx);
      if (sob?.ocultar) continue;
      const cor = e.cls === 'wall' ? this.modelo.tipoParede(e.type).color : e.cls === 'slab' ? this.modelo.tipoLaje(e.type).color
        : e.cls === 'mesh' || e.cls === 'mass' ? (e.color || '#e3e1dc')
        : e.cls === 'column' ? (this.modelo.material(this.modelo.tipoPilar(e.type).material)?.color || '#c9c9c4')
        : e.cls === 'beam' ? (this.modelo.material(this.modelo.tipoViga(e.type).material)?.color || '#c9c9c4')
        : e.cls === 'roof' || e.cls === 'stair' ? (this.modelo.material(e.material)?.color || '#c9c9c4')
        : e.cls === 'railing' || e.cls === 'skylight' ? '#8e949a'
        : e.cls === 'nurbs' ? (this.modelo.material(e.material)?.color || '#d9d6cf')
        : e.cls === 'param' ? (this.modelo.material(g.material)?.color || '#b98a5e')
        : e.cls === 'curtain' ? (this.modelo.material(this.modelo.tipoCortina(e.type).material)?.color || '#8e949a')
        : e.cls === 'terrain' ? (this.modelo.material(e.material || 'M-TER')?.color || '#a8b98a')
        : e.cls === 'pad' || e.cls === 'subdiv' || e.cls === 'sweep' ? (this.modelo.material(e.material)?.color || '#c9c9c4')
        : e.cls === 'zone' ? ((CATEGORIAS_AMBIENTE.find((c) => c[0] === e.cat) || CATEGORIAS_AMBIENTE[0])[2])
        : (this.modelo.material(this.modelo.tipoObjeto(e.type).material)?.color || '#e8e6e1');
      itens.push({ id, poche: sob?.cor ? hexRgb(sob.cor) : e.repr?.fundoCorte ? hexRgb(e.repr.fundoCorte) : null, geo: g, cor: sob?.cor || e.repr?.cor3d || (e.cls === 'zone' ? ((this.modelo.doc.zoneCats || []).find((q) => q.id === e.cat)?.cor || cor) : cor), nivel: e.level, dupla: e.cls === 'mesh' || e.cls === 'nurbs' || e.cls === 'param' || (e.cls === 'mass' && !(Math.abs(e.h || 0) > 1e-4)) });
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
    const pc = this.modelo.doc.project?.planoCorte ?? 1.2;
    this.renderer.clip = nv.elevation + pc;
    const segs = [], R = representacao(this.modelo), op = R.op;
    this.renderer.poche = op.poche === 'cheio' ? hexRgb(R.caneta('poche').cor).map((v) => v * 0.55) : [0.97, 0.97, 0.96]; // com trama ou só contorno, o corte fica claro
    for (const it of this.renderer.itens.values()) {
      const el = this.modelo.el(it.id) || {};
      it.oculto = (planta && it.nivel !== this.nivelAtualId) || !this.modelo.visivel(el) || (!planta && el.cls === 'zone')
        || (planta && el.cls === 'object' && !op.mobiliario) || (planta && el.cls === 'zone' && op.ambientes !== 'cor');
      const g = this.geos.get(it.id);
      if (planta && !it.oculto && g && g.plan) segs.push(...(el.cls === 'terrain' && el.mostrar === false ? tracejar(g.plan, 0.5, 0.35) : el.cls === 'terrain' && g.grossas ? [...g.plan, ...deslocarSegs(g.grossas, 0.03)] : g.plan));
      if (planta && el.cls === 'terrain') it.oculto = true; // em planta o terreno vale pelas curvas de nível
      if (el.cls === 'terrain' && el.mostrar === false) it.oculto = true; // terreno existente substituído pelo proposto
      if (this.paredeEdicao) { it.esmaecido = it.id !== this.paredeEdicao; if (it.esmaecido && this.ajudas.ocultarResto) it.oculto = true; }
      else if (this.editando && el.grupo !== this.editando) { // edição de grupo (SketchUp): o resto fica translúcido, ou some
        const gs = this.modelo.doc.grupos || {}, igual = el.grupo && gs[el.grupo]?.def && gs[el.grupo].def === gs[this.editando]?.def;
        it.esmaecido = true;
        if (this.ajudas.ocultarResto && !igual) it.oculto = true;
        if (igual && this.ajudas.ocultarSemelhantes) it.oculto = true;
      } else it.esmaecido = false;
    }
    const coloridas = []; // linhas de chamada com cor própria
    if (planta) {
      // símbolos de corte (em todos os níveis) e cotas do nível
      const vistos = new Set();
      for (const e of this.modelo.elementos) {
        if (!this.modelo.visivel(e)) continue;
        if (e.cls === 'section' && e.kind !== 'interna') segs.push(...simboloCorte(e.a, e.b, 0).map(([p, q]) => [p, q]));
        if (e.cls === 'section' && e.kind === 'interna' && e.caixa && e.level === this.nivelAtualId && !vistos.has(e.grupo)) { vistos.add(e.grupo); segs.push(...simboloInterna(e.caixa)); }
        if (e.cls === 'guia' && e.level === this.nivelAtualId) segs.push(...segmentosGuia(e));
        if (e.cls === 'grid' && op.eixos) segs.push(...desenhoGrelha(e).segs);
        if (e.cls === 'lote' && e.level === this.nivelAtualId && this.geos.get(e.id)) segs.push(...tracejar(this.geos.get(e.id).plan, 1.2, 0.25, 0.15));
        if (e.cls === 'dim' && e.level === this.nivelAtualId && op.cotas) { const [pa, pb] = resolverCota(this.modelo, e), dc = desenhoCota(pa, pb, e.off); if (dc) segs.push(...dc.segs); }
        if (e.cls === 'anot' && e.level === this.nivelAtualId && !e.vista && op.anotacoes) { const da = desenhoAnotacao(this.modelo, this.geos, e); if (da.corLinha) coloridas.push({ segs: da.segs, cor: [...hexRgb(da.corLinha), 1] }); else segs.push(...da.segs); }
      }
      // tramas do corte e linhas das camadas (opções de vista do modelo), a 1:50 na tela
      if (op.poche === 'trama' || op.camadas || this.modelo.elementos.some((x) => x.repr?.tramaCorte)) {
        for (const e of this.modelo.elementos) {
          if (e.level !== this.nivelAtualId || !this.modelo.visivel(e) || (e.cls !== 'wall' && e.cls !== 'column')) continue;
          const g = this.geos.get(e.id); if (!g?.contorno) continue;
          const faixas = e.cls === 'wall' && op.camadas ? faixasCamadas(this.modelo, e, g) : [];
          if (op.poche === 'trama' || e.repr?.tramaCorte) {
            if (faixas.length && !e.repr?.tramaCorte) for (const f of faixas) segs.push(...linhasTrama(f.pts, R.trama(materialPorNome(this.modelo, f.material)?.trama), 20));
            else if (e.repr?.tramaCorte) segs.push(...linhasTrama(g.contorno, R.trama(e.repr.tramaCorte), 20));
            else { const nome = e.cls === 'wall' ? (this.modelo.tipoParede(e.type).layers || []).reduce((m2, l) => (!m2 || l[1] > m2[1] ? l : m2), null)?.[0] : this.modelo.material(this.modelo.tipoPilar(e.type).material)?.name; segs.push(...linhasTrama(g.contorno, R.trama(materialPorNome(this.modelo, nome)?.trama), 20)); }
          }
          for (const f of faixas) if (f.divisa) segs.push(f.divisa);
        }
      }
      // marcas dos detalhes que saem desta planta
      if (op.anotacoes !== false) for (const mk of marcasDaVista(this.modelo, 'planta', this.nivelAtualId)) segs.push(...mk.segs);
      // câmeras do nível (Mapa de Vistas)
      for (const v of this.modelo.doc.views || []) if (v.pos && v.alvo && (v.level || this.modelo.doc.levels[0].id) === this.nivelAtualId) segs.push(...simboloCamera(v.pos, v.alvo));
    }
    // painel da obra (4D/5D): cores por situação, etapa ou previsto × executado, e a simulação (o que ainda não existe some)
    for (const it of this.renderer.itens.values()) {
      const st = this.vistaObra ? this.vistaObra(it.id) : null;
      if (it.corBase && !(st && st.cor)) { it.cor = it.corBase; delete it.corBase; }
      if (st?.cor) { it.corBase ||= it.cor; it.cor = st.cor; }
      if (st?.oculto) it.oculto = true;
    }
    this.renderer.definirPlanta(segs, nv.elevation + pc + 0.01);
    { const zc = nv.elevation + pc + 0.012; this.renderer.fixasPlanta = coloridas.map((g) => ({ segs: g.segs.map(([p, q]) => [[p[0], p[1], zc], [q[0], q[1], zc]]), cor: g.cor })); }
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
    try { localStorage.setItem('bimvos-studio:sombras', ligar ? '1' : ''); } catch { /* sem armazenamento */ }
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
    this.renderer.enquadrarCorte(s.caixa || this.caixa() || [[-5, -5, 0], [5, 5, 3]]);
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
    const fixas = [{ segs, cor: [0.1, 0.45, 0.85, 0.7] }];
    // marcas dos detalhes que saem deste corte
    const sid = this.vistaAtual?.id;
    if (sid) {
      const mk = marcasDaVista(this.modelo, 'corte', sid).flatMap((x) => x.segs);
      for (const e of this.modelo.elementos) if (e.cls === 'anot' && e.vista === sid && this.modelo.visivel(e)) mk.push(...desenhoAnotacao(this.modelo, this.geos, e).segs);
      if (mk.length) fixas.push({ segs: mk.map(([a, b]) => [f(P(a[0], a[1])), f(P(b[0], b[1]))]), cor: [0.11, 0.1, 0.1, 1] });
    }
    this.renderer.fixas3d = fixas;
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
    // clicar fora do grupo em edição sai dele (como no SketchUp)
    if (this.editando && id && this.modelo.el(id)?.grupo !== this.editando) this.sairGrupo(false);
    const g = id && this.modelo.el(id)?.grupo;
    const juntos = g && g !== this.editando && this.modelo.doc.grupos?.[g] ? membros(this.modelo.doc, g) : id ? [id] : [];
    if (id) { if (somar && this.selecao.has(id)) juntos.forEach((x) => this.selecao.delete(x)); else juntos.forEach((x) => this.selecao.add(x)); }
    this.marcarSelecao();
    this.ui.atualizar();
  }
  // seleção por área também pega o grupo inteiro
  expandirGrupos() {
    const d = this.modelo.doc;
    for (const id of [...this.selecao]) { const g = d.elements[id]?.grupo; if (g && g !== this.editando && d.grupos?.[g]) membros(d, g).forEach((x) => this.selecao.add(x)); }
  }

  // ---------- grupos e componentes (SketchUp) ----------
  grupoDaSelecao() {
    const d = this.modelo.doc, gs = new Set([...this.selecao].map((id) => d.elements[id]?.grupo).filter(Boolean));
    if (gs.size !== 1) return null;
    const gid = [...gs][0];
    return membros(d, gid).every((id) => this.selecao.has(id)) ? gid : null;
  }
  agrupar(componente = false) {
    const ids = [...this.selecao].filter((id) => this.modelo.el(id)?.cls !== 'opening');
    if (!ids.length) { this.aviso('Selecione o que vai no ' + (componente ? 'componente' : 'grupo')); return; }
    const gid = this.modelo.operar(componente ? 'Criar componente' : 'Criar grupo', (d) => componente ? criarComponente(this.modelo, d, ids) : criarGrupo(this.modelo, d, ids));
    this.selecao = new Set(membros(this.modelo.doc, gid)); this.selecionar(null, true);
    this.aviso(componente ? 'Componente criado: copie para ter outras instâncias; editar uma muda todas' : 'Grupo criado: duplo clique para editar por dentro');
  }
  editarGrupo(gid = this.grupoDaSelecao()) {
    if (!gid) { this.aviso('Selecione um grupo ou componente'); return; }
    this.editando = gid; this.selecao.clear(); this.marcarSelecao(); this.aplicarVisibilidade(); this.renderer.precisa = true;
    const g = this.modelo.doc.grupos[gid];
    $('#editandoGrupo').hidden = false;
    $('#editandoGrupo').innerHTML = `Editando ${g.tipo === 'componente' ? 'o componente' : 'o grupo'} <b>${esc(g.nome)}</b>${g.def ? ` · ${contarInstancias(this.modelo.doc, g.def)} instâncias` : ''} · Esc sai`;
    this.ui.atualizar();
  }
  // detalhe: PDF de uma prancha só, e pôr na prancha aberta (ou numa nova)
  exportarDetalhePDF(id) {
    const det = (this.modelo.doc.detalhes || []).find((x) => x.id === id); if (!det) return;
    const t = tamanhoDetalhe(this.modelo, this.geos, det, det.escala, this.secoes()), formato = t.w > 380 || t.h > 250 ? 'A2' : t.w > 260 || t.h > 170 ? 'A3' : 'A4';
    const folha = { id: 'tmp', numero: det.numero, nome: det.nome, formato, vistas: [{ id: 'v', tipo: 'detalhe', ref: id, escala: det.escala, x: 0, y: 0 }] };
    const u = areaUtil(formato); folha.vistas[0].x = (u.x0 + u.x1) / 2; folha.vistas[0].y = (u.y0 + u.y1) / 2;
    const r = exportarCaderno(this.modelo, this.geos, [folha], new Map(), this.secoes());
    this.baixar(this.nomeArquivo(`_${det.numero}.pdf`), r.bytes, 'application/pdf');
  }
  exportarDetalheDXF(id) {
    const det = (this.modelo.doc.detalhes || []).find((x) => x.id === id); if (!det) return;
    const r = exportarDetalheDXF(this.modelo, this.geos, det, this.secoes());
    this.baixar(this.nomeArquivo(`_${det.numero}.dxf`), r.texto, 'application/dxf');
    this.aviso(`DXF do detalhe: ${r.entidades} entidades, ${r.cotas} cotas (em cm), escala 1:1 em metros`);
  }
  detalheNaPrancha(id) {
    const m = this.modelo, det = (m.doc.detalhes || []).find((x) => x.id === id); if (!det) return;
    let f = this.folha(this.ultimaFolha) || (m.doc.sheets || [])[0];
    if (!f) { m.operar('Nova prancha', (d) => { d.sheets ||= []; d.sheets.push({ id: 'PR' + Date.now().toString(36), numero: 'D01', nome: 'Detalhes', formato: 'A3', vistas: [] }); }); f = m.doc.sheets[m.doc.sheets.length - 1]; }
    const u = areaUtil(f.formato), nv = novaVista('detalhe', id, det.escala, (u.x0 + u.x1) / 2, (u.y0 + u.y1) / 2);
    m.operar('Pôr detalhe na prancha', (d) => { d.sheets.find((x) => x.id === f.id).vistas.push(nv); });
    this.abrirFolha(f.id); this.aviso(`${det.numero} na prancha ${f.numero}`);
  }

  // abrir e fechar esquadrias ao vivo (ids: as escolhidas; nenhuma: todas, pela abertura geral do projeto)
  animarAbertura(ids = null, alvo = null) {
    cancelAnimationFrame(this.animAb);
    const d = this.modelo.doc, ler = () => (ids ? d.elements[ids[0]]?.aberta ?? 0 : d.project.aberturaGeral ?? 0);
    const de = ler(), para = alvo ?? (de > 0.5 ? 0 : 1), t0 = performance.now(), dur = 1400;
    const passo = (t) => {
      const f = Math.min(1, (t - t0) / dur), v = de + (para - de) * (0.5 - Math.cos(Math.PI * f) / 2);
      if (ids) for (const id of ids) { if (d.elements[id]) d.elements[id].aberta = v; } else d.project.aberturaGeral = v;
      this.modeloMudou(); const s = $('#abGeral'); if (s && !ids) { s.value = Math.round(v * 100); $('#abGeralTxt').textContent = Math.round(v * 100) + '%'; }
      if (f < 1) this.animAb = requestAnimationFrame(passo); else { this.ui.atualizar?.(); }
    };
    this.animAb = requestAnimationFrame(passo);
  }
  // ---------- estilo do 3D e campo de visão ----------
  estilo3d(k) {
    this.renderer.estilo = k; try { localStorage.setItem('bimvos-studio:estilo3d', k); } catch { /* sem armazenamento */ }
    if (this.renderer.modo !== '3d') this.modo('3d');
    this.renderer.precisa = true; this.aviso({ cores: 'Estilo do 3D: sombreado com as cores dos materiais', branco: 'Estilo do 3D: maquete branca', linhas: 'Estilo do 3D: linhas ocultas (desenho)' }[k] || k);
  }
  fundo3d(k) {
    const gravar = (v) => { this.renderer.fundo3d = v; try { localStorage.setItem('bimvos-studio:fundo3d', v); } catch { /* */ } this.renderer.precisa = true; this.pedirDesenho(); };
    if (k === 'cor') { const inp = document.createElement('input'); inp.type = 'color'; inp.value = (this.renderer.fundo3d || '').startsWith('#') ? this.renderer.fundo3d : '#f2f2ef'; inp.oninput = () => gravar(inp.value); inp.onchange = () => { gravar(inp.value); this.aviso(`Fundo do 3D: ${inp.value}`); }; inp.click(); return; }
    gravar(k); if (this.renderer.modo !== '3d') this.modo('3d');
    this.aviso({ branco: 'Fundo do 3D: branco', ceu: 'Fundo do 3D: céu suave', cinza: 'Fundo do 3D: cinza claro', escuro: 'Fundo do 3D: escuro' }[k] || 'Fundo do 3D');
  }
  // campo de visão em graus (vertical, como o SketchUp) ou distância focal em mm (sensor 35 mm, 24 mm de altura)
  definirCampoVisao(graus, silencioso = false) {
    const c = this.renderer.cam, g = Math.max(8, Math.min(120, graus));
    // o olho fica onde está: só a lente muda (grande-angular mostra mais, teleobjetiva aproxima)
    c.fov = (g * Math.PI) / 180; this.renderer.precisa = true;
    const t = `Campo de visão ${fmt(g, 1)}° · lente de ${Math.round(mmDeFov(c.fov))} mm`;
    this.vcb('Campo de visão', `${fmt(g, 0)}°`);
    const el = $('#cvValor'); if (el) { el.textContent = t; const r = $('#cvRange'); if (r && document.activeElement !== r) r.value = g; }
    if (!silencioso) this.aviso(t); else this.dica(t);
  }
  painelCampoVisao() {
    let p = $('#painelCV');
    if (p) { p.remove(); return; }
    if (this.renderer.modo !== '3d') this.modo('3d');
    p = document.createElement('div'); p.id = 'painelCV'; p.className = 'painel-cv';
    const g = grausDeFov(this.renderer.cam.fov);
    p.innerHTML = `<div class="cv-tit">CÂMERA · CAMPO DE VISÃO <button class="cv-x" title="Fechar">×</button></div>
      <input type="range" id="cvRange" min="8" max="120" step="1" value="${Math.round(g)}">
      <div class="cv-lentes">${[14, 18, 24, 28, 35, 50, 85, 135].map((mm) => `<button data-mm="${mm}">${mm} mm</button>`).join('')}</div>
      <div id="cvValor" class="cv-valor"></div>
      <p class="sub">Shift + rolagem muda a lente na hora. Digite na Medida "35mm" ou "60°". 35° é o padrão do SketchUp; 50 mm, a lente "normal"; 18–24 mm, interiores.</p>`;
    document.body.appendChild(p);
    p.querySelector('.cv-x').onclick = () => p.remove();
    p.querySelector('#cvRange').oninput = (e) => this.definirCampoVisao(+e.target.value, true);
    p.querySelectorAll('[data-mm]').forEach((b) => (b.onclick = () => this.definirCampoVisao(grausDeFov(fovDeMm(+b.dataset.mm)))));
    this.definirCampoVisao(g, true);
  }

  painelAberturas() {
    let el = $('#painelAberturas');
    if (!el) { el = document.createElement('div'); el.id = 'painelAberturas'; el.className = 'painel-aberturas'; el.hidden = true; document.body.appendChild(el); }
    el.hidden = !el.hidden;
    if (el.hidden) return;
    if (this.renderer.modo !== '3d') this.modo('3d');
    const v = Math.round((this.modelo.doc.project.aberturaGeral ?? 0) * 100);
    el.innerHTML = `<b>PORTAS E JANELAS</b><input type="range" id="abGeral" min="0" max="100" value="${v}"><b id="abGeralTxt">${v}%</b><button class="botao mini-bt" id="abGeralAnim">▶ Abrir e fechar</button><button class="mini" id="abGeralX" title="Fechar">×</button><small>Vale para as esquadrias sem abertura própria (Informações → Aberta)</small>`;
    const r = el.querySelector('#abGeral');
    r.oninput = () => { this.modelo.doc.project.aberturaGeral = r.value / 100; el.querySelector('#abGeralTxt').textContent = r.value + '%'; this.modeloMudou(); };
    el.querySelector('#abGeralAnim').onclick = () => this.animarAbertura();
    el.querySelector('#abGeralX').onclick = () => { el.hidden = true; };
  }

  // trava (ou solta) o eixo do desenho: 'x' vermelho, 'y' verde, 'z' azul
  travarEixo(ax, silencioso = false) {
    this.travaEixo = ax;
    // ↑ numa ferramenta de desenho, no 3D: sobe (ou desce) o plano de desenho pelo eixo azul a partir do último ponto
    this.subirPlano = null;
    if (ax === 'z' && this.renderer.modo === '3d' && FERR_DESENHO.has(this.ferramentas.nomeAtual)) {
      const u = this.ultimoEncaixe, z0 = this.nivelAtual().elevation + (this.alturaDesenho || 0);
      this.subirPlano = { base: u ? [u.p[0], u.p[1], u.z ?? z0] : [0, 0, z0] };
      if (!silencioso) this.aviso('Plano de desenho: suba pelo eixo azul e clique, ou digite a altura · ↓ cancela');
      silencioso = true;
    }
    const b = $('#travaEixo'); if (b) { b.hidden = !ax; b.className = `trava-eixo eixo-${ax || ''}`; b.textContent = ax ? `Travado no eixo ${{ x: 'vermelho (X)', y: 'verde (Y)', z: 'azul (Z)' }[ax]} · ${this.travaShift ? 'solte o Shift' : 'seta de novo solta'}` : ''; }
    if (!silencioso) this.aviso(ax ? `Eixo ${{ x: 'vermelho (X)', y: 'verde (Y)', z: 'azul (Z)' }[ax]} travado` : 'Eixo solto');
    if (this.ultimoMouse) this.moverFerramenta({ x: this.ultimoMouse[0], y: this.ultimoMouse[1] });
    this.pedirDesenho();
  }
  moverFerramenta(p) {
    if (this.subirPlano) {
      const b = this.subirPlano.base, e = encaixar(this, p.x, p.y, b, { vertical: true });
      if (!e || e.eixo !== 'z') return;
      this.subirPlano.z = e.z;
      const g = marcarEncaixe(this, e); g.push({ segs: [[b, [b[0], b[1], e.z]]], cor: COR.eixoZ });
      this.temp(g, e); this.vcb('Altura do plano', fmt(e.z - this.nivelAtual().elevation)); return;
    }
    this.ferramentas.atual.mover?.(p);
  }
  // altura do plano de desenho sobre o nível atual (0 volta ao nível)
  definirAlturaDesenho(h) {
    h = Math.round((h || 0) * 100) / 100;
    this.alturaDesenho = h || 0; this.subirPlano = null;
    if (this.travaEixo === 'z') { this.travaEixo = null; const b = $('#travaEixo'); if (b) b.hidden = true; }
    const pl = $('#planoDesenho'); if (pl) { pl.hidden = !h; pl.textContent = h ? `Plano de desenho a ${h > 0 ? '+' : ''}${fmt(h)} m do nível · clique aqui para voltar ao nível` : ''; }
    this.temp([]); this.vcb('', '');
    this.aviso(h ? `Desenhando a ${h > 0 ? '+' : ''}${fmt(h)} m do nível: paredes, lajes, pilares, formas e objetos nascem nessa altura` : 'Plano de desenho no nível');
    this.pedirDesenho();
  }

  // entrar na parede (duplo clique com a Seta): Empurrar/Puxar nas faces, retângulo na face para nichos e saliências
  editarParede(id) {
    const w = this.modelo.el(id); if (!w || w.cls !== 'wall') return;
    if (this.editando) this.sairGrupo(false);
    this.paredeEdicao = id; this.facesSel = []; this.faceHover = null; this.mostrarFaces(); this.selecao.clear(); this.marcarSelecao(); this.aplicarVisibilidade(); this.renderer.precisa = true;
    if (this.renderer.modo !== '3d') this.modo('3d');
    const b = $('#editandoGrupo'); b.hidden = false;
    b.innerHTML = `Editando a parede <b>${esc(w.name || w.id)}</b> · <button data-ep="retFace">Retângulo na face <kbd>R</kbd></button><button data-ep="empurrar">Empurrar/Puxar <kbd>U</kbd></button><button data-ep="chanfro">Chanfrar quina</button><button data-ep="sair">Sair <kbd>Esc</kbd></button>`;
    b.querySelectorAll('[data-ep]').forEach((x) => (x.onclick = () => { if (x.dataset.ep === 'sair') this.sairParede(); else this.ferramentas.usar(x.dataset.ep); }));
    this.ferramentas.usar('empurrar');
    this.aviso('Dentro da parede: R desenha um retângulo na face; U puxa (saliência) ou empurra (nicho). Topo = altura, pontas = comprimento');
    this.ui.atualizar();
  }
  sairParede() {
    const id = this.paredeEdicao; if (!id) return;
    this.paredeEdicao = null; this.facesSel = []; this.faceHover = null; this.mostrarFaces(); $('#editandoGrupo').hidden = true; this.aplicarVisibilidade(); this.renderer.precisa = true;
    if (this.ferramentas.nomeAtual !== 'selecionar') this.ferramentas.usar('selecionar');
    this.selecao = new Set([id]); this.marcarSelecao(); this.ui.atualizar();
  }
  sairGrupo(limpar = true) {
    const gid = this.editando; if (!gid) return;
    this.editando = null; $('#editandoGrupo').hidden = true; this.aplicarVisibilidade(); this.renderer.precisa = true;
    const g = this.modelo.doc.grupos?.[gid];
    if (g?.def) { const n = this.modelo.operar('Atualizar componente', (d) => sincronizarComponente(this.modelo, d, gid)); if (n) this.aviso(`Componente atualizado em ${n + 1} instâncias`); }
    if (limpar) { this.selecao = new Set(membros(this.modelo.doc, gid)); this.marcarSelecao(); this.ui.atualizar(); }
  }
  explodirGrupo() { const gid = this.grupoDaSelecao(); if (!gid) { this.aviso('Selecione um grupo ou componente'); return; } this.modelo.operar('Explodir', (d) => explodir(d, gid)); this.ui.atualizar(); this.aviso('Explodido: os elementos voltam a ser soltos'); }
  tornarUnicoGrupo() { const gid = this.grupoDaSelecao(); if (!gid || !this.modelo.doc.grupos[gid].def) { this.aviso('Selecione uma instância de componente'); return; } this.modelo.operar('Tornar único', (d) => tornarUnico(this.modelo, d, gid)); this.ui.atualizar(); this.aviso('Esta instância agora tem a definição só dela'); }

  // paredes e lajes ganham cor; porta/janela selecionada ganha um contorno próprio
  marcarSelecao() {
    const ids = new Set([...this.selecao].filter((id) => this.modelo.el(id)?.cls !== 'opening'));
    this.renderer.marcar(ids, this.hoverId === this.paredeEdicao ? null : this.hoverId); // na parede em edição o realce é da face, não do elemento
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

  // ---------- faces (SketchUp): selecionadas em azul pontilhado; a face sob o cursor, azul claro ----------
  get facesSel() { return (this._facesSel ||= []); }
  set facesSel(v) { this._facesSel = v; }
  mostrarFaces() {
    const r = this.renderer, fs = [], ls = [];
    for (const f of this.facesSel) { fs.push({ pos: f.tris, cor: [0.16, 0.42, 0.95, 0.20], pont: true }); ls.push(...f.bordas); }
    const h = this.faceHover;
    if (h && !this.facesSel.some((f) => f.id === h.id && f.chave === h.chave)) { fs.push({ pos: h.tris, cor: [0.16, 0.42, 0.95, 0.12], pont: false }); r.linhasFace = [{ segs: ls, cor: [0.10, 0.36, 0.92, 1] }, { segs: h.bordas, cor: [0.16, 0.45, 0.95, 0.85] }]; }
    else r.linhasFace = ls.length ? [{ segs: ls, cor: [0.10, 0.36, 0.92, 1] }] : [];
    r.faces = fs; this.pedirDesenho();
  }
  definirFaceHover(f) { const k = f ? f.id + f.chave : null; if (k === (this.faceHover ? this.faceHover.id + this.faceHover.chave : null)) return; this.faceHover = f; this.mostrarFaces(); }
  selecionarFace(f, somar = false) {
    if (!f) { if (this.facesSel.length) { this.facesSel = []; this.mostrarFaces(); this.ui.atualizar(); } return; }
    const i = this.facesSel.findIndex((x) => x.id === f.id && x.chave === f.chave);
    if (somar) { if (i >= 0) this.facesSel.splice(i, 1); else this.facesSel.push(f); } else this.facesSel = [f];
    this.mostrarFaces(); this.ui.atualizar();
  }
  painelFaces() {
    const fs = this.facesSel, m = this.modelo, el = m.el(fs[0].id), area = fs.reduce((s, f) => s + f.area, 0);
    const nome = el ? (CLASSES[el.cls]?.nome || el.cls) + ' ' + (el.name || el.id) : '';
    return `<h2>${fs.length === 1 ? 'Face' : fs.length + ' faces'}</h2><p class="sub">${esc(nome)}</p>` +
      leitura('Área', `${fmt(area)} m²`) +
      (fs.length === 1 ? leitura('Orientação', orientacao(fs[0].n, m.doc.project?.norte || 0)) + leitura('Cota do ponto', `${fmt(fs[0].p[2])} m`) : '') +
      '<p class="sub">Clique em outra face para trocar · Shift soma · Esc ou clique no vazio limpa</p>' +
      '<div class="linha-acoes"><button class="botao primario" data-face="empurrar">Empurrar/Puxar <kbd>U</kbd></button>' + (el?.cls === 'wall' && !this.paredeEdicao ? '<button class="botao" data-face="editar">Entrar na parede</button>' : '') + '<button class="botao" data-face="limpar">Limpar</button></div>';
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
    // cursor inteligente (ArchiCAD): a forma mostra o encaixe — vértice, aresta, meio, interseção, perpendicular, centro
    if (this.ferramentas?.nomeAtual !== 'selecionar' || this.arrastoAlca) {
      const tipo = encaixe ? (encaixe.eixo && encaixe.tipo === 'eixo' ? 'eixo' : encaixe.tipo) : null;
      const cor = encaixe?.eixo === 'x' ? '#d9342b' : encaixe?.eixo === 'y' ? '#2a9a3a' : encaixe?.eixo === 'z' ? '#1f5ae6' : '#1b1a1a';
      this.canvas.style.cursor = tipo && tipo !== 'livre' ? cursorDoEncaixe(tipo, cor) : cursorDoEncaixe('livre');
    }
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
    const z = this.nivelAtual().elevation, h = [], opR = representacao(m).op;
    if (planta) {
      for (const e of m.elementos) {
        if (!m.visivel(e)) continue;
        if (e.cls === 'zone' && e.level === this.nivelAtualId && opR.ambientes !== 'oculto') {
          const c = pontoRotulo(e.pts), t = this.renderer.naTela([c[0], c[1], z]), g = this.geos.get(e.id);
          if (t) h.push(`<div class="rot-amb${this.selecao.has(e.id) ? ' sel' : ''}" style="left:${t[0]}px;top:${t[1]}px"><b>${esc(e.name)}</b><span>${fmt(g ? g.area : 0)} m²</span></div>`);
        }
        if (e.cls === 'dim' && e.level === this.nivelAtualId && opR.cotas) {
          const [pa, pb] = resolverCota(m, e), dc = desenhoCota(pa, pb, e.off);
          if (!dc) continue;
          const t = this.renderer.naTela([dc.texto[0], dc.texto[1], z]);
          if (t) h.push(`<div class="rot-cota${this.selecao.has(e.id) ? ' sel' : ''}" style="left:${t[0]}px;top:${t[1]}px;transform:translate(-50%,-50%) rotate(${(-dc.ang * 180 / Math.PI).toFixed(2)}deg)">${fmt(dc.valor)}</div>`);
        }
        if (e.cls === 'terrain' && e.level === this.nivelAtualId && e.mostrar !== false) for (const r of this.geos.get(e.id)?.rotulos || []) { const t = this.renderer.naTela([r.p[0], r.p[1], z]); if (t) h.push(`<div class="rot-curva" style="left:${t[0]}px;top:${t[1]}px;transform:translate(-50%,-50%) rotate(${-r.ang}deg)">${r.txt}</div>`); }
        if (e.cls === 'lote' && e.level === this.nivelAtualId && this.geos.get(e.id)) {
          const P = e.pts, geo = m.doc.project.geo;
          P.forEach((p, i) => { const q = P[(i + 1) % P.length], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], t = this.renderer.naTela([mid[0], mid[1], z]);
            const En = paraGeo(geo, p[0], p[1]), Eq = paraGeo(geo, q[0], q[1]); let ang = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
            if (t) h.push(`<div class="rot-lote" style="left:${t[0]}px;top:${t[1]}px;transform:translate(-50%,-50%) rotate(${-ang}deg)">${rumoDe(azimute(En, Eq))} · ${fmt(v2.dist(p, q))} m</div>`);
            const tv = this.renderer.naTela([p[0], p[1], z]); if (tv) h.push(`<div class="rot-vertice" style="left:${tv[0]}px;top:${tv[1]}px">V${i + 1}</div>`); });
        }
        if (e.cls === 'grid' && opR.eixos) {
          const esc2 = this.renderer.cam2.escala, px = Math.max(8, Math.min(40, 0.42 / esc2)), sel = this.selecao.has(e.id);
          for (const tx of desenhoGrelha(e).textos) { const t = this.renderer.naTela([tx.p[0], tx.p[1], z]); if (t) h.push(`<div class="rot-eixo${sel ? ' sel' : ''}" style="left:${t[0]}px;top:${t[1]}px;font-size:${px.toFixed(1)}px">${esc(tx.txt)}</div>`); }
        }
        if (e.cls === 'section') {
          for (const p of [e.a, e.b]) { const t = this.renderer.naTela([p[0], p[1], z]); if (t) h.push(`<div class="rot-corte" style="left:${t[0]}px;top:${t[1]}px">${esc(e.letra || '')}</div>`); }
        }
        if (e.cls === 'anot' && e.level === this.nivelAtualId && !e.vista && opR.anotacoes) {
          const esc2 = this.renderer.cam2.escala, sel = this.selecao.has(e.id);
          for (const tx of desenhoAnotacao(m, this.geos, e).textos) {
            const t = this.renderer.naTela([tx.p[0], tx.p[1], z]);
            if (!t) continue;
            const px = Math.max(7, Math.min(48, tx.tam / esc2));
            h.push(`<div class="rot-anot${sel ? ' sel' : ''}${tx.alinha === 'esquerda' ? ' esq' : ''}" style="left:${t[0]}px;top:${t[1]}px;font-size:${px.toFixed(1)}px;transform:${tx.alinha === 'esquerda' ? 'translate(0,-100%)' : tx.alinha === 'direita' ? 'translate(-100%,-100%)' : 'translate(-50%,-100%)'} rotate(${(-tx.ang * 180 / Math.PI).toFixed(2)}deg);${sel ? '' : cssTexto(tx.estilo)}">${esc(tx.txt)}</div>`);
          }
        }
      }
      if (opR.anotacoes !== false) for (const mk of marcasDaVista(m, 'planta', this.nivelAtualId)) h.push(...this.textosMarca(mk, (p) => [p[0], p[1], z]));
    } else if (modo === 'corte') {
      const sid = this.vistaAtual?.id;
      if (sid) for (const mk of marcasDaVista(m, 'corte', sid)) h.push(...this.textosMarca(mk, (p) => this.corteP3(p)));
      if (sid && opR.anotacoes !== false) for (const e of m.elementos) {
        if (e.cls !== 'anot' || e.vista !== sid || !m.visivel(e)) continue;
        const sel = this.selecao.has(e.id);
        for (const tx of desenhoAnotacao(m, this.geos, e).textos) {
          const t = this.renderer.naTela(this.corteP3(tx.p)), t2 = this.renderer.naTela(this.corteP3([tx.p[0], tx.p[1] + tx.tam])); if (!t) continue;
          const px = Math.max(7, Math.min(48, t2 ? Math.abs(t2[1] - t[1]) : 11));
          h.push(`<div class="rot-anot${sel ? ' sel' : ''}${tx.alinha === 'esquerda' ? ' esq' : ''}" style="left:${t[0]}px;top:${t[1]}px;font-size:${px.toFixed(1)}px;transform:${tx.alinha === 'esquerda' ? 'translate(0,-100%)' : tx.alinha === 'direita' ? 'translate(-100%,-100%)' : 'translate(-50%,-100%)'} rotate(${(-tx.ang * 180 / Math.PI).toFixed(2)}deg);${sel ? '' : cssTexto(tx.estilo)}">${esc(tx.txt)}</div>`);
        }
      }
      const col = document.querySelector('#coluna'), lim = col && getComputedStyle(col).display !== 'none' ? col.getBoundingClientRect().left - 135 : Infinity;
      for (const l of this.niveisCorte || []) {
        const t = this.renderer.naTela(l.p);
        if (t) t[0] = Math.min(t[0], lim);
        if (t) h.push(`<div class="rot-nivel" style="left:${t[0]}px;top:${t[1]}px"><b>${esc(l.nome)}</b><span>${l.cota >= 0 ? '+' : ''}${fmt(l.cota)}</span></div>`);
      }
    }
    if (this.ui?.editorNos) for (const al of this.alcasNos()) { const t = this.renderer.naTela(al.p); if (t && t[2] < 1) h.push(`<div class="alca-no${al.presa ? ' presa' : ''}${this.arrastoAlca && this.arrastoAlca.no === al.no && this.arrastoAlca.i === al.i ? ' sel' : ''}" style="left:${t[0]}px;top:${t[1]}px">${al.i >= 0 || al.presa ? `<small>${esc(al.nome)}</small>` : ''}</div>`); }
    box.innerHTML = h.join('');
  }

  marcaNaTela(x, y) {
    if (this.renderer.modo === 'planta') { const p = this.renderer.noPlano(x, y, this.nivelAtual().elevation); return p && marcaNoPonto(marcasDaVista(this.modelo, 'planta', this.nivelAtualId), p); }
    const q = this.noCorte(x, y); return q && marcaNoPonto(marcasDaVista(this.modelo, 'corte', this.vistaAtual.id), q);
  }
  // no corte aberto: ponto da tela → (s, z) da linha do corte, e (s, z) → 3D (um pouco à frente do plano)
  noCorte(x, y) {
    const c3 = this.renderer.cam3, u3 = [c3.n[1], -c3.n[0]], R = this.renderer.raio(x, y); if (!R) return null;
    const den = R.d[0] * c3.n[0] + R.d[1] * c3.n[1]; if (Math.abs(den) < 1e-9) return null;
    const t = ((c3.o[0] - R.o[0]) * c3.n[0] + (c3.o[1] - R.o[1]) * c3.n[1]) / den, q = [R.o[0] + R.d[0] * t, R.o[1] + R.d[1] * t, R.o[2] + R.d[2] * t];
    return [(q[0] - c3.o[0]) * u3[0] + (q[1] - c3.o[1]) * u3[1], q[2]];
  }
  corteP3(p) { const c3 = this.renderer.cam3, u3 = [c3.n[1], -c3.n[0]]; return [c3.o[0] + u3[0] * p[0] - c3.n[0] * 0.06, c3.o[1] + u3[1] * p[0] - c3.n[1] * 0.06, p[1]]; }

  // ---------- alças dos pontos de controle dos nós (Ponto e Pontos de controle), no modelo ----------
  alcasNos() {
    const ed = this.ui?.editorNos, el = ed && this.modelo.el(ed.elId), g = el && this.modelo.doc.grafos?.[el.grafo];
    if (!g) return [];
    const out = [];
    for (const no of g.nos) {
      if (no.tipo === 'ponto') { const q = pontoDoModelo(this.modelo, no.p.liga); out.push({ gid: el.grafo, no: no.id, i: -1, p: [q ? q[0] : +no.p.x, q ? q[1] : +no.p.y, +no.p.z], presa: !!q, nome: no.p.liga || '' }); }
      if (no.tipo === 'pontosControle') pontosDaLista(this.modelo, no.p).forEach((q, i) => out.push({ gid: el.grafo, no: no.id, i, p: q, presa: !!no.p.ligas?.[i], nome: `P${i}` }));
    }
    return out;
  }
  alcaNaTela(x, y) {
    let m = null;
    for (const h of this.alcasNos()) { const t = this.renderer.naTela(h.p); if (!t) continue; const d = Math.hypot(t[0] - x, t[1] - y); if (d < 11 && (!m || d < m.d)) m = { ...h, d }; }
    return m;
  }
  // grava o ponto da alça no nó (direto no documento, sem passo de desfazer: o passo vem ao soltar)
  gravarAlca(d, h, q, ref) {
    const no = d.grafos[h.gid].nos.find((n) => n.id === h.no); if (!no) return;
    const r = (v) => Math.round(v * 1000) / 1000;
    if (h.i < 0) { no.p.x = r(q[0]); no.p.y = r(q[1]); no.p.z = r(q[2]); no.p.liga = ref || ''; }
    else { const P = lerPontos(no.p.pts); if (!P[h.i]) return; P[h.i] = q.map(r); no.p.pts = escreverPontos(P); no.p.ligas = { ...(no.p.ligas || {}) }; if (ref) no.p.ligas[h.i] = ref; else delete no.p.ligas[h.i]; }
  }

  // textos da marca de detalhe (número e prancha) sobre a vista; P leva o ponto da vista para o 3D
  textosMarca(mk, P) {
    const out = [], esc2 = this.renderer.modo === 'planta' ? this.renderer.cam2.escala : null;
    for (const tx of mk.textos) {
      const t = this.renderer.naTela(P(tx.p)); if (!t) continue;
      let px; if (esc2) px = tx.tam / esc2; else { const t2 = this.renderer.naTela(P([tx.p[0], tx.p[1] + tx.tam])); px = t2 ? Math.abs(t2[1] - t[1]) : 11; }
      px = Math.max(7, Math.min(40, px));
      out.push(`<div class="rot-marca" style="left:${t[0]}px;top:${t[1]}px;font-size:${px.toFixed(1)}px">${esc(tx.txt)}</div>`);
    }
    return out;
  }

  loop() {
    const f = () => { if (this.renderer.precisa) { this.renderer.desenhar(); this.bussola(); this.rotulosAmbientes(); } requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  caixa() {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const g of this.geos.values()) {
      if (!g.solid) { for (const q of g.pegada || []) for (let k = 0; k < 2; k++) { mn[k] = Math.min(mn[k], q[k]); mx[k] = Math.max(mx[k], q[k]); } continue; }
      const p = g.solid.pos;
      for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[i + k]); mx[k] = Math.max(mx[k], p[i + k]); }
    }
    return isFinite(mn[0]) ? [mn, mx] : null;
  }

  // axonometria (projeção paralela): de um ângulo isométrico, com o modelo inteiro
  axonometria(ligar = true) {
    const c = this.renderer.cam;
    this.vistaSalva = null;
    c.orto = ligar;
    if (ligar && c.pitch < 0.3) { c.yaw = -Math.PI / 4; c.pitch = Math.atan(1 / Math.SQRT2); }
    this.modo('3d');
    if (ligar) this.enquadrar();
    this.renderer.precisa = true;
  }

  // vistas salvas (Mapa de Vistas): câmera + camadas visíveis
  // vistas salvas (Mapa de Vistas): o ponto de vista (planta, corte ou 3D) + as camadas visíveis
  salvarVista() {
    if (this.emPrancha) { this.aviso('Abra uma planta, um corte ou o 3D para salvar a vista'); return null; }
    const modo = this.renderer.modo, d0 = this.modelo.doc;
    const camadas = Object.fromEntries(d0.layers.map((l) => [l.id, l.visible !== false]));
    const nome = modo === 'planta' ? `Planta ${this.nivelAtual().name}` : modo === 'corte' ? (this.vistaAtual?.name || 'Corte') : `Vista ${(d0.views || []).filter((v) => !v.modo || v.modo === '3d').length + 1}`;
    const v = { id: '', name: nome, modo, layers: camadas };
    if (modo === '3d') v.cam = JSON.parse(JSON.stringify(this.renderer.cam));
    if (modo === 'planta') v.ref = this.nivelAtualId;
    if (modo === 'corte') v.ref = this.vistaAtual?.id;
    const id = this.modelo.operar('Salvar vista', (d) => { d.views ||= []; v.id = 'V' + d.seq++; d.views.push(v); return v.id; });
    if (this.ui) this.ui.abaNav = 'vistas';
    if (modo === '3d') this.vistaSalva = id;
    this.ui?.atualizar();
    this.aviso(`“${nome}” salva no Mapa de Vistas, com as camadas`);
    return id;
  }

  abrirVista(id) {
    const w = (this.modelo.doc.views || []).find((x) => x.id === id);
    if (!w) return;
    if (this.emPrancha) this.sairFolha();
    if (w.layers && this.modelo.doc.layers.some((l) => w.layers[l.id] != null && (l.visible !== false) !== w.layers[l.id]))
      this.modelo.operar('Camadas da vista', (d) => { for (const l of d.layers) if (w.layers[l.id] != null) l.visible = w.layers[l.id]; });
    const modo = w.modo || '3d';
    if (modo === 'planta') { this.vistaSalva = null; this.nivelAtualId = w.ref; this.modo('planta'); return; }
    if (modo === 'corte') { this.vistaSalva = null; this.abrirCorte(w.ref); return; }
    Object.assign(this.renderer.cam, JSON.parse(JSON.stringify(w.cam)));
    this.modo('3d');
    this.vistaSalva = w.id;
    this.ui.atualizar();
  }

  // Salvar vista e pôr na prancha (como Alt+F7 do ArchiCAD): planta ou corte vão para a prancha aberta por último
  salvarVistaNaPrancha() {
    const modo = this.renderer.modo;
    if (this.emPrancha || modo === '3d') { this.aviso('Abra uma planta ou um corte para pôr na prancha'); return; }
    const tipo = modo === 'planta' ? 'planta' : 'corte', ref = modo === 'planta' ? this.nivelAtualId : this.vistaAtual?.id;
    const d = this.modelo.doc;
    let f = (d.sheets || []).find((x) => x.id === this.ultimaFolha) || (d.sheets || [])[d.sheets.length - 1];
    if (!f) { this.novaFolha(); f = d.sheets[d.sheets.length - 1]; }
    const u = areaUtil(f.formato);
    const nv = novaVista(tipo, ref, 50, (u.x0 + u.x1) / 2, (u.y0 + u.y1) / 2);
    const fal = this.imagensFalsas([f]);
    this.modelo.operar('Pôr vista na prancha', (dd) => { const ff = dd.sheets.find((x) => x.id === f.id); ff.vistas.push(nv); arrumar(this.modelo, this.geos, ff, fal); });
    this.abrirFolha(f.id);
    this.aviso(`Vista posta na prancha ${f.numero}`);
  }

  // Atualizar ambientes: refaz o contorno de cada ambiente pelas paredes atuais
  atualizarAmbientes() {
    const amb = this.ferramentas.lista.ambiente, zs = this.modelo.elementos.filter((e) => e.cls === 'zone');
    let n = 0;
    this.modelo.operar('Atualizar ambientes', (d) => {
      for (const z of zs) {
        const r = detectarAmbienteApp(amb.obstaculos(z.level), pontoRotulo(z.pts));
        if (r && r.pts.length >= 3) { d.elements[z.id].pts = r.pts; n++; }
      }
    });
    this.aviso(`${n} de ${zs.length} ambientes atualizados pelas paredes`);
  }

  enquadrar() { this.renderer.enquadrar(this.caixa() || [[-5, -5, 0], [5, 5, 3]]); }

  // ---------- eventos ----------
  eventos() {
    $('#planoDesenho')?.addEventListener('click', () => this.definirAlturaDesenho(0));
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
        // alça de um ponto de controle dos nós: arrasta com os encaixes (↑ sobe pelo eixo azul)
        const al = this.ui?.editorNos && this.alcaNaTela(p.x, p.y);
        if (al) { this.arrastoAlca = { ...al, orig: JSON.parse(JSON.stringify(this.modelo.doc.grafos[al.gid].nos.find((n) => n.id === al.no).p)) }; return; }
        if (this.subirPlano) { if (this.subirPlano.z != null) this.definirAlturaDesenho(this.subirPlano.z - this.nivelAtual().elevation); return; }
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
      if (this.arrastoAlca) {
        const h = this.arrastoAlca, e = encaixar(this, p.x, p.y, h.p, { vertical: true, z: h.p[2] });
        if (e) { const q = [e.p[0], e.p[1], e.z]; h.atual = { q, ref: e.ref || null }; this.gravarAlca(this.modelo.doc, h, q, e.ref); this.modeloMudou(); this.temp(marcarEncaixe(this, e), e); this.vcb('Ponto', `${fmt(q[0])}; ${fmt(q[1])}; ${fmt(q[2])}`); }
        return;
      }
      if (this.ui?.editorNos && this.ferramentas.nomeAtual === 'selecionar') { const al = this.alcaNaTela(p.x, p.y); if (al) { this.canvas.style.cursor = 'grab'; this.temp([], { rotulo: al.presa ? `Ponto preso a ${al.nome}` : 'Ponto de controle: arraste' }); return; } }
      this.moverFerramenta(p);
    });
    const fim = (e) => {
      if (nav) { nav = null; cv.style.cursor = ''; return; }
      if (this.arrastoAlca) {
        const h = this.arrastoAlca; this.arrastoAlca = null;
        const no = this.modelo.doc.grafos[h.gid].nos.find((n) => n.id === h.no); if (no) no.p = h.orig; // volta e grava com desfazer
        if (h.atual) { this.modelo.operar('Mover ponto de controle', (d) => this.gravarAlca(d, h, h.atual.q, h.atual.ref)); if (h.atual.ref) this.aviso(`Ponto preso a ${h.atual.ref}: acompanha o elemento quando ele mudar`); }
        this.temp([]); this.ui.editorNos?.desenhar(); return;
      }
      this.ferramentas.atual.soltar?.(pos(e));
    };
    cv.addEventListener('pointerup', fim);
    cv.addEventListener('pointercancel', fim);
    cv.addEventListener('pointerleave', () => this.definirFaceHover(null)); // a face sob o cursor some quando o mouse sai da vista
    cv.addEventListener('dblclick', (ev) => {
      const f = this.ferramentas.atual;
      if (this.ferramentas.nomeAtual === 'selecionar' && f.laco) { f.laco.pop(); f.fecharLaco(); return; } // fecha o polígono de seleção
      // duplo clique num grupo (com a Seta) entra nele para editar, como no SketchUp
      if (this.ferramentas.nomeAtual === 'selecionar') {
        const r = cv.getBoundingClientRect(), id = this.renderer.escolher(ev.clientX - r.left, ev.clientY - r.top), g = id && this.modelo.el(id)?.grupo;
        if (g && g !== this.editando) { this.editarGrupo(g); this.selecionar(id); return; }
        const el = id && this.modelo.el(id);
        if (el?.cls === 'wall' && !g && id !== this.paredeEdicao && !this.modelo.travado(el)) { this.editarParede(id); return; }
        if (!id && this.paredeEdicao) { this.sairParede(); return; }
        // duplo clique na marca de um detalhe abre o detalhe
        if (this.renderer.modo === 'planta' || (this.renderer.modo === 'corte' && this.vistaAtual)) {
          const det = this.marcaNaTela(ev.clientX - r.left, ev.clientY - r.top);
          if (det) { import('./ui/editorDetalhe.js').then((x) => x.abrirEditorDetalhe(this, det.id)); return; }
        }
      }
      if (f.tecla) f.tecla({ key: 'Enter' });
    });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = pos(e);
      const pinça = e.ctrlKey;
      // Shift + rolagem no 3D: campo de visão (a "distância focal" do Zoom do SketchUp), o olho fica parado
      if (e.shiftKey && !pinça && this.renderer.modo === '3d' && !this.renderer.cam.orto) { const dy = e.deltaY || e.deltaX; this.definirCampoVisao(grausDeFov(this.renderer.cam.fov) * Math.exp(Math.sign(dy) * Math.min(Math.abs(dy), 120) * 0.0018), true); return; }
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
      // atalhos com Ctrl/Alt e teclas de função: valem até com o Início aberto (desfazer, salvar…)
      this.atalhos ||= lerAtalhos();
      const combo = deEvento(e), cmdMod = (mod || e.altKey || /^f\d+$/.test(e.key.toLowerCase())) && this.atalhos[combo];
      if (cmdMod) { e.preventDefault(); executarComando(this, this.ui, cmdMod); return; }
      if (!$('#inicio').hidden) return;
      if (alvo.id === 'vcb') {
        if (e.key === 'Enter') { e.preventDefault(); const t = alvo.value; alvo.value = ''; alvo.blur(); if (this.subirPlano) { const v = parseNum(t); if (!isNaN(v)) this.definirAlturaDesenho(this.subirPlano.base[2] - this.nivelAtual().elevation + v); return; } const lente = /^\s*([\d.,]+)\s*(mm|°|deg|graus)\s*$/i.exec(t); if (lente && this.renderer.modo === '3d') { const v = parseNum(lente[1]); if (v > 0) this.definirCampoVisao(/mm/i.test(lente[2]) ? grausDeFov(fovDeMm(v)) : v); return; } this.ferramentas.atual.valor?.(t); }
        if (e.key === 'Escape') { alvo.value = ''; alvo.blur(); }
        return;
      }
      // dígitos vão direto para a caixa de medida, como no SketchUp
      // depois de copiar, "x3", "*3" ou "/3" fazem a matriz
      const matriz = this.ferramentas.atual.ultimaCopia && /^[x*\/]$/i.test(e.key);
      if ((/^[0-9.,;-]$/.test(e.key) || matriz) && !mod) { const v = $('#vcb'); v.value = ''; v.focus(); return; }
      if (this.ferramentas.atual.tecla?.(e)) { e.preventDefault(); this.pedirDesenho(); return; }
      if (mod) return;
      if (e.key === 'Escape') { if (this.paredeEdicao && !this.ferramentas.atual?.alvo && !this.ferramentas.atual?.ini) { this.sairParede(); return; } if (this.editando && this.ferramentas.nomeAtual === 'selecionar') { this.sairGrupo(); return; } this.ferramentas.usar('selecionar'); this.selecionar(null); return; }
      // setas travam o eixo, como no SketchUp: → vermelho (X), ← verde (Y), ↑ azul (Z), ↓ solta. Shift segura o eixo inferido.
      const SETAS = { ArrowRight: 'x', ArrowLeft: 'y', ArrowUp: 'z', ArrowDown: null };
      if (e.key in SETAS) { e.preventDefault(); const ax = SETAS[e.key]; this.travarEixo(this.travaEixo === ax ? null : ax); return; }
      if (e.key === 'Shift' && !this.travaEixo && this.ultimoEncaixe?.eixo && this.ultimoEncaixe.base) { this.travaShift = true; this.travarEixo(this.ultimoEncaixe.eixo, true); return; }
      const k = e.key.toLowerCase(), cmd = this.atalhos[combo];
      if (cmd) {
        if (cmd === 'ferramenta:forma') this.ferramentas.lista.forma.modo = k === 'l' ? 'contorno' : 'retangulo';
        e.preventDefault(); executarComando(this, this.ui, cmd); return;
      }
      if (e.key === 'Home' && this.renderer.modo === 'corte') { this.renderer.enquadrarCorte(this.caixa()); return; }
    });
    window.addEventListener('keyup', (e) => { if (e.key === ' ') espaco = false; if (e.key === 'Shift' && this.travaShift) { this.travaShift = false; this.travarEixo(null, true); } });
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
  // todo arquivo salvo ou publicado nesta versão leva a marca educacional (não sai mais, como no ArchiCAD Education)
  marcarEducacional() { const p = this.modelo.doc.project; if (p && !p.educacional) p.educacional = marcaEducacional(lerLicenca()); }
  salvarArquivo() { this.marcarEducacional(); this.baixar(this.nomeArquivo('.bimvos'), JSON.stringify(this.modelo.doc, null, 1), 'application/json'); this.aviso('Projeto salvo'); }
  exportarIFC(esquema = 'IFC4') {
    this.marcarEducacional();
    const txt = exportarIFC(this.modelo, this.geos, { esquema });
    const suf = { IFC2X3: '_IFC2x3', IFC4: '_IFC4', IFC4X3: '_IFC4x3' }[esquema] || '';
    this.baixar(this.nomeArquivo(suf + '.ifc'), txt, 'application/x-step');
    this.aviso(`${ESQUEMAS[esquema].nome} exportado`);
  }
  // DXF: plantas e cortes/fachadas escolhidos, lado a lado no espaço do modelo, em metros
  exportarDXF(op = {}) {
    const r = montarDXF(this.modelo, this.geos, { niveis: op.niveis || [this.nivelAtualId], secoes: (op.cortesIds || []).map((id) => this.secoes().find((x) => x.id === id)).filter(Boolean), caixa: this.caixa(), escala: op.escala || 50 });
    this.baixar(this.nomeArquivo('.dxf'), new TextEncoder().encode(r.texto.replace(/\n/g, '\r\n')), 'application/dxf');
    this.aviso(`DXF: ${r.desenhos} desenho${r.desenhos > 1 ? 's' : ''}, ${r.entidades} entidades em ${r.camadas.length} camadas, ${r.blocos} blocos`);
  }

  async exportarPDF(op) {
    this.marcarEducacional();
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
    // vetorial (padrão do PDF publicado): linhas e poché, com as linhas ocultas removidas, sem passar pela placa de vídeo
    if (op.vetorial) {
      const vetor = corteVetorial(this.modelo, this.geos, s, this.caixa());
      return { nome: s.name, secId: s.id, geos: this.geos, vetor, externas: paredesExternas(this.modelo, this.geos), larguraM: s1 - s0, alturaM: z1 - z0, escala, z0, s0, alturas: cotasAltura(this.modelo, this.geos, s), niveis: this.modelo.niveisOrdenados().map((l) => ({ nome: l.name, cota: l.elevation })) };
    }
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
    return { nome: s.name, jpeg, url: URL.createObjectURL(blob), wpx, hpx, larguraM: s1 - s0, alturaM: z1 - z0, escala, z0, s0, alturas: cotasAltura(this.modelo, this.geos, s), niveis: this.modelo.niveisOrdenados().map((l) => ({ nome: l.name, cota: l.elevation })) };
  }

  // ---------- Caderno de Pranchas ----------
  folha(id = this.folhaAtual) { return (this.modelo.doc.sheets || []).find((f) => f.id === id); }

  abrirFolha(id) {
    if (this.ui) this.ui.abaNav = 'pranchas';
    this.ultimaFolha = id;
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
    const id = this.modelo.operar('Nova prancha', (d) => { const f = { id: 'F' + d.seq++, numero: `A${String(n).padStart(2, '0')}`, nome: `Prancha ${n}`, formato: 'A3', mestre: 'MS-A3', vistas: [] }; d.sheets.push(f); return f.id; });
    this.abrirFolha(id);
  }

  // medidas dos cortes para a montagem automática (sem renderizar)
  imagensFalsas(folhas) {
    const mapa = new Map();
    for (const f of folhas) for (const v of f.vistas) if (v.tipo === 'corte') { const md = this.medidasCorte(v.ref); if (md) mapa.set(`${v.ref}|${v.escala}`, md); }
    return mapa;
  }

  // documentação automática: cotas externas e ambientes, em todos os níveis com paredes (ou só no atual)
  documentarAuto(oque = { cotas: true, ambientes: true }, soAtual = false) {
    const m = this.modelo, conta = { cotas: 0, ambientes: 0 };
    const niveis = m.doc.levels.filter((l) => (!soAtual || l.id === this.nivelAtualId) && m.paredes(l.id).length);
    if (!niveis.length) { this.aviso('Modele as paredes antes'); return conta; }
    if (oque.ambientes) m.operar('Ambientes automáticos', (d) => { for (const l of niveis) conta.ambientes += ambientesAutomaticos(m, this.geos, d, l.id).length; });
    if (oque.cotas) m.operar('Cotar planta', (d) => { for (const l of niveis) conta.cotas += cotarPlanta(m, this.geos, d, l.id).length; });
    return conta;
  }
  cotarPlantaAuto() { const c = this.documentarAuto({ cotas: true }, true); if (c.cotas) this.aviso(`Planta cotada: ${c.cotas} cotas externas (refeitas a cada vez)`); }
  ambientesAuto() { const c = this.documentarAuto({ ambientes: true }, true); this.aviso(c.ambientes ? `${c.ambientes} ambiente(s) criado(s), com nome pelo mobiliário` : 'Nenhum ambiente fechado novo'); }

  projetoLegal() {
    const m = this.modelo;
    if (!m.paredes().length) { this.aviso('Modele as paredes antes de montar o Projeto legal'); return; }
    this.documentarAuto();
    const secs = this.secoes();
    const folhas = montarProjetoLegal(m, this.geos, secs, (id) => this.medidasCorte(id) || { larguraM: 10, alturaM: 4 });
    // plantas do projeto legal: vista de Aprovação; com elementos de reforma, a sobreposição Reforma (existente · demolir · construir)
    const temReforma = m.elementos.some((e) => e.reforma && e.reforma !== 'novo');
    for (const f of folhas) for (const v of f.vistas) if (v.tipo === 'planta') v.repr ||= { mvo: 'MV-APR', sobre: temReforma ? 'SG-REF' : 'SG-NADA', canetas: 'CN-ARQ100' };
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
      if (!imgs.has(k)) { const img = await this.imagemCorte(v.ref, { formato: f.formato, escala: v.escala, vetorial: this.modelo.doc.project.cortesImagem !== true }, 200); if (img) imgs.set(k, img); }
    }
    this.marcarEducacional();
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
    const pos = Object.fromEntries(ids.map((id) => [id, this.geos.get(id)?.solid?.pos]).filter(([, p]) => p && p.length));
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
    // a estrutura do software nasce do catálogo (js/ui/catalogo.js)
    montarMenus(app, this);
    montarCaixa(app);
    montarNavegador(this);
    montarBandeja(this);
    // barra de opções rápidas: 3D/Planta, sol, nível
    $('#bSol').onclick = () => app.ligarSol(!app.renderer.sol.ativo);
    $('#bAnaliseSolar').onclick = () => { const p = $('#painelSolar'); if (p && !p.hidden) { p.querySelector('#psFechar').click(); } else abrirAnaliseSolar(app); };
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
    document.querySelectorAll('.segmentado button').forEach((b) => (b.onclick = () => app.modo(b.dataset.modo)));
    $('#nivel').onchange = (e) => app.mudarNivel(e.target.value);
    for (const [sel, k, rot] of [['#reprMvo', 'mvo', 'Vista do modelo'], ['#reprSobre', 'sobre', 'Sobreposição'], ['#reprCanetas', 'canetas', 'Canetas']]) $(sel).onchange = (e) => { app.modelo.operar(rot, (d) => { d.project.repr = { ...d.project.repr, [k]: e.target.value }; }); app.aviso(`${rot}: ${e.target.selectedOptions[0].textContent}`); };
    $('#bDesfazer').onclick = () => { const r = app.modelo.undo(); if (r) app.aviso('Desfeito: ' + r); };
    $('#bRefazer').onclick = () => { const r = app.modelo.redo(); if (r) app.aviso('Refeito: ' + r); };
    const nome = $('#nomeProjeto');
    nome.onchange = () => app.modelo.operar('Nome do projeto', (d) => { d.name = nome.value.trim() || 'Projeto sem título'; });
    nome.onkeydown = (e) => { if (e.key === 'Enter') nome.blur(); };
    $('#arquivo').onchange = (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => app.abrirArquivo(t)); e.target.value = ''; };
    $('#arquivoSkp').onchange = (e) => { const f = e.target.files[0]; if (f) app.importarSketchUp(f); e.target.value = ''; };
    $('#bLicenca').onclick = () => this.dialogoLicencas();
    $('#bInicio').onclick = () => abrirInicio(app);
    $('#bComecar').onclick = () => app.ferramentas.usar('parede');
    $('#bExemplo').onclick = () => app.exemplo();
  }

  ferramentaMudou(nome) {
    document.querySelectorAll('#dock button[data-f], #barraEdicao button').forEach((b) => b.classList.toggle('ativo', b.dataset.f === nome));
    $('#status').textContent = FERRAMENTAS[nome]?.nome || EDICAO.find((e) => e[0] === nome)?.[1] || '';
    this.barra();
    this.app.canvas.style.cursor = nome === 'selecionar' ? '' : cursorDoEncaixe('livre');
    this.inspetor();
  }

  atualizar() {
    const m = this.app.modelo, d = m.doc;
    this.app.aoSelecionarSolar?.();
    if (document.activeElement !== $('#nomeProjeto')) $('#nomeProjeto').value = d.name;
    { const at = m.doc.atributos, r = m.doc.project.repr; const op = (lista, v) => lista.map((x) => `<option value="${x.id}"${x.id === v ? ' selected' : ''}>${esc(x.nome)}</option>`).join('');
      $('#reprMvo').innerHTML = op(at.mvo, r.mvo); $('#reprSobre').innerHTML = op(at.sobreposicoes, r.sobre); $('#reprCanetas').innerHTML = op(at.canetas, r.canetas); }
    $('#nivel').innerHTML = m.niveisOrdenados().reverse().map((l) => `<option value="${l.id}"${l.id === this.app.nivelAtualId ? ' selected' : ''}>${esc(l.name)}</option>`).join('');
    $('#bDesfazer').disabled = !m.desfazer.length;
    $('#bRefazer').disabled = !m.refazer.length;
    desenharNavegador(this);
    desenharBandeja(this);
    desenharAbas(this.app);
    if (this.editorNos) { if (!m.el(this.editorNos.elId)) this.editorNos.fechar(); else if (!this.editorNos.ocupado()) this.editorNos.desenhar(); }
    this.inspetor();
    this.barra();
  }

  infobox() { desenharInfobox(this.app); }

  renomearVista(id) {
    const m = this.app.modelo, v = (m.doc.views || []).find((x) => x.id === id);
    const li = document.querySelector(`#mapaProjeto li[data-w="${id}"]`);
    if (!li || !v) return;
    li.onclick = null;
    li.innerHTML = `<input class="ed-nome" value="${esc(v.name)}" aria-label="Nome da vista"><button class="mini" data-apagar title="Apagar a vista">×</button>`;
    const n = li.querySelector('input');
    n.focus(); n.select();
    let feito = false;
    const salvar = () => { if (feito) return; feito = true; m.operar('Renomear vista', (dd) => { const x = dd.views.find((y) => y.id === id); x.name = n.value.trim() || x.name; }); };
    li.querySelector('[data-apagar]').onmousedown = (e) => { e.preventDefault(); feito = true; m.operar('Apagar vista', (dd) => { dd.views = dd.views.filter((y) => y.id !== id); }); };
    n.onkeydown = (e) => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') { feito = true; this.atualizar(); } e.stopPropagation(); };
    n.onblur = salvar;
  }

  dialogoQuadro(ref) {
    const q = quadroDe(this.app.modelo, this.app.geos || new Map(), ref);
    if (!q) return;
    const tab = `<table class="tabela"><thead><tr>${q.colunas.map((c) => `<th class="${c[2] === 'd' ? 'num' : ''}">${esc(c[0])}</th>`).join('')}</tr></thead><tbody>` +
      (q.linhas.length ? q.linhas.map((l) => `<tr>${l.map((x, i) => `<td class="${q.colunas[i][2] === 'd' ? 'num' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${q.colunas.length}">Nada para listar ainda.</td></tr>`) +
      (q.total ? `<tr class="total">${q.total.map((x, i) => `<td class="${q.colunas[i][2] === 'd' ? 'num' : ''}">${esc(x)}</td>`).join('')}</tr>` : '') + '</tbody></table>';
    this.abrirDialogo(`<h2>${esc(q.titulo.toUpperCase())}</h2><p class="sub">Lista viva: acompanha o modelo. Para pôr numa prancha, use Pranchas → selecione a prancha → Quadro.</p>
      <div class="tabela-rolar">${tab}</div><div class="linha-acoes"><button class="botao primario" data-fechar>Fechar</button></div>`);
  }

  // Definições de níveis (Ctrl+7), como as Definições de Pisos do ArchiCAD
  dialogoNiveis() {
    const m = this.app.modelo;
    const linhas = () => m.niveisOrdenados().reverse().map((l) => `<tr data-n="${l.id}"><td><input value="${esc(l.name)}" data-k="name"></td>
      <td><input class="num" value="${fmt(l.elevation)}" data-k="elevation"></td><td><input class="num" value="${fmt(l.height ?? 2.8)}" data-k="height"></td>
      <td class="num">${m.elementos.filter((e) => e.level === l.id).length}</td><td><button class="mini" data-del="${l.id}" title="Apagar o nível (só vazio)">×</button></td></tr>`).join('');
    this.abrirDialogo(`<h2>DEFINIÇÕES DE NÍVEIS</h2><p class="sub">Cota de cada nível em relação ao zero do projeto. A altura de piso a piso vem do nível de cima; o pé-direito vale para o último nível.</p>
      <div class="tabela-rolar"><table class="tabela"><thead><tr><th>Nome</th><th class="num">Cota (m)</th><th class="num">Pé-direito (m)</th><th class="num">Elementos</th><th></th></tr></thead><tbody id="tNiv">${linhas()}</tbody></table></div>
      <div class="linha-acoes"><button class="botao" id="nAcima">Novo nível acima</button><button class="botao" id="nAbaixo">Novo nível abaixo</button><button class="botao primario" data-fechar>Pronto</button></div>`, (dlg) => {
      const ligar = () => {
        dlg.querySelectorAll('#tNiv input').forEach((inp) => (inp.onchange = () => {
          const id = inp.closest('tr').dataset.n, k = inp.dataset.k;
          const v = k === 'name' ? inp.value.trim() : parseNum(inp.value);
          if (k !== 'name' && isNaN(v)) return;
          m.operar('Editar nível', (d) => { const l = d.levels.find((x) => x.id === id); if (k === 'name') l.name = v || l.name; else l[k] = v; });
          dlg.querySelector('#tNiv').innerHTML = linhas(); ligar();
        }));
        dlg.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => {
          const id = b.dataset.del;
          if (m.elementos.some((e) => e.level === id) || m.doc.levels.length < 2) { this.app.aviso('Só dá para apagar um nível vazio'); return; }
          m.operar('Apagar nível', (d) => { d.levels = d.levels.filter((x) => x.id !== id); });
          if (this.app.nivelAtualId === id) this.app.nivelAtualId = m.doc.levels[0].id;
          dlg.querySelector('#tNiv').innerHTML = linhas(); ligar();
        }));
      };
      ligar();
      const novo = (acima) => { m.operar('Novo nível', (d) => {
        const ord = [...d.levels].sort((a, c) => a.elevation - c.elevation), ref = acima ? ord[ord.length - 1] : ord[0];
        d.levels.push({ id: 'N' + d.seq++, name: acima ? `Nível ${d.levels.length}` : `Subsolo ${d.levels.filter((l) => l.elevation < 0).length + 1}`, elevation: Math.round((ref.elevation + (acima ? 3 : -3)) * 100) / 100, height: 2.8 });
      }); dlg.querySelector('#tNiv').innerHTML = linhas(); ligar(); };
      dlg.querySelector('#nAcima').onclick = () => novo(true);
      dlg.querySelector('#nAbaixo').onclick = () => novo(false);
    });
  }

  // Prancha-modelo (mestre): formato e carimbo de todas as pranchas que a usam
  dialogoMestre(id) {
    const m = this.app.modelo, ms = (m.doc.masters || []).find((x) => x.id === id);
    if (!ms) return;
    const usam = (m.doc.sheets || []).filter((f) => mestreDe(m, f)?.id === id).length;
    const F = [['nome', 'Nome'], ['escritorio', 'Escritório (no carimbo)'], ['subtitulo', 'Linha de baixo'], ['responsavel', 'Responsável técnico'], ['registro', 'Registro (CAU / CREA)'], ['proprietario', 'Proprietário']];
    this.abrirDialogo(`<h2>PRANCHA-MODELO · ${esc(ms.nome.toUpperCase())}</h2><p class="sub">O mestre do Livro de Leiautes: o formato e o carimbo de ${usam} prancha${usam === 1 ? '' : 's'}. Mudar aqui muda todas.</p>` +
      campoSel('Formato', 'msFmt', Object.keys(FORMATOS).map((k) => [k, NOME_FORMATO[k] || k]), ms.formato) +
      F.map(([k, r]) => campo(r, 'ms_' + k, ms[k] ?? '')).join('') +
      '<div class="linha-acoes"><button class="botao" id="msPrev">Ver o carimbo (PDF)</button><button class="botao primario" data-fechar>Pronto</button></div>', (dlg) => {
      const salvar = (k, v) => m.operar('Prancha-modelo', (d) => {
        const x = d.masters.find((y) => y.id === id); x[k] = v;
        if (k === 'formato') for (const f of d.sheets || []) if (f.mestre === id) f.formato = v;
      });
      dlg.querySelector('#msFmt').onchange = (ev) => salvar('formato', ev.target.value);
      F.forEach(([k]) => { dlg.querySelector('#ms_' + k).onchange = (ev) => salvar(k, ev.target.value); });
      dlg.querySelector('#msPrev').onclick = () => {
        const f = (m.doc.sheets || []).find((x) => mestreDe(m, x)?.id === id);
        if (f) this.app.publicarCaderno([f.id]); else this.app.aviso('Nenhuma prancha usa este mestre ainda');
      };
    });
  }

  // Plano de corte em planta (Documentação → Plano de corte), como no ArchiCAD
  dialogoPlanoCorte() {
    const m = this.app.modelo, atual = m.doc.project.planoCorte ?? 1.2;
    this.abrirDialogo(`<h2>PLANO DE CORTE EM PLANTA</h2><p class="sub">Altura, acima de cada nível, em que a planta corta o modelo. O que está acima aparece só pelas linhas de projeção (beiral, cumeeira).</p>
      <label class="campo"><span>Altura do corte (m)</span><input id="pcAlt" value="${fmt(atual)}"></label>
      <div class="linha-acoes"><button class="botao" data-pc="1.2">1,20 (padrão)</button><button class="botao" data-pc="1.5">1,50</button><button class="botao primario" id="pcOk">Aplicar</button></div>`, (dlg) => {
      const aplicar = (v) => { if (!(v > 0.05 && v < 10)) return; m.operar('Plano de corte', (d) => { d.project.planoCorte = v; }); dlg.close(); this.app.aviso(`Plano de corte a ${fmt(v)} m`); };
      dlg.querySelectorAll('[data-pc]').forEach((b) => (b.onclick = () => aplicar(parseFloat(b.dataset.pc))));
      dlg.querySelector('#pcOk').onclick = () => aplicar(parseNum(dlg.querySelector('#pcAlt').value));
    });
  }

  // Sistema de grelha (ArchiCAD Grid System): espaçamentos em x (eixos 1, 2, 3) e em y (A, B, C)
  dialogoGrelha(idExistente = null) {
    const app = this.app, m = app.modelo, ex = idExistente && m.el(idExistente);
    const ws = m.paredes(app.nivelAtualId).filter((w) => Math.abs(w.bulge || 0) < 1e-6);
    const def = ex?.def || (() => {
      const xs = [...new Set(ws.filter((w) => Math.abs(w.a[0] - w.b[0]) < 0.01).map((w) => Math.round(w.a[0] * 100) / 100))].sort((p, q) => p - q);
      const ys = [...new Set(ws.filter((w) => Math.abs(w.a[1] - w.b[1]) < 0.01).map((w) => Math.round(w.a[1] * 100) / 100))].sort((p, q) => p - q);
      const ralo = (v) => v.filter((x, i) => i === 0 || i === v.length - 1 || x - v[i - 1] >= 1.2); // eixos estruturais: nada mais perto que 1,20
      const dif = (v) => { v = ralo(v); return v.slice(1).map((x, i) => Math.round((x - v[i]) * 100) / 100); };
      return xs.length > 1 && ys.length > 1 ? { origem: [xs[0], ys[0]], x: dif(xs), y: dif(ys), ang: 0, ext: 2.6, nomeX: '1', nomeY: 'A' } : { origem: [0, 0], x: [4, 4, 4], y: [4, 4], ang: 0, ext: 2.6, nomeX: '1', nomeY: 'A' };
    })();
    const txt = (v) => v.map((x) => fmt(x)).join('  ');
    this.abrirDialogo(`<h2>SISTEMA DE GRELHA</h2><p class="sub">Eixos estruturais nomeados, com bolhas nas pontas. Valem em todas as plantas, saem no PDF e no IFC (IfcGrid), e os cruzamentos viram ponto de encaixe. ${ws.length ? 'Já veio preenchido pelos eixos das paredes do nível.' : ''}</p>
      <label class="campo"><span>Espaçamentos em x (m) · eixos 1, 2, 3…</span><input id="grX" value="${txt(def.x)}" placeholder="4 4 3,5 · ou 3x4"></label>
      <label class="campo"><span>Espaçamentos em y (m) · eixos A, B, C…</span><input id="grY" value="${txt(def.y)}"></label>
      <label class="campo"><span>Origem x ; y (m)</span><input id="grO" value="${fmt(def.origem[0])} ; ${fmt(def.origem[1])}"></label>
      <label class="campo"><span>Rotação (°)</span><input id="grA" value="${fmt(((def.ang || 0) * 180) / Math.PI, 1)}"></label>
      <label class="campo"><span>Avanço além da grelha (m)</span><input id="grE" value="${fmt(def.ext ?? 2.6)}"></label>
      <label class="campo"><span>Primeiro nome em x · em y</span><input id="grN" value="${esc(def.nomeX || '1')} ; ${esc(def.nomeY || 'A')}"></label>
      <label class="campo"><span>Pilares nos cruzamentos</span><select id="grP"><option value="">Não</option>${m.doc.columnTypes.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}</select></label>
      <div class="linha-acoes"><button class="botao primario" id="grOk">${ex ? 'Atualizar a grelha' : 'Criar a grelha'}</button></div>`, (dlg) => {
      dlg.querySelector('#grOk').onclick = () => {
        const v = (id) => dlg.querySelector(id).value;
        const o = v('#grO').split(/[;]/).map((s) => parseNum(s)), nomes = v('#grN').split(';').map((s) => s.trim());
        const d2 = { x: lerEspacamentos(v('#grX')), y: lerEspacamentos(v('#grY')), origem: [o[0] || 0, o[1] || 0], ang: ((parseNum(v('#grA')) || 0) * Math.PI) / 180, ext: Math.max(0.5, parseNum(v('#grE')) || 1.5), nomeX: nomes[0] || '1', nomeY: nomes[1] || 'A' };
        if (!d2.x.length && !d2.y.length) { app.aviso('Dê ao menos um espaçamento'); return; }
        const eixos = eixosGrelha(d2), pilar = v('#grP');
        const id = m.operar(ex ? 'Atualizar grelha' : 'Sistema de grelha', (d) => {
          let gid = idExistente;
          if (ex) { d.elements[gid].eixos = eixos; d.elements[gid].def = d2; } else gid = m.criarGrelha(d, eixos, { level: app.nivelAtualId, def: d2 });
          if (pilar) for (const c of cruzamentosGrelha(d.elements[gid])) m.criarPilar(d, c.p, { level: app.nivelAtualId, type: pilar, rot: (d2.ang * 180) / Math.PI });
          return gid;
        });
        dlg.close();
        app.selecao = new Set([id]); app.selecionar(null, true);
        app.aviso(`Grelha: ${eixos.length} eixos${pilar ? ` e ${cruzamentosGrelha(m.el(id)).length} pilares` : ''}`);
      };
    });
  }

  // ---------- Licenças educacionais: aluno, professor, instituição ----------
  dialogoLicencas(aba = 'minha') {
    const app = this.app, lic = lerLicenca(), est = estadoLicenca(lic), edu = app.modelo.doc.project?.educacional;
    const abas = [['minha', 'Minha licença'], ['turma', 'Turma (professor)'], ['regras', 'Regras de uso']];
    let corpo = '';
    if (aba === 'minha') {
      corpo = lic ? `<dl class="dados-lic"><dt>Situação</dt><dd>${esc(est.rotulo)}</dd><dt>Titular</dt><dd>${esc(lic.nome)} · ${esc(lic.email)}${lic.emailInstitucional ? ' ✓' : ''}</dd>
          <dt>Instituição</dt><dd>${esc(lic.instituicao)}${lic.curso ? ' · ' + esc(lic.curso) : ''}</dd><dt>Código</dt><dd><code>${esc(lic.codigo)}</code></dd>
          ${lic.assentos ? `<dt>Assentos</dt><dd>${lic.assentos}</dd>` : ''}<dt>Válida</dt><dd>${dataBr(lic.inicio)} a ${dataBr(lic.validade)}</dd></dl>
          <div class="linha-acoes"><button class="botao" id="licSair">Desvincular deste navegador</button></div>`
        : `<p class="sub">Ative com o código que o professor ou a instituição recebeu da BIMVOS. Sem código, o Studio funciona como protótipo educacional.</p>`;
      corpo += `<div class="grupo-tit">${lic ? 'RENOVAR OU TROCAR' : 'ATIVAR'}</div>
        <label class="campo"><span>Código</span><input id="licCod" placeholder="EDU-A-XXXX-XXXX-XX" value=""></label>
        <label class="campo"><span>Nome</span><input id="licNome" value="${esc(lic?.nome || '')}"></label>
        <label class="campo"><span>E-mail (de preferência o da instituição)</span><input id="licEmail" value="${esc(lic?.email || '')}"></label>
        <label class="campo"><span>Instituição</span><input id="licInst" value="${esc(lic?.instituicao || '')}" placeholder="UEL, UTFPR, Senai…"></label>
        <label class="campo"><span>Curso ou turma</span><input id="licCurso" value="${esc(lic?.curso || '')}"></label>
        <label class="campo"><span>Assentos (só instituição)</span><input id="licAss" value="${lic?.assentos || 30}"></label>
        <p class="sub erro" id="licErro"></p>
        <div class="linha-acoes"><button class="botao primario" id="licOk">Ativar</button></div>`;
    }
    if (aba === 'turma') {
      const pode = est.ativa && (lic.tipo === 'professor' || lic.tipo === 'instituicao');
      corpo = pode ? `<p class="sub">Gere os códigos de aluno da turma e entregue um para cada estudante. Cada código ativa um ano de licença de aluno.</p>
          <label class="campo"><span>Quantos códigos</span><input id="turN" value="30"></label>
          <div class="linha-acoes"><button class="botao primario" id="turGerar">Gerar e baixar a lista (CSV)</button></div><div id="turLista" class="tabela-rolar"></div>`
        : `<p class="sub">Disponível para licenças de <b>Professor</b> e <b>Instituição</b> ativas. O professor gera os códigos dos alunos aqui, sem depender da BIMVOS a cada semestre.</p>`;
    }
    if (aba === 'regras') {
      corpo = `<ul class="ini-lista">${Object.values(TIPOS_LICENCA).map((t) => `<li><b>${t.nome}:</b> ${esc(t.desc)}${t.meses ? ` · ${t.meses} meses, renovável` : ' · até 31/12 do ano letivo'}</li>`).join('')}
        <li><b>Só ensino e pesquisa:</b> sem uso comercial, como nas licenças educacionais do ArchiCAD e da Autodesk.</li>
        <li><b>Marca no arquivo:</b> todo projeto salvo, publicado em PDF ou exportado em IFC leva a marca "Licença educacional · uso não comercial" no carimbo e no cabeçalho do IFC, para sempre.</li>
        <li><b>Protótipo:</b> por enquanto a licença fica neste navegador e o código é conferido aqui mesmo; a validação pelo servidor da BIMVOS vem com a versão online.</li></ul>
        <p class="sub">Este projeto: ${edu ? `<b>marcado como educacional</b> desde ${dataBr(edu.desde)}` : 'ainda sem marca (recebe ao salvar ou publicar)'}.</p>`;
    }
    this.abrirDialogo(`<h2>LICENÇAS EDUCACIONAIS</h2><div class="abas-dlg">${abas.map(([k, n]) => `<button class="${k === aba ? 'ativo' : ''}" data-labas="${k}">${n}</button>`).join('')}</div>${corpo}
      <div class="linha-acoes"><button class="botao" data-fechar>Fechar</button></div>`, (dlg) => {
      dlg.querySelectorAll('[data-labas]').forEach((b) => (b.onclick = () => this.dialogoLicencas(b.dataset.labas)));
      const ok = dlg.querySelector('#licOk');
      if (ok) ok.onclick = () => {
        const v = (id) => dlg.querySelector(id).value;
        const r = ativarLicenca({ codigo: v('#licCod'), nome: v('#licNome'), email: v('#licEmail'), instituicao: v('#licInst'), curso: v('#licCurso'), assentos: v('#licAss') });
        if (!r.ok) { dlg.querySelector('#licErro').textContent = r.erro; return; }
        guardarLicenca(r.licenca); app.aviso(`Licença de ${TIPOS_LICENCA[r.licenca.tipo].nome} ativada até ${dataBr(r.licenca.validade)}`); this.dialogoLicencas('minha'); this.rodapeLicenca();
      };
      const sair = dlg.querySelector('#licSair');
      if (sair) sair.onclick = () => { guardarLicenca(null); this.dialogoLicencas('minha'); this.rodapeLicenca(); };
      const gerar = dlg.querySelector('#turGerar');
      if (gerar) gerar.onclick = () => {
        const n = Math.max(1, Math.min(200, parseInt(dlg.querySelector('#turN').value, 10) || 30));
        const cods = Array.from({ length: n }, () => gerarCodigo('aluno'));
        dlg.querySelector('#turLista').innerHTML = `<table class="tabela"><tbody>${cods.map((c, i) => `<tr><td>${i + 1}</td><td><code>${c}</code></td></tr>`).join('')}</tbody></table>`;
        app.baixar(`codigos_alunos_${(lic.curso || lic.instituicao).replace(/[^\w]+/g, '_')}.csv`, 'n;codigo;turma;instituicao\n' + cods.map((c, i) => `${i + 1};${c};${lic.curso || ''};${lic.instituicao}`).join('\n'), 'text/csv');
      };
    });
  }
  rodapeLicenca() { const el = document.querySelector('.ini-rodape'); const est = estadoLicenca(lerLicenca()); if (el) el.innerHTML = `BIMVOS Studio 0.19<br>${esc(est.ativa ? est.rotulo : 'Licença educacional (protótipo)')}`; }

  // editor de atalhos: qualquer comando, gravar a tecla pressionando-a; exportar e importar
  dialogoAtalhos(filtro = '') {
    const app = this.app, mapa = lerAtalhos(), cmds = listaComandos();
    const teclas = (id) => Object.entries(mapa).filter(([, v]) => v === id).map(([k]) => k);
    const f = filtro.trim().toLowerCase();
    const lista = cmds.filter(([id, nome, g]) => !f || nome.toLowerCase().includes(f) || g.toLowerCase().includes(f) || teclas(id).some((t) => t.includes(f)));
    this.abrirDialogo(`<h2>ATALHOS DE TECLADO</h2><p class="sub">Clique em "Gravar" e aperte a combinação (Ctrl, Alt, Shift + tecla). Os números vão sempre para a caixa Medida, como no SketchUp.</p>
      <label class="campo"><span>Procurar</span><input id="atBusca" value="${esc(filtro)}" placeholder="comando, grupo ou tecla"></label>
      <div class="tabela-rolar alta"><table class="tabela at-tab"><thead><tr><th>Comando</th><th>Grupo</th><th>Atalho</th><th></th></tr></thead><tbody>${lista.map(([id, nome, g]) => `<tr><td>${esc(nome)}</td><td>${esc(g)}</td><td>${teclas(id).map((t) => `<kbd>${esc(rotuloTecla(t))}</kbd> <button class="mini" data-attira="${esc(t)}" title="Tirar">×</button>`).join(' ') || '<span class="sub">—</span>'}</td><td><button class="botao mini-bt" data-atgrava="${esc(id)}">Gravar</button></td></tr>`).join('')}</tbody></table></div>
      <p class="sub erro" id="atMsg"></p>
      <div class="linha-acoes esq"><button class="botao" id="atExp">Exportar (.json)</button><label class="botao">Importar…<input type="file" id="atImp" accept=".json" hidden></label><button class="botao" id="atPad">Voltar ao padrão</button></div>
      <div class="linha-acoes"><button class="botao primario" data-fechar>Fechar</button></div>`, (dlg) => {
      dlg.classList.add('largo');
      const busca = dlg.querySelector('#atBusca'); busca.oninput = () => { clearTimeout(this._atT); this._atT = setTimeout(() => { this.dialogoAtalhos(busca.value); const b = document.querySelector('#atBusca'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }, 250); };
      const salvar = (m2) => { gravarAtalhos(m2); app.atalhos = lerAtalhos(); montarMenus(app, this); };
      dlg.querySelectorAll('[data-attira]').forEach((b) => (b.onclick = () => { const m2 = { ...mapa }; delete m2[b.dataset.attira]; salvar(m2); this.dialogoAtalhos(filtro); }));
      dlg.querySelectorAll('[data-atgrava]').forEach((b) => (b.onclick = () => {
        b.textContent = 'Aperte…'; b.classList.add('gravando');
        const ouvir = (ev) => {
          ev.preventDefault(); ev.stopPropagation();
          const c = deEvento(ev); if (!c) return;
          window.removeEventListener('keydown', ouvir, true);
          if (c === 'escape') { this.dialogoAtalhos(filtro); return; }
          if (/^[0-9.,;-]$/.test(c)) { dlg.querySelector('#atMsg').textContent = 'Números e pontuação ficam para a caixa Medida'; b.textContent = 'Gravar'; return; }
          const antes = mapa[c], m2 = { ...mapa, [c]: b.dataset.atgrava };
          salvar(m2); this.dialogoAtalhos(filtro);
          if (antes && antes !== b.dataset.atgrava) app.aviso(`${rotuloTecla(c)} saiu de "${(cmds.find((x) => x[0] === antes) || [, antes])[1]}"`);
        };
        window.addEventListener('keydown', ouvir, true);
      }));
      dlg.querySelector('#atExp').onclick = () => app.baixar('bimvos_atalhos.json', JSON.stringify({ format: 'bimvos-atalhos', atalhos: lerAtalhos() }, null, 1), 'application/json');
      dlg.querySelector('#atImp').onchange = async (ev) => { try { const j = JSON.parse(await ev.target.files[0].text()); if (j.format !== 'bimvos-atalhos') throw new Error('arquivo de atalhos inválido'); salvar(j.atalhos); this.dialogoAtalhos(); app.aviso('Atalhos importados'); } catch (err) { app.aviso('Não importou: ' + err.message); } };
      dlg.querySelector('#atPad').onclick = () => { salvar(atalhosPadrao()); this.dialogoAtalhos(); };
    });
  }

  dialogoCatalogo() {
    const h = resumoCatalogo().map((g) => `<div class="grupo-tit">${esc(g.grupo.toUpperCase())}${g.ref ? ` <small>· ${esc(g.ref)}</small>` : ''}</div>
      <div class="cat-grade">${g.ferramentas.map((f) => `<div class="cat-item${f.pronta ? '' : ' em-breve'}">${icone(f.id)}<span>${esc(f.nome)}</span><em>${f.pronta ? (f.tecla || '✓') : esc(f.versao)}</em></div>`).join('')}</div>`).join('');
    this.abrirDialogo(`<h2>CATÁLOGO DE FERRAMENTAS</h2><p class="sub">Toda ferramenta tem o seu lugar na caixa. As que estão em cinza já têm grupo e versão marcados no roteiro.</p>${h}
      <div class="linha-acoes"><button class="botao primario" data-fechar>Fechar</button></div>`);
  }

  barra() {
    const f = this.app.ferramentas?.nomeAtual;
    const mostrar = this.app.selecao.size > 0 || FERR_EDICAO.has(f);
    $('#barraEdicao').classList.toggle('visivel', mostrar);
    void FERRAMENTAS; void ICONES;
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
        <label class="campo"><span>Cortes e fachadas</span><select id="fVet"><option value="1">Vetoriais (linhas, como CAD)</option><option value="0">Imagem com cores e materiais</option></select></label>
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
        this.app.exportarPDF({ vetorial: dlg.querySelector('#fVet').value === '1', formato: dlg.querySelector('#fFmt').value, escala: parseInt(dlg.querySelector('#fEsc').value, 10) || null, niveis: niveis.map((l) => l.id).filter((id) => ns.includes(id)), cortesIds: ss });
        dlg.close();
      };
    });
  }

  // DXF: escolhe as plantas e os cortes/fachadas; tudo vai num arquivo, lado a lado, em metros
  dialogoDXF() {
    const m = this.app.modelo, comAlgo = new Set(m.elementos.map((e) => e.level)), niveis = m.niveisOrdenados();
    this.abrirDialogo(`<h2>EXPORTAR DXF</h2><p class="sub">Para AutoCAD, BricsCAD, DraftSight, QCAD e LibreCAD (DXF R12, em metros). Cotas editáveis, mobiliário e componentes como blocos, poché e tramas em camadas próprias. Os cortes e fachadas saem em linhas, com as linhas ocultas removidas.</p>
      <div class="grupo"><div class="grupo-tit">PLANTAS</div>
      ${niveis.map((l) => `<label class="check"><input type="checkbox" data-k="n" value="${l.id}"${l.id === this.app.nivelAtualId || comAlgo.has(l.id) && l.id === niveis[0].id ? ' checked' : ''}> ${esc(l.name)}</label>`).join('')}</div>
      <div class="grupo"><div class="grupo-tit">CORTES E FACHADAS</div>
      ${this.app.secoes().map((s) => `<label class="check"><input type="checkbox" data-k="s" value="${s.id}"${s.kind === 'corte' ? ' checked' : ''}> ${esc(s.name)}</label>`).join('')}</div>
      <div class="linha-acoes"><button class="botao" data-fechar>Cancelar</button><button class="botao primario" id="xOk">Exportar DXF</button></div>`, (dlg) => {
      dlg.querySelector('#xOk').onclick = () => {
        const ns = [...dlg.querySelectorAll('.check input[data-k=n]:checked')].map((i) => i.value), ss = [...dlg.querySelectorAll('.check input[data-k=s]:checked')].map((i) => i.value);
        if (!ns.length && !ss.length) { this.app.aviso('Escolha ao menos uma planta ou um corte'); return; }
        this.app.exportarDXF({ niveis: niveis.map((l) => l.id).filter((id) => ns.includes(id)), cortesIds: ss });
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
    desenharInfobox(app);
    if (app.emPrancha) { this.inspetorFolha(); return; }
    const sel = [...app.selecao].map((id) => m.el(id)).filter(Boolean);
    const f = app.ferramentas?.nomeAtual;
    let h = '';
    const gSel = app.grupoDaSelecao();
    if (app.facesSel.length) h = app.painelFaces();
    else if (gSel) h = this.painelGrupo(gSel);
    else if (sel.length === 1) h = this.painelElemento(sel[0]);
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
      h = `<h2>Parede</h2><p class="sub">Método: ${({ simples: 'simples', cadeia: 'cadeia', ret: 'retângulo', retGir: 'retângulo girado', arco: 'arco' })[app.ferramentas.lista.parede.modoGeo] || 'cadeia'} · troque na barra de cima (A alterna o arco)</p>` +
        campoSel('Tipo', 'op_tipo', m.doc.wallTypes.map((t) => [t.id, `${t.name}`]), o.type) +
        campo('Altura', 'op_alt', o.height == null ? '' : fmt(o.height), 'até o nível de cima');
    } else if (f === 'laje') {
      const o = app.opcoesLaje;
      h = '<h2>Laje</h2><p class="sub">Contorno pelos cantos ou retângulo (R)</p>' + campoSel('Tipo', 'op_tipo', m.doc.slabTypes.map((t) => [t.id, t.name]), o.type) +
        campo('Topo (m)', 'op_off', fmt(o.offset), '0,00 = no nível');
    } else if (f === 'objeto') {
      const cats = [...new Set(m.doc.objectTypes.map((t) => t.cat))];
      h = '<h2>Biblioteca</h2><p class="sub">Escolha e passe perto de uma parede · R gira · F espelha</p><button class="botao primario bp-abrir" id="op_bibBvo">Biblioteca BIMVOS: objetos paramétricos… (Alt B)</button>' + cats.map((c) => `<div class="grupo-tit">${esc(c.toUpperCase())}</div><div class="biblioteca">` +
        m.doc.objectTypes.filter((t) => t.cat === c).map((t) => `<button class="item-bib${t.id === app.opcoesObjeto.type ? ' ativo' : ''}" data-obj="${t.id}"><span>${esc(t.name)}</span><small>${fmt(t.w)} × ${fmt(t.d)} × ${fmt(t.h)}</small></button>`).join('') + '</div>').join('');
    } else if (f === 'pilar') {
      h = '<h2>Pilar</h2><p class="sub">Clique para pôr · R gira 90° · do nível até o de cima</p>' + campoSel('Tipo', 'op_tipo', m.doc.columnTypes.map((t) => [t.id, t.name]), app.opcoesPilar.type) + '<button class="botao bp-abrir" id="op_bib">Biblioteca de perfis: aço, concreto, colunas clássicas…</button>';
    } else if (f === 'viga') {
      h = '<h2>Viga</h2><p class="sub">Em cadeia, de apoio em apoio · o topo fica no nível de cima</p>' + campoSel('Tipo', 'op_tipo', m.doc.beamTypes.map((t) => [t.id, t.name]), app.opcoesViga.type) +
        campo('Topo (m)', 'op_off', fmt(app.opcoesViga.offset || 0), '0 = no nível de cima') + '<button class="botao bp-abrir" id="op_bib">Biblioteca de perfis: W, I, U, Ue, tubos…</button>';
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
    } else if (FERR06[f]) {
      h = painelFerramenta06(app, f);
    } else if (f === 'abertura') {
      const t = app.ferramentas.lista.abertura;
      h = `<h2>Abertura</h2><p class="sub">${t.modo === 'parede' ? 'Vão sem esquadria na parede (passagem, shaft) · troque para Laje na barra de informações' : 'Furo na laje do nível: dois cantos opostos · o vão de escada atravessa a laje'}</p>` +
        (t.modo === 'parede' ? campoSel('Tipo', 'op_tipo', m.doc.openingTypes.filter((x) => x.kind === 'vao').map((x) => [x.id, x.name]), app.opcoesVao.type) : '');
    } else if (f === 'porta' || f === 'janela') {
      const kind = f === 'porta' ? 'door' : 'window', o = f === 'porta' ? app.opcoesPorta : app.opcoesJanela;
      h = `<h2>${f === 'porta' ? 'Porta' : 'Janela'}</h2><p class="sub">Passe sobre uma parede · F inverte o lado</p>` +
        campoSel('Tipo', 'op_tipo', m.doc.openingTypes.filter((t) => t.kind === kind).map((t) => [t.id, t.name]), o.type);
    }
    if (!h) h = '<p class="nada-sel">Nada selecionado.<br>Escolha uma ferramenta ou clique num elemento para ver as informações dele.</p>';
    if (sel.length === 1) h += htmlPropriedades(m, sel[0]);
    box.innerHTML = h;
    if (app.facesSel.length) { box.querySelectorAll('[data-face]').forEach((b) => (b.onclick = () => { const k = b.dataset.face, f0 = app.facesSel[0]; if (k === 'limpar') app.selecionarFace(null); else if (k === 'editar') { app.selecionarFace(null); app.editarParede(f0.id); } else app.ferramentas.usar('empurrar'); })); return; }
    if (h.startsWith('<p class="nada-sel"')) return;
    this.ligarInspetor(sel, f);
    if (sel.length === 1) ligarPropriedades(app, box, sel[0]);
    if (sel.length === 1 && sel[0].cls === 'object' && m.tipoObjeto(sel[0].type)?.bvo) this.ligarObjetoBvo(box, sel[0]);
  }

  // ---------- inspetor da prancha ----------
  inspetorFolha() {
    const app = this.app, m = app.modelo, box = $('#inspetor'), f = app.folha();
    if (!f) { box.innerHTML = '<p class="nada-sel">Nenhuma prancha aberta.</p>'; return; }
    const secs = app.secoes();
    const v = f.vistas.find((x) => x.id === app.vistaFolhaSel);
    const escOps = ESCALAS.map((e) => [String(e), `1:${e}`]);
    let h;
    if (v) {
      h = `<h2>${esc(nomeVista(m, v, secs))}</h2><p class="sub">Vista na prancha ${esc(f.numero)} · arraste para mover</p>` +
        (v.tipo === 'detalhe' ? campoSel('Escala', 'vEsc', ESCALAS_DETALHE.map((e) => [String(e), `1:${e}`]), String(v.escala)) : v.tipo !== 'quadro' ? campoSel('Escala', 'vEsc', escOps, String(v.escala)) : '') +
        (v.tipo === 'planta' ? (() => { const at = m.doc.atributos, r = { ...m.doc.project.repr, ...(v.repr || {}) }; return campoSel('Vista do modelo', 'vMvo', at.mvo.map((x) => [x.id, x.nome]), r.mvo) + campoSel('Sobreposição', 'vSobre', at.sobreposicoes.map((x) => [x.id, x.nome]), r.sobre) + campoSel('Canetas', 'vCan', at.canetas.map((x) => [x.id, x.nome]), r.canetas); })() : '') +
        leitura('Posição', `${fmt(v.x, 0)} ; ${fmt(v.y, 0)} mm`) +
        `<div class="linha-acoes">${v.tipo === 'planta' ? '<button class="botao" data-fa="abrirVista">Abrir a planta</button>' : v.tipo === 'corte' ? '<button class="botao" data-fa="abrirVista">Abrir o corte</button>' : v.tipo === 'detalhe' ? '<button class="botao" data-fa="abrirVista">Abrir o detalhe</button>' : ''}<button class="botao perigo" data-fa="tirarVista">Tirar da prancha</button></div>`;
    } else {
      const ops = [...m.niveisOrdenados().map((l) => [`planta|${l.id}`, `Planta ${l.name}`]), ...secs.map((s) => [`corte|${s.id}`, s.name]),
        ...(m.doc.detalhes || []).map((x) => [`detalhe|${x.id}`, `Detalhe ${x.numero} · ${x.nome}`]),
        ['quadro|areas', 'Quadro de áreas'], ['quadro|esquadrias', 'Quadro de esquadrias'], ['quadro|legal', 'Estatísticas do projeto']];
      h = `<h2>${esc(f.numero)} · ${esc(f.nome)}</h2><p class="sub">${f.vistas.length} vista${f.vistas.length === 1 ? '' : 's'} · o carimbo mostra "Indicada" quando as escalas são diferentes</p>` +
        campo('Número', 'fNum', f.numero) + campo('Nome', 'fNome', f.nome) + campoSel('Prancha-modelo', 'fMestre', (m.doc.masters || []).map((x) => [x.id, x.nome]), mestreDe(m, f)?.id || '') +
        '<div class="grupo"><div class="grupo-tit">PÔR UMA VISTA</div>' + campoSel('Vista', 'fAddV', ops, ops[0][0]) + campoSel('Escala', 'fAddE', escOps, '50') +
        '<div class="linha-acoes"><button class="botao primario" data-fa="addVista">Pôr na prancha</button></div></div>' +
        '<div class="linha-acoes"><button class="botao" data-fa="arrumar">Arrumar as vistas</button><button class="botao" data-fa="publicarFolha">PDF desta prancha</button></div>' +
        '<div class="linha-acoes"><button class="botao perigo" data-fa="apagarFolha">Apagar a prancha</button></div>';
    }
    box.innerHTML = h;
    const mudarF = (nome, fn) => m.operar(nome, (d) => fn(d.sheets.find((x) => x.id === f.id)));
    const ao = (id, fn) => { const x = box.querySelector('#' + id); if (x) x.onchange = () => fn(x.value); };
    ao('vEsc', (x) => mudarF('Escala da vista', (ff) => { ff.vistas.find((y) => y.id === v.id).escala = parseInt(x, 10); }));
    for (const [id, k, rot] of [['vMvo', 'mvo', 'Vista do modelo'], ['vSobre', 'sobre', 'Sobreposição'], ['vCan', 'canetas', 'Canetas']]) ao(id, (x) => mudarF(rot + ' da vista', (ff) => { const vv = ff.vistas.find((y) => y.id === v.id); vv.repr = { ...(vv.repr || {}), [k]: x }; }));
    ao('fNum', (x) => mudarF('Número da prancha', (ff) => { ff.numero = x.trim() || ff.numero; }));
    ao('fNome', (x) => mudarF('Nome da prancha', (ff) => { ff.nome = x.trim() || ff.nome; }));
    ao('fMestre', (x) => { const ms = (m.doc.masters || []).find((y) => y.id === x); if (ms) mudarF('Prancha-modelo', (ff) => { ff.mestre = ms.id; ff.formato = ms.formato; }); });
    box.querySelectorAll('[data-fa]').forEach((b) => (b.onclick = () => {
      const a = b.dataset.fa;
      if (a === 'tirarVista') { mudarF('Tirar vista', (ff) => { ff.vistas = ff.vistas.filter((y) => y.id !== v.id); }); app.vistaFolhaSel = null; this.inspetor(); }
      if (a === 'abrirVista') { if (v.tipo === 'planta') { app.nivelAtualId = v.ref; app.modo('planta'); } else if (v.tipo === 'detalhe') abrirEditorDetalhe(app, v.ref); else app.abrirCorte(v.ref); }
      if (a === 'addVista') {
        const [tipo, ref] = box.querySelector('#fAddV').value.split('|');
        let escala = tipo === 'quadro' ? 0 : tipo === 'detalhe' ? ((m.doc.detalhes || []).find((x) => x.id === ref)?.escala || 10) : parseInt(box.querySelector('#fAddE').value, 10);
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
    const h6 = painelElemento06(app, e);
    if (h6) return h6;
    const camadas = campoSel('Camada', 'camada', m.doc.layers.map((l) => [l.id, l.name]), e.layer || '');
    if (e.cls === 'wall') {
      const t = m.tipoParede(e.type);
      const area = g ? g.L * g.H - g.aberturas.reduce((s, a) => s + (a.s1 - a.s0) * (a.z1 - a.z0), 0) : 0;
      return `<h2>Parede</h2><p class="sub"><span class="etiqueta">IfcWall</span> ${e.id}</p>` +
        campoSel('Tipo', 'tipo', m.doc.wallTypes.map((x) => [x.id, x.name]), e.type) +
        campoSel('Nível', 'nivel', niveis, e.level) + camadas +
        campo('Comprimento', 'comp', g ? fmt(g.L) : '', '', !!Math.abs(e.bulge || 0)) +
        campo('Altura', 'alt', e.height == null ? '' : fmt(e.height), `${fmt(m.alturaParede(e))} (até o nível de cima)`) + campo('Base sobre o nível', 'zbase', fmt(e.base || 0), 'Mover na vertical (↑) também muda') +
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
      return `<h2>${{ door: 'Porta', window: 'Janela', vao: 'Vão' }[md.kind]}</h2><p class="sub"><span class="etiqueta">${{ door: 'IfcDoor', window: 'IfcWindow', vao: 'IfcOpeningElement' }[md.kind]}</span> ${e.id} · na ${e.wall}</p>` +
        campoSel('Tipo', 'tipo', m.doc.openingTypes.filter((x) => x.kind === t.kind).map((x) => [x.id, x.name]), e.type) +
        campo('Largura', 'larg', e.width == null ? '' : fmt(e.width), fmt(t.width) + ' (do tipo)') +
        campo('Altura', 'altA', e.height == null ? '' : fmt(e.height), fmt(t.height) + ' (do tipo)') +
        campo('Peitoril', 'peit', e.sill == null ? '' : fmt(e.sill), fmt(t.sill) + ' (do tipo)') +
        campo('Posição', 'pos', fmt(e.s), 'centro, desde a ponta') +
        (md.kind === 'door' ? campoSel('Abre para', 'flip', [['0', 'Um lado'], ['1', 'Outro lado']], e.flip ? '1' : '0') + campoSel('Mão', 'mao', [['esquerda', 'Esquerda'], ['direita', 'Direita']], e.hand) : md.kind === 'window' ? campoSel('Abre para', 'flip', [['0', 'Um lado'], ['1', 'Outro lado']], e.flip ? '1' : '0') : '') +
        (md.kind !== 'vao' ? campoSel('Operação', 'oper', [['', `Do tipo (${(OPERACOES[md.kind].find((x) => x[0] === operacaoDe(m, { type: e.type })) || OPERACOES[md.kind][0])[1].toLowerCase()})`], ...OPERACOES[md.kind]], e.operacao || '') +
          `<label class="campo"><span>Aberta</span><span class="abre-linha"><input type="range" id="abrir" min="0" max="100" value="${Math.round((e.aberta ?? 0) * 100)}"><b id="abrirTxt">${Math.round((e.aberta ?? 0) * 100)}%</b><button class="botao mini-bt" id="abrirAnim" title="Abrir e fechar">▶</button></span></label>` : '') +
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
        campo('Altura', 'alt', e.height == null ? '' : fmt(e.height), `${fmt(g ? g.H : 0)} (até o nível de cima)`) + campo('Base sobre o nível', 'zbase', fmt(e.base || 0)) + campo('Rotação (°)', 'rot', fmt(e.rot || 0, 1)) +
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
        campoSel('Forma da massa', 'fkind', [['extrusao', 'Extrusão'], ['transicao', 'Transição (afunila, torce, inclina)'], ['revolucao', 'Revolução (gira um perfil)']], e.kind || 'extrusao') +
        (e.kind === 'transicao' ? campo('Escala do topo', 'ftEsc', fmt(e.topo?.escala ?? 1), '1 = igual à base') + campo('Giro do topo (°)', 'ftGiro', fmt(e.topo?.giro || 0)) + campo('Deslocar o topo x ; y (m)', 'ftDesl', `${fmt(e.topo?.desl?.[0] || 0)} ; ${fmt(e.topo?.desl?.[1] || 0)}`) : '') +
        (e.kind === 'revolucao' ? campoSel('Perfil', 'frPerf', [['cupula', 'Cúpula'], ['cone', 'Cone'], ['torre', 'Torre com cúpula'], ['hiperboloide', 'Hiperboloide (torre de resfriamento)'], ['livre', 'Perfil digitado']], Array.isArray(e.perfil) ? 'livre' : e.perfilTipo || 'cupula') +
          (Array.isArray(e.perfil) || e.perfilTipo === 'livre' ? campo('Perfil r ; z (um por linha: | )', 'frLivre', (e.perfil || []).map((p) => `${fmt(p[0])};${fmt(p[1])}`).join(' | '), '6;0 | 6;8 | 3;12 | 0;14') : '') +
          '<p class="sub">O perfil gira em volta do centro da base; o raio padrão é o do contorno desenhado.</p>' : '') +
        `<label class="campo"><span>Cor</span><input type="color" id="fcor" value="${e.color || '#e6e4de'}"></label>` +
        '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' + leitura('Área da base', fmt(area) + ' m²') + leitura('Volume', fmt(g?.volume ?? area * Math.abs(e.h || 0), 3) + ' m³') + '</div>' +
        (() => { const pv = pavimentosDeMassa(m, e), r = resumoPavimentos(pv); return pv.length ? `<div class="grupo"><div class="grupo-tit">PAVIMENTOS DE MASSA (${pv.length})</div><table class="tabela"><thead><tr><th>Nível</th><th>Área</th><th>Pé</th><th>Volume</th></tr></thead><tbody>${pv.map((p) => `<tr><td>${esc(p.nome)}</td><td>${fmt(p.area)}</td><td>${fmt(p.altura)}</td><td>${fmt(p.volume, 1)}</td></tr>`).join('')}</tbody></table>` + leitura('Área bruta total', fmt(r.area) + ' m²') + leitura('Área de fachada', fmt(r.fachada) + ' m²') + '</div>' : '<p class="sub">Puxe a forma até cruzar os níveis para ter pavimentos de massa (área por andar, como no Revit).</p>'; })() +
        '<div class="grupo"><div class="grupo-tit">MODELAR PELA FACE (REVIT)</div>' +
        campoSel('Paredes do tipo', 'mfParede', m.doc.wallTypes.map((t) => [t.id, t.name]), app.opcoesParede.type) +
        campoSel('Lajes do tipo', 'mfLaje', m.doc.slabTypes.map((t) => [t.id, t.name]), m.doc.slabTypes[0].id) +
        '<div class="linha-acoes"><button class="botao" data-mf="paredes">Paredes pela face</button><button class="botao" data-mf="lajes">Lajes pelos pavimentos</button></div>' +
        '<div class="linha-acoes"><button class="botao" data-mf="cobertura">Cobertura pela face</button><button class="botao" data-mf="cortina">Pele de vidro pela face</button></div>' +
        '<div class="linha-acoes"><button class="botao primario" data-mf="tudo">Edifício pela massa</button></div></div>' +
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
    if (e.cls === 'object' && m.tipoObjeto(e.type)?.bvo) return this.painelObjetoBvo(e);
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

  // objeto BIMVOS (.bvo): os parâmetros da instância (como a janela de definições do objeto GDL)
  painelObjetoBvo(e) {
    const m = this.app.modelo, t = m.tipoObjeto(e.type), def = t.bvo, V = valoresObjeto(t, e), md = medidasObjeto(t, e);
    const niveis = m.doc.levels.map((l) => [l.id, l.name]), camadas = campoSel('Camada', 'camada', m.doc.layers.map((l) => [l.id, l.name]), e.layer);
    const cp = (p) => {
      const v = V[p.k], id = `bvP_${p.k}`, mudou = e.params && p.k in e.params;
      const rot = `${esc(p.nome || p.k)}${mudou ? ' •' : ''}`;
      if (p.tipo === 'bool') return campoSel(rot, id, [['0', 'Não'], ['1', 'Sim']], v ? '1' : '0');
      if (p.tipo === 'lista') return campoSel(rot, id, (p.opcoes || []).map((o) => [String(o), String(o)]), String(v));
      if (p.tipo === 'material') return campoSel(rot, id, m.doc.materials.map((x) => [x.id, x.name]), v);
      return campo(rot, id, fmt(v, p.tipo === 'int' ? 0 : 3));
    };
    const pr = propriedadesObjeto(def, V), ss = servicosObjeto(def, V);
    return `<h2>${esc(t.name)}</h2><p class="sub"><span class="etiqueta">${esc(t.ifc)}</span> ${e.id} · ${esc(t.cat)} · objeto BIMVOS</p>` +
      campoSel('Objeto', 'tipo', m.doc.objectTypes.filter((x) => x.cat === t.cat).map((x) => [x.id, x.name]), e.type) +
      campoSel('Nível', 'nivel', niveis, e.level) + camadas +
      campo('Rotação (°)', 'rot', fmt(e.rot || 0, 1)) + campo('Altura sobre o nível', 'zob', fmt(e.z || 0)) + campoSel('Espelhado', 'esp', [['0', 'Não'], ['1', 'Sim']], e.mirror ? '1' : '0') +
      `<div class="grupo"><div class="grupo-tit">PARÂMETROS</div>${(def.params || []).map(cp).join('')}<p class="sub">• = desta instância · ${leituraCurta(md)}</p>` +
      `<div class="linha-acoes"><button class="botao" data-bvo="padrao">Voltar ao padrão</button><button class="botao" data-bvo="todos">Aplicar a todos deste objeto</button></div></div>` +
      (Object.keys(pr).length ? `<div class="grupo"><div class="grupo-tit">PROPRIEDADES</div>${Object.entries(pr).map(([k, v]) => leitura(k, v == null ? '—' : fmt(v, 2))).join('')}</div>` : '') +
      (ss.length ? `<div class="grupo"><div class="grupo-tit">ORÇAMENTO</div>${ss.map((s) => leitura(s.servico, `${fmt(s.quantidade, 2)} ${s.unidade}`)).join('')}</div>` : '') +
      '<div class="linha-acoes"><button class="botao" data-bvo="roteiro">Editar o roteiro</button><button class="botao" data-bvo="biblioteca">Biblioteca</button></div>' +
      '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
  }
  ligarObjetoBvo(box, e) {
    const app = this.app, m = app.modelo, t = m.tipoObjeto(e.type), def = t.bvo;
    for (const p of def.params || []) {
      const x = box.querySelector(`#bvP_${p.k}`); if (!x) continue;
      x.onchange = () => {
        const v = p.tipo === 'material' || p.tipo === 'lista' ? x.value : p.tipo === 'bool' ? +x.value : parseNum(x.value);
        if (typeof v === 'number' && isNaN(v)) return;
        m.operar(`${p.nome || p.k}`, (d) => { const el = d.elements[e.id]; el.params = { ...(el.params || {}), [p.k]: v }; });
      };
    }
    box.querySelectorAll('[data-bvo]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.bvo;
      if (k === 'padrao') m.operar('Parâmetros: padrão', (d) => { delete d.elements[e.id].params; });
      else if (k === 'todos') { const ps = e.params || {}; m.operar('Parâmetros para todos', (d) => { const tt = d.objectTypes.find((x) => x.id === t.id); tt.valores = { ...(tt.valores || {}), ...ps }; for (const el of Object.values(d.elements)) if (el.cls === 'object' && el.type === t.id) delete el.params; }); }
      else if (k === 'roteiro') abrirEditor(this, def);
      else abrirBiblioteca(this, { fonte: 'projeto' });
    }));
  }

  painelGrupo(gid) {
    const m = this.app.modelo, g = m.doc.grupos[gid], ids = membros(m.doc, gid), d = m.doc;
    const porCls = {}; for (const id of ids) { const c = CLASSES[d.elements[id].cls]?.plural || d.elements[id].cls; porCls[c] = (porCls[c] || 0) + 1; }
    return `<h2>${g.tipo === 'componente' ? 'Componente' : 'Grupo'}</h2><p class="sub"><span class="etiqueta">${g.tipo === 'componente' ? 'definição ' + esc(g.def) : 'grupo'}</span> ${gid}</p>` +
      campo('Nome', 'grNome', g.nome) +
      '<div class="grupo"><div class="grupo-tit">CONTEÚDO</div>' + Object.entries(porCls).map(([k, n]) => leitura(k, String(n))).join('') + (g.def ? leitura('Instâncias', String(contarInstancias(d, g.def))) : '') + '</div>' +
      '<div class="linha-acoes"><button class="botao primario" data-gr="editar">Editar por dentro</button><button class="botao" data-gr="explodir">Explodir</button></div>' +
      (g.def ? '<div class="linha-acoes"><button class="botao" data-gr="instancia">Mais uma instância</button><button class="botao" data-gr="unico">Tornar único</button></div>' : '<div class="linha-acoes"><button class="botao" data-gr="componente">Virar componente</button></div>') +
      '<p class="sub">Mova, copie e gire o grupo como um elemento só. Duplo clique entra para editar; Esc sai.' + (g.def ? ' Editar uma instância muda todas ao sair.' : '') + '</p>' +
      '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
  }

  ligarInspetor(sel, f) {
    const app = this.app, m = app.modelo, box = $('#inspetor');
    const v = (id) => box.querySelector('#' + id);
    const num = (id) => { const x = v(id); return x && x.value.trim() !== '' ? parseNum(x.value) : null; };
    box.querySelectorAll('[data-obj]').forEach((b) => (b.onclick = () => { app.opcoesObjeto.type = b.dataset.obj; this.inspetor(); }));
    box.querySelectorAll('[data-modo-forma]').forEach((b) => (b.onclick = () => { const t = app.ferramentas.lista.forma; t.modo = b.dataset.modoForma; t.pts = []; t.dicaModo(); this.inspetor(); }));
    const gSel = app.grupoDaSelecao();
    if (gSel) {
      const nm = box.querySelector('#grNome'); if (nm) nm.onchange = () => m.operar('Nome do grupo', (d) => { d.grupos[gSel].nome = nm.value; if (d.grupos[gSel].def) d.definicoes[d.grupos[gSel].def].nome = nm.value; });
      box.querySelectorAll('[data-gr]').forEach((b) => (b.onclick = () => {
        const k = b.dataset.gr;
        if (k === 'editar') app.editarGrupo(gSel);
        if (k === 'explodir') app.explodirGrupo();
        if (k === 'unico') app.tornarUnicoGrupo();
        if (k === 'instancia') { const nid = m.operar('Nova instância', (d) => novaInstancia(m, d, gSel, [2, 0])); app.selecao = new Set(membros(m.doc, nid)); app.selecionar(null, true); }
        if (k === 'componente') { const nid = m.operar('Grupo em componente', (d) => grupoEmComponente(m, d, gSel)); app.selecao = new Set(membros(m.doc, nid)); app.selecionar(null, true); }
      }));
    }
    if (sel.length === 1 && sel[0].cls === 'mass') {
      const id = sel[0].id, vv = (k) => box.querySelector('#' + k);
      if (vv('fkind')) vv('fkind').onchange = () => m.operar('Forma da massa', (d) => { const e = d.elements[id]; e.kind = vv('fkind').value; if (e.kind === 'transicao') e.topo ||= { escala: 0.6, giro: 0, desl: [0, 0] }; if (e.kind === 'revolucao') e.perfilTipo ||= 'cupula'; if (Math.abs(e.h || 0) < 1e-3) e.h = 6; });
      const topo = (k, fn) => { if (vv(k)) vv(k).onchange = () => { const v = vv(k).value; m.operar('Topo da transição', (d) => { const e = d.elements[id]; e.topo ||= { escala: 1, giro: 0, desl: [0, 0] }; fn(e.topo, v); }); }; };
      topo('ftEsc', (t, v) => { const n = parseNum(v); if (n > 0) t.escala = n; });
      topo('ftGiro', (t, v) => { const n = parseNum(v); if (!isNaN(n)) t.giro = n; });
      topo('ftDesl', (t, v) => { const [x, y] = v.split(';').map(parseNum); if (!isNaN(x) && !isNaN(y)) t.desl = [x, y]; });
      if (vv('frPerf')) vv('frPerf').onchange = () => m.operar('Perfil da revolução', (d) => { const e = d.elements[id], k = vv('frPerf').value; if (k === 'livre') { e.perfil = perfilRevolucao(e).map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]); e.perfilTipo = 'livre'; } else { delete e.perfil; e.perfilTipo = k; } });
      if (vv('frLivre')) vv('frLivre').onchange = () => { const pf = vv('frLivre').value.split('|').map((s) => s.split(';').map(parseNum)).filter((p) => p.length === 2 && p.every(isFinite) && p[0] >= 0); if (pf.length >= 2) m.operar('Perfil da revolução', (d) => { const e = d.elements[id]; e.perfil = pf.sort((a2, b2) => a2[1] - b2[1]); e.h = Math.max(...pf.map((p) => p[1])); }); };
    }
    box.querySelectorAll('[data-mf]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.mf, id = sel[0].id, tp = box.querySelector('#mfParede')?.value, tl = box.querySelector('#mfLaje')?.value;
      if (!pavimentosDeMassa(m, m.el(id)).length) { app.aviso('A massa não cruza nenhum nível: puxe a altura primeiro'); return; }
      const ids = m.operar({ paredes: 'Paredes pela face', lajes: 'Lajes pelos pavimentos', cobertura: 'Cobertura pela face', cortina: 'Pele de vidro pela face', tudo: 'Edifício pela massa' }[k], (d) => {
        if (k === 'paredes') return paredesPelaFace(m, d, id, tp);
        if (k === 'lajes') return lajesPelosPavimentos(m, d, id, tl);
        if (k === 'cobertura') return coberturaPelaFace(m, d, id);
        if (k === 'cortina') return cortinaPelaFace(m, d, id, app.ladoMassa ?? null);
        const r = [...paredesPelaFace(m, d, id, tp), ...lajesPelosPavimentos(m, d, id, tl), ...coberturaPelaFace(m, d, id)];
        return r;
      });
      app.selecao = new Set(ids); app.selecionar(null, true);
      app.aviso(`${ids.length} elementos criados pela face da massa`);
    }));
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
    ligar06(app, box, sel, f);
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
      ao('zbase', () => mudar('Base sobre o nível', (el) => { const v = num('zbase') || 0; if (v) el.base = v; else delete el.base; }));
      ao('flecha', () => mudar('Curvatura', (el) => { el.bulge = num('flecha') || 0; }));
      ao('comp', () => { const L = num('comp'); if (L > 0) app.ferramentas.lista.selecionar.valor(String(L)); });
      ao('off', () => mudar('Topo da laje', (el) => { el.offset = num('off') || 0; }));
      ao('larg', () => mudar('Largura', (el) => { el.width = num('larg'); }));
      ao('altA', () => mudar('Altura', (el) => { el.height = num('altA'); }));
      ao('peit', () => mudar('Peitoril', (el) => { el.sill = num('peit'); }));
      ao('pos', () => mudar('Posição', (el) => { el.s = num('pos') ?? el.s; }));
      ao('flip', (x) => mudar('Lado da porta', (el) => { el.flip = x === '1'; }));
      ao('mao', (x) => mudar('Mão da porta', (el) => { el.hand = x; }));
      ao('oper', (x) => mudar('Operação da esquadria', (el) => { if (x) el.operacao = x; else delete el.operacao; }));
      { // abrir e fechar: arrastar mostra ao vivo (sem encher o Desfazer); soltar grava
        const r = $('#abrir'), tx = $('#abrirTxt'), el0 = sel[0];
        if (r && el0) {
          r.oninput = () => { tx.textContent = r.value + '%'; this.app.modelo.doc.elements[el0.id].aberta = r.value / 100; this.app.modeloMudou(); };
          r.onchange = () => { const v = r.value / 100; this.app.modelo.doc.elements[el0.id].aberta = el0.aberta; mudar('Abrir esquadria', (el) => { el.aberta = v; }); };
          $('#abrirAnim').onclick = () => this.app.animarAbertura([el0.id]);
        }
      }
    } else if (sel.length > 1) {
      ao('m_tipo', (x) => { if (x) m.operar('Tipo', (d) => sel.forEach((e) => { d.elements[e.id].type = x; })); });
      ao('m_camada', (x) => { if (x) m.operar('Camada', (d) => sel.forEach((e) => { if (e.cls !== 'opening') d.elements[e.id].layer = x; })); });
    } else {
      if (f === 'parede') { ao('op_tipo', (x) => { app.opcoesParede.type = x; }); ao('op_alt', () => { app.opcoesParede.height = num('op_alt'); }); }
      if (f === 'laje') { ao('op_tipo', (x) => { app.opcoesLaje.type = x; }); ao('op_off', () => { app.opcoesLaje.offset = num('op_off') || 0; }); }
      if (f === 'porta') ao('op_tipo', (x) => { app.opcoesPorta.type = x; });
      if (f === 'janela') ao('op_tipo', (x) => { app.opcoesJanela.type = x; });
      if (f === 'abertura') ao('op_tipo', (x) => { app.opcoesVao.type = x; });
      $('#op_bibBvo')?.addEventListener('click', () => abrirBiblioteca(this));
      if (f === 'pilar') { ao('op_tipo', (x) => { app.opcoesPilar.type = x; }); $('#op_bib')?.addEventListener('click', () => abrirBibliotecaPerfis(this, 'pilar')); }
      if (f === 'viga') { $('#op_bib')?.addEventListener('click', () => abrirBibliotecaPerfis(this, 'viga')); ao('op_tipo', (x) => { app.opcoesViga.type = x; }); ao('op_off', () => { app.opcoesViga.offset = num('op_off') || 0; }); }
      if (f === 'ambiente') { ao('op_nome', (x) => { app.opcoesAmbiente.nome = x.trim(); }); ao('op_cat', (x) => { app.opcoesAmbiente.cat = x; }); }
    }
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const campo = (rot, id, val, ph = '', soLeitura = false) => `<label class="campo"><span>${rot}</span><input id="${id}" value="${esc(val)}" placeholder="${esc(ph)}"${soLeitura ? ' disabled' : ''}></label>`;
const campoSel = (rot, id, ops, val) => `<label class="campo"><span>${rot}</span><select id="${id}">${val === '' ? '<option value="">(vários)</option>' : ''}${ops.map(([k, n]) => `<option value="${esc(k)}"${k === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
const leituraCurta = (md) => `${fmt(md.w)} × ${fmt(md.d)} × ${fmt(md.h)} m`;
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
  try { window.app = new App(); import('./ui/conectarIA.js').then((x) => x.iniciarIA(window.app)); }
  catch (err) { document.body.insertAdjacentHTML('beforeend', `<div class="vazio" style="top:50%"><h1>Não foi possível abrir.</h1><p>${esc(err.message)}</p></div>`); console.error(err); }
});
