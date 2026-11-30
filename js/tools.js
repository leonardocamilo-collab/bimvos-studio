// Ferramentas: selecionar (com alças), mover, parede (reta e arco), laje, porta, janela, medir.
// Encaixes como no SketchUp: ponta, meio, na parede, eixos x/y; medida digitada (Enter).

import { v2, closestOnSegment, fmt, parseNum } from './math.js';
import { caminho, projetar } from './geom.js';

const TOL_PX = 12;
const COR = { prev: [0.1, 0.1, 0.12, 1], eixoX: [0.85, 0.2, 0.15, 1], eixoY: [0.15, 0.6, 0.2, 1], sel: [0.45, 0.68, 0.0, 1], guia: [0.4, 0.4, 0.45, 0.6] };

export class Ferramentas {
  constructor(app) {
    this.app = app;
    this.atual = null;
    this.lista = {
      selecionar: new Selecionar(app), mover: new Mover(app), parede: new Parede(app), laje: new Laje(app),
      porta: new Abertura(app, 'door'), janela: new Abertura(app, 'window'), medir: new Medir(app),
    };
  }

  usar(nome) {
    if (this.atual) this.atual.desativar?.();
    this.nomeAtual = nome;
    this.atual = this.lista[nome];
    this.atual.ativar?.();
    this.app.ui.ferramentaMudou(nome);
    this.app.pedirDesenho();
  }
}

// ---------- encaixes ----------
export function encaixar(app, x, y, base = null, opcoes = {}) {
  const r = app.renderer;
  const z = app.nivelAtual().elevation;
  const p3 = r.noPlano(x, y, z);
  if (!p3) return null;
  let p = [p3[0], p3[1]];
  const tela = (q) => r.naTela([q[0], q[1], z]);
  const dpx = (q) => { const t = tela(q); return Math.hypot(t[0] - x, t[1] - y); };
  let melhor = null;
  const prop = (q, tipo, rotulo, prio) => {
    const d = dpx(q);
    if (d < TOL_PX && (!melhor || prio > melhor.prio || (prio === melhor.prio && d < melhor.d))) melhor = { p: q, tipo, rotulo, d, prio };
  };
  const nivel = app.nivelAtualId;
  const paredes = app.modelo.paredes(nivel).filter((w) => !(opcoes.ignorar || []).includes(w.id));
  for (const w of paredes) {
    prop(w.a, 'ponta', 'Ponta', 3);
    prop(w.b, 'ponta', 'Ponta', 3);
    const cm = caminho(w);
    prop(cm.P(cm.L / 2), 'meio', 'Meio', 2);
  }
  for (const s of app.modelo.elementos.filter((e) => e.cls === 'slab' && e.level === nivel)) s.pts.forEach((q) => prop(q, 'ponta', 'Canto da laje', 3));
  if (opcoes.extra) opcoes.extra.forEach((q) => prop(q, 'ponta', 'Ponto', 3));
  if (!melhor) {
    for (const w of paredes) {
      const pr = projetar(w, p);
      const d = dpx(pr.ponto);
      if (d < TOL_PX * 0.8 && (!melhor || d < melhor.d)) melhor = { p: pr.ponto, tipo: 'naParede', rotulo: 'Na parede', d, prio: 1, parede: w.id };
    }
  }
  let eixo = null;
  if (melhor) p = melhor.p;
  else if (base) {
    // trava nos eixos quando quase alinhado (ou com Shift na direção travada)
    const dv = v2.sub(p, base), L = v2.len(dv);
    if (L > 1e-6) {
      const ang = Math.atan2(dv[1], dv[0]);
      const cands = [[0, 'x'], [Math.PI / 2, 'y'], [Math.PI, 'x'], [-Math.PI / 2, 'y']];
      for (const [a, nome] of cands) {
        let da = Math.abs(ang - a); da = Math.min(da, 2 * Math.PI - da);
        if (da < 0.06) { eixo = nome; p = v2.add(base, v2.mul([Math.cos(a), Math.sin(a)], L)); break; }
      }
      // perto de alinhar com a ponta de outra parede (guia)
      if (!eixo) {
        for (const w of paredes) for (const q of [w.a, w.b]) {
          if (Math.abs(q[0] - p[0]) < 4 * r.cam2.escala * 3 && dpx([q[0], p[1]]) < 8) { p = [q[0], p[1]]; melhor = { p, tipo: 'guia', rotulo: 'Alinhado', guia: q, prio: 0 }; break; }
        }
      }
    }
  }
  if (!melhor && !eixo) p = [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]; // 1 cm
  return { p, z, tipo: melhor?.tipo || (eixo ? 'eixo' : 'livre'), rotulo: melhor?.rotulo || (eixo ? (eixo === 'x' ? 'No eixo vermelho' : 'No eixo verde') : ''), eixo, parede: melhor?.parede, guia: melhor?.guia };
}

const L3 = (p, z) => [p[0], p[1], z + 0.01];
function cruz(p, z, k) { return [[L3([p[0] - k, p[1]], z), L3([p[0] + k, p[1]], z)], [L3([p[0], p[1] - k], z), L3([p[0], p[1] + k], z)]]; }
function tamanhoCruz(app) { return app.renderer.modo === 'planta' ? app.renderer.cam2.escala * 6 : app.renderer.cam.dist * 0.008; }
function marcarEncaixe(app, e) {
  const segs = [];
  if (!e) return segs;
  const k = tamanhoCruz(app);
  segs.push({ segs: cruz(e.p, e.z, k), cor: e.tipo === 'ponta' ? [0.1, 0.55, 0.15, 1] : e.tipo === 'meio' ? [0.1, 0.45, 0.85, 1] : e.tipo === 'naParede' ? [0.85, 0.35, 0.1, 1] : [0.2, 0.2, 0.22, 0.8] });
  if (e.guia) segs.push({ segs: [[L3(e.guia, e.z), L3(e.p, e.z)]], cor: COR.guia });
  return segs;
}

// ---------- selecionar (com alças nas pontas das paredes) ----------
class Selecionar {
  constructor(app) { this.app = app; this.alca = null; }
  ativar() { this.app.dica('Clique para selecionar · Shift soma · arraste as pontas da parede · Delete apaga'); }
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
    app.canvas.style.cursor = al ? 'grab' : '';
    if (!al) app.hover(app.renderer.escolher(ev.x, ev.y));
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
  baixar(ev) {
    if (this.alca) { this.arrasto = { ...this.alca }; return true; }
    const id = this.app.renderer.escolher(ev.x, ev.y);
    this.app.selecionar(id, ev.shiftKey);
    this.mostrarAlcas();
    return false;
  }
  soltar() {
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
  constructor(app) { this.app = app; this.base = null; }
  ativar() { this.base = null; this.app.dica(this.app.selecao.size ? 'Clique no ponto base e depois no destino · digite a distância' : 'Selecione o que vai mover e use M'); }
  desativar() { this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.base);
    if (!e) return;
    this.ultimo = e;
    const segs = marcarEncaixe(this.app, e);
    if (this.base) {
      segs.push({ segs: [[L3(this.base, e.z), L3(e.p, e.z)]], cor: e.eixo === 'x' ? COR.eixoX : e.eixo === 'y' ? COR.eixoY : COR.prev });
      this.app.vcb('Distância', fmt(v2.dist(this.base, e.p)));
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.base);
    if (!e || !this.app.selecao.size) return;
    if (!this.base) { this.base = e.p; return; }
    this.aplicar(v2.sub(e.p, this.base));
  }
  aplicar(dv) {
    const ids = new Set(this.app.selecao);
    this.app.modelo.operar('Mover', (d) => {
      for (const id of ids) {
        const el = d.elements[id];
        if (!el) continue;
        if (el.cls === 'wall') { el.a = v2.add(el.a, dv); el.b = v2.add(el.b, dv); }
        else if (el.cls === 'slab') el.pts = el.pts.map((q) => v2.add(q, dv));
        else if (el.cls === 'opening' && !ids.has(el.wall)) {
          const w = d.elements[el.wall];
          const T = v2.norm(v2.sub(w.b, w.a));
          el.s = Math.max(0, el.s + v2.dot(dv, T));
        }
      }
    });
    this.base = null;
    this.app.vcb('', '');
  }
  valor(txt) {
    const v = parseNum(txt);
    if (!this.base || !this.ultimo || !(v > 0)) return;
    const dir = v2.norm(v2.sub(this.ultimo.p, this.base));
    this.aplicar(v2.mul(dir, v));
  }
  tecla(e) { if (e.key === 'Escape') { this.base = null; this.app.temp([]); return true; } return false; }
}

// ---------- parede ----------
class Parede {
  constructor(app) { this.app = app; this.pts = []; this.arco = false; this.fase = 0; }
  ativar() { this.reiniciar(); }
  desativar() { this.reiniciar(); this.app.temp([]); this.app.vcb('', ''); }
  reiniciar() {
    this.pts = []; this.fase = 0; this.fim = null;
    this.app.dica(this.arco ? 'Arco: clique no começo, no fim e depois na curvatura · A volta para reta' : 'Clique para começar · clique para cada canto · Esc termina · A para arco · digite o comprimento');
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
    const segs = marcarEncaixe(this.app, e);
    if (base) {
      const cor = e.eixo === 'x' ? COR.eixoX : e.eixo === 'y' ? COR.eixoY : COR.prev;
      segs.push({ segs: faixaParede(base, e.p, this.app.modelo.tipoParede(this.opcoes().type).thickness, z), cor });
      this.app.vcb('Comprimento', fmt(v2.dist(base, e.p)));
    }
    this.app.temp(segs, e);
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
    const base = this.pts[this.pts.length - 1];
    if (base && v2.dist(base, p) < 0.01) return;
    if (base) {
      this.criar(base, p, 0);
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
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base, { extra: this.pts });
    if (!e) return;
    this.ultimo = e;
    const z = this.app.nivelAtual().elevation;
    const segs = marcarEncaixe(this.app, e);
    const poli = this.ret && this.pts.length === 1 ? retangulo(this.pts[0], e.p) : [...this.pts, e.p];
    const s2 = [];
    for (let i = 0; i < poli.length - 1; i++) s2.push([L3(poli[i], z), L3(poli[i + 1], z)]);
    if (poli.length > 2) s2.push([L3(poli[poli.length - 1], z), L3(poli[0], z)]);
    segs.push({ segs: s2, cor: COR.prev });
    if (base) this.app.vcb(this.ret ? 'Lados' : 'Comprimento', this.ret ? `${fmt(Math.abs(e.p[0] - base[0]))};${fmt(Math.abs(e.p[1] - base[1]))}` : fmt(v2.dist(base, e.p)));
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base, { extra: this.pts });
    if (!e) return;
    this.clicar(e.p);
  }
  clicar(p) {
    if (this.ret && this.pts.length === 1) { this.criar(retangulo(this.pts[0], p)); return; }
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
    if (e.key.toLowerCase() === 'r') { this.ret = !this.ret; this.pts = []; this.app.dica(this.ret ? 'Retângulo: dois cantos opostos · digite "6;4"' : 'Clique nos cantos da laje · R para retângulo'); return true; }
    return false;
  }
}

const retangulo = (a, b) => [a, [b[0], a[1]], b, [a[0], b[1]]];

// ---------- porta / janela ----------
class Abertura {
  constructor(app, kind) { this.app = app; this.kind = kind; this.flip = false; }
  ativar() { this.app.dica(`Passe sobre uma parede e clique para pôr a ${this.kind === 'door' ? 'porta' : 'janela'} · F inverte o lado · H troca a mão`); }
  desativar() { this.app.temp([]); }
  tipo() { return this.kind === 'door' ? this.app.opcoesPorta.type : this.app.opcoesJanela.type; }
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
    this.app.modelo.operar(this.kind === 'door' ? 'Porta' : 'Janela', (d) => this.app.modelo.criarAbertura(d, a.w.id, this.tipo(), a.s, { flip: this.flip ? !lado : lado }));
  }
  valor(txt) {
    const v = parseNum(txt);
    const a = this.ultimo;
    if (!a || isNaN(v)) return;
    this.app.modelo.operar(this.kind === 'door' ? 'Porta' : 'Janela', (d) => this.app.modelo.criarAbertura(d, a.w.id, this.tipo(), v + a.m.width / 2, {}));
  }
  tecla(e) {
    if (e.key.toLowerCase() === 'f') { this.flip = !this.flip; return true; }
    return false;
  }
}

// ---------- medir ----------
class Medir {
  constructor(app) { this.app = app; this.a = null; }
  ativar() { this.a = null; this.app.dica('Clique em dois pontos para medir'); }
  desativar() { this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    const segs = marcarEncaixe(this.app, e);
    if (this.a) {
      segs.push({ segs: [[L3(this.a, e.z), L3(e.p, e.z)]], cor: [0.1, 0.45, 0.85, 1] });
      this.app.vcb('Distância', fmt(v2.dist(this.a, e.p)));
    }
    this.app.temp(segs, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    if (!this.a) { this.a = e.p; return; }
    this.app.aviso(`Distância: ${fmt(v2.dist(this.a, e.p))} m`);
    this.a = null;
  }
  tecla(e) { if (e.key === 'Escape') { this.a = null; this.app.temp([]); return true; } return false; }
}
