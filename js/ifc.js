// Exportação IFC (texto STEP), escrita à mão, nos esquemas IFC2X3, IFC4 e IFC4X3_ADD2:
// paredes com camadas de material, vãos, portas e janelas, lajes, objetos (brep), pavimentos,
// localização do terreno, norte, ponto de levantamento, camadas, propriedades e quantidades.

import { medidasObjeto, valoresObjeto } from './objetos.js';
import { propriedadesObjeto } from './biblioteca.js';
import { secaoPerfil, FAMILIAS } from './perfis.js';
import { v2 } from './math.js';
import { area2d } from './geom.js';
export const VERSAO = '0.19.0';

const CLASSES_IFC = {
  roof: { nome: 'Cobertura', tipo: (x) => `Cobertura ${x.kind} ${x.slope ?? 30}%` },
  stair: { nome: 'Escada', tipo: (x) => `Escada ${x.kind}` },
  railing: { nome: 'Guarda-corpo', tipo: (x) => `Guarda-corpo ${x.kind}` },
  curtain: { nome: 'Parede cortina', tipo: (x) => x.type },
  terrain: { nome: 'Terreno', tipo: () => 'Terreno natural' },
  nurbs: { nome: 'Superfície NURBS', tipo: (x) => `NURBS ${x.forma}` },
  param: { nome: 'Fachada paramétrica', tipo: (x) => x.name || 'Paramétrico' },
  pad: { nome: 'Plataforma', tipo: (x) => x.name || 'Plataforma' },
  subdiv: { nome: 'Subdivisão', tipo: (x) => x.name || 'Subdivisão' },
  sweep: { nome: 'Siga-me', tipo: (x) => `Perfil ${x.kind || 'livre'} ${x.w ?? ''} x ${x.h ?? ''}` },
  skylight: { nome: 'Claraboia', tipo: (x) => `Claraboia ${x.w ?? 0.9} x ${x.d ?? 0.9}` },
};

export const ESQUEMAS = {
  IFC2X3: { nome: 'IFC 2x3', mvd: 'CoordinationView_V2.0', arquivo: 'IFC2X3' },
  IFC4: { nome: 'IFC 4', mvd: 'ReferenceView_V1.2', arquivo: 'IFC4' },
  IFC4X3: { nome: 'IFC 4.3', mvd: 'ReferenceView', arquivo: 'IFC4X3_ADD2' },
};

// ângulo decimal → graus, minutos, segundos, milionésimos (IfcCompoundPlaneAngleMeasure)
export function gms(v) {
  const sinal = v < 0 ? -1 : 1;
  let x = Math.abs(v);
  const g = Math.floor(x); x = (x - g) * 60;
  const m = Math.floor(x); x = (x - m) * 60;
  const s = Math.floor(x); const mi = Math.round((x - s) * 1e6);
  return [g, m, s, mi].map((k) => k * sinal);
}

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
  const esquema = ESQUEMAS[opcoes.esquema] ? opcoes.esquema : 'IFC4';
  const x3 = esquema === 'IFC2X3';
  const linhas = [];
  let n = 0;
  const e = (txt) => { n++; linhas.push(`#${n}=${txt};`); return `#${n}`; };
  const doc = modelo.doc;
  const G = (k) => str(guidDe(`${doc.name}|${k}`));
  const pt = (p) => e(`IFCCARTESIANPOINT((${p.map(R).join(',')}))`);
  const dir = (d) => e(`IFCDIRECTION((${d.map(R).join(',')}))`);

  const prj = doc.project || {};
  const loc = prj.location || {}, sv = prj.survey || {};
  const agoraS = Math.floor((opcoes.data || new Date()).getTime() / 1000);
  // dono e aplicação (obrigatório no IFC 2x3)
  const pessoa = e(`IFCPERSON($,${str(doc.author || 'Autor')},$,$,$,$,$,$)`);
  const org = e(`IFCORGANIZATION($,'BIMVOS',$,$,$)`);
  const po = e(`IFCPERSONANDORGANIZATION(${pessoa},${org},$)`);
  const app = e(`IFCAPPLICATION(${org},'0.6','BIMVOS Studio','BIMVOS-STUDIO')`);
  const dono = e(`IFCOWNERHISTORY(${po},${app},$,.ADDED.,$,$,$,${agoraS})`);
  const OH = dono;

  const origem = pt([0, 0, 0]);
  const dz = dir([0, 0, 1]), dx = dir([1, 0, 0]);
  const eixoMundo = e(`IFCAXIS2PLACEMENT3D(${origem},${dz},${dx})`);
  // norte verdadeiro: direção do norte no sistema do projeto
  const na = ((prj.northAngle || 0) * Math.PI) / 180;
  const norte = e(`IFCDIRECTION((${R(-Math.sin(na))},${R(Math.cos(na))}))`);
  const ctx = e(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,${eixoMundo},${norte})`);
  const body = e(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${ctx},$,.MODEL_VIEW.,$)`);
  // georreferenciamento (IFC4): o ponto de levantamento vira IfcMapConversion para o SIRGAS 2000 / UTM
  const geo = doc.project?.geo;
  if (!x3 && geo && (geo.E0 || geo.N0)) {
    const crs = e(`IFCPROJECTEDCRS(${str(geo.epsg ? 'EPSG:' + geo.epsg : geo.datum || 'SIRGAS 2000')},${str((geo.datum || 'SIRGAS 2000') + (geo.fuso ? ' / UTM ' + geo.fuso : ''))},${str(geo.datum || 'SIRGAS2000')},$,'UTM',${geo.fuso ? str(geo.fuso) : '$'},$)`);
    const r = ((geo.rot || 0) * Math.PI) / 180;
    e(`IFCMAPCONVERSION(${ctx},${crs},${R(geo.E0 || 0)},${R(geo.N0 || 0)},${R(geo.Z0 || 0)},${R(Math.cos(r))},${R(Math.sin(r))},1.)`);
  }
  const unidades = [
    e(`IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)`), e(`IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)`),
    e(`IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)`), e(`IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)`)];
  const ua = e(`IFCUNITASSIGNMENT((${unidades.join(',')}))`);
  const projeto = e(`IFCPROJECT(${G('projeto')},${OH},${str(doc.name)},$,$,$,$,(${ctx}),${ua})`);
  // ponto de levantamento (IFC4+): a origem do projeto em coordenadas de mapa
  if (!x3 && (sv.e || sv.n || sv.z || na)) {
    const crs = e(`IFCPROJECTEDCRS(${str(sv.epsg ? 'EPSG:' + sv.epsg : sv.crs || 'Local')},${str(sv.crs || '')},$,$,$,$,$)`);
    e(`IFCMAPCONVERSION(${ctx},${crs},${R(sv.e || 0)},${R(sv.n || 0)},${R(sv.z || 0)},${R(Math.cos(na))},${R(-Math.sin(na))},$${esquema === 'IFC4X3' ? ',$,$' : ''})`);
  }

  const lugar = (rel, p = [0, 0, 0], x = [1, 0, 0]) => {
    const ax = e(`IFCAXIS2PLACEMENT3D(${pt(p)},${dz},${dir(x)})`);
    return e(`IFCLOCALPLACEMENT(${rel || '$'},${ax})`);
  };
  const lpSite = lugar(null);
  const lat = loc.lat != null ? `(${gms(loc.lat).join(',')})` : '$', lon = loc.lon != null ? `(${gms(loc.lon).join(',')})` : '$';
  const ender = loc.address || loc.city ? e(`IFCPOSTALADDRESS($,$,$,$,(${str(loc.address || '')}),$,${str(loc.city || '')},$,$,${str(loc.country || '')})`) : '$';
  const site = e(`IFCSITE(${G('site')},${OH},'Terreno',$,$,${lpSite},$,$,.ELEMENT.,${lat},${lon},${loc.alt != null ? R(loc.alt) : '$'},$,${ender})`);
  const lpEd = lugar(lpSite);
  const edif = e(`IFCBUILDING(${G('edificio')},${OH},${str(opcoes.edificio || doc.name || 'Edifício')},$,$,${lpEd},$,$,.ELEMENT.,$,$,$)`);
  e(`IFCRELAGGREGATES(${G('agr-projeto')},${OH},$,$,${projeto},(${site}))`);
  e(`IFCRELAGGREGATES(${G('agr-site')},${OH},$,$,${site},(${edif}))`);

  const pav = {};
  for (const lv of modelo.niveisOrdenados()) {
    const lp = lugar(lpEd, [0, 0, lv.elevation]);
    pav[lv.id] = { lp, ent: e(`IFCBUILDINGSTOREY(${G('nivel-' + lv.id)},${OH},${str(lv.name)},$,$,${lp},$,$,.ELEMENT.,${R(lv.elevation)})`), itens: [] };
  }
  e(`IFCRELAGGREGATES(${G('agr-edificio')},${OH},$,$,${edif},(${Object.values(pav).map((p) => p.ent).join(',')}))`);
  // camadas (IfcPresentationLayerAssignment): representações por camada
  const porCamada = {};
  const naCamada = (el, rep) => { if (el.layer) (porCamada[el.layer] ||= []).push(rep); };

  const poli = (pts2) => e(`IFCPOLYLINE((${[...pts2, pts2[0]].map((p) => pt([p[0], p[1]])).join(',')}))`);
  let ultimaRep = null;
  const forma = (solido, tipo = 'SweptSolid') => {
    const rep = e(`IFCSHAPEREPRESENTATION(${body},'Body',${str(tipo)},(${solido}))`);
    ultimaRep = rep;
    return e(`IFCPRODUCTDEFINITIONSHAPE($,$,(${rep}))`);
  };
  // malha de triângulos → IfcFacetedBrep (objetos da biblioteca)
  const brep = (tris) => {
    const cache = new Map();
    const P3 = (p) => { const k = p.map((v) => v.toFixed(5)).join(','); if (!cache.has(k)) cache.set(k, pt(p)); return cache.get(k); };
    const faces = tris.map((f) => {
      const loop = e(`IFCPOLYLOOP((${f.map(P3).join(',')}))`);
      return e(`IFCFACE((${e(`IFCFACEOUTERBOUND(${loop},.T.)`)}))`);
    });
    return e(`IFCFACETEDBREP(${e(`IFCCLOSEDSHELL((${faces.join(',')}))`)})`);
  };
  const extrusao = (perfil, altura, z = 0) => {
    const ax = e(`IFCAXIS2PLACEMENT3D(${pt([0, 0, z])},$,$)`);
    return e(`IFCEXTRUDEDAREASOLID(${perfil},${ax},${dz},${R(altura)})`);
  };
  const psets = (alvo, nome, props) => {
    const ps = props.map(([k, tipo, v]) => e(`IFCPROPERTYSINGLEVALUE(${str(k)},$,${tipo}(${v}),$)`));
    const set = e(`IFCPROPERTYSET(${G('pset-' + nome + alvo)},${OH},${str(nome)},$,(${ps.join(',')}))`);
    e(`IFCRELDEFINESBYPROPERTIES(${G('rdp-' + nome + alvo)},${OH},$,$,(${alvo}),${set})`);
  };
  const qtos = (alvo, nome, qs) => {
    const q = qs.map(([k, tipo, v]) => e(x3 ? `IFCQUANTITY${tipo}(${str(k)},$,$,${R(v)})` : `IFCQUANTITY${tipo}(${str(k)},$,$,${R(v)},$)`));
    const set = e(`IFCELEMENTQUANTITY(${G('qto-' + nome + alvo)},${OH},${str(nome)},$,$,(${q.join(',')}))`);
    e(`IFCRELDEFINESBYPROPERTIES(${G('rdq-' + nome + alvo)},${OH},$,$,(${alvo}),${set})`);
  };

  // materiais por tipo de parede (conjunto de camadas)
  const mats = {};
  const material = (nome) => (mats[nome] ||= e(x3 ? `IFCMATERIAL(${str(nome)})` : `IFCMATERIAL(${str(nome)},$,$)`));
  const camadas = {};
  for (const t of doc.wallTypes) {
    const ls = (t.layers || [[t.name, t.thickness]]).map(([nm, esp]) => {
      const mt = modelo.material ? modelo.material(nm) : null;
      return e(x3 ? `IFCMATERIALLAYER(${material(nm)},${R(esp)},$)` : `IFCMATERIALLAYER(${material(nm)},${R(esp)},$,${str(nm)},$,$,${mt ? Math.max(0, Math.min(100, Math.round(mt.priority / 10))) : '$'})`);
    });
    camadas[t.id] = e(x3 ? `IFCMATERIALLAYERSET((${ls.join(',')}),${str(t.name)})` : `IFCMATERIALLAYERSET((${ls.join(',')}),${str(t.name)},$)`);
  }
  const usos = {};

  const externas = new Set();
  // parede externa: a que tem só um lado dentro de alguma laje do mesmo nível (aproximação)
  for (const w of modelo.paredes()) if (w.type === 'ALV-19' || w.type === 'CON-20') externas.add(w.id);

  for (const w of modelo.paredes()) {
    const g = geos.get(w.id);
    if (!g) continue;
    const P = pav[w.level];
    const lp = w.base ? lugar(P.lp, [0, 0, w.base]) : lugar(P.lp);
    const perfil = e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poli(g.contornoBase || g.contorno)})`);
    const tipo = modelo.tipoParede(w.type);
    // corpo: a parede (com os chanfros) e, no mesmo corpo, cada saliência como mais uma extrusão (pilastra, friso, peitoril)
    const itensCorpo = [extrusao(perfil, g.H)];
    const caixaFace = (r, dentro) => { // retângulo do relevo na face, em planta, extrudado na altura dele
      const sg = r.lado === 'dir' ? -1 : 1, v0 = sg * tipo.thickness / 2, v1 = sg * (tipo.thickness / 2 + r.d);
      const P2 = (s, v) => { const p = g.caminho.P(s), N = v2.perp(g.caminho.T(s)); return [p[0] + N[0] * v, p[1] + N[1] * v]; };
      const q = [P2(r.s0, v0), P2(r.s1, v0), P2(r.s1, v1), P2(r.s0, v1)], pr = e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poli(area2d(q) < 0 ? [...q].reverse() : q)})`);
      return extrusao(pr, r.z1 - r.z0 + (dentro ? 0.002 : 0), r.z0 - (dentro ? 0.001 : 0));
    };
    for (const r of (g.relevos || []).filter((x) => x.d > 1e-4)) itensCorpo.push(caixaFace(r, false));
    const fp = forma(itensCorpo.join(','));
    naCamada(w, ultimaRep);
    const parede = e(x3 ? `IFCWALLSTANDARDCASE(${G(w.id)},${OH},${str(w.name || tipo.name)},$,${str(tipo.name)},${lp},${fp},${str(w.id)})`
      : `IFCWALL(${G(w.id)},${OH},${str(w.name || tipo.name)},$,${str(tipo.name)},${lp},${fp},${str(w.id)},.STANDARD.)`);
    P.itens.push(parede);
    const uso = usos[w.type] ||= e(x3 ? `IFCMATERIALLAYERSETUSAGE(${camadas[w.type]},.AXIS2.,.POSITIVE.,${R(-tipo.thickness / 2)})`
      : `IFCMATERIALLAYERSETUSAGE(${camadas[w.type]},.AXIS2.,.POSITIVE.,${R(-tipo.thickness / 2)},$)`);
    e(`IFCRELASSOCIATESMATERIAL(${G('mat-' + w.id)},${OH},$,$,(${parede}),${uso})`);
    const area = g.L * g.H - g.aberturas.reduce((s, a) => s + (a.s1 - a.s0) * (a.z1 - a.z0), 0);
    psets(parede, 'Pset_WallCommon', [['Reference', 'IFCIDENTIFIER', str(tipo.name)], ['IsExternal', 'IFCBOOLEAN', externas.has(w.id) ? '.T.' : '.F.'],
      ['LoadBearing', 'IFCBOOLEAN', '.F.']]);
    qtos(parede, 'Qto_WallBaseQuantities', [['Length', 'LENGTH', g.L], ['Height', 'LENGTH', g.H], ['Width', 'LENGTH', tipo.thickness],
      ['NetSideArea', 'AREA', area], ['NetVolume', 'VOLUME', area * tipo.thickness + (g.volumeRelevos || 0)]]);
    // nichos: IfcOpeningElement de rebaixo (RECESS, que não atravessa), ligado à parede por IfcRelVoidsElement
    for (const r of (g.relevos || []).filter((x) => x.d < -1e-4)) {
      const fr = forma(caixaFace(r, true));
      const rb = e(x3 ? `IFCOPENINGELEMENT(${G('nicho-' + w.id + r.id)},${OH},${str('Nicho ' + r.id)},$,'Recess',${lp},${fr},$)`
        : `IFCOPENINGELEMENT(${G('nicho-' + w.id + r.id)},${OH},${str('Nicho ' + r.id)},$,$,${lp},${fr},$,.RECESS.)`);
      e(`IFCRELVOIDSELEMENT(${G('rvn-' + w.id + r.id)},${OH},$,$,${parede},${rb})`);
    }
    if (g.relevos?.length || g.chanfros?.length) psets(parede, 'BIMVOS_Parede', [['Nichos', 'IFCINTEGER', String(g.relevos.filter((x) => x.d < -1e-4).length)], ['Saliencias', 'IFCINTEGER', String(g.relevos.filter((x) => x.d > 1e-4).length)], ['Chanfros', 'IFCINTEGER', String(g.chanfros.length)]]);
    // vãos e esquadrias
    for (const a of g.aberturas) {
      const o = a.o, m = a.m;
      const sm = (a.s0 + a.s1) / 2, c = g.caminho.P(sm), T = g.caminho.T(sm);
      const lpv = lugar(lp, [c[0], c[1], a.z0], [T[0], T[1], 0]);
      const ax2 = e(`IFCAXIS2PLACEMENT2D(${pt([0, 0])},$)`);
      const ret = e(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${ax2},${R(a.s1 - a.s0)},${R(tipo.thickness + 0.1)})`);
      const fv = forma(extrusao(ret, a.z1 - a.z0));
      const vao = e(x3 ? `IFCOPENINGELEMENT(${G('vao-' + o.id)},${OH},${str('Vão ' + o.id)},$,$,${lpv},${fv},$)`
        : `IFCOPENINGELEMENT(${G('vao-' + o.id)},${OH},${str('Vão ' + o.id)},$,$,${lpv},${fv},$,.OPENING.)`);
      e(`IFCRELVOIDSELEMENT(${G('rv-' + o.id)},${OH},$,$,${parede},${vao})`);
      if (m.kind === 'vao') continue; // vão sem esquadria: só o IfcOpeningElement
      const lpe = lugar(lpv);
      const ret2 = e(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${ax2},${R(a.s1 - a.s0)},${R(0.05)})`);
      const geo = forma(extrusao(ret2, a.z1 - a.z0));
      const nome = str(o.name || m.nome);
      naCamada(w, ultimaRep);
      const classe = m.kind === 'door' ? 'IFCDOOR' : 'IFCWINDOW';
      const esq = x3
        ? e(`${classe}(${G(o.id)},${OH},${nome},$,${str(m.nome)},${lpe},${geo},${str(o.id)},${R(m.height)},${R(m.width)})`)
        : m.kind === 'door'
          ? e(`IFCDOOR(${G(o.id)},${OH},${nome},$,${str(m.nome)},${lpe},${geo},${str(o.id)},${R(m.height)},${R(m.width)},.DOOR.,${{ correr: o.hand === 'direita' ? '.SLIDING_TO_RIGHT.' : '.SLIDING_TO_LEFT.', dupla: '.DOUBLE_DOOR_SINGLE_SWING.', pivotante: '.USERDEFINED.' }[a.op] || (o.hand === 'direita' ? '.SINGLE_SWING_RIGHT.' : '.SINGLE_SWING_LEFT.')},$)`)
          : e(`IFCWINDOW(${G(o.id)},${OH},${nome},$,${str(m.nome)},${lpe},${geo},${str(o.id)},${R(m.height)},${R(m.width)},.WINDOW.,${a.op === 'correr' || a.op === 'abrir' ? '.DOUBLE_PANEL_VERTICAL.' : '.SINGLE_PANEL.'},$)`);
      e(`IFCRELFILLSELEMENT(${G('rf-' + o.id)},${OH},$,$,${vao},${esq})`);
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
    const furos = (s.furos || []).filter((f) => f.length >= 3);
    const perfil = furos.length ? e(`IFCARBITRARYPROFILEDEFWITHVOIDS(.AREA.,$,${poli(s.pts)},(${furos.map((f) => poli(f)).join(',')}))`)
      : e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poli(s.pts)})`);
    const fl = forma(extrusao(perfil, t.thickness, (s.offset || 0) - t.thickness));
    naCamada(s, ultimaRep);
    const laje = e(`IFCSLAB(${G(s.id)},${OH},${str(s.name || t.name)},$,${str(t.name)},${lp},${fl},${str(s.id)},.FLOOR.)`);
    P.itens.push(laje);
    e(`IFCRELASSOCIATESMATERIAL(${G('mat-' + s.id)},${OH},$,$,(${laje}),${material(t.name)})`);
    qtos(laje, 'Qto_SlabBaseQuantities', [['Depth', 'LENGTH', t.thickness], ['NetArea', 'AREA', g.area], ['NetVolume', 'VOLUME', g.area * t.thickness]]);
  }

  // objetos da biblioteca: brep em coordenadas do pavimento
  for (const o of modelo.elementos.filter((x) => x.cls === 'object')) {
    const g = geos.get(o.id);
    if (!g || !g.tris || !g.tris.length) continue;
    const P = pav[o.level];
    const t = modelo.tipoObjeto(o.type);
    const z = modelo.nivel(o.level).elevation;
    const fo = forma(brep(g.tris.map((f) => f.map((p) => [p[0], p[1], p[2] - z]))), 'Brep');
    naCamada(o, ultimaRep);
    const lp = lugar(P.lp);
    let ent;
    if (x3) ent = e(`${t.ifc === 'IfcFurniture' ? 'IFCFURNISHINGELEMENT' : 'IFCFLOWTERMINAL'}(${G(o.id)},${OH},${str(o.name || t.name)},$,${str(t.name)},${lp},${fo},${str(o.id)})`);
    else {
      const classe = { IfcFurniture: 'IFCFURNITURE', IfcSanitaryTerminal: 'IFCSANITARYTERMINAL', IfcElectricAppliance: 'IFCELECTRICAPPLIANCE', IfcLightFixture: 'IFCLIGHTFIXTURE', IfcCovering: 'IFCCOVERING', IfcBuildingElementProxy: 'IFCBUILDINGELEMENTPROXY' }[t.ifc] || 'IFCFURNITURE';
      ent = e(`${classe}(${G(o.id)},${OH},${str(o.name || t.name)},$,${str(t.name)},${lp},${fo},${str(o.id)},.NOTDEFINED.)`);
    }
    P.itens.push(ent);
    const mt = modelo.material ? modelo.material(t.material) : null;
    if (mt) e(`IFCRELASSOCIATESMATERIAL(${G('mat-' + o.id)},${OH},$,$,(${ent}),${material(mt.name)})`);
    const md = medidasObjeto(t, o);
    psets(ent, 'BIMVOS_Objeto', [['Categoria', 'IFCLABEL', str(t.cat)], ['Largura', 'IFCPOSITIVELENGTHMEASURE', R(Math.max(md.w, 1e-3))], ['Profundidade', 'IFCPOSITIVELENGTHMEASURE', R(Math.max(md.d, 1e-3))], ['Altura', 'IFCPOSITIVELENGTHMEASURE', R(Math.max(md.h, 1e-3))], ...(t.bvo ? [['Objeto BIMVOS', 'IFCLABEL', str(t.bvo.id)], ['Autor', 'IFCLABEL', str(t.bvo.autor || '')]] : [])]);
    // objeto BIMVOS: os parâmetros e as propriedades calculadas vão para o IFC (como os parâmetros do GDL)
    if (t.bvo) {
      const V = valoresObjeto(t, o), pr = propriedadesObjeto(t.bvo, V);
      const lin = (t.bvo.params || []).map((p) => [p.nome || p.k, typeof V[p.k] === 'number' ? 'IFCREAL' : 'IFCLABEL', typeof V[p.k] === 'number' ? R(V[p.k]) : str(String(V[p.k]))]);
      for (const [k, v] of Object.entries(pr)) if (v != null) lin.push([k, 'IFCREAL', R(v)]);
      if (lin.length) psets(ent, 'BIMVOS_Parametros', lin);
    }
  }

  // pilares e vigas (concreto ou aço), extrudados
  for (const c of modelo.elementos.filter((x) => x.cls === 'column' || x.cls === 'beam')) {
    const g = geos.get(c.id);
    if (!g) continue;
    const col = c.cls === 'column', zb = col ? c.base || 0 : 0;
    const P = pav[c.level], z = modelo.nivel(c.level).elevation + zb;
    const t = col ? modelo.tipoPilar(c.type) : modelo.tipoViga(c.type);
    let fo;
    if (g.ordem) { // coluna clássica: a malha inteira (base, fuste com caneluras e capitel)
      const P0 = g.solid.pos, tris = [];
      for (let i = 0; i < P0.length; i += 9) tris.push([0, 3, 6].map((k) => [P0[i + k], P0[i + k + 1], P0[i + k + 2] - z]));
      fo = forma(brep(tris), 'Brep');
    } else if (g.perfil && !col) { // viga de perfil: a seção corre ao longo do eixo (local Z = eixo da viga, X = lado esquerdo, Y = para cima)
      const sec = secaoPerfil(g.perfil), u = v2.norm(v2.sub(c.b, c.a)), nn = v2.perp(u);
      const ccwS = (P2) => (area2d(P2) < 0 ? [...P2].reverse() : P2);
      const pr = sec.furo ? e(`IFCARBITRARYPROFILEDEFWITHVOIDS(.AREA.,${str(g.perfil.nome)},${poli(ccwS(sec.ext))},(${poli(ccwS(sec.furo))}))`) : e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,${str(g.perfil.nome)},${poli(ccwS(sec.ext))})`);
      const ax = e(`IFCAXIS2PLACEMENT3D(${pt([c.a[0], c.a[1], (g.z0 + g.z1) / 2 - z])},${dir([u[0], u[1], 0])},${dir([nn[0], nn[1], 0])})`);
      fo = forma(e(`IFCEXTRUDEDAREASOLID(${pr},${ax},${dz},${R(g.L)})`));
    } else {
      const perfil = g.furos?.length ? e(`IFCARBITRARYPROFILEDEFWITHVOIDS(.AREA.,${str(g.perfil?.nome || '')},${poli(g.contorno)},(${g.furos.map(poli).join(',')}))`) : e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,${g.perfil ? str(g.perfil.nome) : '$'},${poli(g.contorno)})`);
      fo = col ? forma(extrusao(perfil, g.H)) : forma(extrusao(perfil, g.z1 - g.z0, g.z0 - z));
    }
    naCamada(c, ultimaRep);
    const classe = col ? 'IFCCOLUMN' : 'IFCBEAM';
    const ent = e(`${classe}(${G(c.id)},${OH},${str(c.name || t.name)},$,${str(t.name)},${zb ? lugar(P.lp, [0, 0, zb]) : lugar(P.lp)},${fo},${str(c.id)}${x3 ? '' : col ? ',.COLUMN.' : ',.BEAM.'})`);
    P.itens.push(ent);
    const mt = modelo.material(t.material);
    if (mt) e(`IFCRELASSOCIATESMATERIAL(${G('mat-' + c.id)},${OH},$,$,(${ent}),${material(mt.name)})`);
    qtos(ent, col ? 'Qto_ColumnBaseQuantities' : 'Qto_BeamBaseQuantities', [['Length', 'LENGTH', col ? g.H : g.L], ['NetVolume', 'VOLUME', g.volume], ...(g.massa ? [['NetWeight', 'WEIGHT', g.massa]] : [])]);
    if (g.perfil) psets(ent, 'BIMVOS_Perfil', [['Perfil', 'IFCLABEL', str(g.perfil.nome)], ['Familia', 'IFCLABEL', str((FAMILIAS.find((f) => f.id === g.perfil.familia) || {}).nome || '')], ['Norma', 'IFCLABEL', str((FAMILIAS.find((f) => f.id === g.perfil.familia) || {}).norma || '')], ...(g.perfil.kg ? [['MassaLinear_kg_m', 'IFCREAL', R(g.perfil.kg)]] : [])]);
  }

  // ambientes: IfcSpace agregado ao pavimento, com área útil
  const espacos = {};
  for (const zn of modelo.elementos.filter((x) => x.cls === 'zone')) {
    const g = geos.get(zn.id);
    if (!g) continue;
    const P = pav[zn.level];
    const pe = modelo.topoNivel(zn.level) - modelo.nivel(zn.level).elevation;
    const perfil = e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poli(zn.pts)})`);
    const fo = forma(extrusao(perfil, pe));
    naCamada(zn, ultimaRep);
    const sp = e(`IFCSPACE(${G(zn.id)},${OH},${str(zn.number || zn.id)},$,$,${lugar(P.lp)},${fo},${str(zn.name)},.ELEMENT.,.INTERNAL.,$)`);
    (espacos[zn.level] ||= []).push(sp);
    qtos(sp, 'Qto_SpaceBaseQuantities', [['NetFloorArea', 'AREA', g.area], ['GrossPerimeter', 'LENGTH', g.perimetro], ['Height', 'LENGTH', pe]]);
    if (zn.floor) psets(sp, 'Pset_SpaceCommon', [['Reference', 'IFCIDENTIFIER', str(zn.number || '')], ['FloorCovering', 'IFCLABEL', str(zn.floor)]]);
  }
  for (const [lid, sps] of Object.entries(espacos)) e(`IFCRELAGGREGATES(${G('esp-' + lid)},${OH},$,$,${pav[lid].ent},(${sps.join(',')}))`);

  // formas de estudo: proxy extrudado
  for (const f of modelo.elementos.filter((x) => x.cls === 'mass')) {
    if (!f.pts || f.pts.length < 3 || Math.abs(f.h || 0) < 1e-3) continue;
    const P = pav[f.level];
    const perfil = e(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poli(f.pts)})`);
    const fo = forma(extrusao(perfil, Math.abs(f.h), (f.z || 0) + Math.min(0, f.h)));
    naCamada(f, ultimaRep);
    const ent = e(`IFCBUILDINGELEMENTPROXY(${G(f.id)},${OH},${str(f.name || 'Forma')},$,'Forma de estudo',${lugar(P.lp)},${fo},${str(f.id)},${x3 ? '$' : '.NOTDEFINED.'})`);
    P.itens.push(ent);
  }

  // peças importadas (SketchUp): IfcBuildingElementProxy em brep
  for (const o of modelo.elementos.filter((x) => x.cls === 'mesh')) {
    const g = geos.get(o.id);
    if (!g || !g.tris || !g.tris.length) continue;
    const P = pav[o.level];
    const z = modelo.nivel(o.level).elevation;
    const fo = forma(brep(g.tris.map((f) => f.map((p) => [p[0], p[1], p[2] - z]))), 'Brep');
    naCamada(o, ultimaRep);
    const cab = `${G(o.id)},${OH},${str(o.name)},$,${str(o.def || 'SketchUp')},${lugar(P.lp)},${fo},${str(o.id)}`;
    // peça assada de um paramétrico: a classe do componente (brise = IfcShadingDevice, painel = IfcPlate, ripa = IfcMember)
    const ent = o.ifc === 'IFCSHADINGDEVICE' && !x3 ? e(`IFCSHADINGDEVICE(${cab},.LOUVER.)`) : o.ifc === 'IFCPLATE' ? e(`IFCPLATE(${cab}${x3 ? '' : ',.CURTAIN_PANEL.'})`) : o.ifc === 'IFCMEMBER' ? e(`IFCMEMBER(${cab}${x3 ? '' : ',.MEMBER.'})`) : e(`IFCBUILDINGELEMENTPROXY(${cab},${x3 ? '$' : '.NOTDEFINED.'})`);
    P.itens.push(ent);
    const mtA = o.material && modelo.material(o.material); if (mtA) e(`IFCRELASSOCIATESMATERIAL(${G('mat-' + o.id)},${OH},$,$,(${ent}),${material(mtA.name)})`);
    if (o.origem === 'assado') { psets(ent, 'BIMVOS_Assado', [['Parametrico', 'IFCLABEL', str(o.assado?.param || '')], ['Definicao', 'IFCLABEL', str(o.def || '')]]); continue; }
    psets(ent, 'BIMVOS_Origem', [['Origem', 'IFCLABEL', str('SketchUp')], ['Componente', 'IFCLABEL', str(o.def || '')], ['Caminho', 'IFCLABEL', str((o.path || '').slice(0, 250))]]);
  }

  // 0.6: cobertura, escada, guarda-corpo, parede cortina (brep) e terreno (no terreno do IfcSite)
  const trisDe = (g, z) => {
    const t = [];
    for (const k of ['solid', 'frame', 'glass']) {
      const p = g[k]?.pos;
      if (!p) continue;
      for (let i = 0; i < p.length; i += 9) t.push([[p[i], p[i + 1], p[i + 2] - z], [p[i + 3], p[i + 4], p[i + 5] - z], [p[i + 6], p[i + 7], p[i + 8] - z]]);
    }
    return t;
  };
  const noTerreno = [];
  const ENUM_COB = { quatro: '.HIP_ROOF.', duas: '.GABLE_ROOF.', uma: '.SHED_ROOF.', plana: '.FLAT_ROOF.' };
  const ENUM_ESC = { reta: '.STRAIGHT_RUN_STAIR.', L: '.QUARTER_TURN_STAIR.', U: '.HALF_TURN_STAIR.' };
  for (const x of modelo.elementos.filter((y) => ['roof', 'stair', 'railing', 'curtain', 'terrain', 'skylight', 'nurbs', 'param', 'sweep', 'pad', 'subdiv'].includes(y.cls) && !(y.cls === 'terrain' && y.mostrar === false))) {
    const g = geos.get(x.id);
    if (!g) continue;
    const terreno = x.cls === 'terrain';
    const P = pav[x.level], z = terreno ? 0 : modelo.nivel(x.level).elevation;
    const tris = trisDe(g, z);
    if (!tris.length) continue;
    const fo = forma(brep(tris), 'Brep');
    naCamada(x, ultimaRep);
    const lp = terreno ? lugar(lpSite) : lugar(P.lp);
    const base = `${G(x.id)},${OH},${str(x.name || CLASSES_IFC[x.cls].nome)},$,${str(CLASSES_IFC[x.cls].tipo(x))},${lp},${fo},${str(x.id)}`;
    let ent;
    if (x.cls === 'roof') ent = e(`IFCROOF(${base},${ENUM_COB[x.kind] || '.NOTDEFINED.'})`);
    if (x.cls === 'stair') ent = e(`IFCSTAIR(${base},${ENUM_ESC[x.kind] || '.NOTDEFINED.'})`);
    if (x.cls === 'railing') ent = e(`IFCRAILING(${base},.GUARDRAIL.)`);
    if (x.cls === 'curtain') ent = e(`IFCCURTAINWALL(${base}${x3 ? '' : ',.NOTDEFINED.'})`);
    if (x.cls === 'nurbs' || x.cls === 'sweep') ent = e(`IFCBUILDINGELEMENTPROXY(${base},${x3 ? '$' : '.NOTDEFINED.'})`);
    if (x.cls === 'param') ent = g.tipo === 'painel' ? e(`IFCPLATE(${base}${x3 ? '' : ',.CURTAIN_PANEL.'})`) : e(x3 ? `IFCBUILDINGELEMENTPROXY(${base},$)` : `IFCSHADINGDEVICE(${base},.LOUVER.)`);
    if (x.cls === 'skylight') ent = e(`IFCWINDOW(${base},${R(x.d ?? 0.9)},${R(x.w ?? 0.9)}${x3 ? '' : ',.SKYLIGHT.,.SINGLE_PANEL.,$'})`);
    if (terreno) ent = x3 ? e(`IFCBUILDINGELEMENTPROXY(${base},$)`) : e(`IFCGEOGRAPHICELEMENT(${base},.TERRAIN.)`);
    if (x.cls === 'pad') ent = e(`IFCSLAB(${base},.BASESLAB.)`);
    if (x.cls === 'subdiv') ent = x3 ? e(`IFCBUILDINGELEMENTPROXY(${base},$)`) : e(`IFCGEOGRAPHICELEMENT(${base},.USERDEFINED.)`);
    if (terreno) noTerreno.push(ent); else P.itens.push(ent);
    const mid = x.cls === 'curtain' ? modelo.tipoCortina(x.type).material : x.cls === 'terrain' ? (x.material || 'M-TER') : x.cls === 'railing' || x.cls === 'skylight' ? 'M-ALU' : x.cls === 'param' ? g.material : x.material;
    const mt = mid && modelo.material(mid);
    if (mt) e(`IFCRELASSOCIATESMATERIAL(${G('mat-' + x.id)},${OH},$,$,(${ent}),${material(mt.name)})`);
    if (x.cls === 'roof') qtos(ent, 'Qto_RoofBaseQuantities', [['GrossArea', 'AREA', g.area], ['ProjectedArea', 'AREA', g.areaProjecao]]);
    if (x.cls === 'stair') { psets(ent, 'Pset_StairCommon', [['NumberOfRiser', 'IFCCOUNTMEASURE', String(g.degraus)], ['NumberOfTreads', 'IFCCOUNTMEASURE', String(g.degraus - g.lances)], ['RiserHeight', 'IFCPOSITIVELENGTHMEASURE', R(g.espelho)], ['TreadLength', 'IFCPOSITIVELENGTHMEASURE', R(g.piso)]]); }
    if (x.cls === 'railing') { psets(ent, 'Pset_RailingCommon', [['Height', 'IFCPOSITIVELENGTHMEASURE', R(g.H)]]); qtos(ent, 'Qto_RailingBaseQuantities', [['Length', 'LENGTH', g.L]]); }
    if (x.cls === 'curtain') qtos(ent, 'Qto_CurtainWallQuantities', [['Length', 'LENGTH', g.L], ['Height', 'LENGTH', g.H], ['GrossSideArea', 'AREA', g.area]]);
    if (terreno) qtos(ent, 'BIMVOS_Terreno', [['GrossArea', 'AREA', g.area]]);
  }
  // grelha estrutural: IfcGrid com IfcGridAxis (duas famílias, pelo paralelismo), representação FootPrint
  const grelhas = modelo.elementos.filter((y) => y.cls === 'grid' && (y.eixos || []).length);
  if (grelhas.length) {
    const fp = e(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('FootPrint','Model',*,*,*,*,${ctx},$,.MODEL_VIEW.,$)`);
    for (const gr of grelhas) {
      const P = pav[gr.level] || Object.values(pav)[0];
      const d0 = [gr.eixos[0].b[0] - gr.eixos[0].a[0], gr.eixos[0].b[1] - gr.eixos[0].a[1]], l0 = Math.hypot(...d0) || 1;
      const fam = [[], []], curvas = [];
      for (const ax of gr.eixos) {
        const dd = [ax.b[0] - ax.a[0], ax.b[1] - ax.a[1]], par = Math.abs((d0[0] * dd[1] - d0[1] * dd[0]) / (l0 * (Math.hypot(...dd) || 1))) < 0.05;
        const cv = e(`IFCPOLYLINE((${pt([ax.a[0], ax.a[1]])},${pt([ax.b[0], ax.b[1]])}))`);
        curvas.push(cv);
        fam[par ? 0 : 1].push(e(`IFCGRIDAXIS(${str(ax.nome)},${cv},.T.)`));
      }
      const rep = e(`IFCSHAPEREPRESENTATION(${fp},'FootPrint','GeometricCurveSet',(${e(`IFCGEOMETRICCURVESET((${curvas.join(',')}))`)}))`);
      naCamada(gr, rep);
      const fo = e(`IFCPRODUCTDEFINITIONSHAPE($,$,(${rep}))`);
      const V = fam[1].length ? `(${fam[1].join(',')})` : (x3 ? '()' : '$');
      const ent = e(`IFCGRID(${G(gr.id)},${OH},${str(gr.name || 'Grelha')},$,$,${lugar(P.lp)},${fo},(${fam[0].join(',')}),${fam[1].length ? V : (x3 ? '(' + fam[0][0] + ')' : '$')},$${x3 ? '' : ',.RECTANGULAR.'})`);
      P.itens.push(ent);
    }
  }
  // propriedades personalizadas (Gestor de Propriedades) e classificação: ligadas à entidade do elemento pelo GUID dele
  const atr = doc.atributos;
  if (atr) {
    const comDados = modelo.elementos.filter((x) => (x.props && Object.keys(x.props).length) || (x.classif && Object.keys(x.classif).length));
    const entDe = (id) => { const g = G(id), i = linhas.findIndex((l) => l.includes(`(${g},`) && !/=IFC(REL|PROPERTY|ELEMENTQUANTITY)/.test(l)); return i < 0 ? null : linhas[i].slice(0, linhas[i].indexOf('=')); };
    const sistemas = {}, refs = {};
    for (const x of comDados) {
      const ent = entDe(x.id);
      if (!ent) continue;
      const ps = Object.entries(x.props || {}).map(([pid, v]) => {
        const d = atr.propriedades.find((p) => p.id === pid);
        if (!d) return null;
        const val = d.tipo === 'numero' ? `IFCREAL(${R(v)})` : d.tipo === 'bool' ? `IFCBOOLEAN(${v ? '.T.' : '.F.'})` : `IFCLABEL(${str(String(v))})`;
        return [d.nome, val];
      }).filter(Boolean);
      if (ps.length) {
        const props = ps.map(([k, v]) => e(`IFCPROPERTYSINGLEVALUE(${str(k)},$,${v},$)`));
        const set = e(`IFCPROPERTYSET(${G('pset-prop-' + x.id)},${OH},'BIMVOS_Propriedades',$,(${props.join(',')}))`);
        e(`IFCRELDEFINESBYPROPERTIES(${G('rdp-prop-' + x.id)},${OH},$,$,(${ent}),${set})`);
      }
      for (const [sid, cod] of Object.entries(x.classif || {})) {
        const s = atr.classificacoes.find((c) => c.id === sid);
        if (!s || !cod) continue;
        sistemas[sid] ||= x3 ? e(`IFCCLASSIFICATION('BIMVOS',${str(s.edicao || '')},$,${str(s.nome)})`) : e(`IFCCLASSIFICATION('BIMVOS',${str(s.edicao || '')},$,${str(s.nome)},$,$,$)`);
        const nomeItem = (s.itens.find((it) => it[0] === cod) || [cod, ''])[1];
        const k = sid + '|' + cod;
        refs[k] ||= { ent: x3 ? e(`IFCCLASSIFICATIONREFERENCE($,${str(cod)},${str(nomeItem)},${sistemas[sid]})`) : e(`IFCCLASSIFICATIONREFERENCE($,${str(cod)},${str(nomeItem)},${sistemas[sid]},$,$)`), alvos: [] };
        refs[k].alvos.push(ent);
      }
    }
    for (const [k, r] of Object.entries(refs)) e(`IFCRELASSOCIATESCLASSIFICATION(${G('cls-' + k)},${OH},$,$,(${r.alvos.join(',')}),${r.ent})`);
  }
  if (noTerreno.length) e(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${G('cont-site')},${OH},$,$,(${noTerreno.join(',')}),${site})`);

  for (const [id, P] of Object.entries(pav)) {
    if (P.itens.length) e(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${G('cont-' + id)},${OH},$,$,(${P.itens.join(',')}),${P.ent})`);
  }
  for (const [lid, reps] of Object.entries(porCamada)) {
    const l = (doc.layers || []).find((x) => x.id === lid);
    e(`IFCPRESENTATIONLAYERASSIGNMENT(${str(l ? l.name : lid)},$,(${reps.join(',')}),${str(lid)})`);
  }

  const agora = (opcoes.data || new Date()).toISOString().slice(0, 19);
  const nomeArq = (doc.name || 'projeto').replace(/[^\w\-]+/g, '_') + '.ifc';
  return ['ISO-10303-21;', 'HEADER;',
    `FILE_DESCRIPTION(('ViewDefinition [${ESQUEMAS[esquema].mvd}]'${doc.project?.educacional ? ",'Licenca educacional BIMVOS Studio - uso nao comercial'" : ''}),'2;1');`,
    `FILE_NAME(${str(nomeArq)},'${agora}',(${str(doc.author || '')}),('BIMVOS'),'BIMVOS Studio ${VERSAO}','BIMVOS Studio',${doc.project?.educacional ? "'Educacional'" : "''"});`,
    `FILE_SCHEMA(('${ESQUEMAS[esquema].arquivo}'));`, 'ENDSEC;', 'DATA;', ...linhas, 'ENDSEC;', 'END-ISO-10303-21;', ''].join('\n');
}
