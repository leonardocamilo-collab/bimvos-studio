// FACES (como no SketchUp): o clique acha o triângulo, e a face é o conjunto de triângulos coplanares ligados a ele.
// Serve para selecionar a face (pontilhado azul), mostrar a face sob o cursor no Empurrar/Puxar e medir a área.
const K = (x, y, z) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;

export function faceNoPonto(malha, hit) {
  const P = malha?.pos; if (!P || !hit || hit.i == null) return null;
  const n = hit.n, d0 = n[0] * P[hit.i] + n[1] * P[hit.i + 1] + n[2] * P[hit.i + 2];
  // triângulos no mesmo plano, com a mesma normal
  const cand = [];
  for (let i = 0; i < P.length; i += 9) {
    const e1 = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], e2 = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]];
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], L = Math.hypot(...c);
    if (L < 1e-12) continue;
    if ((c[0] * n[0] + c[1] * n[1] + c[2] * n[2]) / L < 0.999) continue;
    if (Math.abs(n[0] * P[i] + n[1] * P[i + 1] + n[2] * P[i + 2] - d0) > 2e-3) continue;
    cand.push({ i, area: L / 2, k: [K(P[i], P[i + 1], P[i + 2]), K(P[i + 3], P[i + 4], P[i + 5]), K(P[i + 6], P[i + 7], P[i + 8])] });
  }
  // só os ligados ao triângulo clicado (duas faces separadas no mesmo plano continuam separadas)
  const porV = new Map(); cand.forEach((t, j) => t.k.forEach((k) => { let l = porV.get(k); if (!l) porV.set(k, (l = [])); l.push(j); }));
  const ini = cand.findIndex((t) => t.i === hit.i); if (ini < 0) return null;
  const vis = new Set([ini]), fila = [ini];
  while (fila.length) { const j = fila.pop(); for (const k of cand[j].k) for (const o of porV.get(k)) if (!vis.has(o)) { vis.add(o); fila.push(o); } }
  const tris = [], cont = new Map(); let area = 0;
  for (const j of vis) {
    const t = cand[j], i = t.i; area += t.area;
    for (let q = 0; q < 9; q++) tris.push(P[i + q]);
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, ka = t.k[a], kb = t.k[b], ch = ka < kb ? ka + '|' + kb : kb + '|' + ka; const v = cont.get(ch); if (v) v.n++; else cont.set(ch, { n: 1, p: [P[i + a * 3], P[i + a * 3 + 1], P[i + a * 3 + 2]], q: [P[i + b * 3], P[i + b * 3 + 1], P[i + b * 3 + 2]] }); }
  }
  // borda = arestas usadas por um triângulo só
  const bordas = [...cont.values()].filter((v) => v.n === 1).map((v) => [v.p, v.q]);
  return { tris: new Float32Array(tris), n: [...n], p: hit.p, area, bordas, chave: `${Math.round(d0 * 1e3)}|${n.map((v) => Math.round(v * 100)).join(',')}` };
}

// orientação da face, para o painel
export function orientacao(n, norte = 0) {
  if (n[2] > 0.9) return 'Topo (horizontal, para cima)';
  if (n[2] < -0.9) return 'Base (horizontal, para baixo)';
  const az = ((Math.atan2(n[0], n[1]) * 180) / Math.PI - norte + 360) % 360;
  const r = ['Norte', 'Nordeste', 'Leste', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste'][Math.round(az / 45) % 8];
  return `${r} (${Math.round(az)}°)${Math.abs(n[2]) > 0.05 ? ` · inclinada ${Math.round((Math.asin(Math.abs(n[2])) * 180) / Math.PI)}°` : ''}`;
}
