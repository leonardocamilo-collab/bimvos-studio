// API DO BIMVOS STUDIO (para IA e scripts): o catálogo de comandos, com descrição e parâmetros em JSON Schema.
// É o mesmo arquivo no navegador (js/api.js executa) e no servidor MCP (tools/bimvos-mcp.mjs anuncia as ferramentas),
// como os conectores de IA do Revit, do ArchiCAD e do Rhino. Medidas em metros; pontos [x, y] em planta.

const P2 = { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 3, description: '[x, y] em metros' };
const LISTA_P2 = { type: 'array', items: P2, minItems: 3, description: 'contorno: lista de [x, y] em metros' };
const NIVEL = { type: 'string', description: 'id ou nome do nível (padrão: o nível aberto)' };
const IDS = { type: 'array', items: { type: 'string' }, description: 'ids dos elementos (ex.: PAR-0001)' };

export const CATALOGO_API = [
  // ---------- ler ----------
  { nome: 'info_projeto', descricao: 'Resumo do projeto aberto no BIMVOS Studio: nome, endereço, níveis (cota e altura), quantos elementos de cada classe, tipos disponíveis e versão.', params: {} },
  { nome: 'listar_elementos', descricao: 'Lista os elementos do modelo (id, classe, tipo, nível, nome e a geometria principal). Filtre por classe (wall, slab, column, beam, opening, object, zone, mass, roof, stair, railing, curtain, mesh, param…) e por nível.', params: { classe: { type: 'string' }, nivel: NIVEL, limite: { type: 'number', description: 'máximo de itens (padrão 200)' } } },
  { nome: 'ler_elemento', descricao: 'Todos os dados de um elemento e as quantidades calculadas (comprimento, área, volume, peças).', params: { id: { type: 'string' } }, req: ['id'] },
  { nome: 'listar_tipos', descricao: 'Tipos do projeto por categoria (paredes, lajes, pilares, vigas, esquadrias, objetos, materiais), com o id para usar ao criar.', params: { categoria: { type: 'string', enum: ['paredes', 'lajes', 'pilares', 'vigas', 'esquadrias', 'objetos', 'materiais'] } }, req: ['categoria'] },
  { nome: 'quantitativos', descricao: 'Quantitativos do modelo (como a tabela do Studio): por classe e tipo, com comprimento, área, volume e unidades. Bom para orçamento.', params: { agrupar: { type: 'boolean', description: 'somar por tipo (padrão true)' } } },
  { nome: 'captura_tela', descricao: 'Imagem PNG da vista atual do Studio (para a IA ver o modelo).', params: {} },

  { nome: 'orcamento', descricao: 'Orçamento pelo modelo (5D, o painel Orçamento e planejamento): serviços por pavimento e etapa com quantidade, preço e total; o total medido; a Prévia da obra pelo CUB/m² (Sinduscon-PR) com o que falta modelar; e o prazo do cronograma.', params: { pavimento: { type: 'string' } } },
  { nome: 'definir_precos', descricao: 'Define preços unitários (R$) dos serviços do orçamento. Cada item: servico e unidade exatamente como aparecem em "orcamento" (e codigo, se houver).', params: { precos: { type: 'array', items: { type: 'object', properties: { servico: { type: 'string' }, unidade: { type: 'string' }, codigo: { type: 'string' }, preco: { type: 'number' } }, required: ['servico', 'unidade', 'preco'] } } }, req: ['precos'] },
  { nome: 'cronograma', descricao: 'Cronograma (4D): uma tarefa por etapa e pavimento, com início, fim, dias, folga, caminho crítico e custo. Pode mudar o início da obra, a sequência (casa ou edificio) e as durações.', params: { inicio: { type: 'string', description: 'AAAA-MM-DD' }, sequencia: { type: 'string', enum: ['casa', 'edificio'] }, duracoes: { type: 'object', description: '{ "04|Térreo": 12 }' } } },

  // ---------- criar ----------
  { nome: 'criar_parede', descricao: 'Cria uma parede do ponto a ao ponto b (eixo), no nível. Tipo pelo id (listar_tipos paredes). altura em m (vazio = até o nível de cima). flecha em m faz um arco.', params: { a: P2, b: P2, nivel: NIVEL, tipo: { type: 'string' }, altura: { type: 'number' }, flecha: { type: 'number' } }, req: ['a', 'b'] },
  { nome: 'criar_paredes_contorno', descricao: 'Cria paredes fechadas pelo contorno (um retângulo de casa, por exemplo).', params: { pontos: LISTA_P2, nivel: NIVEL, tipo: { type: 'string' }, altura: { type: 'number' } }, req: ['pontos'] },
  { nome: 'criar_laje', descricao: 'Cria uma laje pelo contorno, com o topo no nível (desnivel em m sobe ou desce).', params: { pontos: LISTA_P2, nivel: NIVEL, tipo: { type: 'string' }, desnivel: { type: 'number' } }, req: ['pontos'] },
  { nome: 'criar_pilar', descricao: 'Cria um pilar no ponto.', params: { p: P2, nivel: NIVEL, tipo: { type: 'string' }, altura: { type: 'number' }, giro: { type: 'number', description: 'graus' } }, req: ['p'] },
  { nome: 'criar_viga', descricao: 'Cria uma viga do ponto a ao ponto b, no topo do nível.', params: { a: P2, b: P2, nivel: NIVEL, tipo: { type: 'string' } }, req: ['a', 'b'] },
  { nome: 'criar_abertura', descricao: 'Põe uma porta, janela ou vão numa parede, com o centro a "posicao" metros do início da parede.', params: { parede: { type: 'string' }, tipo: { type: 'string', description: 'id do tipo de esquadria, ou "porta" / "janela" para o primeiro de cada' }, posicao: { type: 'number' } }, req: ['parede', 'posicao'] },
  { nome: 'biblioteca', descricao: 'Lista os objetos paramétricos da Biblioteca BIMVOS (e os já carregados no projeto): id, nome, categoria, classe IFC e os parâmetros (k, nome, tipo, padrão, mínimo, máximo). Use o id em criar_objeto.', params: { busca: { type: 'string' }, categoria: { type: 'string' } } },
  { nome: 'criar_objeto', descricao: 'Põe um objeto no ponto: um tipo do projeto (listar_tipos objetos) ou um objeto da Biblioteca BIMVOS (id de biblioteca, que é carregado no projeto). Parâmetros da instância em params, ex. { "A": 1.8, "n": 5 }.', params: { tipo: { type: 'string' }, p: P2, nivel: NIVEL, giro: { type: 'number' }, params: { type: 'object' } }, req: ['tipo', 'p'] },
  { nome: 'criar_ambiente', descricao: 'Cria um ambiente (zona com nome e área) pelo contorno.', params: { pontos: LISTA_P2, nome: { type: 'string' }, nivel: NIVEL }, req: ['pontos'] },
  { nome: 'criar_forma', descricao: 'Cria uma massa de estudo (forma) pelo contorno, com altura.', params: { pontos: LISTA_P2, altura: { type: 'number' }, base: { type: 'number' }, nivel: NIVEL }, req: ['pontos', 'altura'] },
  { nome: 'criar_nivel', descricao: 'Cria um nível (pavimento) com nome e cota.', params: { nome: { type: 'string' }, cota: { type: 'number' } }, req: ['nome', 'cota'] },
  { nome: 'criar_parametrico', descricao: 'Cria um elemento paramétrico (programação visual) a partir de um exemplo pronto e, se pedido, assa no modelo.', params: { exemplo: { type: 'string', enum: ['colunata', 'torresAtrator', 'muroOnda', 'pergolado', 'brisesAtrator', 'paineisOnda', 'cascaPontos', 'torreLoft', 'cascaLoft'] }, assar: { type: 'boolean' }, parede: { type: 'string', description: 'para os exemplos de fachada' } }, req: ['exemplo'] },

  // ---------- mudar ----------
  { nome: 'mover', descricao: 'Move elementos (dx, dy em planta; dz sobe ou desce).', params: { ids: IDS, dx: { type: 'number' }, dy: { type: 'number' }, dz: { type: 'number' } }, req: ['ids'] },
  { nome: 'alterar', descricao: 'Muda campos de um elemento: tipo (type), nível (level), altura (height), nome (name), giro (rot), base, z, offset, pontos (a, b, p, pts), operação e abertura de esquadrias (operacao, aberta).', params: { id: { type: 'string' }, campos: { type: 'object' } }, req: ['id', 'campos'] },
  { nome: 'apagar', descricao: 'Apaga elementos (as portas e janelas de uma parede apagada vão junto).', params: { ids: IDS }, req: ['ids'] },
  { nome: 'desfazer', descricao: 'Desfaz o último passo (como Ctrl Z).', params: {} },

  // ---------- vista e arquivos ----------
  { nome: 'vista', descricao: 'Muda a vista do Studio: 3d, planta (de um nível) ou enquadrar tudo; estilo do 3D (cores, branco, linhas); lente em mm.', params: { modo: { type: 'string', enum: ['3d', 'planta', 'enquadrar'] }, nivel: NIVEL, estilo: { type: 'string', enum: ['cores', 'branco', 'linhas'] }, lente_mm: { type: 'number' } } },
  { nome: 'exportar_ifc', descricao: 'Gera o IFC do modelo (2x3, 4 ou 4.3). Devolve o tamanho e as classes; com baixar=true o arquivo é baixado no navegador.', params: { versao: { type: 'string', enum: ['2x3', '4', '4.3'] }, baixar: { type: 'boolean' } } },
  { nome: 'executar_script', descricao: 'Executa JavaScript no Studio com acesso a "studio" (a API), "modelo" e "app". Só funciona se o usuário ligar "Permitir scripts" na janela Conectar IA.', params: { codigo: { type: 'string' } }, req: ['codigo'] },
];

// as ferramentas no formato do MCP (Model Context Protocol)
export function ferramentasMCP() {
  return CATALOGO_API.map((c) => ({ name: c.nome, description: c.descricao, inputSchema: { type: 'object', properties: c.params, ...(c.req ? { required: c.req } : {}) } }));
}
