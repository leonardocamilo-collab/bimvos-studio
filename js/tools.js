import { classificarFace, direcaoAlvo, empurrarFace, retanguloNaFace, cantosRelevo, quadroParede, quinaMaisPerto, chanfrar } from './edicaoParede.js';
// Ferramentas: selecionar (com alças), mover/copiar (com matriz), parede (reta e arco), laje, porta, janela,
// objeto da biblioteca, girar, espelhar, paralela, estender, aparar, dividir, eixo de trabalho, medir.
// Encaixes como no SketchUp: ponta, meio, na parede, cantos, eixos do eixo de trabalho; medida digitada (Enter).

import { v2, closestOnSegment, fmt, parseNum, intersectLines } from './math.js';
import { caminho, projetar, contornoPilar, area2d } from './geom.js';
import { detectarAmbiente } from './ambientes.js';
import { dentroPoligono } from './model.js';
import { pontoRef, resolverCota, desenhoCota, camCorte } from './vistas.js';
import { desenhoAnotacao } from './anotacoes.js';
import { Cobertura, Escada, GuardaCorpo, Cortina, Terreno, Plataforma, Subdivisao, Lote, varaMagica } from './ferramentasConstrucao.js';
import { CotaNivel, Texto, Etiqueta, CotaRaio, CotaAngulo, Camera } from './ferramentasDocumentacao.js';
import { VistaInterna, Claraboia, LinhaGuia, Escala, SuperficieNurbs, Nos, segmentosGuia, Grelha, SigaMe } from './ferramentasAuxiliares.js';
import { cruzamentosGrelha } from './grelha.js';
import { segmentosDoNivel, pontos3D, marcaDoEncaixe, COR_ENCAIXE, cursorSeta } from './encaixes.js';
import { segmentosNaTela, selecionarPorRetangulo, selecionarPorPoligono } from './selecaoArea.js';
import { faceNoPonto } from './faces.js';
import { ladoMaisPerto } from './massa.js';
import { copiar, moverElementos, moverVertical, girar, espelhar, paralela, estender, aparar, dividir, cortesNaParede, rotacao, reflexao } from './edicao.js';

const TOL_PX = 12;
export const COR = { prev: [0.1, 0.1, 0.12, 1], eixoX: [0.85, 0.2, 0.15, 1], eixoY: [0.15, 0.6, 0.2, 1], eixoZ: [0.12, 0.35, 0.9, 1], sel: [0.45, 0.68, 0.0, 1], guia: [0.4, 0.4, 0.45, 0.6] };

export class Ferramentas {
  constructor(app) {
    this.app = app;
    this.atual = null;
    this.lista = {
      selecionar: new Selecionar(app), mover: new Mover(app), parede: new Parede(app), laje: new Laje(app),
      porta: new Abertura(app, 'door'), janela: new Abertura(app, 'window'), abertura: new AberturaVao(app), medir: new Medir(app),
      objeto: new Objeto(app), girar: new Girar(app), espelhar: new Espelhar(app), paralela: new Paralela(app),
      estender: new Estender(app), aparar: new Aparar(app), dividir: new Dividir(app), eixos: new Eixos(app),
      forma: new Forma(app), empurrar: new Empurrar(app),
      pilar: new Pilar(app), viga: new Viga(app), ambiente: new Ambiente(app),
      corte: new Corte(app), cota: new Cota(app),
      elevacao: new Corte(app, 'fachada'), cotanivel: new CotaNivel(app), texto: new Texto(app), etiqueta: new Etiqueta(app), cotaraio: new CotaRaio(app), cotaangulo: new CotaAngulo(app), camera: new Camera(app),
      vistainterna: new VistaInterna(app), claraboia: new Claraboia(app), guia: new LinhaGuia(app), grelha: new Grelha(app), plataforma: new Plataforma(app), subdivisao: new Subdivisao(app), lote: new Lote(app), siga: new SigaMe(app), escala: new Escala(app), nurbs: new SuperficieNurbs(app), nos: new Nos(app),
      retFace: new RetanguloFace(app), chanfro: new ChanfroParede(app), detalhe: new NovoDetalhe(app),
      cobertura: new Cobertura(app), escada: new Escada(app), guarda: new GuardaCorpo(app), cortina: new Cortina(app), terreno: new Terreno(app),
    };
    this.lista.copiar = this.lista.mover; // copiar = mover com Ctrl
  }

  usar(nome) {
    if (nome === 'forma' && this.app.paredeEdicao) nome = 'retFace'; // dentro da parede, a Forma desenha na face
    if (this.atual) this.atual.desativar?.();
    this.nomeAtual = nome;
    this.atual = this.lista[nome];
    if (nome === 'copiar' || nome === 'mover') this.atual.copia = nome === 'copiar';
    this.atual.ativar?.();
    this.app.ui.ferramentaMudou(nome);
    this.app.pedirDesenho();
  }
}

// ---------- raio contra a malha de um elemento: ponto e normal da face mais perto ----------
export function acertarMalha(app, x, y, malha) {
  const R = app.renderer.raio(x, y), o = R.o, d = R.d, P = malha?.pos;
  if (!P) return null;
  let melhor = null;
  for (let i = 0; i < P.length; i += 9) {
    const e1 = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], e2 = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]];
    const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
    if (Math.abs(det) < 1e-12) continue;
    const id = 1 / det, tv = [o[0] - P[i], o[1] - P[i + 1], o[2] - P[i + 2]], u = (tv[0] * p[0] + tv[1] * p[1] + tv[2] * p[2]) * id;
    if (u < 0 || u > 1) continue;
    const q = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) * id;
    if (v < 0 || u + v > 1) continue;
    const tt = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * id;
    if (tt <= 1e-6 || (melhor && tt >= melhor.t)) continue;
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], ln = Math.hypot(...n) || 1;
    melhor = { t: tt, i, p: [o[0] + d[0] * tt, o[1] + d[1] * tt, o[2] + d[2] * tt], n: n.map((c) => c / ln) };
  }
  return melhor;
}

// a face do elemento sob o cursor (3D): o triângulo clicado e os coplanares ligados a ele
export function faceDoCursor(app, ev, id) {
  if (!id || app.renderer.modo !== '3d') return null;
  const g = app.geos.get(id), M = g?.toque || g?.solid, h = M && acertarMalha(app, ev.x, ev.y, M);
  const f = h && faceNoPonto(M, h);
  return f ? { ...f, id } : null;
}
// a Seta escolhe faces (como no SketchUp) dentro da parede ou do grupo em edição e num elemento já selecionado
function modoFace(app, id) {
  if (!id || app.renderer.modo !== '3d') return false;
  const el = app.modelo.el(id); if (!el || el.cls === 'opening') return false;
  if (app.paredeEdicao) return id === app.paredeEdicao;
  if (app.editando) return el.grupo === app.editando;
  // fora da edição: o primeiro clique pega o elemento; o segundo, no elemento já selecionado, pega a face
  return (app.selecao.size === 1 && app.selecao.has(id)) || app.facesSel.some((f) => f.id === id);
}

// ---------- retângulo na face da parede (dentro da edição da parede) ----------
class RetanguloFace {
  constructor(app) { this.app = app; }
  ativar() { this.ini = null; if (this.app.renderer.modo !== '3d') this.app.modo('3d'); this.app.dica('Retângulo na face: clique num canto sobre a face da parede e no canto oposto · digite largura;altura · depois U para puxar (saliência) ou empurrar (nicho)'); }
  desativar() { this.ini = null; this.app.temp([]); this.app.vcb('', ''); }
  ponto(ev) {
    const app = this.app, id = app.paredeEdicao || app.renderer.escolher(ev.x, ev.y), w = id && app.modelo.el(id);
    if (!w || w.cls !== 'wall' || Math.abs(w.bulge || 0) > 1e-6) return null;
    const g = app.geos.get(id), h = acertarMalha(app, ev.x, ev.y, g?.solid); if (!h) return null;
    const c = classificarFace(app.modelo, w, h.p, h.n);
    if (c.tipo !== 'lado') return null;
    const Q = quadroParede(app.modelo, w);
    return { id, w, lado: c.lado, ...this.encaixe(Q, w, c.s, c.z), Q };
  }
  mover(ev) {
    const p = this.ini ? this.pontoNaFace(ev) : this.ponto(ev);
    if (!p) { this.app.temp([]); return; }
    const ini = this.ini || p, v = (ini.lado === 'dir' ? -1 : 1) * (ini.Q.t / 2 + 0.004);
    const c = [ini.Q.mundo(ini.s, v, ini.z), ini.Q.mundo(p.s, v, ini.z), ini.Q.mundo(p.s, v, p.z), ini.Q.mundo(ini.s, v, p.z)];
    const segs = this.ini ? c.map((q, i) => [q, c[(i + 1) % 4]]) : [[ini.Q.mundo(p.s - 0.1, v, p.z), ini.Q.mundo(p.s + 0.1, v, p.z)], [ini.Q.mundo(p.s, v, p.z - 0.1), ini.Q.mundo(p.s, v, p.z + 0.1)]];
    this.app.temp([{ segs, cor: COR.sel }]);
    if (this.ini) this.app.vcb('Largura;Altura', `${fmt(Math.abs(p.s - ini.s))};${fmt(Math.abs(p.z - ini.z))}`);
    this.ult = p;
  }
  // com o primeiro canto posto, o segundo fica no plano daquela face (mesmo saindo da parede)
  pontoNaFace(ev) {
    const ini = this.ini, R = this.app.renderer.raio(ev.x, ev.y), N = [ini.Q.N[0], ini.Q.N[1], 0], v = (ini.lado === 'dir' ? -1 : 1) * ini.Q.t / 2;
    const P0 = ini.Q.mundo(0, v, 0), den = R.d[0] * N[0] + R.d[1] * N[1];
    if (Math.abs(den) < 1e-6) return null;
    const tt = ((P0[0] - R.o[0]) * N[0] + (P0[1] - R.o[1]) * N[1]) / den, p = [R.o[0] + R.d[0] * tt, R.o[1] + R.d[1] * tt, R.o[2] + R.d[2] * tt];
    const l = ini.Q.local(p);
    return { ...ini, ...this.encaixe(ini.Q, ini.w, l.s, l.z) };
  }
  // encaixa nas bordas da parede, nas dos vãos e nas dos relevos (5 cm), senão de centímetro em centímetro
  encaixe(Q, w, s, z) {
    const app = this.app, ss = [0, Q.L], zs = [0, Q.H];
    for (const r of w.relevos || []) { ss.push(r.s0, r.s1); zs.push(r.z0, r.z1); }
    for (const a of app.geos.get(w.id)?.aberturas || []) { ss.push(a.s0, a.s1); zs.push(a.z0, a.z1); }
    const pega = (v, lista) => { let b = null, d = 0.05; for (const x of lista) if (Math.abs(x - v) < d) { d = Math.abs(x - v); b = x; } return b ?? Math.round(v * 100) / 100; };
    return { s: Math.max(0, Math.min(Q.L, pega(s, ss))), z: Math.max(0, Math.min(Q.H, pega(z, zs))) };
  }
  baixar(ev) {
    if (!this.ini) { const p = this.ponto(ev); if (!p) { this.app.aviso('Clique na face lateral da parede'); return; } this.ini = p; if (!this.app.paredeEdicao) this.app.editarParede(p.id); return; }
    const p = this.pontoNaFace(ev) || this.ult; if (!p) return;
    this.criar(this.ini, p.s, p.z);
  }
  criar(ini, s1, z1) {
    const app = this.app;
    const rid = app.modelo.operar('Retângulo na face', (d) => retanguloNaFace(app.modelo, d, ini.id, ini.lado, ini.s, ini.z, s1, z1));
    this.ini = null; app.temp([]); app.vcb('', '');
    if (rid) app.aviso('Retângulo na face: agora U e clique dentro dele · puxe para fora (saliência) ou empurre para dentro (nicho)');
  }
  valor(txt) {
    if (!this.ini) return;
    const [a, b] = String(txt).split(/[;x×]/).map((v) => parseNum(v));
    if (!(a > 0) || !(b > 0)) return;
    const sx = (this.ult?.s ?? this.ini.s + 1) >= this.ini.s ? 1 : -1, sz = (this.ult?.z ?? this.ini.z + 1) >= this.ini.z ? 1 : -1;
    this.criar(this.ini, this.ini.s + sx * a, this.ini.z + sz * b);
  }
  tecla(e) { if (e.key === 'Escape' && this.ini) { this.ini = null; this.app.temp([]); return true; } return false; }
}

// ---------- detalhe: abre o diálogo de novo detalhe (a origem é a vista atual) ----------
class NovoDetalhe {
  constructor(app) { this.app = app; }
  ativar() { const app = this.app; setTimeout(() => { app.ferramentas.usar('selecionar'); import('./ui/editorDetalhe.js').then((x) => x.novoDetalheDialogo(app.ui)); }, 0); }
}

// ---------- chanfro da quina da parede (dentro da edição da parede) ----------
class ChanfroParede {
  constructor(app) { this.app = app; }
  ativar() { this.alvo = null; if (this.app.renderer.modo !== '3d') this.app.modo('3d'); this.app.dica('Chanfrar: clique perto de uma quina da ponta da parede e afaste o mouse ao longo dela · ou digite o tamanho (ex.: 0,05) · 0 tira o chanfro'); }
  desativar() { this.alvo = null; this.app.temp([]); this.app.vcb('', ''); }
  quina(ev) {
    const app = this.app, id = app.paredeEdicao || app.renderer.escolher(ev.x, ev.y), w = id && app.modelo.el(id);
    if (!w || w.cls !== 'wall' || Math.abs(w.bulge || 0) > 1e-6) return null;
    const h = acertarMalha(app, ev.x, ev.y, app.geos.get(id)?.solid); if (!h) return null;
    const q = quinaMaisPerto(app.modelo, w, h.p);
    return q && q.d < 0.6 ? { id, w, ...q, z: h.p[2] } : null;
  }
  linhaQuina(q, c = 0) {
    const Q = quadroParede(this.app.modelo, q.w), sg = q.lado === 'dir' ? -1 : 1, dir = q.ponta === 'a' ? 1 : -1;
    if (!c) return [[Q.mundo(q.s, q.v, 0), Q.mundo(q.s, q.v, Q.H)]];
    const p1 = (z) => Q.mundo(q.s, sg * (Q.t / 2 - c), z), p2 = (z) => Q.mundo(q.s + dir * c, q.v, z);
    return [[p1(0), p2(0)], [p1(Q.H), p2(Q.H)], [p1(0), p1(Q.H)], [p2(0), p2(Q.H)]];
  }
  mover(ev) {
    const app = this.app;
    if (!this.alvo) { const q = this.quina(ev); this.q = q; app.temp(q ? [{ segs: this.linhaQuina(q), cor: COR.sel }] : []); return; }
    const a = this.alvo, Q = quadroParede(app.modelo, a.w), p = app.renderer.noPlano(ev.x, ev.y, a.z);
    if (!p) return;
    const l = Q.local(p), c = Math.max(0, Math.round(Math.abs(l.s - a.s) * 100) / 100);
    this.c = c; app.temp([{ segs: this.linhaQuina(a, c), cor: COR.prev }]); app.vcb('Chanfro', fmt(c));
  }
  baixar(ev) {
    if (!this.alvo) { const q = this.quina(ev); if (!q) { this.app.aviso('Clique perto de uma quina da ponta da parede'); return; } this.alvo = q; this.c = 0; if (!this.app.paredeEdicao) this.app.editarParede(q.id); return; }
    this.aplicar(this.c || 0);
  }
  aplicar(c) {
    const app = this.app, a = this.alvo; this.alvo = null; app.temp([]); app.vcb('', '');
    let r = 0; app.modelo.operar('Chanfrar quina', (d) => { r = chanfrar(app.modelo, d, a.id, a.ponta, a.lado, c); });
    app.aviso(r ? `Chanfro de ${fmt(r * 100, 1)} cm na quina` : 'Quina sem chanfro');
  }
  valor(txt) { const v = parseNum(txt); if (isNaN(v)) return; if (!this.alvo && this.q) this.alvo = this.q; if (this.alvo) this.aplicar(Math.abs(v)); }
  tecla(e) { if (e.key === 'Escape' && this.alvo) { this.alvo = null; this.app.temp([]); return true; } return false; }
}

// ---------- encaixes ----------
// cor da linha elástica pelo eixo (vermelho X, verde Y, azul Z), como no SketchUp
export const corEixo = (e) => (e?.eixo === 'x' ? COR.eixoX : e?.eixo === 'y' ? COR.eixoY : e?.eixo === 'z' ? COR.eixoZ : COR.prev);
const NOME_EIXO = { x: 'No eixo vermelho (X)', y: 'No eixo verde (Y)', z: 'No eixo azul (Z)' };

export function encaixar(app, x, y, base = null, opcoes = {}) {
  const r = app.renderer;
  const z = opcoes.z ?? (base && base.length > 2 ? base[2] : null) ?? app.nivelAtual().elevation + (app.alturaDesenho || 0); // desenhar sobre uma face: o plano é o da face
  const trava = app.travaEixo, ucsT = app.modelo.doc.workAxes || { angle: 0, origin: [0, 0] };
  // eixo azul (Z): o ponto da vertical que passa pela base mais perto do raio do mouse (só nas ferramentas que sobem e descem)
  if (base && opcoes.vertical && r.modo === '3d') {
    const R = r.raio(x, y), zb = base.length > 2 ? base[2] : z, o = R.o, d = R.d;
    // reta vertical (bx, by, zb + t) × raio (o + s d): mínimos quadrados
    const w0 = [o[0] - base[0], o[1] - base[1], o[2] - zb], b = d[2], dd = d[0] * w0[0] + d[1] * w0[1] + d[2] * w0[2], den = 1 - b * b;
    if (den > 1e-6) {
      const tz = (w0[2] - b * dd) / den, s = (b * w0[2] - dd) / den, q = [o[0] + d[0] * s, o[1] + d[1] * s];
      const tq = r.naTela([base[0], base[1], zb + tz]), dpx = tq ? Math.hypot(tq[0] - x, tq[1] - y) : 1e9, tb = r.naTela([base[0], base[1], zb]);
      const longe = tb ? Math.hypot(tb[0] - x, tb[1] - y) > 18 : true;
      void q;
      if (trava === 'z' || (!trava && dpx < 9 && longe && app.ajudas.eixos !== false)) {
        const zz = Math.round((zb + tz) * 100) / 100;
        return { p: [base[0], base[1]], z: zz, tipo: 'eixo', rotulo: NOME_EIXO.z, eixo: 'z', base, dz: zz - zb };
      }
    }
  }
  const p3 = r.noPlano(x, y, z);
  if (!p3) return null;
  let p = [p3[0], p3[1]];
  // eixo travado (setas): projeta o ponto na reta do eixo que passa pela base
  if (base && (trava === 'x' || trava === 'y')) {
    const a0 = ((ucsT.angle || 0) * Math.PI) / 180 + (trava === 'y' ? Math.PI / 2 : 0), u = [Math.cos(a0), Math.sin(a0)];
    const k = v2.dot(v2.sub(p, base), u), q = v2.add(base, v2.mul(u, Math.round(k * 100) / 100));
    return { p: q, z, tipo: 'eixo', rotulo: NOME_EIXO[trava] + ' · travado', eixo: trava, base, travado: true };
  }
  const tela = (q, zz = z) => r.naTela([q[0], q[1], zz]);
  const dpx = (q, zz = z) => { const t = tela(q, zz); return Math.hypot(t[0] - x, t[1] - y); };
  const zNivel = app.nivelAtual().elevation;
  let melhor = null;
  const prop = (q, tipo, rotulo, prio, ref = null) => {
    // no 3D, os pontos do modelo (com nome) ficam na cota do nível, mesmo desenhando noutro plano
    const zz = ref && r.modo === '3d' && Math.abs(z - zNivel) > 1e-6 ? zNivel : null, d = dpx(q, zz ?? z);
    if (d < TOL_PX && (!melhor || prio > melhor.prio || (prio === melhor.prio && d < melhor.d))) melhor = { p: q, tipo, rotulo, d, prio, ref, z3: zz ?? undefined };
  };
  const aj = app.ajudas || {};
  const nivel = app.nivelAtualId;
  const propOrig = prop;
  const prop2 = (q, tipo, rotulo, prio, ref) => { if (tipo === 'meio' ? aj.meio !== false : tipo === 'intersecao' ? aj.intersecao !== false : tipo === 'perp' ? aj.perp !== false : tipo === 'centro' ? aj.centro !== false : aj.pontos !== false) propOrig(q, tipo, rotulo, prio, ref); };
  const paredes = app.modelo.paredes(nivel).filter((w) => !(opcoes.ignorar || []).includes(w.id) && app.modelo.visivel(w));
  for (const w of paredes) {
    prop2(w.a, 'ponta', 'Ponta da parede', 3, `${w.id}:a`);
    prop2(w.b, 'ponta', 'Ponta da parede', 3, `${w.id}:b`);
    const cm = caminho(w);
    prop2(cm.P(cm.L / 2), 'meio', 'Meio da parede', 2, `${w.id}:m`);
  }
  for (const s of app.modelo.elementos.filter((e) => e.cls === 'slab' && e.level === nivel && app.modelo.visivel(e))) s.pts.forEach((q, i) => prop2(q, 'ponta', 'Canto da laje', 3, `${s.id}:v${i}`));
  for (const o of app.modelo.elementos.filter((e) => e.cls === 'object' && e.level === nivel && app.modelo.visivel(e) && !(opcoes.ignorar || []).includes(e.id))) {
    const g = app.geos.get(o.id);
    if (g && g.pegada) g.pegada.forEach((q) => prop2(q, 'ponta', 'Canto do objeto', 2));
  }
  for (const f of app.modelo.elementos.filter((e) => e.cls === 'mass' && e.level === nivel && app.modelo.visivel(e))) f.pts.forEach((q, i) => prop2(q, 'ponta', 'Canto da forma', 3, `${f.id}:v${i}`));
  for (const c of app.modelo.elementos.filter((e) => e.cls === 'column' && e.level === nivel && app.modelo.visivel(e) && !(opcoes.ignorar || []).includes(e.id))) prop2(c.p, 'centro', 'Centro do pilar', 3, `${c.id}:p`);
  for (const b of app.modelo.elementos.filter((e) => e.cls === 'beam' && e.level === nivel && app.modelo.visivel(e))) { prop2(b.a, 'ponta', 'Ponta da viga', 3, `${b.id}:a`); prop2(b.b, 'ponta', 'Ponta da viga', 3, `${b.id}:b`); }
  for (const o of app.modelo.elementos.filter((e) => e.cls === 'opening')) {
    const w = app.modelo.el(o.wall);
    if (!w || w.level !== nivel || !app.modelo.visivel(w)) continue;
    for (const k of ['s0', 's1']) { const q = pontoRef(app.modelo, { id: o.id, k }); if (q) prop2(q, 'ponta', 'Borda do vão', 2); }
  }
  for (const x of app.modelo.elementos.filter((e) => ['roof', 'railing', 'terrain'].includes(e.cls) && e.level === nivel && app.modelo.visivel(e))) x.pts.forEach((q) => prop2(q, 'ponta', 'Canto', 2));
  for (const x of app.modelo.elementos.filter((e) => e.cls === 'curtain' && e.level === nivel && app.modelo.visivel(e))) { prop2(x.a, 'ponta', 'Ponta da cortina', 3); prop2(x.b, 'ponta', 'Ponta da cortina', 3); }
  for (const x of app.modelo.elementos.filter((e) => e.cls === 'stair' && e.level === nivel && app.modelo.visivel(e))) prop2(x.a, 'ponta', 'Pé da escada', 2);
  // grelha: cruzamentos dos eixos (vale em todos os níveis)
  for (const gr of app.modelo.elementos.filter((e) => e.cls === 'grid' && app.modelo.visivel(e))) for (const c of cruzamentosGrelha(gr)) prop2(c.p, 'ponta', `Eixo ${c.nome}`, 3);
  // linhas guia: cruzamentos entre guias e com os eixos das paredes
  const guias = app.modelo.elementos.filter((e) => e.cls === 'guia' && e.level === nivel && app.modelo.visivel(e));
  for (let i = 0; i < guias.length; i++) {
    const g = guias[i], ug = v2.sub(g.b, g.a);
    for (let j = i + 1; j < guias.length; j++) { const h = guias[j], q = intersectLines(g.a, ug, h.a, v2.sub(h.b, h.a)); if (q) prop2(q, 'ponta', 'Cruzamento de guias', 3); }
    for (const w of paredes) {
      const uw = v2.sub(w.b, w.a), q = intersectLines(g.a, ug, w.a, uw);
      if (q) { const s = v2.dot(v2.sub(q, w.a), uw) / v2.dot(uw, uw); if (s >= -1e-6 && s <= 1 + 1e-6) prop2(q, 'ponta', 'Guia × parede', 3); }
    }
  }
  const ucs = app.modelo.doc.workAxes || { origin: [0, 0], angle: 0 };
  prop2(ucs.origin, 'ponta', 'Origem do eixo', 2);
  if (opcoes.extra) opcoes.extra.forEach((q) => prop2(q, 'ponta', 'Ponto', 3));
  // pontos especiais (0.15): cantos das faces, interseções, centros, meio de toda aresta, perpendicular ao ponto base
  const ign = new Set(opcoes.ignorar || []), S = segmentosDoNivel(app.modelo, app.geos, nivel);
  for (const c of S.cantos) prop2(c.p, 'ponta', c.nome, 3);
  for (const c of S.inter) prop2(c.p, 'intersecao', 'Interseção', 3);
  for (const c of S.centros) prop2(c.p, 'centro', c.nome, 2);
  for (const s of S.segs) {
    if (ign.has(s.id)) continue;
    if (!s.arco && !s.eixo) prop2(v2.lerp(s.a, s.b, 0.5), 'meio', `Meio da ${s.nome}`, 2);
    if (base && !s.arco) { const ab = v2.sub(s.b, s.a), l2 = v2.dot(ab, ab), tt = l2 > 1e-9 ? v2.dot(v2.sub(base, s.a), ab) / l2 : -1; if (tt > 0.002 && tt < 0.998 && v2.dist(base, v2.add(s.a, v2.mul(ab, tt))) > 0.02) prop2(v2.add(s.a, v2.mul(ab, tt)), 'perp', `Perpendicular à ${s.nome}`, 2); }
  }
  // no 3D: vértices e meio das arestas das malhas, no ar (topo da parede, quina da laje, cumeeira), só os que se veem
  if (r.modo === '3d' && aj.pontos !== false && !opcoes.semAr) {
    const P3 = pontos3D(app.modelo, app.geos), { VP } = r.matrizes(), W = r.W, H = r.H, cands = [];
    const tela3 = (v) => { const w = VP[3] * v[0] + VP[7] * v[1] + VP[11] * v[2] + VP[15]; if (w <= 1e-6) return null; return [((VP[0] * v[0] + VP[4] * v[1] + VP[8] * v[2] + VP[12]) / w + 1) / 2 * W, (1 - (VP[1] * v[0] + VP[5] * v[1] + VP[9] * v[2] + VP[13]) / w) / 2 * H]; };
    for (const [lista, tipo, prio] of [[P3.v, 'vertice', 3], [aj.meio !== false ? P3.m : [], 'meio', 2]]) for (const v of lista) { const s = tela3(v); if (!s) continue; const d = Math.hypot(s[0] - x, s[1] - y); if (d < TOL_PX) cands.push({ v, d, tipo, prio }); }
    cands.sort((a, b) => b.prio - a.prio || a.d - b.d);
    if (cands.length && (!melhor || cands[0].prio > melhor.prio || (cands[0].prio === melhor.prio && cands[0].d < melhor.d - 2))) {
      const R = r.raio(x, y), id = r.escolher(x, y), malha = id && app.geos.get(id)?.solid, hit = malha && acertarMalha(app, x, y, malha);
      for (const c of cands.slice(0, 4)) {
        const tv = (c.v[0] - R.o[0]) * R.d[0] + (c.v[1] - R.o[1]) * R.d[1] + (c.v[2] - R.o[2]) * R.d[2];
        if (hit && tv > hit.t + 0.25) continue; // atrás da face que o mouse vê
        melhor = { p: [c.v[0], c.v[1]], z3: c.v[2], tipo: c.tipo, rotulo: c.tipo === 'vertice' ? 'Vértice' : 'Meio da aresta', d: c.d, prio: c.prio }; break;
      }
    }
  }
  if (!melhor && aj.naParede !== false) {
    for (const w of paredes) {
      const pr = projetar(w, p);
      const d = dpx(pr.ponto);
      if (d < TOL_PX * 0.8 && (!melhor || d < melhor.d)) melhor = { p: pr.ponto, tipo: 'naParede', rotulo: 'Na parede', d, prio: 1, parede: w.id };
    }
  }
  if (!melhor && aj.naParede !== false) {
    for (const s of S.segs) {
      if (s.nome === 'eixo da parede' || ign.has(s.id)) continue;
      const q = closestOnSegment(p, s.a, s.b).p, d = dpx(q);
      if (d < TOL_PX * 0.7 && (!melhor || d < melhor.d)) melhor = { p: q, tipo: 'aresta', rotulo: `Na ${s.nome}`, d, prio: 1 };
    }
  }
  if (!melhor && aj.naParede !== false) {
    for (const g of guias) {
      const u = v2.norm(v2.sub(g.b, g.a)), q = v2.add(g.a, v2.mul(u, v2.dot(v2.sub(p, g.a), u))), d = dpx(q);
      if (d < TOL_PX * 0.8 && (!melhor || d < melhor.d)) melhor = { p: q, tipo: 'naParede', rotulo: 'Na guia', d, prio: 1 };
    }
    for (const gr of app.modelo.elementos.filter((e) => e.cls === 'grid' && app.modelo.visivel(e))) for (const ax of gr.eixos) {
      const u = v2.norm(v2.sub(ax.b, ax.a)), q = v2.add(ax.a, v2.mul(u, v2.dot(v2.sub(p, ax.a), u))), d = dpx(q);
      if (d < TOL_PX * 0.8 && (!melhor || d < melhor.d)) melhor = { p: q, tipo: 'naParede', rotulo: `No eixo ${ax.nome}`, d, prio: 1 };
    }
  }
  let eixo = null;
  if (melhor) p = melhor.p;
  else if (base && aj.eixos !== false) {
    // trava nos eixos quando quase alinhado (ou com Shift na direção travada)
    const dv = v2.sub(p, base), L = v2.len(dv);
    if (L > 1e-6) {
      const ang = Math.atan2(dv[1], dv[0]);
      const a0 = (ucs.angle || 0) * Math.PI / 180;
      const cands = [[a0, 'x'], [a0 + Math.PI / 2, 'y'], [a0 + Math.PI, 'x'], [a0 - Math.PI / 2, 'y']];
      for (const [a, nome] of cands) {
        let da = Math.abs(ang - a) % (2 * Math.PI); da = Math.min(da, 2 * Math.PI - da);
        if (da < 0.06) { eixo = nome; p = v2.add(base, v2.mul([Math.cos(a), Math.sin(a)], L)); break; }
      }
      // perto de alinhar com a ponta de outra parede (guia)
      if (!eixo && aj.guias !== false) {
        for (const w of paredes) for (const q of [w.a, w.b]) {
          if (Math.abs(q[0] - p[0]) < 4 * r.cam2.escala * 3 && dpx([q[0], p[1]]) < 8) { p = [q[0], p[1]]; melhor = { p, tipo: 'guia', rotulo: 'Alinhado', guia: q, prio: 0 }; break; }
        }
      }
    }
  }
  if (!melhor && !eixo && aj.passo !== false) { // 1 cm no eixo de trabalho
    const a0 = (ucs.angle || 0) * Math.PI / 180, c = Math.cos(a0), sn = Math.sin(a0), o = ucs.origin;
    const lx = (p[0] - o[0]) * c + (p[1] - o[1]) * sn, ly = -(p[0] - o[0]) * sn + (p[1] - o[1]) * c;
    const rx = Math.round(lx * 100) / 100, ry = Math.round(ly * 100) / 100;
    p = [o[0] + rx * c - ry * sn, o[1] + rx * sn + ry * c];
  }
  return { p, z: melhor?.z3 ?? z, tipo: melhor?.tipo || (eixo ? 'eixo' : 'livre'), rotulo: melhor?.rotulo || (eixo ? NOME_EIXO[eixo] : ''), eixo, base, parede: melhor?.parede, guia: melhor?.guia, ref: melhor?.ref || null, noAr: melhor?.z3 != null };
}

export const L3 = (p, z) => [p[0], p[1], z + 0.01];
function cruz(p, z, k) { return [[L3([p[0] - k, p[1]], z), L3([p[0] + k, p[1]], z)], [L3([p[0], p[1] - k], z), L3([p[0], p[1] + k], z)]]; }
function tamanhoCruz(app) { return app.renderer.modo === 'planta' ? app.renderer.cam2.escala * 6 : app.renderer.cam.dist * 0.008; }
export function marcarEncaixe(app, e) {
  const segs = [];
  if (!e) return segs;
  app.ultimoEncaixe = e;
  const k = tamanhoCruz(app);
  segs.push({ segs: COR_ENCAIXE[e.tipo] ? marcaDoEncaixe(e.tipo, e.p, e.z, k * 0.75) : cruz(e.p, e.z, k), cor: COR_ENCAIXE[e.tipo] || [0.2, 0.2, 0.22, 0.8] });
  if (e.guia) segs.push({ segs: [[L3(e.guia, e.z), L3(e.p, e.z)]], cor: COR.guia });
  // eixo inferido ou travado: a reta inteira, fininha, na cor do eixo
  if (e.eixo && e.base) {
    const c = corEixo(e), cl = [c[0], c[1], c[2], e.travado || app.travaEixo ? 0.75 : 0.35], b = e.base, zb = b.length > 2 ? b[2] : e.z;
    if (e.eixo === 'z') segs.push({ segs: [[[b[0], b[1], zb - 30], [b[0], b[1], zb + 30]]], cor: cl });
    else { const a0 = (((app.modelo.doc.workAxes?.angle) || 0) * Math.PI) / 180 + (e.eixo === 'y' ? Math.PI / 2 : 0), u = [Math.cos(a0) * 60, Math.sin(a0) * 60]; segs.push({ segs: [[L3([b[0] - u[0], b[1] - u[1]], e.z), L3([b[0] + u[0], b[1] + u[1]], e.z)]], cor: cl }); }
  }
  return segs;
}

// ---------- selecionar (com alças nas pontas das paredes) ----------
class Selecionar {
  constructor(app) { this.app = app; this.alca = null; }
  ativar() { this.laco = null; this.caixa = null; this.dicaSel(); }
  dicaSel() { this.app.dica(this.metodoSel === 'poligono' ? 'Polígono: clique os cantos do laço · Enter ou duplo clique fecha · seleciona o que fica dentro · Esc cancela' : 'Clique para selecionar · Shift soma · arraste no vazio: para a direita pega o que fica dentro, para a esquerda o que toca · Delete apaga'); }
  metodo(k) { this.metodoSel = k; this.laco = null; this.caixa = null; this.desenharArea(); this.dicaSel(); this.app.ui?.ferramentaMudou?.('selecionar'); }
  desativar() { this.laco = null; this.caixa = null; this.desenharArea(); this.app.definirFaceHover(null); }
  // retângulo ou laço desenhado sobre a vista
  desenharArea(cursor = null) {
    let s = document.querySelector('#selArea');
    if ((!this.caixa || this.caixa.pendente) && !this.laco) { if (s) s.remove(); return; }
    const cv = this.app.canvas.getBoundingClientRect();
    if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'selArea'; document.body.appendChild(s); }
    Object.assign(s.style, { position: 'fixed', left: cv.left + 'px', top: cv.top + 'px', width: cv.width + 'px', height: cv.height + 'px', pointerEvents: 'none', zIndex: 18 });
    if (this.caixa) {
      const c = this.caixa, x = Math.min(c.x0, c.x1), y = Math.min(c.y0, c.y1), janela = c.x1 >= c.x0;
      s.innerHTML = `<rect x="${x}" y="${y}" width="${Math.abs(c.x1 - c.x0)}" height="${Math.abs(c.y1 - c.y0)}" fill="${janela ? 'rgba(10,132,255,.10)' : 'rgba(52,199,89,.10)'}" stroke="${janela ? '#0a84ff' : '#2a9a3a'}" stroke-width="1.2"${janela ? '' : ' stroke-dasharray="6 4"'}/>`;
    } else {
      const P = cursor ? [...this.laco, cursor] : this.laco;
      s.innerHTML = `<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="rgba(10,132,255,.10)" stroke="#0a84ff" stroke-width="1.2" stroke-dasharray="5 3"/>${this.laco.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#0a84ff"/>`).join('')}`;
    }
  }
  aplicarArea(ids, somar, rotulo) {
    const app = this.app;
    if (!somar) app.selecao = new Set();
    for (const id of ids) app.selecao.add(id);
    app.expandirGrupos(); app.selecionar(null, true); this.mostrarAlcas();
    app.aviso(`${rotulo}: ${ids.length} elemento${ids.length === 1 ? '' : 's'}`);
  }
  alcas() {
    const sel = [...this.app.selecao].map((id) => this.app.modelo.el(id)).filter((e) => e && e.cls === 'wall');
    if (sel.length !== 1) return [];
    const w = sel[0];
    const out = [{ w, k: 'a', p: w.a }, { w, k: 'b', p: w.b }];
    if (Math.abs(w.bulge || 0) > 1e-4 || true) out.push({ w, k: 'flecha', p: caminho(w).P(caminho(w).L / 2) });
    return out;
  }
  mover(ev) {
    const app = this.app;
    if (this.caixa) { const c = this.caixa; c.x1 = ev.x; c.y1 = ev.y; if (c.pendente) { if (Math.hypot(c.x1 - c.x0, c.y1 - c.y0) < 6) return; c.pendente = false; } this.desenharArea(); app.canvas.style.cursor = 'crosshair'; return; }
    if (this.laco) { this.desenharArea([ev.x, ev.y]); app.canvas.style.cursor = 'crosshair'; return; }
    if (this.arrasto) {
      const e = encaixar(app, ev.x, ev.y, null, { ignorar: [this.arrasto.w.id] });
      if (!e) return;
      this.arrasto.atual = e;
      const w = this.arrasto.w;
      const z = app.nivelAtual().elevation;
      const prev = [];
      if (this.arrasto.k === 'flecha') {
        const a = w.a, b = w.b, n = v2.perp(v2.norm(v2.sub(b, a)));
        const h = v2.dot(v2.sub(e.p, v2.lerp(a, b, 0.5)), n);
        app.vcb('Flecha', fmt(h));
        prev.push({ segs: arcoSegs(a, b, h, z), cor: COR.sel });
      } else {
        const fixo = this.arrasto.k === 'a' ? w.b : w.a;
        prev.push({ segs: [[L3(fixo, z), L3(e.p, z)]], cor: COR.sel });
        app.vcb('Comprimento', fmt(v2.dist(fixo, e.p)));
      }
      app.temp(prev.concat(marcarEncaixe(app, e)), e);
      return;
    }
    const al = this.alcas().find((h) => { const t = app.renderer.naTela([h.p[0], h.p[1], app.nivelAtual().elevation]); return Math.hypot(t[0] - ev.x, t[1] - ev.y) < 10; });
    this.alca = al || null;
    let sob = null;
    if (!al) { sob = app.renderer.escolher(ev.x, ev.y); const mf = modoFace(app, sob); app.hover(mf && (app.paredeEdicao || app.editando) ? null : sob); app.definirFaceHover(mf ? faceDoCursor(app, ev, sob) : null); }
    if (!app.arrastoAlca) app.canvas.style.cursor = al ? 'grab' : cursorSeta(!!sob); // seta com ✓ sobre um elemento (ArchiCAD)
    this.mostrarAlcas();
  }
  mostrarAlcas() {
    const app = this.app, z = app.nivelAtual().elevation, k = tamanhoCruz(app) * 0.7;
    const segs = [];
    for (const h of this.alcas()) {
      const q = h.p;
      segs.push([L3([q[0] - k, q[1] - k], z), L3([q[0] + k, q[1] - k], z)], [L3([q[0] + k, q[1] - k], z), L3([q[0] + k, q[1] + k], z)],
        [L3([q[0] + k, q[1] + k], z), L3([q[0] - k, q[1] + k], z)], [L3([q[0] - k, q[1] + k], z), L3([q[0] - k, q[1] - k], z)]);
    }
    app.temp(segs.length ? [{ segs, cor: COR.sel }] : []);
  }
  // cotas e linhas de corte (não estão na malha): pela distância na tela
  linhaPerto(ev) {
    const app = this.app;
    if (app.renderer.modo === 'corte' && app.vistaAtual) { // rótulos e textos desenhados no corte
      let m2 = null;
      for (const e of app.modelo.elementos) {
        if (e.cls !== 'anot' || e.vista !== app.vistaAtual.id || !app.modelo.visivel(e)) continue;
        const da = desenhoAnotacao(app.modelo, app.geos, e), ts = [...da.segs, ...da.textos.map((tx) => [tx.p, [tx.p[0] + Math.cos(tx.ang) * 0.6, tx.p[1] + Math.sin(tx.ang) * 0.6]])];
        for (const [a, b] of ts) { const ta = app.renderer.naTela(app.corteP3(a)), tb = app.renderer.naTela(app.corteP3(b)); if (!ta || !tb) continue; const d = closestOnSegment([ev.x, ev.y], [ta[0], ta[1]], [tb[0], tb[1]]).d; if (d < 7 && (!m2 || d < m2.d)) m2 = { id: e.id, d }; }
      }
      return m2?.id || null;
    }
    if (app.renderer.modo !== 'planta') return null;
    const z = app.nivelAtual().elevation;
    let melhor = null;
    const testa = (id, a, b) => {
      const ta = app.renderer.naTela([a[0], a[1], z]), tb = app.renderer.naTela([b[0], b[1], z]);
      const d = closestOnSegment([ev.x, ev.y], [ta[0], ta[1]], [tb[0], tb[1]]).d;
      if (d < 7 && (!melhor || d < melhor.d)) melhor = { id, d };
    };
    for (const e of app.modelo.elementos) {
      if (!app.modelo.visivel(e) || app.modelo.travado(e)) continue;
      if (e.cls === 'section' && e.kind !== 'interna') testa(e.id, e.a, e.b);
      if (e.cls === 'guia' && e.level === app.nivelAtualId) { const [[p, q]] = segmentosGuia(e, false); testa(e.id, p, q); }
      if (e.cls === 'grid') for (const ax of e.eixos) testa(e.id, ax.a, ax.b);
      if (e.cls === 'anot' && e.level === app.nivelAtualId && !e.vista) { const da = desenhoAnotacao(app.modelo, app.geos, e); for (const [p, q] of da.segs) testa(e.id, p, q); for (const tx of da.textos) testa(e.id, tx.p, [tx.p[0] + Math.cos(tx.ang) * 0.6, tx.p[1] + Math.sin(tx.ang) * 0.6]); }
      if (e.cls === 'dim' && e.level === app.nivelAtualId) { const [pa, pb] = resolverCota(app.modelo, e), dc = desenhoCota(pa, pb, e.off); if (dc) { for (const [p, q] of dc.segs) testa(e.id, p, q); const L = 0.35; testa(e.id, [dc.texto[0] - Math.cos(dc.ang) * L, dc.texto[1] - Math.sin(dc.ang) * L], [dc.texto[0] + Math.cos(dc.ang) * L, dc.texto[1] + Math.sin(dc.ang) * L]); } } // a linha, as linhas de chamada e o texto
    }
    return melhor?.id || null;
  }
  baixar(ev) {
    if (this.metodoSel === 'poligono') { (this.laco ||= []).push([ev.x, ev.y]); this.somarLaco = ev.shiftKey || this.somarLaco; this.desenharArea(); return false; }
    if (this.alca) { this.arrasto = { ...this.alca }; return true; }
    const linha = this.linhaPerto(ev);
    if (linha) { this.app.ultimoClique = null; this.app.selecionar(linha, ev.shiftKey); this.mostrarAlcas(); return false; }
    const id = this.app.renderer.escolher(ev.x, ev.y);
    // faces (SketchUp): na parede/grupo em edição, nas formas e no elemento já selecionado, o clique pega a face
    if (modoFace(this.app, id) && !(ev.shiftKey && !this.app.facesSel.length)) {
      const f = faceDoCursor(this.app, ev, id);
      if (f) { this.app.selecionarFace(f, ev.shiftKey); return false; }
    }
    if (this.app.facesSel.length) this.app.selecionarFace(null);
    // como no ArchiCAD: arrastar desenha o retângulo de seleção mesmo começando sobre um elemento (a laje cobre a planta);
    // um clique sem arrastar seleciona o elemento
    this.caixa = { x0: ev.x, y0: ev.y, x1: ev.x, y1: ev.y, somar: ev.shiftKey, pendente: true, antes: new Set(this.app.selecao) };
    this.app.selecionar(id, ev.shiftKey);
    this.mostrarAlcas();
    return false;
  }
  fecharLaco() {
    const L = this.laco; this.laco = null; this.desenharArea();
    if (!L || L.length < 3) return;
    this.aplicarArea(selecionarPorPoligono(segmentosNaTela(this.app), L), this.somarLaco, 'Polígono'); this.somarLaco = false;
  }
  soltar() {
    if (this.caixa) {
      const c = this.caixa; this.caixa = null; this.desenharArea(); this.app.canvas.style.cursor = '';
      if (c.pendente || Math.hypot(c.x1 - c.x0, c.y1 - c.y0) < 6) return; // foi um clique
      this.app.selecao = c.somar ? c.antes : new Set();
      const r = selecionarPorRetangulo(segmentosNaTela(this.app), c.x0, c.y0, c.x1, c.y1);
      this.aplicarArea(r.ids, c.somar, r.janela ? 'Janela (inteiro dentro)' : 'Cruzada (o que toca)');
      return;
    }
    const ar = this.arrasto;
    this.arrasto = null;
    if (!ar || !ar.atual) return;
    const app = this.app, p = ar.atual.p;
    app.modelo.operar(ar.k === 'flecha' ? 'Curvar parede' : 'Mover ponta da parede', (d) => {
      const w = d.elements[ar.w.id];
      if (ar.k === 'flecha') {
        const n = v2.perp(v2.norm(v2.sub(w.b, w.a)));
        const h = v2.dot(v2.sub(p, v2.lerp(w.a, w.b, 0.5)), n);
        w.bulge = Math.abs(h) < 0.02 ? 0 : Math.round(h * 1000) / 1000;
        return;
      }
      const antigo = w[ar.k];
      // as paredes ligadas nesta ponta vão junto
      for (const o of Object.values(d.elements)) {
        if (o.cls !== 'wall' || o.level !== w.level) continue;
        for (const k of ['a', 'b']) if (v2.dist(o[k], antigo) < 0.002) o[k] = [p[0], p[1]];
      }
    });
    app.vcb('', '');
  }
  tecla(e) {
    if (this.laco && (e.key === 'Enter')) { this.fecharLaco(); return true; }
    if (this.laco && e.key === 'Escape') { this.laco = null; this.desenharArea(); return true; }
    if (this.laco && e.key === 'Backspace') { this.laco.pop(); this.desenharArea(); return true; }
    if (e.key === 'Escape' && this.app.facesSel.length) { this.app.selecionarFace(null); return true; }
    if (e.key === 'Delete' || e.key === 'Backspace') { this.app.apagarSelecao(); return true; }
    return false;
  }
  valor(txt) {
    // comprimento da parede selecionada (mantém a ponta a)
    const sel = [...this.app.selecao].map((id) => this.app.modelo.el(id)).filter((e) => e && e.cls === 'wall');
    const v = parseNum(txt);
    if (sel.length !== 1 || !(v > 0)) return;
    this.app.modelo.operar('Comprimento da parede', (d) => {
      const w = d.elements[sel[0].id];
      const dir = v2.norm(v2.sub(w.b, w.a)), antigo = w.b;
      const novo = v2.add(w.a, v2.mul(dir, v));
      for (const o of Object.values(d.elements)) if (o.cls === 'wall' && o.level === w.level) for (const k of ['a', 'b']) if (v2.dist(o[k], antigo) < 0.002) o[k] = novo;
    });
  }
}

function arcoSegs(a, b, h, z) {
  const cm = caminho({ a, b, bulge: h });
  const n = Math.max(2, Math.ceil(cm.L / 0.1));
  const out = [];
  for (let i = 0; i < n; i++) out.push([L3(cm.P(cm.L * i / n), z), L3(cm.P(cm.L * (i + 1) / n), z)]);
  return out;
}

// ---------- mover ----------
class Mover {
  constructor(app) { this.app = app; this.base = null; this.copia = false; }
  ativar() { this.base = null; this.dica(); }
  dica() {
    this.app.dica(!this.app.selecao.size ? 'Selecione o que vai mover e use M (ou C para copiar)'
      : this.copia ? 'Copiar: ponto base e destino · depois digite x3 para uma matriz de 3 · Ctrl volta a mover'
        : 'Mover: ponto base e destino · digite a distância · Ctrl copia');
  }
  desativar() { this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.base, { vertical: true });
    if (!e) return;
    this.ultimo = e;
    const segs = marcarEncaixe(this.app, e);
    if (this.base) {
      const zb = this.base[2];
      if (e.eixo === 'z') { // subir ou descer: a linha azul e a seleção na nova altura
        segs.push({ segs: [[[this.base[0], this.base[1], zb], [this.base[0], this.base[1], e.z]]], cor: COR.eixoZ });
        segs.push({ segs: contornosSelecao(this.app, (p) => p).map(([a, b]) => [[a[0], a[1], a[2] + e.dz], [b[0], b[1], b[2] + e.dz]]), cor: COR.sel });
        this.app.vcb('Altura', fmt(e.dz));
      } else {
        segs.push({ segs: [[L3(this.base, e.z), L3(e.p, e.z)]], cor: corEixo(e) });
        const dv = v2.sub(e.p, this.base);
        segs.push({ segs: contornosSelecao(this.app, (p) => v2.add(p, dv)), cor: COR.sel });
        this.app.vcb('Distância', fmt(v2.dist(this.base, e.p)));
      }
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.base, { vertical: true });
    if (!e || !this.app.selecao.size) return;
    if (!this.base) { this.base = [e.p[0], e.p[1], e.z]; this.ultimaCopia = null; return; }
    if (e.eixo === 'z') { this.aplicar([0, 0], e.dz); return; }
    this.aplicar(v2.sub(e.p, this.base));
  }
  aplicar(dv, dz = 0) {
    const app = this.app, m = app.modelo;
    const ids = [...app.selecao];
    if (dz) { // no eixo azul: sobe ou desce o que tem altura própria
      let n = 0;
      if (this.copia) {
        const novos = m.operar('Copiar para cima', (d) => { const out = copiar(m, d, ids, (p) => p); n = moverVertical(d, out, dz); return out; });
        app.selecao = new Set(novos); app.selecionar(null, true);
      } else m.operar('Mover na vertical', (d) => { n = moverVertical(d, ids, dz); });
      app.aviso(n ? `${n} elemento${n > 1 ? 's' : ''} ${dz > 0 ? 'subiu' : 'desceu'} ${fmt(Math.abs(dz))} m` : 'Paredes, pilares e ambientes ficam no nível: troque o nível deles para subir');
      this.base = null; this.app.vcb('', ''); return;
    }
    if (this.copia) {
      const novos = m.operar('Copiar', (d) => copiar(m, d, ids, (p) => v2.add(p, dv)));
      this.ultimaCopia = { ids, dv };
      app.selecao = new Set(novos); app.selecionar(null, true);
    } else m.operar('Mover', (d) => moverElementos(d, ids, dv));
    this.base = null;
    this.app.vcb('', '');
  }
  valor(txt) {
    // matriz depois de copiar: "x3" ou "*3" (mais cópias na mesma distância) e "/3" (divide a distância)
    const mt = /^\s*([x*\/])\s*(\d+)\s*$/i.exec(txt);
    if (mt && this.ultimaCopia) {
      const n = parseInt(mt[2], 10), { ids, dv } = this.ultimaCopia, m = this.app.modelo;
      if (n < 2) return;
      m.undo();
      const passo = mt[1] === '/' ? v2.mul(dv, 1 / n) : dv;
      const novos = m.operar('Matriz', (d) => { const out = []; for (let i = 1; i <= n - (mt[1] === '/' ? 0 : 0); i++) out.push(...copiar(m, d, ids, (p) => v2.add(p, v2.mul(passo, i)))); return out; });
      this.app.aviso(`Matriz: ${n} cópias`);
      this.app.selecao = new Set(novos); this.app.selecionar(null, true);
      this.ultimaCopia = null;
      return;
    }
    const v = parseNum(txt);
    if (!this.base || !this.ultimo || !(v > 0)) return;
    if (this.ultimo.eixo === 'z') { this.aplicar([0, 0], (this.ultimo.dz < 0 ? -1 : 1) * v); return; }
    const dir = v2.norm(v2.sub(this.ultimo.p, this.base));
    this.aplicar(v2.mul(dir, v));
  }
  tecla(e) {
    if (e.key === 'Escape') { this.base = null; this.app.temp([]); return true; }
    if (e.key === 'Control' || e.key === 'Meta') { this.copia = !this.copia; this.dica(); this.app.ui.ferramentaMudou(this.copia ? 'copiar' : 'mover'); return true; }
    return false;
  }
}

// contornos da seleção (para a prévia de mover, girar, espelhar), transformados por f
function contornosSelecao(app, f) {
  const z = app.nivelAtual().elevation, segs = [];
  for (const id of app.selecao) {
    const el = app.modelo.el(id), g = app.geos.get(id);
    if (!el) continue;
    let pol = null;
    if (el.cls === 'wall' && g) pol = g.contorno;
    else if (el.cls === 'slab') pol = el.pts;
    else if (el.cls === 'object' && g) pol = g.pegada;
    if (!pol) continue;
    const q = pol.map(f);
    for (let i = 0; i < q.length; i++) segs.push([L3(q[i], z), L3(q[(i + 1) % q.length], z)]);
  }
  return segs;
}

// parede mais próxima do cursor (só no nível atual e nas camadas visíveis e destravadas)
function paredePerto(app, ev, soRetas = false) {
  const z = app.nivelAtual().elevation;
  const r = app.renderer.noPlano(ev.x, ev.y, z);
  if (!r) return null;
  const p = [r[0], r[1]];
  let melhor = null;
  const tolM = (app.renderer.modo === 'planta' ? app.renderer.cam2.escala : app.renderer.cam.dist * 0.0015) * 14;
  for (const w of app.modelo.paredes(app.nivelAtualId)) {
    if (!app.modelo.visivel(w) || app.modelo.travado(w)) continue;
    if (soRetas && Math.abs(w.bulge || 0) > 1e-6) continue;
    const pr = projetar(w, p);
    const tol = Math.max(app.modelo.tipoParede(w.type).thickness, tolM);
    if (pr.d < tol && (!melhor || pr.d < melhor.pr.d)) melhor = { w, pr, p };
  }
  return melhor;
}

// ---------- girar (Q) ----------
class Girar {
  constructor(app) { this.app = app; }
  ativar() { this.c = null; this.ref = null; this.app.dica(this.app.selecao.size ? 'Girar: clique no centro, depois na direção de partida e na final · digite o ângulo · Ctrl copia' : 'Selecione o que vai girar e use Q'); }
  desativar() { this.app.temp([]); this.app.vcb('', ''); }
  angulo(p) {
    let a = Math.atan2(p[1] - this.c[1], p[0] - this.c[0]) - Math.atan2(this.ref[1] - this.c[1], this.ref[0] - this.c[0]);
    let g = ((a * 180) / Math.PI + 540) % 360 - 180;
    const q = Math.round(g / 15) * 15; if (Math.abs(g - q) < 2) g = q; // trava a cada 15°, como o transferidor do SketchUp
    return g;
  }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.c);
    if (!e) return;
    this.ultimo = e;
    const z = e.z, segs = marcarEncaixe(this.app, e);
    if (this.c) segs.push({ segs: [[L3(this.c, z), L3(this.ref || e.p, z)]], cor: COR.guia });
    if (this.c && this.ref) {
      const g = this.angulo(e.p);
      segs.push({ segs: [[L3(this.c, z), L3(e.p, z)]], cor: COR.prev }, { segs: contornosSelecao(this.app, rotacao(this.c, (g * Math.PI) / 180)), cor: COR.sel });
      this.app.vcb('Ângulo', fmt(g, 1));
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    if (!this.app.selecao.size) return;
    const e = encaixar(this.app, ev.x, ev.y, this.c);
    if (!e) return;
    if (!this.c) { this.c = e.p; return; }
    if (!this.ref) { if (v2.dist(e.p, this.c) > 1e-3) this.ref = e.p; return; }
    this.aplicar(this.angulo(e.p));
  }
  aplicar(g) {
    const m = this.app.modelo, ids = [...this.app.selecao], c = this.c, a = (g * Math.PI) / 180;
    if (this.copia) { const n = m.operar('Copiar girando', (d) => copiar(m, d, ids, rotacao(c, a), a)); this.app.selecao = new Set(n); this.app.selecionar(null, true); }
    else m.operar('Girar', (d) => girar(d, ids, c, a));
    this.ativar();
    this.app.temp([]);
  }
  valor(txt) { const g = parseNum(txt); if (this.c && !isNaN(g)) { if (!this.ref) this.ref = v2.add(this.c, [1, 0]); this.aplicar(g); } }
  tecla(e) {
    if (e.key === 'Escape') { this.ativar(); this.app.temp([]); return true; }
    if (e.key === 'Control' || e.key === 'Meta') { this.copia = !this.copia; this.app.aviso(this.copia ? 'Girar uma cópia' : 'Girar o original'); return true; }
    return false;
  }
}

// ---------- espelhar (K) ----------
class Espelhar {
  constructor(app) { this.app = app; this.manter = false; }
  ativar() { this.a = null; this.app.dica(this.app.selecao.size ? 'Espelhar: clique em dois pontos do eixo de simetria · Ctrl mantém o original' : 'Selecione o que vai espelhar e use K'); }
  desativar() { this.app.temp([]); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    const segs = marcarEncaixe(this.app, e);
    if (this.a && v2.dist(this.a, e.p) > 1e-3) {
      const u = v2.norm(v2.sub(e.p, this.a)), k = 50;
      segs.push({ segs: [[L3(v2.sub(this.a, v2.mul(u, k)), e.z), L3(v2.add(this.a, v2.mul(u, k)), e.z)]], cor: COR.guia },
        { segs: contornosSelecao(this.app, reflexao(this.a, e.p)), cor: COR.sel });
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    if (!this.app.selecao.size) return;
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    if (!this.a) { this.a = e.p; return; }
    if (v2.dist(this.a, e.p) < 1e-3) return;
    const m = this.app.modelo, ids = [...this.app.selecao], a = this.a;
    const r = m.operar('Espelhar', (d) => espelhar(m, d, ids, a, e.p, this.manter));
    if (this.manter) { this.app.selecao = new Set(r); this.app.selecionar(null, true); }
    this.ativar(); this.app.temp([]);
  }
  tecla(e) {
    if (e.key === 'Escape') { this.ativar(); this.app.temp([]); return true; }
    if (e.key === 'Control' || e.key === 'Meta') { this.manter = !this.manter; this.app.aviso(this.manter ? 'Espelhar mantendo o original' : 'Espelhar o original'); return true; }
    return false;
  }
}

// ---------- paralela (F): copia a parede a uma distância ----------
class Paralela {
  constructor(app) { this.app = app; }
  ativar() { this.w = null; this.app.dica('Paralela: passe sobre uma parede e clique do lado em que a nova vai ficar · digite a distância'); }
  desativar() { this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const pp = paredePerto(this.app, ev) || (this.w && { w: this.w, p: this.app.renderer.noPlano(ev.x, ev.y, this.app.nivelAtual().elevation) });
    if (!pp || !pp.p) { this.app.temp([]); return; }
    const w = pp.w, z = this.app.nivelAtual().elevation;
    const p = [pp.p[0], pp.p[1]];
    const pr = projetar(w, p);
    this.w = w;
    this.lado = pr.lado >= 0 ? 1 : -1;
    this.dist = Math.max(0.01, Math.round(pr.d * 100) / 100);
    const cm = caminho(w), segs = [];
    const off = (s, k) => v2.add(cm.P(s), v2.mul(v2.perp(cm.T(s)), k));
    const n = Math.max(2, Math.ceil(cm.L / 0.2));
    for (let i = 0; i < n; i++) segs.push([L3(off((cm.L * i) / n, this.lado * this.dist), z), L3(off((cm.L * (i + 1)) / n, this.lado * this.dist), z)]);
    this.app.temp([{ segs, cor: COR.sel }]);
    this.app.vcb('Distância', fmt(this.dist));
  }
  baixar() { if (this.w) this.criar(this.dist); }
  criar(dist) {
    const m = this.app.modelo, id = this.w.id, k = this.lado * dist;
    m.operar('Paralela', (d) => paralela(m, d, id, k));
  }
  valor(txt) { const v = parseNum(txt); if (this.w && v > 0) this.criar(v); }
}

// ---------- estender (E): leva a ponta da parede até a próxima parede ----------
class Estender {
  constructor(app) { this.app = app; }
  ativar() { this.app.dica('Estender: clique perto da ponta que vai até a próxima parede'); }
  desativar() { this.app.temp([]); }
  mover(ev) {
    const pp = paredePerto(this.app, ev, true);
    this.alvo = null;
    if (!pp) { this.app.temp([]); return; }
    const ponta = pp.pr.s < caminho(pp.w).L / 2 ? 'a' : 'b';
    const copia = JSON.parse(JSON.stringify(this.app.modelo.doc));
    if (!estender(copia, pp.w.id, ponta)) { this.app.temp([]); this.app.dica('Estender: nenhuma parede à frente desta ponta'); return; }
    this.alvo = { id: pp.w.id, ponta };
    const z = this.app.nivelAtual().elevation, nw = copia.elements[pp.w.id];
    this.app.temp([{ segs: [[L3(pp.w[ponta], z), L3(nw[ponta], z)]], cor: COR.sel }]);
    this.app.dica('Estender: clique para levar a ponta até a parede');
  }
  baixar() { const a = this.alvo; if (a) this.app.modelo.operar('Estender', (d) => estender(d, a.id, a.ponta)); this.app.temp([]); }
}

// ---------- aparar (X): apaga o trecho entre cruzamentos ----------
class Aparar {
  constructor(app) { this.app = app; }
  ativar() { this.app.dica('Aparar: clique no trecho da parede que sai (entre os cruzamentos)'); }
  desativar() { this.app.temp([]); }
  mover(ev) {
    const pp = paredePerto(this.app, ev, true);
    this.alvo = null;
    if (!pp) { this.app.temp([]); return; }
    const w = pp.w, L = v2.dist(w.a, w.b), cs = cortesNaParede(this.app.modelo.doc, w);
    if (!cs.length) { this.app.temp([]); return; }
    let lo = 0, hi = L;
    for (const s of cs) { if (s <= pp.pr.s) lo = s; else { hi = s; break; } }
    this.alvo = { id: w.id, s: pp.pr.s };
    const z = this.app.nivelAtual().elevation, u = v2.norm(v2.sub(w.b, w.a));
    this.app.temp([{ segs: [[L3(v2.add(w.a, v2.mul(u, lo)), z), L3(v2.add(w.a, v2.mul(u, hi)), z)]], cor: [0.9, 0.25, 0.2, 1] }]);
  }
  baixar() { const a = this.alvo; if (!a) return; const m = this.app.modelo; m.operar('Aparar', (d) => aparar(m, d, a.id, a.s)); this.app.temp([]); }
}

// ---------- dividir (B): parte a parede em duas ----------
class Dividir {
  constructor(app) { this.app = app; }
  ativar() { this.app.dica('Dividir: clique no ponto da parede onde ela se parte · digite a distância desde a ponta'); }
  desativar() { this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const pp = paredePerto(this.app, ev, true);
    this.alvo = null;
    if (!pp) { this.app.temp([]); return; }
    const w = pp.w, L = v2.dist(w.a, w.b);
    let s = Math.round(pp.pr.s * 100) / 100;
    if (Math.abs(s - L / 2) < L * 0.04) s = L / 2;
    this.alvo = { id: w.id, s };
    const z = this.app.nivelAtual().elevation, u = v2.norm(v2.sub(w.b, w.a)), n = v2.perp(u), c = v2.add(w.a, v2.mul(u, s)), t = this.app.modelo.tipoParede(w.type).thickness;
    this.app.temp([{ segs: [[L3(v2.add(c, v2.mul(n, t)), z), L3(v2.sub(c, v2.mul(n, t)), z)]], cor: [0.9, 0.25, 0.2, 1] }]);
    this.app.vcb('Da ponta', fmt(s));
  }
  baixar() { const a = this.alvo; if (!a) return; const m = this.app.modelo; m.operar('Dividir', (d) => dividir(m, d, a.id, a.s)); }
  valor(txt) { const v = parseNum(txt); const a = this.alvo; if (a && v > 0) { const m = this.app.modelo; m.operar('Dividir', (d) => dividir(m, d, a.id, v)); } }
}

// ---------- eixo de trabalho (Y): origem e direção do x ----------
class Eixos {
  constructor(app) { this.app = app; }
  ativar() { this.o = null; this.app.dica('Eixo de trabalho: clique na nova origem e depois na direção do eixo vermelho · Esc mantém'); }
  desativar() { this.app.temp([]); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.o);
    if (!e) return;
    const segs = marcarEncaixe(this.app, e);
    if (this.o) {
      const u = v2.norm(v2.sub(e.p, this.o)), k = 3;
      if (u[0] || u[1]) segs.push({ segs: [[L3(this.o, e.z), L3(v2.add(this.o, v2.mul(u, k)), e.z)]], cor: COR.eixoX }, { segs: [[L3(this.o, e.z), L3(v2.add(this.o, v2.mul(v2.perp(u), k)), e.z)]], cor: COR.eixoY });
      const g = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
      this.app.vcb('Ângulo', fmt(g, 1));
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.o);
    if (!e) return;
    if (!this.o) { this.o = e.p; return; }
    if (v2.dist(e.p, this.o) < 1e-3) return;
    this.definir(this.o, (Math.atan2(e.p[1] - this.o[1], e.p[0] - this.o[0]) * 180) / Math.PI);
  }
  definir(o, g) {
    this.app.modelo.operar('Eixo de trabalho', (d) => { d.workAxes = { origin: [Math.round(o[0] * 1e4) / 1e4, Math.round(o[1] * 1e4) / 1e4], angle: Math.round(g * 1000) / 1000 }; });
    this.app.aviso(`Eixo de trabalho: ${fmt(g, 1)}°`);
    this.app.ferramentas.usar('selecionar');
  }
  valor(txt) { const g = parseNum(txt); if (this.o && !isNaN(g)) this.definir(this.o, g); }
  tecla(e) { if (e.key === 'Escape') { this.app.ferramentas.usar('selecionar'); return true; } return false; }
}

// ---------- objeto da biblioteca (O): encosta na parede sozinho ----------
class Objeto {
  constructor(app) { this.app = app; this.rot = 0; this.mirror = false; }
  ativar() { this.app.dica('Objeto: passe perto de uma parede para encostar · R gira 90° · F espelha · escolha na biblioteca, à direita'); }
  desativar() { this.app.temp([]); }
  tipo() { return this.app.modelo.tipoObjeto(this.app.opcoesObjeto.type); }
  achar(ev) {
    const app = this.app, z = app.nivelAtual().elevation, t = this.tipo();
    const e = encaixar(app, ev.x, ev.y);
    if (!e) return null;
    const pp = paredePerto(app, ev);
    if (pp && pp.pr.d < Math.max(0.6, t.d)) {
      const cm = caminho(pp.w), T = cm.T(pp.pr.s), n = v2.mul(v2.perp(T), pp.pr.lado >= 0 ? 1 : -1);
      const esp = app.modelo.tipoParede(pp.w.type).thickness;
      const base = cm.P(Math.round(pp.pr.s / 0.05) * 0.05);
      const rot = (Math.atan2(n[1], n[0]) * 180) / Math.PI - 90 + this.rot;
      return { p: v2.add(base, v2.mul(n, esp / 2 + 0.005)), rot, parede: true };
    }
    return { p: e.p, rot: (app.modelo.doc.workAxes?.angle || 0) + this.rot };
  }
  mover(ev) {
    const a = this.achar(ev);
    this.ultimo = a;
    if (!a) { this.app.temp([]); return; }
    const t = this.tipo(), z = this.app.nivelAtual().elevation;
    const o = { p: a.p, rot: a.rot, mirror: this.mirror };
    const r = (o.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), mm = o.mirror ? -1 : 1;
    const P = (x, y) => [o.p[0] + x * mm * c - y * s, o.p[1] + x * mm * s + y * c];
    const pts = [P(-t.w / 2, 0), P(t.w / 2, 0), P(t.w / 2, t.d), P(-t.w / 2, t.d)];
    const segs = [];
    for (const zz of [z, z + t.h]) for (let i = 0; i < 4; i++) segs.push([L3(pts[i], zz), L3(pts[(i + 1) % 4], zz)]);
    for (const q of pts) segs.push([L3(q, z), L3(q, z + t.h)]);
    segs.push([L3(P(0, t.d), z), L3(P(0, t.d + 0.25), z)]); // frente
    this.app.temp([{ segs, cor: COR.sel }]);
  }
  baixar() {
    const a = this.ultimo;
    if (!a) return;
    const m = this.app.modelo;
    m.operar('Objeto', (d) => m.criarObjeto(d, this.app.opcoesObjeto.type, a.p, { level: this.app.nivelAtualId, rot: Math.round(((a.rot % 360) + 360) % 360 * 100) / 100, mirror: this.mirror }));
  }
  tecla(e) {
    const k = e.key.toLowerCase();
    if (k === 'r') { this.rot = (this.rot + 90) % 360; return true; }
    if (k === 'f') { this.mirror = !this.mirror; return true; }
    return false;
  }
}

// ---------- forma livre (R retângulo, L contorno, C círculo) ----------
// face horizontal sob o cursor no 3D (topo de forma, laje ou plataforma): desenhar sobre ela, como no SketchUp
export function faceSob(app, x, y) {
  if (app.renderer.modo === 'planta') return null;
  const id = app.renderer.escolher(x, y), el = id && app.modelo.el(id), g = id && app.geos.get(id);
  if (!el || !g) return null;
  let z = null, pol = null;
  if (el.cls === 'mass' && (!el.kind || el.kind === 'extrusao')) { z = app.modelo.nivel(el.level).elevation + (el.z || 0) + Math.max(0, el.h || 0); pol = el.pts; }
  else if ((el.cls === 'slab' || el.cls === 'pad') && g.z1 != null) { z = g.z1; pol = el.pts; }
  if (z == null) return null;
  const p = app.renderer.noPlano(x, y, z);
  if (!p || !dentroPol([p[0], p[1]], area2d(pol) < 0 ? [...pol].reverse() : pol)) return null;
  return { id, z, level: el.level, nome: el.cls === 'mass' ? 'forma' : el.cls === 'pad' ? 'plataforma' : 'laje' };
}

class Forma {
  constructor(app) { this.app = app; this.modo = 'retangulo'; this.pts = []; this.face = null; }
  ativar() { this.pts = []; this.face = null; this.dicaModo(); }
  desativar() { this.pts = []; this.face = null; this.app.temp([]); this.app.vcb('', ''); }
  plano(ev) { if (!this.pts.length) this.faceHover = faceSob(this.app, ev.x, ev.y); return this.pts.length ? this.face : this.faceHover; }
  dicaModo() {
    const t = { retangulo: 'Retângulo: dois cantos opostos · digite "6;4"', contorno: 'Contorno: clique nos cantos e feche no primeiro (ou Enter)', circulo: 'Círculo: centro e raio · digite o raio' }[this.modo];
    this.app.dica(`Forma · ${t} · R retângulo · L contorno · C círculo · depois U para empurrar/puxar`);
  }
  poligono(p) {
    if (this.modo === 'retangulo' && this.pts.length === 1) return retangulo(this.pts[0], p);
    if (this.modo === 'circulo' && this.pts.length === 1) return circulo(this.pts[0], v2.dist(this.pts[0], p));
    return [...this.pts, p];
  }
  mover(ev) {
    const base = this.pts[this.pts.length - 1] || null, fc = this.plano(ev);
    const e = encaixar(this.app, ev.x, ev.y, base, { extra: this.pts, z: fc?.z });
    if (!e) return;
    this.ultimo = e;
    const z = fc?.z ?? this.app.nivelAtual().elevation;
    if (fc && !this.pts.length) this.app.dica(`Forma sobre a face da ${fc.nome} (cota ${fmt(fc.z)}) · depois U para puxar a partir dela`);
    const segs = marcarEncaixe(this.app, e);
    const poli = this.poligono(e.p), s2 = [];
    for (let i = 0; i < poli.length - 1; i++) s2.push([L3(poli[i], z), L3(poli[i + 1], z)]);
    if (poli.length > 2 && this.modo !== 'contorno') s2.push([L3(poli[poli.length - 1], z), L3(poli[0], z)]);
    segs.push({ segs: s2, cor: corEixo(e) });
    if (base) {
      if (this.modo === 'retangulo') this.app.vcb('Lados', `${fmt(Math.abs(e.p[0] - base[0]))};${fmt(Math.abs(e.p[1] - base[1]))}`);
      else if (this.modo === 'circulo') this.app.vcb('Raio', fmt(v2.dist(base, e.p)));
      else this.app.vcb('Comprimento', fmt(v2.dist(base, e.p)));
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const base = this.pts[this.pts.length - 1] || null;
    if (!this.pts.length) this.face = faceSob(this.app, ev.x, ev.y);
    const e = encaixar(this.app, ev.x, ev.y, base, { extra: this.pts, z: this.face?.z });
    if (e) this.clicar(e.p);
  }
  clicar(p) {
    if (this.modo !== 'contorno' && this.pts.length === 1) { if (v2.dist(p, this.pts[0]) > 0.01) this.criar(this.poligono(p)); return; }
    if (this.modo === 'contorno' && this.pts.length >= 3 && v2.dist(p, this.pts[0]) < 0.002) { this.criar(this.pts); return; }
    this.pts.push(p);
  }
  criar(pts) {
    if (pts.length < 3) return;
    const m = this.app.modelo, fc = this.face, nv = fc ? fc.level : this.app.nivelAtualId;
    const z = fc ? Math.round((fc.z - m.nivel(nv).elevation) * 1000) / 1000 : 0;
    const id = m.operar(fc ? 'Forma sobre a face' : 'Forma', (d) => m.criarForma(d, pts, { level: nv, z }));
    this.pts = []; this.face = null;
    this.app.temp([]);
    this.app.ultimaForma = id;
  }
  valor(txt) {
    const base = this.pts[this.pts.length - 1];
    if (!base) return;
    if (this.modo === 'circulo') { const r = parseNum(txt); if (r > 0) this.criar(circulo(base, r)); return; }
    if (txt.includes(';')) {
      const [a, b] = txt.split(';').map(parseNum);
      if (isNaN(a) || isNaN(b)) return;
      const sx = this.ultimo ? Math.sign(this.ultimo.p[0] - base[0]) || 1 : 1, sy = this.ultimo ? Math.sign(this.ultimo.p[1] - base[1]) || 1 : 1;
      this.clicar(this.modo === 'retangulo' ? [base[0] + sx * a, base[1] + sy * b] : v2.add(base, [a, b]));
      return;
    }
    const v = parseNum(txt);
    if (v > 0 && this.ultimo) this.clicar(v2.add(base, v2.mul(v2.norm(v2.sub(this.ultimo.p, base)), v)));
  }
  tecla(e) {
    const k = e.key.toLowerCase();
    if (e.key === 'Enter' && this.modo === 'contorno') { this.criar(this.pts); return true; }
    if (e.key === 'Escape') { if (this.pts.length) { this.pts = []; this.app.temp([]); return true; } return false; }
    const modo = { r: 'retangulo', l: 'contorno', c: 'circulo' }[k];
    if (modo && !e.ctrlKey && !e.metaKey) { this.modo = modo; this.pts = []; this.dicaModo(); this.app.ui.inspetor(); return true; }
    return false;
  }
}
const circulo = (c, r, n = 24) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * Math.PI * 2) * r, c[1] + Math.sin((i / n) * Math.PI * 2) * r]);

// lado i do polígono (anti-horário) deslocado d para fora; os vizinhos esticam (o SketchUp faz o mesmo numa caixa)
export function ladoEmpurrado(P, i, d) {
  const n = P.length, a = P[i], b = P[(i + 1) % n], u = v2.norm(v2.sub(b, a)), nf = [u[1], -u[0]];
  const ant = P[(i - 1 + n) % n], prox = P[(i + 2) % n];
  const corta = (p, q, r, s) => { const d1 = v2.sub(q, p), d2 = v2.sub(s, r), den = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(den) < 1e-9) return null; const t = ((r[0] - p[0]) * d2[1] - (r[1] - p[1]) * d2[0]) / den; return v2.add(p, v2.mul(d1, t)); };
  const a2 = v2.add(a, v2.mul(nf, d)), b2 = v2.add(b, v2.mul(nf, d));
  // as novas pontas correm sobre os lados vizinhos (mantém o ângulo das outras faces)
  const na = corta(ant, a, a2, b2) || a2, nb = corta(prox, b, a2, b2) || b2;
  const out = P.map((p) => [p[0], p[1]]);
  out[i] = na; out[(i + 1) % n] = nb;
  return out;
}
const dentroPol = (p, pol) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const a = pol[i], b = pol[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

// ---------- empurrar/puxar (U): altura da forma ou da parede, no 3D; faces laterais da forma também ----------
class Empurrar {
  constructor(app) { this.app = app; }
  ativar() {
    this.alvo = null;
    if (this.app.renderer.modo === 'planta') { this.app.modo('3d'); this.app.aviso('Empurrar/Puxar trabalha no 3D'); }
    this.app.dica('Empurrar/Puxar: clique numa forma ou parede, suba ou desça o mouse e clique de novo · digite a distância');
  }
  desativar() { this.alvo = null; this.app.temp([]); this.app.vcb('', ''); this.app.definirFaceHover(null); }
  // o topo de um elemento como face (triângulos do contorno na altura)
  faceTopo(app, inf) {
    const P = inf.pts; if (!P?.length) return null;
    const z = inf.zBase + inf.h, tris = [], bordas = [];
    for (let i = 1; i + 1 < P.length; i++) tris.push(P[0][0], P[0][1], z, P[i][0], P[i][1], z, P[i + 1][0], P[i + 1][1], z);
    P.forEach((p, i) => { const q = P[(i + 1) % P.length]; bordas.push([[p[0], p[1], z], [q[0], q[1], z]]); });
    return { id: inf.el.id, tris: new Float32Array(tris), bordas, n: [0, 0, 1], p: [P[0][0], P[0][1], z], area: 0, chave: 'topo' + z };
  }
  info(id) {
    const m = this.app.modelo, el = m.el(id);
    if (!el || m.travado(el)) return null;
    const z0 = m.nivel(el.level).elevation;
    if (el.cls === 'mass') return { el, pts: el.pts, zBase: z0 + (el.z || 0), h: el.h || 0 };
    if (el.cls === 'wall') { const g = this.app.geos.get(id); return g ? { el, pts: g.contorno, zBase: z0, h: m.alturaParede(el) } : null; }
    return null;
  }
  pegarFace(ev, id) {
    const app = this.app, w = app.modelo.el(id), g = app.geos.get(id), h = acertarMalha(app, ev.x, ev.y, g?.solid);
    if (!h) return;
    const c = classificarFace(app.modelo, w, h.p, h.n), dir = direcaoAlvo(app.modelo, w, c);
    if (!dir) { app.aviso(c.tipo === 'curva' ? 'Parede curva: por dentro, só a altura (topo)' : 'Clique numa face: lateral, topo, ponta ou borda de um relevo'); return; }
    const t0 = app.renderer.naTela(h.p), t1 = app.renderer.naTela([h.p[0] + dir[0], h.p[1] + dir[1], h.p[2] + dir[2]]);
    if (!t0 || !t1) return;
    this.alvo = { face: c, id, p: h.p, dir, x0: ev.x, y0: ev.y, sv: [t1[0] - t0[0], t1[1] - t0[1]] };
    this.dNovo = 0;
    app.dica({ lado: c.relevo ? 'Puxe para fora (saliência) ou empurre para dentro (nicho) · digite a distância' : 'A face inteira: engrossa ou afina este lado da parede', topo: 'Altura da parede', ponta: 'Comprimento da parede', borda: 'Tamanho do relevo' }[c.tipo] || '');
  }
  previaFace(extra = [], enc = null) {
    const app = this.app, a = this.alvo, w = app.modelo.el(a.id), q = this.dNovo, segs = [];
    if (a.face.tipo === 'lado') {
      const r = (w.relevos || []).find((x) => x.id === a.face.relevo) || { lado: a.face.lado, s0: 0, s1: quadroParede(app.modelo, w).L, z0: 0, z1: quadroParede(app.modelo, w).H, d: 0 };
      const c = cantosRelevo(app.modelo, w, r, r.d + q), b = cantosRelevo(app.modelo, w, r, r.d);
      for (let i = 0; i < 4; i++) segs.push([c[i], c[(i + 1) % 4]], [b[i], c[i]]);
    } else segs.push([a.p, [a.p[0] + a.dir[0] * q, a.p[1] + a.dir[1] * q, a.p[2] + a.dir[2] * q]]);
    app.temp([{ segs, cor: COR.prev }, ...extra], enc);
  }
  aplicarFace(q) {
    const app = this.app, a = this.alvo; if (!a?.face) return; this.alvo = null; app.temp([]); app.vcb('', '');
    let txt = null;
    app.modelo.operar('Empurrar/Puxar na parede', (d) => { txt = empurrarFace(app.modelo, d, a.id, a.face, q); });
    if (txt) app.aviso(txt);
  }
  mover(ev) {
    const app = this.app;
    if (this.alvo?.face) {
      const a = this.alvo, l2 = a.sv[0] ** 2 + a.sv[1] ** 2 || 1;
      this.dNovo = Math.round((((ev.x - a.x0) * a.sv[0] + (ev.y - a.y0) * a.sv[1]) / l2) * 100) / 100;
      const s = this.encaixeAte(ev, a.p, a.dir); if (s) this.dNovo = s.d;
      this.previaFace(s ? s.marcas : [], s?.e); app.vcb('Distância', fmt(this.dNovo));
      return;
    }
    if (!this.alvo && app.paredeEdicao) { // dentro da parede: a face sob o cursor em azul (SketchUp)
      const id = app.renderer.escolher(ev.x, ev.y);
      app.hover(null); app.definirFaceHover(id === app.paredeEdicao ? faceDoCursor(app, ev, id) : null);
      return;
    }
    if (!this.alvo) {
      const id = app.renderer.escolher(ev.x, ev.y);
      const inf = id && this.info(id);
      app.hover(null);
      // a face que será puxada: a do cursor nas formas; o topo nas paredes e lajes fora da edição
      let f = inf ? faceDoCursor(app, ev, id) : null;
      if (f && inf.el.cls !== 'mass' && f.n[2] < 0.9) f = this.faceTopo(app, inf) || f;
      app.definirFaceHover(f);
      if (inf && !f) this.contorno(inf, inf.h, COR.sel); else app.temp([]);
      return;
    }
    app.definirFaceHover(null);
    const a = this.alvo;
    if (a.lado != null) { // face lateral: empurra o lado ao longo da normal
      const dd = ((ev.x - a.x0) * a.dir[0] + (ev.y - a.y0) * a.dir[1]) / (a.dir[0] ** 2 + a.dir[1] ** 2);
      this.dNovo = Math.round(dd * 100) / 100;
      const s = this.encaixeAte(ev, a.o3, a.n3); if (s) this.dNovo = s.d;
      const pts = ladoEmpurrado(a.P, a.lado, this.dNovo);
      this.contorno({ ...a, pts }, a.h, COR.prev, s);
      app.vcb('Distância', fmt(this.dNovo));
      return;
    }
    const dz = (a.y0 - ev.y) / a.ppm;
    let h = Math.round((a.h0 + dz) * 100) / 100;
    const s = this.encaixeAte(ev, [a.pts[0][0], a.pts[0][1], a.zBase + a.h0], [0, 0, 1]); if (s) h = a.h0 + s.d;
    if (a.el.cls === 'wall') h = Math.max(0.1, h);
    this.hNovo = h;
    this.contorno(a, h, COR.prev, s);
    app.vcb('Distância', fmt(h - a.h0));
  }
  contorno(inf, h, cor, s = null) {
    const segs = [], pts = inf.pts, zt = inf.zBase + h, zb = inf.zBase;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      segs.push([[p[0], p[1], zt], [q[0], q[1], zt]], [[p[0], p[1], zb], [p[0], p[1], zt]]);
    }
    this.app.temp([{ segs, cor }, ...(s ? s.marcas : [])], s?.e || null);
  }
  // como no SketchUp: puxando, o mouse encaixa num ponto do modelo (vértice, meio, ponta, interseção) e a distância
  // vai até o plano que passa por ele; o cursor e o rótulo mostram o ponto, e uma linha tracejada liga à face
  encaixeAte(ev, origem, dir) {
    const app = this.app, L = Math.hypot(...dir) || 1, u = dir.map((v) => v / L);
    const e = encaixar(app, ev.x, ev.y, null, {});
    if (!e || e.tipo === 'livre' || e.tipo === 'eixo' || e.tipo === 'guia') return null;
    const P = [e.p[0], e.p[1], e.z], d = Math.round(((P[0] - origem[0]) * u[0] + (P[1] - origem[1]) * u[1] + (P[2] - origem[2]) * u[2]) * 1000) / 1000;
    const pe = [origem[0] + u[0] * d, origem[1] + u[1] * d, origem[2] + u[2] * d], tr = [];
    const n = Math.max(2, Math.round(Math.hypot(P[0] - pe[0], P[1] - pe[1], P[2] - pe[2]) / 0.15));
    for (let i = 0; i < n; i += 2) { const f0 = i / n, f1 = Math.min(1, (i + 1) / n); tr.push([[pe[0] + (P[0] - pe[0]) * f0, pe[1] + (P[1] - pe[1]) * f0, pe[2] + (P[2] - pe[2]) * f0], [pe[0] + (P[0] - pe[0]) * f1, pe[1] + (P[1] - pe[1]) * f1, pe[2] + (P[2] - pe[2]) * f1]]); }
    e.rotulo = `Até: ${e.rotulo || 'ponto'} · ${fmt(d)} m`;
    return { e, d, P, marcas: [...marcarEncaixe(app, e), { segs: tr, cor: COR.guia }] };
  }
  baixar(ev) {
    const app = this.app;
    if (this.alvo?.face) { this.aplicarFace(this.dNovo ?? 0); return; }
    if (this.alvo) { this.aplicar(this.hNovo ?? this.alvo.h0); return; }
    const id = app.renderer.escolher(ev.x, ev.y);
    // dentro da parede (duplo clique nela): cada face tem o seu Empurrar/Puxar
    if (id && id === app.paredeEdicao) { this.pegarFace(ev, id); return; }
    const inf = id && this.info(id);
    if (!inf) return;
    // forma com altura: clique fora do topo pega a face lateral mais perto (SketchUp empurra qualquer face)
    if (inf.el.cls === 'mass' && Math.abs(inf.h) > 1e-3 && (!inf.el.kind || inf.el.kind === 'extrusao')) {
      const zt0 = inf.zBase + Math.max(0, inf.h), rTop = app.renderer.noPlano(ev.x, ev.y, zt0);
      const P = area2d(inf.pts) < 0 ? [...inf.pts].reverse() : inf.pts;
      if (!(rTop && dentroPol(rTop, P))) {
        const zm = inf.zBase + inf.h / 2, rMid = app.renderer.noPlano(ev.x, ev.y, zm) || rTop;
        if (rMid) {
          const i = ladoMaisPerto(P, rMid), a0 = P[i], b0 = P[(i + 1) % P.length], u = v2.norm(v2.sub(b0, a0)), n = [u[1], -u[0]]; // fora (anti-horário)
          const mid = v2.lerp(a0, b0, 0.5), t0 = app.renderer.naTela([mid[0], mid[1], zm]), t1 = app.renderer.naTela([mid[0] + n[0], mid[1] + n[1], zm]);
          if (t0 && t1) { this.alvo = { ...inf, id, P, lado: i, x0: ev.x, y0: ev.y, dir: [t1[0] - t0[0], t1[1] - t0[1]], h0: inf.h, o3: [mid[0], mid[1], zm], n3: [n[0], n[1], 0] }; this.dNovo = 0; return; }
        }
      }
    }
    // pixels por metro na vertical, no ponto clicado
    const c = inf.pts[0], zt = inf.zBase + inf.h;
    const t0 = app.renderer.naTela([c[0], c[1], zt]), t1 = app.renderer.naTela([c[0], c[1], zt + 1]);
    const ppm = t0 && t1 ? Math.max(4, Math.abs(t0[1] - t1[1])) : 60;
    this.alvo = { ...inf, id, y0: ev.y, h0: inf.h, ppm };
    this.hNovo = inf.h;
  }
  aplicar(h) {
    const a = this.alvo, m = this.app.modelo;
    if (!a) return;
    if (a.lado != null) {
      const dd = this.dNovo ?? 0;
      if (Math.abs(dd) > 1e-4) m.operar('Empurrar/Puxar face', (d) => { d.elements[a.id].pts = ladoEmpurrado(a.P, a.lado, dd).map((p) => [Math.round(p[0] * 1e4) / 1e4, Math.round(p[1] * 1e4) / 1e4]); });
      this.alvo = null; this.app.temp([]); this.app.vcb('', '');
      return;
    }
    m.operar('Empurrar/Puxar', (d) => {
      const el = d.elements[a.id];
      if (el.cls === 'mass') el.h = Math.round(h * 1000) / 1000;
      else el.height = Math.max(0.1, Math.round(h * 1000) / 1000);
    });
    this.alvo = null;
    this.app.temp([]); this.app.vcb('', '');
  }
  valor(txt) {
    const v = parseNum(txt);
    if (isNaN(v)) return;
    if (this.alvo?.face) { this.aplicarFace((this.dNovo ?? 0) < 0 ? -Math.abs(v) : v); return; }
    if (this.alvo && this.alvo.lado != null) { this.dNovo = (this.dNovo ?? 0) < 0 ? -v : v; this.aplicar(); return; }
    if (this.alvo) { const sinal = (this.hNovo ?? this.alvo.h0) >= this.alvo.h0 ? 1 : -1; this.aplicar(this.alvo.h0 + sinal * v); return; }
    // sem alvo: puxa a forma que acabou de ser desenhada (como o SketchUp, depois do retângulo)
    const id = this.app.ultimaForma;
    const inf = id && this.info(id);
    if (inf) { this.alvo = { ...inf, id, h0: inf.h }; this.aplicar(inf.h + v); }
  }
  tecla(e) { if (e.key === 'Escape' && this.alvo) { this.alvo = null; this.app.temp([]); return true; } return false; }
}

// ---------- pilar (I) ----------
class Pilar {
  constructor(app) { this.app = app; this.rot = 0; }
  ativar() { this.app.dica('Pilar: clique para pôr · encaixa em pontas e cantos · R gira 90° · digite o ângulo'); }
  desativar() { this.app.temp([]); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y);
    if (!e) return;
    this.ultimo = e;
    const app = this.app, z = e.z, rot = (app.modelo.doc.workAxes?.angle || 0) + this.rot;
    const pts = contornoPilar(app.modelo, { p: e.p, type: app.opcoesPilar.type, rot });
    const h = app.modelo.topoNivel(app.nivelAtualId) - z;
    const segs = [];
    for (const zz of [z, z + h]) for (let i = 0; i < pts.length; i++) segs.push([L3(pts[i], zz), L3(pts[(i + 1) % pts.length], zz)]);
    for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 4))) segs.push([L3(pts[i], z), L3(pts[i], z + h)]);
    app.temp([{ segs, cor: COR.sel }, ...marcarEncaixe(app, e)], e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y);
    if (!e) return;
    const app = this.app, m = app.modelo;
    m.operar('Pilar', (d) => m.criarPilar(d, e.p, { level: app.nivelAtualId, type: app.opcoesPilar.type, rot: Math.round(((app.modelo.doc.workAxes?.angle || 0) + this.rot) * 100) / 100 }));
  }
  valor(txt) { const g = parseNum(txt); if (!isNaN(g)) { this.rot = g; this.app.aviso(`Pilar girado ${fmt(g, 1)}°`); } }
  tecla(e) { if (e.key.toLowerCase() === 'r') { this.rot = (this.rot + 90) % 360; return true; } return false; }
}

// ---------- viga (G): como a parede, em cadeia ----------
class Viga {
  constructor(app) { this.app = app; this.pts = []; this.modoGeo = 'cadeia'; }
  metodo(m) { this.modoGeo = m; this.pts = []; this.app.temp([]); this.app.dica(m === 'simples' ? 'Viga simples: dois cliques' : 'Viga em cadeia: clique no começo e em cada apoio · Esc termina'); }
  ativar() { this.pts = []; this.app.dica('Viga: clique no começo e em cada apoio · Esc termina · o topo fica no nível de cima'); }
  desativar() { this.pts = []; this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base);
    if (!e) return;
    this.ultimo = e;
    const segs = marcarEncaixe(this.app, e);
    if (base) {
      const t = this.app.modelo.tipoViga(this.app.opcoesViga.type);
      const zt = this.app.modelo.topoNivel(this.app.nivelAtualId);
      segs.push({ segs: faixaParede(base, e.p, t.w, e.z).concat(faixaParede(base, e.p, t.w, zt - t.h)), cor: corEixo(e) });
      this.app.vcb('Vão', fmt(v2.dist(base, e.p)));
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base);
    if (e) this.clicar(e.p);
  }
  clicar(p) {
    const base = this.pts[this.pts.length - 1];
    if (base && v2.dist(base, p) < 0.01) return;
    if (base) { const m = this.app.modelo, o = this.app.opcoesViga; m.operar('Viga', (d) => m.criarViga(d, base, p, { level: this.app.nivelAtualId, type: o.type, offset: o.offset || 0 })); if (this.modoGeo === 'simples') { this.pts = []; this.app.temp([]); return; } }
    this.pts.push(p);
  }
  valor(txt) {
    const base = this.pts[this.pts.length - 1];
    if (!base || !this.ultimo) return;
    if (txt.includes(';')) { const [dx, dy] = txt.split(';').map(parseNum); if (!isNaN(dx) && !isNaN(dy)) this.clicar(v2.add(base, [dx, dy])); return; }
    const v = parseNum(txt);
    if (v > 0) this.clicar(v2.add(base, v2.mul(v2.norm(v2.sub(this.ultimo.p, base)), v)));
  }
  tecla(e) { if (e.key === 'Escape' || e.key === 'Enter') { const tinha = this.pts.length > 0; this.pts = []; this.app.temp([]); return tinha; } return false; }
}

// ---------- ambiente (Z): um clique dentro das paredes, ou o contorno (L) ----------
class Ambiente {
  constructor(app) { this.app = app; this.modo = 'clique'; this.pts = []; }
  ativar() { this.pts = []; this.dicaModo(); }
  desativar() { this.pts = []; this.app.temp([]); }
  dicaModo() { this.app.dica(this.modo === 'clique' ? 'Ambiente: clique dentro do espaço fechado por paredes · L desenha o contorno à mão' : 'Ambiente: clique nos cantos e feche no primeiro (ou Enter) · L volta ao clique'); }
  obstaculos(nv = this.app.nivelAtualId) {
    const app = this.app, m = app.modelo, obs = [];
    for (const e of m.elementos) {
      if (e.level !== nv || !m.visivel(e)) continue;
      const g = app.geos.get(e.id);
      if ((e.cls === 'wall' || e.cls === 'column') && g?.contorno) obs.push(g.contorno);
    }
    return obs;
  }
  mover(ev) {
    if (this.modo === 'clique') {
      const r = this.app.renderer.noPlano(ev.x, ev.y, this.app.nivelAtual().elevation);
      if (r) this.app.temp([]);
      return;
    }
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base, { extra: this.pts });
    if (!e) return;
    this.ultimo = e;
    const segs = marcarEncaixe(this.app, e), q = [...this.pts, e.p], s2 = [];
    for (let i = 0; i < q.length - 1; i++) s2.push([L3(q[i], e.z), L3(q[i + 1], e.z)]);
    segs.push({ segs: s2, cor: COR.prev });
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const app = this.app, m = app.modelo, z = app.nivelAtual().elevation;
    if (this.modo === 'clique') {
      const r = app.renderer.noPlano(ev.x, ev.y, z);
      if (!r) return;
      const p = [r[0], r[1]];
      const ja = m.elementos.find((e) => e.cls === 'zone' && e.level === app.nivelAtualId && dentroPoligono(p, e.pts));
      if (ja) { app.selecionar(ja.id); app.aviso(`Já existe: ${ja.name}`); return; }
      const obs = this.obstaculos();
      const res = detectarAmbiente(obs, p, obs.flat());
      if (!res) { app.aviso('Espaço aberto: feche as paredes ou desenhe o contorno (L)'); return; }
      this.criar(res.pts);
      return;
    }
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(app, ev.x, ev.y, base, { extra: this.pts });
    if (!e) return;
    if (this.pts.length >= 3 && v2.dist(e.p, this.pts[0]) < 0.002) { this.criar(this.pts); return; }
    this.pts.push(e.p);
  }
  criar(pts) {
    const app = this.app, m = app.modelo, o = app.opcoesAmbiente;
    const id = m.operar('Ambiente', (d) => m.criarAmbiente(d, pts, { level: app.nivelAtualId, cat: o.cat, name: o.nome || undefined }));
    this.pts = []; app.temp([]);
    const z = m.el(id), g = app.geos.get(id);
    app.aviso(`${z.name}: ${fmt(g ? g.area : 0)} m²`);
  }
  tecla(e) {
    if (e.key.toLowerCase() === 'l') { this.modo = this.modo === 'clique' ? 'contorno' : 'clique'; this.pts = []; this.dicaModo(); return true; }
    if (e.key === 'Enter' && this.modo === 'contorno') { if (this.pts.length >= 3) this.criar(this.pts); return true; }
    if (e.key === 'Escape' && this.pts.length) { this.pts = []; this.app.temp([]); return true; }
    return false;
  }
}

// ---------- corte (linha com o lado para onde se olha) ----------
export class Corte {
  constructor(app, kind = 'corte') { this.app = app; this.a = null; this.inv = false; this.kind = kind; }
  ativar() { this.a = null; if (this.app.renderer.modo !== 'planta') this.app.modo('planta'); this.app.dica(this.kind === 'fachada' ? 'Elevação: clique no começo e no fim da linha de onde se olha · a vista não corta o modelo · F inverte' : 'Corte: clique no começo e no fim da linha · as setas mostram para onde se olha · F inverte'); }
  desativar() { this.a = null; this.app.temp([]); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    const segs = marcarEncaixe(this.app, e);
    if (this.a && v2.dist(this.a, e.p) > 0.05) {
      const [a, b] = this.inv ? [e.p, this.a] : [this.a, e.p];
      segs.push({ segs: simboloCorte(a, b, e.z), cor: [0.1, 0.45, 0.85, 1] });
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    if (!this.a) { this.a = e.p; return; }
    if (v2.dist(this.a, e.p) < 0.05) return;
    const [a, b] = this.inv ? [e.p, this.a] : [this.a, e.p], m = this.app.modelo;
    const id = m.operar(this.kind === 'fachada' ? 'Elevação' : 'Corte', (d) => m.criarCorte(d, a, b, { level: this.app.nivelAtualId, kind: this.kind }));
    this.a = null; this.app.temp([]);
    this.app.aviso(`${m.el(id).name} criado · abra pelo Mapa do Projeto`);
  }
  tecla(e) { if (e.key.toLowerCase() === 'f') { this.inv = !this.inv; return true; } if (e.key === 'Escape' && this.a) { this.a = null; this.app.temp([]); return true; } return false; }
}
export function simboloCorte(a, b, z) {
  const { n } = camCorte({ a, b }), segs = [[L3(a, z), L3(b, z)]];
  for (const p of [a, b]) {
    const q = v2.add(p, v2.mul(n, 0.6));
    segs.push([L3(p, z), L3(q, z)]);
    const u = v2.perp(n);
    segs.push([L3(q, z), L3(v2.add(v2.sub(q, v2.mul(n, 0.2)), v2.mul(u, 0.12)), z)], [L3(q, z), L3(v2.sub(v2.sub(q, v2.mul(n, 0.2)), v2.mul(u, 0.12)), z)]);
  }
  return segs;
}

// ---------- cota (H): dois pontos e o afastamento; presa às pontas, pilares e bordas de vão ----------
class Cota {
  constructor(app) { this.app = app; this.a = null; this.b = null; }
  ativar() { this.reiniciar(); }
  reiniciar() { this.a = this.b = null; this.app.dica('Cota: clique nos dois pontos e depois no afastamento · digite o afastamento · presa às paredes e vãos'); }
  desativar() { this.reiniciar(); this.app.temp([]); this.app.vcb('', ''); }
  ref(p) {
    const m = this.app.modelo, nv = this.app.nivelAtualId, perto = (q) => q && v2.dist(q, p) < 0.002;
    for (const e of m.elementos) {
      if (e.level === nv && e.cls === 'wall') for (const k of ['a', 'b']) if (perto(e[k])) return { id: e.id, k };
      if (e.level === nv && e.cls === 'column' && perto(e.p)) return { id: e.id, k: 'p' };
      if (e.cls === 'opening') for (const k of ['s0', 's1']) if (perto(pontoRef(m, { id: e.id, k }))) return { id: e.id, k };
    }
    return null;
  }
  offset(p) { const u = v2.norm(v2.sub(this.b.p, this.a.p)); return v2.dot(v2.sub(p, this.a.p), v2.perp(u)); }
  mover(ev) {
    const z = this.app.nivelAtual().elevation;
    if (this.a && this.b) {
      const r = this.app.renderer.noPlano(ev.x, ev.y, z);
      if (!r) return;
      this.off = Math.round(this.offset([r[0], r[1]]) * 100) / 100;
      const dc = desenhoCota(this.a.p, this.b.p, this.off);
      if (dc) this.app.temp([{ segs: dc.segs.map(([p, q]) => [L3(p, z), L3(q, z)]), cor: [0.1, 0.45, 0.85, 1] }]);
      this.app.vcb('Afastamento', fmt(this.off));
      return;
    }
    const e = encaixar(this.app, ev.x, ev.y, this.a?.p);
    if (!e) return;
    const segs = marcarEncaixe(this.app, e);
    if (this.a) { segs.push({ segs: [[L3(this.a.p, z), L3(e.p, z)]], cor: [0.1, 0.45, 0.85, 1] }); this.app.vcb('Medida', fmt(v2.dist(this.a.p, e.p))); }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    if (this.a && this.b) { this.criar(this.off ?? 0.6); return; }
    const e = encaixar(this.app, ev.x, ev.y, this.a?.p);
    if (!e) return;
    const ponto = { p: e.p, ref: this.ref(e.p) };
    if (!this.a) { this.a = ponto; return; }
    if (v2.dist(this.a.p, e.p) < 0.005) return;
    this.b = ponto;
  }
  criar(off) {
    const m = this.app.modelo, a = this.a, b = this.b;
    m.operar('Cota', (d) => m.criarCota(d, a.p, b.p, off, { level: this.app.nivelAtualId, refA: a.ref, refB: b.ref }));
    this.reiniciar(); this.app.temp([]); this.app.vcb('', '');
  }
  valor(txt) { const v = parseNum(txt); if (this.a && this.b && !isNaN(v)) this.criar(v); }
  tecla(e) { if (e.key === 'Escape' && this.a) { this.reiniciar(); this.app.temp([]); return true; } return false; }
}

// ---------- parede ----------
// métodos geométricos da parede (como a Info Box do ArchiCAD): simples, cadeia, retângulo, retângulo girado e arco
const DICAS_PAREDE = {
  cadeia: 'Cadeia: clique para começar e em cada canto · Esc termina · digite o comprimento ou "3;2"',
  simples: 'Simples: dois cliques, uma parede · digite o comprimento',
  ret: 'Retângulo: dois cantos opostos (quatro paredes) · digite "8;10"',
  retGir: 'Retângulo girado: clique a aresta (dois pontos) e depois a largura',
  arco: 'Arco: clique no começo, no fim e depois na curvatura · A volta para reta',
};
class Parede {
  constructor(app) { this.app = app; this.pts = []; this.modoGeo = 'cadeia'; this.fase = 0; }
  get arco() { return this.modoGeo === 'arco'; }
  set arco(v) { this.modoGeo = v ? 'arco' : 'cadeia'; }
  metodo(m) { this.modoGeo = m; this.reiniciar(); this.app.temp([]); this.app.ui?.ferramentaMudou?.('parede'); }
  ativar() { this.reiniciar(); }
  desativar() { this.reiniciar(); this.app.temp([]); this.app.vcb('', ''); }
  reiniciar() {
    this.pts = []; this.fase = 0; this.fim = null;
    this.app.dica(DICAS_PAREDE[this.modoGeo] || DICAS_PAREDE.cadeia);
  }
  opcoes() { return this.app.opcoesParede; }
  mover(ev) {
    const base = this.pts[this.pts.length - 1] || null;
    const z = this.app.nivelAtual().elevation;
    if (this.arco && this.fase === 2) {
      const r = this.app.renderer.noPlano(ev.x, ev.y, z);
      if (!r) return;
      const a = this.pts[0], b = this.fim, n = v2.perp(v2.norm(v2.sub(b, a)));
      this.flecha = v2.dot(v2.sub([r[0], r[1]], v2.lerp(a, b, 0.5)), n);
      this.app.vcb('Flecha', fmt(this.flecha));
      this.app.temp([{ segs: arcoSegs(a, b, this.flecha, z), cor: COR.prev }]);
      return;
    }
    const e = encaixar(this.app, ev.x, ev.y, base);
    if (!e) return;
    this.ultimo = e;
    const segs = marcarEncaixe(this.app, e), tw = this.app.modelo.tipoParede(this.opcoes().type).thickness;
    const poli = this.poligono(e.p);
    if (poli) {
      const s2 = []; poli.forEach((p, i) => s2.push(...faixaParede(p, poli[(i + 1) % poli.length], tw, z)));
      segs.push({ segs: s2, cor: COR.prev });
      const a = poli[0], b = poli[1], c = poli[2]; this.app.vcb('Lados', `${fmt(v2.dist(a, b))};${fmt(v2.dist(b, c))}`);
    } else if (base) {
      const cor = corEixo(e);
      segs.push({ segs: faixaParede(base, e.p, tw, z), cor });
      this.app.vcb('Comprimento', fmt(v2.dist(base, e.p)));
    }
    this.app.temp(segs, e);
  }
  // contorno do retângulo (ou do girado) com o ponto atual
  poligono(p) {
    if (this.modoGeo === 'ret' && this.pts.length === 1) return retangulo(this.pts[0], p);
    if (this.modoGeo === 'retGir' && this.pts.length === 2) return retanguloGirado(this.pts[0], this.pts[1], p);
    return null;
  }
  criarContorno(poli) {
    const o = this.opcoes(), m = this.app.modelo;
    if (poli.some((q, i) => v2.dist(q, poli[(i + 1) % poli.length]) < 0.01)) return;
    m.operar('Paredes (retângulo)', (d) => poli.forEach((q, i) => m.criarParede(d, q, poli[(i + 1) % poli.length], { type: o.type, level: this.app.nivelAtualId, height: o.height })));
    this.reiniciar(); this.app.temp([]);
  }
  baixar(ev) {
    if (this.arco && this.fase === 2) { this.criar(this.pts[0], this.fim, this.flecha || 0); this.reiniciar(); return; }
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base);
    if (!e) return;
    this.clicar(e.p);
  }
  clicar(p) {
    if (this.arco) {
      if (this.fase === 0) { this.pts = [p]; this.fase = 1; return; }
      if (this.fase === 1) { if (v2.dist(p, this.pts[0]) < 0.01) return; this.fim = p; this.fase = 2; return; }
    }
    const poli = this.poligono(p);
    if (poli) { this.criarContorno(poli); return; }
    if (this.modoGeo === 'ret' || this.modoGeo === 'retGir') { if (!this.pts.length || v2.dist(this.pts[this.pts.length - 1], p) > 0.01) this.pts.push(p); return; }
    const base = this.pts[this.pts.length - 1];
    if (base && v2.dist(base, p) < 0.01) return;
    if (base) {
      this.criar(base, p, 0);
      if (this.modoGeo === 'simples') { this.reiniciar(); this.app.temp([]); return; }
      // fechou no primeiro ponto: termina
      if (this.pts.length > 1 && v2.dist(p, this.pts[0]) < 0.002) { this.reiniciar(); this.app.temp([]); return; }
    }
    this.pts.push(p);
  }
  criar(a, b, flecha) {
    const o = this.opcoes();
    this.app.modelo.operar('Parede', (d) => this.app.modelo.criarParede(d, a, b, { type: o.type, level: this.app.nivelAtualId, bulge: flecha, height: o.height }));
  }
  valor(txt) {
    if (this.arco && this.fase === 2) { const v = parseNum(txt); if (!isNaN(v)) { this.criar(this.pts[0], this.fim, v); this.reiniciar(); } return; }
    const base = this.pts[this.pts.length - 1];
    if (!base || !this.ultimo) return;
    if (this.modoGeo === 'ret' && this.pts.length === 1 && txt.includes(';')) { const [dx, dy] = txt.split(';').map(parseNum); if (!isNaN(dx) && !isNaN(dy)) { const sx = Math.sign(this.ultimo.p[0] - base[0]) || 1, sy = Math.sign(this.ultimo.p[1] - base[1]) || 1; this.criarContorno(retangulo(base, [base[0] + sx * dx, base[1] + sy * dy])); } return; }
    if (this.modoGeo === 'retGir' && this.pts.length === 2) { const v = parseNum(txt); if (!isNaN(v)) { const n = v2.perp(v2.norm(v2.sub(this.pts[1], this.pts[0]))), lado = Math.sign(v2.dot(v2.sub(this.ultimo.p, this.pts[0]), n)) || 1; this.criarContorno(retanguloGirado(this.pts[0], this.pts[1], v2.add(this.pts[0], v2.mul(n, lado * v)))); } return; }
    // "4" = comprimento na direção atual; "3;2" = deslocamento x;y
    if (txt.includes(';')) {
      const [dx, dy] = txt.split(';').map(parseNum);
      if (!isNaN(dx) && !isNaN(dy)) this.clicar(v2.add(base, [dx, dy]));
      return;
    }
    const v = parseNum(txt);
    if (!(v > 0)) return;
    const dir = v2.norm(v2.sub(this.ultimo.p, base));
    this.clicar(v2.add(base, v2.mul(dir, v)));
  }
  tecla(e) {
    if (e.key === 'Escape' || e.key === 'Enter') { this.reiniciar(); this.app.temp([]); this.app.vcb('', ''); return true; }
    if (e.key.toLowerCase() === 'a') { this.arco = !this.arco; this.reiniciar(); this.app.ui.ferramentaMudou('parede'); return true; }
    return false;
  }
}

function faixaParede(a, b, t, z) {
  const n = v2.mul(v2.perp(v2.norm(v2.sub(b, a))), t / 2);
  const p = [v2.add(a, n), v2.add(b, n), v2.sub(b, n), v2.sub(a, n)];
  return [[L3(a, z), L3(b, z)], ...p.map((q, i) => [L3(q, z), L3(p[(i + 1) % 4], z)])];
}

// ---------- laje ----------
class Laje {
  constructor(app) { this.app = app; this.pts = []; this.ret = false; }
  ativar() { this.pts = []; this.app.dica('Clique nos cantos da laje · clique no primeiro (ou Enter) para fechar · R para retângulo'); }
  desativar() { this.pts = []; this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const base = this.pts[this.pts.length - 1] || null, fc = this.plano(ev);
    const e = encaixar(this.app, ev.x, ev.y, base, { extra: this.pts, z: fc?.z });
    if (!e) return;
    this.ultimo = e;
    const z = fc?.z ?? this.app.nivelAtual().elevation;
    if (fc && !this.pts.length) this.app.dica(`Forma sobre a face da ${fc.nome} (cota ${fmt(fc.z)}) · depois U para puxar a partir dela`);
    const segs = marcarEncaixe(this.app, e);
    const poli = this.ret && this.pts.length === 1 ? retangulo(this.pts[0], e.p) : this.retGir && this.pts.length === 2 ? retanguloGirado(this.pts[0], this.pts[1], e.p) : [...this.pts, e.p];
    const s2 = [];
    for (let i = 0; i < poli.length - 1; i++) s2.push([L3(poli[i], z), L3(poli[i + 1], z)]);
    if (poli.length > 2) s2.push([L3(poli[poli.length - 1], z), L3(poli[0], z)]);
    segs.push({ segs: s2, cor: COR.prev });
    if (base) this.app.vcb(this.ret ? 'Lados' : 'Comprimento', this.ret ? `${fmt(Math.abs(e.p[0] - base[0]))};${fmt(Math.abs(e.p[1] - base[1]))}` : fmt(v2.dist(base, e.p)));
    this.app.temp(segs, e);
  }
  baixar(ev) {
    if (this.vara) {
      const r = this.app.renderer.noPlano(ev.x, ev.y, this.app.nivelAtual().elevation);
      const pts = r && varaMagica(this.app, [r[0], r[1]], false);
      if (pts) this.criar(pts); else this.app.aviso('Vara mágica: clique dentro de paredes fechadas');
      return;
    }
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base, { extra: this.pts });
    if (!e) return;
    this.clicar(e.p);
  }
  metodo(m) { this.ret = m === 'ret'; this.vara = m === 'vara'; this.retGir = m === 'retGir'; this.pts = []; this.app.temp([]); this.app.dica(this.vara ? 'Laje · vara mágica: clique dentro das paredes' : this.ret ? 'Laje: dois cantos opostos · digite "6;4"' : this.retGir ? 'Laje · retângulo girado: a aresta (dois pontos) e depois a largura' : 'Clique nos cantos da laje · clique no primeiro (ou Enter) para fechar · R para retângulo'); }
  clicar(p) {
    if (this.ret && this.pts.length === 1) { this.criar(retangulo(this.pts[0], p)); return; }
    if (this.retGir) { if (this.pts.length === 2) { this.criar(retanguloGirado(this.pts[0], this.pts[1], p)); return; } if (!this.pts.length || v2.dist(this.pts[this.pts.length - 1], p) > 0.01) this.pts.push(p); return; }
    if (this.pts.length >= 3 && v2.dist(p, this.pts[0]) < 0.002) { this.criar(this.pts); return; }
    this.pts.push(p);
  }
  criar(pts) {
    if (pts.length < 3) return;
    const o = this.app.opcoesLaje;
    this.app.modelo.operar('Laje', (d) => this.app.modelo.criarLaje(d, pts, { type: o.type, level: this.app.nivelAtualId, offset: o.offset }));
    this.pts = [];
    this.app.temp([]);
  }
  valor(txt) {
    const base = this.pts[this.pts.length - 1];
    if (!base) return;
    if (txt.includes(';')) {
      const [a, b] = txt.split(';').map(parseNum);
      if (isNaN(a) || isNaN(b)) return;
      const sx = this.ultimo ? Math.sign(this.ultimo.p[0] - base[0]) || 1 : 1, sy = this.ultimo ? Math.sign(this.ultimo.p[1] - base[1]) || 1 : 1;
      this.clicar(this.ret ? [base[0] + sx * a, base[1] + sy * b] : v2.add(base, [a, b]));
      return;
    }
    const v = parseNum(txt);
    if (v > 0 && this.ultimo) this.clicar(v2.add(base, v2.mul(v2.norm(v2.sub(this.ultimo.p, base)), v)));
  }
  tecla(e) {
    if (e.key === 'Enter') { this.criar(this.pts); return true; }
    if (e.key === 'Escape') { this.pts = []; this.app.temp([]); return true; }
    if (e.key.toLowerCase() === 'r') { this.ret = !this.ret; this.retGir = false; this.vara = false; this.pts = []; this.app.dica(this.ret ? 'Retângulo: dois cantos opostos · digite "6;4"' : 'Clique nos cantos da laje · R para retângulo'); return true; }
    return false;
  }
}

const retangulo = (a, b) => [a, [b[0], a[1]], b, [a[0], b[1]]];
// retângulo girado (ArchiCAD): a aresta a→b e a largura até o terceiro clique (perpendicular)
export function retanguloGirado(a, b, c) {
  const L = v2.dist(a, b); if (L < 1e-6) return [a, b, b, a];
  const n = v2.perp(v2.norm(v2.sub(b, a))), h = v2.dot(v2.sub(c, a), n);
  return [a, b, v2.add(b, v2.mul(n, h)), v2.add(a, v2.mul(n, h))];
}

// ---------- porta / janela ----------
class Abertura {
  constructor(app, kind) { this.app = app; this.kind = kind; this.flip = false; }
  ativar() { this.app.dica(this.kind === 'vao' ? 'Abertura: passe sobre uma parede e clique para abrir o vão (sem esquadria) · digite a distância da ponta' : `Passe sobre uma parede e clique para pôr a ${this.kind === 'door' ? 'porta' : 'janela'} · F inverte o lado · H troca a mão`); }
  desativar() { this.app.temp([]); }
  tipo() { return this.kind === 'door' ? this.app.opcoesPorta.type : this.kind === 'vao' ? this.app.opcoesVao.type : this.app.opcoesJanela.type; }
  achar(ev) {
    const app = this.app, z = app.nivelAtual().elevation;
    const r = app.renderer.noPlano(ev.x, ev.y, z);
    if (!r) return null;
    const p = [r[0], r[1]];
    let melhor = null;
    for (const w of app.modelo.paredes(app.nivelAtualId)) {
      const pr = projetar(w, p);
      const t = app.modelo.tipoParede(w.type).thickness;
      const tol = Math.max(t, (app.renderer.modo === 'planta' ? app.renderer.cam2.escala : app.renderer.cam.dist * 0.0015) * 14);
      if (pr.d < tol && (!melhor || pr.d < melhor.pr.d)) melhor = { w, pr };
    }
    if (!melhor) return null;
    const m = app.modelo.tipoAbertura(this.tipo());
    const L = caminho(melhor.w).L;
    let s = Math.round(melhor.pr.s / 0.05) * 0.05;
    s = Math.max(m.width / 2 + 0.05, Math.min(L - m.width / 2 - 0.05, s));
    if (L < m.width + 0.1) return null;
    return { w: melhor.w, s, m, lado: melhor.pr.lado };
  }
  mover(ev) {
    const a = this.achar(ev);
    this.ultimo = a;
    if (!a) { this.app.temp([]); this.app.vcb('', ''); return; }
    const z = this.app.nivelAtual().elevation;
    const cm = caminho(a.w), u = cm.T(a.s), c = cm.P(a.s), t = this.app.modelo.tipoParede(a.w.type).thickness;
    const n = v2.perp(u);
    const q = (su, sv) => v2.add(c, v2.add(v2.mul(u, su), v2.mul(n, sv)));
    const hw = a.m.width / 2, ht = t / 2 + 0.03;
    const pts = [q(-hw, -ht), q(hw, -ht), q(hw, ht), q(-hw, ht)];
    const zz = z + a.m.sill;
    const segs = pts.map((p, i) => [L3(p, zz), L3(pts[(i + 1) % 4], zz)]);
    const zt = z + a.m.sill + a.m.height;
    segs.push(...pts.map((p, i) => [L3(p, zt), L3(pts[(i + 1) % 4], zt)]), ...pts.map((p) => [L3(p, zz), L3(p, zt)]));
    this.app.temp([{ segs, cor: COR.sel }]);
    // distância até as pontas (como cota temporária)
    this.app.vcb('Da ponta', fmt(a.s - a.m.width / 2));
  }
  baixar() {
    const a = this.ultimo;
    if (!a) return;
    const lado = a.lado < 0;
    this.app.modelo.operar({ door: 'Porta', window: 'Janela', vao: 'Vão' }[this.kind], (d) => this.app.modelo.criarAbertura(d, a.w.id, this.tipo(), a.s, { flip: this.flip ? !lado : lado }));
  }
  valor(txt) {
    const v = parseNum(txt);
    const a = this.ultimo;
    if (!a || isNaN(v)) return;
    this.app.modelo.operar({ door: 'Porta', window: 'Janela', vao: 'Vão' }[this.kind], (d) => this.app.modelo.criarAbertura(d, a.w.id, this.tipo(), v + a.m.width / 2, {}));
  }
  tecla(e) {
    if (e.key.toLowerCase() === 'f') { this.flip = !this.flip; return true; }
    return false;
  }
}

// ---------- abertura (como a do ArchiCAD): vão sem esquadria na parede, ou furo na laje ----------
class AberturaVao {
  constructor(app) { this.app = app; this.parede = new Abertura(app, 'vao'); this.modo = 'parede'; this.a = null; }
  ativar() { this.a = null; if (this.modo === 'parede') this.parede.ativar(); else this.app.dica('Furo na laje (shaft, vão de escada): dois cantos opostos dentro da laje do nível · digite "1,2;2,8"'); }
  desativar() { this.a = null; this.parede.desativar(); this.app.vcb('', ''); }
  metodo(m) { this.modo = m; this.ativar(); }
  lajeEm(p) { const m = this.app.modelo; return m.elementos.find((e) => e.cls === 'slab' && e.level === this.app.nivelAtualId && m.visivel(e) && dentroPoligono(p, e.pts)); }
  mover(ev) {
    if (this.modo === 'parede') return this.parede.mover(ev);
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    this.ultimo = e;
    const z = this.app.nivelAtual().elevation, g = marcarEncaixe(this.app, e);
    if (this.a) {
      const r = retangulo(this.a, e.p);
      g.push({ segs: [...r.map((p, i) => [L3(p, z), L3(r[(i + 1) % 4], z)]), [L3(r[0], z), L3(r[2], z)], [L3(r[1], z), L3(r[3], z)]], cor: COR.sel });
      this.app.vcb('Lados', `${fmt(Math.abs(e.p[0] - this.a[0]))};${fmt(Math.abs(e.p[1] - this.a[1]))}`);
    }
    this.app.temp(g, e);
  }
  baixar(ev) {
    if (this.modo === 'parede') return this.parede.baixar(ev);
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (e) this.clicar(e.p);
  }
  clicar(p) {
    if (!this.a) { this.a = p; return; }
    const r = retangulo(this.a, p), c = v2.lerp(this.a, p, 0.5), laje = this.lajeEm(c), m = this.app.modelo;
    this.a = null; this.app.temp([]);
    if (!laje) { this.app.aviso('Desenhe o furo dentro de uma laje deste nível'); return; }
    if (!r.every((q) => dentroPoligono(q, laje.pts))) { this.app.aviso('O furo precisa ficar inteiro dentro da laje'); return; }
    m.operar('Furo na laje', (d) => m.furarLaje(d, laje.id, r));
    this.app.aviso(`Furo de ${fmt(Math.abs(p[0] - r[0][0]))} × ${fmt(Math.abs(p[1] - r[0][1]))} na laje`);
  }
  valor(txt) {
    if (this.modo === 'parede') return this.parede.valor(txt);
    if (!this.a || !txt.includes(';')) return;
    const [x, y] = txt.split(';').map(parseNum);
    if (isNaN(x) || isNaN(y)) return;
    const sx = this.ultimo ? Math.sign(this.ultimo.p[0] - this.a[0]) || 1 : 1, sy = this.ultimo ? Math.sign(this.ultimo.p[1] - this.a[1]) || 1 : 1;
    this.clicar([this.a[0] + sx * x, this.a[1] + sy * y]);
  }
  tecla(e) { if (e.key === 'Escape' && this.a) { this.a = null; this.app.temp([]); return true; } return this.modo === 'parede' ? this.parede.tecla(e) : false; }
}

// ---------- medir ----------
class Medir {
  constructor(app) { this.app = app; this.a = null; }
  ativar() { this.a = null; this.app.dica('Clique em dois pontos para medir · setas travam o eixo (↑ = altura, no 3D)'); }
  desativar() { this.app.temp([]); this.app.vcb('', ''); }
  dist(e) { const zb = this.a[2] ?? e.z; return Math.hypot(e.p[0] - this.a[0], e.p[1] - this.a[1], e.z - zb); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a, { vertical: true });
    if (!e) return;
    const segs = marcarEncaixe(this.app, e);
    if (this.a) {
      segs.push({ segs: [[[this.a[0], this.a[1], (this.a[2] ?? e.z) + 0.01], [e.p[0], e.p[1], e.z + 0.01]]], cor: e.eixo ? corEixo(e) : [0.1, 0.45, 0.85, 1] });
      this.app.vcb(e.eixo === 'z' ? 'Altura' : 'Distância', fmt(this.dist(e)));
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a, { vertical: true });
    if (!e) return;
    if (!this.a) { this.a = [e.p[0], e.p[1], e.z]; return; }
    this.app.aviso(`${e.eixo === 'z' ? 'Altura' : 'Distância'}: ${fmt(this.dist(e))} m`);
    this.a = null;
  }
  tecla(e) { if (e.key === 'Escape') { this.a = null; this.app.temp([]); return true; } return false; }
}
