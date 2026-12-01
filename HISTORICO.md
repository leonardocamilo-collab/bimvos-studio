# HISTÓRICO DE VERSÕES · BIMVOS STUDIO

Cada versão registra o que mudou, por quê, e o que muda no manual e no caderno.

## 0.19.0 · 01/12/2026 · Biblioteca BIMVOS: objetos paramétricos (.bvo)

A proposta GDL × 3D Warehouse, na prática. O objeto é um JSON com parâmetros, peças por expressão, classe IFC, propriedades e serviços de orçamento. Formato completo em `docs/BIBLIOTECA.md`.

- **Janela → Biblioteca BIMVOS (Alt B):**
  - Três fontes: BIMVOS (12 objetos de fábrica), No projeto e Meus objetos.
  - Categorias, busca e cartões com a prévia em axonometria.
  - Ao lado, os parâmetros (a prévia muda na hora), as medidas, as propriedades e o orçamento do objeto.
  - "Pôr no projeto" carrega a definição e liga a ferramenta Objeto.
- **Meus objetos:**
  - Salvar a seleção: a geometria vira um objeto de malha que estica por A, B e ZZYZX, como no 3D Warehouse.
  - Novo objeto: pelo roteiro.
  - Importar e exportar .bvo, um objeto ou a lista toda.
- **Roteiro (.bvo):**
  - Editor com a prévia e os erros ao vivo.
  - Peças: caixa, cil, prisma, repetir, se e malha.
  - Variáveis derivadas.
  - Partes: solid, leaf, frame, glass e a nova veg (vegetação, verde no 3D).
  - O avaliador de expressões é próprio (sem `eval`): operadores, comparações, ternário e funções com ângulos em graus.
- **Instância:**
  - O painel mostra os parâmetros; o • marca o que mudou nesta instância.
  - Botões: voltar ao padrão, aplicar a todos deste objeto e editar o roteiro. Salvar o roteiro atualiza o objeto no projeto.
- **IFC:**
  - Novas classes de objeto: IfcLightFixture, IfcCovering e IfcBuildingElementProxy.
  - O Pset `BIMVOS_Parametros` leva os parâmetros e as propriedades. `BIMVOS_Objeto` traz as medidas reais, o id e o autor.
- **Orçamento:** os serviços do objeto entram com as quantidades calculadas (a bancada por metro e por cuba, o painel ripado por m²…).
- **IA (MCP):** comando novo `biblioteca`; `criar_objeto` aceita o id da biblioteca e `params`.
- **Faces nos objetos:** o clique pega a face em qualquer parte do objeto (madeira, metal, vidro).
- Teste novo: `test/v019.test.js`.

## 0.18.1 · 01/12/2026 · Faces como no SketchUp, cores mais fiéis e sombras

Pedido do Leonardo: não conseguia selecionar faces; a parede em edição ficava acinzentada e esverdeada; pediu sombras como nos outros programas.

- **Faces (SketchUp):**
  - A face é o triângulo clicado mais os triângulos coplanares ligados a ele. Duas faces separadas no mesmo plano continuam separadas. Código: `js/faces.js`.
  - Selecionada, a face fica em azul pontilhado, com a borda azul. Sob o cursor, fica em azul claro.
  - O painel mostra a área, a orientação (norte, sul…, topo, base, inclinação) e a cota, com os botões Empurrar/Puxar e Entrar na parede.
  - Dentro da parede (duplo clique) ou de um grupo em edição, o clique da Seta pega a face. Fora deles, o primeiro clique pega o elemento e o segundo, a face. Shift soma faces; Esc limpa.
  - No Empurrar/Puxar, a face que vai ser puxada aparece sob o cursor: a face clicada nas formas e na parede em edição, o topo nas paredes e lajes.
- **Cores:**
  - A parede em edição não ganha mais o tom verde da seleção: só a face fica realçada.
  - A luz deixa o branco branco: a face de costas cai para cerca de 0,82, a de frente chega a cerca de 1,04.
  - O tom da seleção ficou mais leve.
- **Sombras:** Vista → Sombras (Shift S) liga o sol pela data e pela hora do local do projeto (o estudo de sol). A sombra ficou mais macia (PCF 5 × 5). Na sombra, a face fica com a luz azulada do céu; ao sol, fica quente.
- Teste novo: `test/v018b.test.js`.

## 0.18.0 · 01/12/2026 · Empurrar até um ponto, métodos de geometria e de seleção, rótulos editáveis, fundo branco

Pedido do Leonardo, testando a 0.17: o Empurrar/Puxar não pegava o ponto como no SketchUp; faltavam os métodos de geometria e os de seleção (as cotas da vista não se selecionavam); o fundo do 3D estava azulado; os rótulos precisavam de edição (tamanho, fonte, linha de chamada).

- **Empurrar/Puxar até um ponto (SketchUp):** puxando o topo, a face de uma forma ou a face de uma parede, o mouse encaixa num ponto do modelo (vértice, meio, ponta, interseção). A distância vai até o plano que passa por ele. O cursor e o rótulo mostram o ponto ("Até: vértice · 2,00 m") e uma linha tracejada liga o ponto à face.
- **Cotas e rótulos selecionáveis:** o clique na Seta nunca acertava as linhas desenhadas (cotas, rótulos, textos, linhas de corte, guias e eixos). A conta da distância usava o resultado de `closestOnSegment` como ponto, e ele é um objeto, então a distância dava NaN. Corrigido. A cota agora também se pega pelas linhas de chamada e pelo texto.
- **Métodos de seleção (ArchiCAD/AutoCAD):**
  - Retângulo: arrastando para a direita, pega o que fica inteiro dentro (janela, azul contínuo); para a esquerda, o que toca (cruzada, verde tracejado). O arrasto funciona mesmo começando sobre um elemento: a laje cobre a planta, e um clique sem arrastar continua selecionando.
  - Polígono (laço): clique os cantos; Enter ou duplo clique fecha.
  - Valem para o modelo e para o desenho: cotas, rótulos, textos, cortes, guias, eixos. Shift soma à seleção.
  - Edição: Selecionar semelhantes (Ctrl Shift A, mesma classe e tipo) e Inverter a seleção.
  - Código: `js/selecaoArea.js`.
- **Métodos de geometria na Caixa de Informações:**
  - Parede: simples, cadeia, retângulo (quatro paredes; digite "8;10"), retângulo girado (a aresta e depois a largura) e arco.
  - Laje: ganha o retângulo girado.
  - Viga: simples ou cadeia.
- **Rótulos editáveis:**
  - Texto: fonte (Poppins, Barlow, com serifa, monoespaçada, técnica), negrito, itálico, cor, máscara branca e entrelinha.
  - Linha de chamada: reta com quebras, curva ou sem linha; com ou sem ombro; tamanho da ponta; cor e espessura da linha.
  - O texto livre ganha fonte, negrito, itálico, cor e máscara.
  - Na tela e no PDF: cor, espessura, negrito, itálico inclinado e máscara.
- **Fundo do 3D configurável:** branco por padrão. Em Vista → Fundo do 3D: branco, céu, cinza claro, escuro ou outra cor. A névoa acompanha o fundo e a escolha fica salva.
- **Gantt:** as datas do cabeçalho não se sobrepõem mais quando a obra é longa (uma data a cada 1, 2, 3… semanas, conforme a escala).
- Teste novo: `test/v018.test.js` (retângulo girado, janela × cruzada × polígono, estilos e linha de chamada do rótulo).
- **Biblioteca (GDL × 3D Warehouse):** a proposta enviada na conversa fica para a próxima versão.

## 0.17.0 · 01/12/2026 · Orçamento e planejamento (4D/5D), trazido do plugin

Pedido do Leonardo: montar no Studio o painel de orçamento e planejamento do plugin (1.55), com a mesma lógica e interpretação. A regra continua a dele: a base é o que se modela; o 4D, o 5D e a documentação são formas de extrair essa informação.

- **Cálculo do plugin:** `js/obra5dCalc.js` é o `obra5d_calc.js` do plugin, sem mudar a lógica. Traz:
  - tarefas por etapa × pavimento, com as dependências de casa e de edifício, folgas e caminho crítico;
  - custo por elemento e meses da obra;
  - previsto pelo cronograma;
  - medição acumulada e situação de cada elemento;
  - indicadores e boletim.
- **Medição pelo modelo** (`js/obra.js`), como em `quantitativos.rb`:
  - Cada camada de cada parede é medida: o núcleo pelo critério de vãos da alvenaria e do concreto, os revestimentos pelo seu critério.
  - Lajes: área, volume e forma. Pilares e vigas: volume, forma e massa do aço.
  - Esquadrias por unidade. Cobertura pela área inclinada. Escadas, guarda-corpos, pele de vidro e claraboias também entram.
  - Louças e metais por unidade; móveis ficam fora, como no plugin. Brises assados entram por unidade.
  - Acabamentos do ambiente: piso, rodapé, pintura de paredes (com desconto de vãos) e teto.
  - Os serviços padrão de cada material (`SERVICOS_PADRAO`) são os do plugin; os códigos ficam em branco para o escritório preencher (SINAPI ou próprio).
  - Critérios de medição: todos, acima de 2 m², excedente de 2 m² ou nenhum. Vergas e contravergas com transpasse.
  - Reforma: o existente fica fora do custo; o que é a demolir vira demolição mais remoção de entulho (volume × 1,3).
  - Resumo por pavimento, etapa e serviço, com a chave de preço código|serviço|unidade.
- **Prévia da obra** (`orcamento_previo.rb`):
  - CUB/m² Sinduscon-PR de setembro de 2026, com todos os projetos-padrão; o CUB é editável.
  - Área construída pelas lajes.
  - Divisão do CUB por etapa, em cada uma usando o CUB ou o custo do modelo.
  - Itens fora do CUB: fundações, marcenaria, projetos, área externa, climatização, piscina, taxas e construtor.
  - Reserva para imprevistos.
- **Painel** (`js/ui/painelObra.js`, o `painel_obra.html`), com seis abas:
  - Painel: indicadores, custo por etapa e pavimento, curva de desembolso, quadro de áreas.
  - Modelo 4D/5D: indicadores físico-financeiros, mês da medição, cores no modelo por situação, previsto × executado ou etapa, filtro por pavimento, cartão da seleção com medição (100 %, parcial ou tirar do mês), curva S e boletim.
  - Prévia da obra.
  - Orçamento: preços por serviço e critérios.
  - Planejamento: início, sequência, durações, Gantt com caminho crítico e linha de base, simulação 4D.
  - Serviços por material: editar, adicionar, voltar aos iniciais.
  - Exportar para Excel (CSV detalhado e resumo, e o boletim) e Imprimir/PDF.
- **No Studio, o 3D é o próprio modelo:**
  - As cores da medição e a simulação 4D aparecem na vista principal, ao lado do painel (`app.vistaObra`): o que não começou some, o que está em execução fica na cor da etapa, o pronto volta ao material.
  - A seleção é a do Studio nos dois sentidos; clicar numa barra do Gantt seleciona os elementos.
  - O painel se refaz quando o modelo muda, inclusive com Desfazer.
  - Tudo fica no projeto (`doc.obra`) e cada mudança é um passo do Desfazer.
- **IA (MCP):** comandos novos `orcamento`, `definir_precos` e `cronograma` (agora são 27).
- Teste novo `test/v017.test.js` (24).

## 0.16.0 · 01/12/2026 · Assar componentes, IA pelo MCP, 3D mais definido e lente

- **Prévia × Assar** (o Preview e o Bake do Grasshopper):
  - O elemento paramétrico já está no modelo, vivo: aparece no 3D, na planta, nos quantitativos e no IFC (IfcShadingDevice, IfcPlate).
  - **Assar no modelo** congela o resultado em elementos independentes. Isso vale agora para todos os nós que geram geometria (Componente e loft, além dos BIM).
  - Cada peça solta vira um elemento de malha: um brise, um painel, uma ripa (`separarPecas` junta triângulos que se tocam).
  - Cada peça leva material, camada e classe IFC (brise = IfcShadingDevice, painel = IfcPlate, caixa = IfcMember) e o pset BIMVOS_Assado.
  - Na planta aparece o contorno de baixo da peça.
  - A prévia some depois de assar (o botão Prévia volta com ela). Assar de novo substitui as peças e apaga as malhas antigas.
- **API e servidor MCP para IA**:
  - `js/apiCatalogo.js` (24 comandos com JSON Schema) e `js/api.js`, que os executa no modelo aberto, cada um como passo do Desfazer.
  - `tools/bimvos-mcp.mjs`: servidor MCP pelo stdio, sem dependências, com WebSocket próprio em localhost:8787.
  - Janela → **Conectar IA**: status, porta, conectar sozinho, permitir scripts e o registro dos pedidos.
  - `window.bimvos` para scripts no console. Guia em `docs/IA.md`.
  - Comandos: ler o projeto e os tipos; criar paredes (e por contorno), lajes, pilares, vigas, esquadrias, objetos, ambientes, formas, níveis e paramétricos (com assar); mover, alterar (campos permitidos), apagar, desfazer; quantitativos, imagem da tela, vista e lente, IFC; executar_script só com permissão.
- **3D mais definido**:
  - Luz de estúdio: ambiente com céu e chão, luz principal quente e de preenchimento fria. As fachadas ganham tons diferentes, como no sombreado do ArchiCAD e do Revit.
  - Fundo de céu suave no 3D e papel na planta.
  - Arestas mais firmes (80 %), névoa leve da distância e vidro azulado.
  - **Estilos do 3D** em Vista: sombreado com cores, maquete branca e linhas ocultas. O estilo fica salvo.
- **Lente / campo de visão** (o Zoom do SketchUp):
  - Vista → Campo de visão: régua de 8° a 120° e lentes de 14 a 135 mm.
  - **Shift + rolagem** muda a lente com o olho parado; na Medida, digite "24mm" ou "60°".
  - As contas `mmDeFov` e `fovDeMm` ficam em `math.js` (quadro de 36 × 24 mm, vertical).
- Teste novo `test/v016.test.js` (23, com o servidor MCP de ponta a ponta).

## 0.15.0 · 01/12/2026 · Pontos especiais de encaixe, cursor inteligente e pontos de controle nos nós

- **Pontos especiais** (`js/encaixes.js`), além das pontas e do meio das paredes: cantos das faces de paredes e pilares, **interseção** de eixos e faces (paredes, vigas, bordas de lajes, formas, coberturas, platôs, ambientes), **meio** de qualquer aresta, **perpendicular** a partir do ponto base, **centro** de arcos e pilares, **na aresta** (bordas, faces) e, no **3D**, os **vértices** e o meio das arestas das malhas no ar (topo da parede, quina da laje, cumeeira) — só os que se veem (o raio confere com a face debaixo do mouse). Os segmentos e interseções ficam em cache pela versão do modelo. Ligar e desligar em Vista → Ajudas.
- **Cursor inteligente** (como o do ArchiCAD): uma mira fina com o sinal do encaixe — "Mercedes" no vértice, ✓ na aresta, ✓ grosso no elemento, triângulo no meio, X na interseção, ⊥ na perpendicular, círculo no centro, seta na cor do eixo travado. A Seta ganha o ✓ sobre um elemento. Na vista, a marca do encaixe também muda de forma e cor.
- **Pontos de controle nos nós** (os pontos do Grasshopper e do Dynamo, no modelo): com o editor de nós aberto, cada **Ponto** e cada item dos **Pontos de controle** aparece como uma alça no modelo. Arraste com todos os encaixes (↑ sobe pelo eixo azul); a definição atualiza ao vivo e o soltar vira um passo do Desfazer. Solte num ponto de um elemento (ponta ou meio de parede ou viga, centro de pilar ou objeto, vértice de laje, forma ou cobertura) e o ponto fica **preso** a ele (`liga`, "PAR-0001:a"): quando a parede muda, o ponto acompanha. "soltar" no nó desfaz a ligação.
- Nós novos: **Pontos de controle** (lista editável, cada ponto podendo estar preso) e **Pontos do elemento** (os pontos e a curva de um elemento do modelo). Exemplo novo: Superfície por pontos de controle (duas curvas NURBS e loft).
- Correção: malhas grandes do paramétrico (loft fino) estouravam a pilha ao juntar a geometria.
- Teste novo `test/v015.test.js` (20).

## 0.14.0 · 01/12/2026 · Marcas de detalhe, detalhe em DXF, plano de desenho no eixo azul, NURBS e loft nos nós, rótulos no corte

- **Marca de detalhe** (`js/marcasDetalhe.js`): na planta ou no corte de onde o detalhe saiu, o recorte tracejado de cantos arredondados, a linha e a bolha com o número do detalhe em cima e a prancha onde ele está embaixo ("—" enquanto não está numa prancha). Aparece na tela, no PDF (planta e corte vetorial) e no DXF. Duplo clique na bolha ou na borda abre o detalhe. No editor (nada selecionado): mostrar ou ocultar a marca e o lado da bolha. A marca precisa do recorte (F).
- **Detalhe em DXF** (botão DXF no editor): em metros, 1:1, com o fundo do modelo (vista e cortado com poché), uma camada por caneta (A-DET-FINA, -MEDIA, -GROSSA, -EXTRA), as tracejadas e traço-ponto em camadas próprias com o tipo de linha, tramas, textos, rótulos com seta e cotas DIMENSION em centímetros, e o título com a escala. `DXF.cota` aceita a escala dos traços e o valor em cm.
- **Plano de desenho no eixo azul** (como subir uma aresta no SketchUp e continuar lá em cima): numa ferramenta de desenho (Parede, Laje, Forma, Pilar, Viga, Objeto, Siga-me, NURBS, Cobertura, Plataforma), no 3D, ↑ sobe o plano a partir do último ponto: clique na altura ou digite. O aviso azul embaixo mostra o plano; clique nele para voltar ao nível. O que essas ferramentas criam nasce na altura (base da parede e do pilar, topo da laje, z da forma e do objeto).
- **Base de paredes e pilares** (`base`, Informações → Base sobre o nível): Mover na vertical sobe e desce paredes e pilares também. A malha, os vãos e os relevos acompanham; no IFC, o posicionamento local da parede e do pilar sobe junto.
- **Nós NURBS** (nova categoria): Curva NURBS (B-spline pelos pontos de controle, grau e amostras), Copiar curva (subir, andar, girar e escalar por cópia) e **Loft** (superfície entre curvas: passando pelas curvas ou suave, com espessura e material). O loft devolve também a superfície para o Dividir superfície e **assa como elemento NURBS** com a rede de controle 3D (`controle`, `grauU` em `nurbs.js`). Exemplos: Torre torcida e Cobertura em casca.
- **Grupos de nós** (como o Grupo do Grasshopper): Shift + clique escolhe vários nós, Agrupar faz a moldura colorida com nome; arrastar o título move o grupo; × desfaz.
- **Rótulos e textos no corte:** com o corte aberto, as ferramentas Etiqueta e Texto desenham no plano do corte (`vista` na anotação); a ponta fica onde se clicou. Vão para o PDF e o DXF do corte e não aparecem na planta; a Seta seleciona.
- Teste novo `test/v014.test.js` (25); o da 0.13 passa a esperar a parede subindo também.

## 0.13.0 · 01/12/2026 · Eixos e travas, esquadrias que abrem, programação visual, rótulos e detalhes construtivos

- **Eixos X, Y, Z e travas (SketchUp):** setas travam o eixo (→ vermelho X, ← verde Y, ↑ azul Z, ↓ solta), com o aviso colorido embaixo e a reta do eixo inteira na tela; Shift segura o eixo inferido. O eixo azul é inferido sozinho (perto da vertical da base) no Mover/Copiar e no Medir: sobe e desce objetos, massas, lajes, vigas, coberturas, plataformas, perfis e NURBS (`moverVertical`); paredes, pilares e ambientes continuam presos ao nível. A origem mostra o eixo azul no 3D.
- **Esquadrias que abrem:** operação por tipo (Projeto → Tipos) ou por peça (Informações): porta de giro, de duas folhas, de correr, pivotante; janela de correr, maxim-ar, basculante, de abrir, pivotante vertical e fixa. "Aberta" de 0 a 100 % por peça, com animação; Vista → Abrir e fechar portas e janelas move todas de uma vez (sem encher o Desfazer). O IFC leva a operação (SLIDING, DOUBLE_DOOR, SINGLE_PANEL…).
- **Parede no IFC e nos quantitativos:** o corpo é a parede com os chanfros (contorno de base) e as saliências como extrusões a mais no mesmo corpo; os nichos são IfcOpeningElement RECESS ligados por IfcRelVoidsElement; o volume líquido soma e tira os relevos; pset BIMVOS_Parede. Na 0.12 o IFC extrudava o contorno da altura do corte (errado com relevos).
- **Chanfrar quina** (dentro da parede ou ferramenta "Chanfro"): corta a quina da ponta a 45° em toda a altura; entra na malha, na planta, no corte, no IFC e no volume.
- **Programação visual** (`js/nosMais.js`): de 12 para 42 nós — Verdadeiro/Falso, Intervalo, Nível, Contorno do modelo; Expressão (fórmula com x, y, z, i, t e as funções da Math, com bloqueio de código perigoso) e Operação; Aleatório, Item, Sublista, Inverter, Juntar, Quantos; Grade, Pontos por x/y/z, Círculo, Espiral, Senoide, Mover e Girar pontos, Distância, Atrator de pontos, Polilinha, Dividir curva, Retângulos; Caixas; e os nós **BIM** (Pilares em pontos, Paredes pela curva, Lajes e Massas pelo contorno, Objetos em pontos). **Assar no modelo** cria os elementos de verdade, marcados com a origem; assar de novo substitui. Novos exemplos: colunata em arco, torres com atrator, muro em onda, pergolado.
- **Rótulos** (ferramenta Etiqueta, agora um rótulo como o do ArchiCAD): conteúdo automático, tipo, **composição da parede (uma camada por linha)**, material, área, medidas, ambiente, código ou texto livre com campos ({tipo}, {material}, {area}, {espessura}); quebras na linha de chamada (Shift no clique); ponta seta, ponto, traço, xis ou nenhuma; moldura; clique no vazio cria um rótulo livre. Vale na tela, no PDF e no DXF.
- **Detalhes construtivos** (`js/detalhes.js`, `js/ui/editorDetalhe.js`): Documentação → Novo detalhe (ou a ferramenta Detalhe). O fundo vem do corte, da fachada ou da planta, vivo, recortado na área escolhida (F). Editor 2D: linha, polilinha, retângulo, região com trama, texto, rótulo, cota (em centímetros), componentes de detalhe (isolamento, impermeabilização, bloco, madeira, concreto, argamassa, brita, pingadeira, perfil de alumínio, vidro, chumbador, seta de caimento, interrupção, eixo), canetas fina a extra, linha tracejada e traço-ponto, encaixe nas pontas, Shift ortogonal, mover arrastando, Desfazer. Escalas 1:1 a 1:50; vai para as pranchas e para um PDF próprio.
- `desenhoCota` aceita a escala (os traços das cotas do detalhe ficam proporcionais).
- `[hidden]` sempre esconde (painéis com display próprio não sumiam).
- Teste novo `test/v013.test.js` (26).

## 0.12.0 · 01/12/2026 · Perfis brasileiros, colunas clássicas e a parede editada por dentro

- **Catálogo de perfis** (`js/perfis.js`, 184 seções): W e HP laminados da Gerdau (88 bitolas, d × bf × tw × tf da tabela de bitolas), I e U laminados (padrão americano, abas com espessura média), cantoneiras de abas iguais, U enrijecido e U simples formados a frio (NBR 6355), tubos quadrados, retangulares e circulares, seções de concreto (retangular, circular, L e T) e as quatro ordens clássicas (toscana, dórica grega com 20 caneluras de aresta viva, jônica com volutas e 24 caneluras com filete, coríntia com capitel de acanto), nas proporções de Vignola, com êntase no fuste.
- **Geometria** (`js/geomPerfis.js`): pilar e viga extrudados pela seção real (a viga corre pelo eixo, com o topo no nível; tubos com o vazio). Colunas por revolução, com base e plinto, fuste com caneluras e capitel com ábaco. Massa (kg) pela massa linear.
- **Documentação:** planta com o furo dos tubos e o plinto e o ábaco das colunas em projeção; PDF e DXF com o furo (anel em SOLID, trama recortada); IFC com o perfil nomeado (IfcArbitraryProfileDefWithVoids nos tubos), a viga extrudada ao longo do eixo, a coluna clássica em IfcFacetedBrep, o pset BIMVOS_Perfil e a massa (NetWeight).
- **Biblioteca de perfis** (`js/ui/bibliotecaPerfis.js`): Projeto → Biblioteca de perfis, botão nas ferramentas Pilar e Viga e nas Definições do elemento. Famílias com miniaturas da seção, busca ("W 200", "Ue 150", "dórica"), ficha com as medidas e a massa linear; cria o tipo (um por perfil) e o material "Aço estrutural" ou "Pedra", e aplica à seleção ou à ferramenta.
- **Editar a parede por dentro** (`js/edicaoParede.js`): duplo clique numa parede com a Seta (ou a ferramenta "Na face") entra nela; o resto fica translúcido. **R** desenha um retângulo numa face lateral (encaixa nas bordas, nos vãos e nos outros retângulos); **U** puxa o retângulo (saliência: pilastra, friso, peitoril, moldura) ou empurra (nicho, até 1 cm da outra face). A face inteira engrossa ou afina aquele lado; o topo muda a altura; as pontas, o comprimento (os vãos e os relevos ficam no lugar); as bordas de um relevo mudam o tamanho dele. Esc sai.
- **Relevos na geometria da parede:** cada célula da malha tem a profundidade de cada face; os degraus e as tampas saem certos (volume exato). A planta corta os relevos na altura do plano de corte; o corte vetorial, o PDF, o DXF e o IFC seguem a malha.
- Teste novo `test/perfis.test.js` (29).

## 0.11.1 · 01/12/2026 · Os atributos valem em toda a documentação

- **Teste da documentação** (`test/documentacao.test.js`, 22 verificações): para cada atributo do Gestor (canetas, tramas, vistas do modelo, sobreposição, combinação e regra, representação do elemento) muda-se o valor e confere-se o efeito na planta em PDF, no corte em PDF, no DXF e nas vistas do caderno de pranchas.
- O **corte vetorial do PDF** passou a usar os mesmos atributos da planta: o conjunto de canetas (contorno cortado, projeção, mobiliário, esquadrias, trama, poché), a vista do modelo (poché cheio, trama do material do núcleo ou só contorno), a sobreposição gráfica ativa (cor, linha e tracejado das regras) e a representação de cada elemento. Na 0.11.0 o corte saía sempre em cinza.
- O **DXF** também: a cor de cada camada vem da caneta do conjunto ativo (ACI mais próximo); o poché e a trama seguem a vista do modelo; a sobreposição e o fundo próprio do elemento entram como cor no SOLID.
- **Botão da análise solar** na barra de baixo, ao lado do estudo de sol (ícone do sol com o quadriculado colorido), e atalho **Alt R**.

## 0.11.0 · 01/12/2026 · Análise solar, cortes vetoriais e DXF completo

- **Análise solar** (`js/analiseSolar.js`, `js/ui/painelSolar.js`, Vista → Análise solar): método do céu cumulativo (Robinson e Stone, o do Ladybug e do Radiance), com os 145 trechos de Tregenza. Cada ponto das faces (amostras de 1 m, 50 cm ou 25 cm) soma os trechos de céu que enxerga, pelo cosseno, com raios contra o modelo inteiro numa BVH. Saem a radiação (kWh/m² no período) e as horas de sol direto (limiar de 120 W/m² da OMM). O reflexo do chão (albedo 0,2) só conta para quem vê o céu.
- Clima: arquivo EPW (EnergyPlus), inclusive o .zip do climate.onebuilding.org, aberto no próprio navegador. Sem arquivo, usa um céu claro estimado (Meinel), avisando que dá valores acima do real. O EPW fica guardado no navegador, fora do arquivo e do Desfazer.
- Painel com período (ano, verão, inverno, cada mês), faixa de horas, legenda (escala de tudo ou só das fachadas), média da seleção, médias por orientação de fachada (só as faces externas), potencial fotovoltaico da cobertura (ou da laje mais alta), exportar .csv, **carta solar** estereográfica e **rosa dos ventos** do EPW. O mapa some quando o modelo muda.
- Renderizador: camada da análise com cor por vértice.
- **Corte e fachada vetoriais** (`js/corteVetorial.js`): o plano corta as malhas (laços fechados = poché) e as arestas além do plano passam por um z-buffer em software (linhas ocultas removidas). No PDF, cortes e fachadas saem vetoriais por padrão (escolha "Imagem com cores" no diálogo para o desenho antigo); o caderno de pranchas também.
- **DXF completo** (`js/dxf.js`, Arquivo → Exportar DXF…): plantas e cortes/fachadas escolhidos, lado a lado, com títulos. Cotas como DIMENSION com o bloco anônimo *D (editáveis no CAD); mobiliário (por tipo e espelhamento) e componentes como BLOCK e INSERT; poché em SOLID; tramas dos materiais e da representação em camadas …-TRAMA; textos com acento no formato \U+00E9; tabelas de tipos de linha, estilo de texto e de cota.
- Teste novo `test/analise.test.js` (25). 429 verificações.

## 0.10.0 · 01/12/2026 · Atalhos, Definições do elemento, perfis da caixa e DXF

- **Atalhos de teclado personalizados** (`js/ui/atalhos.js`): todo comando tem atalho, incluindo as ferramentas, a edição, todos os itens de menu e as marcas da Vista. O editor (Ajuda → Atalhos de teclado) tem busca, Gravar (captura a combinação), remover, exportar e importar (.json) e voltar ao padrão. Fica guardado no navegador como diferença do padrão. Os menus mostram o atalho do usuário. Ctrl, Alt e F valem também com o Início aberto.
- **Ocultar o resto do modelo** (Vista, Ctrl Shift H) e **Ocultar componentes semelhantes** na edição de grupo/componente, como no SketchUp. Desligado, o resto fica translúcido (0.9.1).
- **Definições do elemento** (`js/ui/definicoes.js`, Ctrl T, botão na barra de informações ou duplo clique na ferramenta), como o diálogo de definições do ArchiCAD: miniatura isométrica com a trama, árvore com Geometria e posicionamento, Planta e corte, Modelo e Classificação e propriedades. Com seleção, aplica aos elementos; sem seleção, vira o padrão da ferramenta (os elementos novos nascem com ele).
- **Representação por elemento** (`e.repr`): linha, espessura, trama e fundo do contorno cortado; linha, espessura e trama em vista; tipo de linha (tracejada, pontilhada, traço-ponto) e cor no 3D. Vale no PDF e na tela. A ordem é: sobreposição gráfica, depois a representação do elemento, depois a caneta e o material.
- **Favoritos** com miniatura, no projeto ou na biblioteca pessoal (do navegador).
- **Perfis da caixa de ferramentas:** Completo, Arquitetura, Interiores (seção própria e a biblioteca de mobiliário por categoria na caixa), Implantação, Estrutura e Estudo de massa.
- **DXF da planta** (`js/dxf.js`): AutoCAD R12 ASCII, camadas por classe e pela camada do modelo, cor ACI (a da representação, quando há), tipos de linha, textos dos ambientes e eixos.
- **Roadmap** (`docs/ROADMAP.md`): idiomas, desktop com login, licença e atualização assinada, DWG, plugins, IA, análise solar e de vento, orçamento SINAPI e 4D.
- Teste novo `test/definicoes.test.js` (13). 405 verificações.

## 0.9.1 · 01/12/2026 · Modelagem livre mais a fundo e prancha de situação

- **Desenhar sobre a face** (SketchUp): no 3D, a Forma reconhece a face de cima de uma forma, laje ou plataforma sob o cursor e desenha no plano dela (o encaixe trabalha na cota da face). A forma nova nasce na cota da face; U e a distância a puxam dali.
- **Massa por transição** (Revit: Blend): o topo é a base escalada, girada e deslocada — torre afunilada, torcida (fatiada em 16) ou inclinada. Volume exato por integração (tronco de pirâmide confere).
- **Massa por revolução** (Revit: Revolve): perfil girado em volta do centro da base — cúpula, cone, torre com cúpula, hiperboloide ou perfil digitado (r ; z | r ; z…).
- Pavimentos de massa, paredes e lajes pela face usam a seção da massa em cada nível; cobertura pela face usa o topo (e não cria quando a forma fecha em ponta).
- **Edição de grupo/componente** com o resto do modelo translúcido e as arestas apagadas (como o SketchUp esmaece).
- **Situação e implantação**: nova vista do modelo (lote com 6 m de entorno, terreno, recuos tracejados e cotados, projeção dos pavimentos e da cobertura). O Projeto legal começa por essa prancha, com o quadro de índices, quando há lote; a área do terreno vem do lote se não foi informada.
- Recuos valem para o lado na ordem do lote, em qualquer sentido (o lote por rumos sai no sentido horário).
- Teste novo `test/massa.test.js` (12).

## 0.9.0 · 01/12/2026 · Massa e terreno do Revit, grupos e componentes do SketchUp

Por quê: a modelagem livre do SketchUp (puxar, grupo, componente) junto com o terreno e a massa do Revit, que precisam aceitar o levantamento real, georreferenciado.

**Terreno (Revit Toposolid)**
- **Importar terreno** (Modelagem → Importar terreno): CSV, TXT, XYZ (x, y, z nos três primeiros números; aceita "ponto; E; N; cota" de estação total e vírgula decimal) e DXF ASCII com POINT, LINE, LWPOLYLINE com elevação, POLYLINE 3D e 3DFACE, escolhendo as camadas (Revit: "Adicionar pontos das camadas selecionadas"). Duplicados ficam com a maior cota e o desbaste em grade limita os pontos (Revit: 10.000; aqui 2.500 por padrão), sem perder a borda.
- **Ponto de levantamento** (Projeto → Localização): datum SIRGAS 2000, fuso UTM (EPSG 31978 a 31985), E/N/cota do ponto 0 ; 0 e norte verdadeiro; "especificar coordenadas num ponto". Coordenadas UTM viram locais automaticamente. IFC 4: IfcProjectedCRS + IfcMapConversion.
- **Plataforma** (Building Pad): achata o terreno numa cota, com espessura e material, e mede corte, aterro e saldo contra a superfície original. IfcSlab .BASESLAB.
- **Subdivisão** (Sub-Divide): calçada, via, gramado seguindo a superfície, com altura e material (novos: grama, calçada, intertravado, asfalto, brita).
- **Terreno proposto** (Graded Region): copia o existente como proposto (fase nova), o existente sai da vista e fica tracejado em planta; corte, aterro e saldo (bota-fora ou empréstimo) contra o existente.
- **Curvas principais** a cada N curvas, mais grossas e rotuladas na cota real (com a cota do levantamento). Em planta e no PDF, recortadas no quadro da prancha.
- **Lote** (Property Line): desenhado ou **por rumos e distâncias** (rumo N 82°30'00" E ou azimute), com erro de fechamento e precisão; confrontantes por lado; rumo e distância em cada lado e vértices V1…Vn na planta e no PDF; **memorial descritivo** com N/E, azimute, rumo, distância e confrontante, em texto e CSV.

**Massa (Revit Massing)**
- **Pavimentos de massa**: área, pé-direito, volume e fachada por nível (o nível do topo não gera pavimento, como no Revit).
- **Modelar pela face**: paredes pela face (face externa na face da massa, por pavimento), lajes pelos pavimentos, cobertura pela face de cima, pele de vidro pela face e "Edifício pela massa" de uma vez.
- **Envelope de zoneamento**: o lote recuado (frente, laterais, fundos) até o gabarito; o painel do lote mostra projeção, taxa de ocupação, área dos pavimentos e CA das massas dentro dele.

**SketchUp**
- **Grupos e componentes**: Ctrl+G cria grupo, Ctrl+Shift+G cria componente; clicar seleciona o grupo inteiro; duplo clique entra para editar (faixa "Editando…"), Esc ou clicar fora sai. Copiar um componente cria outra instância; editar uma instância atualiza todas ao sair; girar e mover levam a base; tornar único, explodir, grupo em componente, mais uma instância. Os membros seguem sendo elementos BIM normais (IFC, quantitativos e plantas não mudam).
- **Empurrar/Puxar nas faces laterais** da forma: clique na lateral e puxe; as faces vizinhas mantêm a inclinação.
- Testes novos: `test/terreno.test.js` (42) e `test/grupos.test.js` (17).

## 0.8.0 · 30/11/2026 · Atributos e representação (Opções → Atributos do Elemento do ArchiCAD)

Por quê: até aqui o mesmo modelo saía sempre com a mesma cara. No ArchiCAD, canetas, tramas, opções de vista do modelo e sobreposição gráfica fazem o mesmo modelo virar estudo, aprovação ou executivo sem duplicar nada.
- **Canetas & cores** (`js/atributos.js`): conjuntos por papel (corte, poché, trama, camadas, esquadria, projeção, mobiliário, cota, eixo, símbolo), peso em mm de papel. Padrões: Arquitetura 1:100, Executivo 1:50, Tons de cinza, Apresentação (cores da BIMVOS).
- **Tramas**: hachuras vetoriais em mm de papel recortadas no polígono (par-ímpar, aceita côncavo): alvenaria, concreto, cruzada, terra, isolante, madeira, pontilhado, vidro, cheio, vazio. Cada material tem a sua (sugerida pela categoria).
- **Opções de vista do modelo**: Estudo preliminar, Aprovação, Executivo, Leiaute e Completo. Controlam corte (trama · cheio · contorno), camadas da composição da parede, mobiliário, ambientes, cotas, eixos e anotações. Valem na tela e no PDF.
- **Sobreposição gráfica**: regras "se classe / externa / reforma / estrutural, então fundo e linha"; combinações Cor conceitual, Tons de cinza, Estrutural e Reforma. Novo estado **Reforma** em cada elemento (barra de informações): a construir, existente, a demolir — vermelho, cinza e amarelo tracejado, como pedem as prefeituras. Na tela pinta o 3D e o corte em planta.
- Barra de baixo com três seletores (vista do modelo · sobreposição · canetas), como os do ArchiCAD; cada vista de prancha pode ter os seus. O **Projeto legal** usa Aprovação e, se houver elementos de reforma, a sobreposição Reforma.
- **Gestor de atributos** (Projeto → Gestor de atributos): abas Canetas, Tramas (com amostra), Materiais (trama, prioridade), Zonas (categorias editáveis), Vistas do modelo, Sobreposição (regras e combinações), Propriedades, Classificação e Transferir (exportar/importar .json entre projetos).
- **Propriedades personalizadas**: definições por grupo e tipo (texto, número, sim/não, lista) e alcance por classe; aparecem em Informações e vão para o IFC em BIMVOS_Propriedades.
- **Classificação**: sistemas de classificação por elemento; "Classes IFC" vem pronto e o "ABNT NBR 15965" vem vazio para importar (CSV "código;nome" ou o XML de classificação do ArchiCAD). Não embutimos a tabela da norma: ela é da ABNT e há versões com codificações diferentes; cada empresa ou contratante importa a sua. IFC: IfcClassification, IfcClassificationReference e IfcRelAssociatesClassification.
- Paredes externas reconhecidas pela área construída (um lado fora). Renderizador: poché por elemento.
- Teste novo `test/atributos.test.js` (28 verificações; 326 no total).

## 0.7.2 · 30/11/2026 · Grelha, Siga-me, cotas de altura no corte e licenças educacionais

- **Sistema de grelha** (Eixos e guias → Grelha, `js/grelha.js`): espaçamentos em x (eixos 1, 2, 3…) e em y (A, B, C…), aceitando "4 4 3,5" e "3x4"; rotação, origem e avanço. Já abre preenchido pelos eixos das paredes do nível (ignorando eixos a menos de 1,20 m). Opção de pilares em todos os cruzamentos. A grelha vale para todos os níveis, os cruzamentos e os eixos viram encaixe ("Eixo 2-B", "No eixo 3"), os nomes se editam em Informações. PDF: traço-ponto e bolhas. IFC: IfcGrid com IfcGridAxis em representação FootPrint (IFC4: .RECTANGULAR.).
- **Siga-me** (Desenho livre → Siga-me, `js/varredura.js`): um perfil varrido por um caminho com meia-esquadria nos cantos. Perfis: retângulo, rodapé, platibanda com rufo, cornija, calha em U, meio-fio, tubo. Com forma, laje, cobertura, ambiente, guarda-corpo ou guia selecionados, corre pelo contorno deles; sem seleção, clica-se o caminho (fecha no primeiro ponto, Enter deixa aberto). Lado por dentro ou por fora. Entra no quantitativo (comprimento, volume) e no IFC (proxy com o perfil).
- **Cotas de altura no corte** (`cotasAltura` em `js/documentar.js`): corrente geral à esquerda (níveis, topo das paredes e lajes cortadas) e, em cada esquadria cortada pela linha, peitoril · altura · verga. Saem na prancha e no PDF.
- **Licenças educacionais** (Ajuda → Licenças, `js/licenca.js`): aluno e professor por 12 meses, instituição até 31/12 com assentos; código EDU-A/P/I-XXXX-XXXX-CC com dígito de controle; o professor gera os códigos da turma e baixa o CSV. Como no ArchiCAD Education, todo projeto salvo, publicado ou exportado recebe a marca permanente "Licença educacional · uso não comercial" no rodapé das pranchas e no cabeçalho do IFC. Protótipo offline: a validação pelo servidor da BIMVOS vem com a versão online.
- Teste novo `test/grelha.test.js` (34 verificações; 298 no total).

## 0.7.1 · 30/11/2026 · Documentação automática: planta cotada e ambientes

Por quê: a auditoria do Projeto legal mostrou que a planta saía sem cotas e o quadro de áreas vazio quando o modelo não tinha ambientes.
- **Documentação → Cotar a planta:** correntes externas nas quatro fachadas (cantos, vãos das esquadrias, faces das paredes internas que chegam na fachada) e a total, a 0,90 m e 1,45 m da face. As cotas levam `auto: true` e são refeitas a cada vez, sem duplicar.
- **Documentação → Criar ambientes automaticamente:** varre a área construída, acha cada espaço fechado por paredes e pilares e cria o ambiente; o nome vem do mobiliário (bacia/box → Banheiro, fogão/geladeira → Cozinha, cama → Dormitório, sofá + mesa → Estar e jantar). Não repete ambientes existentes.
- **Projeto legal** roda as duas antes de montar as pranchas: a planta sai cotada e o quadro de áreas preenchido.
- Verificado: o "m²" no PDF está certo (WinAnsi \262); o que parecia falha era o rasterizador de teste.
- Módulo novo `js/documentar.js`; teste `test/documentar.test.js` (11 verificações, 264 no total).
- Fica para a próxima: cotas de altura no corte (o corte ainda é imagem), planta de cobertura e de situação.

## 0.7.0 · 30/11/2026 · Paramétrico: superfície NURBS e nós (fachada paramétrica)

Pedido do Leonardo: seguir para a 0.7, o lado Grasshopper e Rhino do Studio.

- **Superfície NURBS** (`js/nurbs.js`):
  - B-spline de grau 3 com vetor de nós uniforme fixado nas pontas (base de Cox–de Boor);
  - a rede de controle é uma grade sobre um retângulo, com as formas onda, ondas cruzadas, sela e cúpula;
  - amplitude, ondas, base e espessura; de 4 a 10 pontos em cada direção;
  - malha com espessura, área e volume, planta com o contorno, IFC como proxy.
- **Nós paramétricos** (`js/parametrico.js` e o editor `js/ui/nos.js`), com 12 tipos de nó:
  - Entrada: Número com deslizador, Ponto, Parede, Superfície;
  - Lógica: Série, Atrator, Onda, Remapear;
  - Geometria: Dividir parede, Dividir superfície;
  - Componente: Brises, Painéis perfurados.
  - Listas combinadas com números, como no Grasshopper; o grafo é avaliado com memória e não trava em ciclos.
- **Editor de nós** numa gaveta embaixo do desenho:
  - a vista 3D sobe para não ficar coberta;
  - paleta, fios em curva, arrastar e ligar, deslizador com o modelo ao vivo (soltar vira um passo do Desfazer);
  - resumo de cada saída;
  - três exemplos prontos: brises com atrator, painéis perfurados em onda, brises na superfície NURBS.
- **Elemento paramétrico** no modelo, que mostra o resultado do grafo e acompanha a parede ou a superfície de origem. Entra nos quantitativos e no IFC (IfcShadingDevice para brises, IfcPlate para painéis; proxy no 2x3).
- **Dividir parede** acha sozinho a face externa.
- **Testes:** `test/parametrico.test.js` (21 verificações): vetor de nós, partição da unidade, cantos, superfície plana com área exata, onda, sela, divisão da parede pelo lado de fora, atrator, remapear, brises, painéis, listas, ciclo, elemento vivo, desfazer, parede apagada, IFC nos três esquemas.

## 0.6.4 · 30/11/2026 · Vista interna, claraboia, linha guia e escala

Pedido do Leonardo: seguir. Entraram as quatro ferramentas que ainda estavam "em breve" na caixa.

- **Vista interna:** um clique no ambiente gera as quatro elevações interiores, nomeadas pelo norte, enquadradas no ambiente, em "Elevações interiores" e com o símbolo na planta.
- **Claraboia:**
  - sobre cobertura, seguindo a água;
  - sobre laje, abrindo o furo;
  - caixilho de 15 cm e vidro;
  - IfcWindow SKYLIGHT (2x3: IfcWindow).
- **Linha guia:** infinita e tracejada, por dois pontos ou ponto e ângulo. Encaixe no cruzamento de guias, no cruzamento da guia com uma parede e na própria guia. Vista → Apagar as linhas guia do nível.
- **Escala:** base e fator (2 · 0,5 · 150%) ou referência e novo comprimento. As esquadrias acompanham a parede, e as formas crescem também na altura.
- **Correção:** o corte criado depois de uma elevação ou vista interna continua recebendo a letra seguinte da sequência dos cortes.
- **Testes:** `test/auxiliares.test.js` (14 verificações) — nomes e direção das vistas internas, quadro, norte girado, claraboia na água e na laje, IFC 2x3 e 4, guia, escala da parede com a janela e da forma.

## 0.6.3 · 30/11/2026 · Abertura, Tipos e pranchas-modelo

Pedido do Leonardo: seguir. A 0.6.3 fecha o que a caixa e os menus ainda mostravam como "em breve" na Modelagem e na Documentação.

- **Abertura**, com dois métodos na barra de informações:
  - **na parede:** vão sem esquadria, em três tipos (Vão 80 × 210, Passagem 150 × 240, Shaft 40 × 40); no IFC é só o IfcOpeningElement;
  - **na laje:** furo para shaft ou vão de escada. A laje é subtraída furo a furo (sólido fechado, volume exato), mostra o X de vazio em planta, desconta a área e vai ao IFC com IfcArbitraryProfileDefWithVoids.
- **Tipos** (Projeto → Tipos…):
  - seis abas: paredes, lajes, esquadrias, pilares, vigas e perfis de pele de vidro;
  - edição na tabela, contagem de usos, novo, duplicar e apagar (só sem uso);
  - **camadas da parede** por material, com a espessura somada.
- **Pranchas-modelo** (mestres):
  - A4 vertical (formato novo), A3, A2 e A1;
  - o carimbo passa a vir do mestre: escritório, linha de baixo, responsável técnico com registro (CAU/CREA) e proprietário;
  - a prancha escolhe o mestre em Informações, e o Navegador mostra quantas pranchas usa cada um.
- **Arquivos antigos** ganham os tipos de vão e os mestres ao abrir.
- **Roteiro:** Vista interna, Claraboia, Linha guia e Escala marcadas para a 0.6.4.
- **Testes:** `test/vaos.test.js` (15 verificações) — vão sem esquadria, laje com dois furos (área, volume, planta, quantitativos), IFC 2x3 e 4, camadas da parede, migração, mestre por prancha e por formato, carimbo no PDF, A4 vertical.

## 0.6.2 · 30/11/2026 · Documentação e Ponto de vista completos

Pedido do Leonardo: seguir. Entraram as ferramentas que a caixa já mostrava nas seções Documentação e Ponto de vista.

- **Anotações** (classe nova `anot`, em `js/anotacoes.js`), desenhadas na planta e no PDF e selecionáveis pelo traço ou pelo texto:
  - **Cota de nível:** lê o topo da laje sob o ponto (ou o nível) e se atualiza; dá para fixar o valor;
  - **Texto:** altura em metros do desenho e rotação;
  - **Etiqueta:** lê a informação do elemento (tipo, medidas, peitoril, área, espelho e piso, inclinação) e acompanha as mudanças;
  - **Cota radial:** raio das paredes curvas;
  - **Cota de ângulo:** vértice e dois lados.
- **Elevação:** o Corte sem cortar; entra em Fachadas, ao lado das quatro automáticas. Os cortes continuam com as letras A, B, C…
- **Câmera:** o olho e a direção, na planta → vista 3D a 1,60 m, guardada no Mapa de Vistas com as camadas; o símbolo aparece na planta.
- **Axonometria:** projeção paralela no 3D (Navegador → 3D → Axonometria ou Vista → Axonometria), já num ângulo isométrico.
- Mover, Girar, Espelhar e Copiar valem para as anotações.
- A barra de informações mostra o tipo de anotação; em Informações, cada uma tem os seus campos.
- **Roteiro:** Abertura, Tipos e Pranchas-modelo passaram para a 0.6.2+ (marcados 0.6.2 no catálogo).
- **Testes:** `test/anotacoes.test.js` (16 verificações): cota de nível na laje e fora dela, sinal, texto girado, etiquetas que acompanham o tipo, raio de 5,00 m, ângulo de 90°, mover, elevação sem corte, letra dos cortes, câmera no olho, PDF com as anotações.

## 0.6.1 · 30/11/2026 · A organização do ArchiCAD, os ícones da Apple

Pedido do Leonardo: analisar as 17 telas do ArchiCAD 29 que ele enviou, tirar o que funciona para o Studio e redesenhar os ícones no estilo Apple. A análise, tela por tela, está em `docs/REFERENCIA_ARCHICAD.md`.

- **Tela reorganizada como a do ArchiCAD:**
  - **barra de informações** abaixo dos menus, como a Info Box: ferramenta ou seleção, tipo, nível, camada, método geométrico e medida principal, com a edição à direita;
  - **caixa de ferramentas em pé**, à esquerda, com as seções Seleção, Modelagem, Desenho livre, Ponto de vista, Documentação, Eixos e guias e Paramétrico, em duas colunas com nome; as previstas ficam em "+ n em breve"; há um modo compacto;
  - **abas das vistas abertas** acima do desenho;
  - **coluna da direita**: o Navegador em cima e a Bandeja embaixo;
  - **barra de status** com Planta/3D, nível, sol e Medida.
- **Menus como os do ArchiCAD:**
  - Arquivo, Edição, Vista, Modelagem, Documentação, Projeto, Janela, Ajuda;
  - **Vista:** ajudas de desenho com ✓ (grade, origem, encaixe nos pontos, no meio e na face da parede, trava nos eixos, guias, passo de 1 cm), guardadas no navegador;
  - **Janela:** mostrar e esconder cada painel, caixa compacta, tela cheia (Ctrl+\\), fechar as outras abas;
  - atalhos **F2** (planta), **F3** (3D), **Alt+F7** (salvar a vista), **Ctrl+7** (níveis), **Ctrl+N** (novo), **Ctrl+O** (abrir).
- **Vara mágica** na Laje (espaço interno) e na Cobertura (face externa das paredes).
- **Definições de níveis** numa tabela: nome, cota, pé-direito, novo nível acima ou abaixo, apagar nível vazio.
- **Plano de corte em planta** ajustável (antes fixo em 1,20 m).
- **Atualizar ambientes:** refaz o contorno de todos os ambientes pelas paredes.
- **Salvar vista e pôr na prancha.**
- **Vistas salvas** guardam planta, corte ou 3D, sempre com as camadas, em pastas.
- **Pranchas em pastas** (o Projeto legal já separa em Plantas, Cortes, Fachadas e Quadros) e **pranchas-modelo** marcadas para a próxima versão.
- **Publicar** em conjuntos, com o botão Publicar.
- **Camadas em pastas** (Arquitetura, Estrutura, Interiores, Documentação, Implantação, Estudo), com olho por pasta e **combinações de camadas** (cinco prontas e ⊕ para guardar a atual).
- **Início**, como a tela de abertura do ArchiCAD:
  - quatro modelos de projeto: em branco, casa térrea, lote 12 × 30, edifício de 4 pavimentos;
  - continuar, com miniatura do projeto;
  - abrir, importar SketchUp, aprendizado e novidades.
- **Ícones redesenhados** no estilo das SF Symbols:
  - 62 ícones;
  - grade de 24, traço único de 1,5 e pontas redondas, aplicados por um invólucro só;
  - monocromáticos, brancos sobre o grafite quando ativos.
- **Encaixes novos:** cantos de cobertura, guarda-corpo e terreno, pontas da parede cortina e pé da escada.
- **Testes:** `catalogo.test.js` ganhou 5 verificações (menus como os do ArchiCAD, ferramentas nos menus, ajudas, painéis, seções da caixa e ícones sem traço próprio).

## 0.6.0 · 30/11/2026 · Construção: cobertura, escada, guarda-corpo, parede cortina e terreno

Pedido do Leonardo: seguir para a 0.6. As cinco ferramentas entraram nos lugares que a 0.5.1 tinha reservado no grupo Construção.

- **Cobertura (A):**
  - quatro águas, duas águas, uma água ou plana;
  - inclinação em %, beiral, espessura, base e material (telha cerâmica ou metálica);
  - geometria: cada água é um plano que sobe da linha das paredes, e o telhado é o envelope de baixo desses planos, recortado no contorno do beiral;
  - em planta: beiral, cumeeira e espigões;
  - área inclinada exata (projeção ÷ cos α).
- **Escada:**
  - reta, em L ou em U, com patamar;
  - degraus calculados pelo desnível: espelho alvo de 17,5 cm e piso por Blondel (63 a 65 cm);
  - laje (waist) de 12 cm sob os degraus;
  - planta com pisos, linha de percurso, círculo de saída e seta de chegada.
- **Guarda-corpo:** em cadeia; vidro com corrimão ou barras com vão de até 11 cm; 1,10 m (NBR 14718); montantes a cada 1,5 m, no máximo.
- **Parede cortina:**
  - grade de montantes e travessas com vidro;
  - quatro perfis (alumínio 50 × 150, alumínio leve, structural glazing, aço), cada um com a sua modulação;
  - quantidades: painéis, metros de montante e de travessa.
- **Terreno:**
  - contorno do lote com cotas nos cantos e pontos cotados;
  - triangulação de Delaunay e curvas de nível na planta;
  - área, superfície e volume acima da cota 0.
- **Em todos os cinco:**
  - prévia do elemento pronto enquanto se desenha;
  - painel em Informações;
  - quantitativos;
  - camadas novas (Cobertura, Escadas e guarda-corpos, Fachada, Terreno);
  - materiais novos (telhas, alumínio, terra);
  - Mover, Girar, Espelhar e Copiar funcionam;
  - IFC nos três esquemas: IfcRoof, IfcStair, IfcRailing, IfcCurtainWall e IfcGeographicElement (proxy no 2x3) no IfcSite.
- **Arquivos antigos:** ganham as camadas, os materiais e os perfis novos ao abrir.
- **Caixa de ferramentas:** botões mais compactos e rótulos curtos nos grupos, para caber com as ferramentas novas.
- **Correção de roteiro:** Cota de nível, Texto e Etiqueta passaram para a 0.6.1.
- **Testes:** `test/construcao.test.js` (35 verificações), com a cumeeira, a área inclinada, o cálculo da escada, os sólidos fechados, a grade da cortina, Delaunay, as curvas de nível, a edição e o IFC nos três esquemas.

## 0.5.1 · 30/11/2026 · Estrutura do software

Pedido do Leonardo: antes de mais ferramentas, organizar o software como o ArchiCAD e o SketchUp. Nada de ferramentas soltas: cada uma com o seu lugar.

- **Catálogo único** (`js/ui/catalogo.js`): grupos, ferramentas (prontas e previstas, com a versão do roteiro), barra de edição, atalhos, menus, abas do Navegador e painéis da Bandeja. A interface é montada a partir dele.
- **Barra de menus:** Arquivo, Editar, Vista, Criar, Documentar, Projeto, Ajuda. Os comandos futuros aparecem em cinza com a versão (Importar IFC/DWG 0.7, Tipos e Combinações de camadas 0.6).
- **Caixa de ferramentas em grupos**, como a Toolbox do ArchiCAD:
  - Desenho livre, Construção, Aberturas, Interiores, Documentação, Medição e eixos, Paramétrico;
  - cada grupo abre o seu catálogo completo (▾).
- **Navegador com os quatro mapas:** Projeto, Vistas, Pranchas, Publicar.
  - O Mapa do Projeto ganhou Listas e quadros (áreas, esquadrias, estatísticas) que abrem ao vivo.
  - As vistas salvas guardam as camadas visíveis e as restauram ao abrir. Dois cliques renomeiam ou apagam.
  - Publicar reúne o caderno em PDF, o IFC 2x3/4/4.3, o .bimvos e a imagem.
- **Bandeja à direita**, como a Default Tray do SketchUp:
  - Informações (o antigo inspetor) sempre em cima;
  - Camadas, Estrutura (Outliner: nível → classe → elemento, com seleção), Materiais, Biblioteca (escolher um móvel já ativa Objeto), Ambientes, Quantitativos;
  - cada painel abre e fecha, e o estado é lembrado.
- **Opções rápidas** (3D/Planta, nível, sol) e **barra de status** (ferramenta ativa, dica, Medida).
- **Ajuda:** Catálogo de ferramentas e Atalhos de teclado.
- **Código:** a interface saiu do `app.js` para `js/ui/` (catálogo, ícones, menus, caixa, navegador, bandeja).
- **Documentação:** `docs/ARQUITETURA.md` com o mapa ArchiCAD/SketchUp → Studio e o passo a passo para entrar uma ferramenta nova.
- **Testes:** `test/catalogo.test.js` (12 verificações): toda ferramenta pronta existe, tem ícone e grupo, e os atalhos não colidem.

## 0.5.0 · 30/11/2026 · Caderno de Pranchas, quadros e Projeto legal

Pedido do Leonardo: o estudo de sol e depois a 0.5.

- **Caderno de pranchas** no Mapa do Projeto:
  - cada prancha recebe plantas, cortes, fachadas e quadros, cada um na sua escala, arrastáveis;
  - o carimbo mostra **INDICADA** quando as escalas variam;
  - prancha com número, nome e formato (A4 a A1).
- **Prévia fiel:** um conversor próprio lê o conteúdo PDF que geramos e o desenha em SVG, então a tela é o PDF.
- **Quadros vivos:**
  - áreas (com piso e total);
  - esquadrias (agrupadas por tipo e medidas);
  - estatísticas do projeto.
- **Área construída:** pelo contorno externo das paredes (projeção com as paredes, encaixada nas faces; exata na casa: 10,19 × 7,69 = 78,36 m²). Muros soltos ficam de fora.
- **Índices:** TO, CA e taxa de permeabilidade, com o terreno em Projeto → Local.
- **Montar Projeto legal:**
  - um clique gera o caderno numerado: plantas numa escala comum, quadros, cortes e fachadas de dois em dois, e o quadro de esquadrias;
  - rodar de novo refaz só essas pranchas.
- **Publicar caderno:** PDF único, com as plantas em vetor e os cortes e fachadas a 200 dpi.
- **Por dentro:** o gerador de PDF foi dividido em peças reutilizáveis (planta, imagem, quadro, título, norte, escala gráfica, carimbo) e aceita várias imagens por página.
- **Testes:** `test/pranchas.test.js` (17 verificações), com a área construída exata, os índices, as vistas sem sobreposição, o caderno em PDF e a prévia SVG.

## 0.4.1 · 30/11/2026 · Estudo de sol

- **Posição do sol** pelo algoritmo da NOAA:
  - entra a latitude, a longitude, o fuso, a data e a hora do projeto;
  - saem a altura, o azimute, o nascer, o pôr e o meio-dia solar;
  - conferido com a referência da NOAA (São Paulo, 21/6, 9h: 24,5° e 47,5° NE).
- **Sombras reais** no 3D, por mapa de sombras de 2048 px com suavização, e um chão para recebê-las.
- **Painel do sol:** data, atalhos de verão, equinócio e inverno, hora e animação do dia.
- A direção do sol segue o **norte verdadeiro** do projeto.
- **Testes:** `test/sol.test.js` (11 verificações).

## 0.4.0 · 30/11/2026 · Vistas: Mapa do Projeto, cortes, fachadas e cotas

Pedido do Leonardo: seguir para a 0.4.

- **Mapa do Projeto**, como o Navegador do ArchiCAD:
  - plantas por nível (os níveis passam a ser editados aqui);
  - cortes;
  - quatro fachadas automáticas, com o nome pelo norte verdadeiro;
  - perspectiva e **vistas salvas** (câmera 3D).
- **Corte** (N):
  - linha com o lado para onde se olha;
  - corte **vivo**: o renderizador ganhou um plano de corte em qualquer direção (antes só cortava na horizontal), com poché no que é cortado;
  - linhas e cotas de nível;
  - as fachadas são vistas sem corte.
- **Cota** (H) **presa ao modelo**:
  - encaixa em pontas de parede, centros de pilar e bordas de vão;
  - se a parede ou o vão mudam, a cota acompanha;
  - **Cotar a parede** gera a cadeia com os trechos e o total;
  - o texto nunca fica de cabeça para baixo.
- **Pranchas:**
  - as plantas ganham cotas (texto girado na linha) e linhas de corte com a letra;
  - **pranchas de corte e fachada**: a vista renderizada a 200 dpi, em escala exata (1:50 automática na casa), com as linhas de nível em vetor e o carimbo;
  - o carimbo virou uma função só, usada por todas as pranchas.
- **Testes:** `test/vistas.test.js` (15 verificações), com as cotas que acompanham o modelo e a prancha com a imagem JPEG.
- **Fica para a próxima:** estudo de sol e sombras; cortes em vetor (hoje vão como imagem); vistas internas.

## 0.3.1 · 30/11/2026 · Pilar, viga e ambiente

Pedido do Leonardo: seguir o desenvolvimento das ferramentas (o teste do plugin fica para depois).

- **Pilar** (I): 5 tipos (retangulares, circular e metálico), do nível ao de cima, com rotação. Na planta é cheio, porque é cortado.
- **Viga** (G): em cadeia, 4 tipos, com o topo no nível de cima; tracejada na planta.
- **Ambiente** (Z), a zona do ArchiCAD:
  - um clique dentro das paredes acha o contorno pelas faces internas;
  - a grade de 2,5 cm é encaixada nos cantos e nas linhas das faces, então a área é exata em salas ortogonais e giradas;
  - os vãos não vazam e os pilares soltos são descontados;
  - o modo contorno (L) serve para áreas sem parede;
  - tem nome, número automático, categoria com cor, piso, área útil, perímetro, pé-direito e volume.
- **Quadro de áreas** no painel lateral, com o total do nível; rótulos com nome e área na planta.
- **Camadas novas:** Estrutura e Ambientes.
- **IFC (2x3, 4 e 4.3):**
  - IfcColumn e IfcBeam, com material e quantidades;
  - IfcSpace agregado ao pavimento, com Qto_SpaceBaseQuantities (NetFloorArea) e o piso no Pset_SpaceCommon.
- **Pranchas:**
  - fundo da categoria e nome e área de cada ambiente, sobre um fundo branco;
  - pilares cheios e vigas tracejadas.
- **Testes:** `test/estrutura.test.js` (20 verificações). Inclui a área exata de cada cômodo da casa de exemplo e o número de atributos no IFC.
- **Manual e caderno:** seções Pilar, Viga e Ambiente; exercício 14.

## 0.3.0 · 30/11/2026 · Forma livre, empurrar/puxar e Forma → Elemento

Pedido do Leonardo: seguir para o próximo passo, a criatividade do SketchUp com o BIM.

- **Forma** (R / L): retângulo, contorno e círculo (C), com medida digitada e encaixes nos cantos. A forma fica na camada nova **Formas (estudo)**.
- **Empurrar/Puxar** (U), no 3D:
  - na forma, define a altura, para cima ou para baixo;
  - na parede, muda a altura;
  - funciona com o mouse ou com a distância digitada, e o U logo depois de desenhar puxa a última forma.
- **Forma → Elemento:**
  - virar laje (espessura e topo vindos da forma);
  - virar paredes (face de fora no contorno, cantos certos, altura da forma);
  - reconhecer pela geometria: parede, laje ou forma.
- **Peças do SketchUp:**
  - **Reconhecer N peças** pelo retângulo mínimo de cada uma: a espessura escolhe o tipo, ou cria "Parede 17 cm" se nenhum tipo chega a 1 cm;
  - a altura e o nome vêm junto.
- Formas vão para o IFC (proxy extrudado), entram nas pranchas e têm área e volume.
- **Testes:** `test/forma.test.js` (12 verificações).
- **Manual e caderno:** seção Forma e Empurrar/Puxar; exercícios 12 (do croqui ao BIM) e 13 (do SketchUp ao BIM).

## 0.2.1 · 30/11/2026 · Importar SketchUp

Pedido do Leonardo: olhar o clone do SketchUp no GitHub e o IngeTrazo, aproveitar o que serve e garantir o import do SketchUp.

- **O que achamos:**
  - O repositório do clone não tem o código: tem só o README e a configuração, e o import .skp é trabalho futuro.
  - O IngeTrazo (GPL-3.0) abre .skp pelo **OpenSKP**, um leitor aberto sob licença MIT.
- **Arquivo → Importar SketchUp (.skp):**
  - usa o OpenSKP, empacotado em `vendor/openskp.mjs` (149 KB), sem precisar do SketchUp nem do SDK;
  - abre do SketchUp 4 ao 2026;
  - cada componente ou grupo vira uma peça (IfcBuildingElementProxy) com cor, nome e caminho;
  - as etiquetas viram camadas;
  - as peças movem, giram, espelham e copiam (a cópia reaproveita a geometria, como um componente);
  - as faces invertidas do SketchUp aparecem dos dois lados no 3D;
  - tudo vai para o IFC e fica salvo no `.bimvos`.
- Licenças de terceiros em `vendor/LICENCAS.md`.
- **Testes:**
  - 90 dos 91 arquivos de teste do OpenSKP abrem;
  - `test/importar.test.js` cobre SketchUp 2017, 2021 e 2025: etiquetas, Z para cima, salvar e abrir, girar, copiar e IFC.
- **Documentos:** a tabela de arquivos do manual; os clones e concorrentes em `REFERENCIAS.md`; a decisão de importação em `FERRAMENTAS.md`.

## 0.2.0 · 30/11/2026 · Projeto, edição, biblioteca, camadas, IFC 2x3/4.3 e PDF

Pedido do Leonardo:
- estudar as APIs do SketchUp (Ruby) e do ArchiCAD e trazer as ferramentas do universo BIM, com a criatividade do SketchUp;
- a barra de edição do plugin (parar, estender, paralela), a biblioteca de objetos, os materiais e as camadas;
- o eixo de trabalho e o ponto zero, e a localização do projeto;
- exportar as pranchas em PDF e o IFC 2x3 e 4.3, e importar do SketchUp;
- um visual mais Apple: sem texto verde sobre preto, com gradientes suaves.

**Novidades:**
- `docs/FERRAMENTAS.md`: catálogo de ferramentas tirado das duas APIs e dos manuais, com o status e a versão de cada uma.
- **Barra de edição**, com os atalhos: mover, copiar com matriz (`x3`, `/3`), girar (trava a 15°), espelhar, paralela, estender, aparar, dividir e apagar.
- **Biblioteca de objetos:** 18 objetos paramétricos (dormitório, estar, jantar, cozinha, banheiro, serviço, escritório), que encostam na parede sozinhos. Têm rotação, espelho e altura, e vão para o IFC em brep.
- **Camadas:** mostrar, travar, renomear, selecionar por camada; no IFC, como IfcPresentationLayerAssignment.
- **Materiais:** cor, categoria e prioridade de interseção (0 a 999).
- **Projeto e lugar:**
  - endereço, latitude, longitude, altitude e fuso;
  - norte verdadeiro, com a rosa dos ventos na tela e nas pranchas;
  - ponto de levantamento (E, N, cota, EPSG), que vai para o IfcMapConversion.
- **Eixo de trabalho** (Y): origem e ângulo; a grade, os eixos e os encaixes seguem.
- **IFC 2x3, 4 e 4.3**, com dono e aplicação, terreno com latitude e longitude, e as classes certas de cada versão.
- **Pranchas em PDF vetorial:** uma planta por nível, em escala, com poché, vãos, esquadrias, mobiliário, norte, escala gráfica e o carimbo BIMVOS.
- **Visual:**
  - fundo com gradientes suaves;
  - o ativo em grafite com texto branco;
  - o verde-lima só como acento;
  - a licença em vidro claro.
- **Projeto antigo abre igual:** ganha camadas, local e materiais sem perder nada.
- **Exemplo mobiliado:** 11 objetos.

**Importar do SketchUp:** decidido pelo plugin BIMVOS ("Enviar ao Studio", na 0.3), porque o `.skp` é fechado e o SDK não roda no navegador. Detalhes em `docs/FERRAMENTAS.md`.

**Testes:** edição (13), IFC nos três esquemas com o número de atributos de cada entidade conferido, PDF (xref e texto), geometria.

**Manual e caderno:** seções novas de Edição, Objeto, Camadas, Materiais, Projeto e lugar, Eixo de trabalho e Arquivos; exercícios 8 a 11.

## 0.1.1 · 30/11/2026 · Referências, roteiro, manual e caderno

Pedido do Leonardo: antes de construir, estudar os manuais e guias do SketchUp, ArchiCAD, Revit, Rhino e Grasshopper, ficando com o melhor de cada um. Criar o manual de uso, o caderno de exercícios e o histórico desde já.

- `docs/REFERENCIAS.md`: o que cada software faz melhor, com fontes; 12 decisões de projeto; motores escolhidos e as suas licenças.
- `docs/MANUAL.md`: manual de uso da 0.1.
- `docs/CADERNO.md`: 7 exercícios, da tela à exportação IFC.
- Quadro (Whiteboard) "BIMVOS Studio · Roteiro de desenvolvimento":
  - os quatro pilares (criar, saber, documentar, gerar) em volta do documento BIM único;
  - as etapas de 0.1 a 1.0.
- Seleção de porta/janela com contorno próprio; edição do nível na própria lista.
- Repositório público no GitHub, com o Studio publicado pelo GitHub Pages: https://leonardocamilo-collab.github.io/bimvos-studio/

## 0.1.0 · 30/11/2026 · Base

Primeiro protótipo, no navegador, sem dependências.

- **Modelo BIM:** níveis, tipos de parede com camadas, tipos de laje e de esquadria; desfazer e refazer por operação.
- **Paredes:**
  - retas e curvas (flecha);
  - juntas em L em meia-esquadria e em T aparadas na face;
  - para embaixo da laje do nível de cima.
- **Portas e janelas:** cortam o vão; marco, folha, maçaneta, vidros de correr; giro da porta na planta.
- **Lajes:** por contorno ou retângulo.
- **Vistas:** 3D com órbita e Planta com corte a 1,20 m e poché.
- **Desenho:** encaixes (ponta, meio, na parede, eixos) e medida digitada.
- **Interface:** inspetor, quantitativos, salvar e abrir .bimvos, exportar IFC 4.
- **Testes:** geometria (volumes, juntas, arcos, lajes) e IFC (referências, GUIDs, codificação).
