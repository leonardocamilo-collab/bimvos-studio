# ARQUITETURA DO BIMVOS STUDIO

A regra: nenhuma ferramenta solta. Cada ferramenta, comando e painel tem um lugar fixo no software, como no ArchiCAD e no SketchUp. A estrutura vem antes das ferramentas. Uma ferramenta nova entra num lugar que já existe.

## 1. As áreas da tela (0.6.1: a organização do ArchiCAD)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ B  Arquivo Edição Vista Modelagem Documentação Projeto Janela Ajuda │ nome │ ⌂ ↶ ↷│  MENUS
├──────────────────────────────────────────────────────────────────────────────┤
│ ▣ Parede W │ Alvenaria 14 ▾ │ ⟋ ◠ │ Altura [   ]        ✥ ⧉ ↻ ⊿ ═ ⇥ ✂ ┼ 🗑 │  BARRA DE INFORMAÇÕES + EDIÇÃO
├────────────┬─────────────────────────────────────────────┬───────────────────┤
│ SELEÇÃO    │ [3D · Tudo] [Planta · Térreo] [Fachada Sul] │ NAVEGADOR         │  ABAS DAS VISTAS
│ MODELAGEM  │                                             │ Projeto Vistas    │
│  Parede Laje│                                            │ Pranchas Publicar │
│  Pilar Viga│              ÁREA DE TRABALHO               ├───────────────────┤
│  …         │                                             │ BANDEJA           │
│ DESENHO    │                                             │ Informações       │
│ PONTO VISTA│                                             │ Camadas (pastas)  │
│ DOCUMENTAÇ.│                                             │ Estrutura …       │
├────────────┴─────────────────────────────────────────────┴───────────────────┤
│ Parede │ dica da ferramenta              │ Planta 3D │ Térreo ▾ │ ☀ │ Medida │  BARRA DE STATUS
└──────────────────────────────────────────────────────────────────────────────┘
```

| Área do Studio | No ArchiCAD | No SketchUp | O que tem |
|---|---|---|---|
| Barra de menus | Menus | Menus | Arquivo, Edição, Vista, Modelagem, Documentação, Projeto, Janela, Ajuda. As previstas em cinza, com a versão; ajudas e painéis com ✓ |
| Barra de informações | Info Box | Entity Info (parte) | Ferramenta ou seleção, tipo, nível, camada, método geométrico (reta/arco, retângulo/contorno/vara mágica, reta/L/U…) e a medida principal. À direita, a edição |
| Caixa de ferramentas | Toolbox | Large Tool Set | Em pé, à esquerda, em seções recolhíveis e duas colunas com nome; compacta só com ícones |
| Abas das vistas | Abas de janelas | — | Cada planta, corte, 3D, vista salva ou prancha aberta |
| Navegador | Navigator | Scenes | Os quatro mapas (seção 3), no alto da coluna da direita |
| Bandeja | Propriedades, Info Box, paletas | Default Tray | Informações, Camadas (pastas e combinações), Estrutura, Materiais, Biblioteca, Ambientes, Quantitativos |
| Barra de status | Status e opções rápidas | Status e Measurements | Ferramenta ativa, dica, Planta/3D (F2/F3), nível, sol e a caixa Medida |
| Início | Iniciar o Archicad | Welcome | Modelos de projeto, continuar, abrir, aprendizado e novidades |

A análise completa das telas do ArchiCAD está em [REFERENCIA_ARCHICAD.md](REFERENCIA_ARCHICAD.md).

## 2. Caixa de ferramentas

As seções seguem a Toolbox do ArchiCAD. Cada seção mostra as ferramentas prontas e, em "+ n em breve", as previstas, com a versão.

| Seção | Referência | Prontas | Previstas |
|---|---|---|---|
| Seleção | todos | Seta (V), Medir (T) | — |
| Modelagem | ArchiCAD, Revit | Parede (W), Laje (S), Pilar (I), Viga (G), Porta (D), Janela (J), Objeto (O), Cobertura (A), Escada, Guarda-corpo, Parede cortina, Abertura (parede e laje), Claraboia, Terreno, Ambiente (Z) | Luminária 0.7 |
| Desenho livre | SketchUp, Morph | Forma (R/L/C), Empurrar/Puxar (U), Escala | Siga-me 0.7 |
| Ponto de vista | ArchiCAD | Corte (N), Elevação, Vista interna, Câmera | Detalhe 0.7 |
| Documentação | ArchiCAD | Cota (H), Cota de nível, Cota radial, Cota de ângulo, Texto, Etiqueta | — |
| Eixos e guias | SketchUp | Eixo de trabalho (Y), Linha guia | Sistema de grelha 0.7 |
| Paramétrico | Grasshopper, Rhino | Nós paramétricos, Superfície NURBS | — |

A barra de edição fica à direita da barra de informações e acende quando há algo selecionado. As ferramentas de edição não ficam na caixa, porque agem sobre o que já existe.

## 3. Navegador: os quatro mapas

1. **Projeto** (Project Map): o modelo visto de cada ponto. Plantas por nível (+ cria um nível, dois cliques editam), cortes, fachadas automáticas, perspectiva 3D, listas e quadros vivos (áreas, esquadrias, estatísticas).
2. **Vistas** (View Map): vistas salvas. Cada uma guarda a câmera e as camadas visíveis. Ao abrir uma vista, as camadas voltam como estavam. Dois cliques renomeiam ou apagam.
3. **Pranchas** (Layout Book): o caderno de pranchas, a montagem automática do Projeto legal e, na 0.6, a prancha-modelo (carimbo e moldura).
4. **Publicar** (Publisher): os conjuntos de saída. Caderno em PDF, plantas e cortes avulsos, IFC 2x3/4/4.3, o arquivo .bimvos e a imagem da vista. Na 0.7 entram DWG/DXF e o envio ao SketchUp.

## 4. Organização do código

```
js/
  ui/                  ← a estrutura do software
    catalogo.js        fonte única: grupos, ferramentas (status e versão), edição, atalhos, menus, abas, painéis
    icones.js          62 ícones no desenho das SF Symbols (traço 1,5 pelo invólucro icone())
    menus.js           barra de menus, executarComando(app, ui, id) e o mapa comando → ação
    atalhos.js         atalhos personalizáveis: listaComandos, atalhosPadrao, lerAtalhos (diferença no localStorage), deEvento
    definicoes.js      Definições do elemento (ArchiCAD): seções, miniatura SVG, representação e.repr, favoritos
    caixa.js           caixa de ferramentas em pé (seções, perfis PERFIS_CAIXA, biblioteca do Interiores) e barra de edição
    tipos.js           Projeto → Tipos (paredes com camadas, lajes, esquadrias, pilares, vigas, perfis)
    infobox.js         barra de informações (ferramenta ou seleção, tipo, camada, método, medida)
    abas.js            abas das vistas abertas
    inicio.js          Início: modelos de projeto, continuar, abrir, aprendizado, novidades
    navegador.js       os quatro mapas do Navegador
    bandeja.js         painéis recolhíveis da Bandeja
  app.js               App (estado, vistas, sol, pranchas, exportação) e UI (diálogos e Informações)
  tools.js             as ferramentas (uma classe por ferramenta)
  ferramentasConstrucao.js  Cobertura, Escada, Guarda-corpo, Parede cortina, Terreno
  construcao.js        geometria desses cinco (águas, lances e Blondel, grade, Delaunay e curvas de nível)
  ui/paineis06.js      os painéis de Informações deles (e das anotações), descritos por campos
  geo.js               levantamento: lerPontos (CSV/TXT/XYZ), lerDXF, casco, desbaste, UTM ↔ local, rumos, memorial
  terreno.js           plataforma, subdivisão, corte e aterro (TIN com grade de busca), curvas principais, lote e recuos
  massa.js             pavimentos de massa, modelar pela face, envelope de zoneamento, índices do lote
  grupos.js            grupos e componentes (definições, instâncias, sincronizar, tornar único, explodir)
  ui/sitio.js          importar terreno, localização, lote por rumos, memorial, terreno proposto
  atributos.js         canetas, tramas (linhasTrama), vistas do modelo, sobreposição gráfica, propriedades, classificação
  ui/gestorAtributos.js  Gestor de atributos (abas) · ui/propriedades.js  propriedades e classificação em Informações
  grelha.js            sistema de grelha: eixosGrelha, desenhoGrelha (bolhas), cruzamentosGrelha
  varredura.js         Siga-me: perfis e varredura com meia-esquadria (geometriaVarredura)
  licenca.js           licenças educacionais: códigos, ativação, validade, marca no arquivo
  documentar.js        documentação automática: cotarPlanta, ambientesAutomaticos e cotasAltura (corte)
  anotacoes.js         cota de nível, texto, etiqueta, cota radial e de ângulo: desenho para a tela e o PDF
  ferramentasDocumentacao.js  as ferramentas dessas anotações e a Câmera
  ferramentasAuxiliares.js    Vista interna, Claraboia, Linha guia, Escala, NURBS e Nós
  nurbs.js             superfície B-spline (Cox–de Boor), formas prontas, malha com espessura
  parametrico.js       tipos de nó, avaliação do grafo, geometria do elemento paramétrico, exemplos
  ui/nos.js            editor de nós (gaveta embaixo do desenho)
  model.js             documento, classes, tipos, camadas, materiais
  geom.js · objetos.js · edicao.js · ambientes.js · vistas.js · sol.js
  perfis.js            catálogo de perfis (W/HP Gerdau, I, U, L, Ue, tubos, concreto, ordens clássicas): secaoPerfil, miniaturaPerfil
  geomPerfis.js        pilar e viga de perfil (extrusão com furo) e coluna clássica (revolução com caneluras, volutas, acanto)
  edicaoParede.js      editar a parede por dentro: relevos (nicho/saliência), classificarFace, empurrarFace, retanguloNaFace
  ui/bibliotecaPerfis.js  janela da biblioteca de perfis (famílias, miniaturas, busca, ficha) e tipoDoPerfil
  nosMais.js           nós de programação visual: matemática (expressão segura), listas, geometria e BIM (assar)
  bvo.js               objetos BIMVOS (.bvo): avaliador de expressões, parâmetros, peças, validação, prévia SVG, arquivo
  bibliotecaBimvos.js  os objetos de fábrica da Biblioteca BIMVOS
  biblioteca.js        fontes (BIMVOS, projeto, meus), carregar no projeto, seleção → objeto, propriedades e orçamento
  faces.js             faces como no SketchUp (triângulos coplanares ligados, borda, área, orientação)
  selecaoArea.js       seleção por janela, cruzada e polígono (segmentos de cada elemento na tela)
  obra5dCalc.js        cálculos do 4D/5D do plugin (cronograma, folgas, medição, indicadores, boletim), sem mudança
  obra.js              orçamento pelo modelo: serviços por material, critérios, reforma, resumo, prévia pelo CUB
  ui/painelObra.js     painel Orçamento e planejamento (6 abas), cores e simulação 4D na vista principal
  apiCatalogo.js       catálogo da API (24 comandos, JSON Schema), o mesmo no navegador e no servidor MCP
  api.js               executa a API no modelo aberto (cada comando é um passo do Desfazer)
  ui/conectarIA.js     janela Conectar IA: WebSocket com o servidor MCP, registro, permissões
  ../tools/bimvos-mcp.mjs  servidor MCP (stdio) + WebSocket localhost, sem dependências
  encaixes.js          pontos especiais (interseção, meio, perpendicular, centro, arestas, vértices 3D), cursor inteligente
  pontosModelo.js      pontos do modelo pelo nome (PAR-0001:a), para os nós presos ao modelo
  marcasDetalhe.js     marca do detalhe na vista de origem (recorte, linha, bolha com número e prancha)
  detalhes.js          detalhes construtivos: fundo do corte/planta recortado, componentes de detalhe, PDF
  ui/editorDetalhe.js  editor 2D do detalhe (ferramentas, encaixe, propriedades, recorte, prancha, PDF)
  dxf.js               DXF R12: classe DXF (camadas, POLYLINE, SOLID, TEXT, DIMENSION com bloco *D, BLOCK/INSERT); plantas e cortes lado a lado
  corteVetorial.js     corte/fachada vetoriais: interseção das malhas com o plano (laços de poché) e linhas ocultas por z-buffer em software
  analiseSolar.js      análise solar: EPW, céu claro, céu cumulativo (Tregenza), BVH e raio, amostras, carta solar, rosa dos ventos
  ui/painelSolar.js    painel da análise solar (clima, período, legenda, orientações, fotovoltaico, .csv)
  renderer.js          WebGL2: 3D, planta, corte, sombras
  ifc.js · pdf.js · pranchas.js · svgpdf.js · importar.js
```

### Como entra uma ferramenta nova

1. Em `catalogo.js`, ela já está no grupo, com `versao`. Troque por `pronta: true` e dê a tecla.
2. Escreva a classe em `tools.js` (ativar, mover, clicar, tecla, desativar) e registre-a em `this.lista`.
3. Se ela cria um elemento novo, crie a classe em `model.js` (CLASSES, camada padrão), a geometria em `geom.js`, a exportação em `ifc.js` e o painel em Informações (`painelElemento`).
4. Rode `npm test`. O teste `catalogo.test.js` confere se toda ferramenta pronta existe em `tools.js`, se tem ícone e grupo, e se os atalhos não colidem.

O menu Criar ou Documentar, a caixa, o catálogo (Ajuda) e os atalhos se atualizam sozinhos.
