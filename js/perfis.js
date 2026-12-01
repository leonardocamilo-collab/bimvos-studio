// CATÁLOGO DE PERFIS para pilares e vigas: aço fabricado e padronizado no Brasil, concreto e as ordens clássicas.
//  - W e HP laminados (Gerdau, ABNT NBR 15980): d × bf × tw × tf em mm, da tabela de bitolas da Gerdau
//  - I e U laminados (padrão americano, abas inclinadas, representados com abas paralelas de espessura média)
//  - Cantoneiras de abas iguais (L), perfis U simples e U enrijecido (Ue) formados a frio (ABNT NBR 6355)
//  - Tubos quadrados, retangulares e circulares estruturais
//  - Ordens clássicas (Vignola): toscana, dórica, jônica e coríntia, com base, fuste com êntase e caneluras, e capitel
// Uma seção é { ext: polígono anti-horário, furo?: polígono (tubos), w, h } em metros, centrada na origem.

// ---------- dados (mm) ----------
// W/HP Gerdau: [designação, kg/m, d, bf, tw, tf]
const W = [
  ['W 150 x 13,0', 13, 148, 100, 4.3, 4.9], ['W 150 x 18,0', 18, 153, 102, 5.8, 7.1], ['W 150 x 22,5 (H)', 22.5, 152, 152, 5.8, 6.6], ['W 150 x 24,0', 24, 160, 102, 6.6, 10.3],
  ['W 150 x 29,8 (H)', 29.8, 157, 153, 6.6, 9.3], ['W 150 x 37,1 (H)', 37.1, 162, 154, 8.1, 11.6],
  ['W 200 x 15,0', 15, 200, 100, 4.3, 5.2], ['W 200 x 19,3', 19.3, 203, 102, 5.8, 6.5], ['W 200 x 22,5', 22.5, 206, 102, 6.2, 8], ['W 200 x 26,6', 26.6, 207, 133, 5.8, 8.4],
  ['W 200 x 31,3', 31.3, 210, 134, 6.4, 10.2], ['W 200 x 35,9 (H)', 35.9, 201, 165, 6.2, 10.2], ['W 200 x 41,7 (H)', 41.7, 205, 166, 7.2, 11.8], ['W 200 x 46,1 (H)', 46.1, 203, 203, 7.2, 11],
  ['W 200 x 52,0 (H)', 52, 206, 204, 7.9, 12.6], ['HP 200 x 53,0 (H)', 53, 204, 207, 11.3, 11.3], ['W 200 x 59,0 (H)', 59, 210, 205, 9.1, 14.2], ['W 200 x 71,0 (H)', 71, 216, 206, 10.2, 17.4],
  ['W 200 x 86,0 (H)', 86, 222, 209, 13, 20.6],
  ['W 250 x 17,9', 17.9, 251, 101, 4.8, 5.3], ['W 250 x 22,3', 22.3, 254, 102, 5.8, 6.9], ['W 250 x 25,3', 25.3, 257, 102, 6.1, 8.4], ['W 250 x 28,4', 28.4, 260, 102, 6.4, 10],
  ['W 250 x 32,7', 32.7, 258, 146, 6.1, 9.1], ['W 250 x 38,5', 38.5, 262, 147, 6.6, 11.2], ['W 250 x 44,8', 44.8, 266, 148, 7.6, 13], ['HP 250 x 62,0 (H)', 62, 246, 256, 10.5, 10.7],
  ['W 250 x 73,0 (H)', 73, 253, 254, 8.6, 14.2], ['W 250 x 80,0 (H)', 80, 256, 255, 9.4, 15.6], ['HP 250 x 85,0 (H)', 85, 254, 260, 14.4, 14.4], ['W 250 x 89,0 (H)', 89, 260, 256, 10.7, 17.3],
  ['W 250 x 101,0 (H)', 101, 264, 257, 11.9, 19.6], ['W 250 x 115,0 (H)', 115, 269, 259, 13.5, 22.1],
  ['W 310 x 21,0', 21, 303, 101, 5.1, 5.7], ['W 310 x 23,8', 23.8, 305, 101, 5.6, 6.7], ['W 310 x 28,3', 28.3, 309, 102, 6, 8.9], ['W 310 x 32,7', 32.7, 313, 102, 6.6, 10.8],
  ['W 310 x 38,7', 38.7, 310, 165, 5.8, 9.7], ['W 310 x 44,5', 44.5, 313, 166, 6.6, 11.2], ['W 310 x 52,0', 52, 317, 167, 7.6, 13.2], ['HP 310 x 79,0 (H)', 79, 299, 306, 11, 11],
  ['HP 310 x 93,0 (H)', 93, 303, 308, 13.1, 13.1], ['W 310 x 97,0 (H)', 97, 308, 305, 9.9, 15.4], ['W 310 x 107,0 (H)', 107, 311, 306, 10.9, 17], ['HP 310 x 110,0 (H)', 110, 308, 310, 15.4, 15.5],
  ['W 310 x 117,0 (H)', 117, 314, 307, 11.9, 18.7], ['HP 310 x 125,0 (H)', 125, 312, 312, 17.4, 17.4],
  ['W 360 x 32,9', 32.9, 349, 127, 5.8, 8.5], ['W 360 x 39,0', 39, 353, 128, 6.5, 10.7], ['W 360 x 44,0', 44, 352, 171, 6.9, 9.8], ['W 360 x 51,0', 51, 355, 171, 7.2, 11.6],
  ['W 360 x 57,8', 57.8, 358, 172, 7.9, 13.1], ['W 360 x 64,0', 64, 347, 203, 7.7, 13.5], ['W 360 x 72,0', 72, 350, 204, 8.6, 15.1], ['W 360 x 79,0', 79, 354, 205, 9.4, 16.8],
  ['W 360 x 91,0 (H)', 91, 353, 254, 9.5, 16.4], ['W 360 x 101,0 (H)', 101, 357, 255, 10.5, 18.3], ['W 360 x 110,0 (H)', 110, 360, 256, 11.4, 19.9], ['W 360 x 122,0 (H)', 122, 363, 257, 13, 21.7],
  ['W 410 x 38,8', 38.8, 399, 140, 6.4, 8.8], ['W 410 x 46,1', 46.1, 403, 140, 7, 11.2], ['W 410 x 53,0', 53, 403, 177, 7.5, 10.9], ['W 410 x 60,0', 60, 407, 178, 7.7, 12.8],
  ['W 410 x 67,0', 67, 410, 179, 8.8, 14.4], ['W 410 x 75,0', 75, 413, 180, 9.7, 16], ['W 410 x 85,0', 85, 417, 181, 10.9, 18.2],
  ['W 460 x 52,0', 52, 450, 152, 7.6, 10.8], ['W 460 x 60,0', 60, 455, 153, 8, 13.3], ['W 460 x 68,0', 68, 459, 154, 9.1, 15.4], ['W 460 x 74,0', 74, 457, 190, 9, 14.5],
  ['W 460 x 82,0', 82, 460, 191, 9.9, 16], ['W 460 x 89,0', 89, 463, 192, 10.5, 17.7], ['W 460 x 97,0', 97, 466, 193, 11.4, 19], ['W 460 x 106,0', 106, 469, 194, 12.6, 20.6],
  ['W 530 x 66,0', 66, 525, 165, 8.9, 11.4], ['W 530 x 72,0', 72, 524, 207, 9, 10.9], ['W 530 x 74,0', 74, 529, 166, 9.7, 13.6], ['W 530 x 82,0', 82, 528, 209, 9.5, 13.3],
  ['W 530 x 85,0', 85, 535, 166, 10.3, 16.5], ['W 530 x 92,0', 92, 533, 209, 10.2, 15.6], ['W 530 x 101,0', 101, 537, 210, 10.9, 17.4], ['W 530 x 109,0', 109, 539, 211, 11.6, 18.8],
  ['W 610 x 101,0', 101, 603, 228, 10.5, 14.9], ['W 610 x 113,0', 113, 608, 228, 11.2, 17.3], ['W 610 x 125,0', 125, 612, 229, 11.9, 19.6], ['W 610 x 140,0', 140, 617, 230, 13.1, 22.2],
  ['W 610 x 155,0', 155, 611, 324, 12.7, 19], ['W 610 x 174,0', 174, 616, 325, 14, 21.6],
];
// I e U laminados, padrão americano (polegadas): [designação, kg/m, d, bf, tw, tf médio]
const I = [['I 3" x 8,45', 8.45, 76.2, 59.2, 4.32, 6.6], ['I 4" x 11,4', 11.4, 101.6, 67.6, 4.83, 7.4], ['I 5" x 14,8', 14.8, 127, 76.2, 5.33, 8.3], ['I 6" x 18,5', 18.5, 152.4, 84.6, 5.84, 9.1], ['I 8" x 27,3', 27.3, 203.2, 101.6, 6.86, 10.8], ['I 10" x 37,7', 37.7, 254, 118.4, 7.9, 12.5], ['I 12" x 60,6', 60.6, 304.8, 133.4, 11.7, 16.7]];
const UL = [['U 3" x 6,1', 6.1, 76.2, 35.8, 4.32, 6.9], ['U 4" x 8,04', 8.04, 101.6, 40.2, 4.67, 7.5], ['U 6" x 12,2', 12.2, 152.4, 48.8, 5.08, 8.7], ['U 8" x 17,1', 17.1, 203.2, 57.4, 5.59, 9.9], ['U 10" x 22,7', 22.7, 254, 66, 6.1, 11.1], ['U 12" x 30,7', 30.7, 304.8, 74.7, 7.11, 12.7]];
// cantoneiras de abas iguais: [designação, b, t]
const L = [['L 1" x 1/8"', 25.4, 3.18], ['L 1 1/2" x 3/16"', 38.1, 4.76], ['L 2" x 3/16"', 50.8, 4.76], ['L 2" x 1/4"', 50.8, 6.35], ['L 2 1/2" x 1/4"', 63.5, 6.35], ['L 3" x 1/4"', 76.2, 6.35], ['L 3" x 3/8"', 76.2, 9.53], ['L 4" x 3/8"', 101.6, 9.53], ['L 5" x 1/2"', 127, 12.7], ['L 6" x 1/2"', 152.4, 12.7]];
// formados a frio (NBR 6355): Ue [bw, bf, D, t] e U [bw, bf, t]
const UE = [[75, 40, 15, 2], [100, 40, 17, 2], [100, 50, 17, 2.25], [127, 50, 17, 2.65], [150, 60, 20, 2.65], [150, 60, 20, 3], [200, 75, 25, 3], [200, 75, 25, 3.75], [250, 85, 25, 3], [250, 85, 25, 4.75], [300, 85, 25, 4.75]];
const UF = [[50, 25, 2], [75, 40, 2.65], [100, 40, 3], [100, 50, 3], [150, 50, 3], [150, 60, 4.75], [200, 50, 3], [200, 75, 4.75], [250, 75, 4.75]];
// tubos: quadrados e retangulares [b, h, t]; circulares [D, t]
const TQ = [[50, 50, 2], [60, 60, 2.65], [80, 80, 3], [100, 100, 3.75], [100, 100, 4.75], [120, 120, 4.75], [150, 150, 4.75], [150, 150, 6.3], [200, 200, 6.3], [250, 250, 8]];
const TR = [[60, 40, 2], [80, 40, 2.65], [100, 50, 3], [120, 60, 3.75], [150, 100, 4.75], [200, 100, 4.75], [200, 100, 6.3], [250, 150, 6.3], [300, 200, 8]];
const TC = [[48.3, 3.68], [60.3, 3.91], [73, 5.16], [88.9, 5.49], [101.6, 5.74], [114.3, 6.02], [141.3, 6.55], [168.3, 7.11], [219.1, 8.18], [273.1, 9.27], [323.8, 9.53]];
const br = (v) => String(v).replace('.', ',');

// ---------- famílias ----------
export const FAMILIAS = [
  { id: 'W', nome: 'W e HP laminados (Gerdau)', grupo: 'Aço laminado', norma: 'ABNT NBR 15980 · tabela de bitolas Gerdau', itens: W.map(([n, kg, d, bf, tw, tf]) => ({ id: 'W-' + n.replace(/[^0-9A-Z,x]/g, ''), nome: n, kg, forma: 'I', d, bf, tw, tf })) },
  { id: 'I', nome: 'I laminado (padrão americano)', grupo: 'Aço laminado', norma: 'abas com espessura média', itens: I.map(([n, kg, d, bf, tw, tf]) => ({ id: 'I-' + d, nome: n, kg, forma: 'I', d, bf, tw, tf })) },
  { id: 'U', nome: 'U laminado (padrão americano)', grupo: 'Aço laminado', norma: 'abas com espessura média', itens: UL.map(([n, kg, d, bf, tw, tf]) => ({ id: 'U-' + d, nome: n, kg, forma: 'U', d, bf, tw, tf })) },
  { id: 'L', nome: 'Cantoneira de abas iguais', grupo: 'Aço laminado', norma: 'laminada', itens: L.map(([n, b, t]) => ({ id: `L-${b}-${t}`, nome: n, kg: +(((2 * b - t) * t * 7.85) / 1000).toFixed(2), forma: 'L', b, t })) },
  { id: 'UE', nome: 'U enrijecido (Ue) formado a frio', grupo: 'Aço formado a frio', norma: 'ABNT NBR 6355', itens: UE.map(([bw, bf, D, t]) => ({ id: `UE-${bw}-${bf}-${D}-${t}`, nome: `Ue ${bw} x ${bf} x ${D} x ${br(t)}`, kg: +(((bw + 2 * bf + 2 * D - 4 * t) * t * 7.85) / 1000).toFixed(2), forma: 'UE', d: bw, bf, D, t })) },
  { id: 'UF', nome: 'U simples formado a frio', grupo: 'Aço formado a frio', norma: 'ABNT NBR 6355', itens: UF.map(([bw, bf, t]) => ({ id: `UF-${bw}-${bf}-${t}`, nome: `U ${bw} x ${bf} x ${br(t)}`, kg: +(((bw + 2 * bf - 2 * t) * t * 7.85) / 1000).toFixed(2), forma: 'U', d: bw, bf, tw: t, tf: t })) },
  { id: 'TQ', nome: 'Tubo quadrado', grupo: 'Tubos estruturais', norma: 'ABNT NBR 8261', itens: TQ.map(([b, h, t]) => ({ id: `TQ-${b}-${t}`, nome: `Tubo □ ${b} x ${b} x ${br(t)}`, kg: +(((2 * (b + h) - 4 * t) * t * 7.85) / 1000).toFixed(2), forma: 'TR', b, h, t })) },
  { id: 'TR', nome: 'Tubo retangular', grupo: 'Tubos estruturais', norma: 'ABNT NBR 8261', itens: TR.map(([b, h, t]) => ({ id: `TR-${b}-${h}-${t}`, nome: `Tubo ▭ ${b} x ${h} x ${br(t)}`, kg: +(((2 * (b + h) - 4 * t) * t * 7.85) / 1000).toFixed(2), forma: 'TR', b: h, h: b, t })) },
  { id: 'TC', nome: 'Tubo circular', grupo: 'Tubos estruturais', norma: 'diâmetros comerciais (polegada nominal)', itens: TC.map(([D, t]) => ({ id: `TC-${D}-${t}`, nome: `Tubo Ø ${br(D)} x ${br(t)}`, kg: +((Math.PI * (D - t) * t * 7.85) / 1000).toFixed(2), forma: 'TC', D, t })) },
  { id: 'CON', nome: 'Concreto', grupo: 'Concreto', norma: 'seções usuais (NBR 6118: mínimo de 19 cm)', itens: [
    ...[[14, 30], [19, 19], [19, 30], [19, 40], [20, 20], [20, 40], [20, 60], [25, 25], [25, 50], [30, 30], [30, 60], [40, 40]].map(([b, h]) => ({ id: `CR-${b}-${h}`, nome: `Retangular ${b} x ${h}`, forma: 'RET', b: b * 10, h: h * 10 })),
    ...[25, 30, 40, 50, 60].map((D) => ({ id: `CC-${D}`, nome: `Circular Ø ${D}`, forma: 'CIR', D: D * 10 })),
    { id: 'CL-50', nome: 'Em L 50 x 50 (canto)', forma: 'LC', b: 500, t: 190 }, { id: 'CT-60', nome: 'Em T 60 x 40', forma: 'TC2', b: 600, h: 400, t: 190 },
  ] },
  { id: 'ORD', nome: 'Colunas clássicas (ordens)', grupo: 'Ordens clássicas', norma: 'proporções de Vignola (módulo = diâmetro na base do fuste)', itens: [
    { id: 'ORD-TOS', nome: 'Toscana', forma: 'ORDEM', ordem: 'toscana', D: 400, razao: 7 },
    { id: 'ORD-DOR', nome: 'Dórica (grega, 20 caneluras)', forma: 'ORDEM', ordem: 'dorica', D: 400, razao: 8 },
    { id: 'ORD-JON', nome: 'Jônica (volutas, 24 caneluras)', forma: 'ORDEM', ordem: 'jonica', D: 400, razao: 9 },
    { id: 'ORD-COR', nome: 'Coríntia (capitel de acanto)', forma: 'ORDEM', ordem: 'corintia', D: 400, razao: 10 },
  ] },
];
export const GRUPOS_PERFIS = [...new Set(FAMILIAS.map((f) => f.grupo))];
export function perfilPorId(id) { for (const f of FAMILIAS) { const p = f.itens.find((x) => x.id === id); if (p) return { ...p, familia: f.id }; } return null; }

// ---------- seções (m) ----------
const m = (v) => v / 1000;
const circulo = (r, n = 32, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
// a seção do perfil: altura (d) no eixo y, largura (bf) no eixo x
export function secaoPerfil(p) {
  if (!p) return null;
  const f = p.forma;
  if (f === 'I') { const d = m(p.d), b = m(p.bf), tw = m(p.tw), tf = m(p.tf), x = b / 2, y = d / 2, w = tw / 2;
    return { ext: [[-x, -y], [x, -y], [x, -y + tf], [w, -y + tf], [w, y - tf], [x, y - tf], [x, y], [-x, y], [-x, y - tf], [-w, y - tf], [-w, -y + tf], [-x, -y + tf]], w: b, h: d }; }
  if (f === 'U') { const d = m(p.d), b = m(p.bf), tw = m(p.tw), tf = m(p.tf), y = d / 2, x0 = -b / 2, x1 = b / 2;
    return { ext: [[x0, -y], [x1, -y], [x1, -y + tf], [x0 + tw, -y + tf], [x0 + tw, y - tf], [x1, y - tf], [x1, y], [x0, y]], w: b, h: d }; }
  if (f === 'UE') { const d = m(p.d), b = m(p.bf), D = m(p.D), t = m(p.t), y = d / 2, x0 = -b / 2, x1 = b / 2;
    return { ext: [[x0, -y], [x1, -y], [x1, -y + D], [x1 - t, -y + D], [x1 - t, -y + t], [x0 + t, -y + t], [x0 + t, y - t], [x1 - t, y - t], [x1 - t, y - D], [x1, y - D], [x1, y], [x0, y]], w: b, h: d }; }
  if (f === 'L') { const b = m(p.b), t = m(p.t), c = b / 2;
    return { ext: [[-c, -c], [c, -c], [c, -c + t], [-c + t, -c + t], [-c + t, c], [-c, c]], w: b, h: b }; }
  if (f === 'TR') { const b = m(p.b), h = m(p.h), t = m(p.t), x = b / 2, y = h / 2;
    return { ext: [[-x, -y], [x, -y], [x, y], [-x, y]], furo: [[-x + t, -y + t], [x - t, -y + t], [x - t, y - t], [-x + t, y - t]], w: b, h }; }
  if (f === 'TC') { const r = m(p.D) / 2, t = m(p.t); return { ext: circulo(r), furo: circulo(r - t), w: 2 * r, h: 2 * r }; }
  if (f === 'RET') { const x = m(p.b) / 2, y = m(p.h) / 2; return { ext: [[-x, -y], [x, -y], [x, y], [-x, y]], w: 2 * x, h: 2 * y }; }
  if (f === 'CIR') { const r = m(p.D) / 2; return { ext: circulo(r), w: 2 * r, h: 2 * r }; }
  if (f === 'LC') { const b = m(p.b), t = m(p.t), c = b / 2; return { ext: [[-c, -c], [c, -c], [c, -c + t], [-c + t, -c + t], [-c + t, c], [-c, c]], w: b, h: b }; }
  if (f === 'TC2') { const b = m(p.b), h = m(p.h), t = m(p.t), x = b / 2, y = h / 2, w = t / 2; return { ext: [[-w, -y], [w, -y], [w, y - t], [x, y - t], [x, y], [-x, y], [-x, y - t], [-w, y - t]], w: b, h }; }
  if (f === 'ORDEM') return { ext: contornoFuste(p, 0.3), w: m(p.D), h: m(p.D), ordem: true };
  return null;
}

// área da seção (m²), para a massa e o volume
export function areaSecao(s) {
  const a = (P) => { let v = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; v += p[0] * q[1] - q[0] * p[1]; } return Math.abs(v) / 2; };
  return s ? a(s.ext) - (s.furo ? a(s.furo) : 0) : 0;
}

// ---------- ordens clássicas ----------
// perfil vertical da coluna inteira [[r, z]] (em módulos D) e caneluras; o fuste afina 1/6 (êntase) no terço de cima
export const ORDENS = {
  toscana: { caneluras: 0, base: [[0.6, 0], [0.6, 0.25], [0.58, 0.26], [0.58, 0.3], [0.55, 0.42], [0.5, 0.5]], capitel: [[0.42, 0], [0.46, 0.05], [0.47, 0.1], [0.5, 0.17], [0.6, 0.25], [0.6, 0.33], [0.62, 0.34], [0.62, 0.5]], hCap: 0.5, abaco: 0.6 },
  dorica: { caneluras: 20, aresta: true, base: [], capitel: [[0.42, 0], [0.43, 0.06], [0.45, 0.1], [0.62, 0.3], [0.65, 0.33], [0.65, 0.5]], hCap: 0.5, abaco: 0.65 },
  jonica: { caneluras: 24, base: [[0.68, 0], [0.68, 0.1], [0.64, 0.12], [0.62, 0.2], [0.55, 0.24], [0.52, 0.3], [0.58, 0.34], [0.56, 0.42], [0.5, 0.5]], capitel: [[0.42, 0], [0.45, 0.06], [0.5, 0.12], [0.52, 0.16], [0.58, 0.2], [0.58, 0.24]], hCap: 0.36, abaco: 0.58, volutas: true },
  corintia: { caneluras: 24, base: [[0.68, 0], [0.68, 0.1], [0.64, 0.12], [0.62, 0.2], [0.55, 0.24], [0.52, 0.3], [0.58, 0.34], [0.56, 0.42], [0.5, 0.5]], capitel: [[0.42, 0], [0.43, 0.15], [0.46, 0.45], [0.5, 0.75], [0.56, 0.95], [0.6, 1.0], [0.72, 1.02], [0.72, 1.17]], hCap: 1.17, abaco: 0.72, acanto: true },
};
// contorno do fuste (planta) na altura relativa t do fuste (0 = base, 1 = topo), com as caneluras
export function contornoFuste(p, t = 0.3) {
  const o = ORDENS[p.ordem], R = m(p.D) / 2, r = R * (t < 1 / 3 ? 1 : 1 - (1 / 6) * ((t - 1 / 3) / (2 / 3)) ** 1.4);
  const k = o.caneluras, n = k ? k * 6 : 48, prof = r * 0.06;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    let rr = r;
    if (k) { const f = ((a / (2 * Math.PI)) * k) % 1; rr = o.aresta ? r - prof * Math.sin(Math.PI * f) : f < 0.78 ? r - prof * Math.sin((Math.PI * f) / 0.78) : r; }
    return [rr * Math.cos(a), rr * Math.sin(a)];
  });
}

// ---------- miniatura (SVG) da seção ----------
export function miniaturaPerfil(p, tam = 64) {
  const s = secaoPerfil(p); if (!s) return '';
  const k = (tam * 0.78) / Math.max(s.w, s.h), c = tam / 2, P = (q) => `${(c + q[0] * k).toFixed(1)},${(c - q[1] * k).toFixed(1)}`;
  const caminho = (pol) => `M${pol.map(P).join('L')}Z`;
  if (p.forma === 'ORDEM') { // de frente: a coluna inteira
    const o = ORDENS[p.ordem], H = p.razao, kk = (tam * 0.9) / H, x = (r) => r * kk, base = o.base.length ? 0.5 : 0, z = (v) => tam * 0.95 - v * kk;
    const lado = [...o.base.map(([r, h]) => [r, h]), [0.5, base], [0.42, H - o.hCap], ...o.capitel.map(([r, h]) => [r, H - o.hCap + h])];
    const pts = [...lado.map(([r, h]) => [c + x(r), z(h)]), ...[...lado].reverse().map(([r, h]) => [c - x(r), z(h)])];
    let svg = `<path d="M${pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join('L')}Z" fill="#e8e4da" stroke="#1b1a1a" stroke-width="0.8"/>`;
    if (o.caneluras) for (let i = -3; i <= 3; i++) svg += `<line x1="${(c + x(i * 0.12)).toFixed(1)}" y1="${z(base + 0.1).toFixed(1)}" x2="${(c + x(i * 0.1)).toFixed(1)}" y2="${z(H - o.hCap - 0.05).toFixed(1)}" stroke="#9a968c" stroke-width="0.5"/>`;
    if (o.volutas) for (const sg of [-1, 1]) svg += `<circle cx="${(c + sg * x(0.55)).toFixed(1)}" cy="${z(H - 0.2).toFixed(1)}" r="${x(0.14).toFixed(1)}" fill="#e8e4da" stroke="#1b1a1a" stroke-width="0.8"/>`;
    return `<svg viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}">${svg}</svg>`;
  }
  return `<svg viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}"><path d="${caminho(s.ext)}${s.furo ? caminho(s.furo) : ''}" fill="#5d6b78" fill-rule="evenodd" stroke="#1b1a1a" stroke-width="0.6"/></svg>`;
}
