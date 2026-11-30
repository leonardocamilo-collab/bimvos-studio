import { Modelo } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { exportarPDF, pdfTexto } from '../js/pdf.js';
import { casaExemplo } from '../js/exemplo.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const m = new Modelo(casaExemplo());
const r = exportarPDF(m, construirTudo(m), { formato: 'A3', niveis: ['N0', 'N1'], data: '30/11/2026' });
const txt = Array.from(r.bytes, (b) => String.fromCharCode(b)).join('');
ok(txt.startsWith('%PDF-1.4') && txt.trimEnd().endsWith('%%EOF'), 'cabeçalho e fim do PDF');
ok(r.paginas === 2 && (txt.match(/\/Type \/Page /g) || []).length === 2, 'uma prancha por nível');
// a tabela xref aponta para o começo de cada objeto
const xref = parseInt(txt.match(/startxref\n(\d+)/)[1], 10);
const linhas = txt.slice(xref).split('\n').slice(2).filter((l) => / 00000 n $/.test(l));
ok(linhas.every((l, i) => txt.startsWith(`${i + 1} 0 obj`, parseInt(l, 10))), `xref certa (${linhas.length} objetos)`);
ok(r.escalas[0] === 50, 'escala automática 1:50 para a casa em A3');
ok(pdfTexto('Térreo (1)') === '(T\\351rreo \\(1\\))' && pdfTexto('a—b') === '(a\\227b)', 'texto em WinAnsi com acentos e parênteses');
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
