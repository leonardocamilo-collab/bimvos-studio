// EDITAR A PAREDE POR DENTRO (como entrar num grupo no SketchUp e usar o Empurrar/Puxar nas faces):
//  - face lateral, num retângulo desenhado nela: puxa para fora = saliência (pilastra, moldura, peitoril, friso);
//    empurra para dentro = nicho (rebaixo, prateleira embutida, quadro de luz)
//  - face lateral inteira: engrossa ou afina aquele lado (reboco, revestimento, painel)
//  - topo: altura · pontas: comprimento · bordas de um relevo: o tamanho dele
// Tudo continua paramétrico: o relevo é { id, lado: 'esq'|'dir', s0, s1, z0, z1, d } no sistema da parede
// (s ao longo do eixo a→b, z sobre o nível), e a geometria (geom.js) refaz a malha, a planta e o corte.
import { v2 } from './math.js';

const r4 = (v) => Math.round(v * 1e4) / 1e4;

export function quadroParede(modelo, w) {
  const u = v2.norm(v2.sub(w.b, w.a)), N = v2.perp(u), z0 = modelo.nivel(w.level).elevation;
  return { u, N, z0, a: w.a, L: v2.dist(w.a, w.b), H: modelo.alturaParede(w), t: modelo.tipoParede(w.type).thickness,
    local: (p) => { const q = v2.sub([p[0], p[1]], w.a); return { s: v2.dot(q, u), v: v2.dot(q, N), z: p[2] - z0 }; },
    mundo: (s, v, z) => { const p = v2.add(w.a, v2.add(v2.mul(u, s), v2.mul(N, v))); return [p[0], p[1], z0 + z]; } };
}

// o que está sob o cursor: classifica o ponto e a normal da face atingida
export function classificarFace(modelo, w, p, n) {
  if (Math.abs(w.bulge || 0) > 1e-6) return { tipo: Math.abs(n[2]) > 0.9 && n[2] > 0 ? 'topo' : 'curva' };
  const Q = quadroParede(modelo, w), { s, v, z } = Q.local(p), nu = n[0] * Q.u[0] + n[1] * Q.u[1], nN = n[0] * Q.N[0] + n[1] * Q.N[1], tol = 0.02;
  const lado = v >= 0 ? 'esq' : 'dir', rels = (w.relevos || []).filter((r) => r.lado === lado);
  const dentro = (r) => s >= r.s0 - tol && s <= r.s1 + tol && z >= r.z0 - tol && z <= r.z1 + tol;
  if (Math.abs(nN) > 0.9) { // face lateral (a da parede ou a da frente de um relevo)
    const ld = nN > 0 ? 'esq' : 'dir', r = [...(w.relevos || [])].reverse().find((x) => x.lado === ld && s >= x.s0 && s <= x.s1 && z >= x.z0 && z <= x.z1);
    return { tipo: 'lado', lado: ld, s, z, relevo: r?.id || null };
  }
  if (Math.abs(nu) > 0.9) {
    const r = [...rels].reverse().find((x) => dentro(x) && Math.abs(x.d) > 1e-4 && (Math.abs(s - x.s0) < tol || Math.abs(s - x.s1) < tol) && Math.abs(v) > Q.t / 2 - Math.max(0, -x.d) - tol);
    if (r && Math.abs(v) > Q.t / 2 + 1e-3 || r && r.d < 0) return { tipo: 'borda', relevo: r.id, borda: Math.abs(s - r.s0) < Math.abs(s - r.s1) ? 's0' : 's1', s, z };
    if (s < tol) return { tipo: 'ponta', ponta: 'a' };
    if (s > Q.L - tol) return { tipo: 'ponta', ponta: 'b' };
  }
  if (Math.abs(n[2]) > 0.9) {
    const r = [...rels].reverse().find((x) => dentro(x) && Math.abs(x.d) > 1e-4 && (Math.abs(z - x.z0) < tol || Math.abs(z - x.z1) < tol));
    if (r && z < Q.H - tol) return { tipo: 'borda', relevo: r.id, borda: Math.abs(z - r.z0) < Math.abs(z - r.z1) ? 'z0' : 'z1', s, z };
    if (n[2] > 0 && z > Q.H - tol) return { tipo: 'topo' };
    if (r) return { tipo: 'borda', relevo: r.id, borda: Math.abs(z - r.z0) < Math.abs(z - r.z1) ? 'z0' : 'z1', s, z };
  }
  return { tipo: 'nada' };
}

// direção do Empurrar/Puxar (no mundo) para o alvo: positivo = para fora da face
export function direcaoAlvo(modelo, w, alvo) {
  const Q = quadroParede(modelo, w), U = [Q.u[0], Q.u[1], 0], N = [Q.N[0], Q.N[1], 0], neg = (x) => x.map((v) => -v);
  if (alvo.tipo === 'lado') return alvo.lado === 'esq' ? N : neg(N);
  if (alvo.tipo === 'topo') return [0, 0, 1];
  if (alvo.tipo === 'ponta') return alvo.ponta === 'b' ? U : neg(U);
  if (alvo.tipo === 'borda') return { s0: neg(U), s1: U, z0: [0, 0, -1], z1: [0, 0, 1] }[alvo.borda];
  return null;
}

// aplica o Empurrar/Puxar de 'quanto' metros no documento (d). Devolve um texto para o aviso.
export function empurrarFace(modelo, d, wid, alvo, quanto) {
  const w = d.elements[wid], Q = quadroParede(modelo, w), q = r4(quanto);
  if (Math.abs(q) < 1e-4) return null;
  w.relevos ||= [];
  if (alvo.tipo === 'topo') { w.height = Math.max(0.1, r4(Q.H + q)); return `Altura ${w.height.toFixed(2)} m`; }
  if (alvo.tipo === 'ponta') {
    if (Q.L + q < 0.05) return null;
    if (alvo.ponta === 'b') w.b = [r4(w.b[0] + Q.u[0] * q), r4(w.b[1] + Q.u[1] * q)];
    else { // a ponta a anda para trás: o que é medido a partir dela (vãos e relevos) acompanha
      w.a = [r4(w.a[0] - Q.u[0] * q), r4(w.a[1] - Q.u[1] * q)];
      for (const r of w.relevos) { r.s0 = r4(r.s0 + q); r.s1 = r4(r.s1 + q); }
      for (const o of Object.values(d.elements)) if (o.cls === 'opening' && o.wall === wid) o.s = r4(o.s + q);
    }
    return `Comprimento ${(Q.L + q).toFixed(2)} m`;
  }
  if (alvo.tipo === 'lado') {
    let r = w.relevos.find((x) => x.id === alvo.relevo);
    if (!r) { r = { id: novoIdRelevo(w), lado: alvo.lado, s0: 0, s1: r4(Q.L), z0: 0, z1: r4(Q.H), d: 0, inteira: true }; w.relevos.push(r); }
    r.d = Math.max(-(Q.t - 0.01), r4(r.d + q));
    if (r.inteira && Math.abs(r.d) < 1e-4) w.relevos = w.relevos.filter((x) => x !== r);
    return r.d > 0 ? `Saliência de ${(r.d * 100).toFixed(1)} cm` : r.d < 0 ? `Nicho de ${(-r.d * 100).toFixed(1)} cm` : 'Face de volta ao plano';
  }
  if (alvo.tipo === 'borda') {
    const r = w.relevos.find((x) => x.id === alvo.relevo); if (!r) return null;
    if (alvo.borda === 's0') r.s0 = Math.max(0, Math.min(r.s1 - 0.01, r4(r.s0 - q)));
    if (alvo.borda === 's1') r.s1 = Math.min(Q.L, Math.max(r.s0 + 0.01, r4(r.s1 + q)));
    if (alvo.borda === 'z0') r.z0 = Math.max(0, Math.min(r.z1 - 0.01, r4(r.z0 - q)));
    if (alvo.borda === 'z1') r.z1 = Math.min(Q.H, Math.max(r.z0 + 0.01, r4(r.z1 + q)));
    return `Relevo ${((r.s1 - r.s0) * 100).toFixed(0)} × ${((r.z1 - r.z0) * 100).toFixed(0)} cm`;
  }
  return null;
}

export function novoIdRelevo(w) { let k = (w.relevos || []).length + 1; while ((w.relevos || []).some((r) => r.id === `R${k}`)) k++; return `R${k}`; }

// retângulo desenhado na face (ainda plano, d = 0): é o que o Empurrar/Puxar vai pegar depois
export function retanguloNaFace(modelo, d, wid, lado, s0, z0, s1, z1) {
  const w = d.elements[wid], Q = quadroParede(modelo, w);
  const a = Math.max(0, Math.min(s0, s1)), b = Math.min(Q.L, Math.max(s0, s1)), c = Math.max(0, Math.min(z0, z1)), e = Math.min(Q.H, Math.max(z0, z1));
  if (b - a < 0.01 || e - c < 0.01) return null;
  w.relevos ||= [];
  const id = novoIdRelevo(w);
  w.relevos.push({ id, lado, s0: r4(a), s1: r4(b), z0: r4(c), z1: r4(e), d: 0 });
  return id;
}

// os quatro cantos (no mundo) de uma face deslocada, para a prévia
export function cantosRelevo(modelo, w, r, d = r.d) {
  const Q = quadroParede(modelo, w), v = (r.lado === 'dir' ? -1 : 1) * (Q.t / 2 + d + 0.003);
  return [Q.mundo(r.s0, v, r.z0), Q.mundo(r.s1, v, r.z0), Q.mundo(r.s1, v, r.z1), Q.mundo(r.s0, v, r.z1)];
}

// ---------- chanfro das quinas das pontas ----------
// a quina mais perto do ponto (no sistema da parede): ponta a/b × lado esq/dir
export function quinaMaisPerto(modelo, w, p) {
  const Q = quadroParede(modelo, w), l = Q.local(p);
  let melhor = null;
  for (const [ponta, s] of [['a', 0], ['b', Q.L]]) for (const [lado, v] of [['esq', Q.t / 2], ['dir', -Q.t / 2]]) {
    const d = Math.hypot(l.s - s, l.v - v);
    if (!melhor || d < melhor.d) melhor = { ponta, lado, d, s, v };
  }
  return melhor;
}
// cria, muda ou (c ≤ 0) tira o chanfro de uma quina
export function chanfrar(modelo, d, wid, ponta, lado, c) {
  const w = d.elements[wid], Q = quadroParede(modelo, w);
  w.chanfros = (w.chanfros || []).filter((x) => !(x.ponta === ponta && x.lado === lado));
  const cc = r4(Math.min(c, Q.t * 0.95, Q.L / 3));
  if (cc > 0.004) w.chanfros.push({ ponta, lado, c: cc });
  if (!w.chanfros.length) delete w.chanfros;
  return cc > 0.004 ? cc : 0;
}
