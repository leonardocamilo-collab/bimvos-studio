// GEORREFERENCIAMENTO E TOPOGRAFIA (Revit: Toposolid → Create from Import, Survey Point, Property Line by table)
//  - lerPontos: CSV/TXT/XYZ ("x, y, z" como os três primeiros números da linha; Revit exige o mesmo)
//  - lerDXF: pontos, linhas, polilinhas 3D e 3DFACE de um DXF ASCII, separados por camada
//  - casco convexo, desbaste (Revit limita a 10.000 pontos), duplicados (fica o de maior z, como no Revit)
//  - localização: ponto de levantamento (E0, N0, Z0) e rotação do norte verdadeiro → coordenadas locais do modelo
//  - lote: rumos e distâncias ("N 82°30'00\" E") ou azimutes → vértices; memorial com V1…Vn em E/N

import { v2 } from './math.js';

// ---------- leitura de pontos ----------
export function lerPontos(txt) {
  const pts = [];
  let ignoradas = 0;
  for (const linha of String(txt).split(/\r?\n/)) {
    const l = linha.trim();
    if (!l || /^[#;/]/.test(l)) continue;
    // separador: ; ou tab ou espaço ou vírgula (se a vírgula for decimal, o separador é ; ou tab)
    const sep = /;|\t/.test(l) ? /[;\t]/ : /,/.test(l) && !/\d,\d+\s*[;\t]/.test(l) && (l.match(/,/g) || []).length >= 2 ? /,/ : /\s+/;
    const nums = l.split(sep).map((s) => s.trim().replace(/^"|"$/g, '')).map((s) => (sep.source === ',' ? s : s.replace(',', '.'))).filter((s) => /^[-+]?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(s)).map(Number);
    if (nums.length < 3) { ignoradas++; continue; }
    // arquivos de estação total costumam vir "ponto, N, E, z": se o primeiro for um inteiro pequeno e houver 4+ números, pula
    const [x, y, z] = nums.length >= 4 && Number.isInteger(nums[0]) && Math.abs(nums[0]) < 1e5 && Math.abs(nums[1]) > 1e3 ? nums.slice(1, 4) : nums.slice(0, 3);
    pts.push([x, y, z]);
  }
  return { pts: semDuplicados(pts), ignoradas };
}
export function semDuplicados(pts, tol = 1e-3) {
  const mapa = new Map();
  for (const p of pts) { const k = `${Math.round(p[0] / tol)}|${Math.round(p[1] / tol)}`; const q = mapa.get(k); if (!q || p[2] > q[2]) mapa.set(k, p); }
  return [...mapa.values()];
}

// ---------- DXF (ASCII) ----------
// devolve { camadas: { nome: { pontos: n } }, pontos: [[x,y,z,camada]] } — curvas de nível viram pontos ao longo da linha
export function lerDXF(txt, passo = 2) {
  const L = String(txt).split(/\r?\n/);
  const pares = [];
  for (let i = 0; i + 1 < L.length; i += 2) pares.push([parseInt(L[i].trim(), 10), L[i + 1].trim()]);
  let i = pares.findIndex((p) => p[0] === 2 && p[1] === 'ENTITIES');
  if (i < 0) i = 0;
  const out = [], camadas = {};
  const add = (p, c) => { out.push([p[0], p[1], p[2] ?? 0, c]); (camadas[c] ||= { pontos: 0 }).pontos++; };
  const densificar = (a, b, c) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.ceil(d / passo)); for (let k = 0; k < n; k++) { const t = k / n; add([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], c); } };
  while (i < pares.length) {
    const [cod, val] = pares[i];
    if (cod !== 0) { i++; continue; }
    if (val === 'ENDSEC' && out.length) break;
    const tipo = val; const ent = []; i++;
    while (i < pares.length && pares[i][0] !== 0) { ent.push(pares[i]); i++; }
    const g = (c) => ent.find((p) => p[0] === c)?.[1];
    const camada = g(8) || '0';
    const num = (c) => parseFloat(g(c) ?? 'NaN');
    if (tipo === 'POINT') add([num(10), num(20), num(30) || 0], camada);
    else if (tipo === 'LINE') densificar([num(10), num(20), num(30) || 0], [num(11), num(21), num(31) || 0], camada);
    else if (tipo === '3DFACE') for (const k of [0, 1, 2, 3]) { const x = num(10 + k), y = num(20 + k), z = num(30 + k); if (!isNaN(x)) add([x, y, z || 0], camada); }
    else if (tipo === 'LWPOLYLINE') {
      const elev = num(38) || 0, xs = ent.filter((p) => p[0] === 10).map((p) => +p[1]), ys = ent.filter((p) => p[0] === 20).map((p) => +p[1]);
      const vs = xs.map((x, k) => [x, ys[k], elev]);
      for (let k = 0; k + 1 < vs.length; k++) densificar(vs[k], vs[k + 1], camada);
      if (vs.length) add(vs[vs.length - 1], camada);
    } else if (tipo === 'POLYLINE') {
      const vs = [];
      while (i < pares.length && !(pares[i][0] === 0 && pares[i][1] === 'SEQEND')) {
        if (pares[i][0] === 0 && pares[i][1] === 'VERTEX') {
          const v = []; i++;
          while (i < pares.length && pares[i][0] !== 0) { v.push(pares[i]); i++; }
          const gv = (c) => parseFloat(v.find((p) => p[0] === c)?.[1] ?? 'NaN');
          vs.push([gv(10), gv(20), gv(30) || num(30) || 0]);
        } else i++;
      }
      for (let k = 0; k + 1 < vs.length; k++) densificar(vs[k], vs[k + 1], camada);
      if (vs.length) add(vs[vs.length - 1], camada);
    }
  }
  return { pontos: out.filter((p) => isFinite(p[0]) && isFinite(p[1])), camadas };
}

// ---------- casco convexo (monotone chain), anti-horário ----------
// colineares = true mantém os pontos sobre as arestas (no terreno, os pontos da borda não podem se perder)
export function cascoConvexo(pts, colineares = true) {
  const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (P.length < 3) return P;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  const ruim = (v) => (colineares ? v < -1e-12 : v <= 0);
  for (const p of P) { while (lo.length >= 2 && ruim(cr(lo[lo.length - 2], lo[lo.length - 1], p))) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (hi.length >= 2 && ruim(cr(hi[hi.length - 2], hi[hi.length - 1], p))) hi.pop(); hi.push(p); }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
}

// desbaste em grade: guarda o ponto mais próximo do centro de cada célula até caber em `max` (Revit: 10.000)
export function desbastar(pts, max = 10000) {
  if (pts.length <= max) return pts;
  let mn = [Infinity, Infinity], mx = [-Infinity, -Infinity];
  for (const p of pts) { mn = [Math.min(mn[0], p[0]), Math.min(mn[1], p[1])]; mx = [Math.max(mx[0], p[0]), Math.max(mx[1], p[1])]; }
  const area = Math.max(1e-6, (mx[0] - mn[0]) * (mx[1] - mn[1]));
  let lado = Math.sqrt(area / max), res = pts;
  for (let tent = 0; tent < 8; tent++) {
    const mapa = new Map();
    for (const p of pts) {
      const i = Math.floor((p[0] - mn[0]) / lado), j = Math.floor((p[1] - mn[1]) / lado), k = i + '|' + j;
      const cx = mn[0] + (i + 0.5) * lado, cy = mn[1] + (j + 0.5) * lado, d = (p[0] - cx) ** 2 + (p[1] - cy) ** 2;
      const q = mapa.get(k); if (!q || d < q.d) mapa.set(k, { p, d });
    }
    res = [...mapa.values()].map((x) => x.p);
    if (res.length <= max) break;
    lado *= 1.15;
  }
  // o casco fica inteiro, para o contorno não encolher
  const casco = new Set(cascoConvexo(pts).map((p) => p.join('|')));
  const ja = new Set(res.map((p) => p.join('|')));
  for (const p of pts) if (casco.has(p.join('|')) && !ja.has(p.join('|'))) res.push(p);
  return res;
}

// ---------- localização (ponto de levantamento) ----------
// geo = { E0, N0, Z0, rot (graus, do norte do projeto para o norte verdadeiro, anti-horário), datum, fuso, epsg }
export function paraLocal(geo, E, N, Z = 0) {
  const r = -((geo?.rot || 0) * Math.PI) / 180, dx = E - (geo?.E0 || 0), dy = N - (geo?.N0 || 0);
  return [dx * Math.cos(r) - dy * Math.sin(r), dx * Math.sin(r) + dy * Math.cos(r), Z - (geo?.Z0 || 0)];
}
export function paraGeo(geo, x, y, z = 0) {
  const r = ((geo?.rot || 0) * Math.PI) / 180;
  return [(geo?.E0 || 0) + x * Math.cos(r) - y * Math.sin(r), (geo?.N0 || 0) + x * Math.sin(r) + y * Math.cos(r), (geo?.Z0 || 0) + z];
}
// origem sugerida para coordenadas grandes (UTM): arredonda o canto inferior esquerdo a 10 m e a cota mínima a 1 m
export function origemSugerida(pts) {
  let e = Infinity, n = Infinity, z = Infinity;
  for (const p of pts) { e = Math.min(e, p[0]); n = Math.min(n, p[1]); z = Math.min(z, p[2] ?? 0); }
  const grande = Math.abs(e) > 1e4 || Math.abs(n) > 1e4;
  return grande ? { E0: Math.floor(e / 10) * 10, N0: Math.floor(n / 10) * 10, Z0: Math.floor(z) } : { E0: 0, N0: 0, Z0: 0 };
}
// EPSG do SIRGAS 2000 / UTM: fusos 18 a 25 sul = 31978 a 31985 (o Paraná está nos fusos 22 e 23)
export const EPSG_SIRGAS_UTM = { '18S': 31978, '19S': 31979, '20S': 31980, '21S': 31981, '22S': 31982, '23S': 31983, '24S': 31984, '25S': 31985 };

// ---------- rumos, azimutes e distâncias ----------
// aceita "N 82°30'00\" E", "N82-30-00E", "S 10° W", azimute "123°45'10\"" ou "123.7528"
export function lerDirecao(txt) {
  const s = String(txt).toUpperCase().replace(/,/g, '.').trim();
  const gms = (nums) => (+nums[0] || 0) + (+nums[1] || 0) / 60 + (+nums[2] || 0) / 3600;
  const m = s.match(/^([NS])(.*?)([EWLO])$/);
  if (m) {
    const nums = m[2].match(/\d+(?:\.\d+)?/g);
    if (!nums) return NaN;
    const a = gms(nums), ew = m[3] === 'W' || m[3] === 'O' ? 'W' : 'E';
    return m[1] === 'N' ? (ew === 'E' ? a : (360 - a) % 360) : ew === 'E' ? 180 - a : 180 + a;
  }
  if (/^[\d.°º˚'’"”\s-]+$/.test(s)) { const nums = s.match(/\d+(?:\.\d+)?/g); return nums ? gms(nums) % 360 : NaN; }
  return NaN;
}
export function formatarGMS(a) {
  a = ((a % 360) + 360) % 360;
  let g = Math.floor(a), m = Math.floor((a - g) * 60), s = Math.round(((a - g) * 60 - m) * 60);
  if (s === 60) { s = 0; m++; } if (m === 60) { m = 0; g++; }
  return `${g}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}
export function rumoDe(az) {
  az = ((az % 360) + 360) % 360;
  if (az <= 90) return `N ${formatarGMS(az)} E`;
  if (az <= 180) return `S ${formatarGMS(180 - az)} E`;
  if (az <= 270) return `S ${formatarGMS(az - 180)} W`;
  return `N ${formatarGMS(360 - az)} W`;
}
// azimute (a partir do norte verdadeiro, sentido horário) de a→b em coordenadas E/N
export const azimute = (a, b) => ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;

// lados [{ direcao, dist }] a partir de um ponto inicial (E, N) → vértices em E/N, e o erro de fechamento
export function verticesPorRumos(inicio, lados) {
  const vs = [[inicio[0], inicio[1]]];
  for (const l of lados) {
    const az = (lerDirecao(l.direcao) * Math.PI) / 180, d = +l.dist;
    if (!isFinite(az) || !(d > 0)) return { erro: `Lado inválido: ${l.direcao} · ${l.dist}` };
    const u = vs[vs.length - 1];
    vs.push([u[0] + Math.sin(az) * d, u[1] + Math.cos(az) * d]);
  }
  const f = vs[vs.length - 1], fecha = Math.hypot(f[0] - vs[0][0], f[1] - vs[0][1]);
  const perim = lados.reduce((s, l) => s + +l.dist, 0);
  if (fecha < 0.02) vs.pop();
  return { vs, fechamento: fecha, precisao: fecha > 1e-9 ? perim / fecha : Infinity };
}

// memorial descritivo (como nos levantamentos): vértices em E/N, azimute, rumo e distância de cada lado
export function memorial(vsEN, nomes = null) {
  const n = vsEN.length, linhas = [];
  let area = 0, perim = 0;
  for (let i = 0; i < n; i++) {
    const a = vsEN[i], b = vsEN[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), az = azimute(a, b);
    linhas.push({ de: nomes?.[i] || `V${i + 1}`, para: nomes?.[(i + 1) % n] || `V${((i + 1) % n) + 1}`, E: a[0], N: a[1], azimute: formatarGMS(az), rumo: rumoDe(az), dist: d });
    area += a[0] * b[1] - b[0] * a[1]; perim += d;
  }
  return { linhas, area: Math.abs(area) / 2, perimetro: perim };
}
export { v2 };
