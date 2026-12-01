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
const teclas = prontas.map((id) => FERRAMENTAS[id].tecla).filter(Boolean).concat(deEdicao.map((id) => EDICAO.find((e) => e[0] === id)[2]));
ok(teclas.length === new Set(teclas).size, `atalhos sem conflito (${teclas.length})`);
ok(ATALHOS.w === 'parede' && ATALHOS.m === 'mover' && ATALHOS.l === 'forma' && ATALHOS.n === 'corte', 'atalhos de sempre mantidos (W, M, L, N)');
ok(MENUS.map((m) => m.nome).join() === 'Arquivo,Editar,Vista,Criar,Documentar,Projeto,Ajuda', 'barra de menus completa');
const criar = MENUS.find((m) => m.id === 'criar').itens.filter((i) => i !== '-').length;
ok(criar === nosGrupos.length - 1 - 6 - 3, `menu Criar lista as ferramentas de modelagem (${criar})`);
ok(NAVEGADOR.map((a) => a.id).join() === 'projeto,vistas,pranchas,publicar', 'Navegador com os quatro mapas');
ok(PAINEIS[0].id === 'info' && PAINEIS.length === 7, 'Bandeja com Informações em cima e 7 painéis');

if (falhas) { console.log(`\n${falhas} FALHA(S)`); process.exit(1); }
