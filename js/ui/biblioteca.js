// BIBLIOTECA BIMVOS (janela): procurar, ver, ajustar e pôr objetos — o lugar do GDL do ArchiCAD e do 3D Warehouse
// do SketchUp. Fontes à esquerda; cartões com a prévia; ao lado, os parâmetros, as propriedades e o orçamento do
// objeto escolhido. Editar abre o roteiro (.bvo) com a prévia ao vivo.
import { objetosDa, carregarNoProjeto, salvarMeu, apagarMeu, meusObjetos, propriedadesObjeto, servicosObjeto, objetoDaSelecao, objetoModelo } from '../biblioteca.js';
import { valores, previaSVG, validarObjeto, paraArquivo, deArquivo, TIPOS_PARAM, avaliarObjeto, caixaPecas } from '../bvo.js';
import { fmt, parseNum } from '../math.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FONTES = [['bimvos', 'BIMVOS', 'Objetos de fábrica, paramétricos'], ['projeto', 'No projeto', 'Os tipos já carregados'], ['meus', 'Meus objetos', 'Salvos neste navegador']];

export function abrirBiblioteca(ui, opcoes = {}) {
  const app = ui.app, m = app.modelo;
  const est = (app.estBiblioteca ||= { fonte: 'bimvos', cat: '', busca: '', esc: null, vals: {} });
  if (opcoes.fonte) est.fonte = opcoes.fonte;
  const lista = () => objetosDa(m, est.fonte);
  const desenhar = () => {
    const todos = lista(), cats = [...new Set(todos.map((d) => d.categoria || 'Outros'))].sort();
    const b = est.busca.trim().toLowerCase();
    const itens = todos.filter((d) => (!est.cat || (d.categoria || 'Outros') === est.cat) && (!b || [d.nome, d.categoria, ...(d.tags || [])].join(' ').toLowerCase().includes(b)));
    const def = todos.find((d) => d.id === est.esc) || null;
    ui.abrirDialogo(`<h2>BIBLIOTECA BIMVOS</h2><p class="sub">Objetos paramétricos com classe IFC, propriedades e serviços de orçamento. Escolha, ajuste os parâmetros e ponha no projeto.</p>
      <div class="bp-topo"><input id="bbBusca" placeholder="Procurar: mesa, estante, vaso, ripado…" value="${esc(est.busca)}">
        <button class="botao" id="bbNovo" title="Um objeto novo pelo roteiro (.bvo)">Novo objeto</button>
        <button class="botao" id="bbSel" title="A seleção vira um objeto, como subir para o 3D Warehouse">Salvar a seleção</button>
        <label class="botao" title="Abrir arquivos .bvo">Importar<input type="file" id="bbArq" accept=".bvo,.json" multiple hidden></label>
        ${est.fonte === 'meus' && meusObjetos().length ? '<button class="botao" id="bbExpTudo">Exportar todos</button>' : ''}</div>
      <div class="bb-corpo">
        <div class="bp-familias">${FONTES.map(([k, n, s]) => `<button data-fonte="${k}" class="${k === est.fonte ? 'ativo' : ''}" title="${esc(s)}">${n}<small>${objetosDa(m, k).length}</small></button>`).join('')}
          <div class="bp-grupo">Categorias</div><button data-cat="" class="${!est.cat ? 'ativo' : ''}">Todas<small>${todos.length}</small></button>
          ${cats.map((c) => `<button data-cat="${esc(c)}" class="${c === est.cat ? 'ativo' : ''}">${esc(c)}<small>${todos.filter((d) => (d.categoria || 'Outros') === c).length}</small></button>`).join('')}
          <div class="bp-grupo">Em breve</div><button disabled title="A loja online de objetos BIMVOS e dos fabricantes">Loja BIMVOS<small>…</small></button></div>
        <div class="bp-grade">${itens.length ? itens.map((d) => `<button data-obj="${esc(d.id)}" class="${d.id === est.esc ? 'ativo' : ''}" title="${esc(d.descricao || d.nome)}">${previaSVG(d, undefined, 84)}<span>${esc(d.nome)}</span><small>${esc(d.categoria || '')}</small></button>`).join('') : '<p class="sub">Nada aqui ainda.</p>'}</div>
        ${def ? painel(def) : '<div class="bp-info vazio">Escolha um objeto</div>'}
      </div>
      <div class="linha-acoes"><button class="botao" data-fechar>Fechar</button>${def ? `<button class="botao" id="bbEditar">${est.fonte === 'bimvos' ? 'Ver o roteiro / copiar' : 'Editar o roteiro'}</button><button class="botao primario" id="bbPor">Pôr no projeto</button>` : ''}</div>`, (dlg) => ligar(dlg, def));
  };
  const valsDe = (def) => (est.vals[def.id] ||= {});
  const painel = (def) => {
    let V, erro = null; try { V = valores(def, valsDe(def)); } catch (e) { erro = e.message; V = {}; }
    let med = null; try { const [mn, mx] = caixaPecas(avaliarObjeto(def, V)); med = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]]; } catch (e) { erro ||= e.message; }
    const pr = erro ? {} : propriedadesObjeto(def, V), ss = erro ? [] : servicosObjeto(def, V);
    const campoP = (p) => {
      const v = V[p.k], id = `bbP_${p.k}`;
      if (p.tipo === 'bool') return `<label class="campo"><span>${esc(p.nome || p.k)}</span><select id="${id}" data-k="${p.k}"><option value="0"${!v ? ' selected' : ''}>Não</option><option value="1"${v ? ' selected' : ''}>Sim</option></select></label>`;
      if (p.tipo === 'lista') return `<label class="campo"><span>${esc(p.nome || p.k)}</span><select id="${id}" data-k="${p.k}">${(p.opcoes || []).map((o) => `<option${String(o) === String(v) ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
      if (p.tipo === 'material') return `<label class="campo"><span>${esc(p.nome || p.k)}</span><select id="${id}" data-k="${p.k}">${m.doc.materials.map((x) => `<option value="${x.id}"${x.id === v ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`;
      return `<label class="campo"><span>${esc(p.nome || p.k)}${p.min != null ? ` <small>${fmt(p.min, p.tipo === 'int' ? 0 : 2)}–${fmt(p.max ?? p.min, p.tipo === 'int' ? 0 : 2)}</small>` : ''}</span><input id="${id}" data-k="${p.k}" value="${fmt(v, p.tipo === 'int' ? 0 : 3)}"></label>`;
    };
    return `<div class="bp-info bb-info">${previaSVG(def, V, 150)}<div><b>${esc(def.nome)}</b><small>${esc(def.categoria || '')} · ${esc(def.ifc || 'IfcFurniture')}${def.autor ? ' · ' + esc(def.autor) : ''}</small>
      ${def.descricao ? `<small>${esc(def.descricao)}</small>` : ''}
      ${erro ? `<small class="erro">${esc(erro)}</small>` : ''}
      ${med ? `<div class="bp-dim"><span>L <b>${fmt(med[0])}</b></span><span>P <b>${fmt(med[1])}</b></span><span>A <b>${fmt(med[2])}</b> m</span></div>` : ''}
      <div class="grupo-tit">PARÂMETROS</div>${(def.params || []).map(campoP).join('') || '<small>Sem parâmetros</small>'}
      ${Object.keys(pr).length ? `<div class="grupo-tit">PROPRIEDADES</div>${Object.entries(pr).map(([k, v]) => `<div class="bb-lin"><span>${esc(k)}</span><b>${v == null ? '—' : fmt(v, 2)}</b></div>`).join('')}` : ''}
      ${ss.length ? `<div class="grupo-tit">ORÇAMENTO</div>${ss.map((s) => `<div class="bb-lin"><span>${esc(s.servico)}</span><b>${fmt(s.quantidade, 2)} ${esc(s.unidade)}</b></div>`).join('')}` : ''}
      ${est.fonte === 'meus' ? '<div class="linha-acoes"><button class="botao" id="bbExp">Exportar .bvo</button><button class="botao perigo" id="bbApagar">Apagar</button></div>' : `<div class="linha-acoes"><button class="botao" id="bbExp">Exportar .bvo</button></div>`}</div></div>`;
  };
  const ligar = (dlg, def) => {
    dlg.querySelectorAll('[data-fonte]').forEach((b) => (b.onclick = () => { est.fonte = b.dataset.fonte; est.cat = ''; est.esc = null; desenhar(); }));
    dlg.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { est.cat = b.dataset.cat; desenhar(); }));
    dlg.querySelectorAll('[data-obj]').forEach((b) => { b.onclick = () => { est.esc = b.dataset.obj; desenhar(); }; b.ondblclick = () => { est.esc = b.dataset.obj; por(); }; });
    const bu = dlg.querySelector('#bbBusca'); bu.oninput = () => { est.busca = bu.value; const pos = bu.selectionStart; desenhar(); const n = document.querySelector('#bbBusca'); n.focus(); n.setSelectionRange(pos, pos); };
    dlg.querySelectorAll('[data-k]').forEach((x) => (x.onchange = () => { const p = def.params.find((q) => q.k === x.dataset.k), vs = valsDe(def); vs[p.k] = p.tipo === 'material' || p.tipo === 'lista' ? x.value : p.tipo === 'bool' ? +x.value : parseNum(x.value); desenhar(); }));
    dlg.querySelector('#bbPor')?.addEventListener('click', por);
    dlg.querySelector('#bbEditar')?.addEventListener('click', () => abrirEditor(ui, est.fonte === 'bimvos' ? { ...JSON.parse(JSON.stringify(def)), id: 'MEU-' + def.id.replace(/^BV-/, ''), autor: '', fonte: 'meus' } : def, () => { est.fonte = 'meus'; desenhar(); }));
    dlg.querySelector('#bbNovo').onclick = () => abrirEditor(ui, objetoModelo(), (d) => { est.fonte = 'meus'; est.esc = d.id; desenhar(); });
    dlg.querySelector('#bbSel').onclick = () => {
      const ids = [...app.selecao].filter((id) => m.el(id) && m.el(id).cls !== 'opening');
      if (!ids.length) { app.aviso('Selecione no modelo o que vai virar objeto (formas, peças importadas, objetos)'); return; }
      const nome = prompt('Nome do objeto', 'Meu objeto'); if (!nome) return;
      const d = objetoDaSelecao(m, app.geos, ids, nome); if (!d) { app.aviso('A seleção não tem geometria'); return; }
      salvarMeu(d); est.fonte = 'meus'; est.esc = d.id; app.aviso(`"${nome}" salvo em Meus objetos`); desenhar();
    };
    dlg.querySelector('#bbArq').onchange = async (ev) => {
      let n = 0; for (const f of ev.target.files) { try { for (const d of deArquivo(await f.text())) { const er = validarObjeto(d); if (er.length) { app.aviso(`${f.name}: ${er[0]}`); continue; } salvarMeu(d); n++; } } catch (e) { app.aviso(`${f.name}: ${e.message}`); } }
      if (n) { est.fonte = 'meus'; app.aviso(`${n} objeto(s) importado(s) em Meus objetos`); desenhar(); }
    };
    dlg.querySelector('#bbExp')?.addEventListener('click', () => { const d = { ...def }; delete d._tipo; app.baixar(`${def.id}.bvo`, paraArquivo(d), 'application/json'); });
    dlg.querySelector('#bbExpTudo')?.addEventListener('click', () => app.baixar('meus-objetos-bimvos.bvo', JSON.stringify({ formato: 'bimvos-biblioteca', versao: 1, objetos: meusObjetos() }, null, 2), 'application/json'));
    dlg.querySelector('#bbApagar')?.addEventListener('click', () => { if (confirm(`Apagar "${def.nome}" de Meus objetos? (o que já está no projeto continua)`)) { apagarMeu(def.id); est.esc = null; desenhar(); } });
  };
  // pôr no projeto: carrega a definição (com os valores escolhidos como padrão do tipo) e liga a ferramenta Objeto
  const por = () => {
    const def = lista().find((d) => d.id === est.esc); if (!def) return;
    let tid;
    try {
      m.operar(`Biblioteca: ${def.nome}`, (d) => {
        if (def.simples) { tid = def._tipo; return; }
        tid = carregarNoProjeto(m, d, def);
        const t = d.objectTypes.find((x) => x.id === tid), vs = valsDe(def); if (Object.keys(vs).length) t.valores = { ...vs };
      });
    } catch (e) { app.aviso(e.message); return; }
    document.querySelector('#dlg').close();
    app.opcoesObjeto.type = tid; app.ferramentas.usar('objeto');
    app.aviso(`${def.nome}: clique para pôr · perto da parede encosta · R gira · F espelha`);
  };
  desenhar();
}

// EDITOR DO ROTEIRO (.bvo): o JSON do objeto à esquerda, a prévia e os erros à direita, ao vivo
export function abrirEditor(ui, def, depois = null) {
  const app = ui.app;
  const txt0 = paraArquivo(def).replace(/^\{\n  "formato": "bimvos-objeto",\n  "versao": 1,\n/, '{\n');
  ui.abrirDialogo(`<h2>ROTEIRO DO OBJETO</h2><p class="sub">Parâmetros (A, B, ZZYZX = largura, profundidade, altura) e peças com expressões: caixa, cil, prisma, repetir, se, malha. Partes: solid, leaf (madeira), frame (metal), glass (vidro), veg (vegetação).</p>
    <div class="bb-editor"><textarea id="bbTxt" spellcheck="false">${esc(txt0)}</textarea><div class="bb-prev"><div id="bbPrev"></div><div id="bbErros" class="sub"></div>
    <details class="bb-ajuda"><summary>Como escrever</summary><pre>{ "t": "caixa", "a": ["-A/2", "0", "0"], "b": ["A/2", "B", "ZZYZX"], "parte": "leaf" }
{ "t": "cil", "c": ["0", "B/2"], "r": "0.2", "z0": "0", "z1": "0.4", "n": 24 }
{ "t": "prisma", "pts": [["-A/2","0"],["A/2","0"],["0","B"]], "z0": "0", "z1": "0.1" }
{ "t": "repetir", "n": "prateleiras", "var": "i", "pecas": [ … ] }
{ "t": "se", "cond": "gavetas > 0 && largura > 1", "pecas": [ … ], "senao": [ … ] }
expressões: + − * / % ^, ( ), &lt; &gt; == !=, &amp;&amp; ||, a ? b : c,
min max abs sqrt round floor ceil sin cos tan (graus)
"derivadas": [{ "k": "vao", "v": "(ZZYZX - 0.04) / (n + 1)" }]
"propriedades": { "Área (m²)": "A * B" }
"orcamento": [{ "servico": "…", "unidade": "m²", "quantidade": "A * ZZYZX", "etapa": "13" }]</pre></details></div></div>
    <div class="linha-acoes"><button class="botao" data-fechar>Cancelar</button><button class="botao" id="bbBaixar">Exportar .bvo</button><button class="botao primario" id="bbSalvar">Salvar em Meus objetos</button></div>`, (dlg) => {
    const ta = dlg.querySelector('#bbTxt'), pv = dlg.querySelector('#bbPrev'), er = dlg.querySelector('#bbErros');
    let atual = null;
    const ver = () => {
      try { const d = JSON.parse(ta.value), e = validarObjeto(d); atual = e.length ? null : d; pv.innerHTML = previaSVG(d, undefined, 220); er.innerHTML = e.length ? `<b class="erro">${e.map(esc).join('<br>')}</b>` : `<span class="ok">Tudo certo · ${avaliarObjeto(d, valores(d)).length} peças</span>`; }
      catch (x) { atual = null; er.innerHTML = `<b class="erro">${esc(x.message)}</b>`; }
    };
    let t; ta.oninput = () => { clearTimeout(t); t = setTimeout(ver, 250); };
    ta.onkeydown = (ev) => { if (ev.key === 'Tab') { ev.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); } ev.stopPropagation(); };
    ver();
    dlg.querySelector('#bbSalvar').onclick = () => { ver(); if (!atual) { app.aviso('Corrija os erros antes de salvar'); return; } salvarMeu({ ...atual, fonte: 'meus' });
      // se o objeto já está no projeto, a definição nova vale para ele também (como recarregar o GDL)
      if (app.modelo.doc.objectTypes.some((x) => x.id === atual.id)) app.modelo.operar(`Atualizar ${atual.nome}`, (d) => carregarNoProjeto(app.modelo, d, atual));
      app.aviso(`"${atual.nome}" salvo`); depois ? depois(atual) : document.querySelector('#dlg').close(); };
    dlg.querySelector('#bbBaixar').onclick = () => { ver(); if (atual) app.baixar(`${atual.id}.bvo`, paraArquivo(atual), 'application/json'); };
  });
}
