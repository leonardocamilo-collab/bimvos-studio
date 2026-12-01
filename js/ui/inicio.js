// INÍCIO (como a tela "Iniciar o Archicad"): novo projeto a partir de um modelo, abrir, continuar,
// aprendizado (os exercícios do Caderno) e as novidades. Abre sozinho quando não há projeto guardado.

import { novoDocumento } from '../model.js';
import { casaExemplo } from '../exemplo.js';
import { lerLicenca, estadoLicenca } from '../licenca.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DOCS = 'https://github.com/leonardocamilo-collab/bimvos-studio/blob/main/docs/';
export const CHAVE_MINI = 'bimvos-studio:miniatura';

// modelos de projeto (os "templates")
export const MODELOS = [
  { id: 'branco', nome: 'Em branco', desc: 'Térreo, Pavimento 1 e Cobertura · camadas, materiais e tipos do BIMVOS', criar: () => novoDocumento(), ico: '<rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M12 9v6M9 12h6"/>' },
  { id: 'casa', nome: 'Casa térrea (exemplo)', desc: 'Paredes, esquadrias, mobiliário e varanda curva, pronta para estudar', criar: () => casaExemplo(), ico: '<path d="M4 11 12 4.5 20 11v8.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M10 20.5v-5h4v5"/>' },
  { id: 'lote', nome: 'Lote urbano 12 × 30', desc: 'Terreno com cotas nos cantos e área do lote no Projeto legal', criar: () => {
    const d = novoDocumento(); d.name = 'Lote 12 × 30';
    d.elements['TER-0001'] = { id: 'TER-0001', cls: 'terrain', level: 'N0', pts: [[-1, -1, -0.5], [11, -1, -0.5], [11, 29, 1.2], [-1, 29, 1.0]], pontos: [], equidistancia: 0.5, esp: 1, name: 'Lote', layer: 'L-TER' };
    d.seq = Math.max(d.seq || 1, 2); d.project.terreno = { area: 360, permeavel: 0 }; return d; },
    ico: '<path d="M4 18c3-5 5-7 8-4s5-6 8-6"/><path d="M4 21h16"/>' },
  { id: 'edificio', nome: 'Edifício de 4 pavimentos', desc: 'Térreo, três tipos e cobertura, pé-direito de 3,06 m', criar: () => {
    const d = novoDocumento(); d.name = 'Edifício';
    d.levels = ['Térreo', 'Tipo 1', 'Tipo 2', 'Tipo 3', 'Cobertura'].map((n, i) => ({ id: 'N' + i, name: n, elevation: Math.round(i * 3.06 * 100) / 100, height: 2.8 })); return d; },
    ico: '<rect x="6" y="3.5" width="12" height="17" rx="1.5"/><path d="M9 7.5h2M13 7.5h2M9 11h2M13 11h2M9 14.5h2M13 14.5h2M11 20.5v-3h2v3"/>' },
];

const EXERCICIOS = [
  ['Primeiras paredes', 'Parede, medida digitada e esquadrias', 'CADERNO.md'],
  ['Cobertura e terreno', 'Exercício 19 · quatro águas, lote com cotas', 'CADERNO.md#exerc%C3%ADcio-19--cobertura-e-terreno-20-min'],
  ['Escada e pele de vidro', 'Exercício 20 · escada em U, guarda-corpo, cortina', 'CADERNO.md#exerc%C3%ADcio-20--escada-guarda-corpo-e-pele-de-vidro-20-min'],
  ['Projeto legal em um clique', 'Exercício 17 · caderno de pranchas', 'CADERNO.md#exerc%C3%ADcio-17--projeto-legal-em-um-clique-20-min'],
  ['Fachada paramétrica', 'Exercício 24 · nós, atrator e NURBS', 'CADERNO.md#exerc%C3%ADcio-24--fachada-param%C3%A9trica-30-min'],
  ['Planta documentada', 'Exercício 21 · cotas de nível, etiquetas, câmera', 'CADERNO.md#exerc%C3%ADcio-21--planta-documentada-25-min'],
];

const ICO = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

export function abrirInicio(app, aba = 'inicio') {
  const el = $('#inicio');
  const temProjeto = app.modelo.elementos.length > 0;
  let mini = null;
  try { mini = localStorage.getItem(CHAVE_MINI); } catch { /* sem armazenamento */ }
  const lado = [['inicio', 'Início', '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'], ['novo', 'Novo', '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'],
    ['aprender', 'Aprendizado', '<path d="M3 9l9-4.5L21 9l-9 4.5z"/><path d="M7 11.2V16c2.8 2 7.2 2 10 0v-4.8"/>'], ['novidades', 'Novidades', '<path d="M4 10v4l3 .5L16 19V5L7 9.5z"/><path d="M19 9.5a3.5 3.5 0 0 1 0 5"/>']];
  const cartao = (attrs, ico, tit, sub) => `<button class="ini-cartao" ${attrs}><span class="ini-ico">${ICO(ico)}</span><b>${esc(tit)}</b><small>${esc(sub)}</small></button>`;
  let corpo = '';
  if (aba === 'inicio' || aba === 'novo') {
    corpo = `<div class="ini-tit">INICIAR NOVO PROJETO</div><div class="ini-grade">` +
      MODELOS.map((mo) => cartao(`data-modelo="${mo.id}"`, mo.ico, mo.nome, mo.desc)).join('') + '</div>' +
      `<div class="ini-tit">ABRIR</div><div class="ini-grade">` +
      cartao('data-x="abrir"', '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>', 'Abrir projeto…', 'Arquivo .bimvos do seu computador') +
      cartao('data-x="skp"', '<path d="M12 3.5 20 8v8l-8 4.5L4 16V8z"/><path d="M4 8l8 4.5L20 8M12 12.5v8"/>', 'Importar SketchUp…', 'Modelo .skp de qualquer versão, peças reconhecíveis') + '</div>';
    if (aba === 'inicio' && temProjeto) corpo = `<div class="ini-tit">CONTINUAR</div><div class="ini-grade"><button class="ini-recente" data-x="continuar">${mini ? `<img src="${mini}" alt="">` : '<span class="ini-sem-mini"></span>'}<b>${esc(app.modelo.doc.name)}</b><small>${app.modelo.elementos.length} elementos · guardado neste navegador</small></button></div>` + corpo;
  }
  if (aba === 'aprender') corpo = `<div class="ini-tit">APRENDIZADO</div><p class="ini-p">Exercícios curtos do Caderno, na ordem em que as ferramentas se encaixam no projeto. O manual completo explica cada área da tela.</p><div class="ini-grade">` +
    EXERCICIOS.map(([t, s, u]) => `<a class="ini-cartao" href="${DOCS}${u}" target="_blank" rel="noopener"><span class="ini-ico">${ICO('<path d="M6 4.5h9l3 3v12H6z"/><path d="M9 11h6M9 14.5h6"/>')}</span><b>${esc(t)}</b><small>${esc(s)}</small></a>`).join('') +
    `<a class="ini-cartao" href="${DOCS}MANUAL.md" target="_blank" rel="noopener"><span class="ini-ico">${ICO('<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 20.5A2.5 2.5 0 0 1 7.5 18H19"/>')}</span><b>Manual de uso</b><small>A tela, as ferramentas e os atalhos</small></a></div>`;
  if (aba === 'novidades') corpo = `<div class="ini-tit">NOVIDADES · 0.19</div><ul class="ini-lista">
    <li><b>Biblioteca BIMVOS</b> (Alt B): objetos paramétricos com classe IFC, propriedades e orçamento. Estante, mesa, sofá, bancada com cuba, guarda-roupa, painel ripado, pendente, vaso…</li>
    <li><b>Meus objetos:</b> salve a seleção como objeto (como no 3D Warehouse), escreva o seu pelo roteiro .bvo (o "GDL" do Studio) e troque arquivos com a equipe.</li>
    <li>Os parâmetros vão para o IFC, e os serviços entram no orçamento com a quantidade calculada.</li>
    </ul><div class="ini-tit">0.18.1</div><ul class="ini-lista">
    <li><b>Faces como no SketchUp:</b> dentro da parede, ou com um segundo clique no elemento, a Seta pega a face (azul pontilhado), com área e orientação. O Empurrar/Puxar mostra a face sob o cursor.</li>
    <li><b>Cores mais fiéis</b> (o branco continua branco) e <b>sombras</b> pela data e hora: Vista → Sombras (Shift S).</li>
    </ul><div class="ini-tit">0.18</div><ul class="ini-lista">
    <li><b>Empurrar/Puxar até um ponto</b>, como no SketchUp: a face para no vértice, no meio ou na ponta que o mouse tocar.</li>
    <li><b>Seleção por área:</b> para a direita pega o que fica dentro, para a esquerda o que toca; polígono; semelhantes e inverter. Cotas e rótulos agora se selecionam.</li>
    <li><b>Métodos de geometria:</b> parede simples, cadeia, retângulo, retângulo girado e arco; laje com retângulo girado; viga simples ou cadeia.</li>
    <li><b>Rótulos editáveis:</b> fonte, negrito, itálico, cor, máscara, entrelinha, linha de chamada reta, curva ou sem linha, ombro, ponta, cor e espessura.</li>
    <li><b>Fundo do 3D</b> branco por padrão; em Vista, escolha céu, cinza, escuro ou outra cor.</li>
    </ul><div class="ini-tit">0.17</div><ul class="ini-lista">
    <li><b>Orçamento e planejamento (4D/5D)</b>, o painel do plugin, em Projeto → Orçamento e planejamento (Alt O): Painel, Modelo 4D/5D, Prévia da obra pelo CUB, Orçamento, Planejamento e Serviços por material.</li>
    <li>O modelo é a base: cada camada de cada elemento é medida e vira serviço (alvenaria, chapisco, reboco, concreto, forma, armação, esquadrias, louças, telhado…), com critérios de vãos, vergas e reforma.</li>
    <li>Cronograma com caminho crítico e linha de base, <b>simulação 4D na vista</b>, medição mensal nas peças do modelo, curva S e boletim de medição.</li>
    <li>A IA (MCP) lê o orçamento, preenche preços e ajusta o cronograma.</li>
    </ul><div class="ini-tit">0.16</div><ul class="ini-lista">
    <li><b>Assar tudo:</b> brises, painéis, caixas e o loft viram elementos de verdade, peça por peça, com a classe IFC (IfcShadingDevice, IfcPlate, IfcMember). A prévia some, como no Bake do Grasshopper.</li>
    <li><b>Conectar IA (MCP):</b> o Claude, o ChatGPT ou o Cursor modelam, leem quantitativos, tiram imagem e exportam IFC no Studio. Janela → Conectar IA.</li>
    <li><b>3D mais definido:</b> luz de estúdio, céu de fundo, arestas mais firmes e três estilos (cores, maquete branca, linhas ocultas) em Vista.</li>
    <li><b>Lente:</b> campo de visão em graus ou em mm (14 a 135 mm); Shift + rolagem muda na hora; digite "24mm" na Medida.</li>
    </ul><div class="ini-tit">0.15</div><ul class="ini-lista">
    <li><b>Pontos especiais de encaixe:</b> interseção, meio de qualquer aresta, perpendicular, centro, cantos das faces, na aresta e, no 3D, os vértices no ar (topo da parede, quina da laje).</li>
    <li><b>Cursor inteligente</b> como o do ArchiCAD: a forma muda no vértice, na aresta, no meio, na interseção, na perpendicular e no centro; a Seta ganha o ✓ sobre um elemento.</li>
    <li><b>Pontos de controle nos nós:</b> as alças do Ponto e dos Pontos de controle aparecem no modelo; arraste com os encaixes e solte num ponto de um elemento para prender. Exemplo: superfície por pontos de controle.</li>
    </ul><div class="ini-tit">0.14</div><ul class="ini-lista">
    <li><b>Marca de detalhe</b> na planta e no corte (bolha com o número e a prancha); duplo clique abre o detalhe. O detalhe também sai em <b>DXF</b>.</li>
    <li><b>Plano de desenho no eixo azul:</b> numa ferramenta de desenho, no 3D, ↑ sobe o plano (clique ou digite a altura); paredes, lajes e pilares nascem lá.</li>
    <li><b>Paredes e pilares sobem e descem</b> (Mover com ↑, ou Base sobre o nível em Informações), com o IFC acompanhando.</li>
    <li><b>Nós NURBS:</b> curva NURBS, copiar curva (subir, girar, escalar) e <b>loft</b>, que assa como superfície NURBS. <b>Grupos de nós</b> com nome.</li>
    <li><b>Rótulos e textos no corte</b>, que vão para o PDF e o DXF do corte.</li>
    </ul><div class="ini-tit">0.13</div><ul class="ini-lista">
    <li><b>Eixos X, Y e Z como no SketchUp:</b> → trava no vermelho, ← no verde, ↑ no azul (sobe e desce no Mover e no Medir), ↓ solta; Shift segura o eixo inferido.</li>
    <li><b>Portas e janelas que abrem:</b> giro, correr, pivotante, maxim-ar, basculante, de abrir. Vista → Abrir e fechar, ou a abertura de cada uma em Informações, com animação.</li>
    <li><b>Programação visual</b> (Dynamo, Param-O, Grasshopper): 42 nós e "Assar no modelo", que cria pilares, paredes, lajes, objetos e massas de verdade.</li>
    <li><b>Detalhes construtivos</b> (Documentação → Novo detalhe) e <b>rótulos</b> com quebras, seta e a composição da parede.</li>
    <li><b>Chanfro</b> nas quinas e os nichos e saliências agora vão para o IFC e os quantitativos.</li>
    </ul><div class="ini-tit">0.12</div><ul class="ini-lista">
    <li><b>Biblioteca de perfis</b> (Projeto, ou no Pilar e na Viga): 88 bitolas W e HP da Gerdau, I e U laminados, cantoneiras, Ue e U formados a frio (NBR 6355), tubos quadrados, retangulares e circulares, concreto e as colunas toscana, dórica, jônica e coríntia.</li>
    <li><b>Editar a parede por dentro:</b> duplo clique na parede, R desenha um retângulo na face e U puxa (saliência, pilastra, friso, peitoril) ou empurra (nicho). Topo = altura, pontas = comprimento.</li>
    </ul><div class="ini-tit">0.11</div><ul class="ini-lista">
    <li><b>Análise solar</b> (Vista): as faces ganham cores pela radiação do ano ou da estação, já com as sombras do próprio modelo. Médias por fachada, potencial fotovoltaico da cobertura, carta solar e rosa dos ventos. Lê o arquivo climático EPW (até o .zip do climate.onebuilding.org).</li>
    <li><b>Cortes e fachadas vetoriais</b> no PDF: linhas e poché, com as linhas ocultas removidas, nítidos em qualquer escala.</li>
    <li><b>DXF completo:</b> plantas, cortes e fachadas lado a lado; cotas editáveis; mobiliário e componentes como blocos; poché e tramas.</li>
    </ul><div class="ini-tit">0.10</div><ul class="ini-lista">
    <li><b>Atalhos do seu jeito:</b> Ajuda → Atalhos de teclado. Qualquer comando, ferramenta ou item de menu: Gravar e apertar a combinação. Exporta e importa.</li>
    <li><b>Definições do elemento (Ctrl T):</b> como no ArchiCAD, com miniatura, geometria, planta e corte (linha, espessura, trama e fundo do corte; linha e trama em vista; tipo de linha), cor no 3D, classificação e favoritos.</li>
    <li><b>Ocultar o resto do modelo</b> na edição de grupo (Ctrl Shift H), como no SketchUp.</li>
    <li><b>Perfis da caixa:</b> Arquitetura, Interiores (com a biblioteca de mobiliário na caixa), Implantação, Estrutura e Estudo de massa.</li>
    <li><b>Planta em DXF</b> para qualquer CAD, com camadas, cores e tipos de linha.</li>
    </ul><div class="ini-tit">0.9.1</div><ul class="ini-lista">
    <li><b>Desenhar sobre a face:</b> no 3D, a Forma pega o topo de outra forma, laje ou plataforma; depois U puxa a partir dali.</li>
    <li><b>Massa por transição e revolução:</b> torre afunilada, torcida ou inclinada; cúpula, cone, torre com cúpula, hiperboloide ou perfil digitado.</li>
    <li><b>Edição de grupo</b> com o resto do modelo translúcido.</li>
    <li><b>Situação e implantação:</b> prancha com lote, recuos, terreno e a projeção do edifício, no início do Projeto legal.</li>
    </ul><div class="ini-tit">0.9</div><ul class="ini-lista">
    <li><b>Terreno georreferenciado:</b> importa CSV, TXT e DXF do levantamento (SIRGAS 2000 / UTM), com plataforma, subdivisão e corte e aterro.</li>
    <li><b>Lote:</b> por rumos e distâncias da matrícula, com recuos, memorial descritivo e envelope de zoneamento.</li>
    <li><b>Massa:</b> pavimentos de massa e edifício pela face (paredes, lajes, cobertura e pele de vidro).</li>
    <li><b>Grupos e componentes:</b> Ctrl+G, duplo clique para editar por dentro; editar um componente muda todos. Puxar também as faces laterais.</li>
    </ul><div class="ini-tit">0.8</div><ul class="ini-lista">
    <li><b>Opções de vista do modelo:</b> a mesma planta como Estudo preliminar, Aprovação, Executivo ou Leiaute, na barra de baixo.</li>
    <li><b>Sobreposição gráfica:</b> Cor conceitual, Tons de cinza, Estrutural e Reforma (existente · demolir · construir).</li>
    <li><b>Canetas e tramas:</b> conjuntos de canetas por escala e hachura de corte por material, com as camadas da parede.</li>
    <li><b>Gestor de atributos:</b> canetas, tramas, materiais, zonas, propriedades e classificação numa janela, e transferir entre projetos.</li>
    </ul><div class="ini-tit">0.7.2</div><ul class="ini-lista">
    <li><b>Sistema de grelha:</b> eixos 1, 2, 3 · A, B, C com bolhas, tirados das paredes; pilares nos cruzamentos; sai no PDF e como IfcGrid.</li>
    <li><b>Siga-me:</b> platibanda, rodapé, cornija, calha, meio-fio e tubo correndo pelo contorno de uma laje, forma ou ambiente.</li>
    <li><b>Cotas de altura no corte:</b> níveis, pé-direito e peitoril · janela · verga das esquadrias cortadas.</li>
    <li><b>Licenças educacionais:</b> aluno, professor e instituição; o professor gera os códigos da turma.</li>
    </ul><div class="ini-tit">0.7.1</div><ul class="ini-lista">
    <li><b>Cotar a planta:</b> correntes de cotas externas nas quatro fachadas, com vãos, paredes internas e total.</li>
    <li><b>Ambientes automáticos:</b> acha os ambientes fechados e dá nome pelo mobiliário (banheiro, cozinha, dormitório…).</li>
    <li><b>Projeto legal</b> já sai cotado e com o quadro de áreas preenchido.</li>
    </ul><div class="ini-tit">0.7</div><ul class="ini-lista">
    <li><b>Nós paramétricos:</b> o lado Grasshopper do Studio. Brises com atrator e painéis em onda, mudando ao vivo no 3D.</li>
    <li><b>Superfície NURBS:</b> onda, sela e cúpula, com a rede de controle.</li>
    </ul><div class="ini-tit">0.6.4</div><ul class="ini-lista">
    <li><b>Vista interna:</b> um clique no ambiente e saem as quatro elevações das paredes.</li>
    <li><b>Claraboia</b> sobre cobertura ou laje, <b>linha guia</b> com encaixe nos cruzamentos e <b>escala</b>.</li>
    </ul><div class="ini-tit">0.6.3</div><ul class="ini-lista">
    <li><b>Abertura:</b> vão sem esquadria na parede e furo na laje (shaft, vão de escada).</li>
    <li><b>Tipos:</b> paredes com camadas de material, lajes, esquadrias, pilares, vigas e perfis num só lugar.</li>
    <li><b>Pranchas-modelo:</b> o carimbo com o seu escritório, responsável técnico e registro.</li>
    </ul><div class="ini-tit">0.6.2</div><ul class="ini-lista">
    <li><b>Documentação completa:</b> cota de nível (lê a laje), texto, etiqueta que lê o elemento, cota radial e de ângulo.</li>
    <li><b>Ponto de vista:</b> elevação desenhada, câmera na planta e axonometria.</li>
    </ul><div class="ini-tit">0.6.1</div><ul class="ini-lista">
    <li><b>Organização do ArchiCAD:</b> caixa de ferramentas em pé com seções, barra de informações, abas das vistas, Navegador e Bandeja à direita.</li>
    <li><b>Vara mágica</b> na Laje e na Cobertura: um clique dentro das paredes.</li>
    <li><b>Ajudas de desenho</b> no menu Vista: ligue e desligue cada encaixe, a grade e o passo de 1 cm.</li>
    <li><b>Camadas em pastas</b> e <b>combinações de camadas</b>.</li>
    <li><b>Ícones novos</b>, no traço das SF Symbols.</li>
    <li>0.6: cobertura, escada, guarda-corpo, parede cortina e terreno.</li></ul>
    <a class="botao" href="https://github.com/leonardocamilo-collab/bimvos-studio/blob/main/HISTORICO.md" target="_blank" rel="noopener">Histórico completo</a>`;
  el.innerHTML = `<div class="ini-janela" role="dialog" aria-label="Início">
    <nav class="ini-lado">${lado.map(([k, n, p]) => `<button data-aba="${k}" class="${k === aba ? 'ativo' : ''}">${ICO(p)}${n}</button>`).join('')}
      <div class="ini-rodape">BIMVOS Studio 0.19<br>${esc((() => { const e = estadoLicenca(lerLicenca()); return e.ativa ? e.rotulo : 'Licença educacional (protótipo)'; })())}</div></nav>
    <section class="ini-corpo"><div class="ini-cab"><h1>${aba === 'aprender' ? 'Aprender' : aba === 'novidades' ? 'Novidades' : 'BIMVOS Studio'}</h1>${temProjeto ? '<button class="mini ini-fechar" data-x="fechar" title="Fechar (Esc)">×</button>' : ''}</div>${corpo}</section></div>`;
  el.hidden = false;
  document.body.classList.add('no-inicio');
  const fechar = () => { el.hidden = true; document.body.classList.remove('no-inicio'); };
  el.onclick = (ev) => {
    if (ev.target === el && temProjeto) { fechar(); return; }
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.aba) { abrirInicio(app, b.dataset.aba); return; }
    if (b.dataset.modelo) {
      const mo = MODELOS.find((x) => x.id === b.dataset.modelo);
      if (temProjeto && !confirmarTroca(app)) return;
      app.selecao.clear(); app.abas = [];
      app.modelo.substituir(mo.criar());
      app.nivelAtualId = app.modelo.doc.levels[0].id;
      fechar();
      if (app.modelo.elementos.length) app.enquadrar(); else app.renderer.enquadrar([[-5, -5, 0], [5, 5, 3]]);
      app.aviso(`Novo projeto: ${mo.nome}`);
      return;
    }
    const x = b.dataset.x;
    if (x === 'fechar' || x === 'continuar') fechar();
    if (x === 'abrir') { fechar(); $('#arquivo').click(); }
    if (x === 'skp') { fechar(); $('#arquivoSkp').click(); }
  };
  el.onkeydown = (ev) => { if (ev.key === 'Escape' && temProjeto) fechar(); };
}

// o projeto em aberto fica guardado no navegador; ainda assim, trocar pede confirmação (o desfazer não volta de um projeto novo)
function confirmarTroca(app) {
  // a confirmação é feita no próprio cartão: o primeiro clique arma, o segundo confirma
  if (app._armado && Date.now() - app._armado < 4000) { app._armado = 0; return true; }
  app._armado = Date.now();
  app.aviso('Clique de novo para trocar de projeto. Salve antes (Ctrl S) se quiser guardar o atual.');
  return false;
}
