// Modelo BIM do BIMVOS Studio: um documento JSON com níveis, tipos e elementos.
// Tudo é paramétrico: a geometria é sempre refeita a partir destes dados.
//
// Elementos (doc.elements[id]):
//   parede   { id, cls:'wall', level, type, a:[x,y], b:[x,y], bulge (flecha, m; + à esquerda de a→b), height|null, name }
//   laje     { id, cls:'slab', level, type, pts:[[x,y]...], offset (m, topo em relação ao nível) }
//   abertura { id, cls:'opening', wall, type, s (m ao longo da parede, centro), flip, hand }
//   objeto   { id, cls:'object', level, type, p:[x,y], rot (graus), z (m sobre o nível), mirror }
// Paredes, lajes e objetos têm camada (layer), como no ArchiCAD.
// Medidas em metros; x para leste, y para norte, z para cima.

export const CLASSES = {
  wall: { nome: 'Parede', plural: 'Paredes', ifc: 'IfcWall' },
  slab: { nome: 'Laje', plural: 'Lajes', ifc: 'IfcSlab' },
  opening: { nome: 'Abertura', plural: 'Portas e janelas', ifc: 'IfcDoor / IfcWindow' },
  object: { nome: 'Objeto', plural: 'Objetos', ifc: 'IfcFurniture' },
  mesh: { nome: 'Peça importada', plural: 'Peças importadas', ifc: 'IfcBuildingElementProxy' },
  mass: { nome: 'Forma', plural: 'Formas', ifc: 'IfcBuildingElementProxy' },
  column: { nome: 'Pilar', plural: 'Pilares', ifc: 'IfcColumn' },
  beam: { nome: 'Viga', plural: 'Vigas', ifc: 'IfcBeam' },
  zone: { nome: 'Ambiente', plural: 'Ambientes', ifc: 'IfcSpace' },
  section: { nome: 'Corte', plural: 'Cortes', ifc: '' },
  dim: { nome: 'Cota', plural: 'Cotas', ifc: '' },
  roof: { nome: 'Cobertura', plural: 'Coberturas', ifc: 'IfcRoof' },
  stair: { nome: 'Escada', plural: 'Escadas', ifc: 'IfcStair' },
  railing: { nome: 'Guarda-corpo', plural: 'Guarda-corpos', ifc: 'IfcRailing' },
  curtain: { nome: 'Parede cortina', plural: 'Paredes cortina', ifc: 'IfcCurtainWall' },
  terrain: { nome: 'Terreno', plural: 'Terrenos', ifc: 'IfcGeographicElement' },
  pad: { nome: 'Plataforma', plural: 'Plataformas', ifc: 'IfcSlab' },
  subdiv: { nome: 'Subdivisão do terreno', plural: 'Subdivisões do terreno', ifc: 'IfcGeographicElement' },
  lote: { nome: 'Lote', plural: 'Lotes', ifc: '' },
  anot: { nome: 'Anotação', plural: 'Anotações', ifc: '' },
  skylight: { nome: 'Claraboia', plural: 'Claraboias', ifc: 'IfcWindow' },
  guia: { nome: 'Linha guia', plural: 'Linhas guia', ifc: '' },
  grid: { nome: 'Grelha', plural: 'Grelhas', ifc: 'IfcGrid' },
  sweep: { nome: 'Siga-me', plural: 'Peças de Siga-me', ifc: 'IfcBuildingElementProxy' },
  nurbs: { nome: 'Superfície NURBS', plural: 'Superfícies NURBS', ifc: 'IfcBuildingElementProxy' },
  param: { nome: 'Paramétrico', plural: 'Paramétricos', ifc: 'IfcShadingDevice' },
};

// pastas das camadas (como as pastas de camadas do ArchiCAD: Design › Arquitetônico, Estrutural…)
export const PASTA_CAMADA = { 'L-PAR': 'Arquitetura', 'L-LAJ': 'Arquitetura', 'L-COB': 'Arquitetura', 'L-CIR': 'Arquitetura', 'L-FAC': 'Arquitetura',
  'L-EST': 'Estrutura', 'L-MOB': 'Interiores', 'L-AMB': 'Interiores', 'L-COT': 'Documentação', 'L-REF': 'Documentação', 'L-TER': 'Implantação', 'L-FOR': 'Estudo' };
// combinações de camadas prontas (o que fica ligado em cada uma)
export const COMBINACOES_PADRAO = [
  { id: 'CB-TUDO', name: 'Tudo', on: null },
  { id: 'CB-ARQ', name: 'Arquitetura', on: ['L-PAR', 'L-LAJ', 'L-COB', 'L-CIR', 'L-FAC', 'L-EST', 'L-MOB', 'L-AMB', 'L-COT'] },
  { id: 'CB-LEGAL', name: 'Projeto legal', on: ['L-PAR', 'L-LAJ', 'L-COB', 'L-CIR', 'L-FAC', 'L-EST', 'L-AMB', 'L-COT'] },
  { id: 'CB-EST', name: 'Estrutura', on: ['L-EST', 'L-LAJ', 'L-COT'] },
  { id: 'CB-IMP', name: 'Implantação', on: ['L-PAR', 'L-LAJ', 'L-COB', 'L-TER', 'L-COT'] },
];

export const CAMADA_PADRAO = { wall: 'L-PAR', slab: 'L-LAJ', object: 'L-MOB', mass: 'L-FOR', column: 'L-EST', beam: 'L-EST', zone: 'L-AMB', section: 'L-COT', dim: 'L-COT', roof: 'L-COB', stair: 'L-CIR', railing: 'L-CIR', curtain: 'L-FAC', terrain: 'L-TER', pad: 'L-TER', subdiv: 'L-TER', lote: 'L-TER', anot: 'L-COT', skylight: 'L-COB', guia: 'L-REF', grid: 'L-REF', sweep: 'L-FOR', nurbs: 'L-FOR', param: 'L-FAC' };

// categorias de ambiente (cor de fundo na planta)
export const CATEGORIAS_AMBIENTE = [
  ['social', 'Social', '#e8f1dc'], ['intimo', 'Íntimo', '#e3ebf6'], ['servico', 'Serviço', '#f4ecdc'],
  ['molhado', 'Área molhada', '#dcefee'], ['circulacao', 'Circulação', '#efefef'], ['externo', 'Externo', '#edf3e2'],
];

// Materiais de construção, com prioridade de interseção (como no ArchiCAD: o de maior prioridade "corta" o outro)
export const MATERIAIS_PADRAO = [
  ['M-REB', 'Reboco', '#efece6', 300, 'Revestimento'],
  ['M-BC9', 'Bloco cerâmico 9', '#c98f6b', 500, 'Alvenaria'],
  ['M-BC14', 'Bloco cerâmico 14', '#c48a66', 500, 'Alvenaria'],
  ['M-GES', 'Gesso', '#f6f6f3', 250, 'Revestimento'],
  ['M-MON', 'Montante 75', '#d9dde2', 200, 'Estrutura leve'],
  ['M-CON', 'Concreto', '#c9c9c4', 900, 'Estrutura'],
  ['M-CP', 'Contrapiso', '#d8d4cb', 400, 'Piso'],
  ['M-MAD', 'Madeira', '#b98a5e', 350, 'Madeira'],
  ['M-VID', 'Vidro', '#bcd8e6', 100, 'Vidro'],
  ['M-LOU', 'Louça sanitária', '#fbfbfa', 600, 'Louça'],
  ['M-TEC', 'Tecido', '#a7adb4', 50, 'Acabamento'],
  ['M-ACO', 'Aço inox', '#c4c8cc', 800, 'Metal'],
  ['M-TEL', 'Telha cerâmica', '#b8674c', 150, 'Cobertura'],
  ['M-FIB', 'Telha metálica', '#9ea4a8', 150, 'Cobertura'],
  ['M-ALU', 'Alumínio', '#8e949a', 700, 'Metal'],
  ['M-TER', 'Terra e grama', '#a8b98a', 10, 'Terreno'],
  ['M-GRA', 'Grama', '#86a85e', 10, 'Terreno'],
  ['M-CAL', 'Calçada de concreto', '#d3d0c8', 20, 'Piso'],
  ['M-PAV', 'Piso intertravado', '#a29e96', 20, 'Piso'],
  ['M-ASF', 'Asfalto', '#5b5d60', 20, 'Piso'],
  ['M-BRI', 'Brita', '#b5b1a7', 15, 'Terreno'],
];

// Biblioteca de objetos: medidas em metros (largura x profundidade x altura); a forma é paramétrica
export const OBJETOS_PADRAO = [
  // id, categoria, nome, forma, largura, profundidade, altura, classe IFC, material
  ['OB-CAMA-C', 'Dormitório', 'Cama de casal 138', 'cama', 1.38, 1.88, 0.50, 'IfcFurniture', 'M-TEC'],
  ['OB-CAMA-S', 'Dormitório', 'Cama de solteiro 88', 'cama', 0.88, 1.88, 0.50, 'IfcFurniture', 'M-TEC'],
  ['OB-ROUP', 'Dormitório', 'Guarda-roupa 180', 'armario', 1.80, 0.60, 2.20, 'IfcFurniture', 'M-MAD'],
  ['OB-SOFA3', 'Estar', 'Sofá 3 lugares', 'sofa', 2.10, 0.90, 0.85, 'IfcFurniture', 'M-TEC'],
  ['OB-POLT', 'Estar', 'Poltrona', 'sofa', 0.80, 0.80, 0.85, 'IfcFurniture', 'M-TEC'],
  ['OB-RACK', 'Estar', 'Rack 180', 'armario', 1.80, 0.45, 0.55, 'IfcFurniture', 'M-MAD'],
  ['OB-MESA6', 'Jantar', 'Mesa 6 lugares 180 × 90', 'mesa', 1.80, 0.90, 0.75, 'IfcFurniture', 'M-MAD'],
  ['OB-MESA4', 'Jantar', 'Mesa redonda Ø 100', 'mesaRedonda', 1.00, 1.00, 0.75, 'IfcFurniture', 'M-MAD'],
  ['OB-CAD', 'Jantar', 'Cadeira', 'cadeira', 0.45, 0.50, 0.90, 'IfcFurniture', 'M-MAD'],
  ['OB-BANC', 'Cozinha', 'Bancada com cuba 180', 'bancadaCuba', 1.80, 0.60, 0.90, 'IfcSanitaryTerminal', 'M-ACO'],
  ['OB-FOG', 'Cozinha', 'Fogão 4 bocas', 'fogao', 0.55, 0.60, 0.85, 'IfcElectricAppliance', 'M-ACO'],
  ['OB-GEL', 'Cozinha', 'Geladeira', 'geladeira', 0.70, 0.72, 1.85, 'IfcElectricAppliance', 'M-ACO'],
  ['OB-BACIA', 'Banheiro', 'Bacia sanitária com caixa', 'bacia', 0.38, 0.68, 0.78, 'IfcSanitaryTerminal', 'M-LOU'],
  ['OB-LAV', 'Banheiro', 'Lavatório com gabinete 60', 'lavatorio', 0.60, 0.45, 0.85, 'IfcSanitaryTerminal', 'M-LOU'],
  ['OB-BOX', 'Banheiro', 'Box 90 × 90', 'box', 0.90, 0.90, 1.90, 'IfcSanitaryTerminal', 'M-VID'],
  ['OB-TANQ', 'Serviço', 'Tanque', 'lavatorio', 0.55, 0.50, 0.85, 'IfcSanitaryTerminal', 'M-LOU'],
  ['OB-MLAV', 'Serviço', 'Máquina de lavar', 'geladeira', 0.60, 0.65, 0.90, 'IfcElectricAppliance', 'M-ACO'],
  ['OB-MESAT', 'Escritório', 'Mesa de trabalho 140', 'mesa', 1.40, 0.70, 0.75, 'IfcFurniture', 'M-MAD'],
];

// Atualiza projetos antigos para o formato atual sem perder nada
import { migrarAtributos } from './atributos.js';

export function migrar(doc) {
  const n = novoDocumento();
  doc.version = Math.max(doc.version || 1, 2);
  doc.project ||= n.project;
  doc.project.location ||= n.project.location;
  doc.project.survey ||= n.project.survey;
  if (doc.project.northAngle == null) doc.project.northAngle = 0;
  doc.workAxes ||= { origin: [0, 0], angle: 0 };
  doc.layers ||= n.layers;
  for (const l of n.layers) if (!doc.layers.some((x) => x.id === l.id)) doc.layers.push(l);
  for (const l of doc.layers) l.grupo ||= PASTA_CAMADA[l.id] || 'Outras';
  doc.layerCombos ||= n.layerCombos;
  doc.project.planoCorte ??= 1.2;
  doc.materials ||= n.materials;
  for (const m of n.materials) if (!doc.materials.some((x) => x.id === m.id)) doc.materials.push(m);
  doc.curtainTypes ||= n.curtainTypes;
  for (const t of n.openingTypes) if (!doc.openingTypes.some((x) => x.id === t.id)) doc.openingTypes.push(t);
  doc.masters ||= n.masters;
  doc.grafos ||= {};
  doc.objectTypes ||= n.objectTypes;
  doc.columnTypes ||= n.columnTypes;
  doc.views ||= [];
  doc.sheets ||= [];
  doc.project.terreno ||= { area: 0, permeavel: 0 };
  doc.beamTypes ||= n.beamTypes;
  for (const e of Object.values(doc.elements || {})) {
    if (CAMADA_PADRAO[e.cls] && !e.layer) e.layer = CAMADA_PADRAO[e.cls];
  }
  doc.grupos ||= {}; doc.definicoes ||= {};
  for (const gid of Object.keys(doc.grupos)) if (!Object.values(doc.elements).some((e) => e.grupo === gid)) delete doc.grupos[gid]; // grupo vazio some
  doc.zoneCats ||= CATEGORIAS_AMBIENTE.map(([id, nome, cor]) => ({ id, nome, cor }));
  migrarAtributos(doc);
  return doc;
}

export function novoDocumento() {
  return {
    format: 'bimvos-studio', version: 2,
    name: 'Projeto sem título',
    author: '',
    // Local do projeto (como a Localização do Projeto do ArchiCAD e o ShadowInfo do SketchUp)
    project: {
      location: { address: '', city: 'Londrina, PR', country: 'Brasil', lat: -23.3045, lon: -51.1696, alt: 610, tz: -3 },
      northAngle: 0, // graus: o norte verdadeiro girado a partir do eixo y do projeto, anti-horário
      survey: { e: 0, n: 0, z: 0, crs: 'SIRGAS 2000 / UTM 22S', epsg: 31982 }, // ponto de levantamento: a origem do projeto no mundo
      terreno: { area: 0, permeavel: 0 }, // para o Projeto legal (TO, CA, permeabilidade)
      planoCorte: 1.2, // altura do plano de corte da planta, acima do nível
    },
    workAxes: { origin: [0, 0], angle: 0 }, // eixo de trabalho (plano de edição)
    layers: [
      { id: 'L-PAR', name: 'Paredes', grupo: PASTA_CAMADA['L-PAR'], visible: true, locked: false },
      { id: 'L-LAJ', name: 'Lajes e pisos', grupo: PASTA_CAMADA['L-LAJ'], visible: true, locked: false },
      { id: 'L-MOB', name: 'Mobiliário', grupo: PASTA_CAMADA['L-MOB'], visible: true, locked: false },
      { id: 'L-REF', name: 'Referência', grupo: PASTA_CAMADA['L-REF'], visible: true, locked: false },
      { id: 'L-FOR', name: 'Formas (estudo)', grupo: PASTA_CAMADA['L-FOR'], visible: true, locked: false },
      { id: 'L-EST', name: 'Estrutura', grupo: PASTA_CAMADA['L-EST'], visible: true, locked: false },
      { id: 'L-AMB', name: 'Ambientes', grupo: PASTA_CAMADA['L-AMB'], visible: true, locked: false },
      { id: 'L-COT', name: 'Cotas e cortes', grupo: PASTA_CAMADA['L-COT'], visible: true, locked: false },
      { id: 'L-COB', name: 'Cobertura', grupo: PASTA_CAMADA['L-COB'], visible: true, locked: false },
      { id: 'L-CIR', name: 'Escadas e guarda-corpos', grupo: PASTA_CAMADA['L-CIR'], visible: true, locked: false },
      { id: 'L-FAC', name: 'Fachada (pele de vidro)', grupo: PASTA_CAMADA['L-FAC'], visible: true, locked: false },
      { id: 'L-TER', name: 'Terreno', grupo: PASTA_CAMADA['L-TER'], visible: true, locked: false },
    ],
    // pranchas-modelo (mestres do Livro de Leiautes): formato e carimbo
    masters: [['MS-A4V', 'A4 vertical', 'A4V'], ['MS-A3', 'A3 horizontal', 'A3'], ['MS-A2', 'A2 horizontal', 'A2'], ['MS-A1', 'A1 horizontal', 'A1']]
      .map(([id, nome, formato]) => ({ id, nome, formato, escritorio: 'BIMVOS STUDIO', subtitulo: 'Projeto modelado em BIM · bimvos.com.br', responsavel: '', registro: '', proprietario: '' })),
    layerCombos: COMBINACOES_PADRAO.map((c) => ({ ...c, on: c.on ? [...c.on] : null })),
    views: [], // vistas salvas (Mapa de Vistas): câmera 3D, nome
    sheets: [], // Caderno de Pranchas: { id, numero, nome, formato, vistas: [{ id, tipo, ref, escala, x, y }] }
    columnTypes: [
      { id: 'PIL-14x30', name: 'Pilar 14 × 30', shape: 'ret', w: 0.14, d: 0.30, material: 'M-CON' },
      { id: 'PIL-20x20', name: 'Pilar 20 × 20', shape: 'ret', w: 0.20, d: 0.20, material: 'M-CON' },
      { id: 'PIL-20x40', name: 'Pilar 20 × 40', shape: 'ret', w: 0.20, d: 0.40, material: 'M-CON' },
      { id: 'PIL-D30', name: 'Pilar circular Ø 30', shape: 'cir', w: 0.30, d: 0.30, material: 'M-CON' },
      { id: 'PIL-MET', name: 'Pilar metálico 15 × 15', shape: 'ret', w: 0.15, d: 0.15, material: 'M-ACO' },
    ],
    beamTypes: [
      { id: 'VIG-14x30', name: 'Viga 14 × 30', w: 0.14, h: 0.30, material: 'M-CON' },
      { id: 'VIG-14x40', name: 'Viga 14 × 40', w: 0.14, h: 0.40, material: 'M-CON' },
      { id: 'VIG-20x50', name: 'Viga 20 × 50', w: 0.20, h: 0.50, material: 'M-CON' },
      { id: 'VIG-MET', name: 'Viga metálica W200', w: 0.10, h: 0.20, material: 'M-ACO' },
    ],
    // perfis de pele de vidro: montante (mw × md) e travessa (tw × td), modulação padrão
    curtainTypes: [
      { id: 'PC-ALU50', name: 'Alumínio 50 × 150 (stick)', mw: 0.05, md: 0.15, tw: 0.05, td: 0.12, mod: 1.25, trav: 1.5, material: 'M-ALU' },
      { id: 'PC-ALU50L', name: 'Alumínio 50 × 100 (leve)', mw: 0.05, md: 0.10, tw: 0.05, td: 0.08, mod: 1.0, trav: 1.2, material: 'M-ALU' },
      { id: 'PC-STRUC', name: 'Structural glazing 60 × 180', mw: 0.06, md: 0.18, tw: 0.06, td: 0.14, mod: 1.5, trav: 3.0, material: 'M-ALU' },
      { id: 'PC-ACO', name: 'Aço 60 × 200', mw: 0.06, md: 0.20, tw: 0.06, td: 0.16, mod: 1.5, trav: 1.5, material: 'M-ACO' },
    ],
    materials: MATERIAIS_PADRAO.map(([id, name, color, priority, category]) => ({ id, name, color, priority, category })),
    objectTypes: OBJETOS_PADRAO.map(([id, cat, name, shape, w, d, h, ifc, material]) => ({ id, cat, name, shape, w, d, h, ifc, material })),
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
      { id: 'V-80', kind: 'vao', name: 'Vão 80 × 210', width: 0.80, height: 2.10, sill: 0 },
      { id: 'V-150', kind: 'vao', name: 'Passagem 150 × 240', width: 1.50, height: 2.40, sill: 0 },
      { id: 'V-40', kind: 'vao', name: 'Vão de passagem 40 × 40 (shaft)', width: 0.40, height: 0.40, sill: 1.80 },
    ],
    elements: {},
    seq: 1,
  };
}

export class Modelo {
  constructor(doc) {
    this.doc = migrar(doc || novoDocumento());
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
    this.doc = migrar(doc);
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
  tipoPilar(id) { return this.doc.columnTypes.find((t) => t.id === id) || this.doc.columnTypes[0]; }
  tipoCortina(id) { return (this.doc.curtainTypes || []).find((t) => t.id === id) || this.doc.curtainTypes[0]; }
  tipoViga(id) { return this.doc.beamTypes.find((t) => t.id === id) || this.doc.beamTypes[0]; }
  // cota do nível de cima (ou a altura do nível, no último)
  topoNivel(id) {
    const ns = this.niveisOrdenados(), i = ns.findIndex((l) => l.id === id);
    return ns[i + 1] ? ns[i + 1].elevation : ns[i].elevation + ns[i].height;
  }
  tipoObjeto(id) { return this.doc.objectTypes.find((t) => t.id === id) || this.doc.objectTypes[0]; }
  camada(id) { return this.doc.layers.find((l) => l.id === id); }
  material(nomeOuId) { return this.doc.materials.find((m) => m.id === nomeOuId || m.name === nomeOuId); }
  visivel(e) {
    if (e.cls === 'opening') { const w = this.el(e.wall); return w ? this.visivel(w) : true; }
    const l = this.camada(e.layer); return !l || l.visible !== false;
  }
  travado(e) {
    if (e.cls === 'opening') { const w = this.el(e.wall); return w ? this.travado(w) : false; }
    const l = this.camada(e.layer); return !!(l && l.locked);
  }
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
      a: [r4(a[0]), r4(a[1])], b: [r4(b[0]), r4(b[1])], bulge: props.bulge || 0, height: props.height ?? null, name: '', layer: props.layer || CAMADA_PADRAO.wall };
    return id;
  }

  criarLaje(d, pts, props = {}) {
    const id = this.novoId('LAJ');
    d.elements[id] = { id, cls: 'slab', level: props.level || d.levels[0].id, type: props.type || d.slabTypes[0].id,
      pts: pts.map((p) => [r4(p[0]), r4(p[1])]), offset: props.offset ?? 0, name: '', layer: props.layer || CAMADA_PADRAO.slab };
    return id;
  }

  criarAbertura(d, wall, type, s, props = {}) {
    const id = this.novoId({ door: 'POR', window: 'JAN', vao: 'VAO' }[this.tipoAbertura(type).kind] || 'JAN');
    d.elements[id] = { id, cls: 'opening', wall, type, s: r4(s), flip: !!props.flip, hand: props.hand || 'esquerda',
      width: null, height: null, sill: null, name: '' };
    return id;
  }

  criarObjeto(d, type, p, props = {}) {
    const id = this.novoId('OBJ');
    d.elements[id] = { id, cls: 'object', level: props.level || d.levels[0].id, type, p: [r4(p[0]), r4(p[1])], rot: props.rot || 0, z: props.z || 0,
      mirror: !!props.mirror, name: '', layer: props.layer || CAMADA_PADRAO.object };
    return id;
  }

  // forma livre (massa de estudo): contorno no nível, extrudado de z até z + h (h pode ser negativo)
  criarForma(d, pts, props = {}) {
    const id = this.novoId('FOR');
    d.elements[id] = { id, cls: 'mass', level: props.level || d.levels[0].id, pts: pts.map((p) => [r4(p[0]), r4(p[1])]),
      z: props.z || 0, h: props.h || 0, color: props.color || '#e6e4de', name: '', layer: props.layer || CAMADA_PADRAO.mass };
    return id;
  }

  criarPilar(d, p, props = {}) {
    const id = this.novoId('PIL');
    d.elements[id] = { id, cls: 'column', level: props.level || d.levels[0].id, type: props.type || d.columnTypes[0].id, p: [r4(p[0]), r4(p[1])],
      rot: props.rot || 0, height: props.height ?? null, name: '', layer: props.layer || CAMADA_PADRAO.column };
    return id;
  }

  // viga: eixo a→b, topo no nível de cima (offset para baixo/cima)
  criarViga(d, a, b, props = {}) {
    const id = this.novoId('VIG');
    d.elements[id] = { id, cls: 'beam', level: props.level || d.levels[0].id, type: props.type || d.beamTypes[0].id,
      a: [r4(a[0]), r4(a[1])], b: [r4(b[0]), r4(b[1])], offset: props.offset || 0, name: '', layer: props.layer || CAMADA_PADRAO.beam };
    return id;
  }

  // ---------- 0.6: construção ----------
  criarCobertura(d, pts, props = {}) {
    const id = this.novoId('COB');
    d.elements[id] = { id, cls: 'roof', level: props.level || d.levels[0].id, pts: pts.map((p) => [r4(p[0]), r4(p[1])]),
      kind: props.kind || 'quatro', slope: props.slope ?? 30, beiral: props.beiral ?? 0.5, thickness: props.thickness ?? 0.12,
      offset: props.offset || 0, lado: props.lado ?? -1, material: props.material || 'M-TEL', name: '', layer: props.layer || CAMADA_PADRAO.roof };
    return id;
  }
  criarEscada(d, a, dir, props = {}) {
    const id = this.novoId('ESC');
    const u = Math.hypot(dir[0], dir[1]) || 1;
    d.elements[id] = { id, cls: 'stair', level: props.level || d.levels[0].id, a: [r4(a[0]), r4(a[1])], dir: [r4(dir[0] / u), r4(dir[1] / u)],
      kind: props.kind || 'reta', width: props.width ?? 1.2, vira: props.vira || 1, riser: props.riser ?? 0.175, tread: props.tread ?? null,
      height: props.height ?? null, material: props.material || 'M-CON', name: '', layer: props.layer || CAMADA_PADRAO.stair };
    return id;
  }
  criarGuardaCorpo(d, pts, props = {}) {
    const id = this.novoId('GCO');
    d.elements[id] = { id, cls: 'railing', level: props.level || d.levels[0].id, pts: pts.map((p) => [r4(p[0]), r4(p[1])]),
      kind: props.kind || 'vidro', height: props.height ?? 1.1, offset: props.offset || 0, name: '', layer: props.layer || CAMADA_PADRAO.railing };
    return id;
  }
  criarCortina(d, a, b, props = {}) {
    const id = this.novoId('PCT');
    d.elements[id] = { id, cls: 'curtain', level: props.level || d.levels[0].id, type: props.type || d.curtainTypes[0].id,
      a: [r4(a[0]), r4(a[1])], b: [r4(b[0]), r4(b[1])], height: props.height ?? null, offset: props.offset || 0,
      mod: props.mod ?? null, trav: props.trav ?? null, name: '', layer: props.layer || CAMADA_PADRAO.curtain };
    return id;
  }
  criarPlataforma(d, host, pts, props = {}) {
    const id = this.novoId('PLT');
    d.elements[id] = { id, cls: 'pad', host, level: props.level || d.elements[host]?.level || d.levels[0].id, pts: pts.map((p) => [r4(p[0]), r4(p[1])]), z: r4(props.z ?? 0), esp: props.esp ?? 0.3,
      material: props.material || 'M-CON', name: props.name || 'Plataforma', layer: props.layer || CAMADA_PADRAO.pad };
    return id;
  }
  criarSubdivisao(d, host, pts, props = {}) {
    const id = this.novoId('SUB');
    d.elements[id] = { id, cls: 'subdiv', host, level: props.level || d.elements[host]?.level || d.levels[0].id, pts: pts.map((p) => [r4(p[0]), r4(p[1])]), h: props.h ?? 0.03,
      material: props.material || 'M-CAL', name: props.name || 'Calçada', layer: props.layer || CAMADA_PADRAO.subdiv };
    return id;
  }
  criarLote(d, pts, props = {}) {
    const id = this.novoId('LOT');
    d.elements[id] = { id, cls: 'lote', level: props.level || d.levels[0].id, pts: pts.map((p) => [r4(p[0]), r4(p[1])]), name: props.name || 'Lote', lados: props.lados || null,
      recuos: props.recuos || [5, 1.5, 3, 1.5], gabarito: props.gabarito ?? 10, layer: props.layer || CAMADA_PADRAO.lote };
    return id;
  }
  criarTerreno(d, pts, props = {}) {
    const id = this.novoId('TER');
    d.elements[id] = { id, cls: 'terrain', level: props.level || d.levels[0].id, pts: pts.map((p) => [r4(p[0]), r4(p[1]), r4(p[2] ?? props.z ?? 0)]),
      pontos: (props.pontos || []).map((p) => [r4(p[0]), r4(p[1]), r4(p[2])]), equidistancia: props.equidistancia ?? 1, principal: props.principal ?? 5, esp: props.esp ?? 1,
      base: props.base || null, mostrar: true, origem: props.origem || null, name: props.name || '', layer: props.layer || CAMADA_PADRAO.terrain };
    return id;
  }

  // anotações da planta (Documentação): cota de nível, texto, etiqueta, cota radial e de ângulo
  criarAnotacao(d, kind, props = {}) {
    const id = this.novoId({ nivel: 'CNV', texto: 'TXT', etiqueta: 'ETQ', raio: 'CRA', angulo: 'CAN' }[kind] || 'ANO');
    const P = (p) => p && [r4(p[0]), r4(p[1])];
    d.elements[id] = { id, cls: 'anot', kind, level: props.level || d.levels[0].id, p: P(props.p), q: P(props.q), a: P(props.a), b: P(props.b),
      ref: props.ref || null, z: props.z ?? null, txt: props.txt ?? '', tam: props.tam ?? 0.25, rot: props.rot || 0, name: '', layer: props.layer || CAMADA_PADRAO.anot };
    // rótulo: quebras da linha de chamada, conteúdo, ponta e moldura; detalhe: a vista a que pertence
    for (const k of ['conteudo', 'ponta', 'moldura', 'detalhe', 'vista']) if (props[k] != null) d.elements[id][k] = props[k];
    if (props.pts?.length) d.elements[id].pts = props.pts.map(P);
    return id;
  }

  criarClaraboia(d, p, props = {}) {
    const id = this.novoId('CLA');
    d.elements[id] = { id, cls: 'skylight', level: props.level || d.levels[0].id, p: [r4(p[0]), r4(p[1])], w: props.w ?? 0.9, d: props.d ?? 0.9, rot: props.rot || 0,
      host: props.host || null, name: '', layer: props.layer || CAMADA_PADRAO.skylight };
    return id;
  }
  criarNurbs(d, p, w, dd, props = {}) {
    const id = this.novoId('NUR');
    d.elements[id] = { id, cls: 'nurbs', level: props.level || d.levels[0].id, p: [r4(p[0]), r4(p[1])], w: r4(w), d: r4(dd), rot: props.rot || 0,
      nu: props.nu ?? 6, nv: props.nv ?? 6, forma: props.forma || 'onda', amplitude: props.amplitude ?? 0.8, ondas: props.ondas ?? 1, base: props.base ?? 3,
      espessura: props.espessura ?? 0.06, material: props.material || 'M-CON', livre: null, name: '', layer: props.layer || CAMADA_PADRAO.nurbs };
    return id;
  }
  // elemento paramétrico: mostra o resultado vivo de um grafo de nós
  criarParam(d, grafo, props = {}) {
    const id = this.novoId('PRM'), gid = 'G' + d.seq++;
    (d.grafos ||= {})[gid] = grafo;
    d.elements[id] = { id, cls: 'param', level: props.level || d.levels[0].id, grafo: gid, name: grafo.nome || 'Paramétrico', layer: props.layer || CAMADA_PADRAO.param };
    return id;
  }
  criarVarredura(d, caminho, props = {}) {
    const id = this.novoId('SIG');
    d.elements[id] = { id, cls: 'sweep', level: props.level || d.levels[0].id, caminho: caminho.map((p) => [r4(p[0]), r4(p[1])]), fechado: !!props.fechado,
      z: props.z ?? 0, kind: props.kind || 'retangulo', w: props.w ?? 0.15, h: props.h ?? 0.4, lado: props.lado || 'fora', material: props.material || 'M-REB', name: props.name || '', layer: props.layer || CAMADA_PADRAO.sweep };
    return id;
  }
  criarGrelha(d, eixos, props = {}) {
    const id = this.novoId('GRE');
    d.elements[id] = { id, cls: 'grid', level: props.level || d.levels[0].id, eixos: eixos.map((x) => ({ nome: String(x.nome), a: [r4(x.a[0]), r4(x.a[1])], b: [r4(x.b[0]), r4(x.b[1])] })),
      def: props.def || null, name: props.name || 'Grelha estrutural', layer: props.layer || CAMADA_PADRAO.grid };
    return id;
  }
  criarGuia(d, a, b, props = {}) {
    const id = this.novoId('GUI');
    d.elements[id] = { id, cls: 'guia', level: props.level || d.levels[0].id, a: [r4(a[0]), r4(a[1])], b: [r4(b[0]), r4(b[1])], name: '', layer: props.layer || CAMADA_PADRAO.guia };
    return id;
  }

  // furo na laje (shaft, vão de escada): polígono convexo dentro do contorno
  furarLaje(d, lajeId, pts) {
    const s = d.elements[lajeId];
    if (!s) return false;
    (s.furos ||= []).push(pts.map((p) => [r4(p[0]), r4(p[1])]));
    return true;
  }

  criarCorte(d, a, b, props = {}) {
    const id = this.novoId('COR');
    const n = Object.values(d.elements).filter((e) => e.cls === 'section' && e.kind === 'corte').length;
    const letra = String.fromCharCode(65 + (n % 26));
    const elev = props.kind === 'fachada', ne = Object.values(d.elements).filter((e) => e.cls === 'section' && e.kind === 'fachada').length + 1;
    d.elements[id] = { id, cls: 'section', kind: elev ? 'fachada' : props.kind === 'interna' ? 'interna' : 'corte', a: [r4(a[0]), r4(a[1])], b: [r4(b[0]), r4(b[1])], name: props.name || (elev ? `Elevação ${ne}` : `Corte ${letra}${letra}`),
      letra, level: props.level || d.levels[0].id, layer: CAMADA_PADRAO.section };
    return id;
  }

  criarCota(d, a, b, off, props = {}) {
    const id = this.novoId('COT');
    d.elements[id] = { id, cls: 'dim', level: props.level || d.levels[0].id, a: [r4(a[0]), r4(a[1])], b: [r4(b[0]), r4(b[1])], off: r4(off),
      refA: props.refA || null, refB: props.refB || null, layer: CAMADA_PADRAO.dim };
    return id;
  }

  criarAmbiente(d, pts, props = {}) {
    const id = this.novoId('AMB');
    const n = Object.values(d.elements).filter((e) => e.cls === 'zone').length + 1;
    d.elements[id] = { id, cls: 'zone', level: props.level || d.levels[0].id, pts: pts.map((p) => [r4(p[0]), r4(p[1])]),
      name: props.name || `Ambiente ${n}`, number: props.number || String(n).padStart(2, '0'), cat: props.cat || 'social',
      floor: props.floor || '', layer: props.layer || CAMADA_PADRAO.zone };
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
