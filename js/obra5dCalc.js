// CÁLCULOS DO 4D/5D, trazidos do plugin BIMVOS para SketchUp (obra5d_calc.js, 1.55.0) sem mudar a lógica:
// cronograma por etapa × pavimento com dependências, folgas e caminho crítico; custo por elemento; meses da obra;
// previsto pelo cronograma; medição por elemento e mês (acumulado, situação); indicadores físico-financeiros e boletim.
// Funções puras (sem página, sem modelo): o painel da obra e os testes usam as mesmas.

// ---------- cronograma: uma tarefa por etapa e pavimento ----------
// resumo: [{ etapa_id, pavimento, chave, quantidade, servico }], pavimentos em ordem de cota.
function calcTarefas(resumo, pavimentos, duracoes, sequencia, precos) {
  const mapa = {};
  resumo.forEach(r => {
    const k = r.etapa_id + '|' + r.pavimento;
    mapa[k] = mapa[k] || { chave: k, etapa: r.etapa_id, pavimento: r.pavimento, custo: 0, servicos: [] };
    mapa[k].custo += custoResumo(r, precos);
    mapa[k].servicos.push(r.servico);
  });
  const etapas = [...new Set(resumo.map(r => r.etapa_id))].sort();
  const pavs = pavimentos;
  const deps = t => {
    const ie = etapas.indexOf(t.etapa), ip = pavs.indexOf(t.pavimento), d = [];
    for (let j = ie - 1; j >= 0; j--) { const k = etapas[j] + '|' + t.pavimento; if (mapa[k]) { d.push(k); break; } }
    for (let j = ip - 1; j >= 0; j--) { const k = t.etapa + '|' + pavs[j]; if (mapa[k]) { d.push(k); break; } }
    const acima = ip + 1 < pavs.length ? pavs[ip + 1] : null;
    const abaixo = ip > 0 ? pavs[ip - 1] : null;
    if (sequencia === 'edificio') {
      if (t.etapa > '03' && acima && mapa['03|' + acima]) d.push('03|' + acima);
    } else {
      if (t.etapa === '03' && abaixo && mapa['04|' + abaixo]) d.push('04|' + abaixo);
      if (t.etapa > '04' && acima && mapa['03|' + acima]) d.push('03|' + acima);
    }
    return [...new Set(d)];
  };
  const calc = (t, pilha = new Set()) => {
    if (t.fim != null) return t.fim;
    if (pilha.has(t.chave)) return 0;
    pilha.add(t.chave);
    t.deps = deps(t);
    t.ini = Math.max(0, ...t.deps.map(k => calc(mapa[k], pilha)));
    t.dias = (duracoes && duracoes[t.chave]) || 5;
    t.fim = t.ini + t.dias;
    return t.fim;
  };
  const lista = [];
  etapas.forEach(et => pavs.forEach(pv => { const t = mapa[et + '|' + pv]; if (t) { calc(t); lista.push(t); } }));
  lista.sort((x, y) => x.ini - y.ini || (x.etapa < y.etapa ? -1 : 1));
  folgas(lista);
  return lista;
}

// Folga e caminho crítico: a tarefa sem folga atrasa a obra se atrasar.
function folgas(lista) {
  const por = {}; lista.forEach(t => { por[t.chave] = t; t.sucessoras = []; });
  lista.forEach(t => (t.deps || []).forEach(k => { if (por[k]) por[k].sucessoras.push(t.chave); }));
  const prazo = Math.max(0, ...lista.map(t => t.fim));
  [...lista].sort((a, b) => b.fim - a.fim || b.ini - a.ini).forEach(t => {
    const lf = t.sucessoras.length ? Math.min(...t.sucessoras.map(k => por[k].ini_tarde)) : prazo;
    t.ini_tarde = lf - t.dias;
    t.folga = t.ini_tarde - t.ini;
    t.critica = t.folga <= 0;
  });
  return lista;
}

function custoResumo(r, precos) {
  const p = precos && precos[r.chave] != null ? precos[r.chave] : (r.preco != null ? r.preco : null);
  return p != null ? r.quantidade * p : 0;
}

// ---------- itens do modelo (uma linha por serviço de cada elemento) ----------
// it: { id, el, mat, pav, et, k (chave do preço), cod, serv, un, q, pr }
function custoItem(it, precos) {
  const p = precos && precos[it.k] != null ? precos[it.k] : (it.pr != null ? it.pr : null);
  return p != null ? it.q * p : 0;
}

function porElemento(itens, precos) {
  const out = {};
  itens.forEach(it => {
    const e = out[it.id] = out[it.id] || { id: it.id, el: it.el, pav: it.pav, custo: 0, itens: [] };
    e.custo += custoItem(it, precos);
    e.itens.push(it);
  });
  return out;
}

// ---------- datas ----------
function somaDias(inicio, n) {
  const d = new Date(inicio + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}
const mesDe = d => d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');

// Meses da obra (AAAA-MM), do início ao fim do cronograma.
function mesesDaObra(inicio, prazo) {
  const out = [];
  const ini = somaDias(inicio, 0), fim = somaDias(inicio, Math.max(prazo, 0));
  let a = ini.getUTCFullYear(), m = ini.getUTCMonth();
  while (a < fim.getUTCFullYear() || (a === fim.getUTCFullYear() && m <= fim.getUTCMonth())) {
    out.push(a + '-' + String(m + 1).padStart(2, '0'));
    m += 1; if (m > 11) { m = 0; a += 1; }
  }
  return out;
}

// Dia da obra (desde o início) no fim do mês dado (o dia seguinte ao último dia do mês).
function diaFimMes(inicio, mes) {
  const [a, m] = mes.split('-').map(Number);
  const fim = Date.UTC(a, m, 1, 12);           // 1º dia do mês seguinte
  const ini = Date.UTC(...inicio.split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v)), 12);
  return Math.max(0, Math.round((fim - ini) / 86400000));
}

// ---------- previsto (pelo cronograma) ----------
function previstoAte(lista, dia) {
  return lista.reduce((s, t) => s + t.custo * Math.max(0, Math.min(1, (dia - t.ini) / Math.max(t.dias, 1))), 0);
}

// Fração prevista de um elemento até o dia: média dos seus itens pelas tarefas (pelo custo; sem preço, pela contagem).
function previstoElemento(el, tarefasPorChave, dia, precos) {
  let peso = 0, feito = 0;
  el.itens.forEach(it => {
    const t = tarefasPorChave[it.et + '|' + it.pav];
    const w = custoItem(it, precos) || 1;
    const f = t ? Math.max(0, Math.min(1, (dia - t.ini) / Math.max(t.dias, 1))) : 1;
    peso += w; feito += w * f;
  });
  return peso ? feito / peso : 0;
}

// ---------- medição (fração executada de cada elemento, lançada por mês) ----------
// med: { registros: { id: { 'AAAA-MM': fração } } }
function acumulado(med, id, mes) {
  const r = (med && med.registros && med.registros[id]) || {};
  return Math.min(1, Object.keys(r).filter(m => m <= mes).reduce((s, m) => s + (r[m] || 0), 0));
}
function noMes(med, id, mes) {
  const r = (med && med.registros && med.registros[id]) || {};
  return r[mes] || 0;
}
// a_executar · parcial · medido_mes · medido_antes
function situacao(med, id, mes) {
  const ac = acumulado(med, id, mes), mm = noMes(med, id, mes);
  if (ac <= 1e-9) return 'a_executar';
  if (mm > 1e-9) return ac >= 1 - 1e-9 ? 'medido_mes' : 'parcial';
  return ac >= 1 - 1e-9 ? 'medido_antes' : 'parcial';
}

function indicadores(itens, precos, med, mes, lista, inicio) {
  const els = porElemento(itens, precos);
  const contrato = Object.values(els).reduce((s, e) => s + e.custo, 0);
  let medidoMes = 0, acum = 0;
  Object.values(els).forEach(e => { medidoMes += e.custo * noMes(med, e.id, mes); acum += e.custo * acumulado(med, e.id, mes); });
  const previsto = previstoAte(lista, diaFimMes(inicio, mes));
  return { contrato, medidoMes, acumulado: acum, previsto, desvio: acum - previsto, saldo: contrato - acum,
           fisico: contrato ? acum / contrato : 0, fisicoPrevisto: contrato ? previsto / contrato : 0 };
}

// Boletim de medição do mês: uma linha por serviço (código, serviço, unidade).
function boletim(itens, precos, med, mes, meses) {
  const ant = meses.filter(m => m < mes).pop() || null;
  const linhas = {};
  itens.forEach(it => {
    const k = [it.cod, it.serv, it.un].join('|');
    const p = precos && precos[it.k] != null ? precos[it.k] : (it.pr != null ? it.pr : null);
    const l = linhas[k] = linhas[k] || { cod: it.cod, serv: it.serv, un: it.un, et: it.et, preco: p, q: 0, qAnt: 0, qMes: 0 };
    l.q += it.q;
    l.qAnt += it.q * (ant ? acumulado(med, it.id, ant) : 0);
    l.qMes += it.q * noMes(med, it.id, mes);
  });
  return Object.values(linhas).map(l => {
    const p = l.preco || 0;
    const qAc = l.qAnt + l.qMes;
    return Object.assign(l, { qAc, vContrato: l.q * p, vAnt: l.qAnt * p, vMes: l.qMes * p, vAc: qAc * p, pct: l.q ? qAc / l.q : 0 });
  }).sort((a, b) => (a.et + a.serv).localeCompare(b.et + b.serv));
}

export { calcTarefas, folgas, custoResumo, custoItem, porElemento, somaDias, mesDe, mesesDaObra, diaFimMes,
  previstoAte, previstoElemento, acumulado, noMes, situacao, indicadores, boletim };
