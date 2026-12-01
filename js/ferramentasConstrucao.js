// Ferramentas do grupo Construção que chegaram na 0.6: Cobertura, Escada, Guarda-corpo, Parede cortina e Terreno.
// A prévia é a própria geometria do elemento (as arestas), então o que se vê ao desenhar é o que fica.

import { v2, fmt, parseNum } from './math.js';
import { encaixar, marcarEncaixe, L3, COR } from './tools.js';
import { detectarAmbiente, areaConstruida } from './ambientes.js';
import { dentroPoligono } from './model.js';
import { geometriaCobertura, geometriaEscada, geometriaGuardaCorpo, geometriaCortina, geometriaTerreno, calculoEscada } from './construcao.js';

const FN = { roof: geometriaCobertura, stair: geometriaEscada, railing: geometriaGuardaCorpo, curtain: geometriaCortina, terrain: geometriaTerreno };

// arestas da geometria de um elemento provisório, para a prévia
function previa(app, el) {
  try {
    const g = FN[el.cls](app.modelo, el);
    if (!g) return [];
    const segs = [];
    for (const k of ['solid', 'frame', 'glass']) {
      const ed = g[k]?.edges;
      if (!ed) continue;
      for (let i = 0; i < ed.length; i += 6) segs.push([[ed[i], ed[i + 1], ed[i + 2]], [ed[i + 3], ed[i + 4], ed[i + 5]]]);
    }
    return [{ segs, cor: COR.sel }];
  } catch { return []; }
}
const contornoSegs = (pts, z, fechar) => {
  const s = [];
  for (let i = 0; i < pts.length - 1; i++) s.push([L3(pts[i], z), L3(pts[i + 1], z)]);
  if (fechar && pts.length > 2) s.push([L3(pts[pts.length - 1], z), L3(pts[0], z)]);
  return s;
};
const retangulo = (a, b) => [a, [b[0], a[1]], b, [a[0], b[1]]];

// ---------- vara mágica (como a do ArchiCAD): um clique dentro das paredes dá o contorno ----------
// externo = pela face de fora das paredes (cobertura, terreno); senão, o espaço interno (laje, ambiente)
export function varaMagica(app, p, externo = false) {
  const obs = app.ferramentas.lista.ambiente.obstaculos();
  if (!obs.length) return null;
  if (externo) {
    const r = areaConstruida(obs, obs.flat());
    return r.contornos.find((c) => dentroPoligono(p, c)) || null;
  }
  return detectarAmbiente(obs, p, obs.flat())?.pts || null;
}

// ---------- base: contorno por cantos (R = retângulo) ----------
class Contorno {
  constructor(app, cls, nome) { this.app = app; this.cls = cls; this.nome = nome; this.pts = []; this.ret = true; }
  ativar() { this.pts = []; this.dicaBase(); }
  desativar() { this.pts = []; this.app.temp([]); this.app.vcb('', ''); }
  dicaBase() { this.app.dica(`${this.nome}: ${this.vara ? 'vara mágica · clique dentro das paredes' : this.ret ? 'dois cantos opostos · digite "10;8"' : 'clique nos cantos e feche no primeiro (ou Enter)'} · R alterna retângulo/contorno`); }
  metodo(m) { this.ret = m === 'ret'; this.vara = m === 'vara'; this.pts = []; this.app.temp([]); this.dicaBase(); }
  provisorio(pts) { return null; }
  mover(ev) {
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base, { extra: this.pts });
    if (!e) return;
    this.ultimo = e;
    const z = this.app.nivelAtual().elevation;
    const poli = this.ret && this.pts.length === 1 ? retangulo(this.pts[0], e.p) : [...this.pts, e.p];
    const grupos = marcarEncaixe(this.app, e);
    grupos.push({ segs: contornoSegs(poli, z, true), cor: COR.prev });
    const prov = poli.length >= 3 ? this.provisorio(poli) : null;
    if (prov) grupos.push(...previa(this.app, prov));
    if (base) this.app.vcb(this.ret ? 'Lados' : 'Comprimento', this.ret ? `${fmt(Math.abs(e.p[0] - base[0]))};${fmt(Math.abs(e.p[1] - base[1]))}` : fmt(v2.dist(base, e.p)));
    this.app.temp(grupos, e);
  }
  baixar(ev) {
    if (this.vara) {
      const r = this.app.renderer.noPlano(ev.x, ev.y, this.app.nivelAtual().elevation);
      if (!r) return;
      const pts = varaMagica(this.app, [r[0], r[1]], true);
      if (pts) this.fechar(pts); else this.app.aviso('Vara mágica: clique dentro de paredes fechadas');
      return;
    }
    const e = encaixar(this.app, ev.x, ev.y, this.pts[this.pts.length - 1] || null, { extra: this.pts });
    if (e) this.clicar(e.p);
  }
  clicar(p) {
    if (this.ret && this.pts.length === 1) { this.fechar(retangulo(this.pts[0], p)); return; }
    if (this.pts.length >= 3 && v2.dist(p, this.pts[0]) < 0.002) { this.fechar(this.pts); return; }
    this.pts.push(p);
  }
  fechar(pts) {
    if (pts.length < 3) return;
    this.criar(pts);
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
    if (e.key === 'Enter') { this.fechar(this.pts); return true; }
    if (e.key === 'Escape') { const tinha = this.pts.length > 0; this.pts = []; this.app.temp([]); return tinha; }
    if (e.key.toLowerCase() === 'r') { this.metodo(this.ret ? 'contorno' : 'ret'); this.app.ui.infobox?.(); return true; }
    return false;
  }
}

// ---------- Cobertura ----------
export class Cobertura extends Contorno {
  constructor(app) { super(app, 'roof', 'Cobertura pelo contorno das paredes'); }
  provisorio(pts) { const o = this.app.opcoes06.roof; return { cls: 'roof', level: this.app.nivelAtualId, pts, ...o }; }
  criar(pts) { const m = this.app.modelo, o = this.app.opcoes06.roof; m.operar('Cobertura', (d) => m.criarCobertura(d, pts, { level: this.app.nivelAtualId, ...o })); }
}

// ---------- Terreno (contorno; depois os pontos cotados) ----------
export class Terreno extends Contorno {
  constructor(app) { super(app, 'terrain', 'Terreno'); this.alvo = null; }
  ativar() {
    this.pts = [];
    if (this.alvo) this.app.dica('Pontos cotados: digite a cota (ex.: 2,5) e clique no terreno · Esc termina');
    else this.dicaBase();
  }
  desativar() { super.desativar(); this.alvo = null; }
  provisorio(pts) { return { cls: 'terrain', level: this.app.nivelAtualId, pts: pts.map((p) => [p[0], p[1], 0]), pontos: [], equidistancia: 1, esp: 1 }; }
  criar(pts) {
    const m = this.app.modelo, o = this.app.opcoes06.terrain;
    let id;
    m.operar('Terreno', (d) => { id = m.criarTerreno(d, pts.map((p) => [p[0], p[1], o.z || 0]), { level: this.app.nivelAtualId, equidistancia: o.equidistancia }); });
    this.app.selecionar(id);
    this.app.aviso('Terreno criado · em Informações, dê a cota dos cantos ou adicione pontos cotados');
  }
  mover(ev) {
    if (!this.alvo) return super.mover(ev);
    const e = encaixar(this.app, ev.x, ev.y);
    if (e) this.app.temp(marcarEncaixe(this.app, e), e);
    this.app.vcb('Cota do ponto', fmt(this.app.opcoes06.terrain.zPonto ?? 0));
  }
  baixar(ev) {
    if (!this.alvo) return super.baixar(ev);
    const e = encaixar(this.app, ev.x, ev.y);
    if (!e) return;
    const m = this.app.modelo, z = this.app.opcoes06.terrain.zPonto ?? 0, id = this.alvo;
    m.operar('Ponto cotado', (d) => { const t = d.elements[id]; if (t) (t.pontos ||= []).push([Math.round(e.p[0] * 1e4) / 1e4, Math.round(e.p[1] * 1e4) / 1e4, z]); });
    this.app.aviso(`Ponto na cota ${fmt(z)}`);
  }
  valor(txt) {
    if (!this.alvo) return super.valor(txt);
    const z = parseNum(txt);
    if (!isNaN(z)) { this.app.opcoes06.terrain.zPonto = z; this.app.vcb('Cota do ponto', fmt(z)); }
  }
  tecla(e) {
    if (this.alvo && e.key === 'Escape') { const id = this.alvo; this.alvo = null; this.app.ferramentas.usar('selecionar'); this.app.selecionar(id); return true; }
    return super.tecla(e);
  }
}

// ---------- Escada: clique no início e na direção da subida ----------
export class Escada {
  constructor(app) { this.app = app; this.a = null; }
  ativar() { this.a = null; this.app.dica('Escada: clique no pé da escada e depois na direção da subida · F vira para o outro lado · I reta · L em L · U em U'); }
  desativar() { this.a = null; this.app.temp([]); this.app.vcb('', ''); }
  prov(dir) { const o = this.app.opcoes06.stair; return { cls: 'stair', level: this.app.nivelAtualId, a: this.a, dir, ...o }; }
  mover(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    this.ultimo = e;
    const grupos = marcarEncaixe(this.app, e);
    if (this.a && v2.dist(this.a, e.p) > 0.05) {
      const p = this.prov(v2.norm(v2.sub(e.p, this.a)));
      grupos.push(...previa(this.app, p));
      const m = this.app.modelo, z0 = m.nivel(this.app.nivelAtualId).elevation, c = calculoEscada((p.height ?? m.topoNivel(this.app.nivelAtualId) - z0), p.riser || 0.175);
      this.app.vcb('Degraus', `${c.n} × ${fmt(c.e * 100, 1)} cm`);
    }
    this.app.temp(grupos, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.a);
    if (!e) return;
    if (!this.a) { this.a = e.p; return; }
    if (v2.dist(this.a, e.p) < 0.05) return;
    const m = this.app.modelo, o = this.app.opcoes06.stair, a = this.a, dir = v2.norm(v2.sub(e.p, a));
    m.operar('Escada', (d) => m.criarEscada(d, a, dir, { level: this.app.nivelAtualId, ...o }));
    this.a = null;
    this.app.temp([]);
  }
  valor() {}
  tecla(e) {
    const k = e.key.toLowerCase(), o = this.app.opcoes06.stair;
    if (k === 'f') { o.vira = o.vira === -1 ? 1 : -1; this.app.ui.inspetor(); return true; }
    if (k === 'i' || k === 'l' || k === 'u') { o.kind = k === 'i' ? 'reta' : k.toUpperCase(); this.app.ui.inspetor(); this.app.aviso(`Escada ${o.kind === 'reta' ? 'reta' : 'em ' + o.kind}`); return true; }
    if (e.key === 'Escape') { const t = !!this.a; this.a = null; this.app.temp([]); return t; }
    return false;
  }
}

// ---------- base em cadeia: Guarda-corpo (um elemento por cadeia) e Parede cortina (um por trecho) ----------
class Cadeia {
  constructor(app) { this.app = app; this.pts = []; }
  ativar() { this.pts = []; this.app.dica(this.dicaTxt); }
  desativar() { this.terminar(); this.app.temp([]); this.app.vcb('', ''); }
  mover(ev) {
    const base = this.pts[this.pts.length - 1] || null;
    const e = encaixar(this.app, ev.x, ev.y, base);
    if (!e) return;
    this.ultimo = e;
    const grupos = marcarEncaixe(this.app, e);
    const prov = base ? this.provisorio([...this.pts, e.p]) : null;
    if (prov) grupos.push(...previa(this.app, prov));
    if (base) this.app.vcb('Comprimento', fmt(v2.dist(base, e.p)));
    this.app.temp(grupos, e);
  }
  baixar(ev) {
    const e = encaixar(this.app, ev.x, ev.y, this.pts[this.pts.length - 1] || null);
    if (e) this.clicar(e.p);
  }
  clicar(p) {
    const base = this.pts[this.pts.length - 1];
    if (base && v2.dist(base, p) < 0.01) return;
    this.pts.push(p);
    this.aoClicar?.();
  }
  terminar() { const pts = this.pts; this.pts = []; if (pts.length >= 2) this.criar?.(pts); }
  valor(txt) {
    const base = this.pts[this.pts.length - 1];
    if (!base || !this.ultimo) return;
    if (txt.includes(';')) { const [dx, dy] = txt.split(';').map(parseNum); if (!isNaN(dx) && !isNaN(dy)) this.clicar(v2.add(base, [dx, dy])); return; }
    const v = parseNum(txt);
    if (v > 0) this.clicar(v2.add(base, v2.mul(v2.norm(v2.sub(this.ultimo.p, base)), v)));
  }
  tecla(e) {
    if (e.key === 'Enter' || e.key === 'Escape') { const tinha = this.pts.length > 0; this.terminar(); this.app.temp([]); return tinha; }
    return false;
  }
}

export class GuardaCorpo extends Cadeia {
  constructor(app) { super(app); this.dicaTxt = 'Guarda-corpo: clique em cada canto · Enter ou Esc termina · altura de 1,10 m (NBR 14718)'; }
  provisorio(pts) { return { cls: 'railing', level: this.app.nivelAtualId, pts, ...this.app.opcoes06.railing }; }
  criar(pts) { const m = this.app.modelo; m.operar('Guarda-corpo', (d) => m.criarGuardaCorpo(d, pts, { level: this.app.nivelAtualId, ...this.app.opcoes06.railing })); }
}

export class Cortina extends Cadeia {
  constructor(app) { super(app); this.dicaTxt = 'Parede cortina: clique no começo e em cada canto · Esc termina · a grade segue o perfil escolhido'; }
  provisorio(pts) { const n = pts.length; return { cls: 'curtain', level: this.app.nivelAtualId, a: pts[n - 2], b: pts[n - 1], ...this.app.opcoes06.curtain }; }
  aoClicar() {
    const n = this.pts.length;
    if (n < 2) return;
    const m = this.app.modelo, a = this.pts[n - 2], b = this.pts[n - 1];
    m.operar('Parede cortina', (d) => m.criarCortina(d, a, b, { level: this.app.nivelAtualId, ...this.app.opcoes06.curtain }));
  }
}

// ---------- terreno no nível do Revit: plataforma, subdivisão e lote ----------
const terrenoSob = (app) => {
  const sel = [...app.selecao].map((id) => app.modelo.el(id)).find((e) => e?.cls === 'terrain');
  if (sel) return sel;
  const ts = app.modelo.elementos.filter((e) => e.cls === 'terrain' && e.level === app.nivelAtualId && e.mostrar !== false);
  return ts[ts.length - 1] || null;
};
export class Plataforma extends Contorno {
  constructor(app) { super(app, 'pad', 'Plataforma'); }
  ativar() { super.ativar(); if (!terrenoSob(this.app)) this.app.aviso('Crie ou importe um terreno antes da plataforma'); }
  criar(pts) {
    const app = this.app, m = app.modelo, t = terrenoSob(app), o = app.opcoes06.pad;
    if (!t) { app.aviso('Sem terreno no nível'); return; }
    let id; m.operar('Plataforma', (d) => { id = m.criarPlataforma(d, t.id, pts, { z: o.z, esp: o.esp, material: o.material }); });
    app.selecionar(id);
    const mv = app.geos.get(t.id)?.movimento?.[id];
    app.aviso(mv ? `Plataforma na cota ${fmt(o.z)} · corte ${fmt(mv.corte, 1)} m³ · aterro ${fmt(mv.aterro, 1)} m³` : 'Plataforma criada');
  }
}
export class Subdivisao extends Contorno {
  constructor(app) { super(app, 'subdiv', 'Subdivisão'); this.ret = false; }
  criar(pts) {
    const app = this.app, m = app.modelo, t = terrenoSob(app), o = app.opcoes06.subdiv;
    if (!t) { app.aviso('Sem terreno no nível'); return; }
    let id; m.operar('Subdivisão do terreno', (d) => { id = m.criarSubdivisao(d, t.id, pts, { h: o.h, material: o.material, name: o.name }); });
    app.selecionar(id);
  }
}
export class Lote extends Contorno {
  constructor(app) { super(app, 'lote', 'Lote'); }
  ativar() { super.ativar(); this.app.dica('Lote: desenhe a divisa (dois cantos ou contorno) · ou Documentação → Lote por rumos e distâncias'); }
  criar(pts) {
    const app = this.app, m = app.modelo;
    let id; m.operar('Lote', (d) => { id = m.criarLote(d, pts, { level: app.nivelAtualId }); });
    app.selecionar(id);
  }
}
