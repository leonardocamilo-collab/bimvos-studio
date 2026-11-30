# CADERNO DE EXERCÍCIOS · BIMVOS STUDIO

> Versão do caderno: 0.1 · 30/11/2026 · para o BIMVOS Studio 0.1

Exercícios curtos, na ordem em que um arquiteto aprende o software. Cada um tem um objetivo, os passos e como conferir. Serve para aula, curso gravado e treinamento de escritório.

---

## EXERCÍCIO 1 · CONHECER A TELA (10 min)

**Objetivo:** abrir um projeto, navegar e ler a informação.

1. Menu **Arquivo → Abrir o exemplo**.
2. Orbite (botão direito ou Alt + dois dedos), mova a vista e dê zoom. **Shift+Z** enquadra de novo.
3. Tecle **P** para a Planta e de novo para o 3D.
4. Clique numa parede e leia no inspetor: tipo, comprimento, área líquida, volume, classe IFC.
5. Clique numa janela e veja a largura, a altura e o peitoril do tipo.

**Confira:** no painel da esquerda, o exemplo tem 9 paredes, 3 lajes, 5 portas e 7 janelas.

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

---

### Próximos exercícios (com as próximas versões)
Forma livre e empurrar/puxar (0.2), famílias e tipos (0.3), mapa de vistas e cotas (0.4), caderno de pranchas e Projeto legal (0.5), fachada paramétrica com nós (0.6).
