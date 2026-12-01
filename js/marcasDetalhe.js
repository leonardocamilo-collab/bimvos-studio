// MARCAS DE DETALHE (a "marca de detalhe" do ArchiCAD e a bolha de chamada do Revit): na planta ou no corte de
// onde o detalhe saiu, um retângulo tracejado com os cantos arredondados em volta da área recortada, uma linha
// até uma bolha e, na bolha, o número do detalhe em cima e a prancha onde ele está embaixo. Acompanham o
// detalhe: mudou o recorte, a marca muda; pôs na prancha, a prancha aparece.
// Mesma saída do desenhoAnotacao: { segs: [[a, b]], textos: [{ p, txt, tam, ang, alinha }] }, nas coordenadas da vista
// (planta: x, y do projeto; corte: s, z da linha do corte).

// a prancha onde o detalhe foi posto (número da folha), ou '—'
export function folhaDoDetalhe(modelo, detId) {
  const f = (modelo.doc.sheets || []).find((s) => (s.vistas || []).some((v) => v.tipo === 'detalhe' && v.ref === detId));
  return f ? f.numero || f.nome || '—' : '—';
}

// os detalhes que saem desta vista (com recorte definido)
export function detalhesDaVista(modelo, tipo, ref) {
  return (modelo.doc.detalhes || []).filter((d) => d.fonte?.tipo === tipo && d.fonte.ref === ref && d.caixa && d.marca !== false);
}

const arco = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
function tracejado(pts, traco, vazio) {
  const out = []; let resto = 0, desenhando = true;
  for (let i = 0; i < pts.length - 1; i++) {
    let a = pts[i]; const b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-9) continue;
    const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let t = 0;
    while (t < L - 1e-9) {
      const passo = Math.min(L - t, (desenhando ? traco : vazio) - resto), q = [a[0] + d[0] * passo, a[1] + d[1] * passo];
      if (desenhando) out.push([a, q]);
      t += passo; resto += passo; a = q;
      if (resto >= (desenhando ? traco : vazio) - 1e-9) { resto = 0; desenhando = !desenhando; }
    }
  }
  return out;
}

// r: raio da bolha em metros do desenho (≈ 5 mm de papel a 1:50 com 0,25)
export function desenhoMarca(modelo, det, r = 0.28) {
  const [[x0, y0], [x1, y1]] = det.caixa, w = x1 - x0, h = y1 - y0, rc = Math.min(r * 0.6, w / 4, h / 4);
  // contorno de cantos arredondados
  const P = [
    ...arco([x1 - rc, y0 + rc], rc, -Math.PI / 2, 0, 4), ...arco([x1 - rc, y1 - rc], rc, 0, Math.PI / 2, 4),
    ...arco([x0 + rc, y1 - rc], rc, Math.PI / 2, Math.PI, 4), ...arco([x0 + rc, y0 + rc], rc, Math.PI, Math.PI * 1.5, 4),
  ]; P.push(P[0]);
  const segs = tracejado(P, r * 0.7, r * 0.3);
  // bolha: acima e à direita do canto superior direito (ou onde a marca pedir)
  const lado = det.marcaLado || 'nordeste', dx = lado.includes('oeste') ? -1 : 1, dy = lado.includes('sul') ? -1 : 1;
  const canto = [dx > 0 ? x1 : x0, dy > 0 ? y1 : y0], c = det.marcaPos || [canto[0] + dx * r * 2.2, canto[1] + dy * r * 2.2];
  const ang = Math.atan2(c[1] - canto[1], c[0] - canto[0]), borda = [c[0] - r * Math.cos(ang), c[1] - r * Math.sin(ang)];
  const inicio = [canto[0] - dx * rc * 0.3, canto[1] - dy * rc * 0.3];
  segs.push([inicio, borda]);
  const circ = arco(c, r, 0, Math.PI * 2, 28);
  for (let i = 0; i < circ.length - 1; i++) segs.push([circ[i], circ[i + 1]]);
  segs.push([[c[0] - r, c[1]], [c[0] + r, c[1]]]);
  const tam = r * 0.5;
  const textos = [
    { p: [c[0], c[1] + r * 0.14], txt: det.numero || 'D', tam, ang: 0, alinha: 'centro' },
    { p: [c[0], c[1] - r * 0.2 - tam * 0.85], txt: folhaDoDetalhe(modelo, det.id), tam: tam * 0.85, ang: 0, alinha: 'centro' },
  ];
  return { segs, textos, centro: c, r, caixa: det.caixa };
}

export function marcasDaVista(modelo, tipo, ref, r) {
  return detalhesDaVista(modelo, tipo, ref).map((d) => ({ det: d, ...desenhoMarca(modelo, d, r) }));
}

// a marca debaixo de um ponto (na bolha ou na borda do recorte), para o duplo clique abrir o detalhe
export function marcaNoPonto(marcas, p, tol = 0.15) {
  for (const m of marcas) {
    if (Math.hypot(p[0] - m.centro[0], p[1] - m.centro[1]) <= m.r * 1.15) return m.det;
    const [[x0, y0], [x1, y1]] = m.caixa, dentro = p[0] > x0 - tol && p[0] < x1 + tol && p[1] > y0 - tol && p[1] < y1 + tol;
    const longe = p[0] > x0 + tol && p[0] < x1 - tol && p[1] > y0 + tol && p[1] < y1 - tol;
    if (dentro && !longe) return m.det;
  }
  return null;
}
