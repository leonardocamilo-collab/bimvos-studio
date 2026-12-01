// Detecção do ambiente por um clique (como a Zona do ArchiCAD por clique interno):
// as paredes e pilares do nível são rasterizados numa grade fina, o espaço é inundado a partir
// do ponto clicado e o contorno da mancha vira polígono, simplificado e encaixado nos cantos das faces.

const CEL = 0.025; // 2,5 cm

function rasterizar(poligonos, nx, ny, x0, y0, grade) {
  for (const pol of poligonos) {
    let ymin = Infinity, ymax = -Infinity;
    for (const p of pol) { ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); }
    const j0 = Math.max(0, Math.floor((ymin - y0) / CEL)), j1 = Math.min(ny - 1, Math.ceil((ymax - y0) / CEL));
    for (let j = j0; j <= j1; j++) {
      const y = y0 + (j + 0.5) * CEL, xs = [];
      for (let i = 0, k = pol.length - 1; i < pol.length; k = i++) {
        const a = pol[i], b = pol[k];
        if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
      xs.sort((a, b) => a - b);
      for (let t = 0; t + 1 < xs.length; t += 2) {
        // a parede ocupa toda célula que ela toca (fecha frestas nas juntas)
        const i0 = Math.max(0, Math.floor((xs[t] - x0) / CEL)), i1 = Math.min(nx - 1, Math.floor((xs[t + 1] - x0) / CEL));
        for (let i = i0; i <= i1; i++) grade[j * nx + i] = 1;
      }
    }
    // contorno também (paredes finas e inclinadas)
    for (let i = 0; i < pol.length; i++) {
      const a = pol[i], b = pol[(i + 1) % pol.length];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CEL * 0.5)) + 1;
      for (let s = 0; s <= n; s++) {
        const x = a[0] + ((b[0] - a[0]) * s) / n, y = a[1] + ((b[1] - a[1]) * s) / n;
        const ii = Math.floor((x - x0) / CEL), jj = Math.floor((y - y0) / CEL);
        if (ii >= 0 && jj >= 0 && ii < nx && jj < ny) grade[jj * nx + ii] = 1;
      }
    }
  }
}

function dp(pts, tol) {
  if (pts.length < 3) return pts;
  let dmax = 0, k = 0;
  const a = pts[0], b = pts[pts.length - 1];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-12;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / L;
    if (d > dmax) { dmax = d; k = i; }
  }
  if (dmax <= tol) return [a, b];
  return dp(pts.slice(0, k + 1), tol).slice(0, -1).concat(dp(pts.slice(k), tol));
}

export function areaPoligono(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}

// obstaculos: polígonos (paredes, pilares) do nível; cantos: pontos para encaixar (cantos das faces)
export function detectarAmbiente(obstaculos, p, cantos = []) {
  if (!obstaculos.length) return null;
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  for (const pol of obstaculos) for (const q of pol) { mn = [Math.min(mn[0], q[0]), Math.min(mn[1], q[1])]; mx = [Math.max(mx[0], q[0]), Math.max(mx[1], q[1])]; }
  if (p[0] <= mn[0] || p[0] >= mx[0] || p[1] <= mn[1] || p[1] >= mx[1]) return null;
  const x0 = mn[0] - 2 * CEL, y0 = mn[1] - 2 * CEL;
  const nx = Math.ceil((mx[0] - x0) / CEL) + 3, ny = Math.ceil((mx[1] - y0) / CEL) + 3;
  if (nx * ny > 12e6) return null;
  const g = new Uint8Array(nx * ny);
  rasterizar(obstaculos, nx, ny, x0, y0, g);
  const si = Math.floor((p[0] - x0) / CEL), sj = Math.floor((p[1] - y0) / CEL);
  if (g[sj * nx + si]) return null; // clicou na parede
  // inundação (2 = espaço)
  const pilha = [sj * nx + si];
  g[sj * nx + si] = 2;
  while (pilha.length) {
    const c = pilha.pop(), i = c % nx, j = (c - i) / nx;
    if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) return null; // vazou: não é um espaço fechado
    for (const v of [c - 1, c + 1, c - nx, c + nx]) if (g[v] === 0) { g[v] = 2; pilha.push(v); }
  }
  // arestas de contorno, orientadas no sentido anti-horário em volta da mancha
  const prox = new Map();
  const K = (i, j) => j * (nx + 1) + i;
  const aresta = (a, b) => { const l = prox.get(a); if (l) l.push(b); else prox.set(a, [b]); };
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if (g[j * nx + i] !== 2) continue;
    if (g[(j - 1) * nx + i] !== 2) aresta(K(i, j), K(i + 1, j));
    if (g[j * nx + i + 1] !== 2) aresta(K(i + 1, j), K(i + 1, j + 1));
    if (g[(j + 1) * nx + i] !== 2) aresta(K(i + 1, j + 1), K(i, j + 1));
    if (g[j * nx + i - 1] !== 2) aresta(K(i, j + 1), K(i, j));
  }
  // encadeia os laços; o maior é o contorno de fora (os outros são furos: pilares soltos)
  const lacos = [];
  for (const ini of prox.keys()) {
    if (!prox.get(ini)?.length) continue;
    const laco = [];
    let k = ini;
    while (prox.get(k)?.length) { laco.push(k); k = prox.get(k).pop(); }
    if (laco.length > 3) lacos.push(laco);
  }
  if (!lacos.length) return null;
  const P = (k) => { const i = k % (nx + 1), j = (k - i) / (nx + 1); return [x0 + i * CEL, y0 + j * CEL]; };
  const polis = lacos.map((l) => l.map(P)).map((pts) => ({ pts, a: areaPoligono(pts) })).sort((a, b) => Math.abs(b.a) - Math.abs(a.a));
  const out = simplificarLaco(polis[0].pts, obstaculos, cantos);
  if (out.length < 3) return null;
  // furos: pilares e paredes soltas dentro do ambiente, com a área exata do contorno deles
  const furos = polis.length > 1 ? obstaculos.filter((pol) => pol.every((q) => dentro(q, out))).reduce((s, pol) => s + Math.abs(areaPoligono(pol)), 0) : 0;
  return { pts: out.map((q) => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4]), area: Math.abs(areaPoligono(out)) - furos, furos };
}


// simplifica o laço de células e encaixa nos cantos e nas linhas das faces
function simplificarLaco(pts, obstaculos, cantos) {
  // simplifica (começando num canto, para o DP não cortar a quina)
  { // laço fechado: parte no ponto mais longe do primeiro e simplifica as duas metades
    let k = 0, dm = -1;
    pts.forEach((q, i) => { const d = Math.hypot(q[0] - pts[0][0], q[1] - pts[0][1]); if (d > dm) { dm = d; k = i; } });
    const A = dp(pts.slice(0, k + 1), CEL * 1.2), B = dp([...pts.slice(k), pts[0]], CEL * 1.2);
    pts = A.slice(0, -1).concat(B.slice(0, -1));
  }
  // encaixa nos cantos das faces; sem canto perto, no cruzamento das linhas de face mais próximas
  const segs = [];
  for (const pol of obstaculos) for (let i = 0; i < pol.length; i++) segs.push([pol[i], pol[(i + 1) % pol.length]]);
  const tol = CEL * 2.6;
  pts = pts.map((q) => {
    let melhor = null, d = tol;
    for (const c of cantos) { const dd = Math.hypot(c[0] - q[0], c[1] - q[1]); if (dd < d) { d = dd; melhor = c; } }
    if (melhor) return [melhor[0], melhor[1]];
    const perto = [];
    for (const [a, b] of segs) {
      const ab = [b[0] - a[0], b[1] - a[1]], L2 = ab[0] * ab[0] + ab[1] * ab[1];
      if (L2 < 1e-10) continue;
      const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / L2));
      const dd = Math.hypot(a[0] + ab[0] * t - q[0], a[1] + ab[1] * t - q[1]);
      if (dd < tol) perto.push({ a, u: [ab[0] / Math.sqrt(L2), ab[1] / Math.sqrt(L2)], dd });
    }
    perto.sort((x, y) => x.dd - y.dd);
    const s1 = perto[0];
    if (!s1) return q;
    const s2 = perto.find((x) => Math.abs(x.u[0] * s1.u[1] - x.u[1] * s1.u[0]) > 0.2);
    if (s2) {
      const den = s1.u[0] * s2.u[1] - s1.u[1] * s2.u[0];
      const w = [s2.a[0] - s1.a[0], s2.a[1] - s1.a[1]], t = (w[0] * s2.u[1] - w[1] * s2.u[0]) / den;
      const x = [s1.a[0] + s1.u[0] * t, s1.a[1] + s1.u[1] * t];
      if (Math.hypot(x[0] - q[0], x[1] - q[1]) < tol * 1.5) return x;
    }
    const t = (q[0] - s1.a[0]) * s1.u[0] + (q[1] - s1.a[1]) * s1.u[1];
    return [s1.a[0] + s1.u[0] * t, s1.a[1] + s1.u[1] * t];
  });
  // tira pontos repetidos e alinhados
  const lim = [];
  for (const q of pts) if (!lim.length || Math.hypot(q[0] - lim[lim.length - 1][0], q[1] - lim[lim.length - 1][1]) > 1e-6) lim.push(q);
  const out = lim.filter((q, i) => {
    const a = lim[(i - 1 + lim.length) % lim.length], b = lim[(i + 1) % lim.length];
    return Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) > 1e-6;
  });
  return out;
}

// ponto bom para o rótulo: centróide, ou o ponto interno mais central de uma varredura
export function pontoRotulo(pts) {
  let A = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], c = a[0] * b[1] - b[0] * a[1];
    A += c; cx += (a[0] + b[0]) * c; cy += (a[1] + b[1]) * c;
  }
  if (Math.abs(A) < 1e-12) return pts[0];
  const c = [cx / (3 * A), cy / (3 * A)];
  if (dentro(c, pts)) return c;
  // varre a linha horizontal pelo centróide e pega o meio do maior trecho interno
  const xs = [];
  for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
    const a = pts[i], b = pts[k];
    if ((a[1] > c[1]) !== (b[1] > c[1])) xs.push(a[0] + ((c[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
  }
  xs.sort((a, b) => a - b);
  let melhor = null;
  for (let t = 0; t + 1 < xs.length; t += 2) if (!melhor || xs[t + 1] - xs[t] > melhor[1] - melhor[0]) melhor = [xs[t], xs[t + 1]];
  return melhor ? [(melhor[0] + melhor[1]) / 2, c[1]] : pts[0];
}
function dentro(p, pts) {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) d = !d;
  }
  return d;
}

// área construída do nível (projeção, com as paredes): tudo o que não se alcança por fora.
// Peças pequenas soltas (muros, pilaretes) com menos de minArea ficam de fora.
export function areaConstruida(obstaculos, cantos = [], minArea = 2) {
  if (!obstaculos.length) return { area: 0, contornos: [] };
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  for (const pol of obstaculos) for (const q of pol) { mn = [Math.min(mn[0], q[0]), Math.min(mn[1], q[1])]; mx = [Math.max(mx[0], q[0]), Math.max(mx[1], q[1])]; }
  const x0 = mn[0] - 3 * CEL, y0 = mn[1] - 3 * CEL;
  const nx = Math.ceil((mx[0] - x0) / CEL) + 4, ny = Math.ceil((mx[1] - y0) / CEL) + 4;
  if (nx * ny > 12e6) return { area: 0, contornos: [] };
  const g = new Uint8Array(nx * ny);
  rasterizar(obstaculos, nx, ny, x0, y0, g);
  // inunda por fora (3 = lado de fora)
  const pilha = [0];
  g[0] = 3;
  while (pilha.length) {
    const c = pilha.pop(), i = c % nx, j = (c - i) / nx;
    if (i > 0 && g[c - 1] === 0) { g[c - 1] = 3; pilha.push(c - 1); }
    if (i < nx - 1 && g[c + 1] === 0) { g[c + 1] = 3; pilha.push(c + 1); }
    if (j > 0 && g[c - nx] === 0) { g[c - nx] = 3; pilha.push(c - nx); }
    if (j < ny - 1 && g[c + nx] === 0) { g[c + nx] = 3; pilha.push(c + nx); }
  }
  const dentro = (i, j) => g[j * nx + i] !== 3;
  const prox = new Map();
  const K = (i, j) => j * (nx + 1) + i;
  const aresta = (a, b) => { const l = prox.get(a); if (l) l.push(b); else prox.set(a, [b]); };
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if (!dentro(i, j)) continue;
    if (!dentro(i, j - 1)) aresta(K(i, j), K(i + 1, j));
    if (!dentro(i + 1, j)) aresta(K(i + 1, j), K(i + 1, j + 1));
    if (!dentro(i, j + 1)) aresta(K(i + 1, j + 1), K(i, j + 1));
    if (!dentro(i - 1, j)) aresta(K(i, j + 1), K(i, j));
  }
  const P = (k) => { const i = k % (nx + 1), j = (k - i) / (nx + 1); return [x0 + i * CEL, y0 + j * CEL]; };
  const contornos = [];
  for (const ini of prox.keys()) {
    if (!prox.get(ini)?.length) continue;
    const laco = [];
    let k = ini;
    while (prox.get(k)?.length) { laco.push(k); k = prox.get(k).pop(); }
    if (laco.length < 4) continue;
    const bruto = laco.map(P);
    if (Math.abs(areaPoligono(bruto)) < minArea) continue;
    const pts = simplificarLaco(bruto, obstaculos, cantos);
    if (pts.length >= 3) contornos.push(pts.map((q) => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4]));
  }
  return { area: contornos.reduce((s, c) => s + Math.abs(areaPoligono(c)), 0), contornos };
}
