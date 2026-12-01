// PAINEL DA OBRA · ORÇAMENTO E PLANEJAMENTO (4D/5D), trazido do plugin BIMVOS para SketchUp (painel_obra.html, 1.55)
// com a mesma lógica: Painel, Modelo 4D/5D, Prévia da obra, Orçamento, Planejamento e Serviços por material.
// A diferença do Studio: o 3D é o próprio modelo — a seleção é a do Studio, as cores da medição e a simulação 4D
// aparecem na vista principal, ao lado do painel.
import { estadoObra, calcPrevia, medir, csv, ETAPAS, BASES, UNIDADES, SITUACOES, RGB_ETAPA, CUB_PR, PROJETOS, FORA_DO_CUB, ETAPAS_CUB, CRITERIOS_VAO, SERVICOS_PADRAO } from '../obra.js';
import * as Obra5D from '../obra5dCalc.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v, c = 2) => (v == null || isNaN(v) ? '—' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }));
const brl = (v) => 'R$ ' + num(v, 0), brl2 = (v) => 'R$ ' + num(v, 2);
const curto = (v) => (v >= 1e6 ? 'R$ ' + num(v / 1e6, 1) + ' mi' : v >= 1e3 ? 'R$ ' + num(v / 1e3, 0) + ' mil' : brl(v));
const lerNum = (t) => { const s = String(t ?? '').trim().replace(/\s|R\$/g, ''); if (!s) return null; const v = parseFloat(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); return isFinite(v) ? v : null; };
const pct = (v) => num(v * 100, 1) + '%';
const nomeMes = (m) => { const [a, mm] = m.split('-'); return ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+mm - 1] + '/' + a.slice(2); };
const COR_SIT = { a_executar: [206, 208, 199], parcial: [237, 161, 0], medido_mes: [235, 104, 52], medido_antes: [0, 131, 0] };
const COR_PXE = { em_dia: [0, 131, 0], atrasado: [227, 73, 72], adiantado: [42, 120, 214], futuro: [214, 216, 207], sem: [226, 227, 221] };
const COR_MOD = '#2a78d6', COR_CUB = '#9fb3c8', COR_EXT = '#eb6834', COR_RES = '#c9c9bf';
const rgbCss = (c) => `rgb(${c.join(',')})`, corEtapa = (id) => rgbCss(RGB_ETAPA[id] || [154, 154, 146]);
const nomeEtapa = (id) => (ETAPAS.find((e) => e.id === id) ? `${id} ${ETAPAS.find((e) => e.id === id).nome}` : id);

export function abrirPainelObra(app, aba = 'painel') {
  let raiz = $('#painelObra');
  if (raiz) { raiz.remove(); fechar(app); return; }
  const m = app.modelo;
  raiz = document.createElement('section'); raiz.id = 'painelObra'; raiz.className = 'painel-obra';
  raiz.innerHTML = `<header><div class="po-marca">BIMVOS<span>.</span></div><div class="po-sub">Orçamento e planejamento · <b id="poModelo"></b></div><span class="po-esp"></span>
      <button class="botao pequeno" id="poCsv" title="Quadros detalhado e resumo (CSV, abre no Excel)">Exportar para Excel</button><button class="botao pequeno" id="poPrint">Imprimir / PDF</button><button class="botao pequeno" id="poLargo" title="Painel mais largo ou mais estreito">⇔</button><button class="po-x" id="poFechar" title="Fechar">×</button></header>
    <nav class="po-abas">${[['painel', 'Painel'], ['modelo', 'Modelo 4D/5D'], ['previa', 'Prévia da obra'], ['orcamento', 'Orçamento'], ['planejamento', 'Planejamento'], ['servicos', 'Serviços por material']].map(([k, n]) => `<button data-aba="${k}">${n}</button>`).join('')}</nav>
    <main id="poCorpo"></main><div class="po-aviso" id="poAviso"></div><div class="po-dica" id="poDica"></div>`;
  document.body.appendChild(raiz);
  const S = { aba, mes: null, corModo: 'situacao', filtroPav: '', simDia: null, matSel: null, rascunho: null, sinal: '', play: null };
  app.obraUI = S;
  const aviso = (t, erro) => { const a = $('#poAviso'); a.textContent = t; a.className = 'po-aviso mostra' + (erro ? ' erro' : ''); clearTimeout(aviso.t); aviso.t = setTimeout(() => { a.className = 'po-aviso'; }, erro ? 6000 : 3500); };
  const gravar = (nome, fn) => m.operar(`Obra · ${nome}`, (d) => { d.obra ||= {}; fn(d.obra, d); });
  let E = null;
  const estado = () => { E = estadoObra(m, app.geos); E.nome = m.doc.project?.name || 'Projeto'; return E; };
  const precos = () => E.cfg.precos, plano = () => E.cfg.plano;
  const tarefas = () => Obra5D.calcTarefas(E.resumo, E.pavimentos, plano().duracoes, plano().sequencia, precos());
  const data = (off) => Obra5D.somaDias(plano().inicio, off);
  const fmtData = (d) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCFullYear()).slice(2)}`;
  const custoLinha = (r) => (precos()[r.chave] != null ? r.quantidade * precos()[r.chave] : 0);
  const SEL = () => app.selecao;

  // ---------- gráficos (os do plugin) ----------
  const barrasH = (alvo, itens) => {
    if (!itens.length || itens.every((i) => !i.v)) { alvo.innerHTML = '<div class="po-vazio">Preencha preços na aba Orçamento para ver os custos.</div>'; return; }
    const W = 520, rotW = 150, valW = 80, h = 24, gap = 8, H = itens.length * (h + gap), max = Math.max(...itens.map((i) => i.v)) || 1, area = W - rotW - valW;
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%">`;
    itens.forEach((it, i) => { const y = i * (h + gap), w = Math.max(2, (it.v / max) * area), r = Math.min(4, w / 2);
      s += `<text class="po-rot" x="0" y="${y + h / 2 + 4}">${esc(it.rot)}</text><rect x="${rotW}" y="${y - 2}" width="${area + valW}" height="${h + 4}" fill="transparent" data-dica="<b>${esc(it.rot)}</b><br>${brl2(it.v)}${it.extra ? '<br>' + it.extra : ''}"/>`;
      s += `<path d="M${rotW},${y + 3} h${w - r} a${r},${r} 0 0 1 ${r},${r} v${h - 6 - 2 * r} a${r},${r} 0 0 1 ${-r},${r} h${-(w - r)} z" fill="${it.cor}" pointer-events="none"/><text class="po-val" x="${rotW + w + 6}" y="${y + h / 2 + 4}" pointer-events="none">${it.v ? curto(it.v) : 'sem preço'}</text>`; });
    alvo.innerHTML = s + '</svg>';
  };
  const curva = (alvo, lista) => {
    const total = lista.reduce((a, t) => a + t.custo, 0), dias = Math.max(1, ...lista.map((t) => t.fim));
    if (!total) { alvo.innerHTML = '<div class="po-vazio">Preencha preços na aba Orçamento para ver a curva de desembolso.</div>'; return; }
    const acum = [0]; for (let d = 1; d <= dias; d++) { let v = 0; lista.forEach((t) => { if (d > t.ini && d <= t.fim) v += t.custo / t.dias; }); acum.push(acum[d - 1] + v); }
    const W = 1080, H = 240, mg = { l: 70, r: 20, t: 12, b: 28 }, x = (d) => mg.l + (d / dias) * (W - mg.l - mg.r), y = (v) => H - mg.b - (v / total) * (H - mg.t - mg.b);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%">`;
    [0, 0.25, 0.5, 0.75, 1].forEach((f) => { s += `<line x1="${mg.l}" x2="${W - mg.r}" y1="${y(total * f)}" y2="${y(total * f)}" class="po-grade"/><text class="po-eixo" x="${mg.l - 8}" y="${y(total * f) + 4}" text-anchor="end">${curto(total * f)}</text>`; });
    const passo = dias > 120 ? 30 : dias > 50 ? 14 : 7;
    for (let d = 0; d <= dias; d += passo) s += `<text class="po-eixo" x="${x(d)}" y="${H - 8}" text-anchor="middle">${fmtData(data(d))}</text>`;
    s += `<polyline fill="none" stroke="#2a78d6" stroke-width="2" points="${acum.map((v, d) => x(d) + ',' + y(v)).join(' ')}"/>`;
    acum.forEach((v, d) => { if (d % Math.max(1, Math.round(dias / 60)) === 0) s += `<rect x="${x(d) - 6}" y="${mg.t}" width="12" height="${H - mg.t - mg.b}" fill="transparent" data-dica="<b>Dia ${d} · ${fmtData(data(d))}</b><br>Acumulado: ${brl(v)} (${num((v / total) * 100, 0)}%)"/>`; });
    alvo.innerHTML = s + '</svg>';
  };

  // ---------- abas ----------
  const ABAS = {
    painel() {
      const lista = tarefas(), total = E.resumo.reduce((a, r) => a + custoLinha(r), 0), prazo = Math.max(0, ...lista.map((t) => t.fim));
      const chaves = [...new Set(E.resumo.map((r) => r.chave))], semPreco = chaves.filter((k) => precos()[k] == null).length, semCodigo = [...new Set(E.resumo.filter((r) => !r.codigo).map((r) => r.chave))].length;
      const pv = calcPrevia(E.cfg.previa, E.resumo, precos(), E.area.total);
      const k = (rot, val, det, att) => `<div class="po-cartao po-kpi"><div class="rot">${rot}</div><div class="val${att ? ' atencao' : ''}">${val}</div><div class="det">${det}</div></div>`;
      const porEtapa = {}, porPav = {};
      E.resumo.forEach((r) => { porEtapa[r.etapa_id] = (porEtapa[r.etapa_id] || 0) + custoLinha(r); porPav[r.pavimento] = (porPav[r.pavimento] || 0) + custoLinha(r); });
      return `<div class="po-kpis">${k('Prévia da obra', brl(pv.total), pv.area ? brl(pv.total / pv.area) + '/m² · ' + num(pv.area, 0) + ' m²' : 'informe a área construída')}
        ${k('Medido no modelo', brl(total), (semPreco ? 'parcial: faltam preços · ' : '') + E.elementos + ' elementos')}${k('Prazo', prazo + ' dias', 'término ' + fmtData(data(prazo)))}
        ${k('Sem preço', semPreco, semPreco ? 'preencher na aba Orçamento' : 'tudo preenchido', semPreco > 0)}${k('Sem código', semCodigo, semCodigo ? 'preencher em Serviços por material' : 'tudo preenchido', semCodigo > 0)}</div>
        <div class="po-grade2"><div class="po-cartao"><h3>Custo por etapa da obra</h3><p class="po-nota">Soma de todos os pavimentos</p><div id="gEtapas"></div></div><div class="po-cartao"><h3>Custo por pavimento</h3><p class="po-nota">Todas as etapas</p><div id="gPavs"></div></div></div>
        <div class="po-cartao"><h3>Curva de desembolso</h3><p class="po-nota">Custo acumulado no tempo, pelo cronograma da aba Planejamento</p><div id="gCurva"></div></div>
        <div class="po-cartao"><h3>Quadro de áreas</h3><p class="po-nota">Ambientes do modelo</p>${quadroAreas()}</div>`;
      function quadroAreas() {
        const q = E.quadro_areas; if (!q.length) return '<div class="po-vazio">Nenhum ambiente ainda. Use a ferramenta Ambiente e clique dentro dos cômodos.</div>';
        let h = '<table><thead><tr><th>Ambiente</th><th>Piso</th><th class="num">Pé-direito</th><th class="num">Perímetro</th><th class="num">Área</th></tr></thead><tbody>', pav = null, sub = 0, tot = 0;
        const fecha = () => { if (pav !== null) h += `<tr class="sub"><td colspan="4" class="num">Subtotal ${esc(pav)}</td><td class="num">${num(sub)} m²</td></tr>`; };
        q.forEach((a) => { if (a.pavimento !== pav) { fecha(); pav = a.pavimento; sub = 0; h += `<tr class="grupo"><td colspan="5">${esc(pav)}</td></tr>`; } sub += a.area; tot += a.area; h += `<tr><td>${esc(a.nome)}</td><td>${esc(a.piso || '—')}</td><td class="num">${num(a.pe_direito)} m</td><td class="num">${num(a.perimetro)} m</td><td class="num">${num(a.area)} m²</td></tr>`; });
        fecha(); return h + `</tbody><tfoot><tr><td colspan="4">Área útil total</td><td class="num">${num(tot)} m²</td></tr></tfoot></table>`;
      }
    },
    depoisPainel() {
      const total = E.resumo.reduce((a, r) => a + custoLinha(r), 0), porEtapa = {}, porPav = {};
      E.resumo.forEach((r) => { porEtapa[r.etapa_id] = (porEtapa[r.etapa_id] || 0) + custoLinha(r); porPav[r.pavimento] = (porPav[r.pavimento] || 0) + custoLinha(r); });
      barrasH($('#gEtapas'), Object.keys(porEtapa).sort().map((id) => ({ rot: nomeEtapa(id), v: porEtapa[id], cor: corEtapa(id), extra: total ? num((porEtapa[id] / total) * 100, 1) + '% do total' : '' })));
      barrasH($('#gPavs'), E.pavimentos.map((p) => ({ rot: p, v: porPav[p] || 0, cor: '#313329', extra: total ? num(((porPav[p] || 0) / total) * 100, 1) + '% do total' : '' })));
      curva($('#gCurva'), tarefas());
    },

    modelo() {
      const C = contexto5d(), mes = S.mes, I = Obra5D.indicadores(E.itens, precos(), C.med, mes, C.lista, plano().inicio);
      const k = (rot, val, det, cls) => `<div class="po-cartao po-kpi"><div class="rot">${rot}</div><div class="val${cls ? ' ' + cls : ''}">${val}</div><div class="det">${det}</div></div>`;
      return `<div class="po-kpis k6">${k('Contrato (modelo)', brl(I.contrato), Object.keys(C.els).length + ' elementos com serviço')}${k('Previsto até ' + nomeMes(mes), brl(I.previsto), pct(I.fisicoPrevisto) + ' pelo cronograma')}
        ${k('Medido em ' + nomeMes(mes), brl(I.medidoMes), 'lançado neste mês')}${k('Medido acumulado', brl(I.acumulado), pct(I.fisico) + ' físico-financeiro')}
        ${k('Desvio (medido − previsto)', (I.desvio >= 0 ? '+' : '−') + brl(Math.abs(I.desvio)), I.desvio < -0.5 ? 'obra atrasada' : I.desvio > 0.5 ? 'adiantada' : 'em dia', I.desvio < -0.5 ? 'negativo' : '')}${k('Saldo a medir', brl(I.saldo), pct(1 - I.fisico) + ' do contrato')}</div>
        <div class="po-ferr"><label>Mês da medição <select id="mMes">${C.meses.map((x) => `<option value="${x}"${x === mes ? ' selected' : ''}>${nomeMes(x)}</option>`).join('')}</select></label>
          <label>Cores no modelo <select id="mCor">${[['situacao', 'Situação da medição'], ['pxe', 'Previsto × executado'], ['etapa', 'Etapa da obra'], ['material', 'Materiais do modelo']].map(([v, n]) => `<option value="${v}"${v === S.corModo ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Mostrar <select id="mFiltro"><option value="">Todos os pavimentos</option>${E.pavimentos.map((p) => `<option${p === S.filtroPav ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></label><span class="po-esp"></span><button class="botao pequeno primario" id="mBoletim">Boletim de medição</button></div>
        <div class="po-legenda" id="mLeg"></div>
        <div class="po-cartao" id="mLado"></div>
        <div class="po-cartao"><h3>Curva S · previsto × medido</h3><p class="po-nota">Previsto pelo cronograma da aba Planejamento; medido pelo que foi lançado em cada elemento do modelo.</p><div id="gCurvaS"></div></div>`;
    },
    depoisModelo() {
      const C = contexto5d();
      $('#mMes').onchange = (ev) => { S.mes = ev.target.value; gravar('Mês da medição', (o) => { (o.medicao ||= { registros: {} }).mes = S.mes; }); };
      $('#mCor').onchange = (ev) => { S.corModo = ev.target.value; mostrar(); };
      $('#mFiltro').onchange = (ev) => { S.filtroPav = ev.target.value; mostrar(); };
      $('#mBoletim').onclick = boletim;
      aplicarCores5d(C); lado5d(C); curvaS($('#gCurvaS'), C);
    },

    previa() {
      const P = E.cfg.previa, vals = CUB_PR.valores[P.projeto] || {}, c = calcPrevia(P, E.resumo, precos(), E.area.total);
      const por = Object.entries(E.area.por_pavimento).map(([k, v]) => `${k} ${num(v)} m²`).join(' · '), util = E.quadro_areas.reduce((s, a) => s + a.area, 0);
      const partes = [['Medido no modelo', c.medido, COR_MOD], ['Estimado pelo CUB', c.estimado, COR_CUB], ['Fora do CUB', c.fora, COR_EXT], ['Reserva', c.reserva, COR_RES]];
      let et = '<thead><tr><th>Etapa</th><th class="num">% do CUB</th><th>Referência</th><th class="num">Estimativa CUB</th><th class="num">Medido no modelo</th><th>Usar</th><th class="num">Adotado</th></tr></thead><tbody>';
      c.etapas.forEach((e) => { const cob = e.est ? e.mod / e.est : 0;
        et += `<tr><td><span class="po-marc" style="background:${corEtapa(e.id)}"></span>${esc(nomeEtapa(e.id))}</td><td class="num">${e.noCub ? '—' : `<input class="po-num" data-pct="${e.id}" value="${num(e.pct, 1)}">`}</td>
          <td class="ref">${e.noCub ? 'fora do CUB, medido no modelo' : esc(ETAPAS_CUB[e.id]?.[1] || '')}</td><td class="num">${e.noCub ? '—' : brl(e.est)}</td><td class="num">${e.mod ? brl(e.mod) : '<span class="ref">não modelado</span>'}</td>
          <td>${e.noCub ? 'Modelo' : `<select data-usar="${e.id}"><option value="cub"${e.usar === 'cub' ? ' selected' : ''}>CUB</option><option value="modelo"${e.usar === 'modelo' ? ' selected' : ''}>Modelo</option></select>`}${e.usar === 'modelo' && e.est && cob < 0.6 ? `<div class="po-alerta">o modelo cobre ${num(cob * 100, 0)}% da estimativa</div>` : ''}</td><td class="num"><b>${brl(e.adot)}</b></td></tr>`; });
      const somaOk = Math.abs(c.somaPct - 100) < 0.05;
      et += `</tbody><tfoot><tr><td>Total das etapas</td><td class="num${somaOk ? '' : ' po-alerta'}">${num(c.somaPct, 1)}%</td><td colspan="4">${somaOk ? '' : '<span class="po-alerta">a soma dos percentuais deveria ser 100%</span>'}</td><td class="num">${brl(c.medido + c.estimado)}</td></tr></tfoot>`;
      const modos = { pct_cub: '% do CUB', m2: 'R$/m²', un: 'quantidade × preço', verba: 'verba (R$)' };
      let x = '<thead><tr><th></th><th>Item</th><th>Cálculo</th><th class="num">Valores</th><th>Referência</th><th class="num">Total</th></tr></thead><tbody>';
      c.extras.forEach((e, i) => { const ent = e.modo === 'un' ? `<input class="po-num" data-x="${i}" data-k="qtd" value="${num(e.qtd || 0, 1)}"> ${esc(e.unidade || 'un')} × R$ <input class="po-num" data-x="${i}" data-k="valor" value="${num(e.valor)}">` : `<input class="po-num" data-x="${i}" data-k="valor" value="${num(e.valor, e.modo === 'pct_cub' ? 1 : 2)}"> ${e.modo === 'pct_cub' ? '%' : e.modo === 'm2' ? 'R$/m²' : 'R$'}`;
        x += `<tr class="${e.ativo ? '' : 'inativo'}"><td><input type="checkbox" data-ativo="${i}"${e.ativo ? ' checked' : ''}></td><td>${esc(e.nome)}</td><td><select data-modo="${i}">${Object.entries(modos).map(([kk, n]) => `<option value="${kk}"${kk === e.modo ? ' selected' : ''}>${n}</option>`).join('')}</select></td><td class="num" style="white-space:nowrap">${ent}</td><td class="ref">${esc(e.ref || '')}</td><td class="num">${e.ativo ? brl(e.total) : '—'}</td></tr>`; });
      x += `</tbody><tfoot><tr><td colspan="5">Total fora do CUB</td><td class="num">${brl(c.fora)}</td></tr><tr><td colspan="5">Reserva para imprevistos (${num(P.contingencia, 0)}%)</td><td class="num">${brl(c.reserva)}</td></tr></tfoot>`;
      return `<div class="po-grade2"><div class="po-cartao"><h3>Base de custo · CUB/m²</h3><p class="po-nota">${P.cub_manual ? 'CUB informado pelo escritório. Escolha o projeto-padrão de novo para voltar à tabela.' : `Tabela ${CUB_PR.fonte} · ${CUB_PR.mes} · NBR 12.721. Para outro estado ou mês, digite o CUB.`}</p>
          <div class="po-campos"><label>Projeto-padrão<select id="pvProj">${Object.entries(PROJETOS).map(([kk, n]) => `<option value="${kk}"${kk === P.projeto ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          <label>Padrão<select id="pvPad">${Object.keys(vals).map((kk) => `<option value="${kk}"${kk === P.padrao ? ' selected' : ''}>${{ B: 'Baixo', N: 'Normal', A: 'Alto' }[kk]}</option>`).join('')}</select></label>
          <label>CUB (R$/m²)<input id="pvCub" class="po-num" value="${num(P.cub)}"></label><label>Área construída (m²)<input id="pvArea" class="po-num" placeholder="medida do modelo" value="${P.area_manual != null ? num(P.area_manual) : ''}"></label></div>
          <p class="po-nota">Medida pelas lajes do modelo: <b>${num(E.area.total)} m²</b>${por ? ' (' + esc(por) + ')' : ''}${util ? `<br>Área útil dos ambientes: ${num(util)} m²` : ''}${E.area.aviso ? `<br><span class="po-alerta">${esc(E.area.aviso)}</span>` : ''}${P.area_manual != null ? '<br>Usando a área digitada. Apague o campo para voltar à medida do modelo.' : ''}</p>
          <p class="po-nota">O CUB não inclui: ${FORA_DO_CUB}.</p></div>
        <div class="po-cartao po-resultado"><h3>Prévia da obra</h3><div class="po-total">${brl(c.total)}</div><div class="po-nota">${c.area ? brl(c.total / c.area) + ' por m² · ' : ''}${num(c.area)} m² · CUB puro: ${brl(c.cubTotal)}</div>
          <div class="po-barra">${partes.filter((p) => p[1] > 0).map(([n, v, cor]) => `<div style="flex:${v};background:${cor}" data-dica="<b>${n}</b><br>${brl(v)} · ${num((v / c.total) * 100, 1)}%"></div>`).join('')}</div>
          <div class="po-legenda">${partes.map(([n, v, cor]) => `<span><i style="background:${cor}"></i>${n}: ${brl(v)} (${c.total ? num((v / c.total) * 100, 0) : 0}%)</span>`).join('')}</div></div></div>
        <div class="po-cartao"><h3>Etapas da obra (parte coberta pelo CUB)</h3><p class="po-nota">Em cada etapa, use a estimativa do CUB ou o custo medido no modelo. Use o modelo só quando a etapa estiver completa nele.</p><table id="pvEtapas">${et}</table></div>
        <div class="po-cartao"><h3>Fora do CUB</h3><p class="po-nota">Itens que o CUB não inclui e que entram na prévia para o cliente. Marque os que valem para este projeto.</p><table>${x}</table>
          <div class="po-ferr"><label>Reserva para imprevistos <input id="pvCont" class="po-num" style="width:60px" value="${num(P.contingencia, 0)}"> %</label><span class="po-nota">Referência: 10 a 20% sobre o total estimado.</span></div></div>
        <p class="po-nota">Estimativa para decisão de projeto. Não substitui o orçamento executivo da obra.</p>`;
    },
    depoisPrevia() {
      const mudaP = (nome, fn) => gravar(`Prévia · ${nome}`, (o) => { o.previa = JSON.parse(JSON.stringify(E.cfg.previa)); fn(o.previa); });
      $('#pvProj').onchange = (ev) => mudaP('Projeto-padrão', (P) => { P.projeto = ev.target.value; const v = CUB_PR.valores[P.projeto]; if (!v[P.padrao]) P.padrao = v.N ? 'N' : Object.keys(v)[0]; P.cub = v[P.padrao]; P.cub_manual = false; });
      $('#pvPad').onchange = (ev) => mudaP('Padrão', (P) => { P.padrao = ev.target.value; P.cub = CUB_PR.valores[P.projeto][P.padrao]; P.cub_manual = false; });
      $('#pvCub').onchange = (ev) => { const v = lerNum(ev.target.value); if (!(v > 0)) return aviso('CUB inválido: use um valor em R$/m², como 3.365,21.', true); mudaP('CUB', (P) => { P.cub = v; P.cub_manual = true; }); };
      $('#pvArea').onchange = (ev) => { const t = ev.target.value.trim(), v = lerNum(t); if (t && !(v > 0)) return aviso('Área inválida.', true); mudaP('Área', (P) => { P.area_manual = t ? v : null; }); };
      $('#pvCont').onchange = (ev) => { const v = lerNum(ev.target.value); if (v == null || v < 0) return aviso('Percentual inválido.', true); mudaP('Reserva', (P) => { P.contingencia = v; }); };
      $$('[data-pct]').forEach((el) => (el.onchange = () => { const v = lerNum(el.value); if (v == null || v < 0) return aviso('Percentual inválido.', true); mudaP('Etapa', (P) => { P.etapas[el.dataset.pct].pct = v; }); }));
      $$('[data-usar]').forEach((el) => (el.onchange = () => mudaP('Etapa', (P) => { P.etapas[el.dataset.usar].usar = el.value; })));
      $$('[data-ativo]').forEach((el) => (el.onchange = () => mudaP('Item', (P) => { P.extras[+el.dataset.ativo].ativo = el.checked; })));
      $$('[data-modo]').forEach((el) => (el.onchange = () => mudaP('Item', (P) => { const e = P.extras[+el.dataset.modo]; e.modo = el.value; if (e.modo === 'un' && e.qtd == null) e.qtd = 0; })));
      $$('[data-x]').forEach((el) => (el.onchange = () => { const v = lerNum(el.value); if (v == null || v < 0) return aviso('Valor inválido: use um número, como 3.500 ou 8,5.', true); mudaP('Item', (P) => { P.extras[+el.dataset.x][el.dataset.k] = v; }); }));
    },

    orcamento() {
      const C = E.cfg.criterios, op = (v) => Object.entries(CRITERIOS_VAO).map(([kk, n]) => `<option value="${kk}"${kk === v ? ' selected' : ''}>${n}</option>`).join('');
      const linhas = E.resumo.filter((r) => !S.filtroOrc || r.pavimento === S.filtroOrc);
      let h = '<thead><tr><th>Serviço</th><th>Código</th><th class="num">Quantidade</th><th>Un.</th><th class="num">Preço unitário</th><th class="num">Total</th></tr></thead><tbody>', total = 0, pav = null, et = null, subEt = 0;
      const fechaEt = () => { if (et !== null) h += `<tr class="sub"><td colspan="5" class="num">Subtotal ${esc(nomeEtapa(et))}</td><td class="num">${brl2(subEt)}</td></tr>`; };
      linhas.forEach((r) => {
        if (r.pavimento !== pav) { fechaEt(); et = null; pav = r.pavimento; h += `<tr class="grupo"><td colspan="6">${esc(pav)}</td></tr>`; }
        if (r.etapa_id !== et) { fechaEt(); et = r.etapa_id; subEt = 0; h += `<tr class="sub"><td colspan="6"><span class="po-marc" style="background:${corEtapa(et)}"></span>${esc(nomeEtapa(et))}</td></tr>`; }
        const c = custoLinha(r), p = precos()[r.chave]; subEt += c; total += c;
        h += `<tr><td>${esc(r.servico)}</td><td>${r.codigo ? esc(r.codigo) : '<span class="po-sem">sem código</span>'}</td><td class="num">${num(r.quantidade)}</td><td>${esc(r.unidade)}</td><td class="num"><input class="po-preco" data-chave="${esc(r.chave)}" value="${p != null ? num(p) : ''}" placeholder="R$"></td><td class="num">${p != null ? brl2(c) : '<span class="po-sem">sem preço</span>'}</td></tr>`;
      });
      fechaEt();
      h += `</tbody><tfoot><tr><td colspan="5" class="num">Total ${S.filtroOrc ? esc(S.filtroOrc) : 'da obra'}</td><td class="num">${brl2(total)}</td></tr></tfoot>`;
      return `<div class="po-ferr"><label>Pavimento <select id="oPav"><option value="">Todos</option>${E.pavimentos.map((p) => `<option${p === S.filtroOrc ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></label><span class="po-esp"></span><span class="po-nota">Digite o preço unitário; ele vale para o serviço em todos os pavimentos e fica salvo no projeto.</span></div>
        <div class="po-cartao"><h3>Critérios de medição</h3><p class="po-nota">Como os vãos de portas e janelas saem das áreas, e se entram vergas e contravergas. Vale para todo o projeto.</p>
          <div class="po-ferr wrap"><label>Alvenaria e concreto <select id="crNuc">${op(C.vaos_nucleo)}</select></label><label>Chapisco, reboco e revestimento da parede <select id="crRev">${op(C.vaos_revestimento)}</select></label>
          <label>Pintura, revestimento e rodapé do ambiente <select id="crAmb">${op(C.vaos_ambiente)}</select></label><label><input type="checkbox" id="crVer"${C.vergas ? ' checked' : ''}> Vergas e contravergas</label><label>Transpasse (m) <input id="crTr" class="po-num" style="width:60px" value="${num(C.transpasse_verga)}"></label></div></div>
        <div class="po-cartao sem-pad">${linhas.length ? `<table id="tOrc">${h}</table>` : '<div class="po-vazio">O modelo ainda não tem paredes, lajes nem esquadrias.</div>'}</div>`;
    },
    depoisOrcamento() {
      $('#oPav').onchange = (ev) => { S.filtroOrc = ev.target.value; mostrar(); };
      const cr = () => gravar('Critérios de medição', (o) => { o.criterios = { vaos_nucleo: $('#crNuc').value, vaos_revestimento: $('#crRev').value, vaos_ambiente: $('#crAmb').value, vergas: $('#crVer').checked, transpasse_verga: lerNum($('#crTr').value) ?? 0.3 }; });
      ['#crNuc', '#crRev', '#crAmb', '#crVer', '#crTr'].forEach((s) => { if ($(s)) $(s).onchange = cr; });
      $$('input.po-preco').forEach((inp) => (inp.onchange = () => {
        const t = inp.value.trim(), v = t === '' ? null : lerNum(t);
        if (t !== '' && (v == null || v < 0)) { aviso('Preço inválido: use um número, como 85,50.', true); return; }
        gravar('Preço', (o) => { o.precos = { ...(o.precos || {}) }; if (v == null) delete o.precos[inp.dataset.chave]; else o.precos[inp.dataset.chave] = v; });
      }));
    },

    planejamento() {
      const lista = tarefas(), etapas = [...new Set(lista.map((t) => t.etapa))].sort(), base = E.cfg.linhaBase?.tarefas || {};
      if (!lista.length) return `${cabPlano()}<div class="po-vazio">O modelo ainda não tem elementos com serviço.</div>`;
      const prazo = Math.max(...lista.map((t) => t.fim), ...Object.values(base).map((v) => v[1])), pxDia = Math.max(4, Math.min(24, (raiz.classList.contains('com-modelo') && !raiz.classList.contains('largo') ? 240 : 360) / prazo)), larg = prazo * pxDia + 20, critico = S.critico !== false;
      let cab = '', grade = '';
      const passoRot = Math.max(1, Math.ceil(46 / (7 * pxDia))); // a data cabe em ~46 px: com dias estreitos, uma a cada 2, 3… semanas
      for (let d = 0, w = 0; d <= prazo; d += 7, w++) { if (w % passoRot === 0) cab += `<text class="po-eixo" x="${d * pxDia + 2}" y="14">${fmtData(data(d))}</text>`; grade += `<line x1="${d * pxDia}" x2="${d * pxDia}" y1="0" y2="100%" class="po-grade"/>`; }
      let h = `<table class="po-gantt"><thead><tr><th>Etapa</th><th>Pavimento</th><th class="num">Dias</th><th>Início</th><th>Fim</th><th class="num">Folga</th><th class="num">Custo</th><th style="padding:0"><svg width="${larg}" height="22">${cab}</svg></th></tr></thead><tbody>`;
      lista.forEach((t) => {
        const b0 = base[t.chave], atraso = b0 ? t.fim - b0[1] : 0, selT = E.itens.some((it) => SEL().has(it.id) && it.et + '|' + it.pav === t.chave);
        const dica = `<b>${esc(nomeEtapa(t.etapa))} · ${esc(t.pavimento)}</b><br>${fmtData(data(t.ini))} a ${fmtData(data(t.fim))} · ${t.dias} dias${t.critica ? '<br>No caminho crítico: atrasar aqui atrasa a obra' : '<br>Folga de ' + t.folga + ' dias'}${b0 ? '<br>Linha de base: ' + fmtData(data(b0[0])) + ' a ' + fmtData(data(b0[1])) + (atraso ? ' · ' + (atraso > 0 ? '+' : '') + atraso + ' dias' : '') : ''}<br>${t.custo ? brl(t.custo) : 'sem preço'}<br>${esc([...new Set(t.servicos)].join(', '))}<br><i>clique: seleciona os elementos no modelo</i>`;
        h += `<tr><td><span class="po-marc" style="background:${corEtapa(t.etapa)}"></span>${esc(nomeEtapa(t.etapa))}</td><td>${esc(t.pavimento)}</td><td class="num"><input class="po-num po-dias" type="number" min="1" data-chave="${esc(t.chave)}" value="${t.dias}"></td>
          <td>${fmtData(data(t.ini))}</td><td>${fmtData(data(t.fim))}</td><td class="num">${t.critica ? '<span class="po-crit">crítica</span>' : t.folga + ' d'}</td><td class="num">${t.custo ? curto(t.custo) : '—'}</td>
          <td style="padding:4px 0"><svg width="${larg}" height="22">${grade}${b0 ? `<rect x="${b0[0] * pxDia + 1}" y="16" width="${Math.max(4, (b0[1] - b0[0]) * pxDia - 2)}" height="4" rx="2" fill="#9a9a92" opacity=".7"/>` : ''}
          <rect class="po-barra-t" data-chave="${esc(t.chave)}" x="${t.ini * pxDia + 1}" y="2" width="${Math.max(4, t.dias * pxDia - 2)}" height="13" rx="4" fill="${corEtapa(t.etapa)}"${critico && t.critica ? ' stroke="#1b1a1a" stroke-width="2"' : ''}${selT ? ' stroke="#bfff03" stroke-width="3"' : ''} data-dica="${esc(dica)}"/>
          ${S.simDia !== null ? `<line x1="${S.simDia * pxDia}" x2="${S.simDia * pxDia}" y1="0" y2="20" stroke="#1b1a1a" stroke-width="2"/>` : ''}</svg></td></tr>`;
      });
      const dia = S.simDia ?? prazo;
      return `${cabPlano()}<div class="po-cartao po-sim"><div class="po-sim-cab"><h3>Simulação 4D</h3><span class="po-nota">No modelo, ao lado: o que ainda não começou some, o que está em execução fica na cor da etapa, o pronto na cor do material.</span></div>
          <div class="po-ferr"><button class="botao pequeno primario" id="simPlay">${S.play ? '❚❚ Pausar' : '▶ Reproduzir'}</button><input type="range" id="simDia" min="0" max="${prazo}" value="${dia}" step="1" style="flex:1"><span class="po-sim-data">Dia ${dia} · ${fmtData(data(dia))}</span><button class="botao pequeno" id="simSair"${S.simDia === null ? ' disabled' : ''}>Sair da simulação</button></div></div>
        <div class="po-ferr"><div class="po-legenda">${etapas.map((e) => `<span><i style="background:${corEtapa(e)}"></i>${esc(nomeEtapa(e))}</span>`).join('')}</div><span class="po-esp"></span>
          <label><input type="checkbox" id="gCrit"${critico ? ' checked' : ''}> Caminho crítico</label><button class="botao pequeno" id="gBase">Salvar linha de base</button><button class="botao pequeno" id="gBaseX"${E.cfg.linhaBase ? '' : ' disabled'}>Apagar linha de base</button></div>
        <p class="po-nota">${E.cfg.linhaBase ? `Linha de base de ${E.cfg.linhaBase.data.split('-').reverse().join('/')} (barra cinza fina). ` : ''}Clique numa barra para selecionar no modelo os elementos daquela etapa e pavimento.</p>
        <div class="po-cartao sem-pad" style="overflow:auto">${h}</tbody></table></div>`;
      function cabPlano() {
        return `<div class="po-ferr"><label>Início da obra <input type="date" id="plIni" value="${plano().inicio}"></label><label>Sequência <select id="plSeq"><option value="casa"${plano().sequencia === 'casa' ? ' selected' : ''}>Casa: alvenaria antes da laje</option><option value="edificio"${plano().sequencia === 'edificio' ? ' selected' : ''}>Edifício: estrutura antes da alvenaria</option></select></label>
          <span class="po-nota">Cada etapa espera a anterior no mesmo pavimento e a mesma etapa no pavimento de baixo. Durações em dias corridos.</span></div>`;
      }
    },
    depoisPlanejamento() {
      const gp = (nome, fn) => gravar(nome, (o) => { o.plano = { ...plano(), duracoes: { ...plano().duracoes } }; fn(o.plano); });
      $('#plIni').onchange = (ev) => gp('Início da obra', (p) => { p.inicio = ev.target.value; });
      $('#plSeq').onchange = (ev) => gp('Sequência', (p) => { p.sequencia = ev.target.value; });
      $$('.po-dias').forEach((inp) => (inp.onchange = () => { const v = parseInt(inp.value, 10); if (!(v >= 1)) return aviso('A duração precisa ser de pelo menos 1 dia.', true); gp('Duração', (p) => { p.duracoes[inp.dataset.chave] = v; }); }));
      $$('.po-barra-t').forEach((r) => (r.onclick = (ev) => { const ch = r.dataset.chave; selecionar([...new Set(E.itens.filter((it) => it.et + '|' + it.pav === ch).map((it) => it.id))], ev.shiftKey || ev.ctrlKey); }));
      if (!$('#simDia')) return;
      $('#gCrit').onchange = (ev) => { S.critico = ev.target.checked; mostrar(); };
      $('#gBase').onclick = () => { const t = {}; tarefas().forEach((x) => { t[x.chave] = [x.ini, x.fim]; }); const hoje = new Date(); gravar('Linha de base', (o) => { o.linhaBase = { data: hoje.toISOString().slice(0, 10), tarefas: t }; }); aviso('Linha de base salva: os atrasos passam a aparecer em dias'); };
      $('#gBaseX').onclick = () => gravar('Apagar linha de base', (o) => { delete o.linhaBase; });
      const sl = $('#simDia');
      sl.oninput = () => { S.simDia = +sl.value; simular(); $('.po-sim-data').textContent = `Dia ${S.simDia} · ${fmtData(data(S.simDia))}`; $('#simSair').disabled = false; };
      sl.onchange = () => mostrar();
      $('#simPlay').onclick = () => {
        if (S.play) { clearInterval(S.play); S.play = null; mostrar(); return; }
        const max = +sl.max; if (S.simDia === null || S.simDia >= max) S.simDia = 0;
        S.play = setInterval(() => { S.simDia = Math.min(max, S.simDia + Math.max(1, Math.round(max / 120))); simular(); const s2 = $('#simDia'); if (s2) { s2.value = S.simDia; $('.po-sim-data').textContent = `Dia ${S.simDia} · ${fmtData(data(S.simDia))}`; } if (S.simDia >= max) { clearInterval(S.play); S.play = null; mostrar(); } }, 90);
        mostrar();
      };
      $('#simSair').onclick = () => { S.simDia = null; clearInterval(S.play); S.play = null; app.vistaObra = null; app.aplicarVisibilidade(); mostrar(); };
      if (S.simDia !== null) simular();
    },

    servicos() {
      const ms = E.materiais, m0 = ms.find((x) => x.id === S.matSel) || ms.find((x) => x.usado) || ms[0]; S.matSel = m0.id;
      const lista = S.rascunho || m0.orcamento, opt = (lst, v) => lst.map(([id, n]) => `<option value="${esc(id)}"${id === v ? ' selected' : ''}>${esc(n)}</option>`).join('');
      let h = '<thead><tr><th style="width:32%">Serviço</th><th style="width:13%">Código</th><th style="width:17%">Medição</th><th style="width:72px">Unid.</th><th style="width:64px">Fator</th><th>Etapa da obra</th><th style="width:36px"></th></tr></thead><tbody>';
      if (!lista.length) h += '<tr><td colspan="7" class="po-vazio">Sem serviços: as camadas deste material não entram no orçamento.</td></tr>';
      lista.forEach((s, i) => { h += `<tr data-i="${i}"><td><input data-k="servico" value="${esc(s.servico)}"></td><td><input data-k="codigo" value="${esc(s.codigo)}" placeholder="SINAPI ou próprio"></td>
        <td><select data-k="base">${opt(Object.entries(BASES), s.base)}</select></td><td><select data-k="unidade">${opt(UNIDADES.map((u) => [u, u]), s.unidade)}</select></td><td><input data-k="fator" value="${num(+s.fator, +s.fator % 1 ? 2 : 1)}"></td>
        <td><select data-k="etapa">${opt(ETAPAS.map((e) => [e.id, e.id + ' ' + e.nome]), s.etapa)}</select></td><td><button class="po-rem" data-rem="${i}" title="Remover serviço">×</button></td></tr>`; });
      return `<div class="po-servicos"><div class="po-cartao sem-pad"><ul class="po-mats">${ms.map((x) => `<li data-id="${x.id}" class="${x.id === S.matSel ? 'sel' : ''}"><span>${esc(x.nome)}</span><span class="tag">${x.orcamento.length} serv.${x.usado ? ' · em uso' : ''}</span></li>`).join('')}</ul></div>
        <div class="po-cartao"><h3>${esc(m0.nome)}</h3><p class="po-nota">O que cada camada deste material gera no orçamento. Quantidade = medição × fator. O código fica em branco até o escritório preencher (SINAPI do estado e mês, ou base própria).</p>
          <table id="tServ">${h}</tbody></table><div class="po-ferr"><button class="botao pequeno" id="sAdd">+ Serviço</button><button class="botao pequeno" id="sPadrao" title="Voltar aos serviços iniciais do Studio">Serviços iniciais</button><span class="po-esp"></span><button class="botao pequeno" id="sDesc">Descartar alterações</button><button class="botao pequeno primario" id="sSalvar">Salvar serviços</button></div></div></div>`;
    },
    depoisServicos() {
      const m0 = E.materiais.find((x) => x.id === S.matSel), copia = () => { if (!S.rascunho) S.rascunho = JSON.parse(JSON.stringify(m0.orcamento)); };
      $$('.po-mats li').forEach((li) => (li.onclick = () => { if (S.rascunho && !confirm('Descartar as alterações não salvas deste material?')) return; S.matSel = li.dataset.id; S.rascunho = null; mostrar(); }));
      $$('#tServ [data-k]').forEach((el) => (el.onchange = () => { copia(); S.rascunho[+el.closest('tr').dataset.i][el.dataset.k] = el.value; }));
      $$('#tServ [data-rem]').forEach((b) => (b.onclick = () => { copia(); S.rascunho.splice(+b.dataset.rem, 1); mostrar(); }));
      $('#sAdd').onclick = () => { copia(); S.rascunho.push({ servico: '', codigo: '', base: 'area', unidade: 'm²', fator: 1, etapa: S.rascunho[0]?.etapa || '04' }); mostrar(); };
      $('#sDesc').onclick = () => { S.rascunho = null; mostrar(); };
      $('#sPadrao').onclick = () => { S.rascunho = JSON.parse(JSON.stringify(SERVICOS_PADRAO[m0.id] || [])); mostrar(); };
      $('#sSalvar').onclick = () => {
        const lista = (S.rascunho || m0.orcamento).map((s) => ({ ...s, fator: lerNum(s.fator) ?? 1 }));
        if (lista.some((s) => !String(s.servico).trim())) return aviso('Há um serviço sem nome: preencha ou remova a linha.', true);
        S.rascunho = null; gravar('Serviços do material', (o) => { o.servicos = { ...(o.servicos || {}), [m0.id]: lista }; }); aviso(`Serviços de ${m0.nome} salvos: o orçamento foi medido de novo`);
      };
    },
  };

  // ---------- Modelo 4D/5D: o contexto, as cores no modelo e o cartão da seleção ----------
  function contexto5d() {
    const lista = tarefas(), prazo = Math.max(0, ...lista.map((t) => t.fim)), meses = Obra5D.mesesDaObra(plano().inicio, prazo), med = E.cfg.medicao;
    if (!S.mes || !meses.includes(S.mes)) S.mes = med.mes && meses.includes(med.mes) ? med.mes : meses.find((x) => x >= Obra5D.mesDe(new Date())) || meses[meses.length - 1];
    const porT = {}; lista.forEach((t) => { porT[t.chave] = t; });
    return { lista, prazo, meses, med, porT, els: Obra5D.porElemento(E.itens, precos()) };
  }
  function aplicarCores5d(C) {
    const mes = S.mes, dia = Obra5D.diaFimMes(plano().inicio, mes), pavDe = {}, cont = {};
    E.itens.forEach((it) => { pavDe[it.id] = it.pav; });
    // a cor do modelo é por elemento: as esquadrias ficam com a parede
    app.vistaObra = (id) => {
      if (S.filtroPav && pavDe[id] && pavDe[id] !== S.filtroPav) return { oculto: true };
      const el = C.els[id]; let cor = null;
      if (S.corModo === 'material') return null;
      if (S.corModo === 'etapa') { const et = el ? [...new Set(el.itens.map((it) => it.et))].sort()[0] : null; cor = RGB_ETAPA[et] || COR_PXE.sem; }
      else if (S.corModo === 'situacao') { if (!el) cor = COR_PXE.sem; else { const s = Obra5D.situacao(C.med, id, mes); cor = COR_SIT[s]; (cont[s] ||= new Set()).add(id); } }
      else if (S.corModo === 'pxe') { if (!el) cor = COR_PXE.sem; else { const pv = Obra5D.previstoElemento(el, C.porT, dia, precos()), ac = Obra5D.acumulado(C.med, id, mes); const s = pv <= 1e-6 && ac <= 1e-6 ? 'futuro' : ac + 1e-6 >= pv ? (ac > pv + 0.02 ? 'adiantado' : 'em_dia') : 'atrasado'; cor = COR_PXE[s]; (cont[s] ||= new Set()).add(id); } }
      return cor ? { cor: cor.map((v) => v / 255) } : null;
    };
    app.aplicarVisibilidade();
    const n = (s) => (cont[s] ? cont[s].size : 0);
    let h = '';
    if (S.corModo === 'situacao') h = Object.entries(SITUACOES).map(([s, nome]) => `<span><i style="background:${rgbCss(COR_SIT[s])}"></i>${esc(nome)} <b>${n(s)}</b></span>`).join('');
    else if (S.corModo === 'pxe') h = [['em_dia', 'Em dia'], ['atrasado', 'Atrasado'], ['adiantado', 'Adiantado'], ['futuro', 'Ainda não previsto']].map(([s, nome]) => `<span><i style="background:${rgbCss(COR_PXE[s])}"></i>${nome} <b>${n(s)}</b></span>`).join('');
    else if (S.corModo === 'etapa') h = [...new Set(E.itens.map((it) => it.et))].sort().map((e) => `<span><i style="background:${corEtapa(e)}"></i>${esc(nomeEtapa(e))}</span>`).join('');
    else h = '<span>Cores dos materiais do modelo</span>';
    $('#mLeg').innerHTML = `<b>No modelo:</b> ${h}<span><i style="background:#bfff03"></i>Selecionado</span>`;
  }
  function lado5d(C) {
    const alvo = $('#mLado'), mes = S.mes, ids = [...SEL()];
    if (!ids.length) { alvo.innerHTML = `<h3>Seleção</h3><p class="po-nota">Clique numa peça no modelo (Shift soma) ou numa barra do cronograma. Aqui aparecem o custo, os serviços, as datas e a medição do que estiver selecionado.</p><button class="botao pequeno" id="sAtr">Selecionar os atrasados</button> <button class="botao pequeno" id="sExe">Selecionar os a executar no mês</button>`;
      $('#sAtr').onclick = () => { const dia = Obra5D.diaFimMes(plano().inicio, mes); selecionar(Object.values(C.els).filter((e) => Obra5D.acumulado(C.med, e.id, mes) + 1e-6 < Obra5D.previstoElemento(e, C.porT, dia, precos())).map((e) => e.id), false); };
      $('#sExe').onclick = () => { const dia = Obra5D.diaFimMes(plano().inicio, mes), ant = C.meses.filter((x) => x < mes).pop(), ini = ant ? Obra5D.diaFimMes(plano().inicio, ant) : 0; selecionar(Object.values(C.els).filter((e) => e.itens.some((it) => { const t = C.porT[it.et + '|' + it.pav]; return t && t.ini < dia && t.fim > ini; }) && Obra5D.acumulado(C.med, e.id, mes) < 1).map((e) => e.id), false); };
      return; }
    const els = ids.map((id) => C.els[id]).filter(Boolean), its = els.flatMap((e) => e.itens), custo = els.reduce((s, e) => s + e.custo, 0), porServ = {}, porEt = {};
    its.forEach((it) => { const kk = it.serv + '|' + it.un, s = (porServ[kk] ||= { serv: it.serv, un: it.un, q: 0, v: 0 }); s.q += it.q; s.v += Obra5D.custoItem(it, precos()); const ke = it.et + '|' + it.pav; (porEt[ke] ||= { et: it.et, pav: it.pav, t: C.porT[ke], v: 0 }).v += Obra5D.custoItem(it, precos()); });
    const ac = els.length ? els.reduce((s, e) => s + Obra5D.acumulado(C.med, e.id, mes) * (e.custo || 1), 0) / els.reduce((s, e) => s + (e.custo || 1), 0) : 0;
    const servs = Object.values(porServ).sort((a, b) => b.v - a.v);
    alvo.innerHTML = `<h3>${ids.length === 1 ? esc(els[0]?.el || m.el(ids[0])?.cls || 'Elemento') + ' · ' + esc(ids[0]) : ids.length + ' elementos'}</h3><p class="po-nota">${esc([...new Set(els.map((e) => e.el))].join(', ') || 'sem serviço no orçamento')}${els[0] ? ' · ' + esc(els[0].pav) : ''}</p>
      <div class="po-lado-total">${brl2(custo)}</div><div class="po-nota">${its.some((it) => !Obra5D.custoItem(it, precos())) ? 'há serviços sem preço · ' : ''}medido até ${nomeMes(mes)}: <b>${pct(ac)}</b></div><div class="po-barra-med"><div style="width:${Math.round(ac * 100)}%"></div></div>
      <div class="po-ferr"><button class="botao pequeno primario" id="m100">Medir 100% em ${nomeMes(mes)}</button><span><input id="mPct" class="po-num" style="width:54px" value="${Math.round(ac * 100) || 50}"> % <button class="botao pequeno" id="mP">Medir</button></span><button class="botao pequeno" id="mZ">Tirar do mês</button></div>
      <h4>Etapas e datas</h4><table class="po-mini"><tbody>${Object.values(porEt).sort((a, b) => (a.t ? a.t.ini : 0) - (b.t ? b.t.ini : 0)).map((e) => `<tr><td><span class="po-marc" style="background:${corEtapa(e.et)}"></span>${esc(nomeEtapa(e.et))}${e.t?.critica ? ' <span class="po-crit">crítica</span>' : ''}</td><td class="num">${e.t ? fmtData(data(e.t.ini)) + ' a ' + fmtData(data(e.t.fim)) : '—'}</td><td class="num">${e.v ? curto(e.v) : '—'}</td></tr>`).join('')}</tbody></table>
      <h4>Serviços</h4><table class="po-mini"><tbody>${servs.slice(0, 12).map((s) => `<tr><td>${esc(s.serv)}</td><td class="num">${num(s.q)} ${esc(s.un)}</td><td class="num">${s.v ? brl(s.v) : '<span class="po-sem">sem preço</span>'}</td></tr>`).join('')}${servs.length > 12 ? `<tr><td colspan="3" class="po-nota">+ ${servs.length - 12} serviços</td></tr>` : ''}</tbody></table>`;
    const lancar = (p) => { if (p == null || isNaN(p) || p < 0 || p > 100) return aviso('Use um percentual de 0 a 100.', true); const alvoIds = ids.filter((id) => C.els[id]); if (!alvoIds.length) return aviso('A seleção não tem serviços no orçamento para medir.', true); gravar('Medição', (o) => { o.medicao = medir(JSON.parse(JSON.stringify(E.cfg.medicao)), alvoIds, mes, p); }); };
    $('#m100').onclick = () => lancar(100); $('#mP').onclick = () => lancar(lerNum($('#mPct').value));
    $('#mZ').onclick = () => { const ant = C.meses.filter((x) => x < mes).pop(); gravar('Tirar do mês', (o) => { let med = JSON.parse(JSON.stringify(E.cfg.medicao)); for (const id of ids) med = medir(med, [id], mes, ant ? Obra5D.acumulado(C.med, id, ant) * 100 : 0); o.medicao = med; }); };
  }
  function curvaS(alvo, C) {
    const total = C.lista.reduce((a, t) => a + t.custo, 0), dias = Math.max(1, C.prazo);
    if (!total) { alvo.innerHTML = '<div class="po-vazio">Preencha preços na aba Orçamento para ver a curva S.</div>'; return; }
    const W = 1080, H = 240, mg = { l: 70, r: 20, t: 12, b: 28 }, x = (d) => mg.l + (Math.min(d, dias) / dias) * (W - mg.l - mg.r), y = (v) => H - mg.b - (v / total) * (H - mg.t - mg.b);
    const prev = []; for (let d = 0; d <= dias; d++) prev.push(Obra5D.previstoAte(C.lista, d));
    const contrato = Object.values(C.els).reduce((s, e) => s + e.custo, 0) || total;
    const pts = [[0, 0]].concat(C.meses.filter((mm) => mm <= S.mes).map((mm) => [Obra5D.diaFimMes(plano().inicio, mm), (Object.values(C.els).reduce((s, e) => s + e.custo * Obra5D.acumulado(C.med, e.id, mm), 0) * total) / contrato]));
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%">`;
    [0, 0.25, 0.5, 0.75, 1].forEach((f) => { s += `<line x1="${mg.l}" x2="${W - mg.r}" y1="${y(total * f)}" y2="${y(total * f)}" class="po-grade"/><text class="po-eixo" x="${mg.l - 8}" y="${y(total * f) + 4}" text-anchor="end">${num(f * 100, 0)}%</text>`; });
    C.meses.forEach((mm) => { const d = Obra5D.diaFimMes(plano().inicio, mm); if (d <= dias) s += `<text class="po-eixo" x="${x(d)}" y="${H - 8}" text-anchor="middle">${nomeMes(mm)}</text>`; });
    s += `<polyline fill="none" stroke="#2a78d6" stroke-width="2" points="${prev.map((v, d) => x(d) + ',' + y(v)).join(' ')}"/><polyline fill="none" stroke="#eb6834" stroke-width="2.5" points="${pts.map(([d, v]) => x(d) + ',' + y(v)).join(' ')}"/>`;
    pts.forEach(([d, v]) => { s += `<circle cx="${x(d)}" cy="${y(v)}" r="3.5" fill="#eb6834" stroke="#fff" stroke-width="1.5" data-dica="<b>Medido até ${fmtData(data(d))}</b><br>${brl(v)} (${num((v / total) * 100, 1)}%)"/>`; });
    const dm = Obra5D.diaFimMes(plano().inicio, S.mes);
    s += `<line x1="${x(dm)}" x2="${x(dm)}" y1="${mg.t}" y2="${H - mg.b}" stroke="#1b1a1a" stroke-dasharray="3 3"/>`;
    alvo.innerHTML = s + '</svg><div class="po-legenda"><span><i style="background:#2a78d6"></i>Previsto (cronograma)</span><span><i style="background:#eb6834"></i>Medido (fim de cada mês)</span></div>';
  }
  function boletim() {
    const C = contexto5d(), ls = Obra5D.boletim(E.itens, precos(), C.med, S.mes, C.meses), tot = (k) => ls.reduce((s, l) => s + l[k], 0);
    let h = '<table class="po-boletim"><thead><tr><th>Etapa</th><th>Código</th><th>Serviço</th><th>Un.</th><th class="num">Qtd. contrato</th><th class="num">Preço unit.</th><th class="num">Qtd. anterior</th><th class="num">Qtd. no mês</th><th class="num">Qtd. acum.</th><th class="num">Valor no mês</th><th class="num">Valor acum.</th><th class="num">%</th></tr></thead><tbody>';
    ls.forEach((l) => { h += `<tr${l.qMes > 1e-9 ? ' class="no-mes"' : ''}><td>${esc(l.et)}</td><td>${esc(l.cod || '—')}</td><td>${esc(l.serv)}</td><td>${esc(l.un)}</td><td class="num">${num(l.q)}</td><td class="num">${l.preco != null ? brl2(l.preco) : '<span class="po-sem">sem preço</span>'}</td><td class="num">${num(l.qAnt)}</td><td class="num">${num(l.qMes)}</td><td class="num">${num(l.qAc)}</td><td class="num">${brl2(l.vMes)}</td><td class="num">${brl2(l.vAc)}</td><td class="num">${num(l.pct * 100, 1)}%</td></tr>`; });
    h += `</tbody><tfoot><tr><td colspan="9">Total · contrato ${brl2(tot('vContrato'))}</td><td class="num">${brl2(tot('vMes'))}</td><td class="num">${brl2(tot('vAc'))}</td><td class="num">${tot('vContrato') ? num((tot('vAc') / tot('vContrato')) * 100, 1) : '0,0'}%</td></tr></tfoot></table>`;
    const md = document.createElement('div'); md.className = 'po-modal';
    md.innerHTML = `<div class="po-modal-caixa"><div class="po-ferr"><h3>BOLETIM DE MEDIÇÃO · ${nomeMes(S.mes).toUpperCase()} · ${esc(E.nome)}</h3><span class="po-esp"></span><button class="botao pequeno" id="bolCsv">Baixar Excel</button><button class="botao pequeno" id="bolPrint">Imprimir / PDF</button><button class="botao pequeno primario" id="bolX">Fechar</button></div>
      <p class="po-nota">Quantidades do modelo; a fração executada de cada elemento é a lançada na aba Modelo 4D/5D. Linhas em destaque: medidas neste mês.</p>${h}</div>`;
    raiz.appendChild(md); raiz.classList.add('com-boletim');
    $('#bolX', md).onclick = () => { md.remove(); raiz.classList.remove('com-boletim'); };
    $('#bolPrint', md).onclick = () => { document.body.classList.add('imprimindo-boletim'); window.print(); document.body.classList.remove('imprimindo-boletim'); };
    $('#bolCsv', md).onclick = () => app.baixar(app.nomeArquivo(`_boletim_${S.mes}.csv`), csv([['et', 'Etapa'], ['cod', 'Código'], ['serv', 'Serviço'], ['un', 'Unidade'], ['q', 'Qtd. contrato'], ['preco', 'Preço unitário'], ['qAnt', 'Qtd. anterior'], ['qMes', 'Qtd. no mês'], ['qAc', 'Qtd. acumulada'], ['vMes', 'Valor no mês'], ['vAc', 'Valor acumulado'], ['pct', '% executado']], ls), 'text/csv');
  }

  // ---------- simulação 4D na vista principal ----------
  function simular() {
    const dia = S.simDia; if (dia == null) return;
    const porT = {}; tarefas().forEach((t) => { porT[t.chave] = t; });
    const faixa = {};
    for (const it of E.itens) { const t = porT[it.et + '|' + it.pav]; if (!t) continue; const f = (faixa[it.id] ||= { ini: Infinity, fim: -Infinity, et: null }); if (t.ini < f.ini) { f.ini = t.ini; f.et = it.et; } f.fim = Math.max(f.fim, t.fim); if (dia >= t.ini && dia < t.fim) f.agora = it.et; }
    app.vistaObra = (id) => { const f = faixa[id]; if (!f) return null; if (dia < f.ini) return { oculto: true }; if (dia < f.fim) return { cor: (RGB_ETAPA[f.agora || f.et] || [190, 190, 184]).map((v) => v / 255) }; return null; };
    if (app.renderer.modo !== '3d') app.modo('3d'); else app.aplicarVisibilidade();
  }

  function selecionar(ids, somar) {
    if (!somar) app.selecao = new Set();
    for (const id of ids) if (m.el(id)) app.selecao.add(id);
    app.selecionar(null, true); mostrar();
  }

  // ---------- montar ----------
  function mostrar() {
    if (!$('#painelObra')) return;
    estado();
    $('#poModelo').textContent = E.nome;
    $$('.po-abas button', raiz).forEach((b) => b.classList.toggle('ativa', b.dataset.aba === S.aba));
    raiz.classList.toggle('com-modelo', S.aba === 'modelo' || (S.aba === 'planejamento' && S.simDia !== null));
    const corpo = $('#poCorpo'), y = corpo.scrollTop;
    corpo.innerHTML = ABAS[S.aba]();
    const depois = ABAS['depois' + S.aba[0].toUpperCase() + S.aba.slice(1)]; if (depois) depois();
    if (S.aba !== 'modelo' && !(S.aba === 'planejamento' && S.simDia !== null) && app.vistaObra) { app.vistaObra = null; app.aplicarVisibilidade(); }
    corpo.scrollTop = y;
    S.sinal = JSON.stringify([m.versao, [...app.selecao]]);
  }
  $$('.po-abas button', raiz).forEach((b) => (b.onclick = () => { S.aba = b.dataset.aba; mostrar(); }));
  $('#poFechar').onclick = () => { raiz.remove(); fechar(app); };
  $('#poLargo').onclick = () => raiz.classList.toggle('largo');
  $('#poPrint').onclick = () => { document.body.classList.add('imprimindo-obra'); window.print(); document.body.classList.remove('imprimindo-obra'); };
  $('#poCsv').onclick = () => {
    estado();
    app.baixar(app.nomeArquivo('_orcamento_detalhado.csv'), csv([['pavimento', 'Pavimento'], ['etapa', 'Etapa'], ['elemento', 'Elemento'], ['id', 'ID'], ['tipo', 'Tipo'], ['material', 'Camada (material)'], ['funcao', 'Função'], ['codigo', 'Código'], ['servico', 'Serviço'], ['unidade', 'Unidade'], ['quantidade', 'Quantidade']], E.linhas.map((l) => ({ ...l, etapa: nomeEtapa(l.etapa) }))), 'text/csv');
    setTimeout(() => app.baixar(app.nomeArquivo('_orcamento_resumo.csv'), csv([['pavimento', 'Pavimento'], ['etapa', 'Etapa'], ['codigo', 'Código'], ['servico', 'Serviço'], ['unidade', 'Unidade'], ['quantidade', 'Quantidade'], ['preco', 'Preço unitário (R$)'], ['total', 'Total (R$)']], E.resumo.map((r) => ({ ...r, etapa: nomeEtapa(r.etapa_id), total: r.preco != null ? r.quantidade * r.preco : null }))), 'text/csv'), 300);
  };
  // dica (tooltip) dos gráficos
  raiz.addEventListener('mousemove', (ev) => { const a = ev.target.closest('[data-dica]'), d = $('#poDica'); if (!a) { d.style.display = 'none'; return; } d.innerHTML = a.dataset.dica; d.style.display = 'block'; d.style.left = Math.min(ev.clientX + 14, innerWidth - d.offsetWidth - 8) + 'px'; d.style.top = ev.clientY + 14 + 'px'; });
  // paramétrico como no plugin: o painel se refaz quando o modelo (ou a seleção do Studio) muda
  S.desligar = m.ouvir(() => setTimeout(() => { if ($('#painelObra') && !document.activeElement?.closest?.('#painelObra input, #painelObra select')) mostrar(); }, 0));
  S.relogio = setInterval(() => { if (!$('#painelObra')) return; if (JSON.stringify([m.versao, [...app.selecao]]) !== S.sinal && !document.activeElement?.closest?.('#painelObra input')) mostrar(); }, 400);
  mostrar();
}

function fechar(app) {
  const S = app.obraUI; if (!S) return;
  S.desligar?.(); clearInterval(S.relogio); clearInterval(S.play);
  app.obraUI = null; app.vistaObra = null; app.aplicarVisibilidade();
}
