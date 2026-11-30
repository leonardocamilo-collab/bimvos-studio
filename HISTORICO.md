# HISTÓRICO DE VERSÕES · BIMVOS STUDIO

Cada versão registra o que mudou, por quê, e o que muda no manual e no caderno.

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
