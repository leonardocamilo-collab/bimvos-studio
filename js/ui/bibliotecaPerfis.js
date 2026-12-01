// BIBLIOTECA DE PERFIS: aço brasileiro (W/HP Gerdau, I, U, cantoneiras, formados a frio NBR 6355, tubos),
// concreto e colunas clássicas. Escolher um perfil cria (ou reaproveita) o tipo de pilar ou de viga e aplica
// à seleção ou à ferramenta. As miniaturas mostram a seção (e a coluna inteira, nas ordens).
import { FAMILIAS, GRUPOS_PERFIS, perfilPorId, miniaturaPerfil, secaoPerfil } from '../perfis.js';
import { fmt } from '../math.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MATERIAL = { 'Aço laminado': 'M-ACOE', 'Aço formado a frio': 'M-ACOE', 'Tubos estruturais': 'M-ACOE', Concreto: 'M-CON', 'Ordens clássicas': 'M-PED' };
const NOVOS = { 'M-ACOE': { id: 'M-ACOE', name: 'Aço estrutural', color: '#7d8790', priority: 950, category: 'Metal', trama: 'T-CRU' }, 'M-PED': { id: 'M-PED', name: 'Pedra (mármore)', color: '#ece8df', priority: 880, category: 'Revestimento', trama: 'T-PON' } };

// tipo de pilar/viga para um perfil (um por perfil e por diâmetro, nas ordens)
export function tipoDoPerfil(modelo, d, pid, onde, D = null) {
  const p = perfilPorId(pid), fam = FAMILIAS.find((f) => f.id === p.familia), lista = onde === 'pilar' ? d.columnTypes : d.beamTypes;
  const id = `${onde === 'pilar' ? 'PIL' : 'VIG'}-${p.id}${D ? '-' + Math.round(D * 100) : ''}`;
  if (!lista.some((t) => t.id === id)) {
    const s = secaoPerfil(p), mat = MATERIAL[fam.grupo] || 'M-ACOE';
    if (NOVOS[mat] && !d.materials.some((x) => x.id === mat)) d.materials.push({ ...NOVOS[mat] });
    const nome = p.forma === 'ORDEM' ? `Coluna ${p.nome.split(' (')[0].toLowerCase()} Ø ${fmt((D || p.D / 1000) * 100, 0)}` : p.nome;
    lista.push(onde === 'pilar' ? { id, name: nome, shape: p.forma === 'CIR' || p.forma === 'TC' || p.forma === 'ORDEM' ? 'cir' : 'ret', w: D || s.w, d: D || s.h, material: mat, perfil: p.id } : { id, name: nome, w: s.w, h: s.h, material: mat, perfil: p.id });
  }
  return id;
}

export function abrirBibliotecaPerfis(ui, onde = null) {
  const app = ui.app, m = app.modelo;
  const sel = [...app.selecao].map((id) => m.el(id)).filter((e) => e && (e.cls === 'column' || e.cls === 'beam'));
  onde ||= sel[0]?.cls === 'beam' || app.ferramentas.nomeAtual === 'viga' ? 'viga' : 'pilar';
  const est = (app.bibPerfis ||= { familia: 'W', busca: '', escolhido: null, D: 0.4 });
  const desenhar = () => {
    const fam = FAMILIAS.find((f) => f.id === est.familia) || FAMILIAS[0];
    const busca = est.busca.trim().toLowerCase();
    const itens = (busca ? FAMILIAS.flatMap((f) => f.itens.map((x) => ({ ...x, familia: f.id }))) : fam.itens).filter((x) => !busca || x.nome.toLowerCase().includes(busca))
      .filter((x) => onde === 'pilar' || x.forma !== 'ORDEM');
    const esc2 = est.escolhido && perfilPorId(est.escolhido);
    const info = esc2 ? (() => { const s = secaoPerfil(esc2); return `<div class="bp-info">${miniaturaPerfil(esc2, 120)}<div><b>${esc(esc2.nome)}</b><small>${esc(FAMILIAS.find((f) => f.id === esc2.familia).nome)} · ${esc(FAMILIAS.find((f) => f.id === esc2.familia).norma)}</small>
      ${esc2.forma === 'ORDEM' ? `<label class="campo"><span>Diâmetro do fuste (m)</span><input id="bpD" value="${fmt(est.D)}"></label><small>Altura da coluna = do nível ao de cima. Base, fuste com êntase e capitel nas proporções de Vignola.</small>`
        : `<div class="bp-dim">${esc2.d ? `<span>d <b>${esc2.d}</b> mm</span>` : ''}${esc2.bf ? `<span>bf <b>${esc2.bf}</b></span>` : ''}${esc2.tw ? `<span>tw <b>${esc2.tw}</b></span>` : ''}${esc2.tf ? `<span>tf <b>${esc2.tf}</b></span>` : ''}${esc2.t ? `<span>t <b>${String(esc2.t).replace('.', ',')}</b></span>` : ''}${esc2.D ? `<span>Ø <b>${String(esc2.D).replace('.', ',')}</b></span>` : ''}<span>${fmt(s.w * 100, 1)} × ${fmt(s.h * 100, 1)} cm</span>${esc2.kg ? `<span><b>${String(esc2.kg).replace('.', ',')}</b> kg/m</span>` : ''}</div>`}</div></div>`; })() : '<div class="bp-info vazio">Escolha um perfil</div>';
    ui.abrirDialogo(`<h2>BIBLIOTECA DE PERFIS</h2><p class="sub">Perfis fabricados e padronizados no Brasil, concreto e colunas clássicas. ${sel.length ? `Aplica nos ${sel.length} ${onde === 'viga' ? 'vigas' : 'pilares'} selecionados.` : `Vira o tipo da ferramenta ${onde === 'viga' ? 'Viga' : 'Pilar'}.`}</p>
      <div class="bp-topo"><div class="seg" id="bpOnde"><button data-o="pilar" class="${onde === 'pilar' ? 'ativo' : ''}">Pilar</button><button data-o="viga" class="${onde === 'viga' ? 'ativo' : ''}">Viga</button></div><input id="bpBusca" placeholder="Procurar: W 200, Ue 150, tubo 100, dórica…" value="${esc(est.busca)}"></div>
      <div class="bp-corpo">
        <div class="bp-familias">${GRUPOS_PERFIS.map((g) => `<div class="bp-grupo">${esc(g)}</div>${FAMILIAS.filter((f) => f.grupo === g && (onde === 'pilar' || f.id !== 'ORD')).map((f) => `<button data-f="${f.id}" class="${f.id === fam.id && !busca ? 'ativo' : ''}">${esc(f.nome)}<small>${f.itens.length}</small></button>`).join('')}`).join('')}</div>
        <div class="bp-grade">${itens.map((x) => `<button data-p="${esc(x.id)}" class="${x.id === est.escolhido ? 'ativo' : ''}" title="${esc(x.nome)}">${miniaturaPerfil(perfilPorId(x.id), 56)}<span>${esc(x.nome)}</span>${x.kg ? `<small>${String(x.kg).replace('.', ',')} kg/m</small>` : ''}</button>`).join('') || '<p class="sub">Nada encontrado.</p>'}</div>
        ${info}
      </div>
      <div class="linha-acoes"><button class="botao" data-fechar>Fechar</button><button class="botao primario" id="bpOk"${est.escolhido ? '' : ' disabled'}>${sel.length ? 'Aplicar à seleção' : `Usar na ferramenta ${onde === 'viga' ? 'Viga' : 'Pilar'}`}</button></div>`, (dlg) => {
      dlg.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { est.familia = b.dataset.f; est.busca = ''; desenhar(); }));
      dlg.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { est.escolhido = b.dataset.p; desenhar(); }));
      dlg.querySelectorAll('[data-p]').forEach((b) => (b.ondblclick = () => { est.escolhido = b.dataset.p; aplicar(dlg); }));
      dlg.querySelectorAll('#bpOnde [data-o]').forEach((b) => (b.onclick = () => { onde = b.dataset.o; desenhar(); }));
      const bu = dlg.querySelector('#bpBusca'); bu.oninput = () => { est.busca = bu.value; const pos = bu.selectionStart; desenhar(); const n = document.querySelector('#bpBusca'); n.focus(); n.setSelectionRange(pos, pos); };
      dlg.querySelector('#bpD')?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (v > 0.05 && v < 5) est.D = v; });
      dlg.querySelector('#bpOk').onclick = () => aplicar(dlg);
    });
  };
  const aplicar = (dlg) => {
    const p = perfilPorId(est.escolhido); if (!p) return;
    const D = p.forma === 'ORDEM' ? est.D : null;
    let tid;
    m.operar(`Perfil ${p.nome}`, (d) => {
      tid = tipoDoPerfil(m, d, p.id, onde, D);
      for (const e of sel) if ((onde === 'viga') === (e.cls === 'beam')) d.elements[e.id].type = tid;
    });
    if (!sel.length) { if (onde === 'viga') { app.opcoesViga.type = tid; app.ferramentas.usar('viga'); } else { app.opcoesPilar.type = tid; app.ferramentas.usar('pilar'); } }
    dlg.close(); ui.atualizar();
    app.aviso(sel.length ? `${p.nome} aplicado a ${sel.length} elemento${sel.length > 1 ? 's' : ''}` : `${p.nome}: clique para pôr`);
  };
  desenhar();
}
