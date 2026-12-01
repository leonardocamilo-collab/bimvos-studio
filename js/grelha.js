// SISTEMA DE GRELHA (ArchiCAD Grid System · Revit Grid): eixos estruturais nomeados com bolhas nas pontas.
// Um elemento 'grid' guarda os eixos { nome, a, b }; vale para todos os níveis (é referência do projeto inteiro).

import { v2 } from './math.js';

export const R_BOLHA = 0.42; // raio da bolha, em metros de modelo (1,1 cm a 1:75)

// nomes: '1' → 1, 2, 3…; 'A' → A, B, … Z, AA, AB…
export function nomeEixo(inicio, i) {
  if (/^\d+$/.test(String(inicio))) return String(parseInt(inicio, 10) + i);
  const letras = (n) => { let s = ''; n++; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };
  const base = String(inicio).toUpperCase().split('').reduce((acc, ch) => acc * 26 + (ch.charCodeAt(0) - 64), 0) - 1;
  return letras(Math.max(0, base) + i);
}

// "4 4 3,5" ou "3x4" (três de 4 m) → [4, 4, 3.5]
export function lerEspacamentos(txt) {
  const out = [];
  for (const parte of String(txt).trim().split(/[\s;]+/).filter(Boolean)) {
    const m = parte.replace(',', '.').match(/^(\d+)\s*[x×*]\s*([\d.]+)$/i);
    if (m) for (let i = 0; i < +m[1]; i++) out.push(parseFloat(m[2]));
    else { const v = parseFloat(parte.replace(',', '.')); if (v > 0) out.push(v); }
  }
  return out;
}

// eixos verticais (ao longo de y, espaçados em x) e horizontais (ao longo de x, espaçados em y)
export function eixosGrelha({ origem = [0, 0], x = [], y = [], ang = 0, ext = 2.6, nomeX = '1', nomeY = 'A' }) {
  const u = [Math.cos(ang), Math.sin(ang)], n = [-u[1], u[0]];
  const xs = [0, ...x].map((_, i, a) => a.slice(1, i + 1).reduce((s, v) => s + v, 0));
  const ys = [0, ...y].map((_, i, a) => a.slice(1, i + 1).reduce((s, v) => s + v, 0));
  const LX = xs[xs.length - 1], LY = ys[ys.length - 1];
  const P = (s, t) => [origem[0] + u[0] * s + n[0] * t, origem[1] + u[1] * s + n[1] * t];
  const r = (p) => p.map((v) => Math.round(v * 10000) / 10000);
  return [
    ...xs.map((s, i) => ({ nome: nomeEixo(nomeX, i), a: r(P(s, -ext)), b: r(P(s, LY + ext)) })),
    ...ys.map((t, i) => ({ nome: nomeEixo(nomeY, i), a: r(P(-ext, t)), b: r(P(LX + ext, t)) })),
  ];
}

// desenho: traço-ponto até a bolha, as duas bolhas (círculo em 24 lados) e o nome no centro delas
export function desenhoGrelha(e, R = R_BOLHA) {
  const segs = [], textos = [], tracos = [];
  for (const ax of e.eixos || []) {
    const L = v2.dist(ax.a, ax.b);
    if (L < 2 * R + 1e-3) continue;
    const u = v2.norm(v2.sub(ax.b, ax.a));
    const ca = v2.add(ax.a, v2.mul(u, -R)), cb = v2.add(ax.b, v2.mul(u, R)); // as bolhas ficam além das pontas
    // traço-ponto: 0,6 traço · 0,12 vazio · 0,06 ponto · 0,12 vazio
    const padrao = [0.6, 0.12, 0.06, 0.12];
    let s = 0, k = 0;
    while (s < L) { const len = padrao[k % 4]; if (k % 2 === 0) { const s1 = Math.min(L, s + len); tracos.push([v2.add(ax.a, v2.mul(u, s)), v2.add(ax.a, v2.mul(u, s1))]); } s += len; k++; }
    for (const c of [ca, cb]) {
      for (let i = 0; i < 24; i++) {
        const t0 = (i / 24) * Math.PI * 2, t1 = ((i + 1) / 24) * Math.PI * 2;
        segs.push([[c[0] + R * Math.cos(t0), c[1] + R * Math.sin(t0)], [c[0] + R * Math.cos(t1), c[1] + R * Math.sin(t1)]]);
      }
      textos.push({ p: c, txt: ax.nome });
    }
  }
  return { segs: [...tracos, ...segs], tracos, bolhas: segs, textos, R };
}

// cruzamentos dos eixos (para o encaixe e para os pilares)
export function cruzamentosGrelha(e) {
  const out = [], ax = e.eixos || [];
  for (let i = 0; i < ax.length; i++) for (let j = i + 1; j < ax.length; j++) {
    const a = ax[i], b = ax[j], da = v2.sub(a.b, a.a), db = v2.sub(b.b, b.a);
    const den = da[0] * db[1] - da[1] * db[0];
    if (Math.abs(den) < 1e-9) continue;
    const t = ((b.a[0] - a.a[0]) * db[1] - (b.a[1] - a.a[1]) * db[0]) / den, s = ((b.a[0] - a.a[0]) * da[1] - (b.a[1] - a.a[1]) * da[0]) / den;
    if (t < -1e-6 || t > 1 + 1e-6 || s < -1e-6 || s > 1 + 1e-6) continue;
    out.push({ p: v2.add(a.a, v2.mul(da, t)), nome: `${a.nome}-${b.nome}` });
  }
  return out;
}
