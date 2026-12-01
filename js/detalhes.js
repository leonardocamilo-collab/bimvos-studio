// DETALHES CONSTRUTIVOS (a Vista de detalhe do ArchiCAD e a Vista de desenho do Revit):
// um recorte ampliado de um corte, de uma fachada ou de uma planta (o fundo vem do modelo, vivo) e, por cima,
// o desenho 2D do detalhe: linhas, polilinhas, preenchimentos com trama, textos, rótulos, cotas e componentes
// de detalhe da biblioteca (isolamento, impermeabilização, pingadeira, tijolo, madeira, brita, chumbador…).
// Fica em doc.detalhes; vai para as pranchas (em 1:5, 1:10, 1:20…), para o PDF e para o DXF.
import { corteVetorial, caixaModelo } from './corteVetorial.js';
import { pdfTexto } from './pdf.js';
import { linhasTrama, representacao } from './atributos.js';
import { desenhoCota } from './vistas.js';
import { v2 } from './math.js';

export const ESCALAS_DETALHE = [1, 2, 5, 10, 20, 25, 50];
export const CANETAS_DETALHE = { fina: 0.13, media: 0.25, grossa: 0.5, extra: 0.7 };
const PT = 72 / 25.4, n2 = (v) => (Math.round(v * 100) / 100).toString();

// ---------- biblioteca de componentes de detalhe (desenhados em metros, no ponto de inserção) ----------
const ret = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const COMPONENTES = [
  { id: 'isolamento', nome: 'Isolamento térmico (manta)', params: [['w', 'Comprimento', 1.0], ['h', 'Espessura', 0.05]],
    desenhar: ({ w, h }) => { const out = [{ t: 'poli', pts: ret(0, 0, w, h), fechada: true, caneta: 'fina' }], n = Math.max(2, Math.round(w / (h * 0.9))), pts = [];
      for (let i = 0; i <= n * 4; i++) { const x = (w * i) / (n * 4), a = (i / 4) * Math.PI * 2; pts.push([x, h / 2 + (h * 0.42) * Math.sin(a)]); }
      out.push({ t: 'poli', pts, fechada: false, caneta: 'fina' }); return out; } },
  { id: 'impermeabilizacao', nome: 'Impermeabilização (manta)', params: [['w', 'Comprimento', 1.0], ['h', 'Espessura', 0.006]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: ret(0, 0, w, h), fechada: true, caneta: 'grossa', fundo: '#1b1a1a' }] },
  { id: 'tijolo', nome: 'Bloco / tijolo em corte', params: [['w', 'Largura', 0.14], ['h', 'Altura', 0.19]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: ret(0, 0, w, h), fechada: true, caneta: 'media', trama: 'T-ALV' }] },
  { id: 'madeira', nome: 'Peça de madeira em corte', params: [['w', 'Largura', 0.06], ['h', 'Altura', 0.12]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: ret(0, 0, w, h), fechada: true, caneta: 'media' }, { t: 'linha', a: [0, 0], b: [w, h], caneta: 'fina' }, { t: 'linha', a: [0, h], b: [w, 0], caneta: 'fina' }] },
  { id: 'concreto', nome: 'Concreto (região)', params: [['w', 'Largura', 0.4], ['h', 'Altura', 0.12]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: ret(0, 0, w, h), fechada: true, caneta: 'grossa', trama: 'T-CON' }] },
  { id: 'argamassa', nome: 'Argamassa / reboco (região)', params: [['w', 'Largura', 0.4], ['h', 'Espessura', 0.025]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: ret(0, 0, w, h), fechada: true, caneta: 'fina', trama: 'T-PON' }] },
  { id: 'brita', nome: 'Brita / terra compactada', params: [['w', 'Largura', 0.6], ['h', 'Altura', 0.1]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: ret(0, 0, w, h), fechada: true, caneta: 'fina', trama: 'T-TER' }] },
  { id: 'pingadeira', nome: 'Pingadeira / rufo (chapa dobrada)', params: [['w', 'Aba', 0.12], ['h', 'Queda', 0.03], ['t', 'Chapa', 0.002]],
    desenhar: ({ w, h, t }) => [{ t: 'poli', pts: [[0, 0], [w, -0.008], [w + 0.015, -h], [w + 0.015 - t * 1.5, -h], [w - t, -0.008 - t], [0, -t]], fechada: true, caneta: 'media', fundo: '#1b1a1a' }] },
  { id: 'perfilAlu', nome: 'Perfil de alumínio (caixilho)', params: [['w', 'Largura', 0.05], ['h', 'Altura', 0.04], ['t', 'Parede', 0.0015]],
    desenhar: ({ w, h, t }) => [{ t: 'poli', pts: ret(0, 0, w, h), fechada: true, caneta: 'media' }, { t: 'poli', pts: ret(t, t, w - 2 * t, h - 2 * t), fechada: true, caneta: 'fina' }] },
  { id: 'vidro', nome: 'Vidro (espessura)', params: [['w', 'Altura', 0.6], ['h', 'Espessura', 0.008]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: ret(0, 0, h, w), fechada: true, caneta: 'fina', fundo: '#cfe6ee' }] },
  { id: 'chumbador', nome: 'Chumbador / parafuso', params: [['w', 'Comprimento', 0.1], ['h', 'Diâmetro', 0.01]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: ret(0, -h / 2, w, h), fechada: true, caneta: 'fina' }, { t: 'poli', pts: ret(-0.004, -h * 1.1, 0.004, h * 2.2), fechada: true, caneta: 'media', fundo: '#1b1a1a' }, ...Array.from({ length: Math.max(1, Math.round(w / 0.006)) }, (_, i) => ({ t: 'linha', a: [w * 0.35 + i * 0.006, -h / 2], b: [w * 0.35 + i * 0.006 + 0.003, h / 2], caneta: 'fina' })).filter((x) => x.a[0] < w)] },
  { id: 'caimento', nome: 'Seta de caimento (i = %)', params: [['w', 'Comprimento', 0.3], ['h', 'Inclinação (%)', 2]],
    desenhar: ({ w, h }) => [{ t: 'linha', a: [0, 0], b: [w, 0], caneta: 'fina' }, { t: 'linha', a: [w, 0], b: [w - 0.03, 0.012], caneta: 'fina' }, { t: 'linha', a: [w, 0], b: [w - 0.03, -0.012], caneta: 'fina' }, { t: 'texto', p: [w / 2, 0.012], txt: `i = ${String(h).replace('.', ',')} %`, tam: 0.018, alinha: 'centro' }] },
  { id: 'interrupcao', nome: 'Linha de interrupção', params: [['w', 'Comprimento', 0.3], ['h', 'Altura do zigue', 0.03]],
    desenhar: ({ w, h }) => [{ t: 'poli', pts: [[0, 0], [w * 0.45, 0], [w * 0.48, h], [w * 0.52, -h], [w * 0.55, 0], [w, 0]], fechada: false, caneta: 'fina' }] },
  { id: 'eixo', nome: 'Linha de eixo / centro', params: [['w', 'Comprimento', 0.5]],
    desenhar: ({ w }) => [{ t: 'linha', a: [0, 0], b: [w, 0], caneta: 'fina', tracejado: 'traco-ponto' }] },
];
export const componente = (id) => COMPONENTES.find((c) => c.id === id);

// itens de um componente já posicionados (ponto p, giro em graus, espelhado)
export function itensDoComponente(it) {
  const C = componente(it.comp); if (!C) return [];
  const prm = Object.fromEntries(C.params.map(([k, , pad]) => [k, it.prm?.[k] ?? pad]));
  const a = ((it.rot || 0) * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), sx = it.esp ? -1 : 1;
  const T = (q) => [it.p[0] + q[0] * sx * co - q[1] * si, it.p[1] + q[0] * sx * si + q[1] * co];
  return C.desenhar(prm).map((x) => ({ ...x, a: x.a && T(x.a), b: x.b && T(x.b), p: x.p && T(x.p), pts: x.pts && x.pts.map(T) }));
}

// ---------- o fundo (do modelo) ----------
// corte/fachada: (s, z) da linha do corte; planta: (x, y) do projeto. Linhas e laços cortados, recortados na caixa do detalhe.
export function fundoDetalhe(modelo, geos, det, secoes = []) {
  const f = det.fonte || {}, out = { linhas: [], cortes: [] };
  if (f.tipo === 'corte') {
    const sec = secoes.find((s) => s.id === f.ref) || modelo.el(f.ref); const cx = caixaModelo(geos);
    if (!sec || !cx) return out;
    const V = corteVetorial(modelo, geos, sec, cx, { res: 0.008 });
    out.linhas = V.linhas.map((l) => [l.a, l.b, l.vidro]); out.cortes = V.cortes.flatMap((c) => c.laços.map((L) => ({ pts: L, id: c.id })));
  } else if (f.tipo === 'planta') {
    for (const e of modelo.elementos) {
      if (e.level !== f.ref || !modelo.visivel(e) || e.cls === 'zone' || e.cls === 'opening' || e.cls === 'anot') continue;
      const g = geos.get(e.id); if (!g) continue;
      if ((e.cls === 'wall' || e.cls === 'column') && g.contorno) out.cortes.push({ pts: g.contorno, id: e.id });
      for (const s of g.plan || []) out.linhas.push([s[0], s[1], false]);
      if (e.cls === 'slab' && e.pts) e.pts.forEach((p, i) => out.linhas.push([p, e.pts[(i + 1) % e.pts.length], false]));
    }
  }
  const c = det.caixa;
  if (c) { out.linhas = out.linhas.map((l) => recortarLinha(l, c)).filter(Boolean); out.cortes = out.cortes.map((k) => ({ ...k, pts: recortarPoligono(k.pts, c) })).filter((k) => k.pts.length >= 3); }
  return out;
}
function recortarLinha([a, b, vidro], [[x0, y0], [x1, y1]]) { // Liang–Barsky
  let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
    if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; }
    const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1], vidro];
}
function recortarPoligono(P, [[x0, y0], [x1, y1]]) { // Sutherland–Hodgman nos quatro lados
  let out = P;
  for (const [dentro, cruzar] of [
    [(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]]]) {
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) { const a = inp[i], b = inp[(i + 1) % inp.length]; if (dentro(b)) { if (!dentro(a)) out.push(cruzar(a, b)); out.push(b); } else if (dentro(a)) out.push(cruzar(a, b)); }
    if (!out.length) break;
  }
  return out;
}

// caixa total (fundo + itens), em metros do detalhe
export function caixaDetalhe(det, fundo) {
  if (det.caixa) return det.caixa;
  const pts = [...fundo.linhas.flatMap((l) => [l[0], l[1]]), ...fundo.cortes.flatMap((k) => k.pts), ...todosItens(det).flatMap((i) => [i.a, i.b, i.p, i.q, ...(i.pts || [])].filter(Boolean))];
  if (!pts.length) return [[0, 0], [1, 1]];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
}
export const todosItens = (det) => (det.itens || []).flatMap((it) => (it.t === 'comp' ? itensDoComponente(it) : [it]));

// ---------- PDF: o detalhe em escala, com o canto inferior esquerdo em (x0, y0) mm ----------
export function desenharDetalhePDF(c, modelo, geos, det, x0, y0, escala, secoes = []) {
  const fundo = fundoDetalhe(modelo, geos, det, secoes), cx = caixaDetalhe(det, fundo), k = 1000 / escala;
  const X = (p) => n2((x0 + (p[0] - cx[0][0]) * k) * PT), Y = (p) => n2((y0 + (p[1] - cx[0][1]) * k) * PT);
  const R = representacao(modelo), rgb = (h) => { const s = String(h || '#000').replace('#', ''), n = parseInt(s, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => n2(v / 255)).join(' '); };
  const lw = (mm) => c.push(`${n2(Math.max(0.05, mm) * PT)} w`);
  const caminho = (pts, fechada) => `${X(pts[0])} ${Y(pts[0])} m ${pts.slice(1).map((p) => `${X(p)} ${Y(p)} l`).join(' ')}${fechada ? ' h' : ''}`;
  const DASH = { tracejada: '[2 1] 0 d', pontilhada: '[0.4 0.8] 0 d', 'traco-ponto': '[4 1 0.6 1] 0 d' };
  c.push('q 1 J 1 j');
  const w = (cx[1][0] - cx[0][0]) * k, h = (cx[1][1] - cx[0][1]) * k;
  c.push(`${n2(x0 * PT)} ${n2(y0 * PT)} ${n2(w * PT)} ${n2(h * PT)} re W n`); // recorte
  // fundo: cortado em poché claro com contorno grosso, vista em linha fina cinza
  c.push(`0.85 0.85 0.83 rg 0 0 0 RG`); lw(R.caneta('corte').peso * 1.4);
  for (const k2 of fundo.cortes) c.push(`${caminho(k2.pts, true)} B`);
  c.push(`0.45 0.45 0.45 RG`); lw(0.13);
  for (const [a, b] of fundo.linhas) c.push(`${X(a)} ${Y(a)} m ${X(b)} ${Y(b)} l S`);
  // desenho do detalhe
  for (const it of todosItens(det)) {
    const peso = CANETAS_DETALHE[it.caneta || 'media'] || 0.25;
    c.push('0 0 0 RG 0 g'); lw(peso); if (DASH[it.tracejado]) c.push(DASH[it.tracejado]);
    if (it.t === 'linha') c.push(`${X(it.a)} ${Y(it.a)} m ${X(it.b)} ${Y(it.b)} l S`);
    else if (it.t === 'poli' && it.pts?.length > 1) {
      if (it.fechada && (it.fundo || it.trama)) {
        c.push(`${rgb(it.fundo || '#ffffff')} rg ${caminho(it.pts, true)} f 0 g`);
        const t = it.trama && R.trama(it.trama);
        if (t && t.tipo === 'linhas') { lw(0.09); c.push('0.25 0.25 0.25 RG'); for (const [a, b] of linhasTrama(it.pts, t, k)) c.push(`${X(a)} ${Y(a)} m ${X(b)} ${Y(b)} l S`); lw(peso); c.push('0 0 0 RG'); }
        else if (t && t.tipo === 'cheio') c.push(`0.15 0.15 0.15 rg ${caminho(it.pts, true)} f 0 g`);
      }
      c.push(`${caminho(it.pts, it.fechada)} S`);
    } else if (it.t === 'texto') texto(c, it, X, Y, k);
    else if (it.t === 'rotulo') {
      const pts = [it.a, ...(it.pts || []), it.q], dir = it.q[0] >= it.a[0] ? 1 : -1, tam = it.tam || 0.02, L = Math.max(...String(it.txt || '').split('|').map((s) => s.length)) * tam * 0.55;
      lw(0.13); c.push(`${caminho(pts, false)} S ${X(it.q)} ${Y(it.q)} m ${X([it.q[0] + dir * L, it.q[1]])} ${Y(it.q)} l S`);
      const d0 = v2.norm(v2.sub(pts[1], it.a)), n0 = v2.perp(d0), s = tam * 0.5;
      c.push(`${X(it.a)} ${Y(it.a)} m ${X(v2.add(it.a, v2.add(v2.mul(d0, s * 1.6), v2.mul(n0, s * 0.5))))} ${Y(v2.add(it.a, v2.add(v2.mul(d0, s * 1.6), v2.mul(n0, s * 0.5))))} l ${X(v2.add(it.a, v2.add(v2.mul(d0, s * 1.6), v2.mul(n0, -s * 0.5))))} ${Y(v2.add(it.a, v2.add(v2.mul(d0, s * 1.6), v2.mul(n0, -s * 0.5))))} l h f`);
      String(it.txt || '').split('|').forEach((s2, i, arr) => texto(c, { p: [dir > 0 ? it.q[0] + 0.004 : it.q[0] - 0.004, it.q[1] + tam * 0.4 + (arr.length - 1 - i) * tam * 1.45], txt: s2, tam, alinha: dir > 0 ? 'esquerda' : 'direita' }, X, Y, k));
    } else if (it.t === 'cota') {
      const kc = escala / 50, dc = desenhoCota(it.a, it.b, it.off ?? 0.05 * kc * 5, kc); if (!dc) continue;
      c.push(`${rgb(R.caneta('cota').cor)} RG`); lw(0.13);
      for (const [p, q] of dc.segs) c.push(`${X(p)} ${Y(p)} m ${X(q)} ${Y(q)} l S`);
      const v = dc.valor * 100, txt = v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v).toString(); // detalhe cotado em centímetros
      texto(c, { p: dc.texto, txt, tam: it.tam || 0.1 * kc, alinha: 'centro', ang: dc.ang, cor: R.caneta('cota').cor }, X, Y, k);
    }
    if (DASH[it.tracejado]) c.push('[] 0 d');
  }
  c.push('Q 0 g 0 G');
  return { w, h };
}
function texto(c, it, X, Y, k) {
  const tam = Math.max(1.6, Math.min(5, (it.tam || 0.02) * k)), s = String(it.txt ?? ''), w = it.alinha === 'centro' ? s.length * tam * 0.27 : it.alinha === 'direita' ? s.length * tam * 0.54 : 0;
  const a = it.ang || 0, co = Math.cos(a), si = Math.sin(a), x = +X(it.p) / PT - w * co, y = +Y(it.p) / PT - w * si;
  c.push(`${it.cor ? (() => { const n = parseInt(String(it.cor).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => n2(v / 255)).join(' ') + ' rg'; })() : '0 g'} BT /F1 ${n2(tam * PT)} Tf ${n2(co)} ${n2(si)} ${n2(-si)} ${n2(co)} ${n2(x * PT)} ${n2(y * PT)} Tm ${pdfTexto(s)} Tj ET 0 g`);
}

export function tamanhoDetalhe(modelo, geos, det, escala, secoes = []) {
  const cx = caixaDetalhe(det, det.caixa ? { linhas: [], cortes: [] } : fundoDetalhe(modelo, geos, det, secoes)), k = 1000 / escala;
  return { w: (cx[1][0] - cx[0][0]) * k, h: (cx[1][1] - cx[0][1]) * k };
}

export function novoDetalhe(d, fonte, nome) {
  d.detalhes ||= [];
  let n = d.detalhes.length + 1; while (d.detalhes.some((x) => x.numero === `D${String(n).padStart(2, '0')}`)) n++;
  const det = { id: 'DET-' + Math.random().toString(36).slice(2, 7), numero: `D${String(n).padStart(2, '0')}`, nome: nome || 'Detalhe', escala: 10, fonte, caixa: null, itens: [] };
  d.detalhes.push(det);
  return det;
}
