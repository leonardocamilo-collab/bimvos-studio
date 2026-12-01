// A estrutura do software: o catálogo é a fonte única e precisa bater com as ferramentas reais.
import { readFileSync } from 'node:fs';
import { GRUPOS, FERRAMENTAS, EDICAO, ATALHOS, MENUS, NAVEGADOR, PAINEIS } from '../js/ui/catalogo.js';
import { ICONES } from '../js/ui/icones.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };

const tools = readFileSync(new URL('../js/tools.js', import.meta.url), 'utf8');
const bloco = tools.slice(tools.indexOf('this.lista = {'), tools.indexOf('};', tools.indexOf('this.lista = {')));
const reais = new Set([...bloco.matchAll(/(\w+): new /g)].map((m) => m[1]));
reais.add('copiar');

const nosGrupos = GRUPOS.flatMap((g) => g.ferramentas);
ok(nosGrupos.length === new Set(nosGrupos).size, `cada ferramenta tem um só lugar na caixa (${nosGrupos.length})`);
ok(Object.keys(FERRAMENTAS).every((id) => nosGrupos.includes(id)), 'toda ferramenta do catálogo pertence a um grupo');
const prontas = Object.entries(FERRAMENTAS).filter(([, f]) => f.pronta).map(([id]) => id);
ok(prontas.every((id) => reais.has(id)), `as ${prontas.length} ferramentas prontas existem em tools.js`);
const deEdicao = EDICAO.filter((e) => e !== '|' && e[0] !== 'apagar').map((e) => e[0]);
ok([...reais].every((id) => prontas.includes(id) || deEdicao.includes(id)), 'toda ferramenta de tools.js aparece no catálogo ou na barra de edição');
ok(Object.entries(FERRAMENTAS).every(([, f]) => f.pronta || /^\d+\.\d+(\.\d+)?$/.test(f.versao)), 'as previstas têm versão do roteiro');
ok([...Object.keys(FERRAMENTAS), ...deEdicao, 'apagar'].every((id) => ICONES[id]), 'todas têm ícone');
ok(Object.values(ICONES).every((s) => !/stroke-width|fill="(?!none)/.test(s)), 'os ícones não trazem traço próprio: o peso vem do invólucro (1,5, pontas redondas)');
const teclas = prontas.map((id) => FERRAMENTAS[id].tecla).filter(Boolean).concat(deEdicao.map((id) => EDICAO.find((e) => e[0] === id)[2]));
ok(teclas.length === new Set(teclas).size, `atalhos sem conflito (${teclas.length})`);
ok(ATALHOS.w === 'parede' && ATALHOS.m === 'mover' && ATALHOS.l === 'forma' && ATALHOS.n === 'corte', 'atalhos de sempre mantidos (W, M, L, N)');
ok(MENUS.map((m) => m.nome).join() === 'Arquivo,Edição,Vista,Modelagem,Documentação,Projeto,Janela,Ajuda', 'barra de menus como a do ArchiCAD (8 menus)');
const ferrMenus = MENUS.flatMap((m) => m.itens).filter((i) => Array.isArray(i) && i[0].startsWith('ferramenta:')).map((i) => i[0].slice(11));
const foraDosMenus = nosGrupos.filter((id) => !ferrMenus.includes(id) && !['selecionar', 'medir', 'eixos', 'guia', 'grelha'].includes(id));
ok(!foraDosMenus.length, `toda ferramenta de modelagem, vista e documentação está num menu ${foraDosMenus.join(' ')}`);
const marcas = MENUS.flatMap((m) => m.itens).filter((i) => Array.isArray(i) && i[0].startsWith('marca:')).map((i) => i[0].slice(6));
ok(['grade', 'origem', 'pontos', 'meio', 'naParede', 'eixos', 'guias', 'passo'].every((k) => marcas.includes(k)), 'Vista: as ajudas de desenho ligam e desligam');
ok(['caixa', 'navegador', 'bandeja', 'infobox', 'abas'].every((k) => marcas.includes(k)), 'Janela: cada painel aparece e some');
ok(GRUPOS.map((g) => g.id).join() === 'selecao,modelagem,sitio,livre,vista,documentacao,auxiliares,parametrico', 'caixa em seções: Seleção, Modelagem, Massa e terreno, Desenho livre, Ponto de vista, Documentação, Eixos e guias, Paramétrico');
ok(NAVEGADOR.map((a) => a.id).join() === 'projeto,vistas,pranchas,publicar', 'Navegador com os quatro mapas');
ok(PAINEIS[0].id === 'info' && PAINEIS.length === 7, 'Bandeja com Informações em cima e 7 painéis');

if (falhas) { console.log(`\n${falhas} FALHA(S)`); process.exit(1); }
