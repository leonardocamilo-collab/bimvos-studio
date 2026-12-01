// TIPOS (Projeto → Tipos…): paredes com as suas camadas de material, lajes, esquadrias, pilares, vigas e perfis de pele de vidro.
// Como os Atributos do ArchiCAD (Estruturas Compostas, Perfis) e os Tipos do Revit: mudar o tipo muda todos os elementos dele.

import { fmt, parseNum } from '../math.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r4 = (v) => Math.round(v * 10000) / 10000;

// [chave do documento, rótulo, campos, novo item, classe e campo que usam o tipo]
const ABAS = [
  { id: 'wallTypes', nome: 'Paredes', pref: 'PAR', usa: ['wall', 'type'],
    campos: [['name', 'Nome', 'txt'], ['thickness', 'Espessura', 'leitura'], ['color', 'Cor', 'cor']],
    novo: (n) => ({ name: `Parede ${n}`, thickness: 0.14, color: '#efece6', layers: [['Reboco', 0.02], ['Bloco cerâmico 9', 0.10], ['Reboco', 0.02]] }) },
  { id: 'slabTypes', nome: 'Lajes', pref: 'LJ', usa: ['slab', 'type'],
    campos: [['name', 'Nome', 'txt'], ['thickness', 'Espessura (m)', 'num'], ['color', 'Cor', 'cor']],
    novo: (n) => ({ name: `Laje ${n}`, thickness: 0.12, color: '#dcdad4' }) },
  { id: 'openingTypes', nome: 'Esquadrias', pref: 'E', usa: ['opening', 'type'],
    campos: [['id', 'Código', 'leitura'], ['kind', 'Tipo', 'sel', [['door', 'Porta'], ['window', 'Janela'], ['vao', 'Vão']]], ['name', 'Nome', 'txt'], ['width', 'L (m)', 'num'], ['height', 'H (m)', 'num'], ['sill', 'Peitoril', 'num'], ['operacao', 'Operação', 'sel', [['', 'padrão (giro / correr)'], ['giro', 'Porta de giro'], ['dupla', 'Porta de duas folhas'], ['correr', 'De correr'], ['pivotante', 'Pivotante'], ['maximar', 'Janela maxim-ar'], ['basculante', 'Janela basculante'], ['abrir', 'Janela de abrir'], ['fixa', 'Fixa']]]],
    novo: (n) => ({ kind: 'window', name: `Janela ${n}`, width: 1.0, height: 1.0, sill: 1.1 }) },
  { id: 'columnTypes', nome: 'Pilares', pref: 'PIL', usa: ['column', 'type'],
    campos: [['name', 'Nome', 'txt'], ['shape', 'Seção', 'sel', [['ret', 'Retangular'], ['cir', 'Circular']]], ['w', 'Largura', 'num'], ['d', 'Profund.', 'num'], ['material', 'Material', 'mat']],
    novo: (n) => ({ name: `Pilar ${n}`, shape: 'ret', w: 0.2, d: 0.2, material: 'M-CON' }) },
  { id: 'beamTypes', nome: 'Vigas', pref: 'VIG', usa: ['beam', 'type'],
    campos: [['name', 'Nome', 'txt'], ['w', 'Largura', 'num'], ['h', 'Altura', 'num'], ['material', 'Material', 'mat']],
    novo: (n) => ({ name: `Viga ${n}`, w: 0.14, h: 0.4, material: 'M-CON' }) },
  { id: 'curtainTypes', nome: 'Pele de vidro', pref: 'PC', usa: ['curtain', 'type'],
    campos: [['name', 'Nome', 'txt'], ['mw', 'Montante L', 'num'], ['md', 'Montante P', 'num'], ['tw', 'Travessa L', 'num'], ['td', 'Travessa P', 'num'], ['mod', 'Módulo', 'num'], ['trav', 'Travessas a', 'num'], ['material', 'Material', 'mat']],
    novo: (n) => ({ name: `Perfil ${n}`, mw: 0.05, md: 0.15, tw: 0.05, td: 0.12, mod: 1.25, trav: 1.5, material: 'M-ALU' }) },
];

export function dialogoTipos(ui, abaIni = 'wallTypes') {
  const app = ui.app, m = app.modelo;
  let aba = abaIni, sel = null;
  const usos = (A, id) => m.elementos.filter((e) => e.cls === A.usa[0] && e[A.usa[1]] === id).length;
  const desenhar = (dlg) => {
    const A = ABAS.find((x) => x.id === aba), lista = m.doc[A.id] || [];
    if (!lista.some((t) => t.id === sel)) sel = lista[0]?.id || null;
    const mats = m.doc.materials.map((x) => [x.id, x.name]);
    const celula = (t, [k, , tipo, ops]) => {
      const v = t[k];
      if (tipo === 'leitura') return `<td class="${k === 'thickness' ? 'num' : ''}">${esc(k === 'thickness' ? fmt(v) : v)}</td>`;
      if (tipo === 'cor') return `<td><input type="color" data-k="${k}" value="${esc(v || '#dddddd')}"></td>`;
      if (tipo === 'sel' || tipo === 'mat') return `<td><select data-k="${k}">${(tipo === 'mat' ? mats : ops).map(([o, n]) => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></td>`;
      if (tipo === 'num') return `<td><input class="num" data-k="${k}" value="${esc(fmt(v ?? 0, k === 'thickness' || k === 'mw' || k === 'md' || k === 'tw' || k === 'td' ? 3 : 2))}"></td>`;
      return `<td><input data-k="${k}" value="${esc(v)}"></td>`;
    };
    let camadas = '';
    if (A.id === 'wallTypes' && sel) {
      const t = lista.find((x) => x.id === sel);
      camadas = `<div class="grupo-tit" style="margin-top:12px">CAMADAS DE ${esc(t.name.toUpperCase())} · de uma face à outra</div>
        <div class="tabela-rolar" style="max-height:170px"><table class="tabela"><thead><tr><th>Material</th><th class="num">Espessura (m)</th><th></th></tr></thead><tbody>` +
        (t.layers || []).map(([mat, e], i) => `<tr data-c="${i}"><td><select data-ck="mat">${m.doc.materials.map((x) => `<option value="${esc(x.name)}"${x.name === mat || x.id === mat ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></td>
          <td><input class="num" data-ck="esp" value="${fmt(e, 3)}"></td><td><button class="mini" data-cdel="${i}" title="Tirar a camada">×</button></td></tr>`).join('') +
        `</tbody></table></div><div class="linha-acoes" style="justify-content:flex-start"><button class="botao pequeno" id="tCam">+ Camada</button><span class="sub" style="margin:0">Espessura total: <b>${fmt(t.thickness, 3)} m</b></span></div>`;
    }
    dlg.innerHTML = `<h2>TIPOS</h2><p class="sub">Mudar um tipo muda todos os elementos dele, como as Estruturas Compostas do ArchiCAD e os Tipos do Revit.</p>
      <div class="abas tipos-abas">${ABAS.map((x) => `<button data-aba="${x.id}" class="${x.id === aba ? 'ativo' : ''}">${x.nome}</button>`).join('')}</div>
      <div class="tabela-rolar"><table class="tabela"><thead><tr>${A.campos.map((c) => `<th class="${c[2] === 'num' ? 'num' : ''}">${c[1]}</th>`).join('')}<th class="num">Usos</th><th></th></tr></thead><tbody>` +
      lista.map((t) => `<tr data-id="${esc(t.id)}" class="${t.id === sel ? 'sel' : ''}">${A.campos.map((c) => celula(t, c)).join('')}<td class="num">${usos(A, t.id)}</td>
        <td class="acoes-linha"><button class="mini" data-dup title="Duplicar">⧉</button><button class="mini" data-del title="Apagar (só sem uso)">×</button></td></tr>`).join('') +
      `</tbody></table></div>${camadas}
      <div class="linha-acoes"><button class="botao" id="tNovo">Novo tipo</button><button class="botao primario" data-fechar>Pronto</button></div>`;
    dlg.querySelectorAll('[data-fechar]').forEach((b) => (b.onclick = () => dlg.close()));
    dlg.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => { aba = b.dataset.aba; sel = null; desenhar(dlg); }));
    dlg.querySelectorAll('tr[data-id]').forEach((tr) => {
      const id = tr.dataset.id;
      tr.onclick = (ev) => { if (ev.target.closest('input,select,button')) return; sel = id; desenhar(dlg); };
      tr.querySelectorAll('[data-k]').forEach((inp) => (inp.onchange = () => {
        const k = inp.dataset.k, campo = A.campos.find((c) => c[0] === k);
        let v = inp.value;
        if (campo[2] === 'num') { v = parseNum(v); if (isNaN(v) || v < 0) return; v = r4(v); }
        m.operar('Tipo', (d) => { const t = d[A.id].find((x) => x.id === id); t[k] = v; });
        sel = id; desenhar(dlg);
      }));
      tr.querySelector('[data-dup]').onclick = () => {
        let novo;
        m.operar('Duplicar tipo', (d) => { const t = d[A.id].find((x) => x.id === id); novo = JSON.parse(JSON.stringify(t)); novo.id = `${t.id}-${d.seq++}`; novo.name = `${t.name} (cópia)`; d[A.id].push(novo); });
        sel = novo.id; desenhar(dlg);
      };
      tr.querySelector('[data-del]').onclick = () => {
        if (usos(A, id)) { app.aviso('Este tipo está em uso: troque os elementos para outro tipo antes'); return; }
        if (lista.length < 2) { app.aviso('É preciso ter ao menos um tipo'); return; }
        m.operar('Apagar tipo', (d) => { d[A.id] = d[A.id].filter((x) => x.id !== id); });
        desenhar(dlg);
      };
    });
    // camadas da parede: a espessura é a soma
    const somar = (t) => { t.thickness = r4((t.layers || []).reduce((s, c) => s + c[1], 0)); };
    dlg.querySelectorAll('tr[data-c]').forEach((tr) => {
      const i = +tr.dataset.c;
      tr.querySelectorAll('[data-ck]').forEach((inp) => (inp.onchange = () => {
        const v = inp.dataset.ck === 'esp' ? parseNum(inp.value) : inp.value;
        if (inp.dataset.ck === 'esp' && (isNaN(v) || v <= 0)) return;
        m.operar('Camada da parede', (d) => { const t = d.wallTypes.find((x) => x.id === sel); t.layers[i][inp.dataset.ck === 'esp' ? 1 : 0] = inp.dataset.ck === 'esp' ? r4(v) : v; somar(t); });
        desenhar(dlg);
      }));
      tr.querySelector('[data-cdel]').onclick = () => { m.operar('Tirar camada', (d) => { const t = d.wallTypes.find((x) => x.id === sel); if (t.layers.length > 1) t.layers.splice(i, 1); somar(t); }); desenhar(dlg); };
    });
    const tc = dlg.querySelector('#tCam');
    if (tc) tc.onclick = () => { m.operar('Nova camada', (d) => { const t = d.wallTypes.find((x) => x.id === sel); (t.layers ||= []).push(['Reboco', 0.02]); somar(t); }); desenhar(dlg); };
    dlg.querySelector('#tNovo').onclick = () => {
      let novo;
      m.operar('Novo tipo', (d) => {
        d[A.id] ||= [];
        const n = d[A.id].length + 1;
        novo = { id: `${A.pref}-${d.seq++}`, ...A.novo(n) };
        d[A.id].push(novo);
      });
      sel = novo.id; desenhar(dlg);
    };
  };
  ui.abrirDialogo('', (dlg) => desenhar(dlg));
}
