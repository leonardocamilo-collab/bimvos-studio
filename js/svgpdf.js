// Prévia fiel da prancha: converte o conteúdo PDF que nós mesmos escrevemos (um subconjunto pequeno
// dos operadores) em SVG. O que aparece na tela é exatamente o que vai para o PDF.

const WIN = { 0x80: '€', 0x85: '…', 0x91: '‘', 0x92: '’', 0x93: '“', 0x94: '”', 0x95: '•', 0x96: '–', 0x97: '—' };

function tokens(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t') { i++; continue; }
    if (ch === '(') { // texto, com escapes
      let t = '', prof = 1;
      i++;
      while (i < s.length && prof > 0) {
        const c = s[i];
        if (c === '\\') {
          const n = s[i + 1];
          if (/[0-7]/.test(n)) { let o = ''; let k = i + 1; while (k < s.length && o.length < 3 && /[0-7]/.test(s[k])) o += s[k++]; const code = parseInt(o, 8); t += WIN[code] || String.fromCharCode(code); i = k; continue; }
          t += n; i += 2; continue;
        }
        if (c === '(') prof++;
        if (c === ')') { prof--; if (prof === 0) { i++; break; } }
        t += c; i++;
      }
      out.push({ s: t });
      continue;
    }
    if (ch === '[') { // vetor de números (tracejado)
      const f = s.indexOf(']', i);
      out.push({ a: s.slice(i + 1, f).trim().split(/\s+/).filter(Boolean).map(Number) });
      i = f + 1;
      continue;
    }
    let f = i;
    while (f < s.length && !/[\s()[\]]/.test(s[f])) f++;
    const w = s.slice(i, f);
    out.push(/^[-+]?(\d+\.?\d*|\.\d+)$/.test(w) ? { n: parseFloat(w) } : w[0] === '/' ? { s: w } : { op: w });
    i = f;
  }
  return out;
}

const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rgb = (r, g, b) => `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;

// conteudo: texto PDF; W, H em mm; imagens: [{ url }] na ordem /Im1, /Im2…
export function pdfParaSvg(conteudo, W, H, imagens = []) {
  const PT = 72 / 25.4, Wp = W * PT, Hp = H * PT;
  const st = { stroke: 'rgb(0,0,0)', fill: 'rgb(0,0,0)', lw: 1, dash: '', cm: null, font: 'F1', size: 10, tm: [1, 0, 0, 1, 0, 0] };
  const pilha = [];
  const corpo = [];
  let d = '', args = [];
  const pathEl = (fill, stroke) => {
    if (!d) return;
    corpo.push(`<path d="${d}" fill="${fill ? st.fill : 'none'}"${stroke ? ` stroke="${st.stroke}" stroke-width="${st.lw}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}` : ''} stroke-linecap="round" stroke-linejoin="round"/>`);
    d = '';
  };
  for (const t of tokens(conteudo)) {
    if (t.op === undefined) { args.push(t.n ?? t.s ?? t.a); continue; }
    const a = args;
    args = [];
    switch (t.op) {
      case 'm': d += `M${a[0]} ${a[1]}`; break;
      case 'l': d += `L${a[0]} ${a[1]}`; break;
      case 'h': d += 'Z'; break;
      case 're': d += `M${a[0]} ${a[1]}h${a[2]}v${a[3]}h${-a[2]}Z`; break;
      case 'S': pathEl(false, true); break;
      case 'f': pathEl(true, false); break;
      case 'B': pathEl(true, true); break;
      case 'w': st.lw = a[0]; break;
      case 'd': st.dash = (a[0] || []).join(' '); break;
      case 'G': st.stroke = rgb(a[0], a[0], a[0]); break;
      case 'g': st.fill = rgb(a[0], a[0], a[0]); break;
      case 'RG': st.stroke = rgb(a[0], a[1], a[2]); break;
      case 'rg': st.fill = rgb(a[0], a[1], a[2]); break;
      case 'q': pilha.push({ ...st }); break;
      case 'Q': Object.assign(st, pilha.pop() || {}); break;
      case 'cm': st.cm = a; break;
      case 'Do': {
        const n = parseInt(String(a[0]).replace('/Im', ''), 10) - 1, m = st.cm || [1, 0, 0, 1, 0, 0], img = imagens[n];
        if (img?.url) corpo.push(`<image href="${img.url}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" transform="matrix(${m.join(' ')}) translate(0 1) scale(1 -1)"/>`);
        break;
      }
      case 'BT': st.tm = [1, 0, 0, 1, 0, 0]; break;
      case 'Tf': st.font = String(a[0]).replace('/', ''); st.size = a[1]; break;
      case 'Td': st.tm = [1, 0, 0, 1, a[0], a[1]]; break;
      case 'Tm': st.tm = a.slice(0, 6); break;
      case 'Tj': corpo.push(`<text transform="matrix(${st.tm.join(' ')}) scale(1 -1)" font-size="${st.size}" font-weight="${st.font === 'F2' ? 700 : 400}" fill="${st.fill}">${esc(String(a[0]))}</text>`); break;
      default: break; // J, j, ET e outros sem efeito na prévia
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wp.toFixed(2)} ${Hp.toFixed(2)}" font-family="Helvetica, Arial, sans-serif">` +
    `<rect width="100%" height="100%" fill="#fff"/><g transform="translate(0 ${Hp.toFixed(2)}) scale(1 -1)">${corpo.join('')}</g></svg>`;
}
