// 0.10: atalhos personalizados, representação por elemento (Definições) e DXF
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { exportarPDF } from '../js/pdf.js';
import { dxfPlanta, aciDeHex } from '../js/dxf.js';
import { normalizar, atalhosPadrao, listaComandos, teclaDe } from '../js/ui/atalhos.js';
import { miniatura, favoritosDe } from '../js/ui/definicoes.js';
import { PERFIS_CAIXA, GRUPOS } from '../js/ui/catalogo.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };

// atalhos
ok(normalizar('Shift+Ctrl+G') === 'ctrl+shift+g' && normalizar('ALT+F7') === 'alt+f7', 'atalho normalizado na ordem ctrl, alt, shift, tecla');
const pad = atalhosPadrao();
ok(pad['ctrl+t'] === 'definicoes' && pad['ctrl+shift+h'] === 'marca:ocultarResto' && pad['ctrl+g'] === 'criarGrupo', 'atalhos padrão: Definições, ocultar o resto, criar grupo');
const cmds = listaComandos();
ok(cmds.length > 80 && cmds.some((c) => c[0] === 'dxf') && cmds.some((c) => c[0].startsWith('ferramenta:')), `todos os comandos podem ter atalho (${cmds.length} comandos)`);
ok(teclaDe(pad, 'definicoes') === 'ctrl+t', 'tecla de um comando');
const usadas = Object.keys(pad); ok(new Set(usadas).size === usadas.length, 'sem atalho repetido');

// representação por elemento no PDF
const m = new Modelo(novoDocumento());
let w;
m.operar('p', (d) => { w = m.criarParede(d, [0, 0], [6, 0]); d.elements[w].repr = { linhaCorte: '#c0392b', pesoCorte: 0.7, fundoCorte: '#ffe0d0', tracejado: 'tracejada' }; });
let g = construirTudo(m);
const lv = m.el(w).level;
const txt = Array.from(exportarPDF(m, g, { niveis: [lv], escala: 50, formato: 'A3' }).bytes, (b) => String.fromCharCode(b)).join('');
ok(txt.includes('0.75 0.22 0.17 RG') && txt.includes('1 0.88 0.82 rg') && txt.includes('1.98 w') && txt.includes('[2 1] 0 d'), 'PDF: linha de corte, fundo e tracejado próprios da parede');
ok(miniatura('wall', '#cccccc', null).startsWith('<svg') && favoritosDe(m, 'wall').length === 0, 'miniatura e favoritos');

// DXF
const r = dxfPlanta(m, g, lv);
ok(r.texto.startsWith('0\nSECTION\n2\nHEADER') && r.texto.includes('AC1009') && r.texto.trim().endsWith('EOF'), 'DXF R12 com cabeçalho e fim');
ok(r.camadas.some((c) => c.startsWith('A-PAREDE')) && r.entidades >= 1 && r.texto.includes('POLYLINE'), `DXF: parede em polilinha na camada ${r.camadas[0]}`);
ok(new RegExp(`LAYER\\n2\\n${r.camadas.find((c) => c.startsWith('A-PAREDE'))}\\n70\\n0\\n62\\n${aciDeHex('#c0392b')}\\n6\\nTRACEJADA`).test(r.texto), 'DXF: a representação do elemento vira cor ACI e tipo de linha da camada');
ok(aciDeHex('#00ff00') === 3 && aciDeHex('#000000') === 7, 'cor → ACI');

// perfis da caixa
const ids = new Set(GRUPOS.map((x) => x.id));
ok(Object.values(PERFIS_CAIXA).every((p) => !p.grupos || p.grupos.every((x) => typeof x !== 'string' || ids.has(x))), 'perfis da caixa só usam seções que existem');
ok(PERFIS_CAIXA.interiores.biblioteca && PERFIS_CAIXA.interiores.grupos.some((x) => x.id === 'interiores'), 'perfil Interiores com seção e biblioteca próprias');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
