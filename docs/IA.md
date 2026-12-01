# CONECTAR IA AO BIMVOS STUDIO (MCP)

O Studio tem uma API com 24 comandos e um servidor **MCP** (Model Context Protocol). É o mesmo padrão dos conectores de IA do Revit, do ArchiCAD, do Rhino e do Blender. Com ele, o Claude, o ChatGPT ou o Cursor modelam, leem quantitativos, tiram imagem da tela e exportam IFC no projeto aberto.

## COMO FUNCIONA

```
Claude (Desktop ou Code)  ⇄ stdio ⇄  tools/bimvos-mcp.mjs  ⇄ WebSocket localhost:8787 ⇄  Studio aberto no navegador
```

- Tudo acontece na sua máquina: o servidor só escuta `127.0.0.1`.
- Cada comando que muda o modelo é um passo do **Desfazer** e aparece no registro da janela Conectar IA.
- **Scripts** (`executar_script`) ficam bloqueados até você ligar "Permitir scripts".

## INSTALAR (UMA VEZ)

1. Instale o **Node 18 ou mais novo** (nodejs.org).
2. **Claude Desktop**: abra Configurações → Desenvolvedor → Editar config (`claude_desktop_config.json`) e ponha:

```json
{ "mcpServers": { "bimvos-studio": { "command": "node", "args": ["C:/caminho/da/pasta/bimvos-studio/tools/bimvos-mcp.mjs"] } } }
```

3. **Claude Code**: `claude mcp add bimvos-studio -- node /caminho/bimvos-studio/tools/bimvos-mcp.mjs`
4. Reinicie o Claude. No Studio: **Janela → Conectar IA → Conectar**. Se quiser, marque "Conectar sozinho ao abrir o Studio".
5. Porta diferente: variável `BIMVOS_PORTA` no servidor e o mesmo número na janela.

## COMANDOS

| Grupo | Comandos |
|---|---|
| Ler | `info_projeto`, `listar_elementos`, `ler_elemento`, `listar_tipos`, `quantitativos`, `captura_tela` |
| Criar | `criar_parede`, `criar_paredes_contorno`, `criar_laje`, `criar_pilar`, `criar_viga`, `criar_abertura`, `criar_objeto`, `criar_ambiente`, `criar_forma`, `criar_nivel`, `criar_parametrico` |
| Mudar | `mover`, `alterar`, `apagar`, `desfazer` |
| Vista e arquivos | `vista` (3D, planta, estilo, lente em mm), `exportar_ifc`, `executar_script` |

As medidas são em metros e os pontos são `[x, y]` em planta. O catálogo com os parâmetros fica em `js/apiCatalogo.js`.

## NO CONSOLE DO NAVEGADOR (SCRIPTS)

```js
await bimvos.criar_paredes_contorno({ pontos: [[0, 0], [8, 0], [8, 10], [0, 10]] })
await bimvos.quantitativos({})
```

## EXEMPLOS DE PEDIDO

- "Crie uma casa térrea de 8 × 10 m, com parede no meio, laje, uma porta na fachada sul e duas janelas."
- "Liste as paredes do Térreo e troque todas para o tipo de 19 cm."
- "Ponha brises com atrator na fachada oeste e asse no modelo."
- "Quanto deu de alvenaria e de laje? Monte um orçamento prévio."
- "Tire uma imagem do 3D com lente de 24 mm."
