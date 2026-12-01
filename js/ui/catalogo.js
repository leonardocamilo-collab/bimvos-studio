// CATÁLOGO DO BIMVOS STUDIO: a fonte única da estrutura do software.
// Toda ferramenta, comando, grupo, menu, aba do Navegador e painel da Bandeja nasce aqui,
// com o seu lugar, a tecla, a referência (ArchiCAD, SketchUp, Revit, Rhino) e o status:
// pronta = já funciona; senão, a versão em que entra. A interface é montada a partir deste arquivo.

// ---------- Caixa de ferramentas (Toolbox do ArchiCAD: seções Modelagem, Ponto de Vista, Documentação) ----------
// A caixa fica em pé, à esquerda, em duas colunas com nome; cada seção recolhe.
export const GRUPOS = [
  { id: 'selecao', nome: 'Seleção', ferramentas: ['selecionar', 'medir'] },
  { id: 'modelagem', nome: 'Modelagem', ref: 'ArchiCAD · Revit', ferramentas: ['parede', 'laje', 'pilar', 'viga', 'porta', 'janela', 'objeto', 'luminaria', 'cobertura', 'escada', 'guarda', 'cortina', 'claraboia', 'abertura', 'ambiente'] },
  { id: 'sitio', nome: 'Massa e terreno', ref: 'Revit · Massing & Site', ferramentas: ['terreno', 'plataforma', 'subdivisao', 'lote'] },
  { id: 'livre', nome: 'Desenho livre', ref: 'SketchUp · Morph', ferramentas: ['forma', 'empurrar', 'retFace', 'chanfro', 'siga', 'escala'] },
  { id: 'vista', nome: 'Ponto de vista', ref: 'ArchiCAD', ferramentas: ['corte', 'elevacao', 'vistainterna', 'detalhe', 'camera'] },
  { id: 'documentacao', nome: 'Documentação', ref: 'ArchiCAD', ferramentas: ['cota', 'cotanivel', 'cotaraio', 'cotaangulo', 'texto', 'etiqueta'] },
  { id: 'auxiliares', nome: 'Eixos e guias', ref: 'SketchUp', ferramentas: ['eixos', 'guia', 'grelha'] },
  { id: 'parametrico', nome: 'Paramétrico', ref: 'Grasshopper · Rhino', ferramentas: ['nos', 'nurbs'] },
];

// PERFIS DA CAIXA (ambientes de trabalho, como os do ArchiCAD e as bandejas do SketchUp): cada perfil mostra só as seções
// que aquele tipo de trabalho usa. Interiores e Estrutura têm seções próprias.
export const PERFIS_CAIXA = {
  completo: { nome: 'Completo', grupos: null },
  arquitetura: { nome: 'Arquitetura', grupos: ['selecao', 'modelagem', 'livre', 'vista', 'documentacao', 'auxiliares'] },
  interiores: { nome: 'Interiores', grupos: ['selecao', { id: 'interiores', nome: 'Interiores', ref: 'mobiliário e acabamentos', ferramentas: ['objeto', 'ambiente', 'parede', 'porta', 'janela', 'forma', 'siga', 'escala'] }, 'vista', 'documentacao'], biblioteca: true },
  implantacao: { nome: 'Implantação', grupos: ['selecao', 'sitio', 'livre', 'auxiliares', 'documentacao'] },
  estrutura: { nome: 'Estrutura', grupos: ['selecao', { id: 'estrutural', nome: 'Estrutura', ref: 'pilares, vigas e lajes', ferramentas: ['grelha', 'pilar', 'viga', 'laje', 'parede', 'escada'] }, 'vista', 'documentacao'] },
  conceito: { nome: 'Estudo de massa', grupos: ['selecao', 'livre', 'sitio', 'parametrico', 'vista'] },
};

// tecla: atalho; pronta: false → aparece no catálogo e nos menus, desligada, com a versão
export const FERRAMENTAS = {
  selecionar: { nome: 'Selecionar', curto: 'Seta', tecla: 'V', pronta: true },
  forma: { nome: 'Forma', tecla: 'R', pronta: true, desc: 'Retângulo (R), contorno (L) e círculo (C), no chão ou sobre a face de cima de uma forma ou laje no 3D; extrusão, transição e revolução' },
  empurrar: { nome: 'Empurrar/Puxar', curto: 'Puxar', tecla: 'U', pronta: true },
  chanfro: { nome: 'Chanfrar quina da parede', curto: 'Chanfro', pronta: true, desc: 'Corta a 45° a quina da ponta de uma parede, em toda a altura (vai para a planta, o corte e o IFC)' },
  retFace: { nome: 'Retângulo na face da parede', curto: 'Na face', pronta: true, desc: 'Entra na parede e desenha um retângulo numa face lateral; depois o Empurrar/Puxar faz o nicho ou a saliência' },
  siga: { nome: 'Siga-me', pronta: true, desc: 'Varre um perfil por um caminho (SketchUp Follow Me)' },
  escala: { nome: 'Escala', pronta: true, desc: 'Com a seleção: base e fator (2 · 0,5 · 150%)' },
  parede: { nome: 'Parede', tecla: 'W', pronta: true },
  pilar: { nome: 'Pilar', tecla: 'I', pronta: true },
  viga: { nome: 'Viga', tecla: 'G', pronta: true },
  laje: { nome: 'Laje', tecla: 'S', pronta: true },
  cobertura: { nome: 'Cobertura', tecla: 'A', pronta: true, desc: 'Telhado de uma ou várias águas, com inclinação' },
  escada: { nome: 'Escada', pronta: true, desc: 'Reta, em L e em U, degraus por Blondel' },
  guarda: { nome: 'Guarda-corpo', curto: 'Guarda', pronta: true, desc: 'Vidro ou barras, 1,10 m (NBR 14718)' },
  cortina: { nome: 'Parede cortina', curto: 'Cortina', pronta: true, desc: 'Grade de montantes e travessas com perfis de alumínio ou aço' },
  terreno: { nome: 'Terreno', pronta: true, desc: 'Contorno, pontos cotados, importação CSV/TXT/DXF e curvas de nível' },
  plataforma: { nome: 'Plataforma', curto: 'Platô', pronta: true, desc: 'Building Pad: achata o terreno numa cota e mede corte e aterro' },
  subdivisao: { nome: 'Subdivisão', curto: 'Subdiv.', pronta: true, desc: 'Calçada, via ou gramado sobre o terreno, com material próprio' },
  lote: { nome: 'Lote', pronta: true, desc: 'Linha de divisa, recuos, memorial descritivo e envelope de zoneamento' },
  porta: { nome: 'Porta', tecla: 'D', pronta: true },
  janela: { nome: 'Janela', tecla: 'J', pronta: true },
  claraboia: { nome: 'Claraboia', pronta: true, desc: 'Sobre cobertura ou laje · a laje ganha o furo' },
  objeto: { nome: 'Objeto', tecla: 'O', pronta: true, desc: 'Biblioteca de mobiliário e louças' },
  ambiente: { nome: 'Ambiente', tecla: 'Z', pronta: true },
  cota: { nome: 'Cota', tecla: 'H', pronta: true },
  cotanivel: { nome: 'Cota de nível', curto: 'Nível', pronta: true, desc: 'Lê o topo da laje sob o ponto' },
  texto: { nome: 'Texto', pronta: true },
  etiqueta: { nome: 'Etiqueta', pronta: true, desc: 'Rótulo que lê a informação do elemento' },
  corte: { nome: 'Corte', tecla: 'N', pronta: true },
  vistainterna: { nome: 'Vista interna', curto: 'Interna', pronta: true },
  medir: { nome: 'Medir', tecla: 'T', pronta: true },
  eixos: { nome: 'Eixo de trabalho', curto: 'Eixo', tecla: 'Y', pronta: true },
  guia: { nome: 'Linha guia', curto: 'Guia', pronta: true },
  luminaria: { nome: 'Luminária', versao: '0.7', desc: 'Objetos de luz para o estudo de iluminação' },
  abertura: { nome: 'Abertura', pronta: true, desc: 'Vão sem esquadria em parede ou laje (shaft, passagem, vão de escada)' },
  elevacao: { nome: 'Elevação', pronta: true, desc: 'Fachada desenhada à mão, além das quatro automáticas' },
  detalhe: { nome: 'Detalhe', pronta: true, desc: 'Detalhe construtivo: recorte ampliado de um corte ou planta, com desenho 2D, tramas, rótulos, cotas e componentes de detalhe' },
  camera: { nome: 'Câmera', pronta: true, desc: 'Ponto de vista 3D posicionado na planta' },
  cotaraio: { nome: 'Cota radial', curto: 'Raio', pronta: true },
  cotaangulo: { nome: 'Cota de ângulo', curto: 'Ângulo', pronta: true },
  grelha: { nome: 'Sistema de grelha', curto: 'Grelha', pronta: true, desc: 'Eixos estruturais nomeados (A, B, C · 1, 2, 3)' },
  nos: { nome: 'Nós paramétricos', curto: 'Nós', pronta: true, desc: 'Selecione uma parede ou superfície: brises, painéis, atrator, onda' },
  nurbs: { nome: 'Superfície NURBS', curto: 'NURBS', pronta: true, desc: 'Onda, sela, cúpula: dois cantos e a forma' },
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

// ---------- Barra de menus (Arquivo · Edição · Vista · Modelagem · Documentação · Projeto · Janela · Ajuda) ----------
// item: [comando, rótulo, atalho, versão] · '-' separa · ferramenta:id usa o catálogo · marca:chave mostra ✓ (ajudas e painéis)
const ferramentasDe = (g) => GRUPOS.find((x) => x.id === g).ferramentas.map((f) => [`ferramenta:${f}`]);
export const MENUS = [
  { id: 'arquivo', nome: 'Arquivo', itens: [
    ['inicio', 'Início…'], ['novo', 'Novo projeto…', 'Ctrl N'], ['abrir', 'Abrir…', 'Ctrl O'], ['exemplo', 'Abrir o exemplo (casa)'], '-',
    ['salvar', 'Salvar (.bimvos)', 'Ctrl S'], '-',
    ['importarSkp', 'Importar SketchUp (.skp)…'], ['importarIfc', 'Importar IFC…', '', '0.7'], ['importarDwg', 'Importar DWG/DXF…', '', '0.7'], '-',
    ['ifc', 'Exportar IFC (2x3, 4, 4.3)…'], ['pdf', 'Pranchas em PDF…', 'Ctrl P'], ['dxf', 'Exportar DXF (plantas, cortes e fachadas)…'], ['png', 'Salvar imagem da vista'],
  ] },
  { id: 'editar', nome: 'Edição', itens: [
    ['desfazer', 'Desfazer', 'Ctrl Z'], ['refazer', 'Refazer', 'Ctrl Shift Z'], '-',
    ['selTudo', 'Selecionar tudo', 'Ctrl A'], ['selSemelhantes', 'Selecionar semelhantes (mesma classe e tipo)', 'Ctrl Shift A'], ['selInverter', 'Inverter a seleção'], ['selJanela', 'Seleção por retângulo (janela / cruzada)'], ['selPoligono', 'Seleção por polígono (laço)'], ['apagar', 'Apagar', 'Del'], '-', ['definicoes', 'Definições do elemento e favoritos…', 'Ctrl T'], '-',
    ...EDICAO.filter((e) => e !== '|' && e[0] !== 'apagar').map((e) => [`edicao:${e[0]}`, e[1], e[2]]), '-',
    ['criarGrupo', 'Criar grupo', 'Ctrl G'], ['criarComponente', 'Criar componente', 'Ctrl Shift G'], ['editarGrupo', 'Editar grupo ou componente', 'duplo clique'], ['sairGrupo', 'Sair da edição do grupo', 'Esc'],
    ['explodir', 'Explodir'], ['tornarUnico', 'Tornar único'],
  ] },
  { id: 'vista', nome: 'Vista', itens: [
    ['vistaPlanta', 'Planta', 'F2'], ['vista3d', '3D', 'F3'], ['marca:orto', 'Axonometria (projeção paralela)'], ['marca:ocultarResto', 'Ocultar o resto do modelo (na edição de grupo)', 'Ctrl Shift H'], ['marca:ocultarSemelhantes', 'Ocultar os outros componentes iguais'], ['enquadrar', 'Enquadrar tudo', 'Shift Z'], '-',
    ['marca:grade', 'Grade'], ['marca:origem', 'Origem e eixo de trabalho'], ['marca:planoCorte', 'Plano de corte em planta…'], '-',
    ['marca:pontos', 'Encaixe nos pontos (pontas, cantos, centros)'], ['marca:meio', 'Encaixe no meio'], ['marca:intersecao', 'Encaixe na interseção'], ['marca:perp', 'Encaixe perpendicular'], ['marca:centro', 'Encaixe no centro (arcos, pilares)'], ['marca:naParede', 'Encaixe na face e nas arestas'],
    ['marca:eixos', 'Travar nos eixos'], ['marca:guias', 'Guias de alinhamento'], ['marca:passo', 'Passo de 1 cm'], '-',
    ['apagarGuias', 'Apagar as linhas guia do nível'], '-',
    ['at:mvo', 'Opções de vista do modelo…'], ['at:sobre', 'Sobreposição gráfica…'], ['at:canetas', 'Canetas & cores…'], '-',
    ['estilo:cores', 'Estilo do 3D: sombreado com cores'], ['estilo:branco', 'Estilo do 3D: maquete branca'], ['estilo:linhas', 'Estilo do 3D: linhas ocultas'], ['campoVisao', 'Campo de visão (distância focal)…', 'Shift rolagem'], '-',
    ['fundo:branco', 'Fundo do 3D: branco'], ['fundo:ceu', 'Fundo do 3D: céu suave'], ['fundo:cinza', 'Fundo do 3D: cinza claro'], ['fundo:escuro', 'Fundo do 3D: escuro'], ['fundo:cor', 'Fundo do 3D: outra cor…'], '-',
    ['sol', 'Sombras (sol pela data e hora)', 'Shift S'], ['aberturas', 'Abrir e fechar portas e janelas…'], ['analiseSolar', 'Análise solar: radiação, carta solar e ventos…', 'Alt R'], ['salvarVista', 'Salvar a vista atual', 'Alt F7'],
  ] },
  { id: 'modelagem', nome: 'Modelagem', itens: [
    ...ferramentasDe('modelagem'), '-', ...ferramentasDe('livre'), '-', ...ferramentasDe('sitio'), ['importarTerreno', 'Importar terreno (CSV, TXT, DXF)…'], ['loteRumos', 'Lote por rumos e distâncias…'], '-',
    ['niveis', 'Definições de níveis…', 'Ctrl 7'], ['atualizarAmbientes', 'Atualizar ambientes'], ['reconhecer', 'Reconhecer peças selecionadas'], '-',
    ['verificar', 'Verificação do modelo (sobreposições)', '', '0.7'], ...ferramentasDe('parametrico'),
  ] },
  { id: 'documentar', nome: 'Documentação', itens: [
    ...ferramentasDe('vista'), '-', ...ferramentasDe('documentacao'), '-',
    ['planoCorte', 'Plano de corte em planta…'], ['novaFolha', 'Nova prancha'], ['salvarVistaPrancha', 'Salvar vista e pôr na prancha'], ['projetoLegal', 'Montar Projeto legal'], '-',
    ['novoDetalhe', 'Novo detalhe construtivo…'], ['detalhes', 'Detalhes construtivos…'], '-', ['cotarPlanta', 'Cotar a planta (cotas externas)'], ['ambientesAuto', 'Criar ambientes automaticamente'], '-',
    ['quadroAreas', 'Quadro de áreas'], ['quadroEsquadrias', 'Quadro de esquadrias'], ['estatisticas', 'Estatísticas do projeto'], '-',
    ['publicar', 'Publicar…'],
  ] },
  { id: 'projeto', nome: 'Projeto', itens: [
    ['local', 'Local, norte, levantamento e terreno…'], ['localizacao', 'Localização e ponto de levantamento (SIRGAS · UTM)…'], ['niveis', 'Níveis…'], '-',
    ['gestorAtributos', 'Gestor de atributos…'], ['at:tramas', 'Tramas…'], ['materiais', 'Materiais…'], ['at:zonas', 'Categorias das zonas…'], ['at:props', 'Gestor de propriedades…'], ['at:classif', 'Gestor de classificação…'], ['tipos', 'Tipos de parede, laje, esquadria, pilar, viga e perfil…'], ['bibPerfis', 'Biblioteca de perfis: aço, concreto, colunas clássicas…'], ['camadasComb', 'Combinações de camadas…'], '-',
    ['painelObra', 'Orçamento e planejamento (4D/5D)…', 'Alt O'], ['bibliotecaBimvos', 'Biblioteca BIMVOS (objetos paramétricos)…', 'Alt B'], ['novoObjetoBvo', 'Novo objeto paramétrico (roteiro .bvo)…'], '-',
    ['eixoReset', 'Voltar ao eixo do projeto'],
  ] },
  { id: 'janela', nome: 'Janela', itens: [
    ['marca:caixa', 'Caixa de ferramentas'], ['marca:navegador', 'Navegador'], ['marca:bandeja', 'Bandeja'], ['marca:infobox', 'Barra de informações'], ['marca:abas', 'Abas das vistas'], '-',
    ['caixaCompacta', 'Caixa de ferramentas compacta'], ['foco', 'Tela cheia (esconder painéis)', 'Ctrl \\'], '-',
    ['fecharAbas', 'Fechar as outras abas'], '-', ['conectarIA', 'Conectar IA (MCP: Claude, ChatGPT, Cursor)…'],
  ] },
  { id: 'ajuda', nome: 'Ajuda', itens: [
    ['aprendizado', 'Central de aprendizado'], ['atalhos', 'Atalhos de teclado…'], ['catalogo', 'Catálogo de ferramentas'], '-', ['novidades', 'Novidades desta versão'], ['licencas', 'Licenças educacionais…'], ['sobre', 'Sobre o BIMVOS Studio'],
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
