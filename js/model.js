// Modelo BIM do BIMVOS Studio: um documento JSON com níveis, tipos e elementos.
// Tudo é paramétrico: a geometria é sempre refeita a partir destes dados.
//
// Elementos (doc.elements[id]):
//   parede   { id, cls:'wall', level, type, a:[x,y], b:[x,y], bulge (flecha, m; + à esquerda de a→b), height|null, name }
//   laje     { id, cls:'slab', level, type, pts:[[x,y]...], offset (m, topo em relação ao nível) }
//   abertura { id, cls:'opening', wall, type, s (m ao longo da parede, centro), flip, hand }
// Medidas em metros; x para leste, y para norte, z para cima.

export const CLASSES = {
  wall: { nome: 'Parede', ifc: 'IfcWall' },
  slab: { nome: 'Laje', ifc: 'IfcSlab' },
  opening: { nome: 'Abertura', ifc: 'IfcDoor / IfcWindow' },
};

export function novoDocumento() {
  return {
    format: 'bimvos-studio', version: 1,
    name: 'Projeto sem título',
    author: '',
    levels: [
      { id: 'N0', name: 'Térreo', elevation: 0, height: 2.8 },
      { id: 'N1', name: 'Pavimento 1', elevation: 3.0, height: 2.8 },
      { id: 'N2', name: 'Cobertura', elevation: 6.0, height: 2.8 },
    ],
    wallTypes: [
      { id: 'ALV-14', name: 'Alvenaria 14 cm', thickness: 0.14, color: '#f2f0eb', layers: [['Reboco', 0.02], ['Bloco cerâmico 9', 0.10], ['Reboco', 0.02]] },
      { id: 'ALV-19', name: 'Alvenaria 19 cm (externa)', thickness: 0.19, color: '#ece9e2', layers: [['Reboco', 0.025], ['Bloco cerâmico 14', 0.14], ['Reboco', 0.025]] },
      { id: 'DRY-10', name: 'Drywall 10 cm', thickness: 0.10, color: '#f7f7f5', layers: [['Gesso', 0.0125], ['Montante 75', 0.075], ['Gesso', 0.0125]] },
      { id: 'CON-20', name: 'Concreto 20 cm', thickness: 0.20, color: '#cfcfcb', layers: [['Concreto', 0.20]] },
    ],
    slabTypes: [
      { id: 'LJ-12', name: 'Laje maciça 12 cm', thickness: 0.12, color: '#dcdad4' },
      { id: 'LJ-20', name: 'Laje nervurada 20 cm', thickness: 0.20, color: '#d6d4ce' },
      { id: 'PS-05', name: 'Piso sobre terreno 5 cm', thickness: 0.05, color: '#e4e1da' },
    ],
    openingTypes: [
      { id: 'P-70', kind: 'door', name: 'Porta 70 × 210', width: 0.70, height: 2.10, sill: 0 },
      { id: 'P-80', kind: 'door', name: 'Porta 80 × 210', width: 0.80, height: 2.10, sill: 0 },
      { id: 'P-90', kind: 'door', name: 'Porta 90 × 210 (PNE)', width: 0.90, height: 2.10, sill: 0 },
      { id: 'J-60', kind: 'window', name: 'Janela basculante 60 × 60', width: 0.60, height: 0.60, sill: 1.50 },
      { id: 'J-120', kind: 'window', name: 'Janela de correr 120 × 120', width: 1.20, height: 1.20, sill: 1.00 },
      { id: 'J-200', kind: 'window', name: 'Janela de correr 200 × 120', width: 2.00, height: 1.20, sill: 1.00 },
      { id: 'PJ-240', kind: 'window', name: 'Porta-janela 240 × 220', width: 2.40, height: 2.20, sill: 0 },
    ],
    elements: {},
    seq: 1,
  };
}

export class Modelo {
  constructor(doc) {
    this.doc = doc || novoDocumento();
    this.desfazer = [];
    this.refazer = [];
    this.ouvintes = new Set();
    this.versao = 0;
  }

  ouvir(f) { this.ouvintes.add(f); return () => this.ouvintes.delete(f); }
  avisar(o = {}) { this.versao++; this.ouvintes.forEach((f) => f(o)); }

  // Toda mudança passa por aqui: um passo de desfazer por operação.
  operar(nome, fn) {
    const antes = JSON.stringify(this.doc);
    let r;
    try { r = fn(this.doc); } catch (e) { this.doc = JSON.parse(antes); throw e; }
    if (JSON.stringify(this.doc) !== antes) {
      this.desfazer.push({ nome, json: antes });
      if (this.desfazer.length > 200) this.desfazer.shift();
      this.refazer = [];
      this.avisar({ nome });
    }
    return r;
  }

  undo() {
    const p = this.desfazer.pop();
    if (!p) return null;
    this.refazer.push({ nome: p.nome, json: JSON.stringify(this.doc) });
    this.doc = JSON.parse(p.json);
    this.avisar({ nome: 'Desfazer ' + p.nome, desfazer: true });
    return p.nome;
  }

  redo() {
    const p = this.refazer.pop();
    if (!p) return null;
    this.desfazer.push({ nome: p.nome, json: JSON.stringify(this.doc) });
    this.doc = JSON.parse(p.json);
    this.avisar({ nome: 'Refazer ' + p.nome });
    return p.nome;
  }

  substituir(doc) {
    this.doc = doc;
    this.desfazer = [];
    this.refazer = [];
    this.avisar({ nome: 'Abrir', tudo: true });
  }

  // ---------- consultas ----------
  get elementos() { return Object.values(this.doc.elements); }
  el(id) { return this.doc.elements[id]; }
  nivel(id) { return this.doc.levels.find((l) => l.id === id) || this.doc.levels[0]; }
  tipoParede(id) { return this.doc.wallTypes.find((t) => t.id === id) || this.doc.wallTypes[0]; }
  tipoLaje(id) { return this.doc.slabTypes.find((t) => t.id === id) || this.doc.slabTypes[0]; }
  tipoAbertura(id) { return this.doc.openingTypes.find((t) => t.id === id) || this.doc.openingTypes[0]; }
  paredes(nivel) { return this.elementos.filter((e) => e.cls === 'wall' && (!nivel || e.level === nivel)); }
  aberturasDe(wid) { return this.elementos.filter((e) => e.cls === 'opening' && e.wall === wid); }
  niveisOrdenados() { return [...this.doc.levels].sort((a, b) => a.elevation - b.elevation); }

  alturaParede(w) {
    if (w.height != null) return w.height;
    // até o próximo nível (menos a laje), ou a altura do nível
    const ns = this.niveisOrdenados();
    const i = ns.findIndex((l) => l.id === w.level);
    const n = ns[i];
    if (!ns[i + 1]) return n.height;
    // vai até o nível de cima; se houver laje lá por cima da parede, para embaixo dela
    let topo = ns[i + 1].elevation;
    const meio = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    for (const s of this.elementos) {
      if (s.cls !== 'slab' || s.level !== ns[i + 1].id || !(dentroPoligono(meio, s.pts) || pertoContorno(meio, s.pts, 0.3))) continue;
      topo = Math.min(topo, ns[i + 1].elevation + (s.offset || 0) - this.tipoLaje(s.type).thickness);
    }
    return Math.max(0.1, topo - n.elevation);
  }

  novoId(prefixo) {
    const d = this.doc;
    const id = `${prefixo}-${String(d.seq++).padStart(4, '0')}`;
    return id;
  }

  // ---------- comandos (chamados dentro de operar) ----------
  criarParede(d, a, b, props = {}) {
    const id = this.novoId('PAR');
    d.elements[id] = { id, cls: 'wall', level: props.level || d.levels[0].id, type: props.type || d.wallTypes[0].id,
      a: [r4(a[0]), r4(a[1])], b: [r4(b[0]), r4(b[1])], bulge: props.bulge || 0, height: props.height ?? null, name: '' };
    return id;
  }

  criarLaje(d, pts, props = {}) {
    const id = this.novoId('LAJ');
    d.elements[id] = { id, cls: 'slab', level: props.level || d.levels[0].id, type: props.type || d.slabTypes[0].id,
      pts: pts.map((p) => [r4(p[0]), r4(p[1])]), offset: props.offset ?? 0, name: '' };
    return id;
  }

  criarAbertura(d, wall, type, s, props = {}) {
    const id = this.novoId(this.tipoAbertura(type).kind === 'door' ? 'POR' : 'JAN');
    d.elements[id] = { id, cls: 'opening', wall, type, s: r4(s), flip: !!props.flip, hand: props.hand || 'esquerda',
      width: null, height: null, sill: null, name: '' };
    return id;
  }

  remover(d, ids) {
    const fora = new Set(ids);
    // apagar uma parede leva as aberturas dela
    Object.values(d.elements).forEach((e) => { if (e.cls === 'opening' && fora.has(e.wall)) fora.add(e.id); });
    fora.forEach((id) => delete d.elements[id]);
    return [...fora];
  }

  // Medidas efetivas da abertura (as próprias ou as do tipo)
  medidasAbertura(o) {
    const t = this.tipoAbertura(o.type);
    return { kind: t.kind, width: o.width ?? t.width, height: o.height ?? t.height, sill: o.sill ?? t.sill, nome: t.name };
  }
}

export const r4 = (v) => Math.round(v * 10000) / 10000;

export function pertoContorno(p, pts, tol) {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ab = [b[0] - a[0], b[1] - a[1]], l2 = ab[0] * ab[0] + ab[1] * ab[1] || 1e-12;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / l2));
    if (Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t) < tol) return true;
  }
  return false;
}

export function dentroPoligono(p, pts) {
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) dentro = !dentro;
  }
  return dentro;
}
