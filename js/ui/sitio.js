// JANELAS DE TERRENO E LOCALIZAÇÃO: importar pontos georreferenciados (CSV/TXT/XYZ/DXF), ponto de levantamento,
// lote por rumos e distâncias, memorial descritivo e terreno proposto.

import { fmt, parseNum } from '../math.js';
import { lerPontos, lerDXF, cascoConvexo, desbastar, paraLocal, paraGeo, origemSugerida, EPSG_SIRGAS_UTM, verticesPorRumos, memorial, lerDirecao, rumoDe, formatarGMS, azimute } from '../geo.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ent3 = (v) => Number(v || 0).toFixed(3).replace('.', ','); // campo editável: sem separador de milhar
const f2 = (v, n = 3) => (v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: n, maximumFractionDigits: n }));

// ---------- importar terreno ----------
export function dialogoImportarTerreno(ui, dados = null) {
  const app = ui.app, m = app.modelo, geoAtual = m.doc.project.geo;
  let corpo;
  if (!dados) {
    corpo = `<p class="sub">Como no Revit (Toposolid → Criar a partir da importação): pontos de um levantamento em CSV, TXT ou XYZ (x, y, z nos três primeiros números de cada linha) ou um DXF com pontos e curvas de nível em 3D. Coordenadas UTM (SIRGAS 2000) são reconhecidas e viram o ponto de levantamento do projeto.</p>
      <label class="campo"><span>Arquivo</span><input type="file" id="tiArq" accept=".csv,.txt,.xyz,.pts,.dxf"></label>`;
  } else {
    const { pts, camadas, sel, nome, ignoradas } = dados;
    const usados = pts.filter((p) => !camadas || sel.has(p[3]));
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const p of usados) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
    const og = geoAtual?.E0 || geoAtual?.N0 ? geoAtual : { ...origemSugerida(usados), fuso: '22S', datum: 'SIRGAS 2000', rot: 0 };
    const utm = Math.abs(mn[0]) > 1e4 || Math.abs(mn[1]) > 1e4;
    corpo = `<p class="sub"><b>${esc(nome)}</b> · ${usados.length.toLocaleString('pt-BR')} pontos${ignoradas ? ` · ${ignoradas} linhas sem x, y, z ignoradas` : ''}</p>
      <table class="tabela"><tbody><tr><td>${utm ? 'E (leste)' : 'x'}</td><td>${f2(mn[0])} a ${f2(mx[0])}</td></tr><tr><td>${utm ? 'N (norte)' : 'y'}</td><td>${f2(mn[1])} a ${f2(mx[1])}</td></tr><tr><td>Cota</td><td>${f2(mn[2])} a ${f2(mx[2])}</td></tr>
      <tr><td>Extensão</td><td>${f2(mx[0] - mn[0], 1)} × ${f2(mx[1] - mn[1], 1)} m</td></tr></tbody></table>
      ${camadas ? `<div class="grupo-tit">CAMADAS DO DXF (Revit: Adicionar pontos das camadas selecionadas)</div>${Object.entries(camadas).map(([c, x]) => `<label class="campo"><span>${esc(c)} · ${x.pontos} pontos</span><input type="checkbox" data-cam="${esc(c)}"${sel.has(c) ? ' checked' : ''}></label>`).join('')}` : ''}
      <div class="grupo-tit">PONTO DE LEVANTAMENTO ${utm ? '(coordenadas UTM reconhecidas)' : ''}</div>
      <label class="campo"><span>Datum · fuso</span><select id="tiFuso">${Object.keys(EPSG_SIRGAS_UTM).map((f) => `<option${f === (og.fuso || '22S') ? ' selected' : ''}>${f}</option>`).join('')}</select></label>
      <label class="campo"><span>Origem E ; N ; cota (m)</span><input id="tiOrig" value="${ent3(og.E0)} ; ${ent3(og.N0)} ; ${ent3(og.Z0)}"></label>
      <p class="sub">${utm ? 'O modelo trabalha em coordenadas locais a partir dessa origem; o IFC 4 leva a origem como IfcMapConversion (SIRGAS 2000 / UTM) e o memorial do lote sai em E/N.' : 'Coordenadas locais: a origem fica em 0 ; 0.'}</p>
      <div class="grupo-tit">SUPERFÍCIE</div>
      <label class="campo"><span>Máximo de pontos</span><input id="tiMax" value="${usados.length > 2500 ? 2500 : usados.length}"></label>
      <label class="campo"><span>Curvas a cada (m) · principal a cada</span><input id="tiEq" value="${mx[2] - mn[2] > 30 ? '1 ; 5' : '0,5 ; 5'}"></label>
      <p class="sub">O Revit reduz a 10.000 pontos; aqui o padrão é 2.500 para a navegação ficar leve. O contorno é o casco convexo dos pontos.</p>`;
  }
  ui.abrirDialogo(`<h2>IMPORTAR TERRENO</h2>${corpo}<div class="linha-acoes">${dados ? '<button class="botao primario" id="tiOk">Criar o terreno</button>' : ''}<button class="botao" data-fechar>Fechar</button></div>`, (dlg) => {
    const arq = dlg.querySelector('#tiArq');
    if (arq) arq.onchange = async () => {
      const f = arq.files[0]; if (!f) return;
      const txt = await f.text();
      if (/\.dxf$/i.test(f.name)) {
        const r = lerDXF(txt);
        if (!r.pontos.length) { app.aviso('O DXF não tem pontos, linhas, polilinhas 3D nem 3DFACE'); return; }
        const comZ = Object.keys(r.camadas).filter((c) => r.pontos.some((p) => p[3] === c && Math.abs(p[2]) > 1e-6));
        dialogoImportarTerreno(ui, { pts: r.pontos, camadas: r.camadas, sel: new Set(comZ.length ? comZ : Object.keys(r.camadas)), nome: f.name, ignoradas: 0 });
      } else {
        const r = lerPontos(txt);
        if (r.pts.length < 3) { app.aviso('Não achei pontos x, y, z no arquivo'); return; }
        dialogoImportarTerreno(ui, { pts: r.pts, camadas: null, sel: null, nome: f.name, ignoradas: r.ignoradas });
      }
    };
    dlg.querySelectorAll('[data-cam]').forEach((x) => (x.onchange = () => { const s = new Set(dados.sel); if (x.checked) s.add(x.dataset.cam); else s.delete(x.dataset.cam); dialogoImportarTerreno(ui, { ...dados, sel: s }); }));
    const ok = dlg.querySelector('#tiOk');
    if (ok) ok.onclick = () => {
      const o = dlg.querySelector('#tiOrig').value.split(';').map((s) => parseNum(s));
      const fuso = dlg.querySelector('#tiFuso').value;
      const geo = { ...(geoAtual || {}), E0: o[0] || 0, N0: o[1] || 0, Z0: o[2] || 0, rot: geoAtual?.rot || 0, datum: 'SIRGAS 2000', fuso, epsg: EPSG_SIRGAS_UTM[fuso] };
      const max = Math.max(50, Math.min(10000, parseInt(dlg.querySelector('#tiMax').value, 10) || 2500));
      const [eq, pr] = dlg.querySelector('#tiEq').value.split(';').map((s) => parseNum(s));
      const usados = dados.pts.filter((p) => !dados.camadas || dados.sel.has(p[3])).map((p) => [p[0], p[1], p[2]]);
      const loc = desbastar(usados, max).map((p) => paraLocal(geo, p[0], p[1], p[2]));
      const casco = cascoConvexo(loc), chave = new Set(casco.map((p) => p.join('|')));
      const internos = loc.filter((p) => !chave.has(p.join('|')));
      let id;
      m.operar('Importar terreno', (d) => {
        if (geo.E0 || geo.N0) d.project.geo = geo;
        id = m.criarTerreno(d, casco, { level: app.nivelAtualId, pontos: internos, equidistancia: eq > 0 ? eq : 1, principal: pr > 0 ? Math.round(pr) : 5, esp: 2, name: dados.nome.replace(/\.[^.]+$/, ''), origem: { arquivo: dados.nome, pontos: loc.length, epsg: geo.epsg || null } });
      });
      dlg.close();
      app.selecionar(id); app.enquadrar();
      const g = app.geos.get(id);
      app.aviso(`Terreno: ${loc.length} pontos, ${g?.triangulos || 0} triângulos, cotas ${fmt((g?.zMin ?? 0) + (geo.Z0 || 0))} a ${fmt((g?.zMax ?? 0) + (geo.Z0 || 0))} m`);
    };
  });
}

// ---------- localização do projeto ----------
export function dialogoLocalizacao(ui) {
  const app = ui.app, m = app.modelo, g = m.doc.project.geo || { E0: 0, N0: 0, Z0: 0, rot: 0, datum: 'SIRGAS 2000', fuso: '22S' };
  ui.abrirDialogo(`<h2>LOCALIZAÇÃO DO PROJETO</h2>
    <p class="sub">Ponto de levantamento (Revit: Survey Point): a coordenada real do ponto 0 ; 0 do modelo e a rotação do norte verdadeiro. Vai para o IFC 4 (IfcMapConversion) e para o memorial do lote.</p>
    <label class="campo"><span>Datum</span><input id="lcDat" value="${esc(g.datum || 'SIRGAS 2000')}"></label>
    <label class="campo"><span>Fuso UTM</span><select id="lcFuso">${Object.keys(EPSG_SIRGAS_UTM).map((f) => `<option${f === (g.fuso || '22S') ? ' selected' : ''}>${f}</option>`).join('')}</select></label>
    <label class="campo"><span>E do ponto 0 ; 0 (m)</span><input id="lcE" value="${ent3(g.E0)}"></label>
    <label class="campo"><span>N do ponto 0 ; 0 (m)</span><input id="lcN" value="${ent3(g.N0)}"></label>
    <label class="campo"><span>Cota do nível 0 (m)</span><input id="lcZ" value="${ent3(g.Z0)}"></label>
    <label class="campo"><span>Norte verdadeiro (° anti-horário)</span><input id="lcR" value="${fmt(g.rot || 0, 4)}"></label>
    <div class="grupo-tit">ESPECIFICAR COORDENADAS NUM PONTO</div>
    <p class="sub">Dê um ponto do modelo (x ; y) e a coordenada real dele (E ; N): a origem é recalculada. Útil quando se conhece o marco do levantamento.</p>
    <label class="campo"><span>Ponto do modelo x ; y</span><input id="lcXY" placeholder="0 ; 0"></label>
    <label class="campo"><span>Coordenada E ; N</span><input id="lcEN" placeholder="482300,000 ; 7420150,000"></label>
    <div class="linha-acoes"><button class="botao primario" id="lcOk">Guardar</button><button class="botao" data-fechar>Fechar</button></div>`, (dlg) => {
    dlg.querySelector('#lcOk').onclick = () => {
      const v = (id) => dlg.querySelector(id).value;
      const fuso = v('#lcFuso');
      let geo = { datum: v('#lcDat'), fuso, epsg: EPSG_SIRGAS_UTM[fuso], E0: parseNum(v('#lcE')) || 0, N0: parseNum(v('#lcN')) || 0, Z0: parseNum(v('#lcZ')) || 0, rot: parseNum(v('#lcR')) || 0 };
      const xy = v('#lcXY').split(';').map((s) => parseNum(s)), en = v('#lcEN').split(';').map((s) => parseNum(s));
      if (xy.length === 2 && en.length === 2 && xy.every(isFinite) && en.every(isFinite)) {
        const semOrigem = paraGeo({ ...geo, E0: 0, N0: 0 }, xy[0], xy[1]);
        geo = { ...geo, E0: en[0] - semOrigem[0], N0: en[1] - semOrigem[1] };
      }
      m.operar('Localização do projeto', (d) => { d.project.geo = geo; });
      dlg.close(); app.aviso(`Ponto 0 ; 0 em E ${f2(geo.E0)} · N ${f2(geo.N0)} (${geo.datum} / UTM ${geo.fuso})`);
    };
  });
}

// ---------- lote por rumos e distâncias ----------
export function dialogoLotePorRumos(ui, linhas = null) {
  const app = ui.app, m = app.modelo, geo = m.doc.project.geo;
  linhas ||= [{ direcao: 'N 0°00\'00" E', dist: '30,00', conf: 'Rua' }, { direcao: 'N 90°00\'00" E', dist: '12,00', conf: 'Lote vizinho' }, { direcao: 'S 0°00\'00" E', dist: '30,00', conf: 'Lote vizinho' }, { direcao: 'S 90°00\'00" W', dist: '12,00', conf: 'Fundos' }];
  const lados = linhas.map((l) => ({ direcao: l.direcao, dist: parseNum(l.dist) }));
  const ini = paraGeo(geo, 0, 0);
  const r = verticesPorRumos(ini, lados);
  ui.abrirDialogo(`<h2>LOTE POR RUMOS E DISTÂNCIAS</h2>
    <p class="sub">Como no Revit (Linha de propriedade → Criar inserindo distâncias e rumos): copie da matrícula ou do levantamento. Aceita rumo (N 82°30'00" E) ou azimute (82°30'00"). Começa no ponto 0 ; 0 do modelo${geo?.E0 ? ` (E ${f2(ini[0])} · N ${f2(ini[1])})` : ''}.</p>
    <table class="tabela at-tab"><thead><tr><th>Lado</th><th>Rumo ou azimute</th><th>Distância (m)</th><th>Confrontante</th><th></th></tr></thead><tbody>${linhas.map((l, i) => `<tr><td>${i + 1}</td><td><input data-rl="${i}" data-k="direcao" value="${esc(l.direcao)}"></td><td><input data-rl="${i}" data-k="dist" value="${esc(l.dist)}" class="curto"></td><td><input data-rl="${i}" data-k="conf" value="${esc(l.conf || '')}"></td><td><button class="mini" data-rdel="${i}">×</button></td></tr>`).join('')}</tbody></table>
    <div class="linha-acoes esq"><button class="botao" id="rlMais">Mais um lado</button></div>
    <p class="sub">${r.erro ? `<b>${esc(r.erro)}</b>` : `Erro de fechamento: ${f2(r.fechamento, 3)} m${r.fechamento > 1e-6 ? ` (1:${Math.round(r.precisao).toLocaleString('pt-BR')})` : ' (fecha)'} · área ${f2(memorial(r.vs).area, 2)} m² · perímetro ${f2(memorial(r.vs).perimetro, 2)} m`}</p>
    <div class="linha-acoes"><button class="botao primario" id="rlOk"${r.erro || r.vs.length < 3 ? ' disabled' : ''}>Criar o lote</button><button class="botao" data-fechar>Fechar</button></div>`, (dlg) => {
    const ler = () => linhas.map((l, i) => ({ direcao: dlg.querySelector(`[data-rl="${i}"][data-k=direcao]`).value, dist: dlg.querySelector(`[data-rl="${i}"][data-k=dist]`).value, conf: dlg.querySelector(`[data-rl="${i}"][data-k=conf]`).value }));
    dlg.querySelectorAll('[data-rl]').forEach((x) => (x.onchange = () => dialogoLotePorRumos(ui, ler())));
    dlg.querySelectorAll('[data-rdel]').forEach((b) => (b.onclick = () => { const l = ler(); l.splice(+b.dataset.rdel, 1); dialogoLotePorRumos(ui, l); }));
    dlg.querySelector('#rlMais').onclick = () => dialogoLotePorRumos(ui, [...ler(), { direcao: '', dist: '', conf: '' }]);
    dlg.querySelector('#rlOk').onclick = () => {
      const l = ler(), lad = l.map((x) => ({ direcao: x.direcao, dist: parseNum(x.dist) }));
      const rr = verticesPorRumos(ini, lad);
      if (rr.erro || rr.vs.length < 3) return;
      const pts = rr.vs.map((p) => paraLocal(geo, p[0], p[1]).slice(0, 2));
      let id; m.operar('Lote por rumos', (d) => { id = m.criarLote(d, pts, { level: app.nivelAtualId, lados: l }); });
      dlg.close(); app.selecionar(id); app.enquadrar();
    };
  });
}

// ---------- memorial descritivo do lote ----------
export function textoMemorial(m, lote) {
  const geo = m.doc.project.geo, vs = lote.pts.map((p) => paraGeo(geo, p[0], p[1]));
  const mem = memorial(vs);
  const conf = (i) => lote.lados?.[i]?.conf || '';
  const sis = geo?.E0 || geo?.N0 ? `, referidas ao ${geo.datum || 'SIRGAS 2000'}${geo.fuso ? ', projeção UTM, fuso ' + geo.fuso : ''}` : ' (locais do projeto)';
  let t = `MEMORIAL DESCRITIVO · ${String(lote.name || 'LOTE').toUpperCase()}\n\nÁrea: ${f2(mem.area, 2)} m² · Perímetro: ${f2(mem.perimetro, 2)} m\nCoordenadas${sis}.\n\n`;
  mem.linhas.forEach((l, i) => {
    t += `${i === 0 ? 'Inicia-se' : 'Segue'} no vértice ${l.de}, de coordenadas N ${f2(l.N)} m e E ${f2(l.E)} m; deste, segue com azimute ${l.azimute} (rumo ${l.rumo}) e distância de ${f2(l.dist, 2)} m${conf(i) ? `, confrontando com ${conf(i)}` : ''}, até o vértice ${l.para}`;
    t += i === mem.linhas.length - 1 ? ', ponto inicial da descrição deste perímetro.\n' : ';\n';
  });
  return { texto: t, mem };
}
export function dialogoMemorial(ui, id) {
  const app = ui.app, m = app.modelo, l = m.el(id);
  const { texto, mem } = textoMemorial(m, l);
  ui.abrirDialogo(`<h2>MEMORIAL DESCRITIVO</h2>
    <div class="tabela-rolar"><table class="tabela"><thead><tr><th>De</th><th>Para</th><th>N (m)</th><th>E (m)</th><th>Azimute</th><th>Rumo</th><th>Distância (m)</th><th>Confrontante</th></tr></thead><tbody>${mem.linhas.map((x, i) => `<tr><td>${x.de}</td><td>${x.para}</td><td>${f2(x.N)}</td><td>${f2(x.E)}</td><td>${x.azimute}</td><td>${x.rumo}</td><td>${f2(x.dist, 2)}</td><td>${esc(l.lados?.[i]?.conf || '')}</td></tr>`).join('')}</tbody></table></div>
    <p class="sub">Área ${f2(mem.area, 2)} m² · perímetro ${f2(mem.perimetro, 2)} m</p>
    <textarea class="memorial" readonly>${esc(texto)}</textarea>
    <div class="linha-acoes"><button class="botao primario" id="mmBaixar">Baixar (.txt)</button><button class="botao" id="mmCsv">Tabela (.csv)</button><button class="botao" data-fechar>Fechar</button></div>`, (dlg) => {
    dlg.classList.add('largo');
    dlg.querySelector('#mmBaixar').onclick = () => app.baixar(app.nomeArquivo('_memorial.txt'), texto, 'text/plain');
    dlg.querySelector('#mmCsv').onclick = () => app.baixar(app.nomeArquivo('_vertices.csv'), 'de;para;N;E;azimute;rumo;distancia;confrontante\n' + mem.linhas.map((x, i) => [x.de, x.para, x.N.toFixed(3), x.E.toFixed(3), x.azimute, x.rumo, x.dist.toFixed(3), l.lados?.[i]?.conf || ''].join(';')).join('\n'), 'text/csv');
  });
}

// ---------- terreno proposto (Revit: Região classificada / Graded Toposolid) ----------
// copia o terreno existente como proposto (fase nova); o existente some da vista e fica para o corte e aterro
export function criarProposto(app, id) {
  const m = app.modelo, t = m.el(id);
  if (!t || t.base) { app.aviso('Selecione o terreno existente'); return; }
  let nid;
  m.operar('Terreno proposto', (d) => {
    const e = d.elements[id];
    nid = m.criarTerreno(d, e.pts, { level: e.level, pontos: e.pontos, equidistancia: e.equidistancia, principal: e.principal, esp: e.esp, base: id, name: (e.name || 'Terreno') + ' · proposto' });
    d.elements[nid].reforma = 'novo'; d.elements[nid].material = e.material;
    e.mostrar = false; e.reforma = 'demolir';
    // plataformas e subdivisões passam para o proposto
    for (const x of Object.values(d.elements)) if ((x.cls === 'pad' || x.cls === 'subdiv') && x.host === id) x.host = nid;
  });
  app.selecionar(nid);
  app.aviso('Terreno proposto criado: edite as cotas e os pontos; o corte e o aterro contra o existente saem em Informações');
}
export { lerDirecao, rumoDe, formatarGMS, azimute };
