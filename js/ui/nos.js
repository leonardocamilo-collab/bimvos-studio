// EDITOR DE NÓS (como a tela do Grasshopper), numa gaveta embaixo do desenho: o resultado aparece vivo no 3D.
// Paleta à esquerda (Entrada, Lógica, Geometria, Componente); nós com portas; fios de saída → entrada.
// Arraste o título para mover, arraste de uma saída (●) a uma entrada para ligar, clique numa entrada ligada para soltar.

import { pontoDoModelo } from '../pontosModelo.js';
import { TIPOS, CATEGORIAS, novoNo, avaliar, resumo, EXEMPLOS, exemplo, assar } from '../parametrico.js';
import { fmt } from '../math.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COR = { Entrada: '#0a84ff', 'Matemática': '#ff9f0a', Listas: '#ff375f', 'Lógica': '#bf5af2', Geometria: '#30b0c7', NURBS: '#5e5ce6', Componente: '#8fd400', BIM: '#1b1a1a' };

export function abrirNos(app, elId) {
  const m = app.modelo, el = m.el(elId);
  if (!el || el.cls !== 'param') return;
  const gid = el.grafo;
  const box = $('#nos');
  const st = { pan: [0, 0], sel: null, arrasto: null, fio: null, multi: new Set() };
  const G = () => m.doc.grafos[gid];
  const commit = (nome, fn) => m.operar(nome, (d) => fn(d.grafos[gid], d));

  box.hidden = false;
  document.body.classList.add('com-nos');
  app.renderer.desloc = 0.45; app.renderer.precisa = true;
  box.innerHTML = `<div class="nos-topo">
      <b>NÓS PARAMÉTRICOS</b><input class="nos-nome" value="${esc(G().nome || el.name)}" aria-label="Nome da definição">
      <label class="nos-ex">Exemplo <select id="nosEx"><option value="">escolha…</option>${EXEMPLOS.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
      <span class="nos-info" id="nosInfo"></span>
      <button class="botao pequeno" id="nosPrevia" title="Prévia: o resultado vivo do paramétrico no modelo (depois de assar ela some; ligue de novo para comparar)">Prévia</button><button class="botao pequeno nos-assar" id="nosAssar" title="Assar (o Bake do Grasshopper): o resultado vira elementos de verdade — pilares, paredes, lajes, massas, objetos e cada brise, painel ou peça — com classe IFC e quantitativos. Assar de novo substitui">Assar no modelo</button>
      <button class="botao pequeno" id="nosAgrupar" title="Shift + clique nos nós para escolher vários; o grupo é uma moldura com nome que move junto (como o Grupo do Grasshopper)">Agrupar</button><button class="botao pequeno" id="nosCentro" title="Centralizar">Centro</button><button class="botao pequeno primario" id="nosFechar">Fechar</button></div>
    <div class="nos-corpo"><aside class="nos-paleta">${CATEGORIAS.map((c) => `<div class="nos-cat"><i style="background:${COR[c]}"></i>${c.toUpperCase()}</div>` +
      Object.entries(TIPOS).filter(([, t]) => t.cat === c).map(([k, t]) => `<button data-add="${k}">${esc(t.nome)}</button>`).join('')).join('')}</aside>
      <div class="nos-tela" id="nosTela"><svg class="nos-fios" id="nosFios"></svg><div class="nos-camada" id="nosCamada"></div></div></div>`;
  const tela = $('#nosTela'), camada = $('#nosCamada'), svg = $('#nosFios');

  const opcoesRef = (tipo, val) => {
    const els = m.elementos.filter((e) => e.cls === (tipo === 'parede' ? 'wall' : 'nurbs') && (tipo !== 'parede' || Math.abs(e.bulge || 0) < 1e-4));
    return `<option value="">(escolha)</option>` + els.map((e) => {
      const rot = tipo === 'parede' ? `${e.id} · ${m.nivel(e.level).name} · ${fmt(Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]))} m` : `${e.id} · ${e.forma} ${fmt(e.w)} × ${fmt(e.d)}`;
      return `<option value="${e.id}"${e.id === val ? ' selected' : ''}>${esc(rot)}</option>`;
    }).join('');
  };
  const campo = (no, [k, rot, tipo, , extra]) => {
    const v = no.p[k];
    if (tipo === 'deslizar') return `<label class="nos-p nos-desl"><span>${rot}</span><input type="range" data-p="${k}" min="${no.p.min}" max="${no.p.max}" step="${no.p.passo || 1}" value="${v}"><b>${fmt(+v, (no.p.passo || 1) < 1 ? 2 : 0)}</b></label>`;
    if (tipo === 'sel') return `<label class="nos-p"><span>${rot}</span><select data-p="${k}">${extra.map(([o, n]) => `<option value="${o}"${String(o) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    if (tipo === 'doc') return `<label class="nos-p"><span>${rot}</span><select data-p="${k}"><option value="">(o primeiro)</option>${(m.doc[extra] || []).map((t) => `<option value="${t.id}"${t.id === v ? ' selected' : ''}>${esc(t.name || t.nome || t.id)}</option>`).join('')}</select></label>`;
    if (tipo === 'nivel') return `<label class="nos-p"><span>${rot}</span><select data-p="${k}"><option value="">(o mais baixo)</option>${m.niveisOrdenados().map((l) => `<option value="${l.id}"${l.id === v ? ' selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>`;
    if (tipo === 'contorno') return `<label class="nos-p nos-ref"><select data-p="${k}"><option value="">(escolha)</option>${m.elementos.filter((e) => e.pts && ['mass', 'slab', 'zone', 'lote', 'pad', 'roof'].includes(e.cls)).map((e) => `<option value="${e.id}"${e.id === v ? ' selected' : ''}>${esc(`${e.id} · ${e.name || e.cls}`)}</option>`).join('')}</select></label>`;
    if (tipo === 'liga') return v ? `<div class="nos-liga">● preso a <b>${esc(v)}</b> <button data-soltar="${k}" title="Soltar: o ponto fica onde está">soltar</button></div>` : `<div class="nos-liga livre">Arraste a alça no modelo · solte num ponto de um elemento para prender</div>`;
    if (tipo === 'elemento') return `<label class="nos-p nos-ref"><select data-p="${k}"><option value="">(escolha)</option>${m.elementos.filter((e) => e.pts || (e.a && e.b) || e.p).filter((e) => !['anot', 'dim', 'section', 'camera', 'param'].includes(e.cls)).map((e) => `<option value="${e.id}"${e.id === v ? ' selected' : ''}>${esc(`${e.id} · ${e.name || e.cls}`)}</option>`).join('')}</select></label>`;
    if (tipo === 'parede' || tipo === 'nurbs') return `<label class="nos-p nos-ref"><select data-p="${k}">${opcoesRef(tipo, v)}</select></label>`;
    return `<label class="nos-p"><span>${rot}</span><input data-p="${k}" value="${esc(v)}"></label>`;
  };

  const desenhar = () => {
    const g = G(), { saidas, erros } = avaliar(m, g);
    camada.style.transform = `translate(${st.pan[0]}px, ${st.pan[1]}px)`;
    camada.innerHTML = g.nos.map((no) => {
      const T = TIPOS[no.tipo], out = saidas.get(no.id) || {};
      const ligado = (ent) => g.fios.some((f) => f.para === no.id && f.ent === ent);
      return `<div class="no${st.sel === no.id ? ' sel' : ''}${st.multi.has(no.id) ? ' multi' : ''}${erros[no.id] ? ' erro' : ''}" data-no="${no.id}" style="left:${no.x}px;top:${no.y}px">
        <div class="no-cab" style="--cor:${COR[T.cat]}"><span>${esc(T.nome)}</span><button class="no-x" title="Apagar o nó">×</button></div>
        <div class="no-portas"><div class="no-ent">${T.entradas.map(([k, r]) => `<div class="porta ent${ligado(k) ? ' ligada' : ''}" data-no="${no.id}" data-porta="${k}" title="${ligado(k) ? 'Clique para soltar o fio' : 'Entrada'}"><i></i>${esc(r)}</div>`).join('')}</div>
        <div class="no-sai">${T.saidas.map(([k, r]) => `<div class="porta sai" data-no="${no.id}" data-porta="${k}"><small>${esc(resumo(out[k]))}</small>${esc(r)}<i></i></div>`).join('')}</div></div>
        <div class="no-params">${T.params.filter(([k]) => !(no.tipo === 'numero' && ['min', 'max', 'passo'].includes(k)) || st.sel === no.id).map((p) => campo(no, p)).join('')}</div>
        ${erros[no.id] ? `<div class="no-erro">${esc(erros[no.id])}</div>` : ''}</div>`;
    }).join('');
    const geo = app.geos.get(elId);
    $('#nosInfo').textContent = `${g.nos.length} nós · ${g.fios.length} fios · ${geo?.pecas ?? 0} peças no modelo`;
    ligar();
    requestAnimationFrame(() => { grupos(); fios(); });
  };
  // grupos de nós: moldura com nome em volta dos nós (arrastar o título move o grupo; × desfaz)
  const CORES_G = ['#bfff03', '#0a84ff', '#ff9f0a', '#bf5af2', '#30b0c7', '#ff375f'];
  const grupos = () => {
    camada.querySelectorAll('.nos-grupo').forEach((x) => x.remove());
    for (const gr of G().grupos || []) {
      const ds = gr.nos.map((id) => camada.querySelector(`.no[data-no="${id}"]`)).filter(Boolean); if (!ds.length) continue;
      const x0 = Math.min(...ds.map((d) => d.offsetLeft)) - 14, y0 = Math.min(...ds.map((d) => d.offsetTop)) - 34, x1 = Math.max(...ds.map((d) => d.offsetLeft + d.offsetWidth)) + 14, y1 = Math.max(...ds.map((d) => d.offsetTop + d.offsetHeight)) + 14;
      const f = document.createElement('div'); f.className = 'nos-grupo'; f.dataset.g = gr.id;
      Object.assign(f.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }); f.style.setProperty('--gcor', gr.cor || '#bfff03');
      f.innerHTML = `<div class="nos-grupo-cab"><input value="${esc(gr.nome)}" aria-label="Nome do grupo"><button title="Desfazer o grupo">×</button></div>`;
      camada.prepend(f);
      const cab = f.querySelector('.nos-grupo-cab');
      cab.onmousedown = (ev) => { if (ev.target.closest('input,button')) return; ev.preventDefault(); st.arrastoG = { id: gr.id, x0: ev.clientX, y0: ev.clientY, pos: gr.nos.map((id) => { const n = G().nos.find((q) => q.id === id); return n ? [id, n.x, n.y] : null; }).filter(Boolean), moveu: false }; };
      f.querySelector('input').onchange = (ev) => { const v = ev.target.value.trim() || 'Grupo'; commit('Nome do grupo', (g) => { g.grupos.find((x) => x.id === gr.id).nome = v; }); };
      f.querySelector('button').onclick = () => { commit('Desfazer grupo', (g) => { g.grupos = g.grupos.filter((x) => x.id !== gr.id); }); desenhar(); };
    }
  };

  const centroPorta = (no, porta, dir) => {
    const elp = camada.querySelector(`.porta.${dir}[data-no="${no}"][data-porta="${porta}"] i`);
    if (!elp) return null;
    const r = elp.getBoundingClientRect(), t = tela.getBoundingClientRect();
    return [r.left + r.width / 2 - t.left, r.top + r.height / 2 - t.top];
  };
  const curva = (a, b) => { const dx = Math.max(40, Math.abs(b[0] - a[0]) / 2); return `M${a[0]},${a[1]} C${a[0] + dx},${a[1]} ${b[0] - dx},${b[1]} ${b[0]},${b[1]}`; };
  const fios = () => {
    const g = G();
    let h = '';
    for (const f of g.fios) { const a = centroPorta(f.de, f.sai, 'sai'), b = centroPorta(f.para, f.ent, 'ent'); if (a && b) h += `<path d="${curva(a, b)}"/>`; }
    if (st.fio) h += `<path class="tmp" d="${curva(st.fio.a, st.fio.b)}"/>`;
    svg.innerHTML = h;
  };

  // muda um parâmetro: ao arrastar o deslizador, o modelo atualiza na hora; ao soltar, vira um passo do desfazer
  let antes = null;
  const ligar = () => {
    camada.querySelectorAll('.no').forEach((d) => {
      const id = d.dataset.no;
      d.onmousedown = (ev) => {
        if (ev.shiftKey && !ev.target.closest('input,select,.porta,button')) { if (st.multi.has(id)) st.multi.delete(id); else st.multi.add(id); if (st.sel && !st.multi.has(st.sel)) st.multi.add(st.sel); st.sel = id; desenhar(); return; }
        if (st.sel !== id && !ev.target.closest('input,select,.porta,button')) { st.sel = id; if (!st.multi.has(id)) st.multi.clear(); desenhar(); } };
      d.querySelector('.no-cab').onmousedown = (ev) => {
        if (ev.target.closest('button')) return;
        ev.preventDefault();
        const no = G().nos.find((n) => n.id === id);
        st.arrasto = { id, x0: ev.clientX, y0: ev.clientY, nx: no.x, ny: no.y, moveu: false };
      };
      d.querySelector('.no-x').onclick = () => { commit('Apagar nó', (g) => { g.nos = g.nos.filter((n) => n.id !== id); g.fios = g.fios.filter((f) => f.de !== id && f.para !== id); for (const gr of g.grupos || []) gr.nos = gr.nos.filter((x) => x !== id); g.grupos = (g.grupos || []).filter((gr) => gr.nos.length); }); desenhar(); };
      d.querySelectorAll('[data-p]').forEach((inp) => {
        const k = inp.dataset.p;
        const val = () => (inp.type === 'range' || (TIPOS[G().nos.find((n) => n.id === id).tipo].params.find((p) => p[0] === k)?.[2] === 'num') ? parseFloat(String(inp.value).replace(',', '.')) : inp.value);
        if (inp.type === 'range') {
          inp.oninput = () => {
            const no = m.doc.grafos[gid].nos.find((n) => n.id === id);
            if (antes == null) antes = no.p[k];
            no.p[k] = val();
            inp.nextElementSibling.textContent = fmt(+inp.value, (no.p.passo || 1) < 1 ? 2 : 0);
            app.modeloMudou();
            atualizarResumos();
          };
          inp.onchange = () => { const v = val(), no = m.doc.grafos[gid].nos.find((n) => n.id === id); if (antes != null) no.p[k] = antes; antes = null; commit('Parâmetro', (g) => { g.nos.find((n) => n.id === id).p[k] = v; }); desenhar(); };
        } else inp.onchange = () => { const v = val(); if (typeof v === 'number' && isNaN(v)) return; commit('Parâmetro', (g) => { g.nos.find((n) => n.id === id).p[k] = v; }); desenhar(); };
      });
    });
    camada.querySelectorAll('[data-soltar]').forEach((bt) => (bt.onclick = () => {
      const id = bt.closest('.no').dataset.no, k = bt.dataset.soltar;
      commit('Soltar o ponto', (g, d) => { const no = g.nos.find((n) => n.id === id), q = pontoDoModelo(m, no.p[k]); if (q) { no.p.x = q[0]; no.p.y = q[1]; } no.p[k] = ''; });
      desenhar();
    }));
    camada.querySelectorAll('.porta.sai i').forEach((p) => (p.onmousedown = (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      const pt = p.parentElement, a = centroPorta(pt.dataset.no, pt.dataset.porta, 'sai');
      st.fio = { de: pt.dataset.no, sai: pt.dataset.porta, a, b: a };
    }));
    camada.querySelectorAll('.porta.ent').forEach((p) => (p.onclick = () => {
      if (!p.classList.contains('ligada')) return;
      commit('Soltar fio', (g) => { g.fios = g.fios.filter((f) => !(f.para === p.dataset.no && f.ent === p.dataset.porta)); });
      desenhar();
    }));
  };
  // só os resumos (durante o arraste do deslizador)
  const atualizarResumos = () => {
    const { saidas } = avaliar(m, G());
    camada.querySelectorAll('.porta.sai').forEach((p) => { const s = p.querySelector('small'); if (s) s.textContent = resumo((saidas.get(p.dataset.no) || {})[p.dataset.porta]); });
    $('#nosInfo').textContent = `${G().nos.length} nós · ${G().fios.length} fios · ${app.geos.get(elId)?.pecas ?? 0} peças no modelo`;
  };

  // arrastos (nó, fio, tela)
  const mover = (ev) => {
    if (st.arrastoG) {
      const a = st.arrastoG, dx = ev.clientX - a.x0, dy = ev.clientY - a.y0; a.moveu = true;
      for (const [id, x, y] of a.pos) { const no = m.doc.grafos[gid].nos.find((n) => n.id === id); no.x = x + dx; no.y = y + dy; const d = camada.querySelector(`.no[data-no="${id}"]`); if (d) { d.style.left = no.x + 'px'; d.style.top = no.y + 'px'; } }
      const f = camada.querySelector(`.nos-grupo[data-g="${a.id}"]`); if (f) { f.style.transform = `translate(${dx}px, ${dy}px)`; }
      fios(); return;
    }
    if (st.arrasto) {
      const a = st.arrasto, no = m.doc.grafos[gid].nos.find((n) => n.id === a.id);
      no.x = a.nx + ev.clientX - a.x0; no.y = a.ny + ev.clientY - a.y0; a.moveu = true;
      const d = camada.querySelector(`.no[data-no="${a.id}"]`); if (d) { d.style.left = no.x + 'px'; d.style.top = no.y + 'px'; }
      fios();
    } else if (st.fio) { const t = tela.getBoundingClientRect(); st.fio.b = [ev.clientX - t.left, ev.clientY - t.top]; fios(); }
    else if (st.panA) { st.pan = [st.panA.px + ev.clientX - st.panA.x, st.panA.py + ev.clientY - st.panA.y]; camada.style.transform = `translate(${st.pan[0]}px, ${st.pan[1]}px)`; fios(); }
  };
  const soltar = (ev) => {
    if (st.arrastoG) {
      const a = st.arrastoG; st.arrastoG = null;
      if (a.moveu) { const fim = a.pos.map(([id]) => { const n = G().nos.find((q) => q.id === id); return [id, n.x, n.y]; }); for (const [id, x, y] of a.pos) { const n = G().nos.find((q) => q.id === id); n.x = x; n.y = y; }
        commit('Mover grupo', (g) => { for (const [id, x, y] of fim) { const n = g.nos.find((q) => q.id === id); if (n) { n.x = x; n.y = y; } } }); desenhar(); }
      return;
    }
    if (st.arrasto) {
      const a = st.arrasto, no = m.doc.grafos[gid].nos.find((n) => n.id === a.id);
      if (a.moveu) { const x = no.x, y = no.y; no.x = a.nx; no.y = a.ny; commit('Mover nó', (g) => { const n = g.nos.find((q) => q.id === a.id); n.x = x; n.y = y; }); }
      st.arrasto = null;
    }
    if (st.fio) {
      const alvo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.porta.ent');
      const f = st.fio; st.fio = null;
      if (alvo && alvo.dataset.no !== f.de) commit('Ligar fio', (g) => { g.fios = g.fios.filter((x) => !(x.para === alvo.dataset.no && x.ent === alvo.dataset.porta)); g.fios.push({ de: f.de, sai: f.sai, para: alvo.dataset.no, ent: alvo.dataset.porta }); });
      desenhar();
    }
    st.panA = null;
  };
  tela.onmousedown = (ev) => { if (ev.target === tela || ev.target === svg || ev.target === camada) { st.panA = { x: ev.clientX, y: ev.clientY, px: st.pan[0], py: st.pan[1] }; if (st.sel) { st.sel = null; desenhar(); } } };
  window.addEventListener('mousemove', mover);
  window.addEventListener('mouseup', soltar);

  box.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => {
    const r = tela.getBoundingClientRect(), x = r.width / 2 - st.pan[0] - 90 + (Math.random() * 40 - 20), y = r.height / 2 - st.pan[1] - 60 + (Math.random() * 40 - 20);
    const no = novoNo(b.dataset.add, Math.round(x), Math.round(y));
    commit('Novo nó', (g) => { g.nos.push(no); });
    st.sel = no.id; desenhar();
  }));
  $('#nosEx').onchange = (ev) => {
    const k = ev.target.value; if (!k) return;
    const parede = m.elementos.find((e) => e.cls === 'wall' && Math.abs(e.bulge || 0) < 1e-4)?.id, nurbs = m.elementos.find((e) => e.cls === 'nurbs')?.id;
    const g = exemplo(k, { parede: G().nos.find((n) => n.tipo === 'parede')?.p.ref || parede, nurbs });
    commit('Exemplo', (gg, d) => { d.grafos[gid] = g; d.elements[elId].name = g.nome; });
    box.querySelector('.nos-nome').value = g.nome;
    st.pan = [0, 0]; desenhar();
  };
  box.querySelector('.nos-nome').onchange = (ev) => { const v = ev.target.value.trim() || 'Paramétrico'; commit('Nome', (g, d) => { g.nome = v; d.elements[elId].name = v; }); };
  $('#nosAgrupar').onclick = () => {
    const ids = [...st.multi].filter((id) => G().nos.some((n) => n.id === id));
    if (ids.length < 2) { app.aviso('Shift + clique em dois ou mais nós para agrupar'); return; }
    const n = (G().grupos || []).length;
    commit('Agrupar nós', (g) => { g.grupos ||= []; for (const gr of g.grupos) gr.nos = gr.nos.filter((x) => !ids.includes(x)); g.grupos = g.grupos.filter((gr) => gr.nos.length); g.grupos.push({ id: 'G' + Date.now().toString(36), nome: `Grupo ${n + 1}`, cor: CORES_G[n % CORES_G.length], nos: ids }); });
    st.multi.clear(); desenhar();
  };
  $('#nosCentro').onclick = () => { st.pan = [0, 0]; desenhar(); };
  $('#nosAssar').onclick = () => {
    let r = null;
    m.operar('Assar no modelo', (d) => { r = assar(m, d, elId); });
    app.aviso(r.criados ? `Assado: ${r.criados} elementos no modelo${r.apagados ? ` (substituíram ${r.apagados})` : ''}. A prévia foi desligada; o paramétrico continua vivo: mude e asse de novo` : 'Nada para assar: ligue um nó que gere geometria (Componente, NURBS ou BIM)');
    desenhar();
  };
  $('#nosPrevia').onclick = () => { m.operar('Prévia BIM', (d) => { d.elements[elId].previaBIM = d.elements[elId].previaBIM === false; }); app.aviso(m.el(elId).previaBIM === false ? 'Prévia escondida (os elementos assados ficam)' : 'Prévia ligada: o resultado vivo aparece junto dos assados'); };
  $('#nosFechar').onclick = () => fechar();
  const fechar = () => {
    box.hidden = true; document.body.classList.remove('com-nos');
    app.renderer.desloc = 0; app.renderer.precisa = true;
    window.removeEventListener('mousemove', mover); window.removeEventListener('mouseup', soltar);
    app.ui.editorNos = null; app.ui.atualizar();
  };
  app.ui.editorNos = { fechar, desenhar, elId, ocupado: () => antes != null || !!st.arrasto || !!st.fio || !!app.arrastoAlca || !m.el(elId) };
  desenhar();
}
