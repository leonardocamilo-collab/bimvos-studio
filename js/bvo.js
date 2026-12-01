// OBJETOS BIMVOS (.bvo): o "GDL" do Studio. Um objeto é um JSON com parâmetros e peças cujas medidas são expressões
// ("A/2 - 0.05", "ZZYZX - tampo", "i * passo"). Como no ArchiCAD, A, B e ZZYZX são largura, profundidade e altura.
// Peças: caixa {a:[x,y,z], b:[x,y,z]}, cil {c:[x,y], r | rx/ry, z0, z1, n}, prisma {pts:[[x,y]…], z0, z1},
// repetir {n, var, pecas}, se {cond, pecas, senao}, malha {pos, idx} (geometria fixa, como no 3D Warehouse).
// parte: solid (material do objeto), frame (metal), glass (vidro), leaf (madeira), veg (vegetação). Sem eval: o avaliador é próprio.

// ---------- expressões ----------
const FUN = { min: Math.min, max: Math.max, abs: Math.abs, sqrt: Math.sqrt, round: Math.round, floor: Math.floor, ceil: Math.ceil,
  sin: (g) => Math.sin((g * Math.PI) / 180), cos: (g) => Math.cos((g * Math.PI) / 180), tan: (g) => Math.tan((g * Math.PI) / 180) };
const cache = new Map();
function tokens(s) {
  const out = [], re = /\s*(\d+(?:[.,]\d+)?|[A-Za-z_][A-Za-z_0-9]*|&&|\|\||==|!=|<=|>=|[-+*/%^()<>!?:,])/y;
  let m, i = 0;
  while (i < s.length) { re.lastIndex = i; m = re.exec(s); if (!m) { if (/^\s*$/.test(s.slice(i))) break; throw new Error(`não entendi "${s.slice(i, i + 8)}"`); } out.push(m[1]); i = re.lastIndex; }
  return out;
}
// Pratt: ?: < || < && < comparação < + − < * / % < ^ < unário
function compilar(src) {
  const T = tokens(String(src)); let k = 0;
  const ver = () => T[k], pega = (x) => { if (T[k] !== x) throw new Error(`esperava "${x}" em "${src}"`); k++; };
  const BP = { '?': 1, '||': 2, '&&': 3, '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6, '^': 7 };
  const prim = () => {
    const t = T[k++];
    if (t == null) throw new Error(`expressão incompleta: "${src}"`);
    if (/^\d/.test(t)) { const v = parseFloat(t.replace(',', '.')); return () => v; }
    if (t === '(') { const e = expr(0); pega(')'); return e; }
    if (t === '-') { const e = expr(8); return (V) => -e(V); }
    if (t === '!') { const e = expr(8); return (V) => (e(V) ? 0 : 1); }
    if (/^[A-Za-z_]/.test(t)) {
      if (ver() === '(') { k++; const args = []; if (ver() !== ')') { args.push(expr(0)); while (ver() === ',') { k++; args.push(expr(0)); } } pega(')'); const f = FUN[t]; if (!f) throw new Error(`função desconhecida: ${t}`); return (V) => f(...args.map((a) => a(V))); }
      return (V) => { if (!(t in V)) throw new Error(`parâmetro desconhecido: ${t}`); const v = V[t]; return typeof v === 'boolean' ? +v : v; };
    }
    throw new Error(`não esperava "${t}" em "${src}"`);
  };
  const expr = (min) => {
    let e = prim();
    for (;;) {
      const op = ver(), bp = BP[op]; if (!bp || bp <= min) break; k++;
      if (op === '?') { const a = expr(0); pega(':'); const b = expr(0); const c = e; e = (V) => (c(V) ? a(V) : b(V)); continue; }
      const d = expr(op === '^' ? bp - 1 : bp), c = e;
      e = { '+': (V) => c(V) + d(V), '-': (V) => c(V) - d(V), '*': (V) => c(V) * d(V), '/': (V) => c(V) / d(V), '%': (V) => c(V) % d(V), '^': (V) => c(V) ** d(V),
        '<': (V) => +(c(V) < d(V)), '>': (V) => +(c(V) > d(V)), '<=': (V) => +(c(V) <= d(V)), '>=': (V) => +(c(V) >= d(V)), '==': (V) => +(Math.abs(c(V) - d(V)) < 1e-9), '!=': (V) => +(Math.abs(c(V) - d(V)) >= 1e-9),
        '&&': (V) => +(c(V) && d(V)), '||': (V) => +(c(V) || d(V)) }[op];
    }
    return e;
  };
  const e = expr(0); if (k < T.length) throw new Error(`sobrou "${T.slice(k).join(' ')}" em "${src}"`);
  return e;
}
export function avaliar(src, V) {
  if (typeof src === 'number') return src;
  let f = cache.get(src); if (!f) { f = compilar(src); cache.set(src, f); }
  const v = f(V); if (!Number.isFinite(v)) throw new Error(`"${src}" não deu um número`); return v;
}

// ---------- parâmetros ----------
export const TIPOS_PARAM = { comp: 'Comprimento (m)', num: 'Número', int: 'Inteiro', bool: 'Sim/não', ang: 'Ângulo (°)', material: 'Material', lista: 'Lista' };
// valores do objeto: os padrões, os do tipo no projeto e os da instância (nesta ordem)
export function valores(def, ...camadas) {
  const V = {};
  for (const p of def.params || []) V[p.k] = p.pad;
  for (const c of camadas) if (c) for (const [k, v] of Object.entries(c)) if (k in V) V[k] = v;
  for (const p of def.params || []) {
    let v = V[p.k];
    if (p.tipo === 'bool') v = v === true || v === 1 || v === '1' ? 1 : 0;
    else if (p.tipo === 'material' || p.tipo === 'lista') v = String(v ?? '');
    else { v = Number(v); if (!Number.isFinite(v)) v = Number(p.pad) || 0; if (p.min != null) v = Math.max(p.min, v); if (p.max != null) v = Math.min(p.max, v); if (p.tipo === 'int') v = Math.round(v); }
    V[p.k] = v;
  }
  V.A ??= 1; V.B ??= 1; V.ZZYZX ??= 1;
  // variáveis derivadas (como as linhas do roteiro mestre do GDL): { k: 'passo', v: '(A - 0.1) / n' }
  for (const d of def.derivadas || []) V[d.k] = avaliar(d.v, V);
  return V;
}

// ---------- peças ----------
const LIM = 4000; // peças por objeto (protege contra repetir sem fim)
export function avaliarObjeto(def, V) {
  const out = [];
  const num = (x, VV) => avaliar(x, VV);
  const andar = (lista, VV) => {
    for (const pc of lista || []) {
      if (out.length > LIM) throw new Error(`mais de ${LIM} peças`);
      const parte = pc.parte || 'solid', mat = pc.material ? (pc.material in VV ? VV[pc.material] : pc.material) : null;
      if (pc.t === 'caixa') out.push({ t: 'caixa', a: pc.a.map((x) => num(x, VV)), b: pc.b.map((x) => num(x, VV)), parte, mat });
      else if (pc.t === 'cil') { const r = pc.r != null ? num(pc.r, VV) : null; out.push({ t: 'cil', c: pc.c.map((x) => num(x, VV)), rx: r ?? num(pc.rx, VV), ry: r ?? num(pc.ry ?? pc.rx, VV), z0: num(pc.z0, VV), z1: num(pc.z1, VV), n: pc.n ? Math.max(6, Math.min(64, Math.round(num(pc.n, VV)))) : 24, parte, mat }); }
      else if (pc.t === 'prisma') out.push({ t: 'prisma', pts: pc.pts.map(([x, y]) => [num(x, VV), num(y, VV)]), z0: num(pc.z0, VV), z1: num(pc.z1, VV), parte, mat });
      else if (pc.t === 'malha') out.push({ t: 'malha', pos: pc.pos, idx: pc.idx, escala: pc.escala ? pc.escala.map((x) => num(x, VV)) : null, parte, mat });
      else if (pc.t === 'repetir') { const n = Math.max(0, Math.min(500, Math.round(num(pc.n, VV)))); for (let i = 0; i < n; i++) andar(pc.pecas, { ...VV, [pc.var || 'i']: i }); }
      else if (pc.t === 'se') andar(num(pc.cond, VV) ? pc.pecas : pc.senao, VV);
      else throw new Error(`peça desconhecida: ${pc.t}`);
    }
  };
  andar(def.pecas, V);
  return out;
}

// confere o objeto: campos, parâmetros e se as peças avaliam com os padrões
export function validarObjeto(def) {
  const erros = [];
  if (!def || typeof def !== 'object') return ['não é um objeto'];
  if (!def.id || !/^[A-Za-z0-9_.-]+$/.test(def.id)) erros.push('id: use letras, números, ponto, traço');
  if (!def.nome) erros.push('nome vazio');
  if (!Array.isArray(def.pecas) || !def.pecas.length) erros.push('sem peças');
  for (const p of def.params || []) if (!p.k || !/^[A-Za-z_][A-Za-z_0-9]*$/.test(p.k)) erros.push(`parâmetro com nome inválido: ${p.k}`);
  if (!erros.length) { try { const V = valores(def); const pc = avaliarObjeto(def, V); if (!pc.length) erros.push('as peças não geraram nada com os valores padrão'); } catch (e) { erros.push(e.message); } }
  return erros;
}

// caixa envolvente das peças (para pegada e medidas)
export function caixaPecas(pecas) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  const ac = (x, y, z) => { mn[0] = Math.min(mn[0], x); mn[1] = Math.min(mn[1], y); mn[2] = Math.min(mn[2], z); mx[0] = Math.max(mx[0], x); mx[1] = Math.max(mx[1], y); mx[2] = Math.max(mx[2], z); };
  for (const p of pecas) {
    if (p.t === 'caixa') { ac(...p.a); ac(...p.b); }
    else if (p.t === 'cil') { ac(p.c[0] - p.rx, p.c[1] - p.ry, p.z0); ac(p.c[0] + p.rx, p.c[1] + p.ry, p.z1); }
    else if (p.t === 'prisma') for (const q of p.pts) { ac(q[0], q[1], p.z0); ac(q[0], q[1], p.z1); }
    else if (p.t === 'malha') { const s = p.escala || [1, 1, 1]; for (let i = 0; i < p.pos.length; i += 3) ac(p.pos[i] * s[0], p.pos[i + 1] * s[1], p.pos[i + 2] * s[2]); }
  }
  return isFinite(mn[0]) ? [mn, mx] : [[0, 0, 0], [0, 0, 0]];
}

// ---------- prévia (cartão da biblioteca): axonométrica isométrica, faces pintadas de trás para a frente ----------
const COR_PARTE = { solid: '#e6e2da', frame: '#6c7076', glass: '#bcd8e6', leaf: '#c9a77e', veg: '#7c9a55' };
export function previaSVG(def, V = valores(def), tam = 120) {
  let pecas; try { pecas = avaliarObjeto(def, V); } catch { return `<svg viewBox="0 0 ${tam} ${tam}"><text x="50%" y="50%" text-anchor="middle" font-size="10" fill="#b33">erro</text></svg>`; }
  const c30 = Math.cos(Math.PI / 6), s30 = 0.5, pr = (x, y, z) => [(x - y) * c30, -(x + y) * s30 - z];
  const faces = [];
  const quad = (pts, cor, luz) => faces.push({ pts, cor, luz, prof: pts.reduce((s, p) => s + p[0] + p[1] - p[2] * 0.01, 0) / pts.length });
  for (const p of pecas) {
    const cor = COR_PARTE[p.parte] || COR_PARTE.solid;
    let base = [], z0, z1;
    if (p.t === 'caixa') { const [x0, y0] = p.a, [x1, y1] = p.b; base = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; z0 = Math.min(p.a[2], p.b[2]); z1 = Math.max(p.a[2], p.b[2]); }
    else if (p.t === 'cil') { for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI; base.push([p.c[0] + Math.cos(a) * p.rx, p.c[1] + Math.sin(a) * p.ry]); } z0 = p.z0; z1 = p.z1; }
    else if (p.t === 'prisma') { base = p.pts; z0 = p.z0; z1 = p.z1; }
    else if (p.t === 'malha') { const s = p.escala || [1, 1, 1]; for (let i = 0; i < p.idx.length; i += 3) { const v = [p.idx[i], p.idx[i + 1], p.idx[i + 2]].map((j) => [p.pos[j * 3] * s[0], p.pos[j * 3 + 1] * s[1], p.pos[j * 3 + 2] * s[2]]); quad(v, cor, 0.92); } continue; }
    for (let i = 0; i < base.length; i++) { const a = base[i], b = base[(i + 1) % base.length]; const nx = b[1] - a[1], ny = -(b[0] - a[0]); quad([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], cor, nx + ny > 0 ? 0.78 : 0.9); }
    quad(base.map((q) => [q[0], q[1], z1]), cor, 1);
  }
  const P2 = faces.flatMap((f) => f.pts.map((q) => pr(...q)));
  if (!P2.length) return `<svg viewBox="0 0 ${tam} ${tam}"></svg>`;
  const xs = P2.map((q) => q[0]), ys = P2.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1;
  const k = (tam * 0.86) / Math.max(w, h), ox = (tam - w * k) / 2, oy = (tam - h * k) / 2;
  const tint = (hex, l) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * l)).join(',')})`; };
  faces.sort((a, b) => a.prof - b.prof);
  const poly = faces.map((f) => `<polygon points="${f.pts.map((q) => { const [x, y] = pr(...q); return `${(ox + (x - x0) * k).toFixed(1)},${(oy + (y - y0) * k).toFixed(1)}`; }).join(' ')}" fill="${tint(f.cor, f.luz)}" stroke="#2b2b2b" stroke-width="0.5" stroke-linejoin="round"/>`).join('');
  return `<svg viewBox="0 0 ${tam} ${tam}" xmlns="http://www.w3.org/2000/svg">${poly}</svg>`;
}

// ---------- arquivo .bvo ----------
export function paraArquivo(def) { return JSON.stringify({ formato: 'bimvos-objeto', versao: 1, ...def }, null, 2); }
export function deArquivo(txt) {
  const j = JSON.parse(txt);
  const lista = Array.isArray(j) ? j : j.formato === 'bimvos-biblioteca' ? j.objetos : [j];
  return lista.map((d) => { const { formato, versao, ...def } = d; if (formato && formato !== 'bimvos-objeto') throw new Error('não é um objeto BIMVOS'); return def; });
}
