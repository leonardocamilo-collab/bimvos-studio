// Painéis de Informações dos elementos de Construção da 0.6, descritos por campos.
// O mesmo descritor serve à ferramenta (opções de desenho) e ao elemento selecionado.

import { fmt, parseNum } from '../math.js';
import { abrirNos } from './nos.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const leitura = (rot, val) => `<div class="campo"><span>${rot}</span><span class="leitura">${esc(val)}</span></div>`;

// ferramenta → classe do elemento
export const FERR06 = { siga: 'sweep', nurbs: 'nurbs', cobertura: 'roof', escada: 'stair', guarda: 'railing', cortina: 'curtain', terreno: 'terrain', claraboia: 'skylight' };

export const OPCOES06 = () => ({
  roof: { kind: 'quatro', slope: 30, beiral: 0.5, thickness: 0.12, offset: 0, material: 'M-TEL', lado: -1 },
  stair: { kind: 'reta', width: 1.2, vira: 1, riser: 0.175, tread: null, height: null },
  railing: { kind: 'vidro', height: 1.1, offset: 0 },
  curtain: { type: 'PC-ALU50', height: null, offset: 0, mod: null, trav: null },
  terrain: { z: 0, zPonto: 0, equidistancia: 1 },
  skylight: { w: 0.9, d: 0.9, rot: 0 },
  sweep: { kind: 'platibanda', w: 0.19, h: 0.8, z: 0, lado: 'dentro', material: 'M-REB' },
  nurbs: { forma: 'onda', amplitude: 0.8, ondas: 1, base: 3, espessura: 0.06, material: 'M-CON' },
});

// campos: [chave, rótulo, tipo ('num' | 'numVazio' | 'sel'), opções ou dica]
function campos(m, cls, kind) {
  if (cls === 'roof') return [
    ['kind', 'Tipo', 'sel', [['quatro', 'Quatro águas'], ['duas', 'Duas águas'], ['uma', 'Uma água'], ['plana', 'Plana']]],
    ['slope', 'Inclinação (%)', 'num', 'telha cerâmica: 30 a 35 %'],
    ['beiral', 'Beiral (m)', 'num'],
    ['thickness', 'Espessura (m)', 'num'],
    ['offset', 'Base (m)', 'num', '0 = no topo do nível'],
    ['lado', 'Lado da água', 'num', '−1 = o mais comprido'],
    ['material', 'Material', 'sel', m.doc.materials.map((x) => [x.id, x.name])],
  ];
  if (cls === 'stair') return [
    ['kind', 'Forma', 'sel', [['reta', 'Reta'], ['L', 'Em L (patamar)'], ['U', 'Em U (patamar)']]],
    ['width', 'Largura (m)', 'num', 'mínimo 1,20 (NBR 9050)'],
    ['vira', 'Vira para', 'sel', [['1', 'a esquerda'], ['-1', 'a direita']]],
    ['riser', 'Espelho alvo (m)', 'num', '16 a 18 cm'],
    ['tread', 'Piso (m)', 'numVazio', 'automático (Blondel)'],
    ['height', 'Desnível (m)', 'numVazio', 'até o nível de cima'],
  ];
  if (cls === 'railing') return [
    ['kind', 'Tipo', 'sel', [['vidro', 'Vidro com corrimão'], ['barras', 'Barras verticais']]],
    ['height', 'Altura (m)', 'num', '1,10 (NBR 14718)'],
    ['offset', 'Base (m)', 'num', '0 = no nível'],
  ];
  if (cls === 'curtain') return [
    ['type', 'Perfil', 'sel', (m.doc.curtainTypes || []).map((t) => [t.id, t.name])],
    ['mod', 'Módulo (m)', 'numVazio', 'do perfil'],
    ['trav', 'Travessas a cada (m)', 'numVazio', 'do perfil'],
    ['height', 'Altura (m)', 'numVazio', 'até o nível de cima'],
    ['offset', 'Base (m)', 'num'],
  ];
  if (cls === 'terrain') return [
    ['equidistancia', 'Curvas a cada (m)', 'num'],
  ];
  if (cls === 'nurbs') return [
    ['forma', 'Forma', 'sel', [['onda', 'Onda'], ['ondas2', 'Ondas cruzadas'], ['sela', 'Sela (paraboloide)'], ['cupula', 'Cúpula']]],
    ['amplitude', 'Amplitude (m)', 'num'], ['ondas', 'Ondas', 'num'], ['base', 'Altura da base (m)', 'num', 'acima do nível'],
    ['espessura', 'Espessura (m)', 'num'], ['nu', 'Pontos em u', 'num', '4 a 10'], ['nv', 'Pontos em v', 'num', '4 a 10'],
    ['w', 'Largura (m)', 'num'], ['d', 'Profundidade (m)', 'num'], ['rot', 'Rotação (°)', 'num'],
    ['material', 'Material', 'sel', m.doc.materials.map((x) => [x.id, x.name])],
  ];
  if (cls === 'sweep') return [
    ['kind', 'Perfil', 'sel', [['retangulo', 'Retângulo'], ['rodape', 'Rodapé'], ['platibanda', 'Platibanda com rufo'], ['cornija', 'Cornija (moldura)'], ['calha', 'Calha em U'], ['meiofio', 'Meio-fio'], ['circulo', 'Tubo (círculo)']]],
    ['w', 'Largura (m)', 'num', 'diâmetro no tubo'], ['h', 'Altura (m)', 'num'],
    ['z', 'Base (m)', 'num', 'acima do nível'],
    ['lado', 'Lado', 'sel', [['dentro', 'Por dentro do contorno (à esquerda)'], ['fora', 'Por fora do contorno (à direita)']]],
    ['material', 'Material', 'sel', m.doc.materials.map((x) => [x.id, x.name])],
  ];
  if (cls === 'grid') return [['name', 'Nome', 'txt', 'Grelha estrutural']];
  if (cls === 'param') return [];
  if (cls === 'skylight') return [['w', 'Largura (m)', 'num'], ['d', 'Comprimento (m)', 'num'], ['rot', 'Rotação (°)', 'num']];
  if (cls === 'anot') {
    const k = kind;
    if (k === 'texto') return [['txt', 'Texto', 'txt', ''], ['tam', 'Altura (m)', 'num', '0,25 = 5 mm em 1:50'], ['rot', 'Rotação (°)', 'num']];
    if (k === 'etiqueta') return [['txt', 'Texto', 'txt', 'automático (lê o elemento)'], ['tam', 'Altura (m)', 'num']];
    if (k === 'nivel') return [['z', 'Cota (m)', 'numVazio', 'automática (topo da laje)'], ['tam', 'Altura do texto (m)', 'num']];
    return [['tam', 'Altura do texto (m)', 'num']];
  }
  return [];
}

function htmlCampos(lista, obj, pre) {
  return lista.map(([k, rot, tipo, x]) => {
    const id = `${pre}${k}`;
    if (tipo === 'txt') return `<label class="campo"><span>${rot}</span><input id="${id}" value="${esc(obj[k] ?? '')}" placeholder="${esc(x || '')}"></label>`;
    if (tipo === 'sel') return `<label class="campo"><span>${rot}</span><select id="${id}">${x.map(([v, n]) => `<option value="${esc(v)}"${String(obj[k]) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    const v = obj[k] == null ? '' : fmt(obj[k], k === 'riser' || k === 'tread' ? 3 : 2);
    return `<label class="campo"><span>${rot}</span><input id="${id}" value="${esc(v)}" placeholder="${esc(x || '')}"></label>`;
  }).join('');
}
function lerCampo(box, pre, [k, , tipo]) {
  const x = box.querySelector(`#${pre}${k}`);
  if (!x) return undefined;
  if (tipo === 'sel') return k === 'vira' ? parseInt(x.value, 10) : x.value;
  if (tipo === 'txt') return x.value;
  const t = x.value.trim();
  if (t === '') return tipo === 'numVazio' ? null : undefined;
  const n = parseNum(t);
  return isNaN(n) ? undefined : n;
}

const TITULO = { sweep: ['Siga-me', 'IfcBuildingElementProxy'], grid: ['Sistema de grelha', 'IfcGrid'], nurbs: ['Superfície NURBS', 'IfcBuildingElementProxy'], param: ['Paramétrico', 'IfcShadingDevice'], anot: ['Anotação', '2D'], skylight: ['Claraboia', 'IfcWindow · SKYLIGHT'], guia: ['Linha guia', 'apoio'], roof: ['Cobertura', 'IfcRoof'], stair: ['Escada', 'IfcStair'], railing: ['Guarda-corpo', 'IfcRailing'], curtain: ['Parede cortina', 'IfcCurtainWall'], terrain: ['Terreno', 'IfcGeographicElement'] };
const DICA = {
  sweep: 'Com uma forma, laje, cobertura, ambiente ou guarda-corpo selecionado, o perfil corre pelo contorno dele. Sem seleção: clique os pontos do caminho; clique no primeiro para fechar, Enter para deixar aberto.',
  nurbs: 'Dois cantos opostos em planta. A forma (onda, sela, cúpula), a altura e a espessura ficam aqui e mudam a superfície na hora.',
  roof: 'Desenhe pelo contorno das paredes (R alterna retângulo/contorno). O beiral sai para fora e as águas sobem a partir da linha das paredes.',
  stair: 'Clique no pé e na direção da subida. Degraus calculados pelo desnível (Blondel). I reta · L · U · F vira.',
  railing: 'Clique em cada canto; Enter termina. Barras com vão de até 11 cm.',
  curtain: 'Clique no começo e em cada canto, como a parede. A grade segue o perfil.',
  skylight: 'Clique sobre uma cobertura (a claraboia segue a água) ou uma laje (que ganha o furo). R gira 90°.',
  terrain: 'Desenhe o contorno do lote. Depois dê a cota de cada canto e acrescente pontos cotados.',
};

export function painelFerramenta06(app, f) {
  const cls = FERR06[f];
  if (!cls) return null;
  const [t] = TITULO[cls];
  return `<h2>${t}</h2><p class="sub">${DICA[cls]}</p>` + htmlCampos(campos(app.modelo, cls), app.opcoes06[cls], 'o6_') +
    (cls === 'terrain' ? `<label class="campo"><span>Cota dos cantos (m)</span><input id="o6_z" value="${fmt(app.opcoes06.terrain.z || 0)}"></label>` : '');
}

function quantidades(m, e, g) {
  if (!g) return '';
  const q = [];
  if (e.cls === 'roof') q.push(leitura('Área inclinada', fmt(g.area) + ' m²'), leitura('Projeção', fmt(g.areaProjecao) + ' m²'), leitura('Inclinação', `${fmt(e.kind === 'plana' ? 0 : e.slope, 0)} % · ${fmt(g.inclinacaoGraus, 1)}°`),
    leitura('Altura da cumeeira', fmt(g.cumeeira) + ' m'), leitura('Águas', String(g.aguas)));
  if (e.cls === 'stair') q.push(leitura('Degraus', `${g.degraus} espelhos de ${fmt(g.espelho * 100, 1)} cm`), leitura('Piso', fmt(g.piso * 100, 1) + ' cm'),
    leitura('Blondel (2e + p)', `${fmt(g.blondel * 100, 1)} cm ${g.ok ? '✓' : '· fora de 63–65'}`), leitura('Comprimento', fmt(g.comprimento) + ' m'), leitura('Desnível', fmt(g.H) + ' m'), leitura('Projeção', fmt(g.area) + ' m²'));
  if (e.cls === 'railing') q.push(leitura('Comprimento', fmt(g.L) + ' m'), leitura('Altura', fmt(g.H) + ' m'));
  if (e.cls === 'curtain') q.push(leitura('Área', fmt(g.area) + ' m²'), leitura('Painéis de vidro', String(g.paineis)), leitura('Montantes', `${g.montantes} · ${fmt(g.perfilM)} m`), leitura('Travessas', `${g.travessas} · ${fmt(g.perfilT)} m`));
  if (e.cls === 'nurbs') q.push(leitura('Área da superfície', fmt(g.area) + ' m²'), leitura('Volume', fmt(g.volume, 3) + ' m³'), leitura('Rede de controle', `${e.nu ?? 6} × ${e.nv ?? 6}`), leitura('Cotas', `${fmt(g.z0)} a ${fmt(g.z1)}`));
  if (e.cls === 'sweep') q.push(leitura('Comprimento', fmt(g.L) + ' m'), leitura('Seção', fmt(g.areaPerfil * 10000, 0) + ' cm²'), leitura('Volume', fmt(g.volume, 3) + ' m³'), leitura('Caminho', `${e.caminho.length} pontos · ${e.fechado ? 'fechado' : 'aberto'}`));
  if (e.cls === 'param') { const gr = m.doc.grafos?.[e.grafo]; q.push(leitura('Peças', String(g.pecas)), leitura('Nós', String(gr?.nos.length || 0))); }
  if (e.cls === 'skylight') q.push(leitura('Área de luz', fmt(g.area) + ' m²'), leitura('Sobre', m.el(e.host) ? (m.el(e.host).cls === 'roof' ? 'cobertura' : 'laje') : '—'));
  if (e.cls === 'terrain') q.push(leitura('Área do lote', fmt(g.area) + ' m²'), leitura('Superfície', fmt(g.areaSuperficie) + ' m²'), leitura('Cotas', `${fmt(g.zMin)} a ${fmt(g.zMax)} m`),
    leitura('Volume acima de 0', fmt(g.volume, 1) + ' m³'), leitura('Triângulos', String(g.triangulos)));
  return '<div class="grupo"><div class="grupo-tit">QUANTIDADES</div>' + q.join('') + '</div>';
}

export function painelElemento06(app, e) {
  if (!TITULO[e.cls]) return null;
  const m = app.modelo, g = app.geos.get(e.id);
  let [t, ifc] = TITULO[e.cls];
  if (e.cls === 'anot') t = { nivel: 'Cota de nível', texto: 'Texto', etiqueta: 'Etiqueta', raio: 'Cota radial', angulo: 'Cota de ângulo' }[e.kind] || t;
  const niveis = m.niveisOrdenados().map((l) => [l.id, l.name]);
  const sel = (rot, id, ops, val) => `<label class="campo"><span>${rot}</span><select id="${id}">${ops.map(([k, n]) => `<option value="${esc(k)}"${k === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  let extra = '';
  if (e.cls === 'grid') extra = `<div class="grupo"><div class="grupo-tit">EIXOS (${e.eixos.length})</div>` + e.eixos.map((x, i) => `<label class="campo"><span>Eixo ${i + 1}</span><input data-gn="${i}" value="${esc(x.nome)}"></label>`).join('') + '<div class="linha-acoes"><button class="botao" data-a6="grelha">Refazer pelos espaçamentos…</button></div></div>';
  if (e.cls === 'terrain') {
    extra = '<div class="grupo"><div class="grupo-tit">CANTOS DO LOTE · COTA (m)</div>' +
      e.pts.map((p, i) => `<label class="campo"><span>${i + 1} · ${fmt(p[0])} ; ${fmt(p[1])}</span><input data-tz="${i}" value="${fmt(p[2] || 0)}"></label>`).join('') + '</div>' +
      `<div class="grupo"><div class="grupo-tit">PONTOS COTADOS (${(e.pontos || []).length})</div>` +
      (e.pontos || []).map((p, i) => `<label class="campo"><span>${fmt(p[0])} ; ${fmt(p[1])} <button class="mini" data-tdel="${i}" title="Tirar o ponto">×</button></span><input data-tp="${i}" value="${fmt(p[2])}"></label>`).join('') +
      '<div class="linha-acoes"><button class="botao" data-a6="pontos">Adicionar pontos cotados</button></div></div>';
  }
  return `<h2>${t}</h2><p class="sub"><span class="etiqueta">${ifc}</span> ${e.id}</p>` +
    sel('Nível', 'e6_level', niveis, e.level) + sel('Camada', 'e6_layer', m.doc.layers.map((l) => [l.id, l.name]), e.layer) +
    htmlCampos(campos(m, e.cls, e.kind), e, 'e6_') + quantidades(m, e, g) + extra +
    (e.cls === 'param' ? '<div class="linha-acoes"><button class="botao primario" data-a6="nos">Abrir os nós</button></div>' : '') +
    '<div class="linha-acoes"><button class="botao perigo" data-acao="apagar">Apagar</button></div>';
}

export function ligar06(app, box, sel, f) {
  const m = app.modelo;
  if (sel.length === 1 && TITULO[sel[0].cls]) {
    const e = sel[0], id = e.id;
    for (const k of ['level', 'layer']) { const x = box.querySelector('#e6_' + k); if (x) x.onchange = () => m.operar(k === 'level' ? 'Nível' : 'Camada', (d) => { d.elements[id][k] = x.value; }); }
    for (const c of campos(m, e.cls, e.kind)) {
      const x = box.querySelector(`#e6_${c[0]}`);
      if (x) x.onchange = () => { const v = lerCampo(box, 'e6_', c); if (v !== undefined) m.operar(c[1].replace(/ \(.*\)/, ''), (d) => { d.elements[id][c[0]] = c[0] === 'tam' ? Math.max(0.05, v ?? 0.25) : c[0] === 'rot' ? (v ?? 0) : (c[0] === 'nu' || c[0] === 'nv') ? Math.max(4, Math.min(10, Math.round(v))) : v; }); };
    }
    box.querySelectorAll('[data-tz]').forEach((x) => (x.onchange = () => { const v = parseNum(x.value); if (!isNaN(v)) m.operar('Cota do canto', (d) => { d.elements[id].pts[+x.dataset.tz][2] = v; }); }));
    box.querySelectorAll('[data-tp]').forEach((x) => (x.onchange = () => { const v = parseNum(x.value); if (!isNaN(v)) m.operar('Cota do ponto', (d) => { d.elements[id].pontos[+x.dataset.tp][2] = v; }); }));
    box.querySelectorAll('[data-tdel]').forEach((b) => (b.onclick = (ev) => { ev.preventDefault(); m.operar('Tirar ponto', (d) => { d.elements[id].pontos.splice(+b.dataset.tdel, 1); }); }));
    box.querySelectorAll('[data-gn]').forEach((x) => (x.onchange = () => { const v = x.value.trim(); if (v) m.operar('Nome do eixo', (d) => { d.elements[id].eixos[+x.dataset.gn].nome = v; }); }));
    box.querySelectorAll('[data-a6=grelha]').forEach((b) => (b.onclick = () => app.ui.dialogoGrelha(id)));
    box.querySelectorAll('[data-a6=nos]').forEach((b) => (b.onclick = () => abrirNos(app, id)));
    box.querySelectorAll('[data-a6=pontos]').forEach((b) => (b.onclick = () => { const t = app.ferramentas.lista.terreno; t.alvo = id; app.ferramentas.usar('terreno'); }));
    return;
  }
  const cls = FERR06[f];
  if (!sel.length && cls) {
    const o = app.opcoes06[cls];
    for (const c of campos(m, cls)) {
      const x = box.querySelector(`#o6_${c[0]}`);
      if (x) x.onchange = () => { const v = lerCampo(box, 'o6_', c); if (v !== undefined) o[c[0]] = v; };
    }
    const z = box.querySelector('#o6_z');
    if (z) z.onchange = () => { const v = parseNum(z.value); if (!isNaN(v)) o.z = v; };
  }
}
