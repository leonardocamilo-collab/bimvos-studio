# REFERÊNCIA ARCHICAD 29 · O QUE TIRAMOS PARA O BIMVOS STUDIO

Análise das 17 capturas de tela do ArchiCAD 29 que o Leonardo enviou em 30/11/2026. Cada tela foi lida pelos mesmos cinco critérios:

1. **Função:** para que serve a tela.
2. **Organização:** como agrupa e nomeia as coisas.
3. **Frequência:** quanto se usa no dia a dia.
4. **Encaixe no Studio:** se serve para um software no navegador, educacional e com acabamento Apple.
5. **Decisão:** adotar agora (0.6.1), depois (versão) ou não adotar.

---

## 1. A janela principal

**O que se vê:**
- No topo, a barra padrão: casa, desfazer, conta-gotas, Guias, Grelhas, Rastreamento, Medir, Grupos, Cortes 3D e, à direita, Arrastar, Rotacionar, Espelhar, Multiplicar.
- Logo abaixo, a **Info Box**: ID do elemento (FU-002), definições, nome da ferramenta, camada ("Interior - Móveis"), objeto, métodos geométricos e "Planta e Corte".
- À esquerda, a **Caixa de ferramentas** em pé, com seções.
- No centro, as **abas das vistas abertas**: [0. Térreo] [3D / Tudo] [Elevação Sul].
- À direita, o **Navegador** com quatro ícones e, embaixo, Propriedades e Formato.
- Embaixo, as opções rápidas da vista (zoom, combinação de camadas, escala, canetas) e a barra de status ("Introduzir Ponto de Inserção do Objeto").

**O que funciona:** cada área tem um papel só, e o olho sabe onde procurar: ferramenta à esquerda, informação em cima, vistas à direita, estado embaixo.

**Decisão: adotado na 0.6.1.**

| Área | ArchiCAD | Studio 0.6.1 |
|---|---|---|
| Topo | Menus | Arquivo, Edição, Vista, Modelagem, Documentação, Projeto, Janela, Ajuda |
| Abaixo dos menus | Info Box | **Barra de informações**: ferramenta ou seleção, tipo, nível, camada, método geométrico e uma medida principal. A edição (mover, copiar, girar…) fica à direita, como a barra padrão do ArchiCAD |
| Esquerda | Caixa de ferramentas | **Caixa de ferramentas em pé**, em duas colunas com nome |
| Centro | Abas das vistas | **Abas das vistas**: cada planta, corte, 3D ou prancha aberta vira uma aba |
| Direita | Navegador e Propriedades | **Coluna da direita**: Navegador em cima e Bandeja embaixo (Informações, Camadas, Estrutura…) |
| Embaixo | Opções rápidas e status | **Barra de status**: ferramenta ativa, dica, Planta/3D, nível, sol e a caixa Medida |

**Do jeito Apple:**
- vidro fosco e cantos redondos;
- um só destaque (o grafite com o fio verde) na ferramenta ativa;
- nada de bordas pesadas nem ícones coloridos.

## 2. Caixa de ferramentas: Modelagem, Ponto de Vista, Documentação

**O que se vê:**
- Três seções recolhíveis.
- **Modelagem:**
  - Parede, Laje;
  - Pilar, Viga;
  - Porta, Janela;
  - Objeto, Luminária;
  - Cobertura, Membrana;
  - Escada, Guarda-Corpo;
  - Parede Cortina, Claraboia;
  - Janela de Canto, Abertura;
  - Fim de Parede, Malha;
  - Morph, Zona.
- **Ponto de Vista:** Corte, Elevação, Elevação Interior, Detalhe, Folha de Trabalho, Câmera.
- **Documentação:** Cota, Cota de Nível, Cota Radial, Cota de Ângulo.

**O que funciona:**
- A ferramenta é encontrada pelo **nome**, não só pelo ícone, e isso conta muito para alunos.
- A ordem segue a obra: estrutura e vedação, vãos, interior, cobertura e circulação.

**Decisão: adotado.**
- Seções do Studio:
  - Seleção (Seta, Medir);
  - **Modelagem**, na ordem do ArchiCAD;
  - Desenho livre (o lado SketchUp: Forma, Puxar);
  - **Ponto de vista** (Corte, Elevação, Vista interna, Detalhe, Câmera);
  - **Documentação** (Cota, Cota de nível, Cota radial, Cota de ângulo, Texto, Etiqueta);
  - Eixos e guias;
  - Paramétrico.
- As previstas ficam em "+ n em breve", com a versão, para que a caixa mostre só o que já funciona.
- Janela → Caixa de ferramentas compacta deixa só os ícones.

**Equivalências:**
- Malha do ArchiCAD = Terreno do Studio.
- Morph = Forma.
- Zona = Ambiente.
- **Não adotar:** Membrana (estruturas tensionadas, fora do público do Studio) e Fim de Parede (o Studio já fecha as pontas).
- **Depois:** Janela de canto (0.7), Abertura em laje e parede (0.6.1), Luminária (0.7).

## 3. Menu Visualização

**O que se vê:**
- Opções de visualização na tela.
- Rastreamento, Grelha, Plano de Edição, Exibição da Origem.
- Linhas Guias (L).
- Vínculo do Elemento (Alt+E), Vínculo de Superfície, Guias Vinculadas, Pontos de Vínculo, Vincular à Grelha (Alt+S), Guias de Distância.
- Elementos na Vista 3D, Modelo Analítico, Zoom.

**O que funciona:** cada ajuda de desenho se liga e desliga sozinha, com ✓. Quem trava com um encaixe insistente resolve ali.

**Decisão: adotado.** O menu **Vista** ganhou:
- Grade;
- Origem e eixo de trabalho;
- Plano de corte em planta;
- Encaixe nos pontos, Encaixe no meio, Encaixe na face da parede;
- Travar nos eixos;
- Guias de alinhamento;
- Passo de 1 cm.

Todos com ✓. A escolha fica guardada no navegador.

**Depois:** guias de distância (0.7) e vínculo de superfície em 3D (0.7).

## 4. Menu Modelagem

**O que se vê:**
- Ferramentas por disciplina (Arquitetônicas, Estrutural, MEP).
- Definições de Pisos (Ctrl+7) e Editar Elementos por Pisos.
- Conectar, Operações de Elementos Sólidos.
- **Vara Mágica.**
- Converter em Morph.
- Modificar Guarda-corpo, Parede Cortina, Extras Cobertura.
- Sistema de Grelha.
- Atualizar Zonas.
- Verificação do Modelo e Comparador de Modelos.

**O que funciona:**
- **Vara mágica:** um clique dentro das paredes dá o contorno. É a ferramenta que mais economiza tempo de quem está aprendendo.
- **Definições de Pisos** numa tabela só.
- **Atualizar Zonas** depois de mexer nas paredes.

**Decisão: adotado.**
- Menu **Modelagem** com as ferramentas, **Definições de níveis (Ctrl+7)**, **Atualizar ambientes** e **Reconhecer peças**.
- **Vara mágica** como método na Laje (contorno interno), na Cobertura (contorno externo das paredes) e no Ambiente (que já era assim).
- **Depois:** Sistema de grelha (0.7), Verificação do modelo (0.7), Comparador de modelos (1.0).

## 5. Menu Documentação

**O que se vê:**
- Ferramentas de Documentação, Vegetais.
- Escala da Planta, Visualização da Estrutura, Conjunto de Canetas, Visualização do Modelo, Sobreposições Gráficas, Opções de Projeto, Renovação.
- **Plano de Corte em Planta.**
- Gestor de Anotações, Keynotes.
- Mapas, Listagens, Índices, Livro de Leiautes.
- **Salvar Vista e Colocar no Leiaute (Alt+F7).**
- **Publicar.**

**O que funciona:** o caminho modelo → vista → prancha → publicar está todo num menu só.

**Decisão: adotado.**
- Menu **Documentação** com as ferramentas de Ponto de vista e de Documentação.
- **Plano de corte em planta**: altura ajustável, antes fixa em 1,20 m.
- **Salvar vista e pôr na prancha.**
- Montar Projeto legal, quadros e **Publicar…**.

**Depois:** conjunto de canetas e sobreposições gráficas (1.0), renovação (existente/demolir/novo, 0.7).

## 6. Menu Janelas e barras de ferramentas

**O que se vê:**
- Navegar, fechar abas, visão geral.
- Esconder barra de abas, barra de rolagem, opções rápidas.
- **Tela cheia (Ctrl+\\)**, esconder paletas.
- Barras de ferramentas (uma lista longa), Paletas.
- **Planta F2**, **Janela 3D**.

**O que funciona:** mostrar e esconder cada painel, e a tela cheia para modelar sem distração.

**Decisão: adotado, com moderação.** Menu **Janela** com:
- ✓ Caixa de ferramentas, Navegador, Bandeja, Barra de informações e Abas;
- Caixa compacta;
- **Tela cheia (Ctrl+\\)**;
- Fechar as outras abas.

Atalhos **F2 (planta)** e **F3 (3D)**, iguais aos do ArchiCAD.

**Não adotar:** as 25 barras de ferramentas personalizáveis. É a parte mais confusa do ArchiCAD para quem começa; no Studio a caixa e os menus vêm do catálogo único.

## 7. Definições do objeto

**O que se vê:**
- À esquerda, a biblioteca com busca, pastas e favoritos.
- À direita, as definições em seções recolhíveis: Pré-visualização e Posicionamento, Definições da Poltrona (representação 2D e 3D, superfícies), Planta e Corte, Modelo, Classificação e Propriedades.
- Embaixo, a camada, Cancelar e OK.

**O que funciona:** as mesmas seções em todo elemento (Geral → Planta e corte → Modelo → Classificação), com a camada sempre à mão.

**Decisão: em parte.**
- A camada, o tipo e o nível já estão na barra de informações.
- A biblioteca está na Bandeja: escolher um móvel ativa a ferramenta Objeto.
- **Depois (0.6.1 → 0.7):** padronizar o painel Informações nas seções Geral, Planta e corte, Modelo e Classificação, e pôr busca na Biblioteca.

## 8. Camadas

**O que se vê:**
- À esquerda, uma árvore de pastas (Design › Arquitetônico, Estrutural, MEP; Documentação).
- À direita, as camadas da pasta, com olho, nome, cadeado, interseção e número.

**O que funciona:** camadas em **pastas** e, no ArchiCAD, as **combinações de camadas** guardadas.

**Decisão: adotado.**
- O painel Camadas mostra as **pastas**: Arquitetura, Estrutura, Interiores, Documentação, Implantação, Estudo. Cada pasta mostra o total visível (ex.: 5/5), tem um olho para a pasta inteira e recolhe.
- **Combinações de camadas**:
  - cinco prontas: Tudo, Arquitetura, Projeto legal, Estrutura, Implantação;
  - "⊕" guarda a combinação atual;
  - a lista mostra "(personalizada)" quando nada bate.

**Depois:** o número de interseção (prioridade entre camadas) não entra, porque a prioridade já está nos materiais.

## 9. Navegador: os quatro mapas

**O que se vê:**
- **Mapa de Projeto:** Pisos, Cortes, Elevações, Elevações Interiores, Folhas de Trabalho, Detalhes, Documentos 3D, 3D (Perspectiva, Axonometria).
- **Mapa de Vistas:** pastas Obra, Plantas, Plantas de Forro, Plantas Estruturais, Cortes. Cada vista guarda o ponto de vista e as definições.
- **Livro de Leiautes:** pranchas em pastas (A.01 Plantas, A.02 Elevações) e os **Mestres** (A4 vertical, A3 horizontal, A2 horizontal).
- **Publicador:** conjuntos com itens em PDF e o botão **Publicar**.

**O que funciona:** a separação entre o modelo (Projeto), o jeito de ver (Vistas), a folha (Pranchas) e a saída (Publicar).

**Decisão: adotado.**
- **Projeto:** ganhou Elevações interiores, Detalhes e Axonometria (marcados com a versão em que chegam) e Listas e quadros.
- **Vistas:** a vista salva agora guarda planta, corte ou 3D, com as camadas, em pastas: Plantas, Cortes e fachadas, 3D.
- **Pranchas:** as pranchas ficam em pastas (Plantas, Cortes, Fachadas, Quadros; o Projeto legal já as preenche). Os **mestres** A4, A3, A2 e A1 aparecem marcados para a 0.6.1.
- **Publicar:**
  - Conjunto 1: caderno de pranchas, com o botão **Publicar n pranchas**;
  - Conjunto 2: modelo BIM (IFC 2x3, 4, 4.3);
  - Conjunto 3: avulsos.

## 10. Início, Novo Projeto e Central de Aprendizagem

**O que se vê:**
- **Iniciar o Archicad:** à esquerda, Iniciar, Recente, Novo, Abrir, Teamwork, Aprendizado, Últimas notícias, Sobre. No centro: Novo Projeto, Procurar projeto, Teamwork; projetos recentes com miniatura; exemplos.
- **Novo Projeto:** escolha do template e do perfil do ambiente de trabalho.
- **Central de Aprendizagem:** passeios pelo produto, tutoriais rápidos, ajuda.

**O que funciona:** a primeira tela já decide o projeto. Para a licença educacional, o aprendizado está a um clique.

**Decisão: adotado.** O **Início** (botão da casa, Arquivo → Início, Ctrl N) tem:
- **Iniciar novo projeto** com quatro modelos: Em branco, Casa térrea (exemplo), Lote urbano 12 × 30 (terreno com cotas), Edifício de 4 pavimentos;
- **Continuar**, com a miniatura do projeto guardado;
- **Abrir** e **Importar SketchUp**;
- **Aprendizado**: os exercícios do Caderno e o manual;
- **Novidades**.

**Não adotar agora:** Teamwork (trabalho simultâneo) fica para a 1.0, junto do painel de licenças.

---

## ÍCONES · O DESENHO APPLE

As telas do ArchiCAD mostram ícones pequenos, finos, quase todos em linha e em tons de cinza. O que funciona neles é a coerência; o que não funciona para nós é o detalhe excessivo (perspectivas, várias espessuras, pontinhos de cor).

O Studio passou a seguir as regras das SF Symbols (Apple):

| Regra | Como ficou |
|---|---|
| Grade | 24 × 24, desenho entre 3 e 21 (margem de 3) |
| Traço | Um só, de 1,5, com pontas e cantos redondos, aplicado pelo invólucro `icone(id)`; os desenhos não trazem traço próprio (um teste confere) |
| Forma | Geometria simples: retângulos de canto redondo, arcos inteiros e no máximo uma perspectiva leve (laje, forma, cobertura) |
| Preenchimento | Só em pontos de referência (maçaneta, pontas de reta, centro do raio), pela classe `f` |
| Cor | Monocromático (`currentColor`): cinza na caixa e branco quando a ferramenta está ativa sobre o grafite |
| Peso visual | Todos ocupam a mesma área óptica; ícones largos (viga, cota) e altos (pilar, porta) se compensam pela margem |
| Família | Métodos (retângulo, contorno, vara mágica, reta, arco, círculo, L, U, vidro, barras) e vistas (planta, corte, fachada, 3D, prancha) no mesmo desenho |

**São 62 ícones no total:** 38 ferramentas, 9 de edição, 10 métodos e 5 de vistas (planta, corte, fachada, 3D e prancha).

**Próximo passo com os ícones (0.6.1 → 0.7):**
- uma versão "preenchida" de cada ícone para o estado ativo, como as SF Symbols `.fill`;
- uma folha com todos os ícones na marca BIMVOS, para o site e o manual.

## Atributos do Elemento, Sobreposição gráfica e Opções de vista do modelo (prints de 30/11/2026)

| ArchiCAD | BIMVOS Studio 0.8 |
|---|---|
| Sobreposição gráfica (Cor conceitual, Terreno 500, Arquitetura 100, Executivo 50, Estrutural, Tons de cinza…) | Barra de baixo → Sobreposição: Cor conceitual, Tons de cinza, Estrutural, Reforma; regras editáveis no Gestor de atributos |
| Opções de vista do modelo (Terreno, Desenho, Estudo preliminar, Aprovação, Detalhado, Leiaute…) | Barra de baixo → Vista do modelo: Estudo preliminar, Aprovação, Executivo, Leiaute, Completo |
| Canetas & Cores (conjuntos) | Conjuntos por papel (não por número de caneta): Arquitetura 1:100, Executivo 1:50, Tons de cinza, Apresentação |
| Tramas | Tramas vetoriais em mm de papel, uma por material |
| Materiais de construção | Materiais com cor, trama, prioridade de interseção e categoria |
| Composições / Perfis complexos | Tipos de parede (camadas) e de laje; perfis de pilar, viga, cortina e Siga-me (editor de perfil: próxima etapa) |
| Categorias das zonas | Editáveis (cor e nome) |
| Gestor de propriedades / classificação | Propriedades por classe e sistemas de classificação (NBR 15965 por importação), no IFC |
| Gestor de atributos | Aba Transferir: exportar/importar atributos entre projetos |
| Vegetais, Perfis de operação, Sistemas MEP, Cargas | Fora do escopo por enquanto |
