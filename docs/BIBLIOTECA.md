# BIBLIOTECA BIMVOS · OBJETOS PARAMÉTRICOS (.bvo)

O objeto BIMVOS é o "GDL" do Studio, com a facilidade do 3D Warehouse. O arquivo é um JSON com:

- **parâmetros** com padrão e limites;
- **peças** cujas medidas são expressões;
- a **classe IFC**, as **propriedades** calculadas e os **serviços de orçamento**.

Abre-se em **Janela → Biblioteca BIMVOS (Alt B)**.

## FONTES
- **BIMVOS:** os objetos de fábrica, em `js/bibliotecaBimvos.js`. Hoje são 12:
  - mesa de jantar, cadeira, estante e sofá;
  - bancada com cuba e box de vidro;
  - guarda-roupa modular e escrivaninha com gaveteiro;
  - luminária pendente;
  - vaso com planta e banco de ripas;
  - painel ripado.
- **No projeto:** os tipos já carregados no arquivo. A definição vai junto com o projeto.
- **Meus objetos:** salvos no navegador. Vêm de três lugares:
  - "Salvar a seleção", que funciona como subir para o 3D Warehouse;
  - "Novo objeto", escrito pelo roteiro;
  - "Importar" um arquivo .bvo.
  - "Exportar" leva os objetos para outro computador ou para a equipe.
- **Loja BIMVOS:** em breve, com os objetos da BIMVOS e dos fabricantes.

## O ARQUIVO
```json
{
  "id": "MEU-NICHO", "nome": "Nicho", "categoria": "Sala", "ifc": "IfcFurniture",
  "params": [
    { "k": "A", "nome": "Largura", "tipo": "comp", "pad": 0.8, "min": 0.3, "max": 3 },
    { "k": "B", "nome": "Profundidade", "tipo": "comp", "pad": 0.3 },
    { "k": "ZZYZX", "nome": "Altura", "tipo": "comp", "pad": 0.4 },
    { "k": "n", "nome": "Divisões", "tipo": "int", "pad": 2, "min": 1, "max": 8 }
  ],
  "derivadas": [{ "k": "passo", "v": "A / n" }],
  "pecas": [
    { "t": "caixa", "a": ["-A/2", "0", "0"], "b": ["A/2", "B", "0.018"], "parte": "leaf" },
    { "t": "repetir", "n": "n + 1", "var": "i", "pecas": [
      { "t": "caixa", "a": ["-A/2 + i * passo - 0.009", "0", "0"], "b": ["-A/2 + i * passo + 0.009", "B", "ZZYZX"], "parte": "leaf" }
    ] }
  ],
  "propriedades": { "Área de MDF (m²)": "A * B + (n + 1) * B * ZZYZX" },
  "orcamento": [{ "servico": "Nicho em MDF", "unidade": "un", "quantidade": "1", "etapa": "13" }]
}
```

**Eixos do objeto:** x vai na largura, centrado; y = 0 no fundo, encostado na parede; z sobe.

**Parâmetros:**
- A, B e ZZYZX são largura, profundidade e altura, como no ArchiCAD.
- Tipos: `comp`, `num`, `int`, `bool`, `ang`, `material`, `lista` (com `opcoes`).
- Os valores vêm de três camadas, nesta ordem: o padrão do objeto, o do tipo no projeto e o da instância.

**Peças:**

| Peça | Campos |
|---|---|
| `caixa` | a, b |
| `cil` | c, r (ou rx e ry), z0, z1, n |
| `prisma` | pts, z0, z1 |
| `repetir` | n, var, pecas |
| `se` | cond, pecas, senao |
| `malha` | pos, idx, escala (geometria fixa) |

**Parte de cada peça:**

| Parte | Material |
|---|---|
| `solid` | o material do objeto |
| `leaf` | madeira |
| `frame` | metal |
| `glass` | vidro |
| `veg` | vegetação |

**Expressões:**
- Operadores: `+ − * / % ^`, parênteses, `< > <= >= == !=`, `&& || !` e `a ? b : c`.
- Funções: `min max abs sqrt round floor ceil sin cos tan`, com os ângulos em graus.
- A vírgula decimal é aceita.
- Não há `eval`: o avaliador é próprio, e um nome desconhecido dá erro.

## NO MODELO
- **Painel do objeto:** os parâmetros da instância (• marca o que mudou), as propriedades e o orçamento.
  - Voltar ao padrão.
  - Aplicar a todos deste objeto.
  - Editar o roteiro, com a prévia ao vivo.
- **IFC:** a classe do objeto. Os Psets ficam assim:
  - `BIMVOS_Objeto`: categoria, medidas, id e autor;
  - `BIMVOS_Parametros`: os parâmetros e as propriedades.
- **Orçamento (4D/5D):** os serviços do objeto entram com as quantidades calculadas. Exemplos: a bancada por metro e por cuba; a estante pelos m² de MDF.
- **IA (MCP):**
  - `biblioteca` lista os objetos com os seus parâmetros;
  - `criar_objeto` aceita o id de um objeto da biblioteca (ele é carregado no projeto) e `params`.
