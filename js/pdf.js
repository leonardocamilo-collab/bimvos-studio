// Pranchas em PDF (vetorial), escrito à mão: uma planta por nível, em escala, com poché,
// esquadrias, mobiliário, norte e carimbo. Sem bibliotecas.

import { caminho } from './geom.js';
import { pontoRotulo } from './ambientes.js';
import { resolverCota, desenhoCota, camCorte } from './vistas.js';

export const FORMATOS = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594] };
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
  const m = 10, carW = 175, carH = 34;
  const ax0 = m + 5, ay0 = m + carH + 6, ax1 = W - m - 5, ay1 = H - m - 12;
  const esc = img.escala, k = 1000 / esc;
  const wmm = img.larguraM * k, hmm = img.alturaM * k;
  const x0 = (ax0 + ax1) / 2 - wmm / 2 - 12, y0 = (ay0 + ay1) / 2 - hmm / 2;
  const mm = (v) => n2(v * PT);
  c.push(`q ${mm(wmm)} 0 0 ${mm(hmm)} ${mm(x0)} ${mm(y0)} cm /Im${img.n} Do Q`);
  const tx = (x, y, tam, txt, negrito = false) => c.push(`BT /${negrito ? 'F2' : 'F1'} ${n2(tam * PT)} Tf ${mm(x)} ${mm(y)} Td ${pdfTexto(txt)} Tj ET`);
  // níveis: linha tracejada e cota na direita
  c.push('0.04 0.36 0.71 RG 0.04 0.36 0.71 rg [2 1] 0 d'); c.push(`${n2(0.13 * PT)} w`);
  for (const l of img.niveis) {
    const y = y0 + (l.cota - img.z0) * k;
    if (y < y0 - 1 || y > y0 + hmm + 1) continue;
    c.push(`${mm(x0)} ${mm(y)} m ${mm(x0 + wmm + 6)} ${mm(y)} l S`);
    tx(x0 + wmm + 7, y + 0.6, 2.2, `${l.nome.toUpperCase()}`, true);
    tx(x0 + wmm + 7, y - 2.6, 2.2, `${l.cota >= 0 ? '+' : ''}${l.cota.toFixed(2).replace('.', ',')}`);
  }
  c.push('[] 0 d 0 g 0 G');
  tx(ax0, ay0 - 4, 3.2, String(img.nome).toUpperCase(), true);
  tx(ax0, ay0 - 8.2, 2.4, `Escala 1:${esc}`);
  c.push(`${n2(0.25 * PT)} w ${mm(ax0)} ${mm(ay0 - 0.6)} m ${mm(ax0 + 60)} ${mm(ay0 - 0.6)} l S`);
  c.push(carimbo(modelo, op, W, H, String(img.nome).toUpperCase(), esc, num, total));
  return { W, H, conteudo: c.join('\n'), escala: esc, imagem: img };
}

// carimbo (canto inferior direito) e moldura
function carimbo(modelo, op, W, H, conteudo, esc, num, total) {
  const c = [], m = 10, carW = 175, carH = 34;
  const mm = (v) => n2(v * PT), lw = (v) => c.push(`${n2(v * PT)} w`);
  const tx = (x, y, tam, txt, negrito = false) => c.push(`BT /${negrito ? 'F2' : 'F1'} ${n2(tam * PT)} Tf ${mm(x)} ${mm(y)} Td ${pdfTexto(txt)} Tj ET`);
  c.push('0 g 0 G');
  lw(0.5); c.push(`${mm(m)} ${mm(m)} ${mm(W - 2 * m)} ${mm(H - 2 * m)} re S`);
  const cx0 = W - m - carW, cy0 = m;
  lw(0.35); c.push(`${mm(cx0)} ${mm(cy0)} ${mm(carW)} ${mm(carH)} re S`);
  lw(0.18);
  c.push(`${mm(cx0)} ${mm(cy0 + 22)} m ${mm(cx0 + carW)} ${mm(cy0 + 22)} l S`);
  c.push(`${mm(cx0)} ${mm(cy0 + 11)} m ${mm(cx0 + carW)} ${mm(cy0 + 11)} l S`);
  c.push(`${mm(cx0 + 70)} ${mm(cy0)} m ${mm(cx0 + 70)} ${mm(cy0 + 22)} l S`);
  for (const xv of [cx0 + 120, cx0 + 145]) c.push(`${mm(xv)} ${mm(cy0 + 11)} m ${mm(xv)} ${mm(cy0 + 22)} l S`);
  c.push(`0.106 0.102 0.102 rg ${mm(cx0 + 3)} ${mm(cy0 + 24)} ${mm(8)} ${mm(8)} re f`);
  c.push('0.749 1 0.012 rg'); tx(cx0 + 4.9, cy0 + 25.6, 6.4, 'B', true); c.push('0 g');
  tx(cx0 + 14, cy0 + 28.6, 3.6, 'BIMVOS STUDIO', true);
  tx(cx0 + 14, cy0 + 24.6, 2.2, 'Projeto modelado em BIM · bimvos.com.br');
  tx(cx0 + 70, cy0 + 28.6, 2, 'PROJETO');
  tx(cx0 + 70, cy0 + 24.4, 3.2, String(modelo.doc.name || '').toUpperCase().slice(0, 40), true);
  const cel = (x, rot2, val, tam = 2.8) => { tx(x + 2, cy0 + 18.6, 1.8, rot2); tx(x + 2, cy0 + 13.4, tam, val, true); };
  cel(cx0, 'CONTEÚDO', conteudo.slice(0, 34));
  cel(cx0 + 70, 'ESCALA', `1:${esc}`);
  cel(cx0 + 120, 'DATA', op.data || new Date().toLocaleDateString('pt-BR'), 2.4);
  cel(cx0 + 145, 'PRANCHA', `A${String(num).padStart(2, '0')}/${String(total).padStart(2, '0')}`);
  tx(cx0 + 2, cy0 + 7, 1.8, 'AUTOR');
  tx(cx0 + 2, cy0 + 2.6, 2.6, modelo.doc.author || '—');
  const loc = modelo.doc.project?.location;
  tx(cx0 + 72, cy0 + 7, 1.8, 'LOCAL');
  tx(cx0 + 72, cy0 + 2.6, 2.6, [loc?.address, loc?.city].filter(Boolean).join(' · ') || '—');
  return c.join('\n');
}

// conteúdo de uma prancha: planta do nível + carimbo
function prancha(modelo, geos, nivel, op, num, total) {
  const [W, H] = FORMATOS[op.formato] || FORMATOS.A3;
  const c = [];
  const m = 10; // margem (mm)
  const carW = 175, carH = 34;
  // área do desenho
  const ax0 = m + 5, ay0 = m + carH + 6, ax1 = W - m - 5, ay1 = H - m - 12;
  // o que entra na planta deste nível
  const els = modelo.elementos.filter((e) => e.level === nivel.id && e.cls !== 'opening' && modelo.visivel(e));
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  const amplia = (p) => { mn = [Math.min(mn[0], p[0]), Math.min(mn[1], p[1])]; mx = [Math.max(mx[0], p[0]), Math.max(mx[1], p[1])]; };
  for (const e of els) {
    const g = geos.get(e.id);
    if (!g) continue;
    if (e.cls === 'wall') g.contorno.forEach(amplia);
    if (e.cls === 'slab') e.pts.forEach(amplia);
    if (e.cls === 'object') g.pegada.forEach(amplia);
    if (e.cls === 'mass') e.pts.forEach(amplia);
  }
  if (!isFinite(mn[0])) { mn = [0, 0]; mx = [10, 10]; }
  const larg = mx[0] - mn[0] + 1, alt = mx[1] - mn[1] + 1;
  let esc = op.escala;
  if (!esc) esc = ESCALAS.find((s) => (larg * 1000) / s <= ax1 - ax0 && (alt * 1000) / s <= ay1 - ay0) || 500;
  const k = 1000 / esc; // mm de papel por metro
  const cx = (mn[0] + mx[0]) / 2, cy = (mn[1] + mx[1]) / 2;
  const ox = (ax0 + ax1) / 2, oy = (ay0 + ay1) / 2;
  const X = (p) => n2((ox + (p[0] - cx) * k) * PT), Y = (p) => n2((oy + (p[1] - cy) * k) * PT);
  const mm = (v) => n2(v * PT);
  const lw = (v) => c.push(`${n2(v * PT)} w`);
  const cor = (g) => c.push(`${g} G ${g} g`);
  const poli = (pts, op2) => { c.push(`${X(pts[0])} ${Y(pts[0])} m ${pts.slice(1).map((p) => `${X(p)} ${Y(p)} l`).join(' ')} h ${op2}`); };
  const linha = (a, b) => c.push(`${X(a)} ${Y(a)} m ${X(b)} ${Y(b)} l S`);
  c.push('1 J 1 j');

  // ambientes: fundo claro da categoria
  const CAT = { social: [0.91, 0.945, 0.863], intimo: [0.89, 0.92, 0.965], servico: [0.957, 0.925, 0.863], molhado: [0.863, 0.937, 0.933], circulacao: [0.937, 0.937, 0.937], externo: [0.929, 0.953, 0.886] };
  for (const z of els.filter((x) => x.cls === 'zone')) { const k = CAT[z.cat] || CAT.social; c.push(`${k[0]} ${k[1]} ${k[2]} rg`); poli(z.pts, 'f'); }
  c.push('0 g');
  // lajes do nível: contorno fino cinza
  lw(0.13); cor(0.55);
  for (const e of els.filter((x) => x.cls === 'slab')) poli(e.pts, 'S');
  // paredes: poché cinza com contorno
  const paredes = els.filter((x) => x.cls === 'wall').map((e) => ({ e, g: geos.get(e.id) })).filter((x) => x.g);
  c.push('0.42 g 0 G'); lw(0.35);
  for (const { g } of paredes) poli(g.contorno, 'B');
  // vãos: apaga o poché e desenha os batentes
  for (const { e, g } of paredes) {
    const t = modelo.tipoParede(e.type).thickness;
    for (const a of g.aberturas) {
      const cm = caminho(e);
      const pts = [];
      const passos = Math.max(1, Math.ceil((a.s1 - a.s0) / 0.1));
      const lado = (sgn) => { const q = []; for (let i = 0; i <= passos; i++) { const s = a.s0 + ((a.s1 - a.s0) * i) / passos; const P = cm.P(s), T = cm.T(s); q.push([P[0] - T[1] * sgn * (t / 2 + 0.004), P[1] + T[0] * sgn * (t / 2 + 0.004)]); } return q; };
      pts.push(...lado(1), ...lado(-1).reverse());
      c.push('1 g'); poli(pts, 'f');
      c.push('0 G'); lw(0.35);
      for (const s of [a.s0, a.s1]) { const P = cm.P(s), T = cm.T(s); linha([P[0] - T[1] * t / 2, P[1] + T[0] * t / 2], [P[0] + T[1] * t / 2, P[1] - T[0] * t / 2]); }
    }
  }
  // pilares cortados (cheios, escuros) e vigas acima do corte (tracejadas)
  c.push('0.2 g 0 G'); lw(0.35);
  for (const e of els.filter((x) => x.cls === 'column')) { const g = geos.get(e.id); if (g) poli(g.contorno, 'B'); }
  c.push('0 g'); lw(0.18); c.push('[1.2 0.8] 0 d');
  for (const e of els.filter((x) => x.cls === 'beam')) { const g = geos.get(e.id); if (g) poli(g.contorno, 'S'); }
  c.push('[] 0 d');
  // esquadrias (linhas da planta da parede) e mobiliário
  c.push('0 G'); lw(0.18);
  for (const { g } of paredes) for (const [a, b] of g.plan) linha(a, b);
  lw(0.13); cor(0.45);
  for (const e of els.filter((x) => x.cls === 'mass')) poli(e.pts, 'S');
  lw(0.13); cor(0.25);
  for (const e of els.filter((x) => x.cls === 'object')) { const g = geos.get(e.id); if (g) for (const [a, b] of g.plan) linha(a, b); }

  // cotas (presas ao modelo) e linhas de corte
  const azul = '0.04 0.36 0.71';
  c.push(`${azul} RG`); lw(0.13);
  const cotas = [];
  for (const e of modelo.elementos) {
    if (!modelo.visivel(e)) continue;
    if (e.cls === 'dim' && e.level === nivel.id) {
      const [pa, pb] = resolverCota(modelo, e), dc = desenhoCota(pa, pb, e.off);
      if (!dc) continue;
      for (const [p, q] of dc.segs) linha(p, q);
      cotas.push(dc);
    }
  }
  c.push('0 G'); lw(0.25); c.push('[3 1 0.5 1] 0 d');
  const secs = modelo.elementos.filter((e) => e.cls === 'section' && modelo.visivel(e));
  for (const e of secs) linha(e.a, e.b);
  c.push('[] 0 d'); lw(0.35);
  for (const e of secs) { const { n } = camCorte(e); for (const p of [e.a, e.b]) { const q = [p[0] + n[0] * 0.6, p[1] + n[1] * 0.6]; linha(p, q); } }

  // título do desenho
  c.push('0 g 0 G');
  const tx = (x, y, tam, txt, negrito = false) => c.push(`BT /${negrito ? "F2" : "F1"} ${n2(tam * PT)} Tf ${mm(x)} ${mm(y)} Td ${pdfTexto(txt)} Tj ET`);
  // rótulos dos ambientes: nome em caixa alta e área (centralizados; Helvetica ≈ 0,5 da altura por letra)
  for (const z of els.filter((x) => x.cls === 'zone')) {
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
  tx(ax0, ay0 - 4, 3.2, `PLANTA ${String(nivel.name).toUpperCase()}`, true);
  tx(ax0, ay0 - 8.2, 2.4, `Escala 1:${esc} · cota ${nivel.elevation >= 0 ? '+' : ''}${nivel.elevation.toFixed(2).replace('.', ',')}`);
  lw(0.25); c.push(`${mm(ax0)} ${mm(ay0 - 0.6)} m ${mm(ax0 + 60)} ${mm(ay0 - 0.6)} l S`);

  // norte (seta no canto superior direito)
  const na = ((modelo.doc.project?.northAngle || 0) * Math.PI) / 180;
  const nx = W - m - 14, ny = H - m - 16, rr = 7;
  const rot = (x, y) => [nx + x * Math.cos(na) - y * Math.sin(na), ny + x * Math.sin(na) + y * Math.cos(na)];
  lw(0.25); c.push(`${mm(nx + rr)} ${mm(ny)} m`);
  for (let i = 1; i <= 36; i++) { const a = (i / 36) * Math.PI * 2; c.push(`${mm(nx + Math.cos(a) * rr)} ${mm(ny + Math.sin(a) * rr)} l`); }
  c.push('S');
  const tri = [rot(0, rr), rot(-2.4, -rr * 0.6), rot(0, -rr * 0.25), rot(2.4, -rr * 0.6)];
  c.push(`${tri.map((p, i) => `${mm(p[0])} ${mm(p[1])} ${i ? 'l' : 'm'}`).join(' ')} h f`);
  const pn = rot(0, rr + 3.2);
  tx(pn[0] - 1.1, pn[1] - 1, 3, 'N', true);

  // escala gráfica
  const eg = 5 * k; // 5 m
  const ex = ax0 + 70, ey = ay0 - 6;
  lw(0.25);
  for (let i = 0; i < 5; i++) { c.push(`${i % 2 ? '1' : '0'} g ${mm(ex + (i * eg) / 5)} ${mm(ey)} ${mm(eg / 5)} ${mm(1.2)} re B`); }
  c.push('0 g');
  tx(ex, ey + 2.2, 2, '0'); tx(ex + eg - 1, ey + 2.2, 2, '5 m');

  c.push(carimbo(modelo, op, W, H, `PLANTA ${String(nivel.name).toUpperCase()}`, esc, num, total));
  return { W, H, conteudo: c.join('\n'), escala: esc };
}

// monta o arquivo PDF com uma prancha por nível
export function exportarPDF(modelo, geos, op = {}) {
  const niveis = op.niveis && op.niveis.length ? op.niveis : (op.cortes?.length ? [] : [modelo.niveisOrdenados()[0].id]);
  const total = niveis.length + (op.cortes?.length || 0);
  const pags = niveis.map((id, i) => prancha(modelo, geos, modelo.nivel(id), op, i + 1, total));
  (op.cortes || []).forEach((img, i) => pags.push(pranchaCorte(modelo, { ...img, n: i + 1 }, op, niveis.length + i + 1, total)));
  const objs = [];
  const add = (s) => { objs.push(s); return objs.length; };
  const cat = add(null), pagesId = add(null);
  const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = [];
  for (const p of pags) {
    const st = add(`<< /Length ${p.conteudo.length} >>\nstream\n${p.conteudo}\nendstream`);
    let xo = '';
    if (p.imagem) {
      // imagem JPEG (DCTDecode): os bytes entram como caracteres 0–255
      const j = p.imagem.jpeg;
      let bin = '';
      for (let i = 0; i < j.length; i += 0x8000) bin += String.fromCharCode.apply(null, j.subarray(i, i + 0x8000));
      const im = add(`<< /Type /XObject /Subtype /Image /Width ${p.imagem.wpx} /Height ${p.imagem.hpx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n${bin}\nendstream`);
      xo = ` /XObject << /Im${p.imagem.n} ${im} 0 R >>`;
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
