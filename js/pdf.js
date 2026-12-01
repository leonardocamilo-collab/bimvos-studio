// Pranchas em PDF (vetorial), escrito à mão: uma planta por nível, em escala, com poché,
// esquadrias, mobiliário, norte e carimbo. Sem bibliotecas.

import { caminho, area2d } from './geom.js';
import { v2 } from './math.js';
import { pontoRotulo } from './ambientes.js';
import { resolverCota, desenhoCota, camCorte } from './vistas.js';
import { desenhoAnotacao } from './anotacoes.js';
import { marcasDaVista } from './marcasDetalhe.js';
import { desenhoGrelha, R_BOLHA } from './grelha.js';
import { TEXTO_MARCA } from './licenca.js';
import { paraGeo, rumoDe, azimute } from './geo.js';
import { recuar } from './terreno.js';
import { DASH, representacao, linhasTrama, hexRgb, paredesExternas, sobreposicao, faixasCamadas, materialPorNome } from './atributos.js';

export const FORMATOS = { A4: [297, 210], A4V: [210, 297], A3: [420, 297], A2: [594, 420], A1: [841, 594] };
export const NOME_FORMATO = { A4: 'A4 horizontal', A4V: 'A4 vertical', A3: 'A3 horizontal', A2: 'A2 horizontal', A1: 'A1 horizontal' };
export const ESCALAS = [25, 50, 75, 100, 125, 200, 250, 500];
const PT = 72 / 25.4;

// texto em WinAnsi (Latin-1 + aspas e travessões)
const ESPECIAIS = { '—': 0x97, '–': 0x96, '’': 0x92, '‘': 0x91, '“': 0x93, '”': 0x94, '•': 0x95, '…': 0x85 };
export function pdfTexto(t) {
  let o = '';
  for (const ch of String(t)) {
    let c = ESPECIAIS[ch] ?? ch.codePointAt(0);
    if (c > 255) c = 0x3f;
    if (ch === '(' || ch === ')' || ch === '\\') o += '\\' + ch;
    else if (c < 32 || c > 126) o += '\\' + c.toString(8).padStart(3, '0');
    else o += ch;
  }
  return `(${o})`;
}
const n2 = (v) => (Math.round(v * 100) / 100).toString();

// conteúdo de uma prancha de corte/fachada: a imagem renderizada em escala, as linhas de nível e o carimbo
function pranchaCorte(modelo, img, op, num, total) {
  const [W, H] = FORMATOS[op.formato] || FORMATOS.A3;
  const c = [];
  const m = 10, carH = 34;
  const ax0 = m + 5, ay0 = m + carH + 6, ax1 = W - m - 5, ay1 = H - m - 12;
  const k = 1000 / img.escala, wmm = img.larguraM * k, hmm = img.alturaM * k;
  desenharImagem(c, img, (ax0 + ax1) / 2 - wmm / 2 - 12, (ay0 + ay1) / 2 - hmm / 2, 'Im1', modelo);
  tituloVista(c, ax0, ay0 - 4, img.nome, `Escala 1:${img.escala}`);
  c.push(carimbo(modelo, { ...op, mestre: op.mestre || (modelo.doc.masters || []).find((x) => x.formato === (op.formato || 'A3')) }, W, H, String(img.nome).toUpperCase(), img.escala, num, total));
  return { W, H, conteudo: c.join('\n'), escala: img.escala, imagens: img.vetor ? [] : [img] };
}

// carimbo (canto inferior direito) e moldura
function carimbo(modelo, op, W, H, conteudo, esc, num, total) {
  const c = [], m = 10, carW = 175, carH = 34;
  const mm = (v) => n2(v * PT), lw = (v) => c.push(`${n2(v * PT)} w`);
  const tx = (x, y, tam, txt, negrito = false) => c.push(`BT /${negrito ? 'F2' : 'F1'} ${n2(tam * PT)} Tf ${mm(x)} ${mm(y)} Td ${pdfTexto(txt)} Tj ET`);
  c.push('0 g 0 G');
  lw(0.5); c.push(`${mm(m)} ${mm(m)} ${mm(W - 2 * m)} ${mm(H - 2 * m)} re S`);
  const cx0 = W - m - carW, cy0 = m;
  // marca da licença educacional (fica no arquivo para sempre, como no ArchiCAD Education)
  const edu = modelo.doc.project?.educacional;
  if (edu) { c.push('0.35 g'); tx(m + 2, m - 4.2, 2.2, `${TEXTO_MARCA}${edu.instituicao ? ' · ' + String(edu.instituicao).toUpperCase().slice(0, 50) : ''}`, true); c.push('0 g'); }
  lw(0.35); c.push(`${mm(cx0)} ${mm(cy0)} ${mm(carW)} ${mm(carH)} re S`);
  lw(0.18);
  c.push(`${mm(cx0)} ${mm(cy0 + 22)} m ${mm(cx0 + carW)} ${mm(cy0 + 22)} l S`);
  c.push(`${mm(cx0)} ${mm(cy0 + 11)} m ${mm(cx0 + carW)} ${mm(cy0 + 11)} l S`);
  c.push(`${mm(cx0 + 70)} ${mm(cy0)} m ${mm(cx0 + 70)} ${mm(cy0 + 22)} l S`);
  for (const xv of [cx0 + 120, cx0 + 145]) c.push(`${mm(xv)} ${mm(cy0 + 11)} m ${mm(xv)} ${mm(cy0 + 22)} l S`);
  const ms = op.mestre || {};
  c.push(`0.106 0.102 0.102 rg ${mm(cx0 + 3)} ${mm(cy0 + 24)} ${mm(8)} ${mm(8)} re f`);
  c.push('0.749 1 0.012 rg'); tx(cx0 + 4.9, cy0 + 25.6, 6.4, 'B', true); c.push('0 g');
  tx(cx0 + 14, cy0 + 28.6, 3.6, String(ms.escritorio || 'BIMVOS STUDIO').toUpperCase().slice(0, 30), true);
  tx(cx0 + 14, cy0 + 24.6, 2.2, String(ms.subtitulo ?? 'Projeto modelado em BIM · bimvos.com.br').slice(0, 52));
  tx(cx0 + 70, cy0 + 28.6, 2, 'PROJETO');
  tx(cx0 + 70, cy0 + 24.4, 3.2, String(modelo.doc.name || '').toUpperCase().slice(0, 40), true);
  const cel = (x, rot2, val, tam = 2.8) => { tx(x + 2, cy0 + 18.6, 1.8, rot2); tx(x + 2, cy0 + 13.4, tam, val, true); };
  cel(cx0, 'CONTEÚDO', conteudo.slice(0, 34));
  cel(cx0 + 70, 'ESCALA', typeof esc === 'number' ? `1:${esc}` : String(esc));
  cel(cx0 + 120, 'DATA', op.data || new Date().toLocaleDateString('pt-BR'), 2.4);
  cel(cx0 + 145, 'PRANCHA', `A${String(num).padStart(2, '0')}/${String(total).padStart(2, '0')}`);
  tx(cx0 + 2, cy0 + 7, 1.8, 'RESPONSÁVEL TÉCNICO');
  tx(cx0 + 2, cy0 + 2.6, 2.6, ([ms.responsavel || modelo.doc.author, ms.registro].filter(Boolean).join(' · ') || '—').slice(0, 44));
  const loc = modelo.doc.project?.location;
  tx(cx0 + 72, cy0 + 7, 1.8, ms.proprietario ? 'PROPRIETÁRIO · LOCAL' : 'LOCAL');
  tx(cx0 + 72, cy0 + 2.6, 2.6, ([ms.proprietario, loc?.address, loc?.city].filter(Boolean).join(' · ') || '—').slice(0, 66));
  return c.join('\n');
}

// ---------- peças de desenho (cada uma escreve operadores PDF em c, em mm do papel) ----------
const mmPt = (v) => n2(v * PT);
function texto(c, x, y, tam, txt, negrito = false) { c.push(`BT /${negrito ? 'F2' : 'F1'} ${n2(tam * PT)} Tf ${mmPt(x)} ${mmPt(y)} Td ${pdfTexto(txt)} Tj ET`); }

// caixa (em metros) do que aparece na planta do nível
export function limitesPlanta(modelo, geos, nivelId, implantacao = false) {
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  const amplia = (p) => { mn = [Math.min(mn[0], p[0]), Math.min(mn[1], p[1])]; mx = [Math.max(mx[0], p[0]), Math.max(mx[1], p[1])]; };
  // implantação: o lote com 6 m de entorno (ou o terreno, se não houver lote)
  if (implantacao) {
    const lotes = modelo.elementos.filter((e) => e.cls === 'lote' && modelo.visivel(e));
    if (lotes.length) { for (const l of lotes) for (const q of l.pts) { amplia([q[0] - 6, q[1] - 6]); amplia([q[0] + 6, q[1] + 6]); } return { mn, mx }; }
    for (const t of modelo.elementos.filter((e) => e.cls === 'terrain' && e.mostrar !== false)) for (const q of t.pts) amplia(q);
    if (isFinite(mn[0])) return { mn, mx };
  }
  for (const e of modelo.elementos) {
    if (e.level !== nivelId || !modelo.visivel(e)) continue;
    const g = geos.get(e.id);
    if (e.cls === 'wall' && g) g.contorno.forEach(amplia);
    if ((e.cls === 'slab' || e.cls === 'mass' || e.cls === 'zone') && e.pts) e.pts.forEach(amplia);
    if ((e.cls === 'object' || e.cls === 'column') && g) g.pegada.forEach(amplia);
    if ((e.cls === 'lote' || e.cls === 'pad') && g) g.pegada.forEach(amplia);
  }
  for (const gr of modelo.elementos.filter((e) => e.cls === 'grid' && modelo.visivel(e))) for (const t of desenhoGrelha(gr).textos) { amplia([t.p[0] - R_BOLHA, t.p[1] - R_BOLHA]); amplia([t.p[0] + R_BOLHA, t.p[1] + R_BOLHA]); }
  if (!isFinite(mn[0])) { mn = [0, 0]; mx = [10, 10]; }
  return { mn, mx };
}

// planta do nível com o centro em (ox, oy) mm, na escala 1:esc
function desenharPlanta(c, modelo, geos, nivel, ox, oy, esc, repr = null) {
  const R = representacao(modelo, repr), op = R.op;
  const els = modelo.elementos.filter((e) => e.level === nivel.id && e.cls !== 'opening' && modelo.visivel(e));
  const { mn, mx } = limitesPlanta(modelo, geos, nivel.id, !!op.implantacao);
  const k = 1000 / esc; // mm de papel por metro
  const cx = (mn[0] + mx[0]) / 2, cy = (mn[1] + mx[1]) / 2;
  const X = (p) => n2((ox + (p[0] - cx) * k) * PT), Y = (p) => n2((oy + (p[1] - cy) * k) * PT);
  const mm = mmPt;
  const lw = (v) => c.push(`${n2(Math.max(0.05, v) * PT)} w`);
  const rgb = (h) => hexRgb(h).map((v) => n2(v)).join(' ');
  const pena = (papel, corLinha = null) => { const q = R.caneta(papel); c.push(`${rgb(corLinha || q.cor)} RG`); lw(q.peso || 0.1); };
  const fundo = (h) => c.push(`${rgb(h)} rg`);
  const poli = (pts, op2) => { c.push(`${X(pts[0])} ${Y(pts[0])} m ${pts.slice(1).map((p) => `${X(p)} ${Y(p)} l`).join(' ')} h ${op2}`); };
  const linha = (a, b) => c.push(`${X(a)} ${Y(a)} m ${X(b)} ${Y(b)} l S`);
  const tx = (x, y, tam, txt, negrito = false) => texto(c, x, y, tam, txt, negrito);
  const externas = paredesExternas(modelo, geos), ctx = { externas, sobre: R.sobre };
  const sob = (e) => sobreposicao(modelo, e, ctx);
  const hachurarId = (poly, tid) => { const t = R.trama(tid); if (!t || t.tipo === 'vazio') return; if (t.tipo === 'cheio') { fundo(R.caneta('trama').cor); poli(poly, 'f'); return; } pena('trama'); for (const [a, b] of linhasTrama(poly, t, k)) linha(a, b); };
  // linhas em vista com a representação do elemento
  const emVista = (e, papel, fn) => {
    const r = e.repr || {}, s = sob(e);
    pena(papel, s?.linha || r.linhaVista); if (r.pesoVista) lw(r.pesoVista);
    if (DASH[r.tracejado]) c.push(DASH[r.tracejado]);
    fn(); c.push('[] 0 d');
  };
  c.push('1 J 1 j');
  // ambientes: fundo da categoria (ou da sobreposição)
  if (op.ambientes === 'cor') {
    const cats = modelo.doc.zoneCats || [];
    for (const z of els.filter((x) => x.cls === 'zone')) { const s = sob(z); fundo(s?.cor || (cats.find((q) => q.id === z.cat) || cats[0])?.cor || R.caneta('ambiente').cor); poli(z.pts, 'f'); }
  }
  // terreno: curvas de nível (o existente tracejado, quando há proposto), principais mais grossas e rotuladas
  // o terreno pode ser bem maior que o edifício: recorta no quadro da planta (com folga de 2 m)
  const clipT = `q ${X([mn[0] - 2, 0])} ${Y([0, mn[1] - 2])} ${n2((mx[0] - mn[0] + 4) * k * PT)} ${n2((mx[1] - mn[1] + 4) * k * PT)} re W n`;
  for (const t of els.filter((x) => x.cls === 'terrain')) {
    const g = geos.get(t.id); if (!g) continue;
    c.push(clipT);
    pena('projecao'); lw(R.caneta('projecao').peso * 0.8);
    if (t.mostrar === false) c.push('[1.5 1] 0 d');
    for (const [a, b] of g.plan) linha(a, b);
    if (t.mostrar !== false) { lw(R.caneta('projecao').peso * 2); for (const [a, b] of g.grossas || []) linha(a, b); }
    c.push('[] 0 d');
    if (t.mostrar !== false) { c.push(`${rgb('#6b5a3a')} rg`); for (const r of (g.rotulos || []).filter((r) => r.p[0] > mn[0] - 2 && r.p[0] < mx[0] + 2 && r.p[1] > mn[1] - 2 && r.p[1] < mx[1] + 2).slice(0, 80)) texto(c, ox + (r.p[0] - cx) * k - 3, oy + (r.p[1] - cy) * k + 0.4, 1.6, r.txt); c.push('0 g'); }
    c.push('Q');
  }
  for (const e of els.filter((x) => x.cls === 'pad' || x.cls === 'subdiv')) { const g = geos.get(e.id); if (!g) continue; pena('projecao'); if (e.cls === 'subdiv') c.push('[0.8 0.6] 0 d'); for (const [a, b] of g.plan) linha(a, b); c.push('[] 0 d'); }
  // implantação: projeção do edifício (contorno de todos os pavimentos e da cobertura) e os recuos do lote
  if (op.implantacao) {
    pena('projecao'); lw(0.25); c.push('[2 1] 0 d');
    for (const e of modelo.elementos.filter((x) => x.level !== nivel.id && modelo.visivel(x) && (x.cls === 'roof' || x.cls === 'slab'))) { const g = geos.get(e.id); const pts = g?.pegada || e.pts; if (pts?.length > 2) poli(pts, 'S'); }
    c.push('[] 0 d');
    for (const l of els.filter((x) => x.cls === 'lote')) {
      const r = recuar(l.pts, l.recuos || [5, 1.5, 3, 1.5]);
      if (!r) continue;
      pena('cota'); lw(0.13); c.push('[0.8 0.8] 0 d'); poli(r, 'S'); c.push('[] 0 d');
      c.push(`${rgb(R.caneta('cota').cor)} rg`);
      const P = l.pts, sg = area2d(P) < 0 ? -1 : 1;
      P.forEach((a, i) => { const b = P[(i + 1) % P.length], u = v2.norm(v2.sub(b, a)), nl = [-u[1] * sg, u[0] * sg], rr = (l.recuos || [5, 1.5, 3, 1.5])[i] ?? 0, m0 = v2.lerp(a, b, 0.5), q = v2.add(m0, v2.mul(nl, rr / 2)); if (rr > 0) texto(c, ox + (q[0] - cx) * k - 5, oy + (q[1] - cy) * k - 0.6, 1.7, `recuo ${rr.toFixed(2).replace('.', ',')}`); });
      c.push('0 g');
    }
  }
  // lote: linha de divisa traço-ponto, com rumo e distância de cada lado
  for (const l of els.filter((x) => x.cls === 'lote')) {
    pena('simbolo', '#8a2b1f'); lw(0.35); c.push('[4 1 0.6 1] 0 d'); poli(l.pts, 'S'); c.push('[] 0 d');
    const geo = modelo.doc.project?.geo;
    c.push(`${rgb('#8a2b1f')} rg`);
    l.pts.forEach((pa, i) => {
      const pb = l.pts[(i + 1) % l.pts.length], E1 = paraGeo(geo, pa[0], pa[1]), E2 = paraGeo(geo, pb[0], pb[1]);
      const mx2 = (pa[0] + pb[0]) / 2, my2 = (pa[1] + pb[1]) / 2;
      texto(c, ox + (mx2 - cx) * k - 8, oy + (my2 - cy) * k + 1.2, 1.7, `${rumoDe(azimute(E1, E2))} · ${(Math.hypot(pb[0] - pa[0], pb[1] - pa[1])).toFixed(2).replace('.', ',')} m`);
      texto(c, ox + (pa[0] - cx) * k + 0.8, oy + (pa[1] - cy) * k + 0.8, 1.8, `V${i + 1}`, true);
    });
    c.push('0 g');
  }
  // lajes do nível: projeção
  for (const e of els.filter((x) => x.cls === 'slab')) emVista(e, 'projecao', () => { if (e.repr?.tramaVista) hachurarId(e.pts, e.repr.tramaVista); pena('projecao', sob(e)?.linha || e.repr?.linhaVista); if (e.repr?.pesoVista) lw(e.repr.pesoVista); poli(e.pts, 'S'); });
  // paredes e pilares cortados: poché, trama do material ou só contorno; a sobreposição troca o fundo e a linha
  const paredes = els.filter((x) => x.cls === 'wall').map((e) => ({ e, g: geos.get(e.id) })).filter((x) => x.g);
  const hachurar = (poly, mat) => {
    const t = R.trama(materialPorNome(modelo, mat)?.trama || 'T-VAZIO');
    if (!t || t.tipo === 'vazio') return;
    if (t.tipo === 'cheio') { fundo(R.caneta('trama').cor); poli(poly, 'f'); return; }
    pena('trama');
    for (const [a, b] of linhasTrama(poly, t, k)) linha(a, b);
  };
  // representação do elemento (Definições → Planta e corte): trama, fundo e linha próprios; a sobreposição fica por cima
  const cortado = (e, contorno, matNucleo, faixas) => {
    const s = sob(e), r = e.repr || {};
    if (s?.cor) { fundo(s.cor); poli(contorno, 'f'); }
    else if (r.fundoCorte || r.tramaCorte) {
      fundo(r.fundoCorte || '#ffffff'); poli(contorno, 'f');
      if (r.tramaCorte) hachurarId(contorno, r.tramaCorte);
    }
    else if (op.poche === 'cheio') { fundo(R.caneta('poche').cor); poli(contorno, 'f'); }
    else if (op.poche === 'trama') {
      fundo('#ffffff'); poli(contorno, 'f');
      if (op.camadas && faixas.length) for (const f of faixas) hachurar(f.pts, f.material);
      else hachurar(contorno, matNucleo);
    }
    if (op.camadas && faixas.length && !s?.cor && !r.tramaCorte) { pena('camada'); for (const f of faixas) if (f.divisa) linha(f.divisa[0], f.divisa[1]); }
    pena('corte', s?.linha || r.linhaCorte); if (r.pesoCorte) lw(r.pesoCorte);
    if (s?.tracejado) c.push('[2 1] 0 d'); else if (DASH[r.tracejado]) c.push(DASH[r.tracejado]);
    poli(contorno, 'S'); c.push('[] 0 d');
  };
  for (const { e, g } of paredes) {
    const t = modelo.tipoParede(e.type), nucleo = (t.layers || []).reduce((m2, l) => (!m2 || l[1] > m2[1] ? l : m2), null);
    cortado(e, g.contorno, nucleo?.[0], op.camadas ? faixasCamadas(modelo, e, g) : []);
  }
  // vãos: apaga o corte e desenha os batentes
  for (const { e, g } of paredes) {
    const t = modelo.tipoParede(e.type).thickness;
    for (const a of g.aberturas) {
      const cm = caminho(e);
      const pts = [];
      const passos = Math.max(1, Math.ceil((a.s1 - a.s0) / 0.1));
      const lado = (sgn) => { const q = []; for (let i = 0; i <= passos; i++) { const s = a.s0 + ((a.s1 - a.s0) * i) / passos; const P = cm.P(s), T = cm.T(s); q.push([P[0] - T[1] * sgn * (t / 2 + 0.004), P[1] + T[0] * sgn * (t / 2 + 0.004)]); } return q; };
      pts.push(...lado(1), ...lado(-1).reverse());
      fundo('#ffffff'); poli(pts, 'f');
      pena('corte');
      for (const s of [a.s0, a.s1]) { const P = cm.P(s), T = cm.T(s); linha([P[0] - T[1] * t / 2, P[1] + T[0] * t / 2], [P[0] + T[1] * t / 2, P[1] - T[0] * t / 2]); }
    }
  }
  for (const e of els.filter((x) => x.cls === 'column')) {
    const g = geos.get(e.id); if (!g) continue;
    cortado(e, g.contorno, modelo.material(modelo.tipoPilar(e.type).material)?.name || 'Concreto', []);
    for (const f of g.furos || []) { fundo('#ffffff'); poli(f, 'f'); pena('corte', sob(e)?.linha || e.repr?.linhaCorte); poli(f, 'S'); } // tubos: o vazio por dentro
    if (g.plan?.length) emVista(e, 'projecao', () => { for (const [a, b] of g.plan) linha(a, b); }); // coluna clássica: plinto e ábaco em projeção
  }
  pena('projecao'); c.push('[1.2 0.8] 0 d');
  for (const e of els.filter((x) => x.cls === 'beam')) { const g = geos.get(e.id); if (g) poli(g.contorno, 'S'); }
  c.push('[] 0 d');
  // esquadrias (linhas da planta da parede), formas, mobiliário e Siga-me
  pena('esquadria');
  for (const { g } of paredes) for (const [a, b] of g.plan) linha(a, b);
  for (const e of els.filter((x) => x.cls === 'mass')) emVista(e, 'projecao', () => poli(e.pts, 'S'));
  if (op.mobiliario) for (const e of els.filter((x) => x.cls === 'object')) { const g = geos.get(e.id); if (g) emVista(e, 'mobiliario', () => { for (const [a, b] of g.plan) linha(a, b); }); }
  for (const e of els.filter((x) => x.cls === 'sweep')) { const g = geos.get(e.id); if (g) emVista(e, 'projecao', () => { for (const [a, b] of g.plan) linha(a, b); }); }
  // grelha estrutural (todos os níveis): traço-ponto fino e bolhas com o nome
  if (op.eixos) for (const gr of modelo.elementos.filter((x) => x.cls === 'grid' && modelo.visivel(x))) {
    const dg = desenhoGrelha(gr);
    pena('eixo');
    for (const [a, b] of dg.tracos) linha(a, b);
    lw(R.caneta('eixo').peso * 1.8);
    for (const [a, b] of dg.bolhas) linha(a, b);
    c.push(`${rgb(R.caneta('texto').cor)} rg`);
    for (const t of dg.textos) { const tam = Math.min(3.5, Math.max(1.8, R_BOLHA * k * 0.9)), w = String(t.txt).length * tam * 0.3; tx(ox + (t.p[0] - cx) * k - w, oy + (t.p[1] - cy) * k - tam * 0.36, tam, t.txt, true); }
  }

  // cotas (presas ao modelo) e linhas de corte
  const azul = rgb(R.caneta('cota').cor);
  pena('cota');
  const cotas = [];
  for (const e of modelo.elementos) {
    if (!modelo.visivel(e)) continue;
    if (e.cls === 'dim' && e.level === nivel.id && op.cotas) {
      const [pa, pb] = resolverCota(modelo, e), dc = desenhoCota(pa, pb, e.off);
      if (!dc) continue;
      for (const [p, q] of dc.segs) linha(p, q);
      cotas.push(dc);
    }
  }
  // anotações: cota de nível, texto, etiqueta, cota radial e de ângulo
  pena('cota'); c.push(`${rgb(R.caneta('texto').cor)} RG`);
  const anots = [];
  for (const e of modelo.elementos) {
    if (e.cls !== 'anot' || e.level !== nivel.id || e.vista || !modelo.visivel(e) || !op.anotacoes) continue;
    const da = desenhoAnotacao(modelo, geos, e);
    if (da.corLinha || da.espLinha) { c.push('q'); if (da.corLinha) c.push(`${rgb(da.corLinha)} RG`); if (da.espLinha) lw(da.espLinha); }
    for (const [p, q] of da.segs) linha(p, q);
    if (da.corLinha || da.espLinha) c.push('Q');
    anots.push(da);
  }
  // marcas dos detalhes desta planta (bolha com número e prancha)
  if (op.anotacoes !== false) { pena('simbolo'); for (const mk of marcasDaVista(modelo, 'planta', nivel.id, 0.25 * esc / 50)) { for (const [a, b] of mk.segs) linha(a, b); anots.push(mk); } }
  pena('simbolo'); lw(R.caneta('simbolo').peso * 0.7); c.push('[3 1 0.5 1] 0 d');
  const secs = modelo.elementos.filter((e) => e.cls === 'section' && e.kind !== 'interna' && modelo.visivel(e));
  for (const e of secs) linha(e.a, e.b);
  c.push('[] 0 d'); pena('simbolo');
  for (const e of secs) { const { n } = camCorte(e); for (const p of [e.a, e.b]) { const q = [p[0] + n[0] * 0.6, p[1] + n[1] * 0.6]; linha(p, q); } }

  c.push('0 g 0 G');
  // rótulos dos ambientes: nome em caixa alta e área (centralizados; Helvetica ≈ 0,5 da altura por letra)
  for (const z of els.filter((x) => x.cls === 'zone' && op.ambientes !== 'oculto')) {
    const g = geos.get(z.id), q = pontoRotulo(z.pts);
    const px = ox + (q[0] - cx) * k, py = oy + (q[1] - cy) * k;
    const nome = String(z.name).toUpperCase(), area = `${(g ? g.area : 0).toFixed(2).replace('.', ',')} m²`;
    const lb = Math.max(nome.length * 2.2 * 0.66, area.length * 1.9 * 0.56) + 2.4;
    c.push(`1 g ${mm(px - lb / 2)} ${mm(py - 3.4)} ${mm(lb)} ${mm(6.9)} re f 0 g`);
    tx(px - nome.length * 2.2 * 0.31, py + 0.6, 2.2, nome, true);
    tx(px - area.length * 1.9 * 0.27, py - 2.4, 1.9, area);
  }
  // texto das cotas, girado ao longo da linha
  for (const dc of cotas) {
    const px = ox + (dc.texto[0] - cx) * k, py = oy + (dc.texto[1] - cy) * k;
    const t = dc.valor.toFixed(2).replace('.', ','), co = Math.cos(dc.ang), si = Math.sin(dc.ang), w = t.length * 2 * 0.28;
    const x0 = px - co * w, y0 = py - si * w;
    c.push(`${azul} rg BT /F1 ${n2(2 * PT)} Tf ${n2(co)} ${n2(si)} ${n2(-si)} ${n2(co)} ${mm(x0)} ${mm(y0)} Tm ${pdfTexto(t)} Tj ET 0 g`);
  }
  for (const e of secs) for (const p of [e.a, e.b]) tx(ox + (p[0] - cx) * k - 1.2, oy + (p[1] - cy) * k + 1.2, 3, e.letra || '', true);
  for (const da of anots) for (const t of da.textos) {
    const tam = Math.max(1.6, Math.min(6, t.tam * k)), co = Math.cos(t.ang), si = Math.sin(t.ang), w = t.alinha === 'centro' ? String(t.txt).length * tam * 0.27 : t.alinha === 'direita' ? String(t.txt).length * tam * 0.54 : 0;
    const px = ox + (t.p[0] - cx) * k - co * w + si * tam * 0.35, py = oy + (t.p[1] - cy) * k - si * w - co * tam * 0.35;
    const s = t.estilo, fn = s?.negrito ? 'F2' : 'F1', cor = s?.cor ? `${rgb(s.cor)} rg` : '0 g';
    if (s?.mascara) { const L = String(t.txt).length * tam * 0.55; c.push(`q 1 g ${n2(co)} ${n2(si)} ${n2(-si)} ${n2(co)} ${mm(px)} ${mm(py)} cm ${mm(-0.4)} ${mm(-tam * 0.25)} ${mm(L + 0.8)} ${mm(tam * 1.15)} re f Q`); }
    // itálico: inclinação de 12° na matriz do texto (o Helvetica do PDF não tem a variante oblíqua embutida aqui)
    const k2 = s?.italico ? 0.21 : 0;
    c.push(`${cor} BT /${fn} ${n2(tam * PT)} Tf ${n2(co)} ${n2(si)} ${n2(-si + co * k2)} ${n2(co + si * k2)} ${mm(px)} ${mm(py)} Tm ${pdfTexto(t.txt)} Tj ET 0 g`);
  }
  c.push('0 g 0 G');
  return { w: (mx[0] - mn[0]) * k, h: (mx[1] - mn[1]) * k };
}

// título de vista: nome em caixa alta, escala embaixo, linha entre os dois
function tituloVista(c, x, y, titulo, sub) {
  texto(c, x, y, 3.2, String(titulo).toUpperCase(), true);
  c.push(`0 G ${n2(0.25 * PT)} w ${mmPt(x)} ${mmPt(y - 1.4)} m ${mmPt(x + Math.max(50, String(titulo).length * 2.1))} ${mmPt(y - 1.4)} l S`);
  if (sub) texto(c, x, y - 5.2, 2.4, sub);
}

// rosa do norte com o centro em (nx, ny)
function norte(c, modelo, nx, ny) {
  const na = ((modelo.doc.project?.northAngle || 0) * Math.PI) / 180, rr = 7;
  const rot = (x, y) => [nx + x * Math.cos(na) - y * Math.sin(na), ny + x * Math.sin(na) + y * Math.cos(na)];
  c.push(`0 G 0 g ${n2(0.25 * PT)} w ${mmPt(nx + rr)} ${mmPt(ny)} m`);
  for (let i = 1; i <= 36; i++) { const a = (i / 36) * Math.PI * 2; c.push(`${mmPt(nx + Math.cos(a) * rr)} ${mmPt(ny + Math.sin(a) * rr)} l`); }
  c.push('S');
  const tri = [rot(0, rr), rot(-2.4, -rr * 0.6), rot(0, -rr * 0.25), rot(2.4, -rr * 0.6)];
  c.push(`${tri.map((p, i) => `${mmPt(p[0])} ${mmPt(p[1])} ${i ? 'l' : 'm'}`).join(' ')} h f`);
  const pn = rot(0, rr + 3.2);
  texto(c, pn[0] - 1.1, pn[1] - 1, 3, 'N', true);
}

// escala gráfica de 5 m
function escalaGrafica(c, x, y, esc) {
  const eg = (5 * 1000) / esc;
  c.push(`0 G ${n2(0.25 * PT)} w`);
  for (let i = 0; i < 5; i++) c.push(`${i % 2 ? '1' : '0'} g ${mmPt(x + (i * eg) / 5)} ${mmPt(y)} ${mmPt(eg / 5)} ${mmPt(1.2)} re B`);
  c.push('0 g');
  texto(c, x, y + 2.2, 2, '0'); texto(c, x + eg - 1, y + 2.2, 2, '5 m');
}

// corte/fachada (imagem) com o canto inferior esquerdo em (x0, y0), mais as linhas de nível
function desenharImagem(c, img, x0, y0, nome, modelo = null) {
  const k = 1000 / img.escala, wmm = img.larguraM * k, hmm = img.alturaM * k;
  if (img.vetor) desenharCorteVetorial(c, img, x0, y0, modelo || img.modelo);
  else c.push(`q ${mmPt(wmm)} 0 0 ${mmPt(hmm)} ${mmPt(x0)} ${mmPt(y0)} cm /${nome} Do Q`);
  c.push(`0.04 0.36 0.71 RG 0.04 0.36 0.71 rg [2 1] 0 d ${n2(0.13 * PT)} w`);
  for (const l of img.niveis) {
    const y = y0 + (l.cota - img.z0) * k;
    if (y < y0 - 1 || y > y0 + hmm + 1) continue;
    c.push(`${mmPt(x0)} ${mmPt(y)} m ${mmPt(x0 + wmm + 6)} ${mmPt(y)} l S`);
    texto(c, x0 + wmm + 7, y + 0.6, 2.2, l.nome.toUpperCase(), true);
    texto(c, x0 + wmm + 7, y - 2.6, 2.2, `${l.cota >= 0 ? '+' : ''}${l.cota.toFixed(2).replace('.', ',')}`);
  }
  c.push('[] 0 d 0 g 0 G');
  // cotas de altura: corrente geral à esquerda e, em cada esquadria cortada, peitoril · altura · verga
  if (img.alturas) {
    const Y = (z) => y0 + (z - img.z0) * k;
    const xg = x0 - 4;
    const corrente = (x, zs, txtEsq) => {
      const ys = zs.map(Y).filter((y) => y >= y0 - 0.5 && y <= y0 + hmm + 0.5);
      if (ys.length < 2) return;
      c.push(`${n2(0.13 * PT)} w ${mmPt(x)} ${mmPt(ys[0] - 1)} m ${mmPt(x)} ${mmPt(ys[ys.length - 1] + 1)} l S`);
      for (const y of ys) c.push(`${mmPt(x - 0.8)} ${mmPt(y - 0.8)} m ${mmPt(x + 0.8)} ${mmPt(y + 0.8)} l S ${mmPt(x - 1.4)} ${mmPt(y)} m ${mmPt(x + 1.4)} ${mmPt(y)} l S`);
      for (let i = 0; i + 1 < ys.length; i++) {
        const v = ((ys[i + 1] - ys[i]) / k).toFixed(2).replace('.', ','), tam = 2, w = v.length * tam * 0.28;
        if (ys[i + 1] - ys[i] < tam * 0.9) continue;
        const tx = txtEsq ? x - 0.7 : x + 2.4, ty = (ys[i] + ys[i + 1]) / 2 - w / 2;
        c.push(`BT /F1 ${n2(tam * PT)} Tf 0 1 -1 0 ${mmPt(tx)} ${mmPt(ty)} Tm ${pdfTexto(v)} Tj ET`);
      }
    };
    c.push('0.04 0.36 0.71 RG 0.04 0.36 0.71 rg');
    corrente(xg, img.alturas.geral, true);
    for (const ab of img.alturas.aberturas) { const xa = x0 + (ab.s - img.s0) * k, fora = xa > x0 + wmm / 2; corrente(xa + (fora ? 3 : -3), ab.zs, !fora); }
    c.push('0 g 0 G');
  }
  return { w: wmm + 26, h: hmm };
}

// corte/fachada em linhas, com os MESMOS atributos da planta: o conjunto de canetas, a vista do modelo (poché
// cheio, trama do material ou só contorno), a sobreposição gráfica ativa e a representação de cada elemento (Definições)
function desenharCorteVetorial(c, img, x0, y0, modelo) {
  const k = 1000 / img.escala, V = img.vetor, X = (p) => mmPt(x0 + (p[0] - img.s0) * k), Y = (p) => mmPt(y0 + (p[1] - img.z0) * k);
  const R = representacao(modelo, img.repr || null), op = R.op;
  const rgb = (h) => hexRgb(h).map((v) => n2(v)).join(' ');
  const lw = (v) => c.push(`${n2(Math.max(0.05, v) * PT)} w`);
  const pena = (papel, cor = null) => { const q = R.caneta(papel); c.push(`${rgb(cor || q.cor)} RG`); lw(q.peso || 0.1); };
  const ctx = { externas: img.externas || new Set(), sobre: R.sobre }, sob = (e) => (e ? sobreposicao(modelo, e, ctx) : null);
  const poli = (L, opr) => c.push(`${X(L[0])} ${Y(L[0])} m ${L.slice(1).map((p) => `${X(p)} ${Y(p)} l`).join(' ')} h ${opr}`);
  // material do núcleo de cada elemento cortado (é ele que dá a trama, como no ArchiCAD)
  const matDe = (e) => {
    if (!e) return null;
    if (e.cls === 'wall') return (modelo.tipoParede(e.type).layers || []).reduce((m, l) => (!m || l[1] > m[1] ? l : m), null)?.[0];
    if (e.cls === 'column') return modelo.material(modelo.tipoPilar(e.type).material)?.name;
    if (e.cls === 'slab' || e.cls === 'beam' || e.cls === 'stair') return 'Concreto';
    return e.material ? modelo.material(e.material)?.name : null;
  };
  const hachurar = (L, t) => {
    if (!t || t.tipo === 'vazio') return;
    if (t.tipo === 'cheio') { c.push(`${rgb(R.caneta('trama').cor)} rg`); poli(L, 'f'); return; }
    pena('trama'); for (const [a, b] of linhasTrama(L, t, k)) c.push(`${X(a)} ${Y(a)} m ${X(b)} ${Y(b)} l S`);
  };
  c.push('q 1 J 1 j');
  // linhas em vista (projeção); o vidro com a caneta das esquadrias, mais fina
  for (const l of V.linhas) {
    const e = modelo.el(l.id), s = sob(e), r = e?.repr || {};
    if (l.vidro) { pena('esquadria'); lw(R.caneta('esquadria').peso * 0.6); }
    else { pena(e?.cls === 'object' ? 'mobiliario' : 'projecao', s?.linha || r.linhaVista); if (r.pesoVista) lw(r.pesoVista); }
    if (DASH[r.tracejado]) c.push(DASH[r.tracejado]);
    c.push(`${X(l.a)} ${Y(l.a)} m ${X(l.b)} ${Y(l.b)} l S`);
    if (DASH[r.tracejado]) c.push('[] 0 d');
  }
  // o que o plano corta: fundo (sobreposição › representação › vista do modelo), trama e contorno
  for (const ct of V.cortes) {
    const e = modelo.el(ct.id), s = sob(e), r = e?.repr || {};
    // laços dentro de outro laço do mesmo elemento são furos (tubos): o preenchimento é par-ímpar e a trama pula o furo
    const dentro = (p, P) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };
    const furo = (L) => ct.laços.some((M) => M !== L && dentro(L[0], M));
    if (ct.laços.length > 1 && ct.laços.some(furo)) {
      const todos = ct.laços.map((L) => `${X(L[0])} ${Y(L[0])} m ${L.slice(1).map((p) => `${X(p)} ${Y(p)} l`).join(' ')} h`).join(' ');
      const cor = s?.cor || r.fundoCorte || (op.poche === 'cheio' ? R.caneta('poche').cor : '#ffffff');
      c.push(`${rgb(cor)} rg ${todos} f*`);
      pena('corte', s?.linha || r.linhaCorte); c.push(`${todos} S`);
      continue;
    }
    for (const L of ct.laços) {
      if (s?.cor) { c.push(`${rgb(s.cor)} rg`); poli(L, 'f'); }
      else if (r.fundoCorte || r.tramaCorte) { c.push(`${rgb(r.fundoCorte || '#ffffff')} rg`); poli(L, 'f'); if (r.tramaCorte) hachurar(L, R.trama(r.tramaCorte)); }
      else if (op.poche === 'cheio') { c.push(`${rgb(R.caneta('poche').cor)} rg`); poli(L, 'f'); }
      else if (op.poche === 'trama') { c.push('1 g'); poli(L, 'f'); hachurar(L, R.trama(materialPorNome(modelo, matDe(e))?.trama || 'T-VAZIO')); }
      pena('corte', s?.linha || r.linhaCorte); if (r.pesoCorte) lw(r.pesoCorte);
      if (s?.tracejado) c.push('[2 1] 0 d'); else if (DASH[r.tracejado]) c.push(DASH[r.tracejado]);
      poli(L, 'S'); c.push('[] 0 d');
    }
  }
  // rótulos e textos desenhados neste corte
  if (img.secId && op.anotacoes !== false) for (const e of modelo.elementos) {
    if (e.cls !== 'anot' || e.vista !== img.secId || !modelo.visivel(e)) continue;
    const da = desenhoAnotacao(modelo, img.geos || new Map(), e); pena('cota'); c.push(`${rgb(R.caneta('texto').cor)} RG`);
    for (const [a, b] of da.segs) c.push(`${X(a)} ${Y(a)} m ${X(b)} ${Y(b)} l S`);
    for (const t of da.textos) { const tam = Math.max(1.6, Math.min(6, t.tam * k)), co = Math.cos(t.ang || 0), si = Math.sin(t.ang || 0), w = t.alinha === 'centro' ? String(t.txt).length * tam * 0.27 : t.alinha === 'direita' ? String(t.txt).length * tam * 0.54 : 0;
      c.push(`0 g BT /F1 ${n2(tam * PT)} Tf ${n2(co)} ${n2(si)} ${n2(-si)} ${n2(co)} ${n2(+X(t.p) - (co * w - si * tam * 0.35) * PT)} ${n2(+Y(t.p) - (si * w + co * tam * 0.35) * PT)} Tm ${pdfTexto(t.txt)} Tj ET`); }
  }
  // marcas dos detalhes que saem deste corte
  if (img.secId) for (const mk of marcasDaVista(modelo, 'corte', img.secId, 0.25 * img.escala / 50)) {
    pena('simbolo'); for (const [a, b] of mk.segs) c.push(`${X(a)} ${Y(a)} m ${X(b)} ${Y(b)} l S`);
    for (const t of mk.textos) { const tam = Math.max(1.6, Math.min(6, t.tam * k)), w = String(t.txt).length * tam * 0.27; c.push(`0 g BT /F2 ${n2(tam * PT)} Tf ${X([t.p[0] - w / k, 0])} ${Y([0, t.p[1]])} Td ${pdfTexto(t.txt)} Tj ET`); }
  }
  c.push('Q 0 g 0 G');
}

// quadro (tabela): { titulo, colunas: [[rótulo, largura mm, 'e'|'d']], linhas: [[...]], total: [...] } com o canto superior esquerdo em (x, y)
export function tamanhoQuadro(q) {
  const w = q.colunas.reduce((s, col) => s + col[1], 0);
  return { w, h: 8 + 5.2 * (q.linhas.length + 1 + (q.total ? 1 : 0)) };
}
function desenharQuadro(c, q, x, y) {
  const { w, h } = tamanhoQuadro(q), lh = 5.2;
  texto(c, x, y - 4, 2.8, String(q.titulo).toUpperCase(), true);
  let yy = y - 8;
  c.push(`0 G ${n2(0.25 * PT)} w ${mmPt(x)} ${mmPt(yy)} m ${mmPt(x + w)} ${mmPt(yy)} l S`);
  const linha = (vals, negrito, fundo) => {
    if (fundo) c.push(`0.95 0.95 0.94 rg ${mmPt(x)} ${mmPt(yy - lh)} ${mmPt(w)} ${mmPt(lh)} re f 0 g`);
    let xx = x;
    vals.forEach((v, i) => {
      const [, cw, al] = q.colunas[i], t = String(v ?? '');
      const tw = t.length * 2.1 * (negrito ? 0.56 : 0.5);
      texto(c, al === 'd' ? xx + cw - 1.5 - tw : xx + 1.5, yy - lh + 1.6, 2.1, t, negrito);
      xx += cw;
    });
    yy -= lh;
    c.push(`0.8 G ${n2(0.1 * PT)} w ${mmPt(x)} ${mmPt(yy)} m ${mmPt(x + w)} ${mmPt(yy)} l S 0 G`);
  };
  linha(q.colunas.map((col) => col[0]), true, true);
  q.linhas.forEach((l) => linha(l, false, false));
  if (q.total) linha(q.total, true, true);
  c.push(`0 G ${n2(0.25 * PT)} w ${mmPt(x)} ${mmPt(yy)} m ${mmPt(x + w)} ${mmPt(yy)} l S`);
  return { w, h };
}

export { desenharPlanta, desenharImagem, desenharQuadro, tituloVista, norte, escalaGrafica, carimbo };

// conteúdo de uma prancha automática: planta do nível + carimbo
function prancha(modelo, geos, nivel, op, num, total) {
  const [W, H] = FORMATOS[op.formato] || FORMATOS.A3;
  const c = [];
  const m = 10, carH = 34;
  const ax0 = m + 5, ay0 = m + carH + 6, ax1 = W - m - 5, ay1 = H - m - 12;
  const { mn, mx } = limitesPlanta(modelo, geos, nivel.id);
  const larg = mx[0] - mn[0] + 1, alt = mx[1] - mn[1] + 1;
  let esc = op.escala;
  if (!esc) esc = ESCALAS.find((s) => (larg * 1000) / s <= ax1 - ax0 && (alt * 1000) / s <= ay1 - ay0) || 500;
  desenharPlanta(c, modelo, geos, nivel, (ax0 + ax1) / 2, (ay0 + ay1) / 2, esc, op.repr || null);
  tituloVista(c, ax0, ay0 - 4, `PLANTA ${nivel.name}`, `Escala 1:${esc} · cota ${nivel.elevation >= 0 ? '+' : ''}${nivel.elevation.toFixed(2).replace('.', ',')}`);
  escalaGrafica(c, ax0 + 70, ay0 - 6, esc);
  norte(c, modelo, W - m - 14, H - m - 16);
  c.push(carimbo(modelo, { ...op, mestre: op.mestre || (modelo.doc.masters || []).find((x) => x.formato === (op.formato || 'A3')) }, W, H, `PLANTA ${String(nivel.name).toUpperCase()}`, esc, num, total));
  return { W, H, conteudo: c.join('\n'), escala: esc, imagens: [] };
}

// monta o arquivo PDF com uma prancha por nível
export function exportarPDF(modelo, geos, op = {}) {
  const niveis = op.niveis && op.niveis.length ? op.niveis : (op.cortes?.length ? [] : [modelo.niveisOrdenados()[0].id]);
  const total = niveis.length + (op.cortes?.length || 0);
  const pags = niveis.map((id, i) => prancha(modelo, geos, modelo.nivel(id), op, i + 1, total));
  (op.cortes || []).forEach((img, i) => pags.push(pranchaCorte(modelo, img, op, niveis.length + i + 1, total)));
  return montarPDF(modelo, pags);
}

// escreve o arquivo PDF a partir das páginas ({ W, H, conteudo, imagens })
export function montarPDF(modelo, pags) {
  const objs = [];
  const add = (s) => { objs.push(s); return objs.length; };
  const cat = add(null), pagesId = add(null);
  const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = [];
  for (const p of pags) {
    const st = add(`<< /Length ${p.conteudo.length} >>\nstream\n${p.conteudo}\nendstream`);
    let xo = '';
    if (p.imagens && p.imagens.length) {
      // imagens JPEG (DCTDecode): os bytes entram como caracteres 0–255
      const refs = p.imagens.map((img, i) => {
        const j = img.jpeg;
        let bin = '';
        for (let q = 0; q < j.length; q += 0x8000) bin += String.fromCharCode.apply(null, j.subarray(q, q + 0x8000));
        const im = add(`<< /Type /XObject /Subtype /Image /Width ${img.wpx} /Height ${img.hpx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n${bin}\nendstream`);
        return `/Im${i + 1} ${im} 0 R`;
      });
      xo = ` /XObject << ${refs.join(' ')} >>`;
    }
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${n2(p.W * PT)} ${n2(p.H * PT)}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >>${xo} >> /Contents ${st} 0 R >>`));
  }
  objs[cat - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;
  const info = add(`<< /Title ${pdfTexto(modelo.doc.name || 'Projeto')} /Producer (BIMVOS Studio) /Creator (BIMVOS Studio) >>`);
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // cada caractere da string é um byte (tudo já está em 0–255)
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return { bytes, paginas: pags.length, escalas: pags.map((p) => p.escala) };
}
