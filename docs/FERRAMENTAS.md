# CATÁLOGO DE FERRAMENTAS · BIMVOS STUDIO

> Versão do catálogo: 0.2 · 30/11/2026

Inventário do que SketchUp, ArchiCAD, Revit e o plugin BIMVOS oferecem, e onde cada ferramenta entra no BIMVOS Studio.

Fontes:
- a documentação da API Ruby do SketchUp (ruby.sketchup.com);
- a referência da API do ArchiCAD (archicadapi.graphisoft.com);
- os manuais estudados em `REFERENCIAS.md`;
- o próprio plugin BIMVOS (versões 1.0 a 1.58).

A regra: **criar** como no SketchUp, **saber** como no ArchiCAD e no Revit, **documentar** como no ArchiCAD, **gerar** como no Grasshopper.

**Status:**
- ✅ pronto;
- 🟡 em parte;
- ⏭ número da versão em que entra.

---

## 1. O que as APIs mostram

A API de um programa é o mapa honesto do que ele sabe fazer. Lemos as duas para não esquecer nenhuma peça.

### API Ruby do SketchUp: o que vira ferramenta no Studio

| Classe da API | O que é no SketchUp | No BIMVOS Studio |
|---|---|---|
| `Sketchup::Tool`, `Tools`, `InputPoint`, `PickHelper` | Ferramentas interativas, inferências, escolha na tela | ✅ Ferramentas, encaixes (ponta, meio, na parede, cantos, eixos) e seleção por cor |
| `Axes` | Eixos de desenho do modelo | ✅ Eixo de trabalho (Y): origem e ângulo; grade, encaixes e eixos seguem |
| `Layers`, `LayerFolder` (Etiquetas) | Etiquetas e pastas de etiquetas | ✅ Camadas com mostrar e travar · ⏭ 0.4 combinações de camadas (pastas e estados por vista) |
| `Materials`, `Texture` | Materiais e texturas | ✅ Materiais com cor e prioridade · ⏭ 0.3 texturas e acabamentos por face |
| `ShadowInfo` | Localização, data e hora, sombras | ✅ Local (latitude, longitude, fuso) e norte · ⏭ 0.4 estudo de sol e sombras |
| `Geom::LatLong`, `Geom::UTM`, `CRSLocation` | Coordenadas geográficas e UTM | ✅ Ponto de levantamento (E, N, cota, EPSG) no IFC |
| `ComponentDefinition`, `ComponentInstance`, `DefinitionList` | Componentes: definição e cópias | ✅ Biblioteca de objetos (tipo → instâncias) · ⏭ 0.3 editor de objetos |
| `Group`, `Entities`, `EntitiesBuilder`, `PolygonMesh` | Grupos e geometria | 🟡 Malhas próprias · ⏭ 0.3 grupos e forma livre (empurrar/puxar) |
| `Face`, `Edge`, `Loop`, `Vertex`, `Curve`, `ArcCurve` | A geometria livre | ⏭ 0.3 forma livre: linhas, faces, arcos, empurrar/puxar |
| `SectionPlane` | Planos de corte | 🟡 Corte da planta a 1,20 m · ⏭ 0.4 cortes e fachadas |
| `Pages`, `Camera`, `View`, `Style`, `RenderingOptions` | Cenas, câmeras e estilos | ⏭ 0.4 Mapa de Vistas (vistas salvas com estilo, escala e camadas) |
| `DimensionLinear`, `DimensionRadial`, `Text` | Cotas e textos | ⏭ 0.4 cotas presas ao modelo e textos |
| `Classifications`, `ClassificationSchema` | Classificação IFC dos componentes | ✅ Classe IFC por elemento · ⏭ 0.3 classificação por tabela (NBR 15965) |
| `AttributeDictionary` | Dados do usuário no objeto | ⏭ 0.3 propriedades personalizadas |
| `Importer`, `Model#export` | Importar e exportar formatos | ✅ IFC 2x3, 4 e 4.3, PDF · ⏭ 0.5 importar IFC, DXF, .skp |
| `Layout::Document`, `Page`, `LinearDimension`, `Table`, `Label` | O LayOut: pranchas, cotas, tabelas | 🟡 Pranchas em PDF com carimbo · ⏭ 0.5 Caderno de Pranchas completo |
| `UI::Toolbar`, `UI::HtmlDialog`, `Overlay` | Barras, janelas e desenhos sobrepostos | ✅ Dock, barra de edição, inspetor e diálogos |

### API do ArchiCAD: o que vira ferramenta no Studio

| Grupo da API | O que é no ArchiCAD | No BIMVOS Studio |
|---|---|---|
| `API_WallType`, `API_SlabType`, `API_ColumnType`, `API_BeamType`, `API_RoofType`, `API_ShellType`, `API_MorphType`, `API_StairType`, `API_RailingType`, `API_CurtainWallType`, `API_ZoneType`, `API_ObjectType` | Os elementos de construção | ✅ parede, laje, porta, janela, objeto · ⏭ 0.3 pilar, viga, zona (ambiente) · ✅ 0.6 cobertura, escada, guarda-corpo, parede cortina · ⏭ 0.7 forma livre (Morph) e casca |
| `API_DimensionType`, `API_LabelType`, texto, linha, hachura | Os elementos 2D | ⏭ 0.4 cotas, etiquetas, textos, linhas, hachuras |
| `API_LayerType`, `API_LayerCombType` | Camadas e combinações | ✅ Camadas · ⏭ 0.4 combinações por vista |
| `API_BuildingMaterialType` | Material de construção com prioridade de interseção | ✅ Materiais com prioridade 0 a 999 (no IFC 4 vai como prioridade da camada) |
| `API_CompositeId`, `API_CompositeQuantity` | Estruturas compostas (camadas da parede) | 🟡 Tipos de parede com camadas · ⏭ 0.3 editor de compostos ligado aos materiais |
| `API_PenType`, `API_PenTableType`, `API_LinetypeType`, `API_FilltypeType` | Canetas, linhas, hachuras | ⏭ 0.4 conjuntos de canetas e hachuras de corte por material |
| `API_GeoLocation`, `API_GeoReferenceData`, `SurveyPoint`, `API_GISRef` | Localização do projeto, ponto de levantamento | ✅ Local, norte verdadeiro, ponto de levantamento (IfcMapConversion) |
| `API_NavigatorItem`, `API_NavigatorView`, `API_NavigatorMapID` | Navegador: Mapa do Projeto, Mapa de Vistas | ⏭ 0.4 |
| `APIDb_GetLayoutBookID`, `API_LayoutInfo`, `APIDo_PublishID` | Caderno de Pranchas e Publicador | 🟡 PDF por nível · ⏭ 0.5 caderno, pranchas-mestre, publicador |
| `ACAPI_Property_*`, `ACAPI_Classification_*` | Propriedades e classificações | ⏭ 0.3 |
| `ACAPI_IFC_*`, `API_IFCProperty` | Tradutores IFC, propriedades IFC | ✅ IFC 2x3, 4 e 4.3, Psets e quantidades |
| `APIEnv_GetStorySettingsID` | Pavimentos | ✅ Níveis com nome e cota |
| `APIDo_EditCurtainWallID`, `API_CWallPanelType` | Edição da parede cortina | ✅ 0.6 grade por perfil e modulação · ⏭ painéis e perfis editáveis um a um |

---

## 2. Catálogo por área

### Modelagem (criar)

| Ferramenta | De onde vem | Status |
|---|---|---|
| Parede reta e curva, juntas em L e T | ArchiCAD, Revit, plugin | ✅ 0.1 |
| Laje por contorno ou retângulo | ArchiCAD, Revit | ✅ 0.1 |
| Porta e janela hospedadas | ArchiCAD, Revit, plugin | ✅ 0.1 |
| Objetos da biblioteca, encostando na parede | SketchUp (componentes), plugin | ✅ 0.2 (18 objetos) |
| Pilar, viga, ambiente (zona com área por clique) e quadro de áreas | ArchiCAD, Revit, plugin | ✅ 0.3.1 |
| Forma livre: retângulo, contorno, círculo, empurrar/puxar | SketchUp | ✅ 0.3 |
| Forma livre → parede ou laje; reconhecer peças do SketchUp | ArchiCAD (Morph → elemento), plugin | ✅ 0.3 |
| Empurrar/puxar faces laterais, seguir-me, arcos na forma, grupos | SketchUp | ⏭ 0.4 |
| Cobertura, escada, guarda-corpo | ArchiCAD, Revit | ✅ 0.6 |
| Parede cortina com perfis | ArchiCAD, plugin | ✅ 0.6 |
| NURBS e SubD (forma livre precisa) | Rhino | ⏭ 0.7 |
| Fachada paramétrica por nós | Grasshopper | ⏭ 0.7 |

### Edição (barra de edição)

| Ferramenta | Tecla | De onde vem | Status |
|---|---|---|---|
| Mover com distância digitada | M | SketchUp | ✅ |
| Copiar e matriz (`x3`, `/3`) | C (ou Ctrl no Mover) | SketchUp | ✅ 0.2 |
| Girar com transferidor (trava a 15°) | Q | SketchUp | ✅ 0.2 |
| Espelhar (Ctrl mantém o original) | K | ArchiCAD | ✅ 0.2 |
| Paralela (offset) | F | SketchUp, ArchiCAD, plugin | ✅ 0.2 |
| Estender até a próxima parede | E | ArchiCAD, plugin | ✅ 0.2 |
| Aparar entre cruzamentos | X | ArchiCAD, Revit, plugin | ✅ 0.2 |
| Dividir a parede | B | ArchiCAD, Revit | ✅ 0.2 |
| Arrastar pontas e curvar pela alça | (Selecionar) | ArchiCAD | ✅ 0.1 |
| Unir paredes alinhadas, filete, chanfro | | ArchiCAD | ⏭ 0.3 |
| Alinhar e distribuir | | Revit | ⏭ 0.3 |

### Informação (saber)

| Ferramenta | De onde vem | Status |
|---|---|---|
| Níveis com cota | todos | ✅ 0.1 |
| Camadas: mostrar, travar, renomear | ArchiCAD, SketchUp | ✅ 0.2 |
| Materiais com prioridade de interseção | ArchiCAD | ✅ 0.2 |
| Tipo e instância (medidas do tipo ou próprias) | Revit | 🟡 aberturas · ⏭ 0.3 para todos |
| Quantitativos ao vivo | plugin | ✅ 0.1 |
| Propriedades personalizadas e classificação NBR 15965 | ArchiCAD, plugin | ⏭ 0.3 |
| Orçamento e planejamento (4D/5D) | plugin | ⏭ 0.8 (portar do plugin) |

### Projeto e lugar

| Ferramenta | De onde vem | Status |
|---|---|---|
| Local: endereço, latitude, longitude, altitude, fuso | ArchiCAD, SketchUp | ✅ 0.2 |
| Norte verdadeiro (rosa dos ventos na tela e na prancha) | ArchiCAD, Revit | ✅ 0.2 |
| Ponto de levantamento (E, N, cota, EPSG) | ArchiCAD, Revit | ✅ 0.2 |
| Eixo de trabalho (ponto zero e ângulo) | SketchUp, ArchiCAD | ✅ 0.2 |
| Estudo de sol e sombras | SketchUp | ⏭ 0.4 |
| Terreno (curvas de nível) | ArchiCAD, SketchUp | ✅ 0.6 |

### Documentação

| Ferramenta | De onde vem | Status |
|---|---|---|
| Planta com corte e poché | ArchiCAD | ✅ 0.1 |
| Pranchas em PDF: uma por nível, em escala, com carimbo, norte e escala gráfica | ArchiCAD, plugin | ✅ 0.2 |
| Mapa do Projeto e vistas salvas | ArchiCAD | ✅ 0.4 |
| Cortes vivos e fachadas automáticas | todos | ✅ 0.4 · ⏭ vistas internas e cortes em vetor |
| Cotas presas ao modelo; cadeia de cotas da parede | todos, plugin | ✅ 0.4 · ⏭ etiquetas e textos |
| Estudo de sol e sombras (data, hora, animação) | SketchUp | ✅ 0.4.1 |
| Caderno de Pranchas com vistas em escalas próprias e Publicador | ArchiCAD, Revit, plugin | ✅ 0.5 · ⏭ prancha-mestre editável |
| Quadros de áreas, esquadrias e estatísticas (TO, CA, permeabilidade) | plugin | ✅ 0.5 · ⏭ quadro de acabamentos |
| "Projeto legal" de um clique | plugin | ✅ 0.5 · ⏭ planta de situação e implantação |

### Arquivos

| Ferramenta | Status |
|---|---|
| Salvar e abrir `.bimvos` | ✅ 0.1 |
| Exportar IFC 2x3 (Coordination View 2.0) | ✅ 0.2 |
| Exportar IFC 4 (Reference View) | ✅ 0.1 |
| Exportar IFC 4.3 (ISO 16739-1:2024) | ✅ 0.2 |
| Exportar PDF vetorial | ✅ 0.2 |
| Importar do SketchUp (.skp, versões 4 a 2026) | ✅ 0.2.1 (OpenSKP, MIT) |
| Importar IFC | ⏭ 0.5 (web-ifc) |
| Importar e exportar DXF/DWG | ⏭ 0.5 |
| Importar e exportar .3dm do Rhino | ⏭ 0.7 (rhino3dm.js) |

**Importar do SketchUp, decisão (atualizada na 0.2.1):**
- O `.skp` é um formato fechado, e o SDK oficial é nativo (C).
- Achamos o **OpenSKP**, um leitor aberto (MIT) feito por engenharia reversa, que roda no navegador. É o mesmo leitor usado pelo IngeTrazo. Lê as versões novas (2021+, contêiner VFF) e as antigas (4 a 2020).
- No Studio:
  - cada componente ou grupo, por cor, vira uma **peça importada**, com a cor original, o nome e o caminho;
  - as etiquetas viram camadas;
  - a peça pode ser movida, girada, espelhada e copiada;
  - vai para o IFC como IfcBuildingElementProxy.
- Testado com 90 dos 91 arquivos de teste do OpenSKP. O que falha é um teste de estresse feito para estourar a memória.
- Próximo passo (0.3): **Forma → Elemento**, para transformar a peça importada em parede, laje ou objeto. E o botão **Enviar ao Studio** no plugin BIMVOS, que manda os elementos já classificados.

---

## 3. Visual

Claro, silencioso, estilo Apple:
- vidro fosco sobre um fundo com gradientes suaves (um verde-lima e um azul-água quase transparentes);
- o ativo em grafite com texto branco;
- o verde-lima da BIMVOS só como acento: o ponto da licença, o traço sob a ferramenta ativa e o ícone.

Nada de texto verde sobre fundo preto.
