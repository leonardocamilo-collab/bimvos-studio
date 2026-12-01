// Ferramentas das seções Documentação e Ponto de vista (0.6.2):
// Cota de nível, Texto, Etiqueta, Cota radial, Cota de ângulo e Câmera. A Elevação é o Corte sem cortar (tools.js).

import { v2, fmt, parseNum } from './math.js';
import { encaixar, marcarEncaixe, L3, COR } from './tools.js';
import { desenhoAnotacao, cotaNoPonto } from './anotacoes.js';

const AZUL = [0.04, 0.36, 0.71, 1];
const paraPlanta = (app) => { if (app.renderer.modo !== 'planta') app.modo('planta'); };
const previa = (app, anot, e) => {
  const z = app.nivelAtual().elevation, da = desenhoAnotacao(app.modelo, app.geos, { level: app.nivelAtualId, ...anot });
  app.temp([...marcarEncaixe(app, e), { segs: da.segs.map(([p, q]) => [L3(p, z), L3(q, z)]), cor: AZUL }], e);
  return da;
};
const criar = (app, nome, kind, props, selecionar = false) => {
  const m = app.modelo;
  const id = m.operar(nome, (d) => m.criarAnotacao(d, kind, { level: app.nivelAtualId, ...props }));
  if (selecionar) { app.ferramentas.usar('selecionar'); app.selecionar(id); }
  return id;
};

// ---------- Cota de nível: lê o topo da laje sob o ponto (ou o nível) ----------
export class CotaNivel {
  constructor(app) { this.app = app; this.z = null; }
  ativar() { paraPlanta(this.app); this.app.dica('Cota de nível: clique no piso · lê o topo da laje ali (ou o nível) · digite uma cota para fixar'); }
  desativar() { this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y);
    if (!e) return;
    const z = this.z ?? cotaNoPonto(this.app.modelo, this.app.geos, this.app.nivelAtualId, e.p);
    previa(this.app, { kind: 'nivel', p: e.p, z, tam: 0.22 }, e);
    this.app.vcb('Cota', fmt(z));
  }
  baixar(ev) { const e = encaixar(this.app, ev.x, ev.y); if (e) criar(this.app, 'Cota de nível', 'nivel', { p: e.p, z: this.z, tam: 0.22 }); }
  valor(txt) { const v = parseNum(txt); this.z = isNaN(v) ? null : v; this.app.aviso(this.z == null ? 'Cota automática (topo da laje)' : `Cota fixa em ${fmt(this.z)}`); }
  tecla(e) { if (e.key === 'Escape' && this.z != null) { this.z = null; return true; } return false; }
}

// ---------- Texto: clique, escreva em Informações ----------
export class Texto {
  constructor(app) { this.app = app; }
  ativar() { this.corte = noCorte(this.app); if (!this.corte) paraPlanta(this.app); this.app.dica(`Texto${this.corte ? ' no corte' : ''}: clique onde vai o texto · escreva em Informações · a altura é em metros do desenho (0,25 = 5 mm em 1:50)`); }
  desativar() { this.app.temp([]); }
  mover(ev) { const e = encaixarVista(this, ev); if (e) previaVista(this, { kind: 'texto', p: e.p, txt: 'Texto', tam: 0.25 }, e); }
  baixar(ev) {
    const e = encaixarVista(this, ev);
    if (!e) return;
    criar(this.app, 'Texto', 'texto', { vista: this.corte || undefined, p: e.p, txt: 'Texto', tam: 0.25 }, true);
    setTimeout(() => { const x = document.querySelector('#e6_txt'); if (x) { x.focus(); x.select(); } }, 30);
  }
  valor() {}
}

// ---------- Etiqueta: clique no elemento e onde vai o texto (lê a informação do elemento) ----------
// no corte aberto: o ponto vem do plano do corte, em (s, z); a anotação pertence à vista (e.vista)
const noCorte = (app) => app.renderer.modo === 'corte' && app.vistaAtual ? app.vistaAtual.id : null;
const encaixarVista = (t, ev) => { if (!t.corte) return encaixar(t.app, ev.x, ev.y); const q = t.app.noCorte(ev.x, ev.y); return q ? { p: [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100], z: 0, corte: true } : null; };
const previaVista = (t, anot, e) => {
  if (!t.corte) return previa(t.app, anot, e);
  const da = desenhoAnotacao(t.app.modelo, t.app.geos, { level: t.app.nivelAtualId, ...anot });
  t.app.temp([{ segs: da.segs.map(([p, q]) => [t.app.corteP3(p), t.app.corteP3(q)]), cor: AZUL }]); return da;
};
export class Etiqueta {
  constructor(app) { this.app = app; this.ref = null; this.a = null; this.pts = []; }
  ativar() { this.corte = noCorte(this.app); if (!this.corte) paraPlanta(this.app); this.ref = null; this.a = null; this.pts = []; this.app.dica('Rótulo: clique num elemento (ou num ponto vazio, para texto livre) e depois onde vai o texto · Shift no clique faz uma quebra na linha · o texto lê o elemento e se atualiza sozinho'); }
  desativar() { this.ref = null; this.a = null; this.pts = []; this.app.temp([]); this.app.hover(null); }
  mover(ev) {
    const e = encaixarVista(this, ev);
    if (!e) return;
    if (!this.a) { this.app.hover(this.app.renderer.escolher(ev.x, ev.y)); if (!this.corte) this.app.temp(marcarEncaixe(this.app, e), e); return; }
    previaVista(this, { kind: 'etiqueta', ref: this.ref, p: this.a, pts: this.pts, q: e.p, tam: 0.2, conteudo: this.ref ? (this.app.opcoesRotulo?.conteudo || 'auto') : 'livre', txt: this.ref ? '' : 'Texto' }, e);
  }
  baixar(ev) {
    const e = encaixarVista(this, ev);
    if (!this.a) {
      const id = this.app.renderer.escolher(ev.x, ev.y);
      const ab = id && this.app.aberturaEm(ev.x, ev.y);
      this.ref = id ? (ab && ab.parede === id ? ab.id : id) : null;
      this.a = e?.p || null; this.pts = [];
      this.app.hover(null);
      return;
    }
    if (!e) return;
    if (ev.shiftKey) { this.pts.push(e.p); return; } // quebra na linha de chamada
    const livre = !this.ref;
    criar(this.app, 'Rótulo', 'etiqueta', { vista: this.corte || undefined, ref: this.ref, p: this.a, pts: this.pts.length ? this.pts : undefined, q: e.p, tam: 0.2, conteudo: livre ? 'livre' : (this.app.opcoesRotulo?.conteudo || 'auto'), txt: livre ? 'Texto' : '' });
    if (livre) this.app.aviso('Rótulo de texto livre: edite o texto em Informações (| quebra a linha)');
    this.ref = null; this.a = null; this.pts = []; this.app.temp([]);
  }
  valor() {}
  tecla(e) { if (e.key === 'Escape' && this.a) { this.ref = null; this.a = null; this.pts = []; this.app.temp([]); return true; } return false; }
}

// ---------- Cota radial: clique numa parede curva ----------
export class CotaRaio {
  constructor(app) { this.app = app; }
  ativar() { paraPlanta(this.app); this.app.dica('Cota radial: clique numa parede curva'); }
  desativar() { this.app.temp([]); this.app.hover(null); }
  achar(ev) { const id = this.app.renderer.escolher(ev.x, ev.y), w = id && this.app.modelo.el(id); return w && w.cls === 'wall' && Math.abs(w.bulge || 0) > 1e-4 ? w : null; }
  mover(ev) { const w = this.achar(ev); this.app.hover(w?.id || null); if (w) previa(this.app, { kind: 'raio', ref: w.id, tam: 0.22 }, null); else this.app.temp([]); }
  baixar(ev) { const w = this.achar(ev); if (w) criar(this.app, 'Cota radial', 'raio', { ref: w.id, tam: 0.22 }); else this.app.aviso('Clique numa parede curva'); }
  valor() {}
}

// ---------- Cota de ângulo: vértice, primeiro e segundo lado ----------
export class CotaAngulo {
  constructor(app) { this.app = app; this.pts = []; }
  ativar() { paraPlanta(this.app); this.pts = []; this.app.dica('Cota de ângulo: clique no vértice, depois num ponto de cada lado'); }
  desativar() { this.pts = []; this.app.temp([]); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.pts[0] || null);
    if (!e) return;
    const [c, a] = this.pts;
    if (c && a) { const da = previa(this.app, { kind: 'angulo', p: c, a, b: e.p, tam: 0.22 }, e); if (da.graus != null) this.app.vcb('Ângulo', fmt(da.graus, 1) + '°'); }
    else if (c) this.app.temp([...marcarEncaixe(this.app, e), { segs: [[L3(c, e.z), L3(e.p, e.z)]], cor: AZUL }], e);
    else this.app.temp(marcarEncaixe(this.app, e), e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.pts[0] || null);
    if (!e) return;
    this.pts.push(e.p);
    if (this.pts.length === 3) { const [c, a, b] = this.pts; criar(this.app, 'Cota de ângulo', 'angulo', { p: c, a, b, tam: 0.22 }); this.pts = []; this.app.temp([]); }
  }
  valor() {}
  tecla(e) { if (e.key === 'Escape' && this.pts.length) { this.pts = []; this.app.temp([]); return true; } return false; }
}

// ---------- Câmera: o olho e para onde olha, na planta → vista 3D salva no Mapa de Vistas ----------
export function camDeCamera(pos, alvo, z) {
  const d = Math.max(0.3, v2.dist(pos, alvo));
  const dir = v2.norm(v2.sub(pos, alvo));
  return { alvo: [alvo[0], alvo[1], z], dist: d, yaw: Math.atan2(dir[1], dir[0]), pitch: 0, fov: 1.0 };
}
export function simboloCamera(pos, alvo) {
  const u = v2.norm(v2.sub(alvo, pos)), n = v2.perp(u), s = 0.25;
  const P = (x, y) => v2.add(pos, v2.add(v2.mul(u, x), v2.mul(n, y)));
  const corpo = [P(-s, -s * 0.7), P(s * 0.4, -s * 0.7), P(s * 0.4, s * 0.7), P(-s, s * 0.7)];
  const segs = corpo.map((p, i) => [p, corpo[(i + 1) % 4]]);
  const L = Math.min(3, v2.dist(pos, alvo)), a = 0.5; // abertura de ~57°
  segs.push([P(s * 0.4, 0), P(L, L * Math.tan(a))], [P(s * 0.4, 0), P(L, -L * Math.tan(a))]);
  return segs;
}

export class Camera {
  constructor(app) { this.app = app; this.pos = null; }
  ativar() { paraPlanta(this.app); this.pos = null; this.app.dica('Câmera: clique onde está o olho e depois para onde ele olha · altura de 1,60 m · a vista vai para o Mapa de Vistas'); }
  desativar() { this.pos = null; this.app.temp([]); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.pos);
    if (!e) return;
    const g = marcarEncaixe(this.app, e);
    if (this.pos && v2.dist(this.pos, e.p) > 0.3) g.push({ segs: simboloCamera(this.pos, e.p).map(([p, q]) => [L3(p, e.z), L3(q, e.z)]), cor: AZUL });
    this.app.temp(g, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.pos);
    if (!e) return;
    if (!this.pos) { this.pos = e.p; return; }
    if (v2.dist(this.pos, e.p) < 0.3) return;
    const app = this.app, m = app.modelo, pos = this.pos, alvo = e.p, z = app.nivelAtual().elevation + 1.6;
    const camadas = Object.fromEntries(m.doc.layers.map((l) => [l.id, l.visible !== false]));
    const n = (m.doc.views || []).filter((v) => v.pos).length + 1;
    const id = m.operar('Câmera', (d) => { d.views ||= []; const vid = 'V' + d.seq++; d.views.push({ id: vid, name: `Câmera ${n}`, modo: '3d', cam: camDeCamera(pos, alvo, z), pos, alvo, level: app.nivelAtualId, layers: camadas }); return vid; });
    this.pos = null; app.temp([]);
    app.ui.abaNav = 'vistas';
    app.abrirVista(id);
    app.aviso(`Câmera ${n}: vista do olho a 1,60 m · está no Mapa de Vistas`);
  }
  valor() {}
  tecla(e) { if (e.key === 'Escape' && this.pos) { this.pos = null; this.app.temp([]); return true; } return false; }
}
