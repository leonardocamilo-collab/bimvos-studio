# ROADMAP · BIMVOS STUDIO

Pendências anotadas na 0.10 (01/12/2026), com o que a pesquisa trouxe para cada uma. A ordem é a sugerida para implementar: primeiro o que destrava venda (desktop, licença, DWG), depois análise e obra.

## 1. IDIOMAS · pt-BR, en-US, es
- Hoje os textos estão no código, em português. O catálogo (`js/ui/catalogo.js`) já é a fonte única de menus, ferramentas e atalhos, e é por ele que a tradução começa.
- Plano: um dicionário por idioma (`i18n/pt-BR.json`, `en-US.json`, `es.json`), uma função `t('chave')` e `Intl.NumberFormat` e `Intl.DateTimeFormat` para números (vírgula ou ponto), datas e unidades. A ABNT segue nas pranchas em pt-BR; em inglês e espanhol, os carimbos e as legendas trocam junto.
- Os nomes de tipos, materiais e camadas do projeto não são traduzidos (são dados do usuário). Os da biblioteca padrão são, com a chave guardada no elemento.

## 2. VERSÃO DESKTOP · login, licença, atualização e proteção
- **Casca:** Tauri 2. O app é o mesmo código web, num executável pequeno (WebView do sistema), para Windows, macOS e Linux.
- **Atualização:** o atualizador do Tauri exige assinatura. O pacote é assinado com uma chave Ed25519 privada, e a chave pública fica na configuração do app. Não dá para desligar, e nenhuma atualização sem assinatura válida é instalada. O servidor de atualização pode ser um JSON estático (GitHub Releases ou um bucket).
- **Login e licença:** conta BIMVOS (Supabase Auth, que já usamos em outros projetos), com a licença guardada no servidor e uma ficha (token) assinada, com validade de alguns dias, para funcionar sem internet. O que já existe na 0.7.2 (licença educacional com código e marca no arquivo e no PDF) passa a ser verificado pelo servidor.
- **Proteção:** o código web pode ser lido de dentro do executável. O que protege o produto é o servidor (licença, biblioteca e nuvem) e não esconder o JavaScript. Ofuscar é só uma camada extra. Os arquivos .bimvos e os PDF continuam levando a marca de licença.

## 3. DWG E DXF
- **Feito na 0.10:** DXF R12 ASCII da planta (camadas por classe e pela camada do modelo, cor ACI, tipo de linha, textos dos ambientes e eixos). Abre em AutoCAD, BricsCAD, DraftSight, QCAD, LibreCAD, ArchiCAD e Revit.
- **Feito na 0.11:** cortes e fachadas vetoriais (linhas ocultas removidas), cotas como DIMENSION, poché em SOLID e tramas em camadas, blocos (BLOCK/INSERT) para mobiliário e componentes.
- **Próximo DXF:** HATCH associativo e pranchas no espaço do papel, que pedem o DXF 2000 ou mais novo (com handles e a seção OBJECTS).
- **DWG nativo:** o caminho profissional é o ODA Drawings SDK (ou o ODA inWEB, para a web), que é proprietário e pago por associação: o nível Commercial cobre menos de 100 cópias distribuídas, e o Sustaining é ilimitado e libera a web. A LibreDWG é livre, mas tem licença GPLv3 (obrigaria abrir o código do Studio) e só escreve até o DWG r2000/r2004. Recomendação: DXF completo agora e ODA quando a versão desktop for vendida.

## 4. PLUGINS
- API pública em cima do que já existe: `modelo.operar(nome, fn)` (desfazer de graça), `executarComando(app, ui, id)`, catálogo de ferramentas e de nós paramétricos.
- Plugin = módulo ES com manifesto (nome, versão, permissões), rodando num Web Worker ou num iframe isolado, que só fala com o app por mensagens. Assim, um plugin não lê a licença nem os arquivos.
- Os primeiros a fazer, com a própria API: a biblioteca de marcenaria (PlanHouse) e o ObraFlow (diário de obra a partir do modelo).

## 5. INTELIGÊNCIA ARTIFICIAL
- Comandos em linguagem natural ("faça um banheiro de 2,40 × 1,60 com box e bancada") traduzidos em chamadas da API de plugins: a IA não mexe no arquivo, ela chama as mesmas operações que o usuário (e tudo fica no Desfazer).
- Verificação de norma (NBR 9050, código de obras de Londrina): a IA lê o modelo (IFC) e aponta o que falha, com a referência.
- Render a partir da vista 3D, e memorial descritivo e caderno de encargos a partir das propriedades e classificações (0.8).

## 6. ANÁLISE SOLAR E DE VENTO
- **Solar (feito na 0.11):** EPW, céu cumulativo, radiação e horas de sol nas faces, carta solar, rosa dos ventos, potencial fotovoltaico. Próximo: sombra projetada no lote vizinho (horas de sombra por mês), entorno importado (OpenStreetMap), conforto térmico (graus-hora) e cálculo num Web Worker.
- **Vento:** o método que cabe no navegador é o de Lattice Boltzmann (LBM) na GPU. Hoje já existem ferramentas web que fazem um "esboço de vento" (D3Q19 rodando na GPU), e o SimScale usa LBM na nuvem para conforto do pedestre. Plano: um estudo rápido 2D e 3D em WebGPU, honesto quanto ao que é (intuição de projeto, e não laudo), com a rosa dos ventos do EPW.

## 7. ORÇAMENTO E PLANEJAMENTO DA OBRA
- **Orçamento:** as quantidades já saem do modelo (0.2) e as classificações da 0.8 ligam cada elemento a um código. O SINAPI é gratuito, atualizado todo mês por estado (pela CAIXA e pelo IBGE) e obrigatório em obra pública federal (Decreto 7.983/2013). Plano: importar o .xlsx mensal do estado (insumos e composições), ligar a composição ao tipo (parede, laje, piso…) e gerar a planilha orçamentária com BDI, com desonerado e não desonerado.
- **Planejamento (4D):** etapas da obra por camada, pavimento e classe, um cronograma Gantt e a simulação da obra no 3D por data. É o fluxo que o ObraFlow já usa.

## 8. DOCUMENTAÇÃO E ENTREGAS
- IFC: conjuntos de propriedades por disciplina e Model View Definitions (Reference View), além de BCF para as revisões.
- PDF: caderno completo (plantas, cortes, fachadas, detalhes, quadros) já existe. Falta a planta de cobertura dedicada, as linhas de chamada com o texto do material e as cotas encadeadas automáticas nos cortes.
- Detalhes: vista de detalhe (recorte ampliado) com elementos 2D.

## 9. MODELAGEM (o que ficou do roteiro da 0.9)
- Desenhar sobre faces verticais (paredes e massa), Interseccionar faces e a biblioteca de componentes do sítio (vegetação, veículos, pessoas).
- Cota do edifício até a divisa na implantação.

## 10. O QUE FICOU PARA DEPOIS DA 0.13
- Marca do detalhe na planta e no corte (círculo com o número e a prancha) e detalhe no DXF.
- Rótulo nas vistas de corte (por cima da imagem/vetor) e rótulos associados às camadas no corte.
- Nós: curvas NURBS como entrada, loft entre curvas, árvores de dados (listas de listas), clusters (nós agrupados), nós em Python/JS do usuário.
- Mover na vertical de pilares e paredes (base deslocada do nível) e eixo travado nas ferramentas de desenho no 3D (linha guia em Z).

## 11. O QUE FICOU PARA DEPOIS DA 0.14
- Feito na 0.14: marca do detalhe, detalhe em DXF, rótulo no corte, paredes e pilares que sobem, plano de desenho no eixo azul, NURBS e loft nos nós, grupos de nós.
- Ainda: árvores de dados (listas de listas) e clusters (grupo recolhido num nó só, com entradas e saídas), nós de script do usuário.
- Linha guia vertical (Z) desenhada e encaixe em pontos no ar; paredes inclinadas.
- Rótulo nas fachadas e nos detalhes lendo as camadas pelo corte; marca de detalhe na fachada.

## 12. 4D/5D NO STUDIO — FEITO NA 0.17 (o painel de orçamento e planejamento do plugin)
- Trazer do plugin (1.55) o painel de obra: orçamento pelo modelo (serviços por tipo, critérios de medição), Prévia da obra pelo CUB/m² (Sinduscon-PR), cronograma com caminho crítico e linha de base, simulação 4D, medição mensal, curva S e boletim.
- Reaproveitar o obra5d_calc.js do plugin (o mesmo cálculo) e ligar aos quantitativos do Studio; o 3D do painel é o próprio renderizador do Studio.
- A IA (MCP) ganha comandos de orçamento e cronograma.

## 13. FEITO NA 0.18
- Empurrar/Puxar até um ponto do modelo; seleção por janela, cruzada e polígono (com cotas e rótulos); semelhantes e inverter; métodos da parede, laje e viga; rótulos com fonte, cor, linha curva, ombro, ponta e máscara; fundo do 3D configurável.

## 14. FEITO NA 0.19
- Biblioteca BIMVOS: objetos paramétricos .bvo com parâmetros, peças por expressão, IFC, propriedades e orçamento; Meus objetos (seleção → objeto, roteiro, importar/exportar).

## 15. DEPOIS DA 0.19
- Loja BIMVOS online (objetos da BIMVOS e de fabricantes, com versão e licença) e biblioteca do escritório compartilhada (servidor).
- Símbolo 2D próprio do objeto (planta desenhada no roteiro, como o 2D do GDL) e níveis de detalhe por escala.
- Pontos de controle do objeto no modelo (arrastar a largura e a altura, como os hotspots do GDL).
- Importar .skp, .glb e .obj direto para Meus objetos.
- Cor das linhas de chamada também no corte; seleção por área no corte.
- 4D: paredes subindo pela altura durante a simulação (como o plugin) e esquadrias medidas por peça no modelo; planilha .xlsx (hoje CSV).
- Preços de referência por estado e mês (SINAPI) para o orçamento detalhado, como opção ao CUB.
- Biblioteca BIMVOS (objetos paramétricos com serviços de orçamento, e a loja online): ver a proposta na conversa de 01/12.
