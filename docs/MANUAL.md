# MANUAL DE USO · BIMVOS STUDIO

> Versão do manual: 0.7 · 30/11/2026 · acompanha o BIMVOS Studio 0.7.0 (protótipo)

O BIMVOS Studio é um software de modelagem BIM que roda no navegador. Você desenha como num croqui, e cada traço já é informação: o tipo da parede, o material, a área, o volume, a porta com sua medida. Dessa informação saem a planta, os quantitativos e o arquivo IFC.

---

## 1. A TELA

A tela segue a organização do ArchiCAD, com o acabamento das apps da Apple: cada coisa tem um lugar fixo. O mapa completo está em [ARQUITETURA.md](ARQUITETURA.md), e a análise das telas do ArchiCAD que deram origem a ele, em [REFERENCIA_ARCHICAD.md](REFERENCIA_ARCHICAD.md).

| Parte | Onde fica | Para que serve |
|---|---|---|
| **Início** | Botão da casa (⌂), Arquivo → Início ou Ctrl N | Novo projeto a partir de um modelo (em branco, casa, lote, edifício), continuar o projeto guardado, abrir, importar SketchUp, aprendizado e novidades |
| **Barra de menus** | Topo | Arquivo, Edição, Vista, Modelagem, Documentação, Projeto, Janela, Ajuda. O que ainda vai chegar aparece em cinza, com a versão |
| **Barra de informações** | Abaixo dos menus | A ferramenta ativa com o tipo, o método (reta/arco; retângulo, contorno ou vara mágica; reta, L ou U) e a medida principal. Com algo selecionado: o elemento, o ID, o tipo, o nível e a camada, que se trocam ali mesmo. À direita, a edição: mover, copiar, girar, espelhar, paralela, estender, aparar, dividir, apagar |
| **Caixa de ferramentas** | Esquerda | Seções recolhíveis: Seleção, Modelagem, Desenho livre, Ponto de vista, Documentação, Eixos e guias, Paramétrico. "+ n em breve" mostra as próximas |
| **Abas das vistas** | Acima do desenho | Cada vista aberta (planta, corte, fachada, 3D, vista salva, prancha) vira uma aba. × fecha a aba |
| **Navegador** | Direita, em cima | **Projeto** (plantas, cortes, fachadas, 3D, quadros), **Vistas** (vistas salvas com camadas, em pastas), **Pranchas** (caderno em pastas e pranchas-modelo) e **Publicar** (conjuntos de saída) |
| **Bandeja** | Direita, embaixo | **Informações** (tudo sobre a seleção ou a ferramenta), **Camadas** (em pastas, com combinações), Estrutura, Materiais, Biblioteca, Ambientes, Quantitativos |
| **Barra de status** | Rodapé | A ferramenta ativa, a dica, Planta/3D (F2/F3), o nível, o sol e a caixa **Medida** |

- **Vista:** liga e desliga a grade, a origem e cada encaixe. **Janela:** mostra e esconde cada painel, deixa a caixa compacta ou abre a tela cheia (Ctrl+\).
- **Ajuda:** Central de aprendizado, Atalhos e o Catálogo com todos os ícones.

## 2. NAVEGAR

| Com o mouse | Com o trackpad | Teclado |
|---|---|---|
| Botão direito arrastando: orbitar | Dois dedos: mover a vista | **P** alterna 3D e Planta |
| Botão do meio arrastando: mover a vista | Pinça: zoom | **Shift+Z** enquadra o modelo |
| Roda: zoom no ponto do cursor | Alt + dois dedos: orbitar | **Espaço + arrastar**: mover a vista |

Na **Planta**, a vista é de cima, com um plano de corte a 1,20 m do nível atual. O que o corte atravessa aparece cheio (poché), as portas mostram o giro e as janelas, os vidros.

## 3. DESENHAR COM PRECISÃO

### Encaixes
Ao passar o cursor, o BIMVOS mostra onde o ponto vai cair:
- **Ponta** (verde): fim de uma parede ou canto de uma laje.
- **Meio** (azul): meio de uma parede.
- **Na parede** (laranja): qualquer ponto sobre o eixo.
- **No eixo vermelho / verde**: a linha está alinhada com os eixos do eixo de trabalho.
- **Canto do objeto** e **Origem do eixo**.

Sem encaixe, o ponto anda de 1 em 1 cm, medido no eixo de trabalho.

### Eixo de trabalho (Y)
Para desenhar um bloco girado, mude o eixo de trabalho, como os Eixos do SketchUp:
1. Tecle **Y**.
2. Clique na nova origem (o ponto zero).
3. Clique na direção do eixo vermelho, ou digite o ângulo e tecle Enter.

A grade, os eixos e os encaixes passam a seguir o novo eixo. Para voltar, use **Projeto → Voltar ao eixo do projeto**.

### Medida digitada
Com uma ferramenta em uso, **digite um número** (vai direto para a caixa Medida) e tecle Enter:
- `4` ou `4,00`: 4 m na direção em que o mouse está apontando.
- `3;2`: 3 m em x e 2 m em y a partir do último ponto.
- `50cm`: também vale.

## 4. FERRAMENTAS

### Selecionar (V)
- Clique num elemento para selecionar; **Shift** soma ou tira da seleção.
- Clique numa porta ou janela para selecionar só ela.
- Numa parede selecionada aparecem três alças:
  - **ponta a** e **ponta b**: arraste para mover a ponta. As paredes ligadas nela vão junto;
  - **meio**: arraste para curvar a parede.
- **Delete** apaga. **Ctrl+A** seleciona tudo.

### Mover (M)
Selecione, tecle M, clique no ponto base e no destino, ou digite a distância.

### Forma (R) e Empurrar/Puxar (U): o estudo livre, como no SketchUp
- **R** abre a Forma em retângulo e **L** em contorno; dentro dela, **C** troca para círculo.
  - Retângulo: dois cantos, ou digite `8;6`.
  - Círculo: centro e raio, ou digite o raio.
  - Contorno: os cantos, e feche no primeiro ponto ou tecle Enter.
- A forma nasce como uma face no nível, na camada **Formas (estudo)**.
- **U** (Empurrar/Puxar) vai para o 3D:
  - clique na forma, suba ou desça o mouse e clique de novo, ou digite a distância;
  - logo depois de desenhar, basta teclar U, digitar `3` e Enter: a última forma sobe 3 m;
  - funciona também em paredes (muda a altura).
- No inspetor da forma: altura, base, cor, área e volume.

**Forma → Elemento** (no inspetor da forma):
- **Virar laje:** o mesmo contorno, com a espessura da forma (até 60 cm) e o topo no alto dela.
- **Virar paredes:** uma parede por lado, do tipo escolhido, com a face de fora no contorno e a altura da forma.
- **Reconhecer pela forma:** decide pela geometria (veja abaixo).

### Parede (W)
1. Escolha o tipo no inspetor (alvenaria 14, alvenaria 19, drywall, concreto) e, se quiser, a altura. Vazio = até o nível de cima, ou até embaixo da laje que estiver lá.
2. Clique no começo e em cada canto. As paredes se juntam sozinhas: em L com meia-esquadria, em T paradas na face da outra.
3. Clique no primeiro ponto para fechar, ou Esc para terminar.
4. **A** troca para **arco**: clique no começo, no fim e depois na curvatura (ou digite a flecha).

### Pilar (I)
- Escolha o tipo no inspetor: 14 × 30, 20 × 20, 20 × 40, circular Ø 30 ou metálico.
- Clique para pôr. Ele encaixa em pontas de parede, cantos e centros de outros pilares.
- **R** gira 90° antes de clicar; digite um número para outro ângulo.
- Vai do nível atual até o de cima. No inspetor dá para fixar uma altura própria.

### Viga (G)
- Clique de apoio em apoio, em cadeia, como a parede; Esc termina.
- O topo fica no nível de cima (o campo **Topo** sobe ou desce).
- Na planta e na prancha aparece tracejada, porque está acima do corte.

### Ambiente (Z): a zona com nome e área
- **Clique dentro do espaço fechado por paredes:** o Studio acha o contorno sozinho, pelas faces internas. Os vãos de porta não vazam, e os pilares soltos no meio são descontados.
- Antes de clicar, dê o **nome** e a **categoria** no inspetor. A categoria pinta o fundo: social, íntimo, serviço, área molhada, circulação ou externo.
- **L** troca para desenhar o contorno à mão (varanda, área sem parede).
- Clicar num ambiente que já existe seleciona ele.
- No inspetor: nome, número, categoria, piso, área útil, perímetro, pé-direito e volume.
- **Refazer pelo clique** recalcula o contorno depois que as paredes mudam.
- O painel **Ambientes**, à esquerda, é o **quadro de áreas** do nível, com o total.
- Na planta aparecem o nome e a área de cada um. No 3D os ambientes ficam ocultos, como no ArchiCAD.

### Laje (S)
- Clique nos cantos e feche no primeiro ponto (ou Enter).
- **R** troca para **retângulo**: dois cantos opostos, ou digite `6;4`.
- No inspetor: tipo (maciça, nervurada, piso) e **Topo**, a diferença para o nível (por exemplo -0,05 para um piso rebaixado).

### Porta (D) e Janela (J)
- Escolha o tipo no inspetor e passe o mouse sobre uma parede: a esquadria aparece no lugar, de 5 em 5 cm.
- Clique para colocar. **F** inverte o lado de abertura antes de clicar.
- Digite um número para pôr a esquadria a essa distância da ponta da parede.
- Selecionada, a esquadria tem no inspetor largura, altura e peitoril próprios (vazio = os do tipo), posição, lado e mão.

### Objeto (O): a biblioteca
- No inspetor, escolha o objeto: dormitório, estar, jantar, cozinha, banheiro, serviço, escritório.
- Passe perto de uma parede: o objeto encosta e fica de frente para o ambiente.
- Longe das paredes, segue o eixo de trabalho.
- **R** gira 90° e **F** espelha, antes de clicar.
- Selecionado, o objeto tem rotação, altura sobre o nível, espelhamento e camada no inspetor.

### Medir (T)
Clique em dois pontos: a distância aparece no aviso e na caixa Medida.

## 4b2. CONSTRUÇÃO: COBERTURA, ESCADA, GUARDA-CORPO, PAREDE CORTINA E TERRENO

Ficam no grupo **Construção** da caixa de ferramentas e no menu **Criar**. Antes de desenhar, as opções aparecem em Informações. A prévia mostra o elemento pronto enquanto você desenha.

### Cobertura (A)
- Desenhe pelo contorno das paredes: dois cantos para um retângulo, ou **R** para contorno livre (feche no primeiro canto ou com Enter).
- **Vara mágica** (barra de informações): um clique dentro das paredes e a cobertura segue a face externa delas. Na **Laje**, a vara mágica segue o espaço interno.
- **Tipo:**
  - quatro águas;
  - duas águas: as águas saem do lado indicado em "Lado da água" e do oposto; −1 escolhe o lado mais comprido;
  - uma água;
  - plana.
- **Inclinação** em %. Telha cerâmica pede de 30 a 35 %; telha metálica, de 5 a 10 %.
- **Beiral:** quanto a cobertura avança para fora das paredes.
- **Base:** a cobertura nasce no topo do nível. Na linha das paredes ela está na base; no beiral, um pouco abaixo.
- **Em planta:** aparecem o beiral, a cumeeira e os espigões.
- **Quantidades:** área inclinada (a do telhado), projeção, altura da cumeeira.
- **Limite desta versão:** contornos em L ou em U pedem uma cobertura para cada braço.

### Escada
- Clique no pé da escada e depois na direção da subida.
- Os degraus saem do desnível até o nível de cima. Com 3,00 m de desnível, são 18 espelhos de 16,7 cm e pisos de 30,2 cm, conferidos pela fórmula de Blondel (2e + p entre 63 e 65 cm).
- **I:** reta. **L:** em L, com patamar. **U:** em U, com patamar. **F:** a volta vira para o outro lado.
- **Largura:** 1,20 m (NBR 9050). O piso e o desnível podem ser fixados à mão.
- **Em planta:** pisos, linha de percurso com o círculo de saída e a seta de chegada.

### Guarda-corpo
- Clique em cada canto. Enter ou Esc termina; a cadeia inteira vira um só guarda-corpo.
- **Vidro com corrimão**, ou **barras verticais** com vão de até 11 cm. Altura de 1,10 m (NBR 14718) e montantes a cada 1,5 m, no máximo.

### Parede cortina
- Desenhe como a parede: um elemento por trecho, até o nível de cima.
- **Perfil:** alumínio 50 × 150, alumínio leve, structural glazing ou aço. Cada perfil já traz a sua modulação, que pode ser trocada em "Módulo" e "Travessas a cada".
- **Quantidades:** painéis de vidro, metros de montantes e de travessas.

### Terreno
- Desenhe o contorno do lote. O terreno fica selecionado: dê a cota de cada canto em Informações.
- **Adicionar pontos cotados:** digite a cota (ex.: 2,5) e clique no lugar. Esc termina.
- A superfície é triangulada (Delaunay). Em planta, o terreno aparece pelas **curvas de nível**; a equidistância vem de "Curvas a cada".
- **Quantidades:** área do lote, área da superfície e volume acima da cota 0, que serve de base para o movimento de terra.

### Editar e exportar
- Mover, Copiar, Girar e Espelhar valem para os cinco elementos. Espelhar uma escada em L ou em U troca o lado da volta.
- **No IFC:**
  - IfcRoof (com o tipo: quatro águas, duas águas, uma água, plana);
  - IfcStair (lance reto, um quarto de volta, meia-volta, com espelho e piso);
  - IfcRailing;
  - IfcCurtainWall;
  - terreno como IfcGeographicElement (IFC 4 e 4.3) ou proxy (2x3), dentro do IfcSite.

## 4b2b. DOCUMENTAÇÃO AUTOMÁTICA

- **Documentação → Cotar a planta (cotas externas):** cota as quatro fachadas do nível atual. Primeira linha: cantos, vãos e paredes internas; segunda: total. Rode de novo depois de mudar o projeto: as cotas automáticas são refeitas. Cotas feitas à mão não são tocadas.
- **Documentação → Criar ambientes automaticamente:** cria um ambiente em cada espaço fechado do nível, com nome pelo mobiliário. Depois ajuste nome, número e piso em Informações.
- **Montar Projeto legal** faz as duas coisas sozinho em todos os níveis.

## 4b2c. GRELHA, SIGA-ME E COTAS DE ALTURA (0.7.2)

- **Sistema de grelha:** Eixos e guias → Grelha. Confira os espaçamentos (vêm das paredes), escolha se quer pilares nos cruzamentos e crie. Selecione a grelha para renomear eixos ou "Refazer pelos espaçamentos…".
- **Siga-me:** escolha o perfil em Informações (com a ferramenta ativa e nada selecionado). Selecione uma laje, forma, cobertura ou ambiente e chame Siga-me: o perfil corre pelo contorno. Sem seleção, clique o caminho.
  - Platibanda: selecione a laje de cobertura, perfil Platibanda, lado "por dentro".
  - Rodapé: selecione os ambientes, perfil Rodapé, lado "por dentro".
- **Cotas de altura no corte:** automáticas em toda prancha de corte (sem passo extra).

## 4b2d. REPRESENTAÇÃO: VISTAS DO MODELO, SOBREPOSIÇÃO E CANETAS (0.8)

Na barra de baixo, ao lado do nível, ficam três seletores (como no ArchiCAD):
- **Vista do modelo** (ícone do olho): Estudo preliminar (paredes cheias, mobiliário, ambientes coloridos), Aprovação (trama do material, sem mobiliário, com cotas), Executivo (camadas da parede com a trama de cada material, eixos), Leiaute (mobiliário, sem cotas) e Completo.
- **Sobreposição gráfica** (ícone da paleta): Cor conceitual (externas laranja, internas amarelo), Tons de cinza, Estrutural (estrutura em azul, o resto em cinza) e Reforma (marque cada elemento em Reforma, na barra de informações: a construir em vermelho, existente em cinza, a demolir em amarelo tracejado).
- **Canetas** (ícone da caneta): Arquitetura 1:100, Executivo 1:50, Tons de cinza, Apresentação.

Na prancha, selecione uma planta para dar a ela a sua vista do modelo, sobreposição e canetas. O Projeto legal já sai em Aprovação.

**Gestor de atributos** (Projeto → Gestor de atributos): edite canetas, tramas, materiais (trama e prioridade), categorias de zona, vistas do modelo, regras de sobreposição, propriedades e sistemas de classificação. Em Transferir, exporte os atributos para usar em outro projeto (o padrão do escritório).

**Propriedades e classificação**: com um elemento selecionado, Informações mostra as propriedades que valem para a classe dele e os sistemas de classificação. Para a NBR 15965, importe a tabela (CSV "código;nome" ou XML do ArchiCAD) em Gestor de atributos → Classificação. Tudo vai para o IFC.

## 4b2e. MASSA E TERRENO (0.9, como no Revit)

**Importar o levantamento:** Modelagem → Importar terreno. Escolha o CSV, TXT ou DXF da topografia. Confira a extensão e as cotas, o fuso UTM (Londrina: 22S) e a origem sugerida (o canto do levantamento, arredondado). Em DXF, marque as camadas com as curvas e os pontos. Crie o terreno.

**Localização:** Projeto → Localização. Datum, fuso, E/N do ponto 0 ; 0 do modelo e norte verdadeiro. Se souber a coordenada de um marco, use "especificar coordenadas num ponto".

**Modificar o terreno:** selecione o terreno e use, em Informações:
- **Plataforma**: desenhe o platô; dê a cota em Informações. O corte e o aterro aparecem na plataforma e no terreno.
- **Subdivisão**: calçada, via ou gramado sobre a superfície, com material.
- **Criar terreno proposto**: o existente fica tracejado na planta e o proposto mostra corte, aterro e saldo contra ele.

**Lote:** desenhe com a ferramenta Lote ou use Modelagem → Lote por rumos e distâncias (copie da matrícula, com os confrontantes). Selecione o lote para editar os recuos, ver os índices, abrir o **memorial descritivo** e criar o **envelope de zoneamento** (recuos + gabarito).

**Massa:** desenhe uma Forma e puxe (U) até cruzar os níveis. Em Informações aparecem os **pavimentos de massa** (área por andar). Em "Modelar pela face": paredes, lajes, cobertura, pele de vidro ou o edifício inteiro.

**Sobre a face:** no 3D, com a Forma, passe o mouse no topo de uma forma, laje ou plataforma: a dica mostra a cota. Desenhe e tecle U para puxar a partir dali.

**Transição e revolução:** selecione a forma e escolha "Forma da massa". Transição: escala, giro e deslocamento do topo. Revolução: cúpula, cone, torre com cúpula, hiperboloide ou um perfil digitado (raio ; altura).

**Situação e implantação:** na barra de baixo, Vista do modelo → Situação e implantação; ou monte o Projeto legal com um lote no modelo, que a prancha A01 já sai assim.

## 4b2f. GRUPOS E COMPONENTES (SketchUp)

- Selecione e tecle **Ctrl+G** (grupo) ou **Ctrl+Shift+G** (componente).
- Clicar num membro seleciona o grupo todo. **Duplo clique** entra para editar (o resto fica translúcido); **Esc** sai.
- Copie um componente (C) para ter outras instâncias. Ao sair da edição de uma, todas mudam. Para separar uma, **Tornar único**.
- **Explodir** solta os elementos. Tudo também está em Edição.
- **Empurrar/Puxar (U)** pega o topo ou qualquer face lateral da forma.

## 4b3. DOCUMENTAÇÃO E PONTO DE VISTA: ANOTAÇÕES, ELEVAÇÃO, CÂMERA E AXONOMETRIA

As anotações ficam na planta do nível (camada Cotas e cortes) e saem no PDF. Selecione com um clique sobre a linha ou o texto; Informações mostra o que dá para mudar.

- **Cota de nível:** clique no piso. Ela lê o topo da laje naquele ponto (ou a cota do nível, fora das lajes) e se atualiza quando a laje muda. Para fixar uma cota, digite o valor antes de clicar ou preencha "Cota" em Informações.
- **Texto:** clique onde vai o texto e escreva em Informações (o campo já vem selecionado). A altura é em metros do desenho: 0,25 dá 5 mm na escala 1:50. Também dá para girar.
- **Etiqueta:** clique num elemento e depois onde vai o texto. Ela lê a informação do elemento:
  - parede: o tipo;
  - janela: código, largura × altura e peitoril;
  - porta: código e medidas;
  - ambiente: número, nome e área;
  - laje: tipo e área;
  - escada: espelho e piso;
  - cobertura: inclinação e telha.

  A etiqueta acompanha o elemento quando ele muda. Um texto escrito em Informações substitui o automático.
- **Cota radial:** clique numa parede curva; aparece o raio (R) do centro até o arco.
- **Cota de ângulo:** clique no vértice e num ponto de cada lado.
- **Elevação:** como o Corte, mas a vista não corta o modelo. Desenhe a linha de onde se olha (F inverte). Ela entra no Navegador em Fachadas, ao lado das quatro automáticas.
- **Câmera:** clique onde está o olho e depois para onde ele olha. A vista 3D, a 1,60 m do piso, abre na hora e fica no Mapa de Vistas, com as camadas. O símbolo da câmera aparece na planta do nível.
- **Axonometria:** Navegador → Projeto → 3D → Axonometria, ou Vista → Axonometria. É uma projeção paralela, sem perspectiva, que já abre num ângulo isométrico.

## 4b4. ABERTURA, TIPOS E PRANCHAS-MODELO

### Abertura (vão e furo)
Na barra de informações há dois métodos:
- **Na parede:** vão sem esquadria, como passagem ou shaft. Passe sobre a parede e clique, ou digite a distância da ponta. Os tipos prontos são Vão 80 × 210, Passagem 150 × 240 e Shaft 40 × 40. No IFC, sai só o IfcOpeningElement, sem porta nem janela.
- **Na laje:** furo para shaft ou vão de escada. Dois cantos opostos dentro da laje do nível (ou digite "1,2;2,8"). A planta mostra o furo com o X de vazio, a área da laje desconta o furo e o IFC leva o perfil vazado.

### Tipos (Projeto → Tipos…)
Como as Estruturas Compostas do ArchiCAD e os Tipos do Revit: mudar um tipo muda todos os elementos dele.
- **Seis abas:** Paredes, Lajes, Esquadrias, Pilares, Vigas e Pele de vidro.
- **Edição:** nome, medidas, cor e material, direto na tabela. A coluna "Usos" mostra quantos elementos usam o tipo.
- **Novo, Duplicar (⧉) e Apagar (×).** Só se apaga um tipo sem uso.
- **Paredes:** clique numa linha para ver as **camadas**, de uma face à outra (material e espessura). A espessura da parede é a soma das camadas.

### Pranchas-modelo (mestres)
No Navegador, aba Pranchas, há quatro mestres: A4 vertical, A3, A2 e A1 horizontais.
- **O que o mestre define:** o formato e o carimbo (escritório, linha de baixo, responsável técnico, registro no CAU ou CREA e proprietário).
- **Alcance:** mudar o mestre muda todas as pranchas que o usam.
- **Na prancha:** em Informações, troque a **Prancha-modelo**; o formato vem junto.

## 4b5. VISTA INTERNA, CLARABOIA, LINHA GUIA E ESCALA

- **Vista interna** (Ponto de vista): clique dentro de um ambiente e saem as **quatro elevações interiores** das paredes dele, nomeadas pelo norte do projeto ("Sala · parede Norte"). Ficam em Navegador → Projeto → Elevações interiores, enquadradas no ambiente e com o símbolo no centro da planta. Como no corte, o que está ao lado do ambiente também aparece; o recorte lateral chega numa próxima versão.
- **Claraboia** (Modelagem): clique sobre uma **cobertura**, e ela segue a água; ou sobre uma **laje** do nível de cima, que ganha o furo sozinha. Largura, comprimento e rotação ficam em Informações (R gira 90°). No IFC sai como IfcWindow do tipo SKYLIGHT.
- **Linha guia** (Eixos e guias), como a fita métrica do SketchUp e as linhas guia do ArchiCAD:
  - clique em dois pontos, ou num ponto e digite o ângulo;
  - a guia é infinita e tracejada;
  - os encaixes passam a usar o **cruzamento de guias**, o **cruzamento da guia com uma parede** e a própria guia ("Na guia");
  - Vista → Apagar as linhas guia do nível.
- **Escala** (Desenho livre), como a do SketchUp:
  - selecione, escolha Escala e clique no ponto-base;
  - digite o fator (2, 0,5 ou 150%), ou clique num ponto de referência e digite o novo comprimento;
  - as posições e as formas crescem; portas e janelas acompanham a parede; espessuras e seções continuam as dos tipos.

## 4b6. PARAMÉTRICO: SUPERFÍCIE NURBS E NÓS (O LADO GRASSHOPPER E RHINO)

### Superfície NURBS
- Ferramenta **NURBS** (seção Paramétrico): dois cantos opostos em planta (ou digite "12;6").
- Em Informações:
  - **forma**: onda, ondas cruzadas, sela (paraboloide hiperbólico) ou cúpula;
  - **amplitude**, **ondas**, **altura da base** e **espessura**;
  - **pontos da rede de controle** (4 a 10 em cada direção);
  - medidas, rotação e material.
- A superfície é uma B-spline de grau 3 que passa pelos cantos da rede. Serve de casca, cobertura livre ou pórtico, e de base para os nós.

### Nós paramétricos
Selecione uma **parede reta**, uma **superfície NURBS** ou um elemento paramétrico e chame **Nós**. Abre-se a gaveta do editor embaixo do desenho, e o resultado aparece vivo no 3D, logo acima.
- **Paleta** (à esquerda):
  - **Entrada:** Número (deslizador), Ponto, Parede, Superfície;
  - **Lógica:** Série, Atrator, Onda (seno), Remapear;
  - **Geometria:** Dividir parede, Dividir superfície;
  - **Componente:** Brises, Painéis perfurados.
- **Ligar:** arraste de uma saída (●, à direita do nó) até uma entrada (à esquerda). Clique numa entrada ligada para soltar o fio.
- **Mover:** arraste o título do nó. Arraste o fundo para andar pela tela; Centralizar volta ao começo.
- **Deslizador:** o modelo muda enquanto você arrasta, e soltar o deslizador vira um passo do Desfazer.
- **Listas:** um número vale para todos os itens de uma lista, como no Grasshopper. Cada saída mostra um resumo em azul (68 quadros, 68 valores…).
- **Exemplos prontos:**
  - Brises com atrator: as lâminas giram mais perto de um ponto;
  - Painéis perfurados em onda: a abertura de cada painel segue uma onda;
  - Brises na superfície NURBS.
- **Dividir parede:** o padrão é a **face externa**, escolhida sozinha pelo lado de fora da casa.
- **Elemento paramétrico:** o editor gera um elemento na camada Fachada. Ele aparece nos quantitativos (número de peças) e no IFC: IfcShadingDevice para os brises e IfcPlate para os painéis (no 2x3, proxy). Se a parede de origem mudar, o paramétrico muda junto.

## 4c. VISTAS: MAPA DO PROJETO, CORTES, FACHADAS E COTAS

### Mapa do Projeto (painel da esquerda, no alto), como o Navegador do ArchiCAD
- **Plantas · níveis:**
  - um clique abre a planta do nível;
  - na planta aberta, **dois cliques** editam o nome e a cota;
  - o **+** do grupo cria um nível novo.
- **Cortes e fachadas:**
  - os cortes que você desenhou e as **quatro fachadas**, que o Studio gera sozinho a partir da caixa do modelo;
  - as fachadas são nomeadas pelo norte verdadeiro (Sul, Leste, Norte, Oeste).
- **3D:**
  - a perspectiva e as **vistas salvas**;
  - o **+** do título do Mapa salva a câmera 3D atual como "Vista N".

### Corte (N)
- Na planta, clique no começo e no fim da linha. As setas mostram para onde se olha, e **F** inverte.
- Abra o corte pelo Mapa do Projeto ou pelo botão **Abrir o corte** do inspetor.
- O corte é **vivo**: o que o plano atravessa aparece cheio (poché) e o resto aparece em vista. Qualquer mudança no modelo já aparece nele.
- **Linhas de nível** com nome e cota ficam à direita.
- Arraste para mover e use a roda para dar zoom. **Shift+Z** enquadra.
- As fachadas são cortes que não cortam: mostram o edifício inteiro de fora.

### Cota (H): presa ao modelo
- Clique nos dois pontos e depois no afastamento, ou digite o afastamento.
- A cota encaixa em pontas de parede, centros de pilar e **bordas de vão**, e fica **presa** a eles: se a parede crescer ou a porta andar, a cota acompanha sozinha.
- **Cotar a parede** (no inspetor da parede) faz a cadeia completa: cada trecho entre os vãos e a cota total, mais afastada.
- Clique na linha da cota para selecionar; o inspetor mostra o afastamento e se ela está presa.

### Estudo de sol (botão ☀, ao lado de 3D/Planta)
- Liga as **sombras reais** no 3D, pela localização do projeto (Projeto → Local), pelo norte verdadeiro e pela data e hora.
- No painel:
  - escolha a data, ou um dos atalhos **Verão** (21/12), **Equinócio** (20/03) e **Inverno** (21/06);
  - arraste a hora, ou aperte **▶** para animar o dia inteiro.
- O painel mostra a altura e o azimute do sol, o rumo (N, NE, L…) e a hora em que ele nasce e se põe.
- Um chão claro recebe as sombras. **Salvar imagem da vista** (Arquivo) grava a cena com as sombras.

## 4d. CADERNO DE PRANCHAS E PROJETO LEGAL

### Caderno de pranchas (no fim do Mapa do Projeto)
- **+** cria uma prancha (A01, A02…), que abre no meio da tela como uma folha. A folha na tela é **exatamente** o PDF que vai sair.
- **Pôr uma vista** (no inspetor, sem nada selecionado):
  - escolha uma planta, um corte, uma fachada, o quadro de áreas, o quadro de esquadrias ou as estatísticas;
  - escolha a escala e clique em **Pôr na prancha**.
  - Cada vista tem a sua escala. Se as escalas forem diferentes, o carimbo mostra **INDICADA**, como no Revit.
- **Arraste** a vista para mover. Clique nela para mudar a escala, abrir a vista ou tirá-la da prancha.
- **Arrumar as vistas** distribui tudo em linhas, sem sobrepor.
- Na prancha dá para mudar o número, o nome e o formato (A4 a A1).
- Tudo é vivo: mudou o modelo, a prancha e os quadros mudam junto.

### Quadros
- **Quadro de áreas:** número, ambiente, nível, piso e área útil, com o total.
- **Quadro de esquadrias:** código, descrição, L × H, peitoril e quantidade, agrupados por tipo e medidas.
- **Estatísticas do projeto:**
  - a área construída por nível: a projeção com as paredes, calculada pelo contorno externo. Muros soltos ficam de fora;
  - a área total e a de projeção;
  - a taxa de ocupação (TO), o coeficiente de aproveitamento (CA) e a taxa de permeabilidade.
  - Informe a área do terreno e a área permeável em **Projeto → Local**.

### Montar Projeto legal (um clique)
- Gera o caderno inteiro, numerado:
  - plantas de cada nível com paredes, numa escala comum (a primeira leva o quadro de áreas e as estatísticas);
  - cortes, de dois em dois;
  - as quatro fachadas, de duas em duas;
  - o quadro de esquadrias.
- Rodar de novo refaz só as pranchas do Projeto legal. As pranchas que você montou à mão ficam.

### Publicar caderno (PDF)
- Gera um PDF com todas as pranchas: plantas em vetor, cortes e fachadas a 200 dpi, quadros e carimbo.
- **PDF desta prancha** (no inspetor) publica só a prancha aberta.

## 5. EDITAR

Selecione e use a barra de edição, ou tecle o atalho.

| Ferramenta | Tecla | Como usar |
|---|---|---|
| **Mover** | M | Ponto base e destino, ou digite a distância. **Ctrl** troca para copiar |
| **Copiar** | C | Ponto base e destino. Logo depois, digite `x3` e Enter para 3 cópias na mesma distância, ou `/3` para dividir a distância em 3 |
| **Girar** | Q | Centro, direção de partida e direção final. Trava a cada 15°. Digite o ângulo. **Ctrl** gira uma cópia |
| **Espelhar** | K | Dois pontos do eixo de simetria. **Ctrl** mantém o original |
| **Paralela** | F | Passe sobre uma parede e clique do lado da nova, ou digite a distância |
| **Estender** | E | Clique perto da ponta: ela vai até a próxima parede à frente |
| **Aparar** | X | Clique no trecho que sai: o trecho entre dois cruzamentos é apagado (e as aberturas nele) |
| **Dividir** | B | Clique onde a parede se parte, ou digite a distância desde a ponta. As aberturas ficam na parte em que estão |

Estender, aparar e dividir funcionam em paredes retas.

## 6. INFORMAÇÃO

- **Inspetor:** mostra a classe IFC (IfcWall, IfcSlab, IfcDoor, IfcWindow), o código do elemento e as quantidades (espessura, área líquida descontando os vãos, volume).
- **Quantitativos** (painel da esquerda): comprimento e área de paredes, volume de alvenaria, área e volume de lajes, área de esquadrias. Atualizam a cada mudança.
- **Níveis:** clique para trabalhar no nível; **dois cliques** para mudar o nome e a cota; **+** cria um nível novo acima.
- **Camadas**, como no ArchiCAD:
  - Paredes, Lajes e pisos, Mobiliário e Referência já vêm prontas; **+** cria outra;
  - o **olho** mostra ou oculta e o **cadeado** trava (o que está travado não se seleciona);
  - **um clique** seleciona tudo da camada e **dois cliques** renomeiam;
  - a camada de cada elemento se troca no inspetor, um a um ou vários de uma vez.
- **Materiais** (Projeto → Materiais): cor, categoria e **prioridade de interseção** (0 a 999). O material de maior prioridade corta o outro nos encontros, como no ArchiCAD.

## 7. PROJETO E LUGAR

**Projeto → Local, norte e levantamento:**
- nome, autor, endereço e cidade;
- latitude, longitude, altitude e fuso (vêm prontos para Londrina, PR);
- **norte verdadeiro:** o ângulo do norte em relação ao "para cima" da planta. A rosa dos ventos da tela e das pranchas gira junto;
- **ponto de levantamento:** as coordenadas UTM (E, N e cota) da origem do projeto e o sistema (EPSG 31982 = SIRGAS 2000 / UTM 22S).

Tudo isso vai para o IFC: o terreno com latitude e longitude, o norte e, no IFC 4 e no 4.3, a conversão para o mapa.

## 8. ARQUIVOS

| Menu Arquivo | O que faz |
|---|---|
| Novo projeto | Começa do zero |
| Abrir o exemplo | Casa térrea com sala, quartos, banheiro, varanda e um muro curvo |
| Abrir… / Salvar (.bimvos) | O projeto inteiro num arquivo (Ctrl+S) |
| Importar SketchUp (.skp) | Abre arquivos do SketchUp 4 ao 2026, sem precisar do SketchUp. Cada componente ou grupo vira uma peça, com a cor original, e as etiquetas viram camadas (SKP · nome). As peças entram no nível atual e já ficam selecionadas. Depois, **Reconhecer N peças** (no inspetor) transforma cada uma: placa em pé fina (até 60 cm, com 1 m ou mais de altura) vira **parede**, com o tipo da espessura certa ou um tipo novo; placa deitada fina (até 50 cm) vira **laje**; o resto vira **forma** de estudo. O nome do SketchUp fica |
| Exportar IFC (2x3, 4, 4.3) | Escolha a versão. Vão os pavimentos, as paredes com camadas de material, os vãos, as portas, as janelas, as lajes, os objetos, as camadas, o local, o norte, as propriedades e as quantidades. Abre no Revit, ArchiCAD, BIMcollab, Trimble Connect |
| Pranchas em PDF (Ctrl+P) | Uma planta por nível e uma prancha por corte ou fachada escolhida, em A4, A3, A2 ou A1. A escala é automática ou a que você escolher. As plantas são vetoriais, com poché, esquadrias, mobiliário, ambientes, cotas, linhas de corte, norte e escala gráfica. Os cortes e fachadas saem **vetoriais** (poché nas peças cortadas e linhas finas no que fica em vista, com as linhas ocultas removidas), ou, se preferir, como imagem com cores e materiais a 200 dpi; sempre em escala exata, com as linhas de nível e as cotas de altura. Todas levam o carimbo da BIMVOS |
| Exportar DXF (plantas, cortes e fachadas) | Escolha as plantas e os cortes ou fachadas: vão todos num arquivo DXF (AutoCAD R12, em metros), lado a lado, com título. Abre em AutoCAD, BricsCAD, DraftSight, QCAD e LibreCAD. Cada classe vai para uma camada (A-PAREDE, S-PILAR, I-MOBILIARIO, C-LOTE…), junto com a camada do modelo. As cotas chegam editáveis; o mobiliário e os componentes chegam como blocos; o poché e as tramas ficam em camadas próprias (…-POCHE e …-TRAMA), para ligar ou desligar. Os cortes e fachadas saem em linhas, com as linhas ocultas removidas |
| Salvar imagem da vista | PNG do que está na tela |

O projeto também fica guardado no navegador e volta quando você abre a página de novo.

## 9. ATALHOS

Todos os atalhos podem ser trocados em **Ajuda → Atalhos de teclado**: procure o comando, clique em **Gravar** e aperte a combinação (Ctrl, Alt, Shift + tecla). O × remove. **Exportar** guarda um .json para levar a outro computador; **Voltar ao padrão** desfaz tudo. Os números sempre vão para a caixa Medida. Novos na 0.10: **Ctrl T** Definições do elemento, **Ctrl G** criar grupo, **Ctrl Shift G** componente, **Ctrl Shift H** ocultar o resto do modelo na edição de grupo.


| | | | |
|---|---|---|---|
| V | Selecionar | Ctrl+Z | Desfazer |
| M | Mover | Ctrl+Shift+Z / Ctrl+Y | Refazer |
| C | Copiar (`x3` = matriz) | Ctrl+S | Salvar |
| Q | Girar | Ctrl+P | Pranchas em PDF |
| K | Espelhar | Ctrl+A | Selecionar tudo |
| F | Paralela | Delete | Apagar |
| E | Estender | Esc | Termina / volta a Selecionar |
| X | Aparar | P | 3D ou Planta |
| B | Dividir | Shift+Z | Enquadrar |
| R | Forma: retângulo (C círculo) | | |
| L | Forma: contorno | | |
| U | Empurrar/Puxar | | |
| I | Pilar (R gira) | | |
| G | Viga | | |
| Z | Ambiente (L contorno) | | |
| H | Cota (presa ao modelo) | | |
| N | Corte (F inverte o lado) | | |
| W | Parede (A = arco) | Espaço | Mover a vista |
| S | Laje (R = retângulo) | | |
| D | Porta (F = lado) | | |
| J | Janela | | |
| O | Objeto (R gira, F espelha) | | |
| T | Medir | | |
| Y | Eixo de trabalho | | |


## 10. DEFINIÇÕES DO ELEMENTO E FAVORITOS (0.10)

**Ctrl T**, o botão ⚙ na barra de informações ou o **duplo clique na ferramenta** abrem as definições, como no ArchiCAD.
- **Com elementos selecionados**, "Aplicar à seleção" muda só eles. **Sem seleção**, "Usar como padrão" muda a ferramenta: tudo que você desenhar depois nasce assim.
- **Geometria e posicionamento:** tipo, alturas, nível, reforma (os campos da ferramenta).
- **Planta e corte:** o que o plano de corte pega (cor e espessura da linha, trama e fundo) e o que fica em vista (linha, espessura, trama da superfície), mais o tipo de linha. Vazio = vem da caneta e do material. É assim que se faz uma planta artística (fundos coloridos) ou preto e branco (fundo preto no corte, linhas finas na vista) sem mexer nos materiais.
- **Modelo:** a cor no 3D.
- **Classificação e propriedades:** as mesmas de Informações.
- **Favoritos:** dê um nome e salve "neste projeto" (vai junto com o arquivo) ou "na minha biblioteca" (fica no navegador, para todos os projetos). Um clique no favorito aplica.
- A sobreposição gráfica (0.8), quando ligada, fica por cima da representação do elemento.

## 11. PERFIS DA CAIXA (0.10)

No alto da caixa de ferramentas, escolha o perfil de trabalho: **Completo**, **Arquitetura**, **Interiores** (objeto, ambiente, parede, porta, janela, forma, Siga-me e escala, com a biblioteca de mobiliário por categoria logo abaixo: um clique escolhe a peça e já entra na ferramenta Objeto), **Implantação**, **Estrutura** e **Estudo de massa**. O perfil fica guardado.

## 12. ANÁLISE SOLAR (0.11)

Abra pelo **botão da barra de baixo** (o sol com o quadriculado colorido, ao lado do botão do estudo de sol), por **Alt R** ou por **Vista → Análise solar**. O painel abre ao lado do 3D.
1. **Clima.** Sem arquivo, o cálculo usa um céu claro estimado para o local do projeto (Projeto → Local): serve para comparar opções, mas dá valores acima do real, porque não tem nuvens. Para o clima real, baixe o arquivo da cidade (ou da estação mais próxima) em climate.onebuilding.org (link "onde baixar") e clique **Carregar EPW ou .zip**. O .zip pode ir direto. O arquivo fica guardado no navegador.
2. **Período e horas.** Ano inteiro, verão, inverno ou um mês, e a faixa de horas (por exemplo, das 8 às 18).
3. **Medir.** Radiação (kWh/m² no período) ou horas de sol direto.
4. **Precisão.** 1 m é rápida, para estudo de massa; 50 cm é o padrão; 25 cm serve para o detalhe de uma fachada.
5. **Calcular.** As faces ganham cores (azul = pouco, vermelho = muito), já com as sombras do próprio modelo e do terreno. O vidro deixa o sol passar.

O resultado mostra:
- a legenda, com a escala de **tudo** ou **só das fachadas** (a cobertura costuma receber muito mais e "apaga" as paredes);
- a **média da seleção**: clique num elemento;
- as **fachadas por orientação** (só as faces externas): onde vale proteger e onde cabe abrir;
- a **cobertura**, com o potencial fotovoltaico estimado (70 % da área, módulos de 21 %, desempenho de 80 %);
- a **carta solar** (trajetória do sol no dia 21 de cada mês, com as horas) e, com EPW, a **rosa dos ventos** (frequência e velocidade por direção);
- **Exportar .csv**, com a média de cada elemento.

Se o modelo mudar, o mapa some: clique **Recalcular**.

## 13. PERFIS DE PILARES E VIGAS (0.12)

**Projeto → Biblioteca de perfis**, o botão "Biblioteca de perfis" nas opções do Pilar e da Viga, ou o botão nas Definições do elemento (Ctrl T).
- À esquerda, as famílias: **aço laminado** (W e HP da Gerdau, I e U padrão americano, cantoneiras), **aço formado a frio** (Ue e U, NBR 6355), **tubos** (quadrado, retangular, circular), **concreto** e **colunas clássicas**.
- No meio, as seções com a miniatura e a massa linear. A busca procura em todas as famílias: "W 310", "Ue 200", "tubo 150", "jônica".
- À direita, a ficha: d, bf, tw, tf (ou t e Ø), o tamanho em centímetros e os kg/m.
- **Pilar** ou **Viga**, no alto, diz onde vai o perfil. Com elementos selecionados, "Aplicar à seleção" troca o tipo deles; sem seleção, o perfil vira o tipo da ferramenta e é só clicar para pôr. Duplo clique na miniatura aplica direto.
- As colunas clássicas pedem o **diâmetro do fuste**; a altura vem do nível. Base, fuste (com êntase e caneluras) e capitel seguem as proporções de Vignola: toscana (7 módulos), dórica (8), jônica (9) e coríntia (10).
- Na planta, os tubos mostram o vazio e as colunas mostram o fuste cortado com as caneluras, mais o plinto e o ábaco em projeção. O IFC leva o nome do perfil, a norma e a massa.

## 14. EDITAR A PAREDE POR DENTRO (0.12)

Como entrar num grupo do SketchUp: **duplo clique na parede** com a Seta (ou a ferramenta **Na face**, em Desenho livre). O resto do modelo fica translúcido (Ctrl Shift H esconde) e a barra do alto mostra as ferramentas:
1. **R · Retângulo na face:** clique num canto sobre a face lateral e no canto oposto, ou digite largura;altura (ex.: 1,20;0,80). Encaixa nas bordas da parede, dos vãos e dos outros retângulos.
2. **U · Empurrar/Puxar:** clique dentro do retângulo e mova o mouse, ou digite a distância. Para fora vira **saliência** (pilastra, friso, peitoril, moldura); para dentro vira **nicho** (prateleira embutida, rebaixo para quadro de luz). O nicho para a 1 cm da outra face.
3. **Chanfrar quina** (na barra da edição, ou a ferramenta Chanfro): clique perto da quina da ponta e afaste o mouse, ou digite o tamanho (0 tira). O chanfro vai para a planta, o corte, o IFC e o volume.
4. Com o U em outras faces: a **face inteira** engrossa ou afina aquele lado (revestimento, painel); o **topo** muda a altura; as **pontas** mudam o comprimento, sem mexer nos vãos e nos relevos; a **lateral de um relevo** muda o tamanho dele (alargar a pilastra).
5. **Esc** sai da parede.
A parede continua sendo parede: tipo, camadas, vãos, quantitativos e IFC. No IFC, os nichos vão como aberturas de rebaixo (IfcOpeningElement RECESS) e as saliências entram no corpo da parede; o volume líquido já conta os dois. A planta mostra o que o plano de corte pega; o corte e as fachadas mostram tudo.

## 15. EIXOS E TRAVAS (0.13)

Como no SketchUp: ao desenhar ou mover, a linha fica **vermelha** no eixo X, **verde** no Y e **azul** no Z.
- **→** trava no vermelho, **←** no verde, **↑** no azul, **↓** solta (a mesma seta de novo também solta). Um aviso colorido embaixo mostra a trava.
- **Shift** segura o eixo que o Studio está inferindo enquanto você segura a tecla.
- O azul vale no **Mover/Copiar** e no **Medir**, no 3D: chegue perto da vertical do ponto base (ou trave com ↑) e digite a altura. Sobem e descem objetos, massas, lajes, vigas, coberturas, plataformas, perfis e superfícies; paredes, pilares e ambientes ficam no nível (troque o nível deles).
- Os eixos seguem o eixo de trabalho (Y) quando ele está girado.

## 16. PORTAS E JANELAS QUE ABREM (0.13)

- **Operação:** no tipo (Projeto → Tipos → Esquadrias) ou em cada peça (Informações → Operação). Portas: giro, duas folhas, correr, pivotante. Janelas: correr, maxim-ar, basculante, de abrir, pivotante vertical, fixa.
- **Aberta:** em Informações, de 0 a 100 %, com ▶ para animar.
- **Vista → Abrir e fechar portas e janelas:** um controle para todas as que não têm abertura própria, com ▶ para animar. Bom para apresentar e para conferir o giro das portas no leiaute.
- O IFC leva a operação. A planta continua com o símbolo convencional (porta aberta a 90° com o arco).

## 17. PROGRAMAÇÃO VISUAL (0.13)

O lado Dynamo / Param-O / Grasshopper do Studio: **Modelagem → Nós paramétricos** cria o elemento e abre o editor embaixo do desenho.
- **Paleta:** Entrada, Matemática, Listas, Lógica, Geometria, Componente e **BIM**. Arraste de uma saída (●) para uma entrada para ligar; clique numa entrada ligada para soltar.
- **Expressão:** escreva a fórmula com x, y, z (as entradas), i (o índice) e t (de 0 a 1 ao longo da lista), e as funções sin, cos, sqrt, PI, pow, abs… Listas e números se combinam item a item.
- **Nós BIM:** Pilares em pontos, Paredes pela curva, Lajes e Massas pelo contorno, Objetos em pontos. Mostram a prévia viva; **Assar no modelo** cria os elementos de verdade (com tipo, camada, quantitativos e IFC). Mudou o grafo? Asse de novo: os anteriores são substituídos. **Prévia BIM** liga ou desliga a prévia depois de assar.
- **Exemplos:** colunata em arco, torres com atrator, muro em onda, pergolado com ripas em onda, brises e painéis.

## 18. RÓTULOS E LINHAS DE CHAMADA (0.13)

A ferramenta **Etiqueta** agora é um rótulo, como no ArchiCAD: clique no elemento e onde vai o texto. **Shift** no clique faz uma quebra na linha de chamada; clicar num ponto vazio cria um rótulo de texto livre.
Em Informações: **Conteúdo** (automático, tipo, **composição da parede** — uma camada por linha, com material e espessura —, material, área, medidas, ambiente, código, texto livre), **texto livre** com campos ({tipo}, {material}, {area}, {espessura}; | quebra a linha), **ponta** (seta, ponto, traço, xis, nenhuma) e **moldura**. O texto acompanha o modelo: troque o tipo da parede e o rótulo muda.

## 19. DETALHES CONSTRUTIVOS (0.13)

**Documentação → Novo detalhe** (ou a ferramenta **Detalhe**, em Ponto de vista): escolha a origem (um corte ou fachada, a planta de um nível, ou em branco), o nome e a escala (1:1 a 1:50).
- O **fundo** vem do modelo e se atualiza sozinho. **F** desenha o recorte (o que vai para a prancha).
- Ferramentas: **L** linha, **P** polilinha, **R** retângulo, **H** região com trama, **T** texto, **E** rótulo, **D** cota (em centímetros), **C** componente, **V** seleção (arrastar move; Del apaga). Enter termina a polilinha; Shift trava na horizontal ou vertical; encaixa nas pontas do fundo e do desenho. Ctrl Z desfaz.
- **Componentes de detalhe:** isolamento (manta), impermeabilização, bloco, madeira, concreto, argamassa, brita/terra, pingadeira/rufo, perfil de alumínio, vidro, chumbador, seta de caimento, interrupção e eixo. Tamanho e giro mudam depois (selecione).
- À direita, as propriedades: caneta (fina 0,13 a extra 0,70), tipo de linha (tracejada para impermeabilização e oculto, traço-ponto para eixo), trama e fundo das regiões.
- **Pôr na prancha** (ou Pranchas → Pôr uma vista → Detalhe) e **PDF** do detalhe sozinho. Documentação → Detalhes construtivos lista, abre e apaga.

## 20. MARCAS DE DETALHE E DETALHE EM DXF (0.14)

- Um detalhe que sai da planta ou de um corte, com recorte (F no editor), ganha a **marca** nessa vista: o recorte tracejado, a linha e a bolha com o **número** do detalhe e a **prancha** onde ele foi posto ("—" antes de pôr numa prancha).
- **Duplo clique** na bolha (ou na borda do recorte) abre o detalhe.
- No editor do detalhe, sem nada selecionado: **Marca** (mostrar ou ocultar) e **Bolha** (acima ou abaixo, à direita ou à esquerda).
- **DXF** (botão no editor): o detalhe em metros, 1:1, com uma camada por caneta, as tracejadas em camada própria, tramas, textos, rótulos e cotas em centímetros. Abre no AutoCAD, no BricsCAD e no próprio ArchiCAD.

## 21. PLANO DE DESENHO E BASE (0.14)

- Numa ferramenta de desenho (Parede, Laje, Forma, Pilar, Viga, Objeto, Siga-me…), no **3D**, aperte **↑**: o plano de desenho sobe pelo eixo azul a partir do último ponto. Clique na altura ou digite (por exemplo 3, Enter). Um aviso azul embaixo mostra "Plano de desenho a +3,00 m"; tudo o que você desenhar nasce nessa altura. Clique no aviso para voltar ao nível.
- **Paredes e pilares sobem e descem**: Mover com ↑ (eixo azul) ou Informações → **Base sobre o nível**. A altura da peça continua a mesma; o IFC acompanha.

## 22. NURBS, LOFT E GRUPOS NOS NÓS (0.14)

- Categoria **NURBS**: **Curva NURBS** (pontos de controle → curva suave), **Copiar curva** (cópias que sobem, andam, giram e diminuem) e **Loft** (a superfície entre duas ou mais curvas; "passa pelas curvas" ou "suave").
- O loft tem espessura e material, alimenta o **Dividir superfície** (brises e painéis na casca) e, ao **Assar**, vira uma superfície NURBS do modelo (vai para o IFC).
- Exemplos: **Torre torcida** (círculos que sobem, giram e diminuem) e **Cobertura em casca**.
- **Grupos**: Shift + clique nos nós, **Agrupar**. A moldura tem nome (clique para mudar) e cor; arrastar o título move o grupo; × desfaz.

## 23. RÓTULOS E TEXTOS NO CORTE (0.14)

Com um corte aberto, as ferramentas **Etiqueta** e **Texto** desenham no corte. O rótulo lê o elemento clicado (composição da parede, material, tipo) e a ponta fica no ponto clicado. Vão para o PDF e o DXF do corte e não aparecem na planta.

## 24. PONTOS DE ENCAIXE E CURSOR INTELIGENTE (0.15)

O cursor mostra o que está debaixo dele, como no ArchiCAD, e um rótulo diz o nome:

| Cursor | Encaixe |
|---|---|
| "Mercedes" (três traços) | ponta, canto da face, vértice no 3D |
| ✓ | na aresta (borda da laje, face da parede) |
| ✓ grosso | no elemento (na parede) |
| triângulo | meio de qualquer aresta |
| X | interseção de eixos e arestas |
| ⊥ | perpendicular a partir do ponto anterior |
| círculo | centro do arco ou do pilar |
| seta colorida | travado num eixo (vermelho, verde, azul) |

- No **3D**, os vértices das peças encaixam no ar: o topo da parede, a quina da laje, a cumeeira. Só os que se veem.
- **Vista → Ajudas** liga e desliga cada tipo (interseção, perpendicular, centro, meio, arestas).
- A **Seta** ganha o ✓ quando está sobre um elemento: clicar seleciona.

## 25. PONTOS DE CONTROLE NA PROGRAMAÇÃO VISUAL (0.15)

- Com o editor de nós aberto, os nós **Ponto** e **Pontos de controle** mostram **alças** verdes no modelo. Arraste uma alça: os encaixes valem (ponta, meio, interseção, vértice no ar), ↑ sobe pelo eixo azul, e tudo o que depende do ponto (curvas, loft, pilares, brises) muda ao vivo. Ctrl Z desfaz.
- Solte a alça num ponto de um elemento (ponta ou meio de parede, centro de pilar, vértice de laje) e o ponto fica **preso** (alça preta e redonda): mudou a parede, a superfície acompanha. No nó, "soltar" desfaz a ligação.
- **Pontos do elemento**: os pontos e o contorno de um elemento do modelo, para usar nos fios.
- Exemplo **Superfície por pontos de controle**: oito alças controlam duas curvas NURBS e o loft entre elas.

## 26. PRÉVIA E ASSAR: O PARAMÉTRICO NO MODELO (0.16)

O fluxo é o do Rhino com o Grasshopper:

1. **Prévia (viva)**: o elemento paramétrico já está no modelo. Aparece no 3D e na planta, entra nos quantitativos e vai para o IFC (brises como IfcShadingDevice, painéis como IfcPlate). Mudou um número ou arrastou uma alça, tudo se refaz. É o melhor jeito de estudar.
2. **Assar no modelo** (o Bake): o resultado vira elementos independentes, um por peça. São 30 brises, 30 elementos, cada um com material, camada e classe IFC, que dá para selecionar, mover ou apagar. Pilares, paredes, lajes e massas dos nós BIM viram os elementos do Studio. A prévia some depois de assar.
3. Mudou de ideia? Mexa no paramétrico e **asse de novo**: as peças antigas são substituídas. O botão **Prévia** mostra o resultado vivo junto, para comparar.

## 27. CONECTAR IA (0.16)

**Janela → Conectar IA** liga o Studio ao Claude (ou outro assistente com MCP) pelo servidor `tools/bimvos-mcp.mjs`. O passo a passo está em `docs/IA.md`.

Depois de conectado, peça em português: "crie uma casa de 8 × 10 m com laje e duas janelas", "troque as paredes externas para 19 cm", "quanto deu de alvenaria?", "exporte o IFC 4". Cada pedido vira um passo do Desfazer e aparece no registro da janela.

## 28. ESTILOS DO 3D E LENTE (0.16)

- **Vista → Estilo do 3D**:
  - **sombreado com cores**: os materiais com luz de estúdio;
  - **maquete branca**: papel-pluma;
  - **linhas ocultas**: desenho em branco e preto, bom para estudo e apresentação.
- **Vista → Campo de visão**: escolha a lente (14, 18, 24, 28, 35, 50, 85 ou 135 mm) ou arraste a régua de graus.
  - **Shift + rolagem** muda a lente na hora, com o olho parado.
  - Na Medida, digite `24mm` ou `60°`.
  - Interiores pedem 18 a 24 mm; fachadas sem distorção, 50 mm ou mais.

## 29. ORÇAMENTO E PLANEJAMENTO (4D/5D) (0.17)

**Projeto → Orçamento e planejamento** (Alt O) abre o painel da obra ao lado do modelo. A lógica é a do plugin para SketchUp: o modelo é a base, e o orçamento e o cronograma saem dele.

- **Painel**: prévia da obra, medido no modelo, prazo, serviços sem preço e sem código; custo por etapa e por pavimento; curva de desembolso; quadro de áreas.
- **Prévia da obra**:
  - É a estimativa para conversar com o cliente, sem digitar preço: área construída (medida pelas lajes) × CUB/m² do Sinduscon-PR (escolha o projeto-padrão e o padrão).
  - Em cada etapa, use o CUB ou o custo medido no modelo.
  - Marque os itens que o CUB não inclui (fundações, marcenaria, projetos…) e a reserva para imprevistos.
- **Orçamento**: uma linha por serviço, pavimento e etapa, com a quantidade medida no modelo. Digite o preço unitário: ele vale para o serviço em todos os pavimentos. Os critérios de medição dizem como os vãos saem das áreas e se entram vergas.
- **Serviços por material**: o que cada camada gera no orçamento (serviço, código SINAPI ou próprio, medição, unidade, fator, etapa). Mudou aqui, o orçamento é medido de novo.
- **Planejamento**:
  - Escolha o início e a sequência (casa ou edifício) e ajuste os dias de cada tarefa.
  - O Gantt mostra o caminho crítico e a linha de base salva.
  - Clique numa barra para selecionar os elementos no modelo.
  - **Simulação 4D**: arraste o dia ou ▶. No modelo, o que não começou some, o que está em execução fica na cor da etapa e o pronto na cor do material.
- **Modelo 4D/5D**:
  - Escolha o mês e selecione as peças no modelo.
  - **Medir 100 %**, medir um percentual ou **Tirar do mês**.
  - O modelo fica colorido pela situação (a executar, parcial, medido no mês, medido antes) ou pelo previsto × executado.
  - Indicadores físico-financeiros, curva S e **boletim de medição** (Excel e PDF).
- **Exportar para Excel**: quadro detalhado (elemento × camada × serviço) e resumo com preços, em CSV.
- Reforma: o existente fica fora do custo; o que é a demolir vira demolição e entulho.

## 30. EMPURRAR ATÉ UM PONTO, SELEÇÃO, MÉTODOS E RÓTULOS (0.18)

- **Empurrar/Puxar até um ponto:** clique na face e leve o mouse até um ponto de outro elemento (vértice, meio, ponta). A face para no plano desse ponto. O rótulo mostra "Até: …" e a distância; digitar um número continua valendo.
- **Seleção por área (Seta):**
  - Arraste para a direita: pega o que fica inteiro dentro (janela).
  - Arraste para a esquerda: pega o que toca (cruzada).
  - Polígono: na Caixa de Informações, escolha o laço, clique os cantos e feche com Enter ou duplo clique.
  - Shift soma à seleção. Cotas, rótulos, textos e cortes entram.
  - Edição → Selecionar semelhantes (Ctrl Shift A) e Inverter a seleção.
- **Métodos da Parede** (Caixa de Informações): simples, cadeia, retângulo, retângulo girado e arco. A Laje tem também o retângulo girado; a Viga, simples ou cadeia.
- **Rótulo:** selecione e edite em Informações.
  - Texto: fonte, negrito, itálico, cor, máscara, altura e entrelinha.
  - Linha de chamada: reta, curva ou sem linha; ombro; ponta e tamanho; cor e espessura.
  - "padrão" volta a cor ao normal.
- **Fundo do 3D:** Vista → Fundo do 3D (branco, céu, cinza, escuro ou outra cor).

## 31. FACES E SOMBRAS (0.18.1)

- **Selecionar uma face:**
  - Dentro da parede (duplo clique nela) ou de um grupo em edição, clique na face.
  - Fora deles, clique no elemento e clique de novo para pegar a face.
  - A face fica em azul pontilhado. O painel mostra a área, a orientação e a cota. Shift soma; Esc limpa.
- **Empurrar/Puxar:** a face que vai ser puxada aparece em azul claro sob o cursor.
- **Sombras:** Vista → Sombras (Shift S), ou o sol na barra de baixo. Escolha a data e a hora; o ▶ anima o dia.

## 32. BIBLIOTECA BIMVOS (0.19)

- **Abrir:** Janela → Biblioteca BIMVOS (Alt B), ou o botão no painel da ferramenta Objeto.
- **Usar um objeto:**
  1. Escolha o objeto e ajuste os parâmetros; a prévia acompanha.
  2. Clique em Pôr no projeto (ou dê duplo clique no cartão).
  3. Clique na planta: perto da parede, ele encosta. R gira; F espelha.
- **No objeto selecionado:**
  - Os parâmetros valem só para esta instância (• marca o que mudou).
  - Aplicar a todos leva os valores para o tipo.
  - Editar o roteiro muda a definição.
- **Meus objetos:**
  - Salvar a seleção transforma formas, peças importadas e objetos num objeto reutilizável.
  - Novo objeto começa um roteiro.
  - Importar e Exportar trocam arquivos .bvo com a equipe.
- O formato do roteiro está em `docs/BIBLIOTECA.md`.

## LICENÇAS EDUCACIONAIS

Ajuda → Licenças educacionais.
- **Minha licença:** cole o código (EDU-…), nome, e-mail da instituição e curso. Aluno e professor valem 12 meses; instituição, até 31/12.
- **Turma (professor):** com licença de professor ou instituição, gere os códigos dos alunos e baixe a lista em CSV.
- **Regras:** só ensino e pesquisa. Projetos salvos, publicados ou exportados ficam marcados como educacionais para sempre (rodapé das pranchas e cabeçalho do IFC).
