// ANÁLISE SOLAR (radiação acumulada e horas de sol nas faces do modelo).
// Método do céu cumulativo (Robinson e Stone, o mesmo do Ladybug e do Radiance GenCumulativeSky):
// o ano (ou o período) vira 145 trechos de céu (Tregenza). Cada trecho guarda a energia que veio dele, a direta
// (o sol passou ali) e a difusa (céu isotrópico). Cada ponto da superfície soma os trechos que enxerga,
// pelo cosseno, com um raio contra o modelo inteiro (BVH) para saber se o trecho está encoberto.
// Os dados vêm de um arquivo climático EPW (EnergyPlus) ou, sem arquivo, de um céu claro estimado.
import { posicaoSol, direcaoSol } from './sol.js';

const RAD = Math.PI / 180;

// ---------- arquivo climático EPW ----------
// linha 1: LOCATION,cidade,estado,país,fonte,WMO,lat,lon,fuso,altitude; 8 linhas de cabeçalho; 8760 linhas horárias
export function lerEPW(txt) {
  const linhas = txt.split(/\r?\n/).filter((l) => l.trim());
  const loc = linhas[0].split(',');
  if (!/^LOCATION/i.test(loc[0])) throw new Error('Não é um arquivo EPW (falta a linha LOCATION).');
  const local = { cidade: loc[1]?.trim(), estado: loc[2]?.trim(), pais: loc[3]?.trim(), lat: +loc[6], lon: +loc[7], tz: +loc[8], elev: +loc[9] };
  const ini = linhas.findIndex((l) => /^DATA PERIODS/i.test(l)) + 1 || 8;
  const horas = [];
  for (const l of linhas.slice(ini)) {
    const c = l.split(',');
    if (c.length < 22 || !/^\d/.test(c[0])) continue;
    horas.push({ m: +c[1], d: +c[2], h: +c[3], tbs: +c[6], ur: +c[8], ghi: Math.max(0, +c[13]), dni: Math.max(0, +c[14]), dhi: Math.max(0, +c[15]), dirVento: +c[20], vento: +c[21] });
  }
  if (horas.length < 8000) throw new Error(`EPW incompleto: ${horas.length} horas (esperado 8760).`);
  return { local, horas, fonte: `EPW · ${local.cidade || ''}` };
}

// sem EPW: céu claro (modelo de Meinel para a direta, 10 % de difusa), dia 15 de cada mês representando o mês
export function ceuClaro(local) {
  const horas = [], dias = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= dias[m - 1]; d++) for (let h = 1; h <= 24; h++) {
    const s = posicaoSol(local, 2026, m, d, h - 0.5);
    if (s.alt <= 0) { horas.push({ m, d, h, ghi: 0, dni: 0, dhi: 0 }); continue; }
    const am = 1 / Math.sin(Math.max(s.alt, 1) * RAD), dni = 1353 * 0.7 ** (am ** 0.678), dhi = 0.1 * dni;
    horas.push({ m, d, h, dni, dhi, ghi: dni * Math.sin(s.alt * RAD) + dhi });
  }
  return { local, horas, fonte: 'Céu claro estimado (sem nuvens): carregue um EPW para o clima real', estimado: true };
}

// ---------- os 145 trechos de Tregenza ----------
export function tregenza() {
  const faixas = [[30, 0], [30, 12], [24, 24], [24, 36], [18, 48], [12, 60], [6, 72]], out = [];
  for (const [n, a0] of faixas) {
    const w = (2 * Math.PI * (Math.sin((a0 + 12) * RAD) - Math.sin(a0 * RAD))) / n;
    for (let i = 0; i < n; i++) out.push({ alt: a0 + 6, az: (i * 360) / n, ang: w });
  }
  out.push({ alt: 90, az: 0, ang: 2 * Math.PI * (1 - Math.sin(84 * RAD)) });
  return out;
}

// período: { meses: [1..12], h0, h1 } (horas locais inteiras)
export const PERIODOS = {
  ano: { nome: 'Ano inteiro', meses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  verao: { nome: 'Verão (dez a fev)', meses: [12, 1, 2] },
  inverno: { nome: 'Inverno (jun a ago)', meses: [6, 7, 8] },
  ...Object.fromEntries(['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'].map((k, i) => [k, { nome: k[0].toUpperCase() + k.slice(1), meses: [i + 1] }])),
};

// céu cumulativo: energia (Wh/m² por unidade de cosseno) e horas de sol de cada trecho, no sistema do projeto
export function ceuCumulativo(clima, northAngle = 0, periodo = PERIODOS.ano, h0 = 0, h1 = 24) {
  const P = tregenza().map((p) => ({ ...p, d: direcaoSol(p.alt, p.az, northAngle), E: 0, Ed: 0, horas: 0 }));
  const dirs = P.map((p) => direcaoSol(p.alt, p.az, 0));
  let ghi = 0, dhi = 0, horasSol = 0;
  const meses = new Set(periodo.meses);
  for (const r of clima.horas) {
    if (!meses.has(r.m) || r.h <= h0 || r.h > h1) continue;
    ghi += r.ghi; dhi += r.dhi;
    if (r.dni > 0) {
      const s = posicaoSol(clima.local, 2026, r.m, r.d, r.h - 0.5);
      if (s.alt > 0) {
        const v = direcaoSol(s.alt, s.az, 0);
        let k = 0, best = -2;
        for (let i = 0; i < dirs.length; i++) { const c = dirs[i][0] * v[0] + dirs[i][1] * v[1] + dirs[i][2] * v[2]; if (c > best) { best = c; k = i; } }
        P[k].E += r.dni; P[k].Ed += r.dni; if (r.dni > 120) { P[k].horas++; horasSol++; } // 120 W/m²: limiar da OMM para insolação
      }
    }
  }
  for (const p of P) p.E += (dhi / Math.PI) * p.ang; // céu isotrópico: L = DHI/π
  return { trechos: P, ghi, dhi, horasSol };
}

// ---------- BVH de triângulos e raio ----------
export function construirBVH(tris) {
  const n = tris.length / 9, idx = new Uint32Array(n), cen = new Float32Array(n * 3), bb = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    idx[i] = i;
    for (let a = 0; a < 3; a++) {
      const v0 = tris[i * 9 + a], v1 = tris[i * 9 + 3 + a], v2 = tris[i * 9 + 6 + a];
      bb[i * 6 + a] = Math.min(v0, v1, v2); bb[i * 6 + 3 + a] = Math.max(v0, v1, v2); cen[i * 3 + a] = (v0 + v1 + v2) / 3;
    }
  }
  const nos = [];
  const montar = (ini, fim) => {
    const no = { mn: [Infinity, Infinity, Infinity], mx: [-Infinity, -Infinity, -Infinity], ini, fim, a: null, b: null };
    for (let i = ini; i < fim; i++) for (let a = 0; a < 3; a++) { no.mn[a] = Math.min(no.mn[a], bb[idx[i] * 6 + a]); no.mx[a] = Math.max(no.mx[a], bb[idx[i] * 6 + 3 + a]); }
    nos.push(no);
    if (fim - ini > 6) {
      const ext = [0, 1, 2].map((a) => no.mx[a] - no.mn[a]), eixo = ext.indexOf(Math.max(...ext));
      const sub = Array.from(idx.subarray(ini, fim)).sort((p, q) => cen[p * 3 + eixo] - cen[q * 3 + eixo]);
      idx.set(sub, ini);
      const meio = (ini + fim) >> 1;
      no.a = montar(ini, meio); no.b = montar(meio, fim);
    }
    return no;
  };
  const raiz = n ? montar(0, n) : null;
  return { raiz, tris, idx, n };
}

const caixaBate = (no, o, inv, tmax) => {
  let t0 = 0, t1 = tmax;
  for (let a = 0; a < 3; a++) {
    let ta = (no.mn[a] - o[a]) * inv[a], tb = (no.mx[a] - o[a]) * inv[a];
    if (ta > tb) { const s = ta; ta = tb; tb = s; }
    t0 = ta > t0 ? ta : t0; t1 = tb < t1 ? tb : t1;
    if (t0 > t1) return false;
  }
  return true;
};

// algum triângulo no caminho (Möller–Trumbore)? Para sombra basta o primeiro.
export function raioBate(bvh, o, d, tmax = 1e6) {
  if (!bvh.raiz) return false;
  const T = bvh.tris, inv = [1 / d[0], 1 / d[1], 1 / d[2]], pilha = [bvh.raiz];
  while (pilha.length) {
    const no = pilha.pop();
    if (!caixaBate(no, o, inv, tmax)) continue;
    if (no.a) { pilha.push(no.a, no.b); continue; }
    for (let k = no.ini; k < no.fim; k++) {
      const i = bvh.idx[k] * 9;
      const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2];
      const e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2];
      const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (det > -1e-9 && det < 1e-9) continue;
      const id = 1 / det, tx = o[0] - T[i], ty = o[1] - T[i + 1], tz = o[2] - T[i + 2];
      const u = (tx * px + ty * py + tz * pz) * id; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
      const v = (d[0] * qx + d[1] * qy + d[2] * qz) * id; if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * id;
      if (t > 1e-4 && t < tmax) return true;
    }
  }
  return false;
}

// ---------- amostras nas faces ----------
// cada triângulo da malha é subdividido em n² triângulos menores (n pelo lado maior / passo); o centro de cada um é um ponto
export function amostrar(malhas, passo = 0.5) {
  const pos = [], cen = [], nor = [], area = [], dono = [];
  for (const { id, malha } of malhas) {
    const P = malha.pos;
    for (let i = 0; i < P.length; i += 9) {
      const A = [P[i], P[i + 1], P[i + 2]], B = [P[i + 3], P[i + 4], P[i + 5]], C = [P[i + 6], P[i + 7], P[i + 8]];
      const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], ac = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const cr = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      const L = Math.hypot(...cr); if (L < 1e-8) continue;
      const nn = [cr[0] / L, cr[1] / L, cr[2] / L], at = L / 2;
      const lado = Math.max(Math.hypot(...ab), Math.hypot(...ac), Math.hypot(B[0] - C[0], B[1] - C[1], B[2] - C[2]));
      const n = Math.max(1, Math.min(40, Math.ceil(lado / passo)));
      const pt = (a, b) => [A[0] + (ab[0] * a + ac[0] * b) / n, A[1] + (ab[1] * a + ac[1] * b) / n, A[2] + (ab[2] * a + ac[2] * b) / n];
      const sub = (p, q, r) => {
        for (const v of [p, q, r]) pos.push(v[0] + nn[0] * 0.006, v[1] + nn[1] * 0.006, v[2] + nn[2] * 0.006);
        cen.push((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3); nor.push(...nn); area.push(at / (n * n)); dono.push(id);
      };
      for (let a = 0; a < n; a++) for (let b = 0; b < n - a; b++) {
        sub(pt(a, b), pt(a + 1, b), pt(a, b + 1));
        if (a + b < n - 1) sub(pt(a + 1, b), pt(a + 1, b + 1), pt(a, b + 1));
      }
    }
  }
  return { pos: new Float32Array(pos), cen: new Float32Array(cen), nor: new Float32Array(nor), area: new Float32Array(area), dono, n: area.length };
}

// ---------- cálculo ----------
// devolve, por amostra: radiação (kWh/m² no período) e horas de sol direto. Assíncrono em lotes (a tela não trava).
export async function calcular(amostras, ceu, bvh, { albedo = 0.2, aoProgresso = null, lote = 300 } = {}) {
  const N = amostras.n, rad = new Float32Array(N), horas = new Float32Array(N), ceuVisto = new Float32Array(N);
  const T = ceu.trechos.filter((p) => p.E > 0);
  for (let i0 = 0; i0 < N; i0 += lote) {
    for (let i = i0; i < Math.min(N, i0 + lote); i++) {
      const n = [amostras.nor[i * 3], amostras.nor[i * 3 + 1], amostras.nor[i * 3 + 2]];
      const o = [amostras.cen[i * 3] + n[0] * 0.02, amostras.cen[i * 3 + 1] + n[1] * 0.02, amostras.cen[i * 3 + 2] + n[2] * 0.02];
      let E = 0, H = 0, vis = 0, tot = 0;
      for (const p of T) {
        const c = n[0] * p.d[0] + n[1] * p.d[1] + n[2] * p.d[2];
        if (c <= 0) continue;
        tot += p.ang * c;
        if (raioBate(bvh, o, p.d)) continue;
        E += p.E * c; H += p.horas; vis += p.ang * c;
      }
      // o reflexo do chão só chega a quem enxerga o céu (uma face interna não recebe)
      const fv = tot > 0 ? vis / tot : 0;
      rad[i] = (E + ceu.ghi * albedo * ((1 - n[2]) / 2) * fv) / 1000; horas[i] = H; ceuVisto[i] = fv;
    }
    if (aoProgresso) await aoProgresso(Math.min(1, (i0 + lote) / N));
  }
  return { rad, horas, ceuVisto };
}

// escala de cores (azul → verde → amarelo → vermelho, como as legendas do Ladybug)
const ESCALA = [[0.18, 0.27, 0.62], [0.16, 0.56, 0.78], [0.35, 0.73, 0.49], [0.95, 0.85, 0.25], [0.95, 0.53, 0.18], [0.80, 0.16, 0.14]];
export function corEscala(t) {
  t = Math.max(0, Math.min(1, t)) * (ESCALA.length - 1);
  const i = Math.min(ESCALA.length - 2, Math.floor(t)), f = t - i, a = ESCALA[i], b = ESCALA[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
export const ESCALA_CSS = ESCALA.map((c) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`);

export function coresDasAmostras(valores, min, max) {
  const out = new Float32Array(valores.length * 9);
  for (let i = 0; i < valores.length; i++) { const c = corEscala((valores[i] - min) / Math.max(1e-9, max - min)); for (let k = 0; k < 3; k++) out.set(c, i * 9 + k * 3); }
  return out;
}

// resumo: por elemento e, nas faces verticais, por orientação (N, NE, L…) pelo norte verdadeiro
export function resumir(amostras, valores, northAngle = 0, ceuVisto = null) {
  const porDono = new Map(), porOri = new Map(), ORI = ['Norte', 'Nordeste', 'Leste', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste'];
  const t = northAngle * RAD, N = [-Math.sin(t), Math.cos(t)], E = [Math.cos(t), Math.sin(t)];
  let min = Infinity, max = -Infinity, minF = Infinity, maxF = -Infinity;
  for (let i = 0; i < amostras.n; i++) {
    const v = valores[i], a = amostras.area[i], id = amostras.dono[i], nz = amostras.nor[i * 3 + 2];
    min = Math.min(min, v); max = Math.max(max, v);
    if (Math.abs(nz) < 0.3 && (!ceuVisto || ceuVisto[i] > 0.15)) { minF = Math.min(minF, v); maxF = Math.max(maxF, v); }
    const q = porDono.get(id) || { area: 0, soma: 0, areaTopo: 0, somaTopo: 0 }; q.area += a; q.soma += v * a;
    if (nz > 0.5 && (!ceuVisto || ceuVisto[i] > 0.5)) { q.areaTopo += a; q.somaTopo += v * a; }
    porDono.set(id, q);
    if (Math.abs(nz) < 0.3 && (!ceuVisto || ceuVisto[i] > 0.15)) { // faces externas (as internas não enxergam o céu)
      const nx = amostras.nor[i * 3], ny = amostras.nor[i * 3 + 1];
      const az = ((Math.atan2(nx * E[0] + ny * E[1], nx * N[0] + ny * N[1]) / RAD) + 360) % 360, k = ORI[Math.round(az / 45) % 8];
      const o = porOri.get(k) || { area: 0, soma: 0 }; o.area += a; o.soma += v * a; porOri.set(k, o);
    }
  }
  return { min, max, fachadas: isFinite(minF) ? [minF, maxF] : null, porDono, porOrientacao: ORI.filter((k) => porOri.has(k)).map((k) => ({ ori: k, area: porOri.get(k).area, media: porOri.get(k).soma / porOri.get(k).area })) };
}

// potencial fotovoltaico de uma cobertura: radiação × área útil × eficiência × desempenho do sistema
export function potencialFV(kwhm2, area, { eficiencia = 0.21, pr = 0.8, aproveitamento = 0.7 } = {}) {
  return kwhm2 * area * aproveitamento * eficiencia * pr;
}

// ---------- carta solar (projeção estereográfica, como a carta solar do LabEEE) ----------
export function cartaSolar(local, { tam = 300, horaAgora = null } = {}) {
  const R = tam / 2 - 18, c = tam / 2;
  const xy = (alt, az) => { const r = R * Math.tan(((90 - alt) * RAD) / 2); return [c + r * Math.sin(az * RAD), c - r * Math.cos(az * RAD)]; };
  const f = (v) => v.toFixed(1);
  let s = `<svg viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}" font-family="Barlow, sans-serif" font-size="9">`;
  s += `<circle cx="${c}" cy="${c}" r="${R}" fill="#fafaf7" stroke="#bbb"/>`;
  for (const a of [15, 30, 45, 60, 75]) s += `<circle cx="${c}" cy="${c}" r="${f(R * Math.tan(((90 - a) * RAD) / 2))}" fill="none" stroke="#e2e2dc"/><text x="${c + 2}" y="${f(c - R * Math.tan(((90 - a) * RAD) / 2) - 1)}" fill="#aaa">${a}°</text>`;
  for (let az = 0; az < 360; az += 30) { const [x, y] = xy(0, az); s += `<line x1="${c}" y1="${c}" x2="${f(x)}" y2="${f(y)}" stroke="#ecece6"/>`; }
  for (const [az, t] of [[0, 'N'], [90, 'L'], [180, 'S'], [270, 'O']]) { const [x, y] = xy(-9, az); s += `<text x="${f(x)}" y="${f(y + 3)}" text-anchor="middle" font-weight="700" fill="#1b1a1a">${t}</text>`; }
  // trajetórias do dia 21 de cada mês (solstícios em destaque)
  const meses = [[12, '#c0392b', 'dez'], [11, '#d4884a', ''], [10, '#c2a03a', ''], [9, '#7a9a3a', 'set/mar'], [8, '#3a8a6a', ''], [7, '#3a6a9a', ''], [6, '#2b4c9b', 'jun']];
  for (const [m, cor, nome] of meses) {
    const pts = [];
    for (let h = 4; h <= 20; h += 0.25) { const p = posicaoSol(local, 2026, m, 21, h); if (p.alt > -1) pts.push(xy(Math.max(p.alt, 0), p.az)); }
    if (pts.length > 1) s += `<polyline points="${pts.map((p) => p.map(f).join(',')).join(' ')}" fill="none" stroke="${cor}" stroke-width="${nome ? 1.6 : 0.8}"/>`;
    if (nome && pts.length) { const q = pts[Math.floor(pts.length / 2)]; s += `<text x="${f(q[0])}" y="${f(q[1] - 3)}" text-anchor="middle" fill="${cor}">${nome}</text>`; }
  }
  // linhas de hora (analema simplificado: une as horas dos meses)
  for (let h = 6; h <= 18; h++) {
    const pts = [];
    for (const [m] of meses) { const p = posicaoSol(local, 2026, m, 21, h); if (p.alt > 0) pts.push(xy(p.alt, p.az)); }
    if (pts.length > 1) s += `<polyline points="${pts.map((p) => p.map(f).join(',')).join(' ')}" fill="none" stroke="#999" stroke-dasharray="2 2"/>`;
    if (pts.length) s += `<text x="${f(pts[0][0])}" y="${f(pts[0][1] + 9)}" text-anchor="middle" fill="#777">${h}h</text>`;
  }
  if (horaAgora) { const p = posicaoSol(local, ...horaAgora); if (p.alt > 0) { const [x, y] = xy(p.alt, p.az); s += `<circle cx="${f(x)}" cy="${f(y)}" r="5" fill="#bfff03" stroke="#1b1a1a"/>`; } }
  return s + '</svg>';
}

// rosa dos ventos do EPW (frequência por direção, 16 setores, com a velocidade média)
export function rosaDosVentos(clima, { tam = 220, periodo = PERIODOS.ano } = {}) {
  const meses = new Set(periodo.meses), S = 16, freq = new Array(S).fill(0), vel = new Array(S).fill(0);
  let calmo = 0, tot = 0;
  for (const r of clima.horas) {
    if (!meses.has(r.m) || r.vento == null || r.vento > 90) continue;
    tot++;
    if (r.vento < 0.5) { calmo++; continue; }
    const k = Math.round(((r.dirVento % 360) / 360) * S) % S; freq[k]++; vel[k] += r.vento;
  }
  if (!tot) return { svg: '', predominante: null };
  const mx = Math.max(...freq), c = tam / 2, R = tam / 2 - 20, f = (v) => v.toFixed(1);
  const NOMES = ['N', 'NNE', 'NE', 'ENE', 'L', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  let s = `<svg viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}" font-family="Barlow, sans-serif" font-size="9">`;
  for (const q of [0.25, 0.5, 0.75, 1]) s += `<circle cx="${c}" cy="${c}" r="${f(R * q)}" fill="none" stroke="#e2e2dc"/>`;
  for (let k = 0; k < S; k++) {
    const r = (R * freq[k]) / mx, a0 = ((k - 0.42) * 360 / S) * RAD, a1 = ((k + 0.42) * 360 / S) * RAD;
    const vm = freq[k] ? vel[k] / freq[k] : 0, cor = corEscala(vm / 8).map((v) => Math.round(v * 255)).join(',');
    s += `<path d="M${c},${c} L${f(c + r * Math.sin(a0))},${f(c - r * Math.cos(a0))} A${f(r)},${f(r)} 0 0 1 ${f(c + r * Math.sin(a1))},${f(c - r * Math.cos(a1))} Z" fill="rgb(${cor})" stroke="#fff" stroke-width="1"><title>${NOMES[k]}: ${((freq[k] / tot) * 100).toFixed(1)} % das horas, ${vm.toFixed(1)} m/s</title></path>`;
  }
  for (const [k, t] of [[0, 'N'], [4, 'L'], [8, 'S'], [12, 'O']]) { const a = (k * 360 / S) * RAD; s += `<text x="${f(c + (R + 10) * Math.sin(a))}" y="${f(c - (R + 10) * Math.cos(a) + 3)}" text-anchor="middle" font-weight="700">${t}</text>`; }
  s += '</svg>';
  const kp = freq.indexOf(mx);
  return { svg: s, predominante: NOMES[kp], frequencia: freq[kp] / tot, velocidade: freq[kp] ? vel[kp] / freq[kp] : 0, calmaria: calmo / tot };
}
