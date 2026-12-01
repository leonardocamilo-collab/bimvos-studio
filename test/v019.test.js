// 0.19: Biblioteca BIMVOS — objetos paramétricos (.bvo): expressões, peças, parâmetros por instância, IFC, orçamento
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { avaliar, valores, avaliarObjeto, validarObjeto, caixaPecas, previaSVG, paraArquivo, deArquivo } from '../js/bvo.js';
import { BIBLIOTECA_BIMVOS } from '../js/bibliotecaBimvos.js';
import { carregarNoProjeto, servicosObjeto, propriedadesObjeto, objetoDaSelecao, objetoModelo } from '../js/biblioteca.js';
import { medidasObjeto, valoresObjeto } from '../js/objetos.js';
import { exportarIFC } from '../js/ifc.js';
import { linhasDoModelo } from '../js/obra.js';
import { criarAPI } from '../js/api.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

// expressões
const V0 = { A: 2, B: 1, n: 3 };
ok(avaliar('A/2 - 0.1', V0) === 0.9 && avaliar('2 ^ 3 ^ 2', V0) === 512 && avaliar('-A + 3 * (B + 1)', V0) === 4, 'aritmética e precedência');
ok(avaliar('n > 2 && A == 2 ? 10 : 20', V0) === 10 && avaliar('max(A, B, 5) + min(1, 0.5)', V0) === 5.5 && perto(avaliar('sin(30)', V0), 0.5), 'comparação, ternário e funções (ângulos em graus)');
ok(avaliar('1,5 * 2', {}) === 3, 'vírgula decimal');
let erro = ''; try { avaliar('A + alert(1)', V0); } catch (e) { erro = e.message; } ok(/função desconhecida/.test(erro), 'sem eval: função estranha é recusada');
erro = ''; try { avaliar('A +', V0); } catch (e) { erro = e.message; } ok(/incompleta/.test(erro), 'expressão incompleta acusa o erro');
erro = ''; try { avaliar('X * 2', V0); } catch (e) { erro = e.message; } ok(/desconhecido: X/.test(erro), 'parâmetro desconhecido');

// biblioteca de fábrica
ok(BIBLIOTECA_BIMVOS.length >= 12 && BIBLIOTECA_BIMVOS.every((d) => validarObjeto(d).length === 0), `${BIBLIOTECA_BIMVOS.length} objetos BIMVOS válidos`);
ok(BIBLIOTECA_BIMVOS.every((d) => previaSVG(d).startsWith('<svg') && previaSVG(d).includes('polygon')), 'todos têm prévia');
const est = BIBLIOTECA_BIMVOS.find((d) => d.id === 'BV-ESTANTE');
const n4 = avaliarObjeto(est, valores(est)).length, n8 = avaliarObjeto(est, valores(est, { n: 8 })).length;
ok(n8 - n4 === 4, `estante: prateleiras pelo parâmetro (${n4} → ${n8} peças)`);
ok(valores(est, { n: 99 }).n === 12 && valores(est, { A: 0.1 }).A === 0.4, 'limites dos parâmetros (máximo e mínimo)');
const rip = BIBLIOTECA_BIMVOS.find((d) => d.id === 'BV-PAINEL-RIPADO'), Vr = valores(rip);
ok(Vr.n === Math.floor((2 + 0.02) / 0.06) && propriedadesObjeto(rip, Vr).Ripas === Vr.n, `painel ripado: ${Vr.n} ripas (derivada e propriedade)`);
const sofa = BIBLIOTECA_BIMVOS.find((d) => d.id === 'BV-SOFA'), [mn, mx] = caixaPecas(avaliarObjeto(sofa, valores(sofa, { lugares: 2 })));
ok(perto(mx[0] - mn[0], 2 * 0.62 + 0.32, 1e-6), 'sofá: a largura sai dos lugares');
const ban = BIBLIOTECA_BIMVOS.find((d) => d.id === 'BV-BANCADA-CUBA'), ss = servicosObjeto(ban, valores(ban, { A: 1.8, cubas: 2 }));
ok(ss[0].quantidade === 1.8 && ss[1].quantidade === 2 && ss[2].quantidade === 2, 'bancada: orçamento por metro e por cuba');

// no projeto: tipo, instância com parâmetros, geometria, IFC e orçamento
const m = new Modelo(novoDocumento()); let o1, o2;
m.operar('bib', (d) => { carregarNoProjeto(m, d, est); carregarNoProjeto(m, d, ban);
  o1 = m.criarObjeto(d, 'BV-ESTANTE', [0, 0]); o2 = m.criarObjeto(d, 'BV-BANCADA-CUBA', [3, 0]); d.elements[o2].params = { A: 1.8, cubas: 2 }; });
const t = m.tipoObjeto('BV-ESTANTE');
ok(t.bvo && t.w === 1.2 && t.h === 2, 'carregar no projeto: tipo com a definição e as medidas');
let g = construirTudo(m);
ok(g.get(o1)?.leaf?.pos?.length > 0 && g.get(o1).medidas && perto(g.get(o1).medidas.w, 1.2), 'geometria do objeto pelas peças');
ok(perto(medidasObjeto(m.tipoObjeto('BV-BANCADA-CUBA'), m.el(o2)).w, 1.8), 'parâmetro da instância muda a medida');
const ifc = exportarIFC(m, g);
ok(/BIMVOS_Parametros/.test(ifc) && /IFCSANITARYTERMINAL/.test(ifc) && /'Cubas'/.test(ifc), 'IFC: classe do objeto e os parâmetros no Pset');
const L = linhasDoModelo(m, g);
ok(L.some((l) => l.servico === 'Bancada em granito com saia' && perto(l.quantidade, 1.8)) && L.some((l) => /Estante em MDF/.test(l.servico)), 'orçamento: serviços e quantidades do objeto');

// salvar a seleção como objeto (malha que estica pelos parâmetros)
const d2 = objetoDaSelecao(m, g, [o1], 'Estante salva');
ok(d2 && validarObjeto(d2).length === 0 && d2.pecas[0].t === 'malha' && perto(d2.params[0].pad, 1.2, 1e-3), 'seleção → objeto de malha com A, B, ZZYZX');
const [a2, b2] = caixaPecas(avaliarObjeto(d2, valores(d2, { A: 2.4 })));
ok(perto(b2[0] - a2[0], 2.4, 1e-3), 'malha estica com o parâmetro');
// arquivo .bvo
const ida = deArquivo(paraArquivo(est))[0];
ok(ida.id === est.id && ida.pecas.length === est.pecas.length && !ida.formato, 'arquivo .bvo: ida e volta');
ok(validarObjeto(objetoModelo()).length === 0, 'modelo de objeto novo é válido');
ok(validarObjeto({ id: 'x', nome: 'x', pecas: [{ t: 'caixa', a: ['0', '0', '0'], b: ['1', '1', 'Q'] }] }).some((e) => /Q/.test(e)), 'validação aponta a expressão com erro');

// IA (MCP): listar a biblioteca e pôr um objeto com parâmetros
const api = criarAPI({ modelo: m, geos: () => construirTudo(m) });
const lb = await api.biblioteca({ busca: 'ripado' });
ok(lb.length >= 1 && lb[0].params.length > 3, 'API: biblioteca com busca');
const cr = await api.criar_objeto({ tipo: 'BV-SOFA', p: [6, 0], params: { lugares: 4 } });
const sid = cr.criado;
ok(sid && m.el(sid)?.params?.lugares === 4 && m.tipoObjeto('BV-SOFA')?.bvo, 'API: criar_objeto carrega da biblioteca e guarda os parâmetros');

console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
