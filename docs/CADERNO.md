# CADERNO DE EXERCÍCIOS · BIMVOS STUDIO

> Versão do caderno: 0.5 · 30/11/2026 · para o BIMVOS Studio 0.5

Exercícios curtos, na ordem em que um arquiteto aprende o software. Cada um tem um objetivo, os passos e como conferir. Serve para aula, curso gravado e treinamento de escritório.

---

## EXERCÍCIO 1 · CONHECER A TELA (10 min)

**Objetivo:** abrir um projeto, navegar e ler a informação.

1. Menu **Arquivo → Abrir o exemplo**.
2. Orbite (botão direito ou Alt + dois dedos), mova a vista e dê zoom. **Shift+Z** enquadra de novo.
3. Tecle **P** para a Planta e de novo para o 3D.
4. Clique numa parede e leia no inspetor: tipo, comprimento, área líquida, volume, classe IFC.
5. Clique numa janela e veja a largura, a altura e o peitoril do tipo.

**Confira:** no painel da esquerda, o exemplo tem 9 paredes, 3 lajes, 5 portas, 7 janelas e 11 objetos.

## EXERCÍCIO 2 · A PRIMEIRA SALA (15 min)

**Objetivo:** desenhar com medida digitada e encaixes.

1. **Arquivo → Novo projeto**. Tecle **P** para a Planta.
2. **W** (Parede). No inspetor, tipo **Alvenaria 19 cm**.
3. Clique na origem (cruzamento dos eixos vermelho e verde).
4. Aponte para a direita até ver "No eixo vermelho", digite `5` e Enter.
5. Aponte para cima, `4` e Enter. Para a esquerda, `5` e Enter.
6. Clique no primeiro ponto ("Ponta") para fechar.

**Confira:** 4 paredes, comprimento total 18,00 m; no 3D, cantos em meia-esquadria.

## EXERCÍCIO 3 · PORTAS E JANELAS (15 min)

**Objetivo:** pôr esquadrias hospedadas na parede.

1. **D** (Porta), tipo **Porta 80 × 210**. Passe sobre a parede de baixo e clique.
2. **J** (Janela), tipo **Janela de correr 120 × 120**. Passe sobre a parede de cima, digite `1` e Enter: a janela fica a 1,00 m da ponta.
3. Selecione a janela e mude o **Peitoril** para `1,10`.
4. Selecione a porta e troque **Abre para** e **Mão**.

**Confira:** na Planta, o giro da porta muda de lado; a área líquida da parede de cima diminuiu 1,44 m².

## EXERCÍCIO 4 · DIVIDIR O ESPAÇO (15 min)

**Objetivo:** paredes internas em T e o efeito paramétrico.

1. **W**, tipo **Alvenaria 14 cm**. Clique no meio da parede de baixo ("Meio") e no meio da de cima.
2. No 3D, veja que a parede interna para na face das externas.
3. **V**, selecione uma parede externa e arraste a alça da ponta para outro lugar: a parede ligada vai junto.
4. **Ctrl+Z** para desfazer.

## EXERCÍCIO 5 · CURVA (10 min)

**Objetivo:** paredes curvas.

1. **W**, tecle **A** (arco).
2. Clique no começo, no fim e depois para fora, para dar a curvatura.
3. Selecione a parede curva e mude a **Flecha** no inspetor para `1,50`.
4. Ponha uma janela nela.

## EXERCÍCIO 6 · LAJES E NÍVEIS (15 min)

**Objetivo:** piso, cobertura e o segundo nível.

1. **S** (Laje), tecle **R**, clique em dois cantos opostos da sala. Tipo **Piso sobre terreno**.
2. Troque o nível no topo para **Pavimento 1** e faça outra laje, tipo **Laje maciça 12 cm**.
3. Volte ao Térreo e veja que as paredes agora param embaixo da laje (altura 2,88 m).
4. Dois cliques no nível **Pavimento 1** e mude a cota para `3,20`: as paredes crescem sozinhas.

## EXERCÍCIO 7 · ENTREGAR (10 min)

**Objetivo:** salvar e exportar a informação.

1. Dê um nome ao projeto (clique no nome, no topo).
2. **Ctrl+S** para salvar o .bimvos.
3. **Arquivo → Exportar IFC 4** e abra o arquivo num visualizador IFC (BIMcollab Zoom, Trimble Connect).
4. Confira no visualizador: pavimentos, paredes com o material em camadas, portas e janelas nos vãos, quantidades.

## EXERCÍCIO 8 · EDITAR COMO NO ARCHICAD (15 min)

**Objetivo:** paralela, estender, aparar e dividir.

1. Novo projeto, Planta. **W**: uma parede de 6 m em x, outra cruzando no meio (de `3;-2` até `3;2`) e uma terceira em x = 8, vertical.
2. **E** (Estender): clique perto da ponta direita da primeira. Ela vai até a parede em x = 8.
3. **X** (Aparar): clique no trecho entre x = 3 e x = 8. Ele some.
4. **F** (Paralela): passe sobre a primeira parede, aponte para cima, digite `1,2` e Enter.
5. **B** (Dividir): clique no meio da paralela.

**Confira:** 5 paredes; a paralela está a 1,20 m da primeira e partida em duas.

## EXERCÍCIO 9 · COPIAR, MATRIZ, GIRAR E ESPELHAR (15 min)

**Objetivo:** repetir e girar elementos com precisão.

1. Selecione uma parede e tecle **C**.
2. Clique na ponta, mova para a direita, digite `2` e Enter. Logo depois, digite `x4` e Enter: 4 cópias a cada 2 m.
3. Selecione todas as cópias (Shift), tecle **Q**, clique no centro, na direção de partida e digite `45`.
4. Tecle **K**, segure **Ctrl** e clique em dois pontos de um eixo: o espelho fica, o original também.

## EXERCÍCIO 10 · MOBILIAR (15 min)

**Objetivo:** usar a biblioteca e as camadas.

1. Abra o exemplo, Planta. Tecle **O**.
2. Escolha **Guarda-roupa 180** e passe perto da parede do quarto: ele encosta sozinho. Clique.
3. Escolha **Cadeira**, tecle **R** para girar e clique em volta da mesa.
4. No painel **Camadas**, clique no olho de **Mobiliário**: os móveis somem. Clique de novo.
5. Trave a camada **Paredes** (cadeado) e tente selecionar uma parede.

**Confira:** a contagem de **Objetos** subiu, e a parede travada não se seleciona.

## EXERCÍCIO 11 · LUGAR, EIXO E ENTREGA (20 min)

**Objetivo:** pôr o projeto no mundo e entregar.

1. **Projeto → Local, norte e levantamento:** endereço, norte `25` e o ponto de levantamento (E e N do seu levantamento topográfico).
2. Veja a rosa dos ventos girar. Tecle **Y**, clique num canto e digite `25`: agora a grade segue o lote.
3. Desenhe um muro na divisa: os encaixes seguem o eixo novo.
4. **Arquivo → Pranchas em PDF:** A3, escala automática, todos os níveis.
5. **Arquivo → Exportar IFC:** gere o 2x3 para a prefeitura e o 4.3 para o coordenador.

**Confira:** o PDF tem uma prancha por nível com o norte girado. No visualizador IFC, o terreno tem latitude e longitude.

## EXERCÍCIO 12 · DO CROQUI AO BIM (20 min)

**Objetivo:** estudar o volume livre e transformar em elementos BIM.

1. Novo projeto, Planta. Tecle **R** e digite `10;8` depois do primeiro clique: um retângulo de 10 × 8 m.
2. Tecle **C** (ainda na Forma), clique ao lado e digite `2`: um círculo de 4 m de diâmetro.
3. Tecle **U**, digite `6` e Enter: o círculo vira uma torre de 6 m. Clique no retângulo, suba o mouse e digite `3`.
4. Selecione o retângulo. No inspetor, escolha **Alvenaria 19 cm** e clique em **Virar paredes**.
5. Desenhe outro retângulo por cima, U `0,12` e **Virar laje**.

**Confira:** 4 paredes de 3 m com a face de fora no contorno, a laje de 12 cm e a torre ainda como forma.

## EXERCÍCIO 13 · DO SKETCHUP AO BIM (15 min)

**Objetivo:** aproveitar um modelo do SketchUp.

1. **Arquivo → Importar SketchUp** e escolha um .skp seu, de preferência com paredes e lajes como grupos separados.
2. Veja as etiquetas no painel **Camadas** (SKP · nome). Esconda as que não interessam.
3. Com as peças selecionadas, clique em **Reconhecer N peças**.
4. Abra uma parede reconhecida: veja o tipo (existente ou novo, com a espessura medida) e a altura.
5. Exporte o IFC 4: paredes e lajes vão como IfcWall e IfcSlab, e o resto como forma.

## EXERCÍCIO 14 · ESTRUTURA E QUADRO DE ÁREAS (20 min)

**Objetivo:** lançar pilares e vigas e tirar o quadro de áreas.

1. Abra o exemplo e vá para a Planta.
2. **I** (Pilar), tipo **20 × 20**: clique nos quatro cantos externos da casa (encaixe "Ponta").
3. **G** (Viga), tipo **14 × 40**: ligue os pilares pela frente, em cadeia. Esc termina.
4. **Z** (Ambiente): no inspetor, nome "Cozinha" e categoria "Serviço"; clique dentro da cozinha. Repita para o banho (área molhada), os quartos (íntimo) e a sala (social).
5. Confira o painel **Ambientes**: o quadro de áreas com o total do nível.
6. **Ctrl+P**: a prancha sai com os ambientes coloridos, os nomes e as áreas, os pilares cheios e a viga tracejada.

**Confira:** a cozinha dá 17,09 m² (4,235 × 4,035). No IFC, os ambientes saem como IfcSpace com a área útil (NetFloorArea).

## EXERCÍCIO 15 · CORTES, FACHADAS E COTAS (20 min)

**Objetivo:** documentar a casa direto do modelo.

1. Abra o exemplo, Planta. Tecle **N** e clique de cima para baixo cruzando a sala: o **Corte AA**.
2. No **Mapa do Projeto**, clique em **Corte AA**: o corte vivo, com as paredes cortadas cheias e as linhas de nível.
3. Clique em **Fachada Sul**. Volte para a planta e mude a largura de uma janela: abra a fachada de novo e veja a janela nova.
4. Selecione a parede de baixo, clique em **Cotar a parede**: 7 trechos e a cota total de 10,00.
5. Mova a porta de entrada 50 cm (inspetor, Posição): as cotas acompanham.
6. Tecle **H** e cote a fachada lateral (7,50), presa às pontas das paredes.
7. **Ctrl+P**: marque a planta do Térreo, o Corte AA e a Fachada Sul.

**Confira:** um PDF de 3 pranchas (A01 a A03), todas em 1:50, com o carimbo.

## EXERCÍCIO 16 · ESTUDO DE SOL (10 min)

**Objetivo:** ver o sol da casa nas estações.

1. Abra o exemplo. Em **Projeto → Local**, confira Londrina e o norte em `0`.
2. Clique no **☀**. Escolha **Inverno**, hora 9:00: o sol vem de nordeste e a sombra cai para sudoeste.
3. Aperte **▶** e acompanhe a sombra ao longo do dia.
4. Troque para **Verão** e ao meio-dia: o sol fica quase a pino (cerca de 90° em Londrina).
5. Mude o norte para `30` em Projeto e veja a sombra girar junto.

## EXERCÍCIO 17 · PROJETO LEGAL EM UM CLIQUE (20 min)

**Objetivo:** sair do modelo para o caderno da prefeitura.

1. Abra o exemplo. Crie os ambientes (Z) e um corte (N) pela sala.
2. **Projeto → Local:** área do terreno `300` e área permeável `60`.
3. No Mapa do Projeto, clique em **⚙ Montar Projeto legal**: as pranchas A01 a A05 aparecem.
4. Confira na A01: a área construída (78,36 m², a casa com as paredes), a TO de 26,1%, o CA de 0,26 e a permeabilidade de 20%.
5. Arraste o quadro de áreas para baixo da planta. Mude a escala da planta para 1:50 no inspetor.
6. Volte para a planta e mova uma parede: abra a A01 de novo e veja a área nova.
7. **⤓ Publicar caderno (PDF)**.

## EXERCÍCIO 18 · PRANCHA À MÃO (15 min)

1. No Caderno, **+** cria uma prancha nova. Dê o nome "Detalhes".
2. **Pôr uma vista:** a Planta Térreo em 1:100 e o Corte AA em 1:50.
3. Veja o carimbo com **INDICADA** (escalas diferentes).
4. **Arrumar as vistas** e depois arraste cada uma para o lugar.
5. **PDF desta prancha**.

---

## EXERCÍCIO 19 · COBERTURA E TERRENO (20 min)

1. Abra o exemplo (Arquivo → Abrir o exemplo).
2. **Cobertura:** na caixa, Construção → Cobertura (A). Em Informações, escolha quatro águas, 30 % e beiral de 0,60. Clique nos cantos externos da casa (dois cantos opostos).
3. Selecione a cobertura e troque para duas águas. Confira em Informações a área inclinada e a altura da cumeeira. Teste "Lado da água" = 1.
4. **Terreno:** Construção → Terreno. Desenhe um lote de 22 × 19 m em volta da casa. Dê as cotas −0,60, −0,20, 0,80 e 0,20 aos cantos.
5. Clique em **Adicionar pontos cotados**, digite 0,9 e clique perto do fundo do lote. Esc termina.
6. Vá à Planta do Térreo: as curvas de nível aparecem. Troque "Curvas a cada" para 0,25.

**Confira:** a cobertura de quatro águas e a de duas águas têm a mesma área inclinada (mesma inclinação, mesmo contorno).

## EXERCÍCIO 20 · ESCADA, GUARDA-CORPO E PELE DE VIDRO (20 min)

1. Em um projeto novo, desenhe uma caixa de 8 × 6 m e a laje do Pavimento 1.
2. **Escada:** Construção → Escada. Clique no pé e na direção da subida. Antes do segundo clique, aperte **U** para ter uma escada em U e **F** para virar o lado.
3. Selecione a escada: confira em Informações 18 espelhos de 16,7 cm, o piso de 30,2 cm e Blondel ✓. Mude o espelho alvo para 0,18 e veja o que muda.
4. **Guarda-corpo:** no Pavimento 1, clique ao longo de duas bordas da laje e tecle Enter. Troque para barras verticais.
5. **Parede cortina:** no Térreo, desenhe um trecho de 6 m numa fachada. Troque o perfil para structural glazing e o módulo para 1,00.
6. Arquivo → Exportar IFC 4: abra no visualizador e encontre IfcStair, IfcRailing e IfcCurtainWall.

**Confira:** a cortina de 6 × 3 m com módulo de 1,25 m e travessas a cada 1,5 m tem 10 painéis.

---

## EXERCÍCIO 21 · PLANTA DOCUMENTADA (25 min)

1. Abra o exemplo e vá à Planta do Térreo (F2).
2. **Cota de nível:** Documentação → Nível. Clique na sala e na varanda. Selecione a laje e mude o "Topo" para 0,15: a cota da sala passa a +0,15 sozinha.
3. **Etiquetas:** Documentação → Etiqueta. Clique numa janela e fora da casa; repita para uma parede externa e para um ambiente. Troque o tipo da parede e veja a etiqueta mudar.
4. **Texto:** escreva "PROJETO LEGAL · RESIDÊNCIA UNIFAMILIAR" acima da planta, com 0,35 de altura.
5. **Cotas especiais:** cota radial na varanda curva e cota de ângulo num canto da casa.
6. **Elevação:** Ponto de vista → Elevação. Desenhe uma linha diante da varanda e abra a vista pelo Navegador.
7. **Câmera:** ponha uma câmera na sala, olhando para a cozinha. Depois abra Vista → Axonometria.
8. Arquivo → Pranchas em PDF: confira as anotações na planta.

**Confira:** a etiqueta da janela de correr mostra "J-200 · 2,00 × 1,20 · peitoril 1,00".

---

## EXERCÍCIO 22 · VÃO DE ESCADA E CARIMBO (20 min)

1. No modelo **Edifício de 4 pavimentos** (Início), desenhe uma caixa de 10 × 8 m no Térreo e a laje do Tipo 1.
2. No Térreo, ponha uma **Escada em U** de 1,10 m de largura.
3. Vá ao Tipo 1. Use **Abertura → Laje** e desenhe o furo sobre a escada, com folga de 10 cm.
4. Em 3D, confira a escada passando pelo furo. Na planta do Tipo 1, o furo aparece com o X.
5. **Projeto → Tipos → Paredes:** duplique "Alvenaria 14 cm", acrescente 3 cm de revestimento cerâmico e confira a espessura total (0,17).
6. **Navegador → Pranchas → A3 horizontal:** escreva o seu escritório, o seu nome e o registro no CAU. Monte o Projeto legal e publique.

**Confira:** a área da laje no Quadro de quantitativos diminui exatamente a área do furo.

---

## EXERCÍCIO 23 · GUIAS, CLARABOIA E ELEVAÇÕES DA COZINHA (20 min)

1. No exemplo, vá à Planta (F2). Use **Linha guia** para marcar dois eixos a 2,50 m das paredes externas.
2. Ponha um **Pilar** no cruzamento das guias; o rótulo mostra "Cruzamento de guias".
3. Faça uma **Cobertura** de duas águas e ponha duas **Claraboias** sobre ela. Gire uma com R.
4. **Vista interna:** clique na cozinha e abra as quatro elevações em Navegador → Elevações interiores.
5. **Escala:** desenhe uma Forma de 2 × 2 × 2 fora da casa, selecione-a e escale 150%. Confira 3 × 3 × 3 em Informações.
6. Vista → Apagar as linhas guia do nível.

---

## EXERCÍCIO 24 · FACHADA PARAMÉTRICA (30 min)

1. Abra o exemplo. Em 3D, selecione a parede da fachada da porta.
2. Paramétrico → **Nós**. Abre "Brises com atrator" ligado à parede.
3. Arraste o deslizador do **Número** (colunas) de 30 para 50 e veja as lâminas se multiplicarem.
4. No nó **Ponto**, mude x para mover o atrator ao longo da fachada. No **Remapear**, troque o máximo para 45°.
5. Troque o exemplo para **Painéis perfurados em onda**. No **Onda (seno)**, mude Ondas para 3 e "Também na altura" para sim.
6. Feche o editor. Com **NURBS**, desenhe uma superfície de 12 × 6 atrás da casa, forma sela, amplitude 1,2.
7. Selecione a superfície e chame **Nós**: aparecem as lâminas sobre ela. Mude as colunas do Dividir superfície para 24.
8. Exporte o IFC 4 e encontre os IfcShadingDevice.

**Confira:** com o Remapear invertido, as lâminas perto do atrator giram mais; desligando "Inverter", acontece o contrário.

---

## EXERCÍCIO 25 · PLANTA COTADA EM UM CLIQUE (10 min)

1. Abra o exemplo, na planta do Térreo.
2. Documentação → **Criar ambientes automaticamente**. Confira os nomes: Banheiro, Dormitório, Cozinha integrada, Estar e jantar.
3. Documentação → **Cotar a planta**. Some as parciais do sul: dão 10,19, a total.
4. Mova a janela da fachada sul 50 cm e rode Cotar a planta de novo.
5. Documentação → **Montar Projeto legal** e publique o PDF.

**Confira:** o quadro de áreas soma 69,22 m² de área útil; a área construída continua 78,36 m².

---

## EXERCÍCIO 26 · GRELHA, PLATIBANDA E CORTE COTADO (20 min)

1. Abra o exemplo. Eixos e guias → **Grelha**. Confira: x 5,60 · 2,30 · 2,10 e y 3,60 · 3,90. Crie sem pilares.
2. Passe o mouse num cruzamento: o encaixe diz "Eixo 2-B".
3. Selecione a laje do Pavimento 1. **Siga-me** com perfil Platibanda, 0,15 × 0,90, lado por dentro. Veja em 3D.
4. Crie os ambientes automaticamente, selecione os quatro e faça o rodapé com Siga-me (perfil Rodapé).
5. Desenhe um corte em x = 5 e monte o Projeto legal. No corte, leia peitoril 1,00, janela 1,20 e 0,68 até o topo.
6. Exporte o IFC 4 e encontre o IfcGrid com 7 IfcGridAxis.

**Confira:** o quantitativo traz a platibanda em metros lineares e o rodapé por ambiente.

---

## EXERCÍCIO 27 · UMA PLANTA, TRÊS ENTREGAS (25 min)

1. Abra o exemplo, planta do Térreo. Crie os ambientes automaticamente.
2. Na barra de baixo, troque a Vista do modelo: Estudo preliminar → Aprovação → Executivo. Veja o mobiliário sumir e as tramas e camadas aparecerem.
3. Selecione a parede entre a cozinha e o banheiro e marque Reforma: A demolir. Marque as quatro paredes do contorno como Existente.
4. Sobreposição: Reforma. As novas ficam vermelhas, as existentes cinza e a demolir amarela tracejada.
5. Projeto → Gestor de atributos → Canetas: no Arquitetura 1:100, mude o peso do corte para 0,50. Publique um PDF e compare.
6. Gestor de atributos → Classificação: crie um arquivo com "3E.01;Paredes" e importe no sistema NBR 15965. Classifique uma parede e exporte o IFC 4.

**Confira:** no IFC aparecem IfcClassificationReference com o seu código e o conjunto BIMVOS_Propriedades.

---

## EXERCÍCIO 28 · DO LEVANTAMENTO AO ESTUDO DE MASSA (30 min)

1. Projeto em branco. Modelagem → Importar terreno → `levantamento_utm_exemplo.csv` (está na pasta do Studio no Drive). Confira: fuso 22S, origem 482310 ; 7419870 ; 580.
2. Modelagem → Lote por rumos e distâncias: N 0° E 30,00 (Rua Pará), N 90° E 15,00 (Lote 13), S 0° E 30,00 (Lote 15), S 90° W 15,00 (Lote 08). Confira 450,00 m² e fechamento 0,000.
3. Mova o lote para cima do terreno. Selecione-o, recuos 5 / 1,5 / 3 / 1,5, gabarito 9. Envelope de zoneamento.
4. Desenhe uma Forma de 10 × 14 dentro do envelope e puxe 6 m. Leia os pavimentos de massa e o CA no painel do lote.
5. Plataforma embaixo da forma na cota 2,60. Anote corte e aterro.
6. Selecione a forma → Edifício pela massa. Depois Ctrl+Shift+G para virar componente, copie ao lado e edite uma das cópias (duplo clique).
7. Abra o memorial descritivo e baixe o .txt.

**Confira:** a planta mostra V1…V4 com rumo e distância, e as curvas principais com a cota real.

---

## EXERCÍCIO 29 · TORRE TORCIDA E CÚPULA (15 min)

1. Forma 20 × 20, U, 18 m. Em Forma da massa: Transição, escala 0,55, giro 60°.
2. Leia os pavimentos de massa: a área cai a cada andar. Clique "Paredes pela face".
3. Desenhe um círculo (C) de raio 6 ao lado, U 12 m, Revolução → Hiperboloide.
4. No 3D, desenhe um retângulo sobre o topo da primeira forma do exercício 28 e puxe 3 m.
5. Agrupe as duas massas (Ctrl+Shift+G) e dê duplo clique: o resto fica translúcido. Esc sai.

## EXERCÍCIO 30 · PLANTA PRETO E BRANCO E PLANTA ARTÍSTICA (20 min)

1. Abra o exemplo. Selecione todas as paredes externas, Ctrl T, Planta e corte: fundo do corte preto, linha cortada 0,5 mm. Aplique e salve como favorito "Parede PB" na sua biblioteca.
2. Sem nada selecionado, escolha a ferramenta Objeto, Ctrl T: linha em vista cinza, 0,13 mm, tracejada. Use como padrão e insira uma cama: ela já nasce assim.
3. Pranchas em PDF: compare com a planta de antes.
4. Faça a versão artística: fundo do corte terracota nas paredes e trama de madeira em vista nas lajes. Salve o favorito "Parede artística".

## EXERCÍCIO 31 · ATALHOS, INTERIORES E DXF (15 min)

1. Ajuda → Atalhos de teclado: procure "Cotar a planta", Gravar, aperte Alt+C. Exporte o .json.
2. Perfil da caixa → Interiores. Clique "Sofá 3 lugares" na biblioteca e insira na sala.
3. Agrupe o sofá e a mesa (Ctrl G), duplo clique para editar e Ctrl Shift H para esconder o resto. Esc sai.
4. Arquivo → Exportar planta em DXF e abra num CAD: confira as camadas A-PAREDE e I-MOBILIARIO.

## EXERCÍCIO 32 · ONDE O SOL BATE (20 min)

1. Abra o exemplo. Vista → Análise solar, Ano inteiro, Média, Calcular (céu claro).
2. Escala "Só as fachadas": compare a fachada norte com a sul. Anote as médias por orientação.
3. Baixe o EPW de Londrina (ou da sua cidade), carregue o .zip e recalcule: os números caem (agora tem nuvem).
4. Inverno, das 8 às 17: veja quanto sol chega no pátio. Ponha um muro de 3 m ao norte e recalcule.
5. Leia o potencial fotovoltaico da cobertura e a carta solar. Na aba Ventos, de onde vem o vento predominante?

## EXERCÍCIO 33 · DO MODELO AO CAD (15 min)

1. Desenhe um corte atravessando a casa (N).
2. Arquivo → Exportar DXF…: marque o Térreo, o corte e duas fachadas.
3. Abra no CAD: confira as camadas A-PAREDE-…-POCHE e -TRAMA (desligue e ligue), clique numa cota (ela é editável) e numa cama (é um bloco).
4. Pranchas em PDF com os cortes "Vetoriais": compare com a "Imagem com cores".

## EXERCÍCIO 34 · ESTRUTURA METÁLICA E COLUNATA (20 min)

1. Projeto → Biblioteca de perfis → Pilar → W e HP: escolha W 200 x 35,9 (H) e ponha 4 pilares num retângulo de 6 × 4 m.
2. Viga → Biblioteca de perfis → W 310 x 32,7: ligue os pilares. Veja no 3D a alma e as mesas.
3. Na varanda, Pilar → Biblioteca → Colunas clássicas → Dórica, diâmetro 0,40. Ponha três. Troque uma para Jônica e outra para Coríntia (selecione e aplique).
4. Exporte o IFC e abra num visualizador: confira o nome do perfil e a massa de cada peça.

## EXERCÍCIO 35 · NICHO, PILASTRA E FRISO (15 min)

1. Duplo clique na parede da frente do exemplo.
2. R: desenhe 0,80 × 1,00 m entre as janelas. U: empurre 8 cm (nicho).
3. R: um retângulo de 30 cm de largura, do chão ao topo. U: puxe 12 cm (pilastra). Com U na lateral da pilastra, alargue 10 cm.
4. R: uma faixa de 15 cm de altura, de ponta a ponta, logo abaixo do topo. U: 5 cm (friso).
5. Esc. Desenhe um corte passando pelo nicho e confira no PDF.

## EXERCÍCIO 36 · EIXOS E PORTAS QUE ABREM (10 min)

1. Selecione uma cama, M, clique nela, aperte ↑ e suba 0,45 m (digite 0,45). ↓ solta o eixo.
2. Vista → Abrir e fechar portas e janelas: ▶. Confira se nenhuma porta bate num móvel.
3. Selecione a janela do quarto, Informações → Operação: Maxim-ar; Aberta 100 %. Exporte o IFC e confira a operação.

## EXERCÍCIO 37 · PROGRAMAÇÃO VISUAL E ASSAR (20 min)

1. Modelagem → Nós paramétricos → Exemplo: Torres com atrator. Arraste o x e o y do ponto atrator e veja as alturas.
2. Troque o Remapear para 9 a 90 m. Clique Assar no modelo: 30 massas de verdade. Mude o raio e asse de novo.
3. Novo grafo: Senoide → Polilinha → Paredes pela curva (altura 2,2). Asse: um muro em onda com o tipo de parede escolhido.
4. Uma Expressão "2 + sin(x)" entre um Intervalo e um Pontos por x, y, z: faça uma fileira de Caixas em onda.

## EXERCÍCIO 38 · DETALHE DO ENCONTRO PAREDE-LAJE (30 min)

1. Corte AA pela casa. Documentação → Novo detalhe, origem Corte AA, escala 1:5.
2. F: recorte o encontro da parede com a laje.
3. C → Impermeabilização, Isolamento e Argamassa sobre a laje; Pingadeira na borda.
4. E: um rótulo com três linhas (use |). D: cote a espessura da parede e da laje.
5. Pôr na prancha; publique o PDF. Em planta, ponha um rótulo de composição numa parede externa.

## EXERCÍCIO 39 · MARCA E DXF DO DETALHE (10 min)

1. Abra o detalhe do exercício 38 e confira o recorte (F). Ponha o detalhe numa prancha.
2. Abra o Corte AA: a bolha mostra D01 e o número da prancha. Dê duplo clique nela.
3. No editor, DXF: abra o arquivo no seu CAD e confira as camadas por caneta e as cotas em centímetros.

## EXERCÍCIO 40 · PLATIBANDA NO PLANO DE CIMA (10 min)

1. No 3D, ferramenta Parede, aponte para um canto da casa e aperte ↑. Digite 3, Enter: o plano de desenho fica a +3,00 m.
2. Desenhe as paredes da platibanda em volta da laje (altura 0,9). Clique no aviso azul para voltar ao nível.
3. Selecione um pilar, M, ↑, 0,5: ele sobe meio metro. Confira a Base em Informações e exporte o IFC.

## EXERCÍCIO 41 · TORRE TORCIDA E RÓTULO NO CORTE (20 min)

1. Nós paramétricos → Exemplo: Torre torcida. Mude o giro por cópia para 20 e as cópias para 10. Assar no modelo.
2. Shift + clique em Ponto e Pontos em círculo, Agrupar, e chame o grupo de BASE.
3. Abra o Corte AA, ferramenta Etiqueta: clique numa parede cortada e ao lado. Em Informações, conteúdo Composição. Publique o PDF do corte.

## EXERCÍCIO 42 · OS PONTOS ESPECIAIS (10 min)

1. Ferramenta Parede, na planta: passe o mouse pelo cruzamento de duas paredes (X), pelo meio de uma borda de laje (triângulo) e pelo canto da face (Mercedes).
2. Clique um ponto e passe perto de outra parede: o ⊥ mostra a perpendicular. Desenhe a parede até lá.
3. No 3D, ferramenta Medir: meça do topo de uma parede (Vértice) até a quina da laje.

## EXERCÍCIO 43 · SUPERFÍCIE PELOS PONTOS DE CONTROLE (15 min)

1. Nós paramétricos → Exemplo: Superfície por pontos de controle.
2. No 3D, arraste a alça P1 para cima (↑ e digite a altura): a casca sobe.
3. Arraste a alça P0 da segunda curva até a ponta de uma parede: ela fica preta (presa). Mova a parede com a Seta e veja a casca acompanhar.
4. Assar no modelo e exportar o IFC.

## EXERCÍCIO 44 · ORÇAMENTO E CRONOGRAMA DA CASA (30 min)

1. Abra a casa de exemplo e Projeto → Orçamento e planejamento.
2. Prévia da obra: R-1 normal; ative Projetos e aprovações; informe 6 m de marcenaria. Anote o R$/m².
3. Orçamento: preencha os preços (alvenaria, chapisco, reboco, contrapiso, concreto, forma, armação e esquadrias). Troque o critério da alvenaria para "só vãos maiores que 2 m²" e veja a quantidade mudar.
4. Volte à Prévia: em Vedações e Esquadrias, use o Modelo.
5. Planejamento: início no próximo mês; mude Vedações para 12 dias e veja o caminho crítico. Salve a linha de base, aumente para 15 dias e veja o atraso. Rode a simulação 4D.
6. Modelo 4D/5D: selecione as paredes do térreo, Medir 100 %; uma parede a 40 %. Abra o boletim e exporte o Excel.

## EXERCÍCIO 45 · PUXAR ATÉ O BEIRAL, SELECIONAR COTAS E EDITAR RÓTULOS (20 min)

1. No 3D da casa, desenhe uma forma ao lado e puxe o topo até a quina da laje da cobertura. Veja "Até: vértice" e a altura exata.
2. Na planta, cote duas paredes. Arraste para a direita sobre toda a casa (janela) e depois para a esquerda num pedaço (cruzada). Compare o que entra. Clique numa cota sozinha.
3. Selecione uma parede e use Selecionar semelhantes. Depois, Inverter a seleção.
4. Parede → retângulo girado: um anexo de 4 × 3 m a 15°.
5. Faça um rótulo de composição numa parede: Poppins, negrito, linha curva vermelha de 0,35 mm, ponta em seta maior e máscara. Gere o PDF e confira.

## EXERCÍCIO 46 · A BIBLIOTECA E O PRIMEIRO OBJETO (25 min)

1. Alt B. Na BIMVOS, ponha uma estante de 1,80 m com 6 prateleiras e 2 divisórias. Selecione e mude as divisórias só nesta instância; depois, Aplicar a todos.
2. Ponha uma bancada com cuba de 1,80 m com duas cubas. Abra o Orçamento e ache os serviços dela (por metro e por cuba).
3. Novo objeto: escreva um nicho com o parâmetro "n" de divisões (o exemplo está em docs/BIBLIOTECA.md). Salve, ponha no projeto e exporte o .bvo.
4. Faça uma forma qualquer, selecione e use Salvar a seleção. Ponha duas, uma com o dobro da largura.
5. Exporte o IFC e procure o Pset BIMVOS_Parametros num visualizador.

---

### Próximos exercícios (com as próximas versões)
- 0.3: forma livre e empurrar/puxar; pilares, vigas e ambientes; tipos.
- 0.4: mapa de vistas, cortes, fachadas e cotas.
- 0.5: caderno de pranchas e Projeto legal.
- 0.8.1: sobreposição e tramas também no corte (vetorial), planta de cobertura e de situação, Luminária e Detalhe.
