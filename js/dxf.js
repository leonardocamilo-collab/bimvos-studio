// EXPORTAÇÃO DXF (AutoCAD R12, ASCII). É o DXF que todo CAD lê (AutoCAD, BricsCAD, DraftSight, QCAD,
// LibreCAD, ArchiCAD, Revit). Unidade: metro ($INSUNITS = 6).
// - plantas e cortes/fachadas lado a lado no espaço do modelo, cada um com o título embaixo;
// - camadas por classe e pela camada do modelo (A-PAREDE-PAREDES, I-MOBILIARIO…), com cor ACI e tipo de linha;
// - cotas como DIMENSION de verdade (com o bloco anônimo *D, como o AutoCAD grava), editáveis no CAD;
// - poché como SOLID (o R12 não tem HATCH) e as tramas como linhas na camada …-TRAMA;
// - mobiliário e componentes como BLOCK + INSERT (uma definição por tipo, girada e posicionada).
// O DWG nativo fica no roadmap (SDK da ODA, licenciado).
import { caminho, earcut2d } from './geom.js';
import { pontoRotulo } from './ambientes.js';
import { desenhoGrelha } from './grelha.js';
import { resolverCota, desenhoCota } from './vistas.js';
import { desenhoAnotacao } from './anotacoes.js';
import { marcasDaVista } from './marcasDetalhe.js';
import { fundoDetalhe, caixaDetalhe, todosItens } from './detalhes.js';
import { corteVetorial } from './corteVetorial.js';
import { linhasTrama, materialPorNome, representacao, sobreposicao, paredesExternas } from './atributos.js';
import { v2 } from './math.js';

// cor ACI (índice AutoCAD), tipo de linha e camada-base por classe
const ESTILO = {
  wall: [7, 'CONTINUOUS', 'A-PAREDE'], column: [1, 'CONTINUOUS', 'S-PILAR'], beam: [1, 'TRACEJADA', 'S-VIGA'],
  slab: [8, 'CONTINUOUS', 'A-LAJE'], esquadria: [4, 'CONTINUOUS', 'A-ESQUADRIA'], object: [6, 'CONTINUOUS', 'I-MOBILIARIO'],
  zone: [3, 'CONTINUOUS', 'A-AMBIENTE'], sweep: [5, 'CONTINUOUS', 'A-PERFIL'], mass: [8, 'TRACEJADA', 'A-MASSA'],
  terrain: [32, 'CONTINUOUS', 'C-TOPOGRAFIA'], pad: [32, 'CONTINUOUS', 'C-PLATAFORMA'], subdiv: [32, 'TRACEJADA', 'C-SUBDIVISAO'],
  lote: [1, 'TRACOPONTO', 'C-LOTE'], grid: [1, 'TRACOPONTO', 'S-EIXO'], stair: [7, 'CONTINUOUS', 'A-ESCADA'], railing: [7, 'CONTINUOUS', 'A-GUARDACORPO'],
  roof: [8, 'CONTINUOUS', 'A-COBERTURA'], curtain: [4, 'CONTINUOUS', 'A-CORTINA'], opening: [4, 'CONTINUOUS', 'A-ESQUADRIA'],
  cota: [5, 'CONTINUOUS', 'A-COTA'], texto: [7, 'CONTINUOUS', 'A-TEXTO'], titulo: [7, 'CONTINUOUS', 'A-TITULO'], simbolo: [1, 'TRACOPONTO', 'A-SIMBOLO'],
  vista: [8, 'CONTINUOUS', 'A-VISTA'], vidro: [4, 'CONTINUOUS', 'A-VIDRO'], nivel: [5, 'TRACEJADA', 'A-NIVEL'],
};
const TIPOS_LINHA = [['CONTINUOUS', 'Solida', []], ['TRACEJADA', '__ __ __', [0.5, -0.25]], ['TRACOPONTO', '__ . __ .', [1.0, -0.25, 0, -0.25]]];

const limpar = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_\-]/g, '_').toUpperCase().slice(0, 31);
const num = (v) => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(5));
// texto: acentos no formato \U+00E9, que o AutoCAD e os outros CADs leem em qualquer página de código
const txtDXF = (t) => String(t).replace(/\n/g, ' ').replace(/[^\x20-\x7e]/g, (ch) => `\\U+${ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`);

// cor hexadecimal → índice ACI mais próximo (paleta básica 1–9, laranja e marrom)
const ACI = { 1: [255, 0, 0], 2: [255, 255, 0], 3: [0, 255, 0], 4: [0, 255, 255], 5: [0, 0, 255], 6: [255, 0, 255], 7: [0, 0, 0], 8: [128, 128, 128], 9: [192, 192, 192], 30: [255, 127, 0], 32: [165, 82, 0] };
export function aciDeHex(h) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h || ''); if (!m) return 7;
  const c = [1, 2, 3].map((i) => parseInt(m[i], 16));
  let best = 7, d = Infinity;
  for (const [k, v] of Object.entries(ACI)) { const dd = v.reduce((s, x, i) => s + (x - c[i]) ** 2, 0); if (dd < d) { d = dd; best = +k; } }
  return best;
}

// ---------- o arquivo ----------
// a caneta (papel) de cada camada: o conjunto de canetas ativo dá a cor ACI da camada
const PAPEL = { wall: 'corte', column: 'corte', beam: 'projecao', slab: 'projecao', roof: 'projecao', mass: 'projecao', esquadria: 'esquadria', opening: 'esquadria', curtain: 'esquadria', vidro: 'esquadria',
  object: 'mobiliario', cota: 'cota', texto: 'texto', grid: 'eixo', simbolo: 'simbolo', vista: 'projecao', sweep: 'projecao', stair: 'projecao', railing: 'projecao' };

export class DXF {
  // canetas: { papel: { cor, peso } } do conjunto ativo (opcional)
  usarCanetas(canetas) { this.canetas = canetas; return this; }
  constructor() { this.ents = []; this.camadas = new Map(); this.blocos = []; this.nomesBlocos = new Set(); this.nDim = 0; this.alvo = this.ents; this.dx = [0, 0]; }
  // camada pela classe (e pela camada do modelo e pela representação do elemento, quando há)
  camada(cls, e = null, modelo = null, sufixo = '') {
    const [cor, tl, base] = ESTILO[cls] || [7, 'CONTINUOUS', 'A-' + limpar(cls)];
    const sub = e?.layer && modelo ? limpar((modelo.doc.layers || []).find((l) => l.id === e.layer)?.name || e.layer) : '';
    const nome = limpar((sub && !base.endsWith(sub) ? `${base}-${sub}` : base) + sufixo);
    if (!this.camadas.has(nome)) {
      const r = e?.repr, corR = r?.linhaCorte || r?.linhaVista;
      const papel = sufixo === '-POCHE' ? 'poche' : sufixo === '-TRAMA' ? 'trama' : PAPEL[cls], cn = this.canetas?.[papel]?.cor;
      this.camadas.set(nome, [corR ? aciDeHex(corR) : cn ? aciDeHex(cn) : sufixo === '-POCHE' ? 8 : sufixo === '-TRAMA' ? 9 : cor, r?.tracejado === 'tracejada' ? 'TRACEJADA' : r?.tracejado === 'traco-ponto' ? 'TRACOPONTO' : tl]);
    }
    return nome;
  }
  P(p) { return [num(p[0] + this.dx[0]), num(p[1] + this.dx[1])]; }
  linha(L, a, b) { const A = this.P(a), B = this.P(b); this.alvo.push(`0\nLINE\n8\n${L}\n10\n${A[0]}\n20\n${A[1]}\n30\n0\n11\n${B[0]}\n21\n${B[1]}\n31\n0`); }
  poli(L, pts, fechada = true) {
    if (!pts || pts.length < 2) return;
    const s = [`0\nPOLYLINE\n8\n${L}\n66\n1\n70\n${fechada ? 1 : 0}\n10\n0\n20\n0\n30\n0`];
    for (const p of pts) { const q = this.P(p); s.push(`0\nVERTEX\n8\n${L}\n10\n${q[0]}\n20\n${q[1]}\n30\n0`); }
    s.push(`0\nSEQEND\n8\n${L}`); this.alvo.push(s.join('\n'));
  }
  // alinhar: 0 esquerda, 1 centro, 2 direita (com o ponto de alinhamento 11/21)
  texto(L, p, alt, t, ang = 0, alinhar = 0) {
    const q = this.P(p), al = alinhar ? `\n72\n${alinhar}\n11\n${q[0]}\n21\n${q[1]}\n31\n0` : '';
    this.alvo.push(`0\nTEXT\n8\n${L}\n10\n${q[0]}\n20\n${q[1]}\n30\n0\n40\n${num(alt)}\n1\n${txtDXF(t)}${ang ? `\n50\n${num(ang)}` : ''}${al}`);
  }
  // SOLID do R12: a ordem dos vértices é 1, 2, 4, 3 (no triângulo, o 4º repete o 3º)
  solido(L, a, b, c, aci = null) { const [A, B, C] = [a, b, c].map((p) => this.P(p)); this.alvo.push(`0\nSOLID\n8\n${L}${aci ? `\n62\n${aci}` : ''}\n10\n${A[0]}\n20\n${A[1]}\n30\n0\n11\n${B[0]}\n21\n${B[1]}\n31\n0\n12\n${C[0]}\n22\n${C[1]}\n32\n0\n13\n${C[0]}\n23\n${C[1]}\n33\n0`); }
  preencher(L, pol, aci = null) { for (const [i, j, k] of earcut2d(pol)) this.solido(L, pol[i], pol[j], pol[k], aci); }
  tramar(L, pol, trama, k = 20) { if (!trama || trama.tipo === 'vazio') return; if (trama.tipo === 'cheio') { this.preencher(L, pol); return; } for (const [a, b] of linhasTrama(pol, trama, k)) this.linha(L, a, b); }
  // cota alinhada: DIMENSION (tipo 1) + bloco anônimo *Dn com o desenho (linha, chamadas, traços e texto)
  cota(L, pa, pb, off, tamTexto = 0.18, { k = 1, emCm = false } = {}) {
    const dc = desenhoCota(pa, pb, off, k); if (!dc) return;
    const nome = `*D${++this.nDim}`, antes = this.alvo; this.alvo = [];
    for (const [p, q] of dc.segs) this.linha(L, p, q);
    const cm = dc.valor * 100, valor = emCm ? (cm < 10 ? cm.toFixed(1).replace('.', ',') : String(Math.round(cm))) : dc.valor.toFixed(2).replace('.', ',');
    this.texto(L, dc.texto, tamTexto, valor, (dc.ang * 180) / Math.PI, 1);
    this.blocos.push({ nome, ents: this.alvo, anonimo: true }); this.alvo = antes;
    const u = v2.norm(v2.sub(pb, pa)), n = v2.perp(u), def = this.P(v2.add(pb, v2.mul(n, off))), mid = this.P(dc.texto), A = this.P(pa), B = this.P(pb);
    this.alvo.push(`0\nDIMENSION\n8\n${L}\n2\n${nome}\n10\n${def[0]}\n20\n${def[1]}\n30\n0\n11\n${mid[0]}\n21\n${mid[1]}\n31\n0\n70\n1\n1\n${valor}\n3\nSTANDARD\n13\n${A[0]}\n23\n${A[1]}\n33\n0\n14\n${B[0]}\n24\n${B[1]}\n34\n0`);
  }
  // bloco nomeado (desenhado em coordenadas locais) e inserção
  bloco(nome, desenhar) {
    if (this.nomesBlocos.has(nome)) return nome;
    const antes = this.alvo, dx = this.dx; this.alvo = []; this.dx = [0, 0];
    desenhar(this);
    this.blocos.push({ nome, ents: this.alvo }); this.nomesBlocos.add(nome);
    this.alvo = antes; this.dx = dx; return nome;
  }
  inserir(L, nome, p, rotGraus = 0) { const q = this.P(p); this.alvo.push(`0\nINSERT\n8\n${L}\n2\n${nome}\n10\n${q[0]}\n20\n${q[1]}\n30\n0${rotGraus ? `\n50\n${num(rotGraus)}` : ''}`); }

  montar() {
    const ltypes = TIPOS_LINHA.map(([n, d, pad]) => `0\nLTYPE\n2\n${n}\n70\n0\n3\n${d}\n72\n65\n73\n${pad.length}\n40\n${num(pad.reduce((s, v) => s + Math.abs(v), 0))}${pad.map((v) => `\n49\n${v}`).join('')}`).join('\n');
    const layers = [...this.camadas].map(([n, [cor, tl]]) => `0\nLAYER\n2\n${n}\n70\n0\n62\n${cor}\n6\n${tl}`).join('\n');
    const blocos = this.blocos.map((b) => `0\nBLOCK\n8\n0\n2\n${b.nome}\n70\n${b.anonimo ? 1 : 0}\n10\n0\n20\n0\n30\n0\n3\n${b.nome}\n${b.ents.join('\n')}${b.ents.length ? '\n' : ''}0\nENDBLK\n8\n0`).join('\n');
    return [
      '0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n6\n9\n$LTSCALE\n40\n1\n9\n$DIMSCALE\n40\n1\n9\n$DIMTXT\n40\n0.18\n9\n$DIMASZ\n40\n0.08\n0\nENDSEC',
      `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLTYPE\n70\n${TIPOS_LINHA.length}\n${ltypes}\n0\nENDTAB\n0\nTABLE\n2\nLAYER\n70\n${this.camadas.size + 1}\n0\nLAYER\n2\n0\n70\n0\n62\n7\n6\nCONTINUOUS${layers ? '\n' + layers : ''}\n0\nENDTAB`
        + '\n0\nTABLE\n2\nSTYLE\n70\n1\n0\nSTYLE\n2\nSTANDARD\n70\n0\n40\n0\n41\n1\n50\n0\n71\n0\n42\n0.2\n3\ntxt\n4\n\n0\nENDTAB'
        + '\n0\nTABLE\n2\nDIMSTYLE\n70\n1\n0\nDIMSTYLE\n2\nSTANDARD\n70\n0\n40\n1\n41\n0.08\n140\n0.18\n0\nENDTAB\n0\nENDSEC',
      `0\nSECTION\n2\nBLOCKS${blocos ? '\n' + blocos : ''}\n0\nENDSEC`,
      `0\nSECTION\n2\nENTITIES${this.ents.length ? '\n' + this.ents.join('\n') : ''}\n0\nENDSEC`,
      '0\nEOF\n',
    ].join('\n');
  }
}

// o que se corta (planta ou corte) segue a mesma ordem do PDF: sobreposição › representação do elemento › vista do modelo
function preencherCortado(dx, modelo, R, ctx, e, cls, pts, matNome, furo = null) {
  const s = e ? sobreposicao(modelo, e, ctx) : null, r = e?.repr || {}, op = R.op;
  const Lp = () => dx.camada(cls, e, modelo, '-POCHE'), Lt = () => dx.camada(cls, e, modelo, '-TRAMA');
  const encher = (aci = null) => { if (!furo) { dx.preencher(Lp(), pts, aci); return; } for (const [a, b, c, q] of anel(pts, furo) || []) { dx.solido(Lp(), a, b, c, aci); dx.solido(Lp(), a, c, q, aci); } };
  const tramar = (t) => { if (!furo) { dx.tramar(Lt(), pts, t); return; } if (!t || t.tipo === 'vazio') return; if (t.tipo === 'cheio') { encher(); return; } for (const [a, b] of linhasTrama(pts, t, 20)) for (const [p, q] of foraDoFuro(a, b, furo)) dx.linha(Lt(), p, q); };
  if (s?.cor) encher(aciDeHex(s.cor));
  else if (r.fundoCorte || r.tramaCorte) { if (r.fundoCorte) encher(aciDeHex(r.fundoCorte)); if (r.tramaCorte) tramar(R.trama(r.tramaCorte)); }
  else if (op.poche === 'cheio') encher();
  else if (op.poche === 'trama') tramar(R.trama(materialPorNome(modelo, matNome)?.trama || 'T-VAZIO'));
}
const nucleo = (modelo, e) => {
  if (!e) return null;
  if (e.cls === 'wall') return (modelo.tipoParede(e.type).layers || []).reduce((m, l) => (!m || l[1] > m[1] ? l : m), null)?.[0];
  if (e.cls === 'column') return modelo.material(modelo.tipoPilar(e.type).material)?.name;
  if (e.cls === 'slab' || e.cls === 'beam' || e.cls === 'stair') return 'Concreto';
  return e.material ? modelo.material(e.material)?.name : null;
};

// anel (tubo): externo e furo com o mesmo número de pontos → quadriláteros em SOLID
function anel(ext, furo) {
  const area = (P) => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (ext.length !== furo.length) return null;
  let F = area(furo) * area(ext) < 0 ? [...furo].reverse() : furo, k = 0, bd = Infinity;
  F.forEach((p, j) => { const dd = (p[0] - ext[0][0]) ** 2 + (p[1] - ext[0][1]) ** 2; if (dd < bd) { bd = dd; k = j; } });
  F = [...F.slice(k), ...F.slice(0, k)];
  return ext.map((p, i) => [p, ext[(i + 1) % ext.length], F[(i + 1) % F.length], F[i]]);
}
// tira de uma linha o trecho que cai dentro do furo
function foraDoFuro(a, b, furo) {
  const ts = [0, 1];
  for (let i = 0; i < furo.length; i++) {
    const p = furo[i], q = furo[(i + 1) % furo.length], d1 = [b[0] - a[0], b[1] - a[1]], d2 = [q[0] - p[0], q[1] - p[1]], den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-12) continue;
    const t = ((p[0] - a[0]) * d2[1] - (p[1] - a[1]) * d2[0]) / den, s = ((p[0] - a[0]) * d1[1] - (p[1] - a[1]) * d1[0]) / den;
    if (t > 0 && t < 1 && s >= 0 && s <= 1) ts.push(t);
  }
  ts.sort((x, y) => x - y);
  const dentro = (pt) => { let r = false; for (let i = 0, j = furo.length - 1; i < furo.length; j = i++) if ((furo[i][1] > pt[1]) !== (furo[j][1] > pt[1]) && pt[0] < ((furo[j][0] - furo[i][0]) * (pt[1] - furo[i][1])) / (furo[j][1] - furo[i][1]) + furo[i][0]) r = !r; return r; };
  const L = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], out = [];
  for (let i = 0; i + 1 < ts.length; i++) if (ts[i + 1] - ts[i] > 1e-9 && !dentro(L((ts[i] + ts[i + 1]) / 2))) out.push([L(ts[i]), L(ts[i + 1])]);
  return out;
}

// ---------- planta de um pavimento ----------
const rot2 = (p, g) => { const a = (g * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };

function desenharPlanta(dx, modelo, geos, nivelId) {
  const nivel = modelo.doc.levels.find((l) => l.id === nivelId) || modelo.doc.levels[0];
  const els = modelo.elementos.filter((e) => e.level === nivel.id && e.cls !== 'opening' && modelo.visivel(e));
  const R = representacao(modelo), ctx = { externas: paredesExternas(modelo, geos), sobre: R.sobre };
  const trama = (id) => R.trama(id);
  const instancias = Object.values(modelo.doc.grupos || {}).filter((g) => g.tipo === 'componente');
  const membroDe = new Map(); for (const g of instancias) for (const e of modelo.elementos) if (e.grupo === g.id) membroDe.set(e.id, g);
  // geometria de um elemento (a função 'para' leva o ponto ao sistema em que se desenha: o mundo ou o bloco)
  const desenharEl = (e, para) => {
    const g = geos.get(e.id), P = (pts) => pts.map(para);
    if (e.cls === 'wall' && g) {
      const L = dx.camada('wall', e, modelo), C = P(g.contorno);
      preencherCortado(dx, modelo, R, ctx, e, 'wall', C, nucleo(modelo, e));
      dx.poli(L, C);
      const Le = dx.camada('esquadria', e, modelo);
      for (const [a, b] of g.plan || []) dx.linha(Le, para(a), para(b));
      const t = modelo.tipoParede(e.type).thickness, cm = caminho(e);
      for (const a of g.aberturas || []) for (const s of [a.s0, a.s1]) { const p0 = cm.P(s), T = cm.T(s); dx.linha(Le, para([p0[0] - T[1] * t / 2, p0[1] + T[0] * t / 2]), para([p0[0] + T[1] * t / 2, p0[1] - T[0] * t / 2])); }
    } else if ((e.cls === 'column' || e.cls === 'beam') && g?.contorno) {
      const C = P(g.contorno), furos = (g.furos || []).map(P);
      if (e.cls === 'column') preencherCortado(dx, modelo, R, ctx, e, 'column', C, nucleo(modelo, e), furos[0] || null);
      dx.poli(dx.camada(e.cls, e, modelo), C);
      for (const f of furos) dx.poli(dx.camada(e.cls, e, modelo), f);
      if (e.cls === 'column') for (const [a, b] of g.plan || []) dx.linha(dx.camada('vista'), para(a), para(b));
    } else if (e.cls === 'zone') {
      const L = dx.camada('zone', e, modelo); dx.poli(L, P(e.pts));
      const p = para(pontoRotulo(e.pts)), ar = g?.area ?? null;
      dx.texto(L, [p[0], p[1] + 0.12], 0.22, `${e.name || ''}`.toUpperCase(), 0, 1);
      dx.texto(L, [p[0], p[1] - 0.22], 0.16, `${e.number || ''}${ar ? ` · ${ar.toFixed(2).replace('.', ',')} m²` : ''}`, 0, 1);
    } else if (['slab', 'mass', 'lote', 'pad', 'subdiv', 'roof'].includes(e.cls) && (e.pts || g?.pegada)) {
      const L = dx.camada(e.cls, e, modelo); dx.poli(L, P(e.pts || g.pegada));
      if (e.repr?.tramaVista) dx.tramar(dx.camada(e.cls, e, modelo, '-TRAMA'), P(e.pts || g.pegada), trama(e.repr.tramaVista));
      if (e.cls !== 'lote' && g?.plan) for (const [a, b] of g.plan) dx.linha(L, para(a), para(b));
    } else if (g?.plan) { const L = dx.camada(e.cls, e, modelo); for (const [a, b] of g.plan) dx.linha(L, para(a), para(b)); }
  };
  const blocos = new Set();
  for (const e of els) {
    const comp = membroDe.get(e.id);
    if (comp) { // componente: uma definição por bloco, desenhada no sistema local da primeira instância
      if (blocos.has(comp.id)) continue; blocos.add(comp.id);
      const tf = comp.tf || { p: [0, 0], rot: 0 }, nome = limpar(`COMP-${modelo.doc.definicoes?.[comp.def]?.nome || comp.def}`);
      const primeira = instancias.find((x) => x.def === comp.def && modelo.elementos.some((m) => m.grupo === x.id && m.level === nivel.id));
      const tf0 = primeira.tf || { p: [0, 0], rot: 0 };
      dx.bloco(nome, () => { for (const m of els.filter((x) => x.grupo === primeira.id)) desenharEl(m, (p) => rot2(v2.sub(p, tf0.p), -(tf0.rot || 0))); });
      if (!dx.camadas.has('A-COMPONENTE')) dx.camadas.set('A-COMPONENTE', [7, 'CONTINUOUS']);
      dx.inserir('A-COMPONENTE', nome, tf.p, tf.rot || 0);
      continue;
    }
    if (e.cls === 'object' && geos.get(e.id)?.plan) { // mobiliário: bloco por tipo (e espelhamento)
      const t = modelo.doc.objectTypes?.find((x) => x.id === e.type), nome = limpar(`${t?.name || e.type}${e.mirror ? '-ESP' : ''}`);
      dx.bloco(nome, () => { const L = dx.camada('object', e, modelo); for (const [a, b] of geos.get(e.id).plan) dx.linha(L, rot2(v2.sub(a, e.p), -(e.rot || 0)), rot2(v2.sub(b, e.p), -(e.rot || 0))); });
      dx.inserir(dx.camada('object', e, modelo), nome, e.p, e.rot || 0);
      continue;
    }
    desenharEl(e, (p) => p);
  }
  // cotas, anotações, eixos e linhas de corte
  const Lc = dx.camada('cota');
  for (const e of modelo.elementos) if (e.cls === 'dim' && e.level === nivel.id && modelo.visivel(e)) { const [pa, pb] = resolverCota(modelo, e); dx.cota(Lc, pa, pb, e.off); }
  const Lt = dx.camada('texto');
  for (const e of modelo.elementos) {
    if (e.cls !== 'anot' || e.level !== nivel.id || e.vista || !modelo.visivel(e)) continue;
    const da = desenhoAnotacao(modelo, geos, e);
    for (const [p, q] of da.segs) dx.linha(Lt, p, q);
    for (const t of da.textos) dx.texto(Lt, t.p, t.tam || 0.22, t.txt, ((t.ang || 0) * 180) / Math.PI, t.alinha === 'esquerda' ? 0 : t.alinha === 'direita' ? 2 : 1);
  }
  for (const mk of marcasDaVista(modelo, 'planta', nivel.id)) { const L = dx.camada('simbolo'); for (const [p, q] of mk.segs) dx.linha(L, p, q); for (const t of mk.textos) dx.texto(L, t.p, t.tam, t.txt, 0, 1); }
  for (const gr of modelo.elementos.filter((x) => x.cls === 'grid' && modelo.visivel(x))) {
    const dg = desenhoGrelha(gr), L = dx.camada('grid', gr, modelo);
    for (const [a, b] of dg.tracos) dx.linha(L, a, b);
    for (const t of dg.textos) dx.texto(L, t.p, 0.3, t.txt, 0, 1);
  }
  const Ls = dx.camada('simbolo');
  for (const s of modelo.elementos.filter((e) => e.cls === 'section' && e.kind !== 'interna' && modelo.visivel(e))) { dx.linha(Ls, s.a, s.b); dx.texto(Ls, s.a, 0.3, s.name || '', 0, 1); }
  return nivel;
}

// ---------- corte ou fachada (vetorial, linhas ocultas removidas) ----------
function desenharCorte(dx, modelo, geos, sec, caixa) {
  const V = corteVetorial(modelo, geos, sec, caixa), Q = V.quadro, P = (p) => [p[0] - Q.s0, p[1]];
  const R = representacao(modelo), ctx = { externas: paredesExternas(modelo, geos), sobre: R.sobre };
  const Lv = dx.camada('vista'), Lg = dx.camada('vidro');
  for (const l of V.linhas) dx.linha(l.vidro ? Lg : Lv, P(l.a), P(l.b));
  for (const c of V.cortes) {
    const e = modelo.el(c.id), cls = c.cls === 'opening' ? 'esquadria' : c.cls;
    const dentro = (p, Q) => { let d2 = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > p[1]) !== (Q[j][1] > p[1]) && p[0] < ((Q[j][0] - Q[i][0]) * (p[1] - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]) d2 = !d2; return d2; };
    for (const laço of c.laços) {
      const pts = laço.map(P), ehFuro = c.laços.some((M) => M !== laço && dentro(laço[0], M)), furo = c.laços.find((M) => M !== laço && dentro(M[0], laço));
      if (!ehFuro) preencherCortado(dx, modelo, R, ctx, e, cls, pts, nucleo(modelo, e), furo ? furo.map(P) : null);
      dx.poli(dx.camada(cls, e, modelo), pts);
    }
  }
  for (const e of modelo.elementos) {
    if (e.cls !== 'anot' || e.vista !== sec.id || !modelo.visivel(e)) continue;
    const da = desenhoAnotacao(modelo, geos, e), Lt = dx.camada('texto');
    for (const [p, q] of da.segs) dx.linha(Lt, P(p), P(q));
    for (const t of da.textos) dx.texto(Lt, P(t.p), t.tam || 0.22, t.txt, ((t.ang || 0) * 180) / Math.PI, t.alinha === 'esquerda' ? 0 : t.alinha === 'direita' ? 2 : 1);
  }
  for (const mk of marcasDaVista(modelo, 'corte', sec.id)) { const L = dx.camada('simbolo'); for (const [p, q] of mk.segs) dx.linha(L, P(p), P(q)); for (const t of mk.textos) dx.texto(L, P(t.p), t.tam, t.txt, 0, 1); }
  const Ln = dx.camada('nivel'), w = Q.s1 - Q.s0;
  for (const n of V.niveis) { if (n.cota < Q.z0 || n.cota > Q.z1) continue; dx.linha(Ln, [0, n.cota], [w + 1, n.cota]); dx.texto(Ln, [w + 1.2, n.cota + 0.05], 0.18, `${n.nome.toUpperCase()} ${n.cota >= 0 ? '+' : ''}${n.cota.toFixed(2).replace('.', ',')}`); }
  return { w: w + 4, h: Q.z1 - Q.z0, z0: Q.z0, linhas: V.linhas.length, cortes: V.cortes.length };
}

// ---------- o arquivo inteiro: plantas na primeira fila, cortes e fachadas na segunda ----------
export function exportarDXF(modelo, geos, { niveis = [], secoes = [], caixa = null } = {}) {
  const dx = new DXF().usarCanetas(representacao(modelo).canetas.papeis), Lt = dx.camada('titulo');
  const larg = caixa ? caixa[1][0] - caixa[0][0] : 20, alt = caixa ? caixa[1][1] - caixa[0][1] : 20, gap = Math.max(6, larg * 0.25);
  let x = 0, desenhos = 0;
  for (const id of niveis) {
    dx.dx = [x - (caixa ? caixa[0][0] : 0), 0];
    const nivel = desenharPlanta(dx, modelo, geos, id);
    dx.texto(Lt, [caixa ? caixa[0][0] : 0, (caixa ? caixa[0][1] : 0) - 2.2], 0.45, `PLANTA ${nivel.name}`.toUpperCase());
    x += larg + gap; desenhos++;
  }
  let xs = 0; const y0 = caixa ? caixa[0][1] - 5 - (caixa[1][2] + 1) : -30;
  for (const s of secoes) {
    if (!caixa) break;
    dx.dx = [xs, y0];
    const r = desenharCorte(dx, modelo, geos, s, caixa);
    dx.texto(Lt, [0, r.z0 - 1.6], 0.45, String(s.name || 'Corte').toUpperCase());
    xs += r.w + 3; desenhos++;
  }
  const texto = dx.montar();
  return { texto, desenhos, camadas: [...dx.camadas.keys()], blocos: dx.blocos.filter((b) => !b.anonimo).length, cotas: dx.nDim, entidades: (texto.match(/\n0\n(LINE|POLYLINE|TEXT|SOLID|INSERT|DIMENSION)\n/g) || []).length };
}

// ---------- um detalhe construtivo (em metros, 1:1; as cotas em centímetros) ----------
export function exportarDetalheDXF(modelo, geos, det, secoes = []) {
  const R = representacao(modelo), dx = new DXF().usarCanetas(R.canetas.papeis), esc = det.escala || 10, kc = esc / 50;
  const fundo = fundoDetalhe(modelo, geos, det, secoes), cx = caixaDetalhe(det, fundo);
  dx.dx = [-cx[0][0], -cx[0][1]];
  const Lv = dx.camada('vista'), Lc = dx.camada('wall'), Lp = dx.camada('wall', null, null, '-POCHE');
  for (const [a, b] of fundo.linhas) dx.linha(Lv, a, b);
  for (const k of fundo.cortes) { dx.preencher(Lp, k.pts); dx.poli(Lc, k.pts); }
  const camadaItem = (it) => dx.camada('det-' + (it.caneta || 'media'), null, null, it.tracejado === 'tracejada' ? '-TRAC' : it.tracejado === 'traco-ponto' ? '-EIXO' : '');
  // tipo de linha das camadas tracejadas
  const Lt = dx.camada('texto'), Lq = dx.camada('cota');
  let nTxt = 0, nCota = 0;
  for (const it of todosItens(det)) {
    const L = camadaItem(it);
    if (L.endsWith('-TRAC')) dx.camadas.set(L, [dx.camadas.get(L)[0], 'TRACEJADA']); else if (L.endsWith('-EIXO')) dx.camadas.set(L, [dx.camadas.get(L)[0], 'TRACOPONTO']);
    if (it.t === 'linha') dx.linha(L, it.a, it.b);
    else if (it.t === 'poli' && it.pts?.length > 1) {
      if (it.fechada && it.fundo && /^#?(1b1a1a|000000|000)$/i.test(it.fundo)) dx.preencher(L, it.pts);
      else if (it.fechada && it.trama) dx.tramar(dx.camada('det-trama', null, null, '-TRAMA'), it.pts, R.trama(it.trama), 1000 / esc);
      dx.poli(L, it.pts, !!it.fechada);
    } else if (it.t === 'texto') { dx.texto(Lt, it.p, it.tam || 0.02, it.txt || '', ((it.ang || 0) * 180) / Math.PI, it.alinha === 'centro' ? 1 : it.alinha === 'direita' ? 2 : 0); nTxt++; }
    else if (it.t === 'rotulo') {
      const pts = [it.a, ...(it.pts || []), it.q], dir = it.q[0] >= it.a[0] ? 1 : -1, tam = it.tam || 0.02, linhas = String(it.txt || '').split('|'), L2 = Math.max(...linhas.map((s) => s.length)) * tam * 0.55;
      dx.poli(Lt, pts, false); dx.linha(Lt, it.q, [it.q[0] + dir * L2, it.q[1]]);
      const d0 = v2.norm(v2.sub(pts[1], it.a)), n0 = v2.perp(d0), s = tam * 0.5;
      dx.solido(Lt, it.a, v2.add(it.a, v2.add(v2.mul(d0, s * 1.6), v2.mul(n0, s * 0.5))), v2.add(it.a, v2.add(v2.mul(d0, s * 1.6), v2.mul(n0, -s * 0.5))));
      linhas.forEach((s2, i) => dx.texto(Lt, [it.q[0] + dir * 0.004, it.q[1] + tam * 0.4 + (linhas.length - 1 - i) * tam * 1.45], tam, s2, 0, dir > 0 ? 0 : 2)); nTxt++;
    } else if (it.t === 'cota') { dx.cota(Lq, it.a, it.b, it.off ?? 0.05 * kc * 5, it.tam || 0.1 * kc, { k: kc, emCm: true }); nCota++; }
  }
  dx.texto(dx.camada('titulo'), [0, -0.05 * kc * 4], 0.06 * kc * 2, `${det.numero || ''} ${det.nome || 'DETALHE'} · 1:${esc}`.toUpperCase());
  const texto = dx.montar();
  return { texto, camadas: [...dx.camadas.keys()], cotas: nCota, textos: nTxt, entidades: (texto.match(/\n0\n(LINE|POLYLINE|TEXT|SOLID|INSERT|DIMENSION)\n/g) || []).length };
}

// compatível com a 0.10: só a planta de um pavimento
export function dxfPlanta(modelo, geos, nivelId) {
  const r = exportarDXF(modelo, geos, { niveis: [nivelId] });
  return { ...r, nivel: (modelo.doc.levels.find((l) => l.id === nivelId) || modelo.doc.levels[0]).name };
}
