// GESTOR DE ATRIBUTOS (ArchiCAD: Opções → Atributos do Elemento + Gestor de Atributos), numa janela com abas:
// Canetas · Tramas · Materiais · Zonas · Vistas do modelo · Sobreposição · Propriedades · Classificação · Transferir.
// Todo campo tem data-p="caminho.dentro.de.doc" e data-t (txt | num | cor | bool | lista); a mudança vira uma operação desfazível.

import { fmt, parseNum } from '../math.js';
import { PAPEIS, OPCOES_MVO, ESTADOS_REFORMA, linhasTrama, atributosPadrao, lerTabelaClassificacao } from '../atributos.js';
import { CLASSES } from '../model.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ABAS = [['canetas', 'Canetas'], ['tramas', 'Tramas'], ['materiais', 'Materiais'], ['zonas', 'Zonas'], ['mvo', 'Vistas do modelo'], ['sobre', 'Sobreposição'], ['props', 'Propriedades'], ['classif', 'Classificação'], ['transferir', 'Transferir']];
const ALCANCE = [['', 'Todos os elementos', []], ['paredes', 'Paredes', ['wall']], ['lajes', 'Lajes', ['slab']], ['estrutura', 'Pilares e vigas', ['column', 'beam']], ['construcao', 'Paredes, lajes e estrutura', ['wall', 'slab', 'column', 'beam']],
  ['esquadrias', 'Esquadrias e cortinas', ['opening', 'curtain', 'skylight']], ['objetos', 'Objetos', ['object']], ['ambientes', 'Ambientes', ['zone']]];

// lê e grava "a.b.0.c"
const pegar = (o, p) => p.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
function por(o, p, v) { const ks = p.split('.'); const ult = ks.pop(); const alvo = ks.reduce((x, k) => (x[k] ??= {}), o); alvo[ult] = v; }

const ent = (p, v, t = 'txt', extra = '') => t === 'cor' ? `<input type="color" data-p="${p}" data-t="cor" value="${esc(v || '#000000')}" ${extra}>`
  : t === 'bool' ? `<input type="checkbox" data-p="${p}" data-t="bool"${v ? ' checked' : ''} ${extra}>`
  : `<input data-p="${p}" data-t="${t}" value="${esc(t === 'num' && v != null ? fmt(v, 2) : v ?? '')}" ${extra}>`;
const selP = (p, ops, v) => `<select data-p="${p}" data-t="txt">${ops.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;

// amostra da trama (40 × 24 px, a 1:50 → k = 20 mm/m e 1 px = 0,25 mm)
function amostra(t, cor = '#333') {
  const W = 40, H = 24, k = 4; // 4 px por mm de papel
  if (!t || t.tipo === 'vazio') return `<svg class="amostra" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff" stroke="#bbb"/></svg>`;
  if (t.tipo === 'cheio') return `<svg class="amostra" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${cor}"/></svg>`;
  const segs = linhasTrama([[0, 0], [W, 0], [W, H], [0, H]], t, 1 / k); // coordenadas em px; 1 mm de papel = k px
  return `<svg class="amostra" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff" stroke="#bbb"/>${segs.map(([a, b]) => `<line x1="${a[0].toFixed(1)}" y1="${(H - a[1]).toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${(H - b[1]).toFixed(1)}" stroke="${cor}" stroke-width="0.6"/>`).join('')}</svg>`;
}

export function abrirGestorAtributos(ui, aba = 'canetas', sel = {}) {
  const app = ui.app, m = app.modelo, d = m.doc, at = d.atributos;
  const reabrir = (a = aba, s = sel) => abrirGestorAtributos(ui, a, s);
  let corpo = '';
  if (aba === 'canetas') {
    const i = Math.max(0, at.canetas.findIndex((c) => c.id === sel.canetas)), cs = at.canetas[i];
    corpo = `<div class="linha-acoes esq">${selLocal('selCan', at.canetas, cs.id)}<button class="botao" data-acao-at="dupCan">Duplicar</button></div>
      <label class="campo"><span>Nome do conjunto</span>${ent(`atributos.canetas.${i}.nome`, cs.nome)}</label>
      <table class="tabela at-tab"><thead><tr><th>Papel</th><th>Cor</th><th>Peso (mm)</th></tr></thead><tbody>${PAPEIS.map(([k, n]) => `<tr><td>${esc(n)}</td><td>${ent(`atributos.canetas.${i}.papeis.${k}.cor`, cs.papeis[k]?.cor, 'cor')}</td><td>${k === 'poche' || k === 'ambiente' || k === 'texto' ? '—' : ent(`atributos.canetas.${i}.papeis.${k}.peso`, cs.papeis[k]?.peso, 'num', 'class="curto"')}</td></tr>`).join('')}</tbody></table>
      <p class="sub">O peso é em milímetros no papel, igual em qualquer escala. Use na barra de baixo (ícone da caneta) ou na prancha.</p>`;
  }
  if (aba === 'tramas') {
    corpo = `<table class="tabela at-tab"><thead><tr><th></th><th>Nome</th><th>Linhas (ângulo° · espaço mm)</th></tr></thead><tbody>${at.tramas.map((t, i) => `<tr><td>${amostra(t)}</td><td>${ent(`atributos.tramas.${i}.nome`, t.nome)}</td><td>${t.tipo === 'linhas' ? t.linhas.map((L, j) => `<span class="par">${ent(`atributos.tramas.${i}.linhas.${j}.ang`, L.ang, 'num', 'class="curto"')}${ent(`atributos.tramas.${i}.linhas.${j}.esp`, L.esp, 'num', 'class="curto"')}</span>`).join('') : `<em>${t.tipo}</em>`}</td></tr>`).join('')}</tbody></table>
      <div class="linha-acoes esq"><button class="botao" data-acao-at="novaTrama">Nova trama diagonal</button></div>`;
  }
  if (aba === 'materiais') {
    const tramas = at.tramas.map((t) => [t.id, t.nome]);
    corpo = `<table class="tabela at-tab"><thead><tr><th>Cor</th><th>Nome</th><th>Trama de corte</th><th>Prioridade</th><th>Categoria</th></tr></thead><tbody>${d.materials.map((x, i) => `<tr><td>${ent(`materials.${i}.color`, x.color, 'cor')}</td><td>${ent(`materials.${i}.name`, x.name)}</td><td>${selP(`materials.${i}.trama`, tramas, x.trama)}</td><td>${ent(`materials.${i}.priority`, x.priority, 'num', 'class="curto"')}</td><td>${ent(`materials.${i}.category`, x.category)}</td></tr>`).join('')}</tbody></table>
      <p class="sub">Maior prioridade corta a menor nas junções. A trama é a que aparece no corte em planta com as Vistas do modelo "com a trama do material". Composições e perfis ficam em Projeto → Tipos.</p>`;
  }
  if (aba === 'zonas') {
    corpo = `<table class="tabela at-tab"><thead><tr><th>Cor</th><th>Categoria</th><th>Código</th></tr></thead><tbody>${d.zoneCats.map((z, i) => `<tr><td>${ent(`zoneCats.${i}.cor`, z.cor, 'cor')}</td><td>${ent(`zoneCats.${i}.nome`, z.nome)}</td><td><code>${esc(z.id)}</code></td></tr>`).join('')}</tbody></table>
      <div class="linha-acoes esq"><button class="botao" data-acao-at="novaZona">Nova categoria</button></div>`;
  }
  if (aba === 'mvo') {
    const i = Math.max(0, at.mvo.findIndex((c) => c.id === sel.mvo)), v = at.mvo[i];
    corpo = `<div class="linha-acoes esq">${selLocal('selMvo', at.mvo, v.id)}<button class="botao" data-acao-at="dupMvo">Duplicar</button></div>
      <label class="campo"><span>Nome</span>${ent(`atributos.mvo.${i}.nome`, v.nome)}</label>
      ${OPCOES_MVO.map(([k, n, tipo]) => `<label class="campo"><span>${esc(n)}</span>${tipo === 'bool' ? ent(`atributos.mvo.${i}.op.${k}`, v.op[k], 'bool') : selP(`atributos.mvo.${i}.op.${k}`, tipo, v.op[k])}</label>`).join('')}
      <p class="sub">Uma combinação muda o que aparece e com quanto detalhe, sem mexer no modelo: a mesma planta sai como estudo, aprovação ou executivo.</p>`;
  }
  if (aba === 'sobre') {
    const i = Math.max(0, at.sobreposicoes.findIndex((c) => c.id === sel.sobre)), s = at.sobreposicoes[i];
    const clsOps = [['', 'Qualquer'], ...Object.entries(CLASSES).filter(([k]) => !['dim', 'section', 'anot', 'guia', 'grid'].includes(k)).map(([k, c]) => [k, c.plural || c.nome])];
    corpo = `<div class="linha-acoes esq">${selLocal('selSobre', at.sobreposicoes, s.id)}<button class="botao" data-acao-at="dupSobre">Duplicar</button></div>
      <label class="campo"><span>Nome da combinação</span>${ent(`atributos.sobreposicoes.${i}.nome`, s.nome)}</label>
      <div class="grupo-tit">REGRAS (a de baixo ganha)</div>
      <table class="tabela at-tab"><thead><tr><th>Usa</th><th>Regra</th><th>Se a classe é</th><th>Externa</th><th>Reforma</th><th>Estrutural</th><th>Fundo</th><th>Linha</th></tr></thead><tbody>${at.regras.map((r, j) => `<tr>
        <td><input type="checkbox" data-regra="${r.id}"${s.regras.includes(r.id) ? ' checked' : ''}></td><td>${ent(`atributos.regras.${j}.nome`, r.nome)}</td>
        <td>${selP(`atributos.regras.${j}.se.cls`, r.se.cls?.length > 1 ? [['__varias', `${r.se.cls.length} classes (construção)`], ...clsOps] : clsOps, r.se.cls?.length > 1 ? '__varias' : r.se.cls?.[0] || '')}</td>
        <td>${selP(`atributos.regras.${j}.se.externa`, [['', '—'], ['true', 'sim'], ['false', 'não']], r.se.externa == null ? '' : String(r.se.externa))}</td>
        <td>${selP(`atributos.regras.${j}.se.reforma`, [['', '—'], ...ESTADOS_REFORMA], r.se.reforma || '')}</td>
        <td>${selP(`atributos.regras.${j}.se.estrutural`, [['', '—'], ['true', 'sim'], ['false', 'não']], r.se.estrutural == null ? '' : String(r.se.estrutural))}</td>
        <td>${ent(`atributos.regras.${j}.entao.cor`, r.entao.cor || '#ffffff', 'cor')}</td><td>${ent(`atributos.regras.${j}.entao.linha`, r.entao.linha || '#000000', 'cor')}</td></tr>`).join('')}</tbody></table>
      <div class="linha-acoes esq"><button class="botao" data-acao-at="novaRegra">Nova regra</button></div>
      <p class="sub">Marque a reforma de cada elemento na barra de informações (A construir · Existente · A demolir). Na combinação Reforma, as cores seguem a convenção das prefeituras: existente em cinza, demolir em amarelo, construir em vermelho.</p>`;
  }
  if (aba === 'props') {
    corpo = `<table class="tabela at-tab"><thead><tr><th>Nome</th><th>Grupo</th><th>Tipo</th><th>Opções (lista)</th><th>Vale para</th></tr></thead><tbody>${at.propriedades.map((p, i) => {
      const alc = (ALCANCE.find(([, , cls]) => cls.join() === (p.classes || []).join()) || ALCANCE[0])[0];
      return `<tr><td>${ent(`atributos.propriedades.${i}.nome`, p.nome)}</td><td>${ent(`atributos.propriedades.${i}.grupo`, p.grupo)}</td>
        <td>${selP(`atributos.propriedades.${i}.tipo`, [['texto', 'Texto'], ['numero', 'Número'], ['bool', 'Sim/Não'], ['lista', 'Lista']], p.tipo)}</td>
        <td>${p.tipo === 'lista' ? `<input data-p="atributos.propriedades.${i}.opcoes" data-t="lista" value="${esc((p.opcoes || []).join('; '))}">` : '—'}</td>
        <td><select data-alcance="${i}">${ALCANCE.map(([k, n]) => `<option value="${k}"${k === alc ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></td></tr>`;
    }).join('')}</tbody></table>
      <div class="linha-acoes esq"><button class="botao" data-acao-at="novaProp">Nova propriedade</button></div>
      <p class="sub">As propriedades aparecem em Informações do elemento e vão para o IFC no conjunto BIMVOS_Propriedades.</p>`;
  }
  if (aba === 'classif') {
    const i = Math.max(0, at.classificacoes.findIndex((c) => c.id === sel.classif)), s = at.classificacoes[i];
    corpo = `<div class="linha-acoes esq">${selLocal('selClassif', at.classificacoes, s.id)}<button class="botao" data-acao-at="novaClassif">Novo sistema</button></div>
      <label class="campo"><span>Nome</span>${ent(`atributos.classificacoes.${i}.nome`, s.nome)}</label>
      <label class="campo"><span>Edição</span>${ent(`atributos.classificacoes.${i}.edicao`, s.edicao)}</label>
      <label class="campo"><span>Importar tabela</span><input type="file" id="atImpClassif" accept=".csv,.txt,.xml"></label>
      <p class="sub">CSV com "código;nome" por linha, ou o XML de classificação exportado do ArchiCAD. A tabela da NBR 15965 é da ABNT; importe a que a sua empresa ou o contratante usa (3E Elementos, 3R Resultados, 4A Espaços).</p>
      <div class="tabela-rolar"><table class="tabela"><tbody>${s.itens.slice(0, 200).map(([c, n]) => `<tr><td><code>${esc(c)}</code></td><td>${esc(n)}</td></tr>`).join('') || '<tr><td>Sem itens ainda.</td></tr>'}</tbody></table></div>
      <p class="sub">${s.itens.length} itens${s.itens.length > 200 ? ' (mostrando 200)' : ''}. Classifique cada elemento em Informações → Classificação; vai para o IFC como IfcClassificationReference.</p>`;
  }
  if (aba === 'transferir') {
    corpo = `<p class="sub">Leve os atributos deste projeto para outro (como o Gestor de Atributos do ArchiCAD): canetas, tramas, vistas do modelo, sobreposições, propriedades, classificações, materiais e categorias de zona.</p>
      <div class="linha-acoes esq"><button class="botao primario" data-acao-at="exportar">Exportar atributos (.json)</button><label class="botao">Importar atributos…<input type="file" id="atImp" accept=".json" hidden></label><button class="botao" data-acao-at="padrao">Voltar ao padrão do BIMVOS</button></div>`;
  }
  ui.abrirDialogo(`<h2>GESTOR DE ATRIBUTOS</h2><div class="abas-dlg at-abas">${ABAS.map(([k, n]) => `<button class="${k === aba ? 'ativo' : ''}" data-at-aba="${k}">${n}</button>`).join('')}</div><div class="at-corpo">${corpo}</div>
    <div class="linha-acoes"><button class="botao" data-fechar>Fechar</button></div>`, (dlg) => {
    dlg.classList.add('largo');
    dlg.querySelectorAll('[data-at-aba]').forEach((b) => (b.onclick = () => reabrir(b.dataset.atAba)));
    const mudar = (rot, fn) => { m.operar(rot, fn); reabrir(); };
    dlg.querySelectorAll('[data-p]').forEach((x) => (x.onchange = () => {
      const p = x.dataset.p, t = x.dataset.t;
      let v = t === 'bool' ? x.checked : x.value;
      if (t === 'num') { v = parseNum(v); if (isNaN(v)) return; }
      if (t === 'lista') v = String(v).split(/[;,]/).map((s) => s.trim()).filter(Boolean);
      if (/\.se\.(externa|estrutural)$/.test(p)) v = v === '' ? null : v === 'true';
      if (/\.se\.(reforma)$/.test(p) && v === '') v = null;
      if (/\.se\.cls$/.test(p)) { if (v === '__varias') return; v = v ? [v] : null; }
      mudar('Atributos', (doc) => { por(doc, p, v); if (/\.se\./.test(p)) { const se = pegar(doc, p.replace(/\.[^.]+$/, '')); for (const k of Object.keys(se)) if (se[k] == null) delete se[k]; } });
    }));
    const selL = (id, k) => { const s = dlg.querySelector('#' + id); if (s) s.onchange = () => reabrir(aba, { ...sel, [k]: s.value }); };
    selL('selCan', 'canetas'); selL('selMvo', 'mvo'); selL('selSobre', 'sobre'); selL('selClassif', 'classif');
    dlg.querySelectorAll('[data-regra]').forEach((x) => (x.onchange = () => {
      const i = Math.max(0, at.sobreposicoes.findIndex((c) => c.id === sel.sobre));
      mudar('Regras da sobreposição', (doc) => { const s = doc.atributos.sobreposicoes[i]; s.regras = doc.atributos.regras.map((r) => r.id).filter((rid) => (rid === x.dataset.regra ? x.checked : s.regras.includes(rid))); });
    }));
    dlg.querySelectorAll('[data-alcance]').forEach((x) => (x.onchange = () => mudar('Alcance da propriedade', (doc) => { doc.atributos.propriedades[+x.dataset.alcance].classes = [...(ALCANCE.find(([k]) => k === x.value)?.[2] || [])]; })));
    const novoId = (pre, lista) => { let n = lista.length + 1; while (lista.some((x) => x.id === `${pre}-${n}`)) n++; return `${pre}-${n}`; };
    const acoes = {
      dupCan: () => { const i = Math.max(0, at.canetas.findIndex((c) => c.id === sel.canetas)); const id = novoId('CN', at.canetas); m.operar('Duplicar canetas', (doc) => doc.atributos.canetas.push({ ...JSON.parse(JSON.stringify(doc.atributos.canetas[i])), id, nome: doc.atributos.canetas[i].nome + ' (cópia)' })); reabrir(aba, { ...sel, canetas: id }); },
      dupMvo: () => { const i = Math.max(0, at.mvo.findIndex((c) => c.id === sel.mvo)); const id = novoId('MV', at.mvo); m.operar('Duplicar vista do modelo', (doc) => doc.atributos.mvo.push({ ...JSON.parse(JSON.stringify(doc.atributos.mvo[i])), id, nome: doc.atributos.mvo[i].nome + ' (cópia)' })); reabrir(aba, { ...sel, mvo: id }); },
      dupSobre: () => { const i = Math.max(0, at.sobreposicoes.findIndex((c) => c.id === sel.sobre)); const id = novoId('SG', at.sobreposicoes); m.operar('Duplicar sobreposição', (doc) => doc.atributos.sobreposicoes.push({ ...JSON.parse(JSON.stringify(doc.atributos.sobreposicoes[i])), id, nome: doc.atributos.sobreposicoes[i].nome + ' (cópia)' })); reabrir(aba, { ...sel, sobre: id }); },
      novaTrama: () => mudar('Nova trama', (doc) => doc.atributos.tramas.push({ id: novoId('T', doc.atributos.tramas), nome: 'Nova trama', tipo: 'linhas', linhas: [{ ang: 45, esp: 1.5 }] })),
      novaZona: () => mudar('Nova categoria de zona', (doc) => doc.zoneCats.push({ id: novoId('cat', doc.zoneCats), nome: 'Nova categoria', cor: '#eeeeee' })),
      novaRegra: () => mudar('Nova regra', (doc) => doc.atributos.regras.push({ id: novoId('R', doc.atributos.regras), nome: 'Nova regra', se: { cls: ['wall'] }, entao: { cor: '#bfff03' } })),
      novaProp: () => mudar('Nova propriedade', (doc) => doc.atributos.propriedades.push({ id: novoId('PR', doc.atributos.propriedades), nome: 'Nova propriedade', grupo: 'Geral', tipo: 'texto', classes: [] })),
      novaClassif: () => { const id = novoId('CL', at.classificacoes); m.operar('Novo sistema de classificação', (doc) => doc.atributos.classificacoes.push({ id, nome: 'Novo sistema', edicao: '', itens: [] })); reabrir(aba, { ...sel, classif: id }); },
      exportar: () => { app.baixar(app.nomeArquivo('_atributos.json'), JSON.stringify({ format: 'bimvos-atributos', atributos: d.atributos, materials: d.materials, zoneCats: d.zoneCats }, null, 1), 'application/json'); },
      padrao: () => mudar('Atributos padrão', (doc) => { doc.atributos = atributosPadrao(); }),
    };
    dlg.querySelectorAll('[data-acao-at]').forEach((b) => (b.onclick = () => acoes[b.dataset.acaoAt]?.()));
    const imp = dlg.querySelector('#atImp');
    if (imp) imp.onchange = async () => {
      const f = imp.files[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (j.format !== 'bimvos-atributos') throw new Error('não é um arquivo de atributos do BIMVOS');
        let n = 0;
        m.operar('Importar atributos', (doc) => {
          for (const k of Object.keys(j.atributos || {})) for (const x of j.atributos[k]) { const l = doc.atributos[k] ||= []; const i = l.findIndex((y) => y.id === x.id); if (i >= 0) l[i] = x; else l.push(x); n++; }
          for (const [k, lista] of [['materials', j.materials], ['zoneCats', j.zoneCats]]) for (const x of lista || []) { const i = doc[k].findIndex((y) => y.id === x.id); if (i >= 0) doc[k][i] = x; else doc[k].push(x); n++; }
        });
        app.aviso(`${n} atributos importados (os de mesmo código foram substituídos)`); reabrir();
      } catch (err) { app.aviso('Não importou: ' + err.message); }
    };
    const ic = dlg.querySelector('#atImpClassif');
    if (ic) ic.onchange = async () => {
      const f = ic.files[0]; if (!f) return;
      const itens = lerTabelaClassificacao(await f.text());
      if (!itens.length) { app.aviso('Nenhum item reconhecido (use "código;nome" por linha)'); return; }
      const i = Math.max(0, at.classificacoes.findIndex((c) => c.id === sel.classif));
      mudar('Importar classificação', (doc) => { doc.atributos.classificacoes[i].itens = itens; });
      app.aviso(`${itens.length} itens de classificação importados`);
    };
  });
}

function selLocal(id, lista, v) { return `<select id="${id}" class="sel-local">${lista.map((x) => `<option value="${esc(x.id)}"${x.id === v ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}</select>`; }
