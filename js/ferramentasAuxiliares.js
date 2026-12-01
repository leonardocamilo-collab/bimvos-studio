// Ferramentas da 0.6.4: Vista interna (Ponto de vista), Claraboia (Modelagem), Linha guia (Eixos e guias) e Escala (Desenho livre).

import { v2, fmt, parseNum } from './math.js';
import { encaixar, marcarEncaixe, L3, COR } from './tools.js';
import { dentroPoligono } from './model.js';
import { detectarAmbiente } from './ambientes.js';
import { cantosClaraboia } from './construcao.js';
import { escalar } from './edicao.js';

const AZUL = [0.04, 0.36, 0.71, 1];
const paraPlanta = (app) => { if (app.renderer.modo !== 'planta') app.modo('planta'); };

// ---------- Vista interna: um clique no ambiente → as quatro elevações das paredes dele ----------
export function vistasInternas(modelo, pts, nome, nivelId, norteGraus = 0) {
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  for (const q of pts) { mn = [Math.min(mn[0], q[0]), Math.min(mn[1], q[1])]; mx = [Math.max(mx[0], q[0]), Math.max(mx[1], q[1])]; }
  const nv = modelo.nivel(nivelId), z0 = nv.elevation, z1 = modelo.topoNivel(nivelId);
  const e = 0.05, caixa = [[mn[0], mn[1], z0], [mx[0], mx[1], z1]];
  const na = (norteGraus * Math.PI) / 180, norte = [-Math.sin(na), Math.cos(na)];
  const rumo = (dir) => { const ang = Math.atan2(dir[0] * norte[1] - dir[1] * norte[0], dir[0] * norte[0] + dir[1] * norte[1]) * 180 / Math.PI; return ['Norte', 'Nordeste', 'Leste', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste'][((Math.round(ang / 45) % 8) + 8) % 8]; };
  // cada vista olha para uma parede (dir) a partir da face oposta, cortando ali
  return [
    { dir: [0, 1], a: [mx[0], mn[1] + e], b: [mn[0], mn[1] + e] },
    { dir: [1, 0], a: [mn[0] + e, mn[1]], b: [mn[0] + e, mx[1]] },
    { dir: [0, -1], a: [mn[0], mx[1] - e], b: [mx[0], mx[1] - e] },
    { dir: [-1, 0], a: [mx[0] - e, mx[1]], b: [mx[0] - e, mn[1]] },
  ].map((v) => ({ a: v.a, b: v.b, name: `${nome} · parede ${rumo(v.dir)}`, caixa }));
}

export class VistaInterna {
  constructor(app) { this.app = app; }
  ativar() { paraPlanta(this.app); this.app.dica('Vista interna: clique dentro de um ambiente · saem as quatro elevações das paredes dele, em Elevações interiores'); }
  desativar() { this.app.temp([]); }
  mover(ev) { const e = encaixar(this.app, ev.x, ev.y); if (e) this.app.temp(marcarEncaixe(this.app, e), e); }
  baixar(ev) {
    const app = this.app, m = app.modelo, r = app.renderer.noPlano(ev.x, ev.y, app.nivelAtual().elevation);
    if (!r) return;
    const p = [r[0], r[1]];
    const zona = m.elementos.find((e) => e.cls === 'zone' && e.level === app.nivelAtualId && dentroPoligono(p, e.pts));
    let pts = zona?.pts, nome = zona ? zona.name : null;
    if (!pts) { const obs = app.ferramentas.lista.ambiente.obstaculos(); pts = detectarAmbiente(obs, p, obs.flat())?.pts; }
    if (!pts) { app.aviso('Clique dentro de um ambiente fechado por paredes'); return; }
    nome ||= `Ambiente ${m.elementos.filter((e) => e.cls === 'section' && e.kind === 'interna').length / 4 + 1}`;
    const vs = vistasInternas(m, pts, nome, app.nivelAtualId, m.doc.project?.northAngle || 0);
    let primeira;
    const grupo = 'VI' + Date.now().toString(36);
    m.operar('Vista interna', (d) => { for (const v of vs) { const id = m.criarCorte(d, v.a, v.b, { level: app.nivelAtualId, kind: 'interna', name: v.name }); d.elements[id].caixa = v.caixa; d.elements[id].grupo = grupo; primeira ||= id; } });
    app.aviso(`${nome}: quatro elevações interiores no Navegador`);
    app.abrirCorte(primeira);
  }
  valor() {}
}

// símbolo da vista interna na planta: quadrado no centro com quatro setas para as paredes
export function simboloInterna(caixa) {
  const [mn, mx] = caixa, c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2], s = 0.25, segs = [];
  const q = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([x, y]) => [c[0] + x, c[1] + y]);
  q.forEach((p, i) => segs.push([p, q[(i + 1) % 4]]));
  for (const d of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    const t = v2.add(c, v2.mul(d, s * 2)), n = v2.perp(d);
    segs.push([v2.add(c, v2.add(v2.mul(d, s), v2.mul(n, s * 0.6))), t], [v2.add(c, v2.add(v2.mul(d, s), v2.mul(n, -s * 0.6))), t]);
  }
  return segs;
}

// ---------- Claraboia: clique sobre uma cobertura ou uma laje ----------
export class Claraboia {
  constructor(app) { this.app = app; }
  ativar() { paraPlanta(this.app); this.app.dica('Claraboia: clique sobre uma cobertura (segue a água) ou uma laje (ganha o furo) · R gira 90°'); }
  desativar() { this.app.temp([]); }
  hostEm(p) {
    const m = this.app.modelo, nv = this.app.nivelAtualId;
    const roof = m.elementos.find((e) => e.cls === 'roof' && e.level === nv && m.visivel(e) && dentroPoligono(p, this.app.geos.get(e.id)?.contorno || e.pts));
    if (roof) return roof;
    const ord = m.niveisOrdenados(), i = ord.findIndex((l) => l.id === nv), cima = ord[i + 1]?.id;
    return m.elementos.find((e) => e.cls === 'slab' && (e.level === cima || e.level === nv) && m.visivel(e) && dentroPoligono(p, e.pts)) || null;
  }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y);
    if (!e) return;
    const o = this.app.opcoes06.skylight, cs = cantosClaraboia({ p: e.p, ...o });
    const host = this.hostEm(e.p);
    this.app.temp([...marcarEncaixe(this.app, e), { segs: cs.map((q, i) => [L3(q, e.z), L3(cs[(i + 1) % 4], e.z)]), cor: host ? COR.sel : [0.85, 0.3, 0.2, 1] }], e);
    this.app.vcb('Sobre', host ? (host.cls === 'roof' ? 'cobertura' : 'laje') : '—');
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y);
    if (!e) return;
    const host = this.hostEm(e.p);
    if (!host) { this.app.aviso('Ponha a claraboia sobre uma cobertura ou uma laje'); return; }
    const m = this.app.modelo, o = this.app.opcoes06.skylight;
    m.operar('Claraboia', (d) => m.criarClaraboia(d, e.p, { level: this.app.nivelAtualId, host: host.id, ...o }));
  }
  valor() {}
  tecla(e) { if (e.key.toLowerCase() === 'r') { const o = this.app.opcoes06.skylight; o.rot = ((o.rot || 0) + 90) % 360; return true; } return false; }
}

// ---------- Linha guia: dois pontos; os encaixes passam a usar as guias e os cruzamentos ----------
export const GUIA_L = 60;
export function segmentosGuia(g, tracos = true) {
  const u = v2.norm(v2.sub(g.b, g.a)), c = g.a, segs = [];
  if (!tracos) return [[v2.add(c, v2.mul(u, -GUIA_L)), v2.add(c, v2.mul(u, GUIA_L))]];
  for (let s = -GUIA_L; s < GUIA_L; s += 0.5) segs.push([v2.add(c, v2.mul(u, s)), v2.add(c, v2.mul(u, s + 0.3))]);
  return segs;
}
export class LinhaGuia {
  constructor(app) { this.app = app; this.a = null; }
  ativar() { paraPlanta(this.app); this.a = null; this.app.dica('Linha guia: clique em dois pontos (ou num ponto e digite o ângulo) · a guia é infinita e os encaixes a usam · Vista → Apagar guias'); }
  desativar() { this.a = null; this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    this.ultimo = e;
    const g = marcarEncaixe(this.app, e);
    if (this.a && v2.dist(this.a, e.p) > 0.01) { g.push({ segs: segmentosGuia({ a: this.a, b: e.p }).map(([p, q]) => [L3(p, e.z), L3(q, e.z)]), cor: AZUL }); this.app.vcb('Ângulo', fmt(Math.atan2(e.p[1] - this.a[1], e.p[0] - this.a[0]) * 180 / Math.PI, 1) + '°'); }
    this.app.temp(g, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    if (!this.a) { this.a = e.p; return; }
    if (v2.dist(this.a, e.p) < 0.01) return;
    this.criar(this.a, e.p);
  }
  criar(a, b) { const m = this.app.modelo; m.operar('Linha guia', (d) => m.criarGuia(d, a, b, { level: this.app.nivelAtualId })); this.a = null; this.app.temp([]); }
  valor(txt) {
    if (!this.a) return;
    const ang = parseNum(String(txt).replace('°', ''));
    if (!isNaN(ang)) { const r = (ang * Math.PI) / 180; this.criar(this.a, v2.add(this.a, [Math.cos(r), Math.sin(r)])); }
  }
  tecla(e) { if (e.key === 'Escape' && this.a) { this.a = null; this.app.temp([]); return true; } return false; }
}

// ---------- Escala: com a seleção, clique na base e digite o fator (2 · 0,5 · 150%) ----------
export class Escala {
  constructor(app) { this.app = app; this.base = null; }
  ativar() { this.base = null; this.app.dica(this.app.selecao.size ? 'Escala: clique no ponto-base e digite o fator (2 · 0,5 · 150%) · ou clique num segundo ponto e digite o novo comprimento' : 'Escala: selecione os elementos primeiro (Seta)'); }
  desativar() { this.base = null; this.ref = null; this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.base);
    if (!e) return;
    this.ultimo = e;
    const g = marcarEncaixe(this.app, e);
    if (this.base) g.push({ segs: [[L3(this.base, e.z), L3(e.p, e.z)]], cor: AZUL });
    if (this.ref) this.app.vcb('Novo comprimento', fmt(v2.dist(this.base, e.p)));
    else if (this.base) this.app.vcb('Fator', '');
    this.app.temp(g, e);
  }
  baixar(ev) {
    if (!this.app.selecao.size) { this.app.aviso('Selecione os elementos e volte à Escala'); return; }
    const e = encaixar(this.app, ev.x, ev.y, this.base);
    if (!e) return;
    if (!this.base) { this.base = e.p; this.app.dica('Escala: digite o fator e Enter · ou clique num ponto de referência e digite o novo comprimento'); return; }
    if (!this.ref) { this.ref = e.p; return; }
    const k = v2.dist(this.base, e.p) / Math.max(1e-6, v2.dist(this.base, this.ref));
    this.aplicar(k);
  }
  aplicar(k) {
    if (!(k > 0) || Math.abs(k - 1) < 1e-9) return;
    const m = this.app.modelo, ids = [...this.app.selecao], base = this.base;
    m.operar('Escala', (d) => escalar(d, ids, base, k));
    this.app.aviso(`Escala ${fmt(k, 3)} aplicada a ${ids.length} elemento${ids.length > 1 ? 's' : ''}`);
    this.base = null; this.ref = null; this.app.temp([]);
  }
  valor(txt) {
    if (!this.base) return;
    const t = String(txt).trim();
    if (this.ref) { const L = parseNum(t); if (L > 0) this.aplicar(L / v2.dist(this.base, this.ref)); return; }
    const k = t.endsWith('%') ? parseNum(t.slice(0, -1)) / 100 : parseNum(t);
    this.aplicar(k);
  }
  tecla(e) { if (e.key === 'Escape' && this.base) { this.base = null; this.ref = null; this.app.temp([]); return true; } return false; }
}

// ---------- Superfície NURBS: dois cantos em planta; a forma (onda, sela, cúpula) e a altura ficam em Informações ----------
import { exemplo } from './parametrico.js';
import { abrirNos } from './ui/nos.js';
export class SuperficieNurbs {
  constructor(app) { this.app = app; this.a = null; }
  ativar() { paraPlanta(this.app); this.a = null; this.app.dica('Superfície NURBS: dois cantos opostos em planta · digite "8;4" · a forma e a altura ficam em Informações'); }
  desativar() { this.a = null; this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    this.ultimo = e;
    const g = marcarEncaixe(this.app, e);
    if (this.a) { const r = [this.a, [e.p[0], this.a[1]], e.p, [this.a[0], e.p[1]]]; g.push({ segs: r.map((q, i) => [L3(q, e.z), L3(r[(i + 1) % 4], e.z)]), cor: COR.sel }); this.app.vcb('Lados', `${fmt(Math.abs(e.p[0] - this.a[0]))};${fmt(Math.abs(e.p[1] - this.a[1]))}`); }
    this.app.temp(g, e);
  }
  baixar(ev) { const e = encaixar(this.app, ev.x, ev.y, this.a); if (e) this.clicar(e.p); }
  clicar(p) {
    if (!this.a) { this.a = p; return; }
    const x0 = Math.min(this.a[0], p[0]), y0 = Math.min(this.a[1], p[1]), w = Math.abs(p[0] - this.a[0]), d = Math.abs(p[1] - this.a[1]);
    this.a = null; this.app.temp([]);
    if (w < 0.2 || d < 0.2) return;
    const m = this.app.modelo;
    const id = m.operar('Superfície NURBS', (dd) => m.criarNurbs(dd, [x0, y0], w, d, { level: this.app.nivelAtualId, ...this.app.opcoes06.nurbs }));
    this.app.ferramentas.usar('selecionar'); this.app.selecionar(id);
  }
  valor(txt) {
    if (!this.a || !String(txt).includes(';')) return;
    const [x, y] = String(txt).split(';').map(parseNum);
    if (!(x > 0) || !(y > 0)) return;
    const sx = this.ultimo ? Math.sign(this.ultimo.p[0] - this.a[0]) || 1 : 1, sy = this.ultimo ? Math.sign(this.ultimo.p[1] - this.a[1]) || 1 : 1;
    this.clicar([this.a[0] + sx * x, this.a[1] + sy * y]);
  }
  tecla(e) { if (e.key === 'Escape' && this.a) { this.a = null; this.app.temp([]); return true; } return false; }
}

// ---------- Nós paramétricos: abre o editor do elemento paramétrico selecionado, ou cria um a partir da seleção ----------
export class Nos {
  constructor(app) { this.app = app; }
  ativar() {
    const app = this.app, m = app.modelo, sel = [...app.selecao].map((id) => m.el(id)).filter(Boolean);
    const voltar = () => setTimeout(() => app.ferramentas.usar('selecionar'), 0);
    const prm = sel.find((e) => e.cls === 'param');
    if (prm) { voltar(); abrirNos(app, prm.id); return; }
    const w = sel.find((e) => e.cls === 'wall' && Math.abs(e.bulge || 0) < 1e-4), s = sel.find((e) => e.cls === 'nurbs');
    if (!w && !s) { app.aviso('Nós paramétricos: selecione uma parede reta ou uma superfície NURBS (ou um elemento paramétrico) e chame os Nós'); voltar(); return; }
    let def;
    if (w) {
      const u = v2.norm(v2.sub(w.b, w.a)), c = v2.lerp(w.a, w.b, 0.5), z = m.nivel(w.level).elevation + m.alturaParede(w) / 2;
      const ps = m.paredes(w.level).flatMap((x) => [x.a, x.b]), cc = ps.reduce((acc, q) => [acc[0] + q[0] / ps.length, acc[1] + q[1] / ps.length], [0, 0]);
      const nn = v2.mul(v2.perp(u), v2.dot(v2.sub(c, cc), v2.perp(u)) >= 0 ? 1 : -1); // para fora
      const pt = v2.add(c, v2.mul(nn, 2));
      def = exemplo('brisesAtrator', { parede: w.id, ponto: [Math.round(pt[0] * 100) / 100, Math.round(pt[1] * 100) / 100, Math.round(z * 100) / 100] });
    } else def = exemplo('brisesSuperficie', { nurbs: s.id });
    const id = m.operar('Fachada paramétrica', (d) => m.criarParam(d, def, { level: (w || s).level }));
    voltar();
    app.selecionar(id);
    abrirNos(app, id);
    app.aviso(`${def.nome}: mexa nos deslizadores e veja o modelo mudar`);
  }
  mover() {} baixar() {} valor() {}
}

// ---------- Sistema de grelha: abre o diálogo (espaçamentos, nomes, ângulo, origem) ----------
export class Grelha {
  constructor(app) { this.app = app; }
  ativar() { setTimeout(() => this.app.ferramentas.usar('selecionar'), 0); this.app.ui.dialogoGrelha(); }
}

// ---------- Siga-me: perfil varrido por um caminho (contorno de um elemento selecionado ou pontos clicados) ----------
export class SigaMe {
  constructor(app) { this.app = app; this.pts = []; }
  ativar() {
    const app = this.app, m = app.modelo, o = app.opcoes06.sweep;
    this.pts = [];
    const sel = [...app.selecao].map((id) => m.el(id)).filter((e) => e && ['mass', 'slab', 'roof', 'zone', 'railing', 'guia', 'sweep'].includes(e.cls) && (e.pts || e.caminho || e.a));
    if (sel.length) {
      const ids = m.operar('Siga-me', (d) => sel.map((e) => {
        let caminho, fechado = true, z = o.z || 0;
        if (e.cls === 'railing') { caminho = e.pts; fechado = false; }
        else if (e.cls === 'guia') { caminho = [e.a, e.b]; fechado = false; }
        else if (e.cls === 'sweep') { caminho = e.caminho; fechado = e.fechado; }
        else caminho = e.pts;
        if (e.cls === 'mass') z += (e.z || 0) + Math.max(0, e.h || 0);
        if (e.cls === 'slab') z += e.offset || 0;
        const lado = o.lado; // por dentro: platibanda sobre a borda da laje, rodapé dentro do ambiente
        return m.criarVarredura(d, caminho, { level: e.level, fechado, z, kind: o.kind, w: o.w, h: o.h, lado, material: o.material });
      }));
      app.aviso(`Siga-me: ${ids.length} peça${ids.length > 1 ? 's' : ''} (${o.kind}) pelo contorno`);
      app.selecao = new Set(ids); app.selecionar(null, true);
      setTimeout(() => app.ferramentas.usar('selecionar'), 0);
      return;
    }
    paraPlanta(app);
    app.dica('Siga-me: clique os pontos do caminho · clique no primeiro para fechar · Enter termina aberto · ou selecione uma forma, laje, cobertura ou ambiente antes');
  }
  desativar() { this.pts = []; this.app.temp([]); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.pts[this.pts.length - 1]);
    if (!e) return;
    const g = marcarEncaixe(this.app, e), z = e.z;
    const P = [...this.pts, e.p];
    if (P.length > 1) g.push({ segs: P.slice(1).map((q, i) => [L3(P[i], z), L3(q, z)]), cor: AZUL });
    this.app.temp(g, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.pts[this.pts.length - 1]);
    if (!e) return;
    if (this.pts.length > 2 && v2.dist(e.p, this.pts[0]) < 0.05) { this.criar(true); return; }
    if (this.pts.length && v2.dist(e.p, this.pts[this.pts.length - 1]) < 0.01) return;
    this.pts.push(e.p);
  }
  criar(fechado) {
    if (this.pts.length < 2) return;
    const app = this.app, m = app.modelo, o = app.opcoes06.sweep, pts = this.pts;
    const id = m.operar('Siga-me', (d) => m.criarVarredura(d, pts, { level: app.nivelAtualId, fechado, z: o.z || 0, kind: o.kind, w: o.w, h: o.h, lado: o.lado, material: o.material }));
    this.pts = []; app.temp([]);
    app.aviso(`Siga-me: ${fechado ? 'caminho fechado' : 'caminho aberto'}`);
    return id;
  }
  tecla(e) {
    if (e.key === 'Enter' && this.pts.length > 1) { this.criar(false); return true; }
    if (e.key === 'Escape' && this.pts.length) { this.pts = []; this.app.temp([]); return true; }
    if (e.key === 'Backspace' && this.pts.length) { this.pts.pop(); return true; }
    return false;
  }
}
