// MÉTODOS DE SELEÇÃO (como no ArchiCAD e no AutoCAD): retângulo da esquerda para a direita pega o que fica inteiro
// dentro (janela, linha contínua azul); da direita para a esquerda pega o que toca (cruzada, tracejada verde);
// polígono (laço) pega o que fica dentro. Vale para o modelo e para o desenho da planta: cotas, rótulos, textos,
// linhas de corte, guias e eixos.
import { desenhoCota, resolverCota } from './vistas.js';
import { desenhoAnotacao } from './anotacoes.js';
import { segmentosGuia } from './ferramentasAuxiliares.js';

// segmentos de cada elemento na tela: Map id → [[ax, ay, bx, by]…]
export function segmentosNaTela(app) {
  const r = app.renderer, m = app.modelo, { VP } = r.matrizes(), W = r.W, H = r.H, out = new Map();
  const P = (x, y, z) => { const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; if (w <= 1e-6) return null; return [((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w + 1) / 2 * W, (1 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) / 2 * H]; };
  const add = (id, a, b) => { if (!a || !b) return; let l = out.get(id); if (!l) out.set(id, (l = [])); l.push([a[0], a[1], b[0], b[1]]); };
  const planta = r.modo === 'planta', nv = app.nivelAtualId, z = app.nivelAtual().elevation;
  for (const e of m.elementos) {
    if (!m.visivel(e) || m.travado(e) || e.cls === 'opening') continue;
    if (planta) {
      const doNivel = e.level === nv || e.cls === 'section' || e.cls === 'grid';
      if (!doNivel) continue;
      if (e.cls === 'dim') { const [pa, pb] = resolverCota(m, e), dc = desenhoCota(pa, pb, e.off); if (dc) for (const [p, q] of dc.segs) add(e.id, P(p[0], p[1], z), P(q[0], q[1], z)); continue; }
      if (e.cls === 'anot') { if (e.vista) continue; const da = desenhoAnotacao(m, app.geos, e); for (const [p, q] of da.segs) add(e.id, P(p[0], p[1], z), P(q[0], q[1], z)); for (const t of da.textos) { const L = String(t.txt).length * (t.tam || 0.2) * 0.55, a = t.ang || 0, d = t.alinha === 'direita' ? -1 : t.alinha === 'centro' ? -0.5 : 0; const p0 = [t.p[0] + Math.cos(a) * L * d, t.p[1] + Math.sin(a) * L * d]; add(e.id, P(p0[0], p0[1], z), P(p0[0] + Math.cos(a) * L, p0[1] + Math.sin(a) * L, z)); } continue; }
      if (e.cls === 'section') { if (e.a && e.b) add(e.id, P(e.a[0], e.a[1], z), P(e.b[0], e.b[1], z)); continue; }
      if (e.cls === 'guia') { const [[p, q]] = segmentosGuia(e, false); add(e.id, P(p[0], p[1], z), P(q[0], q[1], z)); continue; }
      if (e.cls === 'grid') { for (const ax of e.eixos || []) add(e.id, P(ax.a[0], ax.a[1], z), P(ax.b[0], ax.b[1], z)); continue; }
      const g = app.geos.get(e.id); if (!g) continue;
      const it = r.itens.get(e.id); if (it?.oculto) continue;
      for (const [p, q] of g.plan || []) add(e.id, P(p[0], p[1], z), P(q[0], q[1], z));
      const C = g.contorno || g.pegada || e.pts; if (C?.length) C.forEach((p, i) => { const q = C[(i + 1) % C.length]; add(e.id, P(p[0], p[1], z), P(q[0], q[1], z)); });
    } else {
      const it = r.itens.get(e.id); if (!it || it.oculto) continue;
      const ed = app.geos.get(e.id)?.solid?.edges; if (!ed?.length) continue;
      const n = ed.length / 6, passo = Math.max(1, Math.floor(n / 300));
      for (let i = 0; i < n; i += passo) { const o = i * 6; add(e.id, P(ed[o], ed[o + 1], ed[o + 2]), P(ed[o + 3], ed[o + 4], ed[o + 5])); }
    }
  }
  return out;
}

const dentroRet = (x, y, R) => x >= R[0] && x <= R[2] && y >= R[1] && y <= R[3];
function cruzaSeg(ax, ay, bx, by, cx, cy, dx, dy) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(d) < 1e-9) return false;
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
export function dentroPoligono2(x, y, P) { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; }

// ids pelo retângulo da tela (x0, y0 → x1, y1): janela se arrastou para a direita, cruzada se para a esquerda
export function selecionarPorRetangulo(segs, x0, y0, x1, y1) {
  const R = [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)], janela = x1 >= x0, ids = [];
  const lados = [[R[0], R[1], R[2], R[1]], [R[2], R[1], R[2], R[3]], [R[2], R[3], R[0], R[3]], [R[0], R[3], R[0], R[1]]];
  for (const [id, L] of segs) {
    if (janela) { if (L.every(([ax, ay, bx, by]) => dentroRet(ax, ay, R) && dentroRet(bx, by, R))) ids.push(id); }
    else if (L.some(([ax, ay, bx, by]) => dentroRet(ax, ay, R) || dentroRet(bx, by, R) || lados.some((s) => cruzaSeg(ax, ay, bx, by, ...s)))) ids.push(id);
  }
  return { ids, janela };
}
export function selecionarPorPoligono(segs, P) {
  const ids = [];
  for (const [id, L] of segs) if (L.every(([ax, ay, bx, by]) => dentroPoligono2(ax, ay, P) && dentroPoligono2(bx, by, P))) ids.push(id);
  return ids;
}
