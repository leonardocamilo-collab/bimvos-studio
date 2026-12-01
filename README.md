# BIMVOS Studio

Modelagem BIM no navegador, simples como desenhar. Protótipo 0.5 (30/11/2026).

**Abrir o Studio:** https://leonardocamilo-collab.github.io/bimvos-studio/

A ideia é a do plugin BIMVOS para SketchUp, como software próprio: o arquiteto modela,
a informação vem junto (tipos, camadas, quantidades, classes IFC) e a documentação sai
do modelo. Visual claro, silencioso e direto.

## Abrir

Não tem instalação nem etapa de build: são arquivos estáticos (HTML, CSS e módulos JavaScript).

```bash
python3 -m http.server 8000   # ou qualquer servidor de arquivos
# abra http://localhost:8000
```

Também roda no GitHub Pages (Settings → Pages → branch `main`, pasta `/`).

## Novo na 0.2

- Barra de edição: mover, copiar com matriz, girar, espelhar, paralela, estender, aparar, dividir.
- Biblioteca de objetos (18), camadas, materiais com prioridade.
- Local do projeto, norte verdadeiro, ponto de levantamento, eixo de trabalho.
- IFC 2x3, 4 e 4.3; pranchas em PDF.
- **0.5:** Caderno de Pranchas (vistas arrastáveis, cada uma com a sua escala), quadros de áreas e esquadrias, estatísticas (TO, CA, permeabilidade), Projeto legal de um clique e Publicar caderno.
- **0.4.1:** estudo de sol com sombras reais (localização, norte, data e hora).
- **0.4:** Mapa do Projeto, cortes vivos (N), fachadas automáticas, cotas presas ao modelo (H), pranchas de corte e fachada.
- **0.3.1:** pilar (I), viga (G), ambiente por clique (Z) com quadro de áreas; IfcColumn, IfcBeam, IfcSpace.
- **0.3:** forma livre (R, L, C), empurrar/puxar (U), Forma → Elemento e reconhecer as peças do SketchUp como parede ou laje.
- **0.2.1:** importar SketchUp (.skp, versões 4 a 2026) com o OpenSKP (MIT). Licenças em `vendor/LICENCAS.md`.

O catálogo completo de ferramentas, e de onde cada uma vem, está em `docs/FERRAMENTAS.md`. O uso está em `docs/MANUAL.md` e os exercícios em `docs/CADERNO.md`. A organização da tela e do código (menus, caixa de ferramentas, Navegador, Bandeja), no modelo do ArchiCAD e do SketchUp, está em `docs/ARQUITETURA.md`, e a análise das telas do ArchiCAD que a orientou, em `docs/REFERENCIA_ARCHICAD.md`.

## O que já faz (0.1)

- **Níveis:** Térreo, Pavimento 1, Cobertura; novos níveis; cota editável.
- **Paredes:**
  - retas e curvas: modo arco com a tecla A, ou a flecha no inspetor;
  - tipos com camadas (alvenaria, drywall, concreto);
  - juntas em L em meia-esquadria e em T aparadas na face;
  - a parede para embaixo da laje do nível de cima.
- **Portas e janelas:** hospedadas na parede, cortando o vão; marco, folha, maçaneta, vidros de correr. Medidas do tipo ou próprias; lado e mão da porta.
- **Lajes:** por contorno ou retângulo (R), com topo deslocado.
- **3D e Planta:** a planta tem plano de corte a 1,20 m, poché nas partes cortadas e o giro das portas.
- **Encaixes como no SketchUp:** ponta, meio, na parede, eixos vermelho e verde.
- **Medida digitada:** digite e tecle Enter. `4` dá o comprimento na direção do mouse; `3;2` dá um deslocamento em x e y.
- **Seleção e edição:**
  - selecionar com Shift para somar; arrastar as pontas da parede (as ligadas vão junto) e a alça do meio (curvar);
  - mover com distância digitada; apagar;
  - desfazer e refazer.
- **Inspetor:** tipo, nível, comprimento, altura, flecha, quantidades (área líquida, volume), classe IFC.
- **Quantitativos ao vivo:** paredes, alvenaria, lajes, concreto, esquadrias.
- **Arquivos:** salvar e abrir `.bimvos` (JSON), salvamento automático no navegador, imagem da vista.
- **Exportar IFC 4:**
  - pavimentos; paredes com conjunto de camadas;
  - vãos (IfcOpeningElement) com portas e janelas (IfcRelFillsElement);
  - lajes;
  - Pset_WallCommon e quantidades (Qto_*).

### Atalhos

| Tecla | Ferramenta | | Tecla | Ação |
|---|---|---|---|---|
| V | Selecionar | | P | Alterna 3D e Planta |
| M | Mover | | Shift+Z | Enquadrar tudo |
| W | Parede (A = arco) | | Ctrl+Z / Ctrl+Shift+Z | Desfazer / refazer |
| S | Laje (R = retângulo) | | Delete | Apagar |
| D | Porta (F inverte) | | Esc | Termina / volta a Selecionar |
| J | Janela | | Ctrl+S | Salvar |
| T | Medir | | Espaço + arrastar | Mover a vista |

Navegação:
- **Mouse:** botão direito orbita, botão do meio move a vista, roda dá zoom no cursor.
- **Trackpad:** dois dedos movem a vista, pinça dá zoom, Alt com dois dedos orbita.

## Como está organizado

| Arquivo | Papel |
|---|---|
| `js/model.js` | O documento BIM (níveis, tipos, elementos) e o desfazer: toda mudança é uma operação |
| `js/geom.js` | Geometria refeita do modelo: parede como grade (ao longo × altura) com os vãos vazios, juntas, arcos, lajes, esquadrias, símbolos da planta, quantitativos |
| `js/renderer.js` | WebGL2 próprio: luz suave, arestas, vidro, grade, corte com poché, seleção por cor |
| `js/tools.js` | Ferramentas e encaixes |
| `js/ifc.js` | Exportação IFC 2x3, 4 e 4.3 (STEP) |
| `js/edicao.js` | Copiar, girar, espelhar, paralela, estender, aparar, dividir |
| `js/objetos.js` | Biblioteca de objetos paramétricos |
| `js/pdf.js` | Pranchas em PDF vetorial |
| `js/pranchas.js` | Caderno de Pranchas, quadros, Projeto legal |
| `js/svgpdf.js` | Prévia da prancha: o conteúdo PDF desenhado em SVG |
| `js/sol.js` | Posição do sol (NOAA) |
| `js/vistas.js` | Cortes, fachadas automáticas, cotas presas ao modelo |
| `js/ambientes.js` | Ambiente por clique (contorno pelas faces) |
| `js/importar.js` | Importar SketchUp (.skp) com o OpenSKP |
| `vendor/` | Bibliotecas de terceiros empacotadas e as suas licenças |
| `js/app.js` | Interface: topo, dock, inspetor, navegador, atalhos |
| `test/*.test.js` | Testes: `for t in test/*.test.js; do node $t; done` |

O modelo é a base. Geometria, planta, quantitativos e IFC são extraídos dele a cada mudança: é paramétrico desde o início.

## Próximas etapas

1. **Painel de licenças educacionais:** instituições, professores, alunos, validade, ativação.
2. **Documentação:**
   - cotas e anotações presas ao modelo;
   - cortes e fachadas;
   - pranchas com carimbo e PDF;
   - "Projeto legal" de um clique (quadro de áreas, TO, CA, permeável).
3. **Escadas, telhados, pilares e vigas, parede cortina, ambientes com área, biblioteca de objetos** (portando as peças modeladas do plugin).
4. **Paramétrico visual** (nós, como o Grasshopper), alimentando o modelo.
5. **Importar IFC e DWG; desktop** (Tauri ou Electron) com o mesmo código.

### Bibliotecas abertas avaliadas para as próximas etapas

| Biblioteca | Para quê | Licença |
|---|---|---|
| That Open Engine (web-ifc, components, fragments) | Ler e escrever IFC, desenhos 2D, modelos grandes | MIT / MPL-2.0 |
| Manifold | Booleanas robustas | Apache-2.0 |
| OpenCascade.js / replicad | Núcleo CAD (sólidos, curvas, filetes) | LGPL-2.1 |
| Rete.js | Editor de nós | MIT |
| Pascal Editor | Referência de editor de edifícios na web | MIT |
| IfcOpenShell / Bonsai | Referência de BIM aberto | LGPL / GPL (só estudo) |
| Chili3D | Referência de CAD web | AGPL (só estudo, não usar o código) |

© BIMVOS. Todos os direitos reservados.
