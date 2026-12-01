// 0.17: Orçamento e planejamento (4D/5D) trazido do plugin: medição pelo modelo, serviços por material, critérios,
// reforma, resumo e preços, cronograma com caminho crítico, medição mensal, indicadores, boletim e Prévia pelo CUB
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { casaExemplo } from '../js/exemplo.js';
import { estadoObra, linhasDoModelo, configObra, resumoDe, itensDe, calcPrevia, previaPadrao, medir, desconto, areaConstruida, csv, CUB_PR } from '../js/obra.js';
import * as O from '../js/obra5dCalc.js';
import { criarAPI } from '../js/api.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;
const soma = (ls, f) => ls.filter(f).reduce((s, l) => s + l.quantidade, 0);

// ---------- medição pelo modelo ----------
const m = new Modelo(novoDocumento()); let w1, w2, w3, w4, lj;
m.operar('casa', (d) => {
  w1 = m.criarParede(d, [0, 0], [10, 0], { type: 'ALV-14' }); w2 = m.criarParede(d, [10, 0], [10, 8], { type: 'ALV-14' }); w3 = m.criarParede(d, [10, 8], [0, 8], { type: 'ALV-14' }); w4 = m.criarParede(d, [0, 8], [0, 0], { type: 'ALV-14' });
  m.criarAbertura(d, w1, 'P-80', 2); m.criarAbertura(d, w1, 'J-120', 6); m.criarAbertura(d, w3, 'J-200', 5);
  lj = m.criarLaje(d, [[0, 0], [10, 0], [10, 8], [0, 8]], { level: d.levels[1]?.id || d.levels[0].id });
});
let g = construirTudo(m), L = linhasDoModelo(m, g);
const H = m.alturaParede(m.el(w1)), vaos = 0.8 * 2.1 + 1.2 * 1.2 + 2.0 * 1.2, bruta = 36 * H;
const alv = soma(L, (l) => /Alvenaria/.test(l.servico));
ok(perto(alv, bruta - vaos, 0.01), `alvenaria pelo núcleo da parede: 36 m × ${H} m − vãos = ${alv.toFixed(2)} m²`);
ok(perto(soma(L, (l) => l.servico === 'Chapisco'), 2 * (bruta - vaos), 0.02) && L.filter((l) => l.servico === 'Chapisco').every((l) => l.funcao === 'Revestimento'), 'chapisco e reboco nas duas camadas de revestimento');
ok(L.filter((l) => l.unidade === 'un' && l.etapa === '09').length === 3, 'esquadrias: uma linha por unidade, etapa 09');
ok(perto(soma(L, (l) => /Concreto estrutural/.test(l.servico)), 80 * 0.12, 1e-6) && perto(soma(L, (l) => /Armação/.test(l.servico)), 80 * 0.12 * 80, 1e-6), 'laje: concreto 9,6 m³ e armação 80 kg/m³');
// critérios
m.operar('c', (d) => { d.obra = { criterios: { vaos_nucleo: 'acima_2', vergas: true } }; });
L = linhasDoModelo(m, g);
ok(perto(soma(L, (l) => /Alvenaria/.test(l.servico)), bruta - desconto([0.8 * 2.1, 1.44, 2.4], 'acima_2'), 0.01), 'critério "só vãos maiores que 2 m²" na alvenaria (porta de 1,68 m² não desconta)');
const vg = L.filter((l) => /Verga/.test(l.servico)), cvg = L.filter((l) => /Contraverga/.test(l.servico));
ok(vg.length === 3 && cvg.length === 2 && perto(vg.reduce((s, l) => s + l.quantidade, 0), 0.8 + 1.2 + 2.0 + 6 * 0.3, 1e-6), 'vergas em todos os vãos e contravergas nas janelas, com 30 cm de transpasse');
ok(desconto([1.5, 3], 'excedente_2') === 1 && desconto([1.5, 3], 'nenhum') === 0, 'critério "o que passa de 2 m²"');
// reforma
m.operar('r', (d) => { d.obra = {}; d.elements[w2].reforma = 'existente'; d.elements[w4].reforma = 'demolir'; });
g = construirTudo(m); L = linhasDoModelo(m, g);
ok(!L.some((l) => l.id === w2) && L.some((l) => l.id === w4 && l.servico === 'Demolição de alvenaria') && L.some((l) => l.id === w4 && /entulho/.test(l.servico)), 'reforma: existente fora do custo; a demolir vira demolição + entulho (× 1,3)');
m.operar('r2', (d) => { delete d.elements[w2].reforma; delete d.elements[w4].reforma; });
g = construirTudo(m);

// ---------- resumo, preços, cronograma ----------
let E = estadoObra(m, g);
ok(E.resumo.every((r) => r.chave === [r.codigo, r.servico, r.unidade].join('|')) && E.resumo.length < E.linhas.length, `resumo por pavimento, etapa e serviço (${E.linhas.length} linhas → ${E.resumo.length})`);
const precos = {}; for (const r of E.resumo) precos[r.chave] = r.unidade === 'un' ? 900 : r.unidade === 'kg' ? 9 : r.unidade === 'm³' ? 650 : 60;
m.operar('p', (d) => { d.obra = { precos, plano: { inicio: '2027-02-01', sequencia: 'casa', duracoes: {} } }; });
E = estadoObra(m, g);
const ts = O.calcTarefas(E.resumo, E.pavimentos, E.cfg.plano.duracoes, E.cfg.plano.sequencia, E.cfg.precos);
const total = E.resumo.reduce((s, r) => s + r.quantidade * precos[r.chave], 0);
ok(perto(ts.reduce((s, t) => s + t.custo, 0), total, 1e-6) && ts.every((t) => t.dias === 5), 'cronograma: o custo das tarefas fecha com o orçamento; 5 dias por padrão');
const t04 = ts.find((t) => t.etapa === '04'), t03 = ts.find((t) => t.etapa === '03');
ok(E.pavimentos.length === 1 || (t03 && t04 && t03.ini >= t04.fim), 'sequência "casa": a laje de cima espera a alvenaria de baixo');
ok(ts.some((t) => t.critica) && ts.every((t) => t.folga >= 0), 'folgas e caminho crítico');
// medição
const med = { registros: {} }, mes1 = '2027-02', mes2 = '2027-03';
medir(med, [w1], mes1, 50); medir(med, [w1], mes2, 100);
ok(perto(med.registros[w1][mes1], 0.5) && perto(med.registros[w1][mes2], 0.5) && O.situacao(med, w1, mes2) === 'medido_mes' && O.situacao(med, w1, mes1) === 'parcial' && O.situacao(med, w2, mes1) === 'a_executar', 'medição: 50% em fev e 100% em mar (o mês recebe a diferença)');
medir(med, [w1], mes2, 50); ok(!med.registros[w1][mes2], 'tirar do mês: volta ao acumulado anterior');
const I = O.indicadores(E.itens, precos, { registros: { [w1]: { [mes1]: 1 } } }, mes1, ts, '2027-02-01'), cw1 = O.porElemento(E.itens, precos)[w1].custo;
ok(perto(I.contrato, total, 1e-6) && perto(I.acumulado, cw1, 1e-6) && perto(I.saldo, total - cw1, 1e-6), 'indicadores: contrato, medido acumulado e saldo');
const bol = O.boletim(E.itens, precos, { registros: { [w1]: { [mes1]: 1 } } }, mes1, O.mesesDaObra('2027-02-01', 30));
ok(bol.length > 3 && perto(bol.reduce((s, l) => s + l.vMes, 0), cw1, 1e-6), 'boletim de medição: o valor do mês é o do elemento medido');
ok(/^﻿Serviço;Qtd/.test(csv([['serv', 'Serviço'], ['q', 'Qtd']], [{ serv: 'A;B', q: 1.5 }])) && csv([['q', 'Q']], [{ q: 1.5 }]).includes('1,5'), 'CSV para o Excel (; e vírgula decimal)');

// ---------- prévia pelo CUB ----------
const P = previaPadrao(); P.area_manual = 160; P.extras.find((x) => x.id === 'marcenaria').qtd = 8;
const pv = calcPrevia(P, [], {}, 0), cub = 160 * CUB_PR.valores['R-1'].N;
ok(perto(pv.cubTotal, 538433.6, 0.01) && perto(pv.fora, cub * 0.08 + 8 * 3500, 0.01) && perto(pv.total, (cub + cub * 0.08 + 28000) * 1.1, 0.01), `prévia: 160 m² × R$ 3.365,21 (R-1 normal) + fundações 8% + 8 m de marcenaria + 10% = R$ ${Math.round(pv.total).toLocaleString('pt-BR')}`);
const P2 = previaPadrao(); P2.etapas['04'].usar = 'modelo';
const pv2 = calcPrevia(P2, E.resumo, precos, 80), m04 = E.resumo.filter((r) => r.etapa_id === '04').reduce((s, r) => s + r.quantidade * precos[r.chave], 0);
ok(perto(pv2.medido, m04, 1e-6) && perto(pv2.estimado, 80 * P2.cub * 0.89, 0.01), 'vedações pelo modelo, o resto pelo CUB');
ok(areaConstruida(m, g).total > 0, `área construída pelas lajes: ${areaConstruida(m, g).total} m²`);
ok(configObra({}).plano.sequencia === 'casa' && configObra({ obra: { previa: { projeto: 'R-8', etapas: {}, extras: [] } } }).previa.extras.length === 8, 'configuração salva completada com o que as versões novas trazem');

// ---------- a IA lê e preenche o orçamento ----------
const api = criarAPI({ modelo: m, geos: () => construirTudo(m) });
const o1 = await api.orcamento({});
ok(o1.servicos.length === E.resumo.length && perto(o1.medido_no_modelo, total, 0.01) && o1.prazo_dias > 0 && o1.previa.total > 0, 'API orcamento: serviços, medido, prévia e prazo');
const r1 = await api.definir_precos({ precos: [{ servico: 'Chapisco', unidade: 'm²', preco: 12.5 }, { servico: 'Não existe', unidade: 'm²', preco: 1 }] });
ok(r1.definidos === 1 && r1.nao_encontrados.length === 1 && Object.values(m.doc.obra.precos).includes(12.5), 'API definir_precos');
const c1 = await api.cronograma({ duracoes: { [ts[0].chave]: 12 } });
ok(c1.tarefas.find((t) => t.chave === ts[0].chave).dias === 12 && c1.prazo_dias > O.calcTarefas(E.resumo, E.pavimentos, {}, 'casa', precos).reduce((a, t) => Math.max(a, t.fim), 0), 'API cronograma: muda a duração e o prazo cresce');

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
