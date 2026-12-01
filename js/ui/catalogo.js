// CATÁLOGO DO BIMVOS STUDIO: a fonte única da estrutura do software.
// Toda ferramenta, comando, grupo, menu, aba do Navegador e painel da Bandeja nasce aqui,
// com o seu lugar, a tecla, a referência (ArchiCAD, SketchUp, Revit, Rhino) e o status:
// pronta = já funciona; senão, a versão em que entra. A interface é montada a partir deste arquivo.

// ---------- Caixa de ferramentas (como a Toolbox do ArchiCAD e o Large Tool Set do SketchUp) ----------
export const GRUPOS = [
  { id: 'selecao', nome: 'Seleção', ferramentas: ['selecionar'] },
  { id: 'livre', nome: 'Desenho livre', curto: 'Livre', ref: 'SketchUp', ferramentas: ['forma', 'empurrar', 'siga', 'escala'] },
  { id: 'construcao', nome: 'Construção', ref: 'ArchiCAD · Revit', ferramentas: ['parede', 'pilar', 'viga', 'laje', 'cobertura', 'escada', 'guarda', 'cortina', 'terreno'] },
  { id: 'aberturas', nome: 'Aberturas', ferramentas: ['porta', 'janela', 'claraboia'] },
  { id: 'interiores', nome: 'Interiores', curto: 'Interior', ferramentas: ['objeto', 'ambiente'] },
  { id: 'documentacao', nome: 'Documentação', curto: 'Docs', ref: 'ArchiCAD', ferramentas: ['cota', 'cotanivel', 'texto', 'etiqueta', 'corte', 'vistainterna'] },
  { id: 'auxiliares', nome: 'Medição e eixos', curto: 'Medir', ferramentas: ['medir', 'eixos', 'guia'] },
  { id: 'parametrico', nome: 'Paramétrico', curto: 'Param.', ref: 'Grasshopper · Rhino', ferramentas: ['nos', 'nurbs'] },
];

// tecla: atalho; pronta: false → aparece no catálogo e nos menus, desligada, com a versão
export const FERRAMENTAS = {
  selecionar: { nome: 'Selecionar', tecla: 'V', pronta: true },
  forma: { nome: 'Forma', tecla: 'R', pronta: true, desc: 'Retângulo (R), contorno (L) e círculo (C)' },
  empurrar: { nome: 'Empurrar/Puxar', curto: 'Puxar', tecla: 'U', pronta: true },
  siga: { nome: 'Siga-me', versao: '0.7', desc: 'Varre um perfil por um caminho (SketchUp Follow Me)' },
  escala: { nome: 'Escala', versao: '0.6' },
  parede: { nome: 'Parede', tecla: 'W', pronta: true },
  pilar: { nome: 'Pilar', tecla: 'I', pronta: true },
  viga: { nome: 'Viga', tecla: 'G', pronta: true },
  laje: { nome: 'Laje', tecla: 'S', pronta: true },
  cobertura: { nome: 'Cobertura', tecla: 'A', pronta: true, desc: 'Telhado de uma ou várias águas, com inclinação' },
  escada: { nome: 'Escada', pronta: true, desc: 'Reta, em L e em U, degraus por Blondel' },
  guarda: { nome: 'Guarda-corpo', curto: 'Guarda', pronta: true, desc: 'Vidro ou barras, 1,10 m (NBR 14718)' },
  cortina: { nome: 'Parede cortina', curto: 'Cortina', pronta: true, desc: 'Grade de montantes e travessas com perfis de alumínio ou aço' },
  terreno: { nome: 'Terreno', pronta: true, desc: 'Contorno do lote, pontos cotados e curvas de nível' },
  porta: { nome: 'Porta', tecla: 'D', pronta: true },
  janela: { nome: 'Janela', tecla: 'J', pronta: true },
  claraboia: { nome: 'Claraboia', versao: '0.6' },
  objeto: { nome: 'Objeto', tecla: 'O', pronta: true, desc: 'Biblioteca de mobiliário e louças' },
  ambiente: { nome: 'Ambiente', tecla: 'Z', pronta: true },
  cota: { nome: 'Cota', tecla: 'H', pronta: true },
  cotanivel: { nome: 'Cota de nível', versao: '0.6.1' },
  texto: { nome: 'Texto', versao: '0.6.1' },
  etiqueta: { nome: 'Etiqueta', versao: '0.6.1', desc: 'Rótulo que lê a informação do elemento' },
  corte: { nome: 'Corte', tecla: 'N', pronta: true },
  vistainterna: { nome: 'Vista interna', curto: 'Interna', versao: '0.6' },
  medir: { nome: 'Medir', tecla: 'T', pronta: true },
  eixos: { nome: 'Eixo de trabalho', curto: 'Eixo', tecla: 'Y', pronta: true },
  guia: { nome: 'Linha guia', curto: 'Guia', versao: '0.6' },
  nos: { nome: 'Nós paramétricos', curto: 'Nós', versao: '0.7' },
  nurbs: { nome: 'Superfície NURBS', curto: 'NURBS', versao: '0.7' },
};

// ---------- Barra de edição (como a Pet Palette do ArchiCAD) ----------
export const EDICAO = [['mover', 'Mover', 'M'], ['copiar', 'Copiar', 'C'], ['girar', 'Girar', 'Q'], ['espelhar', 'Espelhar', 'K'], '|',
  ['paralela', 'Paralela', 'F'], ['estender', 'Estender', 'E'], ['aparar', 'Aparar', 'X'], ['dividir', 'Dividir', 'B'], '|', ['apagar', 'Apagar', 'Del']];
export const FERR_EDICAO = new Set(['mover', 'copiar', 'girar', 'espelhar', 'paralela', 'estender', 'aparar', 'dividir']);

// atalhos de teclado (ferramentas prontas + edição)
export const ATALHOS = {
  ...Object.fromEntries(Object.entries(FERRAMENTAS).filter(([, f]) => f.pronta && f.tecla).map(([id, f]) => [f.tecla.toLowerCase(), id])),
  ...Object.fromEntries(EDICAO.filter((e) => e !== '|' && e[2].length === 1).map((e) => [e[2].toLowerCase(), e[0]])),
  l: 'forma',
};

// ---------- Barra de menus ----------
// cada item: [id do comando, rótulo, atalho] ou '-' (separador); ferramenta:id usa a ferramenta do catálogo
export const MENUS = [
  { id: 'arquivo', nome: 'Arquivo', itens: [
    ['novo', 'Novo projeto'], ['exemplo', 'Abrir o exemplo (casa)'], ['abrir', 'Abrir…', 'Ctrl O'], '-',
    ['salvar', 'Salvar (.bimvos)', 'Ctrl S'], '-',
    ['importarSkp', 'Importar SketchUp (.skp)…'], ['importarIfc', 'Importar IFC…', '', '0.7'], ['importarDwg', 'Importar DWG/DXF…', '', '0.7'], '-',
    ['ifc', 'Exportar IFC (2x3, 4, 4.3)…'], ['pdf', 'Pranchas em PDF…', 'Ctrl P'], ['png', 'Salvar imagem da vista'],
  ] },
  { id: 'editar', nome: 'Editar', itens: [
    ['desfazer', 'Desfazer', 'Ctrl Z'], ['refazer', 'Refazer', 'Ctrl Shift Z'], '-',
    ['selTudo', 'Selecionar tudo', 'Ctrl A'], ['apagar', 'Apagar', 'Del'], '-',
    ...EDICAO.filter((e) => e !== '|' && e[0] !== 'apagar').map((e) => [`edicao:${e[0]}`, e[1], e[2]]),
  ] },
  { id: 'vista', nome: 'Vista', itens: [
    ['vista3d', '3D', 'P'], ['vistaPlanta', 'Planta', 'P'], ['enquadrar', 'Enquadrar tudo', 'Shift Z'], '-',
    ['sol', 'Estudo de sol e sombras'], ['salvarVista', 'Salvar a vista atual'], '-',
    ['painelNavegador', 'Mostrar/ocultar o Navegador'], ['painelBandeja', 'Mostrar/ocultar a Bandeja'],
  ] },
  { id: 'criar', nome: 'Criar', itens: [
    ...['livre', 'construcao', 'aberturas', 'interiores', 'parametrico'].flatMap((g, i) => [...(i ? ['-'] : []), ...GRUPOS.find((x) => x.id === g).ferramentas.map((f) => [`ferramenta:${f}`])]),
  ] },
  { id: 'documentar', nome: 'Documentar', itens: [
    ...GRUPOS.find((x) => x.id === 'documentacao').ferramentas.map((f) => [`ferramenta:${f}`]), '-',
    ['novaFolha', 'Nova prancha'], ['projetoLegal', 'Montar Projeto legal'], ['publicar', 'Publicar caderno (PDF)'], '-',
    ['quadroAreas', 'Quadro de áreas'], ['quadroEsquadrias', 'Quadro de esquadrias'], ['estatisticas', 'Estatísticas do projeto'],
  ] },
  { id: 'projeto', nome: 'Projeto', itens: [
    ['local', 'Local, norte, levantamento e terreno…'], '-',
    ['materiais', 'Materiais…'], ['tipos', 'Tipos de parede, laje e esquadria…', '', '0.6'], ['camadasComb', 'Combinações de camadas…', '', '0.6'], '-',
    ['eixoReset', 'Voltar ao eixo do projeto'],
  ] },
  { id: 'ajuda', nome: 'Ajuda', itens: [
    ['atalhos', 'Atalhos de teclado'], ['catalogo', 'Catálogo de ferramentas'], ['sobre', 'Sobre o BIMVOS Studio'],
  ] },
];

// ---------- Navegador (como o do ArchiCAD: os quatro mapas ligados entre si) ----------
export const NAVEGADOR = [
  { id: 'projeto', nome: 'Projeto', titulo: 'MAPA DO PROJETO', desc: 'Pontos de vista do modelo: plantas, cortes, fachadas, 3D e listas' },
  { id: 'vistas', nome: 'Vistas', titulo: 'MAPA DE VISTAS', desc: 'Vistas salvas, com a câmera e as camadas de cada uma' },
  { id: 'pranchas', nome: 'Pranchas', titulo: 'CADERNO DE PRANCHAS', desc: 'Folhas com as vistas em escala' },
  { id: 'publicar', nome: 'Publicar', titulo: 'PUBLICADOR', desc: 'Conjuntos de saída: PDF, IFC e o projeto' },
];

// ---------- Bandeja (como a Default Tray do SketchUp) ----------
export const PAINEIS = [
  { id: 'info', nome: 'Informações', ref: 'Info Box · Entity Info', aberto: true },
  { id: 'camadas', nome: 'Camadas', ref: 'Layers · Tags', aberto: true },
  { id: 'estrutura', nome: 'Estrutura', ref: 'Outliner', aberto: false },
  { id: 'materiais', nome: 'Materiais', ref: 'Building Materials · Materials', aberto: false },
  { id: 'biblioteca', nome: 'Biblioteca', ref: 'Components · Library', aberto: false },
  { id: 'ambientes', nome: 'Ambientes', ref: 'Zones', aberto: false },
  { id: 'quantitativos', nome: 'Quantitativos', ref: 'Schedules', aberto: false },
];

// resumo para a documentação e para Ajuda → Catálogo
export function resumoCatalogo() {
  return GRUPOS.map((g) => ({ grupo: g.nome, ref: g.ref || '', ferramentas: g.ferramentas.map((id) => ({ id, ...FERRAMENTAS[id] })) }));
}
