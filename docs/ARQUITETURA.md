# ARQUITETURA DO BIMVOS STUDIO

A regra: nenhuma ferramenta solta. Cada ferramenta, comando e painel tem um lugar fixo no software, como no ArchiCAD e no SketchUp. A estrutura vem antes das ferramentas. Uma ferramenta nova entra num lugar que já existe.

## 1. As áreas da tela

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ B  Arquivo Editar Vista Criar Documentar Projeto Ajuda │ nome │ ↶ ↷ licença  │  BARRA DE MENUS
├──────────────┬─────────────────────────────────────────────────┬─────────────┤
│ NAVEGADOR    │ [3D|Planta] [nível] [sol]  [barra de edição]   │ BANDEJA     │  OPÇÕES RÁPIDAS
│ Projeto      │                                                 │ Informações │
│ Vistas       │                                                 │ Camadas     │
│ Pranchas     │                  ÁREA DE TRABALHO               │ Estrutura   │
│ Publicar     │                (3D · planta · corte · prancha)  │ Materiais   │
│              │                                                 │ Biblioteca  │
│              │                                                 │ Ambientes   │
│              │   ┌─ CAIXA DE FERRAMENTAS (em grupos) ────────┐ │ Quantitat.  │
│              │   └───────────────────────────────────────────┘ │             │
├──────────────┴─────────────────────────────────────────────────┴─────────────┤
│ ferramenta ativa │ dica da ferramenta                          │ Medida [   ] │  BARRA DE STATUS
└──────────────────────────────────────────────────────────────────────────────┘
```

| Área do Studio | No ArchiCAD | No SketchUp | O que tem |
|---|---|---|---|
| Barra de menus | Menus (Arquivo, Editar, Vista, Projeto, Documento…) | Menus | Todos os comandos, inclusive os que ainda vão chegar (em cinza, com a versão) |
| Opções rápidas | Quick Options Bar | — | 3D/Planta, nível atual, estudo de sol |
| Navegador | Navigator: Project Map, View Map, Layout Book, Publisher | Scenes | Os quatro mapas (seção 3) |
| Caixa de ferramentas | Toolbox (Design, Documentation) | Large Tool Set | Ferramentas em grupos (seção 2) |
| Barra de edição | Pet Palette e comandos de edição | Modification tools | Mover, Copiar, Girar, Espelhar, Paralela, Estender, Aparar, Dividir, Apagar |
| Bandeja · Informações | Info Box e Settings da ferramenta | Entity Info | Propriedades do elemento selecionado ou da ferramenta ativa |
| Bandeja · Camadas | Layers | Tags | Ver, travar, renomear e selecionar por camada |
| Bandeja · Estrutura | Element hierarchy | Outliner | Árvore nível → classe → elemento |
| Bandeja · Materiais | Building Materials | Materials | Materiais com prioridade de interseção |
| Bandeja · Biblioteca | Library Manager / Objects | Components | Móveis e louças paramétricos |
| Bandeja · Ambientes | Zones | — | Quadro de áreas do nível |
| Bandeja · Quantitativos | Interactive Schedule | — | Comprimentos, áreas e volumes |
| Barra de status | Status bar | Status bar e Measurements box | Ferramenta ativa, dica e a caixa Medida |

## 2. Caixa de ferramentas

Os grupos seguem a ordem do trabalho: desenhar livre, construir, abrir vãos, mobiliar, documentar. Cada grupo mostra na caixa as ferramentas prontas. No rótulo do grupo (▾) abre-se o grupo inteiro, com as que já existem e as que vêm, cada uma com a sua versão.

| Grupo | Referência | Prontas | Previstas |
|---|---|---|---|
| Seleção | todos | Selecionar (V) | — |
| Desenho livre | SketchUp | Forma (R/L/C), Empurrar/Puxar (U) | Escala 0.6, Siga-me 0.7 |
| Construção | ArchiCAD, Revit | Parede (W), Pilar (I), Viga (G), Laje (S), Cobertura (A), Escada, Guarda-corpo, Parede cortina, Terreno | — |
| Aberturas | ArchiCAD | Porta (D), Janela (J) | Claraboia 0.6 |
| Interiores | ArchiCAD, SketchUp | Objeto (O), Ambiente (Z) | — |
| Documentação | ArchiCAD | Cota (H), Corte (N) | Cota de nível, Texto, Etiqueta: 0.6.1; Vista interna 0.6 |
| Medição e eixos | SketchUp | Medir (T), Eixo de trabalho (Y) | Linha guia 0.6 |
| Paramétrico | Grasshopper, Rhino | — | Nós paramétricos, Superfície NURBS: 0.7 |

A barra de edição aparece quando há algo selecionado. As ferramentas de edição não ficam na caixa, porque agem sobre o que já existe.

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
    icones.js          ícones de todas as ferramentas, inclusive as previstas
    menus.js           barra de menus e o mapa comando → ação
    caixa.js           caixa de ferramentas em grupos e barra de edição
    navegador.js       os quatro mapas do Navegador
    bandeja.js         painéis recolhíveis da Bandeja
  app.js               App (estado, vistas, sol, pranchas, exportação) e UI (diálogos e Informações)
  tools.js             as ferramentas (uma classe por ferramenta)
  ferramentasConstrucao.js  Cobertura, Escada, Guarda-corpo, Parede cortina, Terreno
  construcao.js        geometria desses cinco (águas, lances e Blondel, grade, Delaunay e curvas de nível)
  ui/paineis06.js      os painéis de Informações deles, descritos por campos
  model.js             documento, classes, tipos, camadas, materiais
  geom.js · objetos.js · edicao.js · ambientes.js · vistas.js · sol.js
  renderer.js          WebGL2: 3D, planta, corte, sombras
  ifc.js · pdf.js · pranchas.js · svgpdf.js · importar.js
```

### Como entra uma ferramenta nova

1. Em `catalogo.js`, ela já está no grupo, com `versao`. Troque por `pronta: true` e dê a tecla.
2. Escreva a classe em `tools.js` (ativar, mover, clicar, tecla, desativar) e registre-a em `this.lista`.
3. Se ela cria um elemento novo, crie a classe em `model.js` (CLASSES, camada padrão), a geometria em `geom.js`, a exportação em `ifc.js` e o painel em Informações (`painelElemento`).
4. Rode `npm test`. O teste `catalogo.test.js` confere se toda ferramenta pronta existe em `tools.js`, se tem ícone e grupo, e se os atalhos não colidem.

O menu Criar ou Documentar, a caixa, o catálogo (Ajuda) e os atalhos se atualizam sozinhos.
