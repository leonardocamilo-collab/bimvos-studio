// Exportação IFC4 (texto STEP), escrita à mão: paredes com camadas de material, vãos,
// portas e janelas, lajes, pavimentos, propriedades e quantidades.

const B64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';

// GUID do IFC (22 caracteres) a partir de um texto: estável para o mesmo elemento
export function guidDe(texto) {
  let h1 = 0x811c9dc5, h2 = 0x01000193, h3 = 0x9e3779b9, h4 = 0x85ebca6b;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822507); h3 = Math.imul(h3 ^ c, 3266489909); h4 = Math.imul(h4 ^ c, 374761393);
  }
  let n = 0n;
  for (const h of [h1, h2, h3, h4]) n = (n << 32n) | BigInt(h >>> 0);
  let s = '';
  for (let i = 0; i < 22; i++) { s = B64[Number(n % 64n)] + s; n /= 64n; }
  return s;
}

const R = (v) => { let s = (+v).toFixed(6).replace(/0+$/, ''); if (s === '-0.') s = '0.'; return s; };
export function str(t) {
  if (t == null) return '$';
  let o = '';
  for (const ch of String(t)) {
    const c = ch.codePointAt(0);
    if (ch === "'") o += "''";
    else if (ch === '\\') o += '\\\\';
    else if (c > 126 || c < 32) o += '\\X2\\' + c.toString(16).toUpperCase().padStart(4, '0') + '\\X0\\';
    else o += ch;
  }
  return `'${o}'`;
}

export function exportarIFC(modelo, geos, opcoes = {}) {
  const linhas = [];
  let n = 0;
  const e = (txt) => { n++; linhas.push(`#${n}=${txt};`); return `#${n}`; };
  const doc = modelo.doc;
  const G = (k) => str(guidDe(`${doc.name}|${k}`));
  const pt = (p) => e(`IFCCARTESIANPOINT((${p.map(R).join(',')}))`);
  const dir = (d) => e(`IFCDIRECTION((${d.map(R).join(',')}))`);

  const origem = pt([0, 0, 0]);
  const dz = dir([0, 0, 1]), dx = dir([1, 0, 0]);
  const eixoMundo = e(`IFCAXIS2PLACEMENT3D(${origem},${dz},${dx})`);
  const ctx = e(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,${eixoMundo},$)`);
  const body = e(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${ctx},$,.MODEL_VIEW.,$)`);
  const unidades = [
    e(`IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)`), e(`IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)`),
    e(`IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)`), e(`IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)`)];
  const ua = e(`IFCUNITASSIGNMENT((${unidades.join(',')}))`);
  const projeto = e(`IFCPROJECT(${G('projeto')},$,${str(doc.name)},$,$,$,$,(${ctx}),${ua})`);

  const lugar = (rel, p = [0, 0, 0], x = [1, 0, 0]) => {
    const ax = e(`IFCAXIS2PLACEMENT3D(${pt(p)},${dz},${dir(x)})`);
    return e(`IFCLOCALPLACEMENT(${rel || '$'},${ax})`);
  };
  const lpSite = lugar(null);
  const site = e(`IFCSITE(${G('site')},$,'Terreno',$,$,${lpSite},$,$,.ELEMENT.,$,$,$,$,$)`);
  const lpEd = lugar(lpSite);
  const edif = e(`IFCBUILDING(${G('edificio')},$,${str(opcoes.edificio || 'Edifício')},$,$,${lpEd},$,$,.ELEMENT.,$,$,$)`);
  e(`IFCRELAGGREGATES(${G('agr-projeto')},$,$,$,${projeto},(${site}))`);
  e(`IFCRELAGGREGATES(${G('agr-site')},$,$,$,${site},(${edif}))`);

  const pav = {};
  for (const lv of modelo.niveisOrdenados()) {
    const lp = lugar(lpEd, [0, 0, lv.elevation]);
    pav[lv.id] = { lp, ent: e(`IFCBUILDINGSTOREY(${G('nivel-' + lv.id)},$,${str(lv.name)},$,$,${lp},$,$,.ELEMENT.,${R(lv.elevation)})`), itens: [] };
  }
  e(`IFCRELAGGREGATES(${G('agr-edificio')},$,$,$,${edif},(${Object.values(pav).map((p) => p.ent).join(',')}))`);

  const poli = (pts2) => e(`IFCPOLYLINE((${[...pts2, pts2[0]].map((p) => pt([p[0], p[1]])).join(',')}))`);
  const forma = (solido, tipo = 'SweptSolid') => {
    const rep = e(`IFCSHAPEREPRESENTATION(${body},'Body',${str(tipo)},(${solido}))`);
    return e(`IFCPRODUCTDEFINITIONSHAPE($,$,(${rep}))`);
  };
  const extrusao = (perfil, altura, z = 0) => {
    const ax = e(`IFCAXIS2PLACEMENT3D(${pt([0, 0, z])},$,$)`);
    return e(`IFCEXTRUDEDAREASOLID(${perfil},${ax},${dz},${R(altura)})`);
  };
  const psets = (alvo, nome, props) => {
    const ps = props.map(([k, tipo, v]) => e(`IFCPROPERTYSINGLEVALUE(${str(k)},$,${tipo}(${v}),$)`));
    const set = e(`IFCPROPERTYSET(${G('pset-' + nome + alvo)},$,${str(nome)},$,(${ps.join(',')}))`);
    e(`IFCRELDEFINESBYPROPERTIES(${G('rdp-' + nome + alvo)},$,$,$,(${alvo}),${set})`);
  };
  const qtos = (alvo, nome, qs) => {
    const q = qs.map(([k, tipo, v]) => e(`IFCQUANTITY${tipo}(${str(k)},$,$,${R(v)},$)`));
    const set = e(`IFCELEMENTQUANTITY(${G('qto-' + nome + alvo)},$,${str(nome)},$,$,(${q.join(',')}))`);
    e(`IFCRELDEFINESBYPROPERTIES(${G('rdq-' + nome + alvo)},$,$,$,(${alvo}),${set})`);
  };

  // materiais por tipo de parede (conjunto de camadas)
  const mats = {};
  const material = (nome) => (mats[nome] ||= e(`IFCMATERIAL(${str(nome)},$,$)`));
  const camadas = {};
  for (const t of doc.wallTypes) {
    const ls = (t.layers || [[t.name, t.thickness]]).map(([nm, esp]) => e(`IFCMATERIALLAYER(${material(nm)},${R(esp)},$,${str(nm)},$,$,$)`));
    camadas[t.id] = e(`IFCMATERIALLAYERSET((${ls.join(',')}),${str(t.name)},$)`);
  }
  const usos = {};

  const externas = new Set();
  // parede externa: a que tem só um lado dentro de alguma laje do mesmo nível (aproximação)
  for (const w of modelo.paredes()) if (w.type === 'ALV-19' || w.type === 'CON-20') externas.add(w.id);

  for (const w of modelo.paredes()) {
    const g = geos.get(w.id);
    if (!g) continue;
    const P = pav[w.level];
    const lp = lugar(P.lp);
    const perfil = e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poli(g.contorno)})`);
    const tipo = modelo.tipoParede(w.type);
    const parede = e(`IFCWALL(${G(w.id)},$,${str(w.name || tipo.name)},$,${str(tipo.name)},${lp},${forma(extrusao(perfil, g.H))},${str(w.id)},.STANDARD.)`);
    P.itens.push(parede);
    const uso = usos[w.type] ||= e(`IFCMATERIALLAYERSETUSAGE(${camadas[w.type]},.AXIS2.,.POSITIVE.,${R(-tipo.thickness / 2)},$)`);
    e(`IFCRELASSOCIATESMATERIAL(${G('mat-' + w.id)},$,$,$,(${parede}),${uso})`);
    const area = g.L * g.H - g.aberturas.reduce((s, a) => s + (a.s1 - a.s0) * (a.z1 - a.z0), 0);
    psets(parede, 'Pset_WallCommon', [['Reference', 'IFCIDENTIFIER', str(tipo.name)], ['IsExternal', 'IFCBOOLEAN', externas.has(w.id) ? '.T.' : '.F.'],
      ['LoadBearing', 'IFCBOOLEAN', '.F.']]);
    qtos(parede, 'Qto_WallBaseQuantities', [['Length', 'LENGTH', g.L], ['Height', 'LENGTH', g.H], ['Width', 'LENGTH', tipo.thickness],
      ['NetSideArea', 'AREA', area], ['NetVolume', 'VOLUME', area * tipo.thickness]]);
    // vãos e esquadrias
    for (const a of g.aberturas) {
      const o = a.o, m = a.m;
      const sm = (a.s0 + a.s1) / 2, c = g.caminho.P(sm), T = g.caminho.T(sm);
      const lpv = lugar(lp, [c[0], c[1], a.z0], [T[0], T[1], 0]);
      const ax2 = e(`IFCAXIS2PLACEMENT2D(${pt([0, 0])},$)`);
      const ret = e(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${ax2},${R(a.s1 - a.s0)},${R(tipo.thickness + 0.1)})`);
      const vao = e(`IFCOPENINGELEMENT(${G('vao-' + o.id)},$,${str('Vão ' + o.id)},$,$,${lpv},${forma(extrusao(ret, a.z1 - a.z0))},$,.OPENING.)`);
      e(`IFCRELVOIDSELEMENT(${G('rv-' + o.id)},$,$,$,${parede},${vao})`);
      const lpe = lugar(lpv);
      const ret2 = e(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${ax2},${R(a.s1 - a.s0)},${R(0.05)})`);
      const geo = forma(extrusao(ret2, a.z1 - a.z0));
      const nome = str(o.name || m.nome);
      const esq = m.kind === 'door'
        ? e(`IFCDOOR(${G(o.id)},$,${nome},$,${str(m.nome)},${lpe},${geo},${str(o.id)},${R(m.height)},${R(m.width)},.DOOR.,${o.hand === 'direita' ? '.SINGLE_SWING_RIGHT.' : '.SINGLE_SWING_LEFT.'},$)`)
        : e(`IFCWINDOW(${G(o.id)},$,${nome},$,${str(m.nome)},${lpe},${geo},${str(o.id)},${R(m.height)},${R(m.width)},.WINDOW.,.DOUBLE_PANEL_VERTICAL.,$)`);
      e(`IFCRELFILLSELEMENT(${G('rf-' + o.id)},$,$,$,${vao},${esq})`);
      P.itens.push(esq);
      qtos(esq, m.kind === 'door' ? 'Qto_DoorBaseQuantities' : 'Qto_WindowBaseQuantities', [['Width', 'LENGTH', m.width], ['Height', 'LENGTH', m.height], ['Area', 'AREA', m.width * m.height]]);
    }
  }

  for (const s of modelo.elementos.filter((x) => x.cls === 'slab')) {
    const g = geos.get(s.id);
    if (!g) continue;
    const P = pav[s.level];
    const lp = lugar(P.lp);
    const t = modelo.tipoLaje(s.type);
    const perfil = e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poli(s.pts)})`);
    const laje = e(`IFCSLAB(${G(s.id)},$,${str(s.name || t.name)},$,${str(t.name)},${lp},${forma(extrusao(perfil, t.thickness, (s.offset || 0) - t.thickness))},${str(s.id)},.FLOOR.)`);
    P.itens.push(laje);
    e(`IFCRELASSOCIATESMATERIAL(${G('mat-' + s.id)},$,$,$,(${laje}),${material(t.name)})`);
    qtos(laje, 'Qto_SlabBaseQuantities', [['Depth', 'LENGTH', t.thickness], ['NetArea', 'AREA', g.area], ['NetVolume', 'VOLUME', g.area * t.thickness]]);
  }

  for (const [id, P] of Object.entries(pav)) {
    if (P.itens.length) e(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${G('cont-' + id)},$,$,$,(${P.itens.join(',')}),${P.ent})`);
  }

  const agora = (opcoes.data || new Date()).toISOString().slice(0, 19);
  const nomeArq = (doc.name || 'projeto').replace(/[^\w\-]+/g, '_') + '.ifc';
  return ['ISO-10303-21;', 'HEADER;',
    "FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');",
    `FILE_NAME(${str(nomeArq)},'${agora}',(${str(doc.author || '')}),('BIMVOS'),'BIMVOS Studio 0.1','BIMVOS Studio','');`,
    "FILE_SCHEMA(('IFC4'));", 'ENDSEC;', 'DATA;', ...linhas, 'ENDSEC;', 'END-ISO-10303-21;', ''].join('\n');
}
