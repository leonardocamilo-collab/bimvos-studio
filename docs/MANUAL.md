# MANUAL DE USO · BIMVOS STUDIO

> Versão do manual: 0.1 · 30/11/2026 · acompanha o BIMVOS Studio 0.1 (protótipo)

O BIMVOS Studio é um software de modelagem BIM que roda no navegador. Você desenha como num croqui, e cada traço já é informação: o tipo da parede, o material, a área, o volume, a porta com sua medida. Dessa informação saem a planta, os quantitativos e o arquivo IFC.

---

## 1. A TELA

| Parte | Onde fica | Para que serve |
|---|---|---|
| **Barra de cima** | Topo | Nome do projeto, 3D ou Planta, nível em que você trabalha, desfazer e refazer, menu Arquivo, licença |
| **Painel do projeto** | Esquerda | Níveis, contagem dos elementos (clique para selecionar todos de uma classe) e quantitativos ao vivo |
| **Dock** | Embaixo, no centro | As ferramentas. A letra no canto é o atalho |
| **Inspetor** | Direita | Aparece quando há algo selecionado ou uma ferramenta ativa: tipo, medidas, quantidades |
| **Medida** | Embaixo, à direita | A caixa de medida: digite e tecle Enter a qualquer momento |
| **Dica** | Acima do dock | O que a ferramenta espera de você agora |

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
- **No eixo vermelho / verde**: a linha está alinhada com x ou y.

Sem encaixe, o ponto anda de 1 em 1 cm.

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

### Parede (W)
1. Escolha o tipo no inspetor (alvenaria 14, alvenaria 19, drywall, concreto) e, se quiser, a altura. Vazio = até o nível de cima, ou até embaixo da laje que estiver lá.
2. Clique no começo e em cada canto. As paredes se juntam sozinhas: em L com meia-esquadria, em T paradas na face da outra.
3. Clique no primeiro ponto para fechar, ou Esc para terminar.
4. **A** troca para **arco**: clique no começo, no fim e depois na curvatura (ou digite a flecha).

### Laje (S)
- Clique nos cantos e feche no primeiro ponto (ou Enter).
- **R** troca para **retângulo**: dois cantos opostos, ou digite `6;4`.
- No inspetor: tipo (maciça, nervurada, piso) e **Topo**, a diferença para o nível (por exemplo -0,05 para um piso rebaixado).

### Porta (D) e Janela (J)
- Escolha o tipo no inspetor e passe o mouse sobre uma parede: a esquadria aparece no lugar, de 5 em 5 cm.
- Clique para colocar. **F** inverte o lado de abertura antes de clicar.
- Digite um número para pôr a esquadria a essa distância da ponta da parede.
- Selecionada, a esquadria tem no inspetor largura, altura e peitoril próprios (vazio = os do tipo), posição, lado e mão.

### Medir (T)
Clique em dois pontos: a distância aparece no aviso e na caixa Medida.

## 5. INFORMAÇÃO

- **Inspetor:** mostra a classe IFC (IfcWall, IfcSlab, IfcDoor, IfcWindow), o código do elemento e as quantidades (espessura, área líquida descontando os vãos, volume).
- **Quantitativos** (painel da esquerda): comprimento e área de paredes, volume de alvenaria, área e volume de lajes, área de esquadrias. Atualizam a cada mudança.
- **Níveis:** clique para trabalhar no nível; **dois cliques** para mudar o nome e a cota; **+** cria um nível novo acima.

## 6. ARQUIVOS

| Menu Arquivo | O que faz |
|---|---|
| Novo projeto | Começa do zero |
| Abrir o exemplo | Casa térrea com sala, quartos, banheiro, varanda e um muro curvo |
| Abrir… / Salvar (.bimvos) | O projeto inteiro num arquivo (Ctrl+S) |
| Exportar IFC 4 | Pavimentos, paredes com camadas de material, vãos, portas, janelas, lajes, propriedades e quantidades. Abre no Revit, ArchiCAD, BIMcollab, Trimble Connect |
| Salvar imagem da vista | PNG do que está na tela |

O projeto também fica guardado no navegador e volta quando você abre a página de novo.

## 7. ATALHOS

| | | | |
|---|---|---|---|
| V | Selecionar | Ctrl+Z | Desfazer |
| M | Mover | Ctrl+Shift+Z / Ctrl+Y | Refazer |
| W | Parede (A = arco) | Ctrl+S | Salvar |
| S | Laje (R = retângulo) | Ctrl+A | Selecionar tudo |
| D | Porta (F = lado) | Delete | Apagar |
| J | Janela | Esc | Termina / volta a Selecionar |
| T | Medir | P | 3D ou Planta |
| Shift+Z | Enquadrar | Espaço | Mover a vista |
