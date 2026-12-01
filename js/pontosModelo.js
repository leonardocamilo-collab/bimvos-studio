// pontos do modelo pelo nome ("PAR-0001:a"), sem depender da geometria (os nós paramétricos usam)
import { v2 } from './math.js';

// pontos de controle do modelo que um nó Ponto pode seguir ("PAR-0001:a"): pontas e meio de paredes e vigas,
// centro de pilares e objetos, vértices de lajes, formas, coberturas e platôs (v0, v1…)
export function pontoDoModelo(modelo, liga) {
  if (!liga) return null;
  const [id, k] = String(liga).split(':'), e = modelo.el(id); if (!e) return null;
  let q = null;
  if ((e.cls === 'wall' || e.cls === 'beam' || e.cls === 'curtain') && (k === 'a' || k === 'b')) q = e[k];
  else if ((e.cls === 'wall' || e.cls === 'beam' || e.cls === 'curtain') && k === 'm') { const m = v2.lerp(e.a, e.b, 0.5), h = e.cls === 'wall' ? e.bulge || 0 : 0, L = v2.dist(e.a, e.b); q = Math.abs(h) > 1e-4 && L > 1e-6 ? v2.add(m, v2.mul(v2.perp(v2.norm(v2.sub(e.b, e.a))), h)) : m; } // meio do arco: m + n·flecha
  else if ((e.cls === 'column' || e.cls === 'object') && k === 'p') q = e.p;
  else if (e.pts && /^v\d+$/.test(k || '')) q = e.pts[+k.slice(1)];
  return q ? [q[0], q[1]] : null;
}
