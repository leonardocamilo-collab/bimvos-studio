// EDITOR DE DETALHE: janela inteira de desenho 2D sobre o recorte do modelo (como a Vista de detalhe do ArchiCAD).
// Ferramentas: V seleção · L linha · P polilinha · R retângulo · H região com trama · T texto · E rótulo · D cota ·
// C componente · F recorte. Encaixa nas pontas (do fundo e do desenho); Shift trava na horizontal/vertical.
import { fundoDetalhe, caixaDetalhe, todosItens, itensDoComponente, COMPONENTES, componente, CANETAS_DETALHE, ESCALAS_DETALHE, novoDetalhe } from '../detalhes.js';
import { desenhoCota } from '../vistas.js';
import { fmt } from '../math.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FERR = [['sel', 'Seleção', 'V'], ['linha', 'Linha', 'L'], ['poli', 'Polilinha', 'P'], ['ret', 'Retângulo', 'R'], ['regiao', 'Região com trama', 'H'], ['texto', 'Texto', 'T'], ['rotulo', 'Rótulo', 'E'], ['cota', 'Cota', 'D'], ['comp', 'Componente', 'C'], ['recorte', 'Recorte', 'F']];

// novo detalhe: escolhe a origem (corte/fachada, planta de um nível, em branco) e abre o editor
export function novoDetalheDialogo(ui, pre = null) {
  const app = ui.app, m = app.modelo, secs = app.secoes();
  const ops = [...secs.map((s) => [`corte|${s.id}`, `${s.kind === 'fachada' ? 'Fachada' : 'Corte'}: ${s.name}`]), ...m.niveisOrdenados().map((l) => [`planta|${l.id}`, `Planta: ${l.name}`]), ['branco|', 'Em branco (desenho livre)']];
  const pad = pre || (app.renderer.modo === 'corte' && app.vistaAtual?.id ? `corte|${app.vistaAtual.id}` : `planta|${app.nivelAtualId}`);
  ui.abrirDialogo(`<h2>NOVO DETALHE CONSTRUTIVO</h2><p class="sub">O fundo vem do modelo e se atualiza sozinho; por cima, você desenha o detalhe (linhas, regiões com trama, textos, rótulos, cotas e componentes). Depois, F recorta a área que vai para a prancha.</p>
    <label class="campo"><span>Origem</span><select id="ndF">${ops.map(([k, n]) => `<option value="${k}"${k === pad ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <label class="campo"><span>Nome</span><input id="ndN" value="Detalhe"></label>
    <label class="campo"><span>Escala</span><select id="ndE">${ESCALAS_DETALHE.map((e) => `<option value="${e}"${e === 10 ? ' selected' : ''}>1:${e}</option>`).join('')}</select></label>
    <div class="linha-acoes"><button class="botao" data-fechar>Cancelar</button><button class="botao primario" id="ndOk">Criar e desenhar</button></div>`, (dlg) => {
    dlg.querySelector('#ndOk').onclick = () => {
      const [tipo, ref] = dlg.querySelector('#ndF').value.split('|');
      let det; m.operar('Novo detalhe', (d) => { det = novoDetalhe(d, tipo === 'branco' ? { tipo: 'branco' } : { tipo, ref }, dlg.querySelector('#ndN').value || 'Detalhe'); det.escala = +dlg.querySelector('#ndE').value; });
      dlg.close(); abrirEditorDetalhe(app, det.id);
    };
  });
}

export function listaDetalhes(ui) {
  const app = ui.app, m = app.modelo, ds = m.doc.detalhes || [];
  ui.abrirDialogo(`<h2>DETALHES CONSTRUTIVOS</h2><p class="sub">${ds.length} detalhe${ds.length === 1 ? '' : 's'}. Para pôr numa prancha: Pranchas → escolha a prancha → Pôr uma vista.</p>
    <div class="lista-det">${ds.map((x) => `<div><b>${esc(x.numero)}</b><span>${esc(x.nome)}</span><small>1:${x.escala} · ${x.fonte?.tipo === 'corte' ? 'do corte' : x.fonte?.tipo === 'planta' ? 'da planta' : 'em branco'} · ${(x.itens || []).length} itens</small><button class="botao mini-bt" data-ab="${x.id}">Abrir</button><button class="botao mini-bt" data-ap="${x.id}">Apagar</button></div>`).join('') || '<p class="sub">Nenhum ainda.</p>'}</div>
    <div class="linha-acoes"><button class="botao" data-fechar>Fechar</button><button class="botao primario" id="ldNovo">Novo detalhe…</button></div>`, (dlg) => {
    dlg.querySelectorAll('[data-ab]').forEach((b) => (b.onclick = () => { dlg.close(); abrirEditorDetalhe(app, b.dataset.ab); }));
    dlg.querySelectorAll('[data-ap]').forEach((b) => (b.onclick = () => { m.operar('Apagar detalhe', (d) => { d.detalhes = d.detalhes.filter((x) => x.id !== b.dataset.ap); for (const f of d.sheets || []) f.vistas = f.vistas.filter((v) => !(v.tipo === 'detalhe' && v.ref === b.dataset.ap)); }); listaDetalhes(ui); }));
    dlg.querySelector('#ldNovo').onclick = () => novoDetalheDialogo(ui);
  });
}

export function abrirEditorDetalhe(app, detId) {
  const m = app.modelo, ui = app.ui;
  let box = document.querySelector('#editorDetalhe');
  if (!box) { box = document.createElement('div'); box.id = 'editorDetalhe'; box.className = 'editor-detalhe'; document.body.appendChild(box); }
  box.hidden = false;
  const D = () => (m.doc.detalhes || []).find((x) => x.id === detId);
  const st = { f: 'sel', k: 120, pan: [0, 0], pts: [], sel: null, opc: { caneta: 'media', tracejado: '', trama: 'T-ALV', fundo: '', comp: 'isolamento', prm: {}, txt: 'Texto', tam: 0.02, rot: 0 }, cache: null };
  const commit = (nome, fn) => { m.operar(nome, (d) => fn(d.detalhes.find((x) => x.id === detId), d)); desenhar(); };
  const fundo = () => { const v = `${m.versao}|${JSON.stringify(D().fonte)}`; if (st.cache?.v !== v) st.cache = { v, f: fundoDetalhe(m, app.geos, { ...D(), caixa: null }, app.secoes()) }; return st.cache.f; };
  box.innerHTML = `<div class="ed-topo"><b>DETALHE</b><input id="edNome" class="ed-nome"><select id="edEsc">${ESCALAS_DETALHE.map((e) => `<option value="${e}">1:${e}</option>`).join('')}</select><span id="edFonte" class="ed-fonte"></span>
      <span class="ed-esp"></span><button class="botao mini-bt" id="edEnq">Enquadrar</button><button class="botao mini-bt" id="edPrancha">Pôr na prancha</button><button class="botao mini-bt" id="edPdf">PDF</button><button class="botao mini-bt" id="edDxf">DXF</button><button class="botao primario" id="edFechar">Fechar</button></div>
    <div class="ed-corpo"><nav class="ed-ferr">${FERR.map(([k, n, t]) => `<button data-f="${k}" title="${n} (${t})"><b>${t}</b><span>${n}</span></button>`).join('')}</nav>
      <div class="ed-tela" id="edTela"><svg id="edSvg"></svg><div class="ed-status" id="edStatus"></div></div>
      <aside class="ed-props" id="edProps"></aside></div>`;
  const svg = box.querySelector('#edSvg'), tela = box.querySelector('#edTela');
  const W = () => tela.clientWidth, H = () => tela.clientHeight;
  const tx = (p) => [W() / 2 + st.pan[0] + p[0] * st.k, H() / 2 + st.pan[1] - p[1] * st.k], mundo = (x, y) => [(x - W() / 2 - st.pan[0]) / st.k, -(y - H() / 2 - st.pan[1]) / st.k];
  const enquadrar = () => { const cx = caixaDetalhe(D(), fundo()), w = cx[1][0] - cx[0][0] || 1, h = cx[1][1] - cx[0][1] || 1; st.k = Math.min((W() - 80) / w, (H() - 80) / h); const c = [(cx[0][0] + cx[1][0]) / 2, (cx[0][1] + cx[1][1]) / 2]; st.pan = [-c[0] * st.k, c[1] * st.k]; desenhar(); };
  const pontosEncaixe = () => { const f = fundo(), out = []; for (const l of f.linhas) out.push(l[0], l[1]); for (const c of f.cortes) out.push(...c.pts); for (const it of todosItens(D())) out.push(...[it.a, it.b, it.p, it.q, ...(it.pts || [])].filter(Boolean)); return out; };
  const encaixar = (x, y, ev) => {
    let p = mundo(x, y), alvo = null, melhor = 11;
    for (const q of pontosEncaixe()) { const t = tx(q), d = Math.hypot(t[0] - x, t[1] - y); if (d < melhor) { melhor = d; alvo = q; } }
    if (alvo) p = [...alvo];
    const ult = st.pts[st.pts.length - 1];
    if (ev?.shiftKey && ult) { if (Math.abs(p[0] - ult[0]) > Math.abs(p[1] - ult[1])) p = [p[0], ult[1]]; else p = [ult[0], p[1]]; }
    else if (!alvo) p = p.map((v) => Math.round(v * 1000) / 1000); // milímetro
    return { p, alvo: !!alvo };
  };
  const linhaSvg = (a, b, cls, extra = '') => { const A = tx(a), B = tx(b); return `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" class="${cls}"${extra}/>`; };
  const poliSvg = (pts, fechada, cls, extra = '') => `<${fechada ? 'polygon' : 'polyline'} points="${pts.map((p) => tx(p).map((v) => v.toFixed(1)).join(',')).join(' ')}" class="${cls}"${extra}/>`;
  const largura = (it) => Math.max(0.6, (CANETAS_DETALHE[it.caneta || 'media'] || 0.25) * st.k * (D().escala / 1000) * 3.2);
  const itemSvg = (it, sel) => {
    const sw = ` stroke-width="${largura(it).toFixed(2)}"${it.tracejado ? ' stroke-dasharray="6 3"' : ''}`, cls = 'ed-it' + (sel ? ' sel' : '');
    if (it.t === 'linha') return linhaSvg(it.a, it.b, cls, sw);
    if (it.t === 'poli') return poliSvg(it.pts, it.fechada, cls + (it.trama ? ' tramado' : ''), sw + (it.fundo ? ` style="fill:${it.fundo}"` : it.trama && it.fechada ? ' style="fill:url(#hach)"' : ''));
    if (it.t === 'texto') { const p = tx(it.p); return `<text x="${p[0]}" y="${p[1]}" class="${cls} ed-txt" font-size="${Math.max(8, (it.tam || 0.02) * st.k).toFixed(1)}" text-anchor="${it.alinha === 'centro' ? 'middle' : it.alinha === 'direita' ? 'end' : 'start'}">${esc(it.txt)}</text>`; }
    if (it.t === 'rotulo') {
      const pts = [it.a, ...(it.pts || []), it.q], dir = it.q[0] >= it.a[0] ? 1 : -1, ls = String(it.txt || '').split('|'), tam = it.tam || 0.02, L = Math.max(...ls.map((s) => s.length)) * tam * 0.55;
      const q = tx(it.q), A = tx(it.a);
      return poliSvg([...pts, [it.q[0] + dir * L, it.q[1]]], false, cls + ' fino', '') + `<circle cx="${A[0]}" cy="${A[1]}" r="2.6" class="ed-ponta"/>` + ls.map((s, i) => `<text x="${q[0] + dir * 4}" y="${q[1] - 3 - (ls.length - 1 - i) * tam * 1.45 * st.k}" class="ed-txt" font-size="${Math.max(8, tam * st.k).toFixed(1)}" text-anchor="${dir > 0 ? 'start' : 'end'}">${esc(s)}</text>`).join('');
    }
    if (it.t === 'cota') { const kc = D().escala / 50, dc = desenhoCota(it.a, it.b, it.off ?? 0.25 * kc, kc); if (!dc) return ''; const p = tx(dc.texto), v = dc.valor * 100; return dc.segs.map(([a, b]) => linhaSvg(a, b, cls + ' ed-cota')).join('') + `<text x="${p[0]}" y="${p[1]}" class="ed-txt ed-cota" font-size="11" text-anchor="middle" transform="rotate(${(-dc.ang * 180) / Math.PI} ${p[0]} ${p[1]})">${v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)}</text>`; }
    if (it.t === 'comp') return itensDoComponente(it).map((x) => itemSvg({ ...x }, sel)).join('');
    return '';
  };
  const desenhar = () => {
    const det = D(); if (!det) { fechar(); return; }
    box.querySelector('#edNome').value = det.nome; box.querySelector('#edEsc').value = String(det.escala);
    box.querySelector('#edFonte').textContent = `${det.numero} · ${det.fonte?.tipo === 'corte' ? 'corte ' + (app.secoes().find((s) => s.id === det.fonte.ref)?.name || '') : det.fonte?.tipo === 'planta' ? 'planta ' + (m.nivel(det.fonte.ref)?.name || '') : 'em branco'}`;
    const f = fundo();
    let h = `<defs><pattern id="hach" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#666" stroke-width="0.8"/></pattern></defs>`;
    h += f.cortes.map((c) => poliSvg(c.pts, true, 'ed-corte')).join('') + f.linhas.map((l) => linhaSvg(l[0], l[1], l[2] ? 'ed-fundo vidro' : 'ed-fundo')).join('');
    if (det.caixa) { const [a, b] = det.caixa; h += poliSvg([a, [b[0], a[1]], b, [a[0], b[1]]], true, 'ed-recorte'); }
    h += (det.itens || []).map((it, i) => itemSvg(it, st.sel === i)).join('');
    // prévia da ferramenta
    if (st.pts.length && st.mouse) {
      const P = [...st.pts, st.mouse], o = st.opc;
      if (st.f === 'linha' || st.f === 'cota') h += linhaSvg(P[0], P[1], 'ed-prev');
      if (st.f === 'poli' || st.f === 'regiao' || st.f === 'rotulo') h += poliSvg(P, false, 'ed-prev');
      if (st.f === 'ret' || st.f === 'recorte') { const [a, b] = [P[0], P[1]]; h += poliSvg([a, [b[0], a[1]], b, [a[0], b[1]]], true, 'ed-prev'); }
      void o;
    }
    if (st.f === 'comp' && st.mouse) h += itemSvg({ t: 'comp', comp: st.opc.comp, prm: st.opc.prm, p: st.mouse, rot: st.opc.rot }, false).replace(/class="ed-it/g, 'class="ed-prev ed-it');
    if (st.mira) { const t = tx(st.mira); h += `<rect x="${t[0] - 4}" y="${t[1] - 4}" width="8" height="8" class="ed-mira"/>`; }
    svg.innerHTML = h;
    props();
  };
  const props = () => {
    const P = box.querySelector('#edProps'), o = st.opc, det = D(), it = st.sel != null ? det.itens[st.sel] : null;
    const tramas = (m.doc.atributos?.tramas || []).filter((t) => t.tipo !== 'vazio');
    const selC = (id, val, ops) => `<select id="${id}">${ops.map(([k, n]) => `<option value="${k}"${String(k) === String(val ?? '') ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    const comuns = (alvo) => `<label class="campo"><span>Caneta</span>${selC('epCan', alvo.caneta || 'media', [['fina', 'Fina 0,13'], ['media', 'Média 0,25'], ['grossa', 'Grossa 0,50'], ['extra', 'Extra 0,70']])}</label>
      <label class="campo"><span>Linha</span>${selC('epTr', alvo.tracejado || '', [['', 'Contínua'], ['tracejada', 'Tracejada (impermeabilização, oculto)'], ['traco-ponto', 'Traço-ponto (eixo)']])}</label>`;
    let h = '';
    if (it) {
      h = `<div class="grupo-tit">SELECIONADO · ${{ linha: 'LINHA', poli: 'POLILINHA', texto: 'TEXTO', rotulo: 'RÓTULO', cota: 'COTA', comp: (componente(it.comp)?.nome || '').toUpperCase() }[it.t] || ''}</div>` + (it.t !== 'texto' && it.t !== 'rotulo' ? comuns(it) : '');
      if (it.t === 'poli' && it.fechada) h += `<label class="campo"><span>Trama</span>${selC('epTrama', it.trama || '', [['', 'Sem'], ...tramas.map((t) => [t.id, t.nome])])}</label><label class="campo"><span>Fundo</span><input type="color" id="epFundo" value="${it.fundo || '#ffffff'}"></label>`;
      if (it.t === 'texto' || it.t === 'rotulo') h += `<label class="campo"><span>Texto (| quebra a linha)</span><input id="epTxt" value="${esc(it.txt)}"></label><label class="campo"><span>Altura (m no detalhe)</span><input id="epTam" value="${fmt(it.tam || 0.02, 3)}"></label>`;
      if (it.t === 'comp') h += componente(it.comp).params.map(([k, n, pad]) => `<label class="campo"><span>${esc(n)} (m)</span><input data-prm="${k}" value="${fmt(it.prm?.[k] ?? pad, 3)}"></label>`).join('') + `<label class="campo"><span>Giro (°)</span><input id="epRot" value="${fmt(it.rot || 0, 0)}"></label><label class="campo"><span>Espelhar</span>${selC('epEsp', it.esp ? '1' : '', [['', 'Não'], ['1', 'Sim']])}</label>`;
      h += '<div class="linha-acoes"><button class="botao perigo" id="epApagar">Apagar (Del)</button></div>';
    } else if (st.f === 'comp') {
      h = `<div class="grupo-tit">COMPONENTES DE DETALHE</div><div class="ed-comps">${COMPONENTES.map((c) => `<button data-comp="${c.id}" class="${c.id === o.comp ? 'ativo' : ''}">${esc(c.nome)}</button>`).join('')}</div>` +
        componente(o.comp).params.map(([k, n, pad]) => `<label class="campo"><span>${esc(n)} (m)</span><input data-prm="${k}" value="${fmt(o.prm[k] ?? pad, 3)}"></label>`).join('') + `<p class="sub">Clique para pôr · R gira 90° · o tamanho muda depois, selecionando.</p>`;
    } else if (['linha', 'poli', 'ret', 'regiao'].includes(st.f)) {
      h = `<div class="grupo-tit">${{ linha: 'LINHA', poli: 'POLILINHA', ret: 'RETÂNGULO', regiao: 'REGIÃO COM TRAMA' }[st.f]}</div>` + comuns(o) + (st.f === 'regiao' || st.f === 'ret' ? `<label class="campo"><span>Trama</span>${selC('epTrama', o.trama, [['', 'Sem'], ...tramas.map((t) => [t.id, t.nome])])}</label>` : '') +
        `<p class="sub">${st.f === 'poli' || st.f === 'regiao' ? 'Clique os vértices · Enter ou duplo clique termina' : 'Dois cliques'} · Shift trava na horizontal/vertical · encaixa nas pontas.</p>`;
    } else if (st.f === 'texto' || st.f === 'rotulo') h = `<div class="grupo-tit">${st.f === 'texto' ? 'TEXTO' : 'RÓTULO'}</div><label class="campo"><span>Texto (| quebra a linha)</span><input id="epTxt" value="${esc(o.txt)}"></label><label class="campo"><span>Altura (m no detalhe)</span><input id="epTam" value="${fmt(o.tam, 3)}"></label><p class="sub">${st.f === 'rotulo' ? 'Clique na ponta, nas quebras e no texto · Enter termina' : 'Clique onde vai o texto'}</p>`;
    else if (st.f === 'cota') h = '<div class="grupo-tit">COTA</div><p class="sub">Dois cliques · o detalhe é cotado em centímetros.</p>';
    else if (st.f === 'recorte') h = '<div class="grupo-tit">RECORTE</div><p class="sub">Arraste o retângulo do que vai para a prancha. Sem recorte, vai o detalhe inteiro.</p><div class="linha-acoes"><button class="botao" id="epSemRec">Tirar o recorte</button></div>';
    else h = `<div class="grupo-tit">${esc(det.numero)} · ${esc(det.nome)}</div><p class="sub">${(det.itens || []).length} itens desenhados. Escolha uma ferramenta à esquerda ou clique num item para editar. Rolagem aproxima; botão do meio (ou espaço + arrastar) move.</p>` +
      (det.fonte?.tipo !== 'branco' ? `<div class="grupo-tit">MARCA NA ${det.fonte?.tipo === 'planta' ? 'PLANTA' : 'VISTA DE ORIGEM'}</div><label class="campo"><span>Marca</span>${selC('epMarca', det.marca === false ? '0' : '1', [['1', 'Mostrar (precisa do recorte, F)'], ['0', 'Ocultar']])}</label><label class="campo"><span>Bolha</span>${selC('epMarcaLado', det.marcaLado || 'nordeste', [['nordeste', 'Acima à direita'], ['noroeste', 'Acima à esquerda'], ['sudeste', 'Abaixo à direita'], ['sudoeste', 'Abaixo à esquerda']])}</label><p class="sub">Duplo clique na marca (na planta ou no corte) abre este detalhe.</p>` : '');
    P.innerHTML = h;
    const mudar = (fn) => { if (it) commit('Editar item do detalhe', (d2) => fn(d2.itens[st.sel])); else { fn(o); props(); } };
    P.querySelector('#epCan')?.addEventListener('change', (e) => mudar((x) => { x.caneta = e.target.value; }));
    P.querySelector('#epTr')?.addEventListener('change', (e) => mudar((x) => { x.tracejado = e.target.value || undefined; }));
    P.querySelector('#epTrama')?.addEventListener('change', (e) => mudar((x) => { x.trama = e.target.value || undefined; }));
    P.querySelector('#epFundo')?.addEventListener('change', (e) => mudar((x) => { x.fundo = e.target.value === '#ffffff' ? undefined : e.target.value; }));
    P.querySelector('#epTxt')?.addEventListener('change', (e) => mudar((x) => { x.txt = e.target.value; }));
    P.querySelector('#epTam')?.addEventListener('change', (e) => { const v = parseFloat(e.target.value.replace(',', '.')); if (v > 0) mudar((x) => { x.tam = v; }); });
    P.querySelector('#epRot')?.addEventListener('change', (e) => mudar((x) => { x.rot = parseFloat(e.target.value.replace(',', '.')) || 0; }));
    P.querySelector('#epEsp')?.addEventListener('change', (e) => mudar((x) => { x.esp = e.target.value === '1'; }));
    P.querySelectorAll('[data-prm]').forEach((inp) => (inp.onchange = () => { const v = parseFloat(inp.value.replace(',', '.')); if (!isFinite(v)) return; mudar((x) => { (x.prm ||= {})[inp.dataset.prm] = v; }); }));
    P.querySelectorAll('[data-comp]').forEach((b) => (b.onclick = () => { o.comp = b.dataset.comp; o.prm = {}; props(); }));
    P.querySelector('#epApagar')?.addEventListener('click', apagarSel);
    P.querySelector('#epMarca')?.addEventListener('change', (ev) => commit('Marca do detalhe', (d2) => { d2.marca = ev.target.value === '1' ? undefined : false; }));
    P.querySelector('#epMarcaLado')?.addEventListener('change', (ev) => commit('Marca do detalhe', (d2) => { d2.marcaLado = ev.target.value; }));
    P.querySelector('#epSemRec')?.addEventListener('click', () => commit('Tirar recorte', (d2) => { d2.caixa = null; }));
  };
  const apagarSel = () => { if (st.sel == null) return; const i = st.sel; st.sel = null; commit('Apagar item do detalhe', (d2) => { d2.itens.splice(i, 1); }); };
  const usar = (f) => { st.f = f; st.pts = []; st.sel = null; box.querySelectorAll('.ed-ferr [data-f]').forEach((b) => b.classList.toggle('ativo', b.dataset.f === f)); desenhar(); };
  const acrescentar = (it) => commit('Desenhar no detalhe', (d2) => { d2.itens ||= []; d2.itens.push(it); });
  const terminar = () => {
    const o = st.opc, P = st.pts;
    if ((st.f === 'poli' || st.f === 'regiao') && P.length >= 2) acrescentar({ t: 'poli', pts: P, fechada: st.f === 'regiao', caneta: o.caneta, tracejado: o.tracejado || undefined, trama: st.f === 'regiao' ? o.trama || undefined : undefined });
    if (st.f === 'rotulo' && P.length >= 2) acrescentar({ t: 'rotulo', a: P[0], pts: P.slice(1, -1), q: P[P.length - 1], txt: o.txt, tam: o.tam });
    st.pts = []; desenhar();
  };
  // seleção: o item mais perto do clique (em pixels)
  const distSeg = (p, a, b) => { const A = tx(a), B = tx(b), dx = B[0] - A[0], dy = B[1] - A[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / l)); return Math.hypot(p[0] - A[0] - t * dx, p[1] - A[1] - t * dy); };
  const escolher = (x, y) => {
    let melhor = null, dm = 8;
    (D().itens || []).forEach((it, i) => {
      const prim = it.t === 'comp' ? itensDoComponente(it) : [it];
      for (const q of prim) {
        const segs = q.t === 'linha' || q.t === 'cota' ? [[q.a, q.b]] : q.pts ? q.pts.map((p, k) => [p, q.pts[(k + 1) % q.pts.length]]).slice(0, q.fechada ? undefined : -1) : [];
        if (q.t === 'rotulo') segs.push(...[q.a, ...(q.pts || []), q.q].map((p, k, arr) => [p, arr[k + 1]]).slice(0, -1));
        for (const [a, b] of segs) { const d = distSeg([x, y], a, b); if (d < dm) { dm = d; melhor = i; } }
        if ((q.t === 'texto') && q.p) { const t = tx(q.p), d = Math.hypot(t[0] - x, t[1] - y); if (d < 14 && d < dm) { dm = d; melhor = i; } }
      }
    });
    return melhor;
  };
  const xy = (ev) => { const r = tela.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  let arr = null;
  tela.onpointerdown = (ev) => {
    const [x, y] = xy(ev);
    if (ev.button === 1 || st.espaco) { arr = { tipo: 'pan', x: ev.clientX, y: ev.clientY, pan: [...st.pan] }; return; }
    const { p } = encaixar(x, y, ev), o = st.opc;
    if (st.f === 'sel') { st.sel = escolher(x, y); if (st.sel != null) arr = { tipo: 'mover', p0: p, antes: JSON.stringify(D().itens[st.sel]) }; desenhar(); return; }
    if (st.f === 'texto') { acrescentar({ t: 'texto', p, txt: o.txt, tam: o.tam }); return; }
    if (st.f === 'comp') { acrescentar({ t: 'comp', comp: o.comp, prm: { ...o.prm }, p, rot: o.rot }); return; }
    st.pts.push(p);
    if ((st.f === 'linha' || st.f === 'cota') && st.pts.length === 2) { const [a, b] = st.pts; acrescentar(st.f === 'linha' ? { t: 'linha', a, b, caneta: o.caneta, tracejado: o.tracejado || undefined } : { t: 'cota', a, b, off: 0.25 * D().escala / 50 }); st.pts = []; }
    else if ((st.f === 'ret' || st.f === 'recorte') && st.pts.length === 2) {
      const [a, b] = st.pts, q = [[Math.min(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.max(a[1], b[1])]];
      if (st.f === 'recorte') commit('Recorte do detalhe', (d2) => { d2.caixa = q; });
      else acrescentar({ t: 'poli', pts: [q[0], [q[1][0], q[0][1]], q[1], [q[0][0], q[1][1]]], fechada: true, caneta: o.caneta, tracejado: o.tracejado || undefined, trama: o.trama || undefined });
      st.pts = [];
    } else desenhar();
  };
  tela.onpointermove = (ev) => {
    const [x, y] = xy(ev);
    if (arr?.tipo === 'pan') { st.pan = [arr.pan[0] + ev.clientX - arr.x, arr.pan[1] + ev.clientY - arr.y]; desenhar(); return; }
    const e = encaixar(x, y, ev); st.mouse = e.p; st.mira = e.alvo ? e.p : null;
    if (arr?.tipo === 'mover' && st.sel != null) { // arrasta o item (ao vivo; grava ao soltar)
      const it = D().itens[st.sel], base = JSON.parse(arr.antes), dx = e.p[0] - arr.p0[0], dy = e.p[1] - arr.p0[1], T = (q) => q && [q[0] + dx, q[1] + dy];
      Object.assign(it, { ...base, a: T(base.a), b: T(base.b), p: T(base.p), q: T(base.q), pts: base.pts?.map(T) }); arr.moveu = true;
    }
    const ult = st.pts[st.pts.length - 1];
    box.querySelector('#edStatus').textContent = `x ${fmt(e.p[0], 3)}  y ${fmt(e.p[1], 3)}${ult ? `  ·  ${fmt(Math.hypot(e.p[0] - ult[0], e.p[1] - ult[1]) * 100, 1)} cm` : ''}${e.alvo ? '  ·  na ponta' : ''}`;
    desenhar();
  };
  tela.onpointerup = () => {
    if (arr?.tipo === 'mover' && arr.moveu) { const agora = JSON.stringify(D().itens[st.sel]), i = st.sel; Object.assign(D().itens[i], JSON.parse(arr.antes)); commit('Mover item do detalhe', (d2) => { d2.itens[i] = JSON.parse(agora); }); }
    arr = null;
  };
  tela.ondblclick = () => terminar();
  tela.onwheel = (ev) => { ev.preventDefault(); const [x, y] = xy(ev), p0 = mundo(x, y), f = Math.exp(-ev.deltaY * 0.0015); st.k = Math.max(5, Math.min(40000, st.k * f)); const t = tx(p0); st.pan = [st.pan[0] + x - t[0], st.pan[1] + y - t[1]]; desenhar(); };
  // teclado: o editor segura as teclas enquanto está aberto (não vão para o modelo)
  const teclas = (ev) => {
    if (box.hidden) return;
    if (ev.target.closest?.('input,select,textarea')) { if (ev.key === 'Escape') ev.target.blur(); ev.stopPropagation(); return; }
    ev.stopPropagation(); ev.preventDefault();
    const k = ev.key.toLowerCase();
    if ((ev.ctrlKey || ev.metaKey) && k === 'z') { if (ev.shiftKey) m.redo?.(); else m.undo(); app.modeloMudou(); desenhar(); return; }
    if (ev.key === ' ') { st.espaco = true; return; }
    if (ev.key === 'Escape') { if (st.pts.length) { st.pts = []; desenhar(); } else if (st.sel != null) { st.sel = null; desenhar(); } else usar('sel'); return; }
    if (ev.key === 'Enter') { terminar(); return; }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { apagarSel(); return; }
    if (k === 'r' && st.f === 'comp') { st.opc.rot = ((st.opc.rot || 0) + 90) % 360; desenhar(); return; }
    const f = FERR.find((x) => x[2].toLowerCase() === k); if (f) usar(f[0]);
  };
  const soltaEsp = (ev) => { if (ev.key === ' ') st.espaco = false; };
  window.addEventListener('keydown', teclas, true); window.addEventListener('keyup', soltaEsp, true);
  const fechar = () => { box.hidden = true; window.removeEventListener('keydown', teclas, true); window.removeEventListener('keyup', soltaEsp, true); app.pedirDesenho(); };
  box.querySelectorAll('.ed-ferr [data-f]').forEach((b) => (b.onclick = () => usar(b.dataset.f)));
  box.querySelector('#edFechar').onclick = fechar;
  box.querySelector('#edEnq').onclick = enquadrar;
  box.querySelector('#edNome').onchange = (e) => commit('Nome do detalhe', (d2) => { d2.nome = e.target.value; });
  box.querySelector('#edEsc').onchange = (e) => commit('Escala do detalhe', (d2) => { d2.escala = +e.target.value; });
  box.querySelector('#edPdf').onclick = () => app.exportarDetalhePDF(detId);
  box.querySelector('#edDxf').onclick = () => app.exportarDetalheDXF(detId);
  box.querySelector('#edPrancha').onclick = () => { fechar(); app.detalheNaPrancha(detId); };
  usar('sel');
  requestAnimationFrame(enquadrar);
}
