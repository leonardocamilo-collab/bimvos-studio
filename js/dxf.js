// EXPORTAÇÃO DXF da planta (AutoCAD R12, ASCII). É o DXF que todo CAD lê (AutoCAD, BricsCAD, DraftSight,
// QCAD, LibreCAD, ArchiCAD, Revit). Unidade: metro, com $INSUNITS = 6. Cada elemento vai para uma camada (layer)
// que junta a classe e a camada do modelo, como as camadas do ArchiCAD, com cor ACI e tipo de linha.
// O DWG nativo fica no roadmap (precisa do SDK da ODA, que é licenciado).
import { caminho } from './geom.js';
import { pontoRotulo } from './ambientes.js';
import { desenhoGrelha } from './grelha.js';

// cor ACI (índice AutoCAD) por classe e tipo de linha
const ESTILO = {
  wall: [7, 'CONTINUOUS', 'A-PAREDE'], column: [1, 'CONTINUOUS', 'S-PILAR'], beam: [1, 'TRACEJADA', 'S-VIGA'],
  slab: [8, 'CONTINUOUS', 'A-LAJE'], esquadria: [4, 'CONTINUOUS', 'A-ESQUADRIA'], object: [6, 'CONTINUOUS', 'I-MOBILIARIO'],
  zone: [3, 'CONTINUOUS', 'A-AMBIENTE'], sweep: [5, 'CONTINUOUS', 'A-PERFIL'], mass: [8, 'TRACEJADA', 'A-MASSA'],
  terrain: [32, 'CONTINUOUS', 'C-TOPOGRAFIA'], pad: [32, 'CONTINUOUS', 'C-PLATAFORMA'], subdiv: [32, 'TRACEJADA', 'C-SUBDIVISAO'],
  lote: [1, 'TRACOPONTO', 'C-LOTE'], grid: [1, 'TRACOPONTO', 'S-EIXO'], stair: [7, 'CONTINUOUS', 'A-ESCADA'], railing: [7, 'CONTINUOUS', 'A-GUARDACORPO'],
};
const TIPOS_LINHA = [
  ['CONTINUOUS', 'Solida', []],
  ['TRACEJADA', '__ __ __', [0.5, -0.25]],
  ['TRACOPONTO', '__ . __ .', [1.0, -0.25, 0, -0.25]],
];

const limpar = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_\-]/g, '_').toUpperCase().slice(0, 31);
const num = (v) => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(5));

export function dxfPlanta(modelo, geos, nivelId) {
  const nivel = modelo.doc.levels.find((l) => l.id === nivelId) || modelo.doc.levels[0];
  const els = modelo.elementos.filter((e) => e.level === nivel.id && e.cls !== 'opening' && modelo.visivel(e));
  const ents = [], camadas = new Map();
  const camada = (cls, e) => {
    const [cor, tl, base] = ESTILO[cls] || [7, 'CONTINUOUS', 'A-' + limpar(cls)];
    const sub = e?.layer ? limpar((modelo.doc.layers || []).find((l) => l.id === e.layer)?.name || e.layer) : '';
    const nome = limpar(sub && !base.endsWith(sub) ? `${base}-${sub}` : base);
    const corRepr = e?.repr?.linhaCorte || e?.repr?.linhaVista;
    if (!camadas.has(nome)) camadas.set(nome, [corRepr ? aciDeHex(corRepr) : cor, e?.repr?.tracejado === 'tracejada' ? 'TRACEJADA' : e?.repr?.tracejado === 'traco-ponto' ? 'TRACOPONTO' : tl]);
    return nome;
  };
  const poli = (L, pts, fechada = true) => { if (!pts || pts.length < 2) return; ents.push(`0\nPOLYLINE\n8\n${L}\n66\n1\n70\n${fechada ? 1 : 0}\n10\n0\n20\n0\n30\n0`); for (const p of pts) ents.push(`0\nVERTEX\n8\n${L}\n10\n${num(p[0])}\n20\n${num(p[1])}\n30\n0`); ents.push(`0\nSEQEND\n8\n${L}`); };
  const linha = (L, a, b) => ents.push(`0\nLINE\n8\n${L}\n10\n${num(a[0])}\n20\n${num(a[1])}\n30\n0\n11\n${num(b[0])}\n21\n${num(b[1])}\n31\n0`);
  const texto = (L, p, alt, t) => ents.push(`0\nTEXT\n8\n${L}\n10\n${num(p[0])}\n20\n${num(p[1])}\n30\n0\n40\n${alt}\n1\n${String(t).replace(/\n/g, ' ')}`);
  for (const e of els) {
    const g = geos.get(e.id);
    if (e.cls === 'wall' && g) {
      const L = camada('wall', e); poli(L, g.contorno);
      const Le = camada('esquadria', e); for (const [a, b] of g.plan || []) linha(Le, a, b);
      const t = modelo.tipoParede(e.type).thickness, cm = caminho(e);
      for (const a of g.aberturas || []) for (const s of [a.s0, a.s1]) { const P = cm.P(s), T = cm.T(s); linha(Le, [P[0] - T[1] * t / 2, P[1] + T[0] * t / 2], [P[0] + T[1] * t / 2, P[1] - T[0] * t / 2]); }
    } else if ((e.cls === 'column' || e.cls === 'beam') && g?.contorno) poli(camada(e.cls, e), g.contorno);
    else if (e.cls === 'zone') {
      const L = camada('zone', e); poli(L, e.pts);
      const p = pontoRotulo(e.pts); texto(L, p, 0.2, `${e.number || ''} ${e.name || ''}`.trim());
    } else if (['slab', 'mass', 'lote', 'pad', 'subdiv'].includes(e.cls) && e.pts) { poli(camada(e.cls, e), e.pts); if (e.cls !== 'lote' && g?.plan) for (const [a, b] of g.plan) linha(camada(e.cls, e), a, b); }
    else if (g?.plan) { const L = camada(e.cls, e); for (const [a, b] of g.plan) linha(L, a, b); }
  }
  for (const gr of modelo.elementos.filter((x) => x.cls === 'grid' && modelo.visivel(x))) {
    const dg = desenhoGrelha(gr), L = camada('grid', gr);
    for (const [a, b] of dg.tracos) linha(L, a, b);
    for (const t of dg.textos) texto(L, t.p, 0.3, t.txt);
  }
  const ltypes = TIPOS_LINHA.map(([n, d, pad]) => `0\nLTYPE\n2\n${n}\n70\n0\n3\n${d}\n72\n65\n73\n${pad.length}\n40\n${num(pad.reduce((s, v) => s + Math.abs(v), 0))}${pad.map((v) => `\n49\n${v}`).join('')}`).join('\n');
  const layers = [...camadas].map(([n, [cor, tl]]) => `0\nLAYER\n2\n${n}\n70\n0\n62\n${cor}\n6\n${tl}`).join('\n');
  const txt = [
    '0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n6\n9\n$LTSCALE\n40\n1\n0\nENDSEC',
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLTYPE\n70\n${TIPOS_LINHA.length}\n${ltypes}\n0\nENDTAB\n0\nTABLE\n2\nLAYER\n70\n${camadas.size + 1}\n0\nLAYER\n2\n0\n70\n0\n62\n7\n6\nCONTINUOUS\n${layers}\n0\nENDTAB\n0\nENDSEC`,
    `0\nSECTION\n2\nENTITIES\n${ents.join('\n')}\n0\nENDSEC`,
    '0\nEOF\n',
  ].join('\n');
  return { texto: txt, entidades: ents.filter((s) => /^0\n(LINE|POLYLINE|TEXT)/.test(s)).length, camadas: [...camadas.keys()], nivel: nivel.name };
}

// cor hexadecimal → índice ACI mais próximo (paleta básica 1–9 e cinzas)
const ACI = { 1: [255, 0, 0], 2: [255, 255, 0], 3: [0, 255, 0], 4: [0, 255, 255], 5: [0, 0, 255], 6: [255, 0, 255], 7: [0, 0, 0], 8: [128, 128, 128], 9: [192, 192, 192], 30: [255, 127, 0], 32: [165, 82, 0] };
export function aciDeHex(h) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h || ''); if (!m) return 7;
  const c = [1, 2, 3].map((i) => parseInt(m[i], 16));
  let best = 7, d = Infinity;
  for (const [k, v] of Object.entries(ACI)) { const dd = v.reduce((s, x, i) => s + (x - c[i]) ** 2, 0); if (dd < d) { d = dd; best = +k; } }
  return best;
}
