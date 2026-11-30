# REFERÊNCIAS E DECISÕES DE PROJETO

Estudo dos manuais e guias do SketchUp, ArchiCAD, Revit, Rhino e Grasshopper (30/11/2026), para decidir como o BIMVOS Studio funciona. A regra é ficar com a melhor potência de cada um.

> **Propósito.** Criar como no SketchUp, saber como no ArchiCAD e no Revit, dar forma como no Rhino, gerar como no Grasshopper. Tudo num software só. Tudo que se modela já é informação, e tudo que se modela já pode ser documentado.

---

## 1. O que cada um faz melhor

### SketchUp: a liberdade de criar
- **Inferências.** O desenho se alinha sozinho a pontos, arestas e eixos. Ao mover ou criar, Shift ou as setas travam o eixo e a linha tracejada fica cheia (vermelho, verde, azul).
  - Fonte: help.sketchup.com, *Using Inferences*.
- **Empurrar/Puxar.** Uma face vira volume. Só funciona dentro do grupo ou componente em edição.
  - Fonte: help.sketchup.com, *Push Pull Is Not Working*.
- **Componentes.** A mudança vale na definição e chega a todas as cópias; "Tornar único" separa uma delas.
- **Live Components.** Componentes configuráveis (parâmetros), mudados na definição, como os outros componentes.
  - Fonte: help.sketchup.com, *SketchUp Live Components*.
- **Lição para nós:** a criação tem de ser direta, sem caixas de diálogo. Clicar, puxar, digitar a medida.

### ArchiCAD: o mapa do projeto e a documentação
- **Navegador com quatro mapas ligados entre si.** Mudou o modelo, mudam os pontos de vista, as vistas, as pranchas e as publicações.
  - **Mapa do Projeto:** todos os pontos de vista (plantas por pavimento, cortes, fachadas, 3D).
  - **Mapa de Vistas:** vistas salvas, cada uma com suas configurações (escala, camadas, sobreposições gráficas).
  - **Caderno de Pranchas:** pranchas organizadas em subconjuntos, sobre pranchas-mestre (carimbo).
  - **Publicador:** conjuntos de publicação (PDF, DWG, IFC) que se refazem com um clique.
  - Fontes: help.graphisoft.com, *Navigator Palette*; community.graphisoft.com, *Archicad Basic Concepts: The Navigator*.
- **Materiais de construção.** Cada material reúne hachura de corte, canetas, prioridade de interseção (0 a 999), superfície e propriedades físicas. A prioridade decide como as camadas das paredes se encontram.
  - Fonte: help.graphisoft.com, *Building Materials* e *Intersection Priority*.
- **Lição para nós:** a documentação é um mapa vivo do modelo, não um desenho separado. Já fizemos isso no plugin (Documentação, pranchas, publicação em PDF): é o que vamos portar.

### Revit: a hierarquia da informação
- **Categoria → Família → Tipo → Instância.**
  - Parâmetros de **tipo** valem para todas as instâncias daquele tipo; parâmetros de **instância** valem para uma.
  - Famílias de sistema (paredes, lajes) só aceitam novos tipos.
  - Famílias carregáveis são feitas no editor de famílias, a partir de um modelo.
  - Fontes: help.autodesk.com, *Key Revit concepts*; Autodesk University, *Revit Families Step by Step*.
- **Pranchas.** Cada prancha recebe vistas e tabelas. Uma vista vai em uma prancha só; a escala sai da vista e o carimbo mostra "Indicada" quando há escalas diferentes.
  - Fonte: help.autodesk.com, *Add Views to a Sheet*.
- **Tabelas (schedules) e modelos de vista (view templates):** o padrão do escritório aplicado de uma vez.
- **Lição para nós:** a informação precisa de uma hierarquia clara. Tipo e instância, como já temos nos tipos de parede e de esquadria.

### Rhino: forma livre com precisão
- **NURBS:** curvas e superfícies exatas, base da fabricação.
- **SubD:** forma livre fácil, mensurável e fabricável, convertida em NURBS de qualidade ou em malha.
  - Fonte: docs.mcneel.com, *SubD objects*.
- **openNURBS / rhino3dm.js (MIT):** lê e escreve .3dm no navegador, com geometria, camadas e atributos. Uso comercial liberado.
  - Fontes: npmjs.com/package/rhino3dm; rhino3d.com, *openNURBS*.
- **verb (MIT):** NURBS em JavaScript (avaliação, tesselação, interseção).
  - Fonte: github.com/pboyer/verb.
- **Lição para nós:** forma livre (SubD) para criar, NURBS para a precisão, malha para ver. E conversa direta com o Rhino pelo .3dm.

### Grasshopper: o design generativo
- **Nós ligados por fios.** Os dados correm em **listas e árvores de dados**, listas de listas endereçadas por caminhos como {0;2}.
  - Quando as entradas não batem, vale a regra da lista mais longa (repete o último item); também existem as regras da mais curta e a cruzada.
  - Fonte: developer.rhino3d.com, *Grasshopper: Advanced Data Structures*.
- **Rhino.Inside.Revit.** Nós do Grasshopper criam elementos nativos do Revit, com **rastreamento**: rodar de novo substitui o que foi criado antes, em vez de duplicar.
  - Fonte: rhino3d.com/inside/revit, *Revit-Aware Components*.
- **Lição para nós:** os nós criam paredes, lajes e painéis **nativos** do BIMVOS, com informação, e não geometria solta. É o que separa o nosso paramétrico do Grasshopper: a fachada paramétrica já nasce documentável.

---

## 2. Decisões

| # | Decisão | Inspirado em |
|---|---|---|
| D1 | Um **documento BIM** é a fonte da verdade. Geometria, plantas, cortes, quadros, orçamento e IFC são extraídos dele a cada mudança | ArchiCAD, Revit |
| D2 | Hierarquia **Categoria → Família → Tipo → Instância**, com parâmetros de tipo e de instância | Revit |
| D3 | **Materiais de construção** com hachura, canetas, prioridade de interseção e propriedades; paredes e lajes com camadas | ArchiCAD |
| D4 | Desenho com **inferências** e **medida digitada**; **empurrar/puxar** em qualquer face; Shift e setas travam o eixo | SketchUp |
| D5 | **Forma livre → elemento:** um volume livre pode virar parede, laje, cobertura ou massa com informação | SketchUp + ArchiCAD (Morph) + Revit (massa) |
| D6 | **Navegador com quatro mapas:** Projeto, Vistas, Pranchas, Publicador | ArchiCAD |
| D7 | **Pranchas** com prancha-mestre (carimbo), vista em uma prancha só, escala indicada | Revit + ArchiCAD |
| D8 | **Nós paramétricos** com árvores de dados, que criam elementos BIM nativos com rastreamento | Grasshopper + Rhino.Inside |
| D9 | **Geometria em três camadas:** paramétrica própria (paredes, vãos), malha com booleanas robustas (Manifold), NURBS/SubD sob demanda (verb, OpenCascade.js) | Rhino |
| D10 | **Formatos abertos:** IFC 4 (web-ifc) e .3dm (rhino3dm.js); DXF/DWG para o 2D | openBIM |
| D11 | **Web primeiro, desktop depois** (Tauri), com o mesmo código | — |
| D12 | **Só bibliotecas com licença que permite vender:** MIT, Apache, MPL, LGPL. AGPL e GPL só como estudo | — |

## 3. Motores escolhidos

| Camada | Motor | Licença | Quando |
|---|---|---|---|
| Visualização | Renderizador WebGL2 próprio, depois **three.js** quando o build com npm estiver ativo | MIT | 0.1 / 0.3 |
| IFC | Escrita própria (0.1); **web-ifc** para ler e escrever | MPL-2.0 | 0.1 / 0.7 |
| Booleanas | **Manifold** (manifold-3d) | Apache-2.0 | 0.2 |
| NURBS | **verb-nurbs**; **OpenCascade.js** para sólidos B-rep e filetes | MIT / LGPL-2.1 | 0.6 |
| Rhino | **rhino3dm.js** (.3dm) | MIT | 0.7 |
| Nós | **Rete.js** (editor) com o motor de árvores de dados próprio | MIT | 0.6 |
| Desenhos 2D a partir do modelo | Porta do plugin BIMVOS (Doc2D, Layout2D, PDF); That Open Engine 3.4 como referência | próprio / MIT | 0.4 |
| Licenças e contas | Supabase (autenticação e banco) | Apache-2.0 | 0.7 |
| Desktop | Tauri | MIT / Apache | 1.0 |

## 4. O trunfo

O plugin BIMVOS para SketchUp já resolve, em Ruby puro e testado:
- paredes retas e curvas, aberturas, cotas retas e de curva, cotas automáticas;
- quadros de aberturas e de áreas;
- pranchas, carimbo, PDF, DXF;
- memorial, orçamento e 4D/5D;
- peças modeladas da biblioteca.

O BIMVOS Studio porta essa lógica para JavaScript, módulo a módulo, com os mesmos testes.

---

## 6. Clones e concorrentes (30/11/2026)

| Projeto | O que é | O que aproveitamos |
|---|---|---|
| **SketchUp-Clone** (DenisJCS) | Clone web em React e Three.js. O repositório publicado tem só o README e a configuração, sem o código (`src/` não está lá). O import .skp aparece como trabalho futuro | Nenhum código. A lista de ferramentas confirma a ordem da 0.3: linha, retângulo, círculo, polígono, empurrar/puxar, escala |
| **IngeTrazo** (ingetrazo.com) | Modelador livre para desktop (Python, Qt e Rust), sob GPL-3.0. Tem BIM opcional com 16 classes IFC, terreno com satélite e drone, láminas em PDF com cotas, biblioteca de 1.510 componentes, assistente de IA e ponte MCP. Abre .skp pelo OpenSKP | Só estudo: a GPL não deixa usar o código num produto fechado. Boas ideias para o roteiro: terreno com imagem de satélite e pontos de topografia (0.6), ponte MCP para o Claude modelar junto (0.7), biblioteca grande on-line |
| **OpenSKP** (iamahsanmehmood) | Leitor e gravador de .skp aberto, MIT, em TypeScript, Python, .NET, Dart, C++ e Rust | ✅ Usamos no Studio para importar .skp (0.2.1). Grava .skp das versões 2013 a 2020: exportar .skp fica possível numa próxima versão |

## 7. As APIs (30/11/2026)

O estudo das APIs do SketchUp (Ruby) e do ArchiCAD, classe por classe, virou o catálogo `docs/FERRAMENTAS.md`, com o status e a versão de cada ferramenta.
