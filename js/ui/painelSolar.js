// Painel ANÁLISE SOLAR: clima (EPW ou céu claro), período, métrica, resolução → mapa de cores nas faces,
// legenda, médias por orientação, potencial fotovoltaico da cobertura, carta solar e rosa dos ventos.
import { lerEPW, ceuClaro, ceuCumulativo, construirBVH, amostrar, calcular, coresDasAmostras, resumir, potencialFV, cartaSolar, rosaDosVentos, PERIODOS, ESCALA_CSS } from '../analiseSolar.js';
import { fmt } from '../math.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CHAVE = 'bimvos-studio:clima';
const IGNORAR = new Set(['zone', 'anot', 'section', 'grid', 'lote', 'dim', 'camera', 'guia']);

// o EPW fica guardado no navegador, compacto (não entra no arquivo do projeto nem no Desfazer)
function guardarClima(c) {
  try { localStorage.setItem(CHAVE, JSON.stringify({ local: c.local, fonte: c.fonte, h: c.horas.map((r) => [r.m, r.d, r.h, Math.round(r.ghi), Math.round(r.dni), Math.round(r.dhi), r.dirVento, r.vento, r.tbs]) })); } catch { /* sem espaço: fica só na memória */ }
}
function lerClimaGuardado() {
  try { const j = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (!j) return null; return { local: j.local, fonte: j.fonte, horas: j.h.map(([m, d, h, ghi, dni, dhi, dirVento, vento, tbs]) => ({ m, d, h, ghi, dni, dhi, dirVento, vento, tbs })) }; } catch { return null; }
}

// os arquivos do climate.onebuilding.org vêm em .zip: abre o zip no próprio navegador (DecompressionStream) e pega o .epw
export async function textoDoEPW(arquivo) {
  const b = new Uint8Array(await arquivo.arrayBuffer());
  if (!(b[0] === 0x50 && b[1] === 0x4b)) return new TextDecoder('latin1').decode(b);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  // diretório central (vale também para zip com descritor de dados, em que o cabeçalho local não tem o tamanho)
  let fim = b.length - 22; while (fim > 0 && dv.getUint32(fim, true) !== 0x06054b50) fim--;
  let c = dv.getUint32(fim + 16, true);
  for (let k = 0, n = dv.getUint16(fim + 10, true); k < n; k++) {
    const met = dv.getUint16(c + 10, true), tam = dv.getUint32(c + 20, true), nl = dv.getUint16(c + 28, true), xl = dv.getUint16(c + 30, true), cl = dv.getUint16(c + 32, true), loc = dv.getUint32(c + 42, true);
    const nome = new TextDecoder().decode(b.subarray(c + 46, c + 46 + nl));
    c += 46 + nl + xl + cl;
    if (!/\.epw$/i.test(nome)) continue;
    const ini = loc + 30 + dv.getUint16(loc + 26, true) + dv.getUint16(loc + 28, true), dados = b.subarray(ini, ini + tam);
    if (met === 0) return new TextDecoder('latin1').decode(dados);
    const s = new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new TextDecoder('latin1').decode(new Uint8Array(await new Response(s).arrayBuffer()));
  }
  throw new Error('O .zip não tem um arquivo .epw');
}

export function abrirAnaliseSolar(app) {
  let el = $('#painelSolar');
  if (!el) { el = document.createElement('div'); el.id = 'painelSolar'; el.className = 'painel-solar'; document.body.appendChild(el); }
  el.hidden = false; document.querySelector('#bAnaliseSolar')?.classList.add('ativo');
  const S = (app.analiseSolar ||= { escala: 'tudo', periodo: 'ano', metrica: 'rad', passo: 0.5, terreno: false, h0: 0, h1: 24, aba: 'resultado', clima: lerClimaGuardado() });
  const prj = app.modelo.doc.project, loc = prj.location || {};
  if (app.renderer.modo !== '3d') app.modo('3d');

  const desenhar = () => {
    const clima = S.clima, r = S.resultado;
    const fonte = clima ? esc(clima.fonte) + (clima.local?.lat != null ? ` · ${fmt(clima.local.lat, 2)}°, ${fmt(clima.local.lon, 2)}°` : '') : 'Céu claro estimado para ' + esc(loc.city || 'o local do projeto');
    const legenda = r ? `<div class="ps-escolha"><span>Escala de cores</span><button data-esc="tudo" class="${S.escala === 'tudo' ? 'ativo' : ''}">Tudo</button><button data-esc="fachadas" class="${S.escala === 'fachadas' ? 'ativo' : ''}">Só as fachadas</button></div><div class="ps-legenda"><div class="ps-barra" style="background:linear-gradient(90deg,${ESCALA_CSS.join(',')})"></div><div class="ps-escala"><span>${fmt(r.min, 0)}</span><span>${S.metrica === 'rad' ? 'kWh/m² · ' + esc(PERIODOS[S.periodo].nome.toLowerCase()) : 'horas de sol direto'}</span><span>${fmt(r.max, 0)}</span></div></div>` : '';
    const sel = r ? [...app.selecao].map((id) => r.resumo.porDono.get(id)).filter(Boolean) : [];
    const selTxt = sel.length ? (() => { const a = sel.reduce((s, q) => s + q.area, 0), v = sel.reduce((s, q) => s + q.soma, 0) / a; return `<div class="ps-sel"><b>Seleção</b> · média <b>${fmt(v, 0)}</b> ${S.metrica === 'rad' ? 'kWh/m²' : 'h'} em ${fmt(a, 1)} m²</div>`; })() : (r ? '<div class="ps-dica">Selecione um elemento para ver a média dele.</div>' : '');
    const maxO = r ? Math.max(...r.resumo.porOrientacao.map((o) => o.media), 1) : 1;
    const ori = r && r.resumo.porOrientacao.length ? `<div class="ps-sub">FACHADAS POR ORIENTAÇÃO</div><div class="ps-ori">${r.resumo.porOrientacao.map((o) => `<div><span>${o.ori}</span><i style="width:${(o.media / maxO) * 100}%"></i><b>${fmt(o.media, 0)}</b></div>`).join('')}</div>` : '';
    const fv = r?.cobertura && S.metrica === 'rad' && S.periodo === 'ano' ? `<div class="ps-fv"><div><small>${r.cobertura.laje ? 'Laje de cobertura' : 'Cobertura'} · ${fmt(r.cobertura.area, 0)} m² voltados para o céu</small><b>${fmt(r.cobertura.media, 0)} kWh/m²·ano</b></div><div><small>Potencial fotovoltaico estimado</small><b>${fmt(r.cobertura.fv / 1000, 1)} MWh/ano</b><small>70 % da área, módulos de 21 %, desempenho 80 %</small></div></div>` : '';
    const vento = clima?.horas?.some((h) => h.vento != null) ? rosaDosVentos(clima, { periodo: PERIODOS[S.periodo] }) : null;
    const abas = [['resultado', 'Resultado'], ['carta', 'Carta solar'], ...(vento?.svg ? [['vento', 'Ventos']] : [])];
    const corpo = S.aba === 'carta'
      ? `<div class="ps-carta">${cartaSolar(clima?.local || loc, { tam: 300 })}</div><div class="ps-dica">Trajetória do sol no dia 21 de cada mês, com as horas. ${esc(loc.city || '')}</div>`
      : S.aba === 'vento' && vento
        ? `<div class="ps-carta">${vento.svg}</div><div class="ps-dica">Vento predominante <b>${vento.predominante}</b> (${fmt(vento.frequencia * 100, 0)} % das horas, ${fmt(vento.velocidade, 1)} m/s); calmaria ${fmt(vento.calmaria * 100, 0)} %. A cor de cada setor é a velocidade média. Passe o mouse para ver os números.</div>`
        : `${legenda}${selTxt}${ori}${fv}${r ? `<div class="ps-dica">${fmt(r.n, 0)} pontos · ${fmt(r.ms / 1000, 1)} s${clima ? '' : ' · céu claro: valores acima do real'}</div>` : '<div class="ps-dica">Escolha o período e clique em Calcular. As faces do modelo ganham cores pela energia solar que recebem, já com as sombras do próprio modelo e do terreno.</div>'}`;
    el.innerHTML = `
      <div class="ps-topo"><b>ANÁLISE SOLAR</b><button class="mini" id="psFechar" title="Fechar e limpar o mapa">×</button></div>
      <div class="ps-fonte">${fonte}</div>
      <div class="ps-linha"><button class="botao mini-bt" id="psEPW">Carregar EPW ou .zip…</button>${clima ? '<button class="botao mini-bt" id="psCeu">Usar céu claro</button>' : ''}<a href="https://climate.onebuilding.org/WMO_Region_3_South_America/BRA_Brazil/index.html" target="_blank" rel="noopener">onde baixar</a><input type="file" id="psArq" accept=".epw,.zip" hidden></div>
      <div class="ps-grade">
        <label>Período<select id="psPer">${Object.entries(PERIODOS).map(([k, p]) => `<option value="${k}"${k === S.periodo ? ' selected' : ''}>${p.nome}</option>`).join('')}</select></label>
        <label>Horas<span class="ps-horas"><input type="number" id="psH0" min="0" max="23" value="${S.h0}"> às <input type="number" id="psH1" min="1" max="24" value="${S.h1}"></span></label>
        <label>Medir<select id="psMet"><option value="rad"${S.metrica === 'rad' ? ' selected' : ''}>Radiação (kWh/m²)</option><option value="horas"${S.metrica === 'horas' ? ' selected' : ''}>Horas de sol direto</option></select></label>
        <label>Precisão<select id="psPasso">${[[1, 'Rápida (1 m)'], [0.5, 'Média (50 cm)'], [0.25, 'Fina (25 cm)']].map(([v, t]) => `<option value="${v}"${v === S.passo ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <label class="ps-chk"><input type="checkbox" id="psTer"${S.terreno ? ' checked' : ''}> Pintar também o terreno</label>
      <div class="ps-linha"><button class="botao primario" id="psCalc">${r ? 'Recalcular' : 'Calcular'}</button>${r ? '<button class="botao mini-bt" id="psCSV">Exportar .csv</button><button class="botao mini-bt" id="psLimpar">Limpar</button>' : ''}</div>
      <div class="ps-prog" id="psProg" hidden><i></i></div>
      <div class="ps-abas">${abas.map(([k, t]) => `<button data-aba="${k}" class="${S.aba === k ? 'ativo' : ''}">${t}</button>`).join('')}</div>
      <div class="ps-corpo">${corpo}</div>`;
    el.querySelector('#psFechar').onclick = () => { el.hidden = true; document.querySelector('#bAnaliseSolar')?.classList.remove('ativo'); app.renderer.definirAnalise(null); app.pedirDesenho(); };
    el.querySelector('#psEPW').onclick = () => el.querySelector('#psArq').click();
    el.querySelector('#psArq').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { S.clima = lerEPW(await textoDoEPW(f)); guardarClima(S.clima); S.resultado = null; app.aviso(`Clima: ${S.clima.local.cidade} (${S.clima.horas.length} horas)`); } catch (err) { app.aviso(err.message); }
      desenhar();
    };
    el.querySelector('#psCeu')?.addEventListener('click', () => { S.clima = null; try { localStorage.removeItem(CHAVE); } catch { /* */ } S.resultado = null; desenhar(); });
    el.querySelector('#psPer').onchange = (e) => { S.periodo = e.target.value; desenhar(); };
    el.querySelector('#psMet').onchange = (e) => { S.metrica = e.target.value; if (S.resultado) pintar(); desenhar(); };
    el.querySelector('#psPasso').onchange = (e) => { S.passo = +e.target.value; };
    el.querySelector('#psH0').onchange = (e) => { S.h0 = Math.max(0, Math.min(23, +e.target.value || 0)); };
    el.querySelector('#psH1').onchange = (e) => { S.h1 = Math.max(1, Math.min(24, +e.target.value || 24)); };
    el.querySelector('#psTer').onchange = (e) => { S.terreno = e.target.checked; };
    el.querySelector('#psCalc').onclick = () => rodar();
    el.querySelector('#psLimpar')?.addEventListener('click', () => { S.resultado = null; app.renderer.definirAnalise(null); app.pedirDesenho(); desenhar(); });
    el.querySelector('#psCSV')?.addEventListener('click', () => exportarCSV());
    el.querySelectorAll('[data-esc]').forEach((b) => (b.onclick = () => { S.escala = b.dataset.esc; pintar(); desenhar(); }));
    el.querySelectorAll('[data-aba]').forEach((b) => (b.onclick = () => { S.aba = b.dataset.aba; desenhar(); }));
  };

  // pinta as amostras conforme a métrica (radiação ou horas) e recalcula o resumo
  const pintar = () => {
    const r = S.resultado, v = S.metrica === 'rad' ? r.rad : r.horas, res = resumir(r.amostras, v, prj.northAngle || 0, r.ceuVisto);
    const [mn, mx] = S.escala === 'fachadas' && res.fachadas ? res.fachadas : [res.min, res.max];
    Object.assign(r, { resumo: res, min: mn, max: mx });
    // cobertura: faces voltadas para cima das coberturas (ou das lajes do último nível, se não houver cobertura)
    let area = 0, soma = 0;
    // sem cobertura modelada, vale a laje mais alta (a laje de forro/cobertura da casa térrea)
    let cobs = new Set(app.modelo.elementos.filter((e) => e.cls === 'roof').map((e) => e.id)); const laje = !cobs.size;
    if (!cobs.size) { const lajes = app.modelo.elementos.filter((e) => e.cls === 'slab').map((e) => ({ e, z: app.geos.get(e.id)?.z1 ?? -Infinity })); const zt = Math.max(...lajes.map((x) => x.z)); cobs = new Set(lajes.filter((x) => x.z > zt - 0.05).map((x) => x.e.id)); }
    for (const [id, q] of res.porDono) if (cobs.has(id)) { area += q.areaTopo; soma += q.somaTopo; }
    r.cobertura = area > 0 && S.metrica === 'rad' ? { area, media: soma / area, fv: potencialFV(soma / area, area), laje } : null;
    app.renderer.definirAnalise(r.amostras.pos, coresDasAmostras(v, mn, mx));
    app.pedirDesenho();
  };

  const rodar = async () => {
    const t0 = performance.now(), m = app.modelo, geos = app.geos, prog = el.querySelector('#psProg');
    const clima = S.clima || ceuClaro({ lat: loc.lat ?? -23.3, lon: loc.lon ?? -51.17, tz: loc.tz ?? -3 });
    const ceu = ceuCumulativo(clima, prj.northAngle || 0, PERIODOS[S.periodo], S.h0, S.h1);
    // obstruções: tudo que é sólido e visível (o vidro deixa passar); superfícies: o mesmo, mais o vidro
    const obst = [], sup = [];
    for (const e of m.elementos) {
      if (IGNORAR.has(e.cls) || !m.visivel(e)) continue;
      const g = geos.get(e.id); if (!g) continue;
      for (const k of ['solid', 'frame', 'leaf']) if (g[k]?.pos?.length) obst.push(g[k].pos);
      if (e.cls === 'terrain' && !S.terreno) continue;
      if (g.solid?.pos?.length) sup.push({ id: e.id, malha: g.solid });
      if (g.glass?.pos?.length) sup.push({ id: e.id, malha: g.glass });
    }
    if (!sup.length) { app.aviso('Não há faces para analisar'); return; }
    const tot = obst.reduce((s, a) => s + a.length, 0), tris = new Float32Array(tot);
    let o = 0; for (const a of obst) { tris.set(a, o); o += a.length; }
    const bvh = construirBVH(tris), amostras = amostrar(sup, S.passo);
    if (amostras.n > 250000) { app.aviso(`São ${fmt(amostras.n, 0)} pontos: escolha uma precisão menor`); return; }
    prog.hidden = false; const barra = prog.querySelector('i');
    el.querySelector('#psCalc').disabled = true;
    const r = await calcular(amostras, ceu, bvh, { aoProgresso: (f) => new Promise((ok) => { barra.style.width = `${f * 100}%`; requestAnimationFrame(() => ok()); }) });
    S.resultado = { ...r, amostras, n: amostras.n, ms: performance.now() - t0 };
    pintar(); desenhar();
    app.aviso(`Análise solar pronta: ${fmt(amostras.n, 0)} pontos`);
  };

  const exportarCSV = () => {
    const r = S.resultado, linhas = ['elemento;classe;area_m2;media_kwh_m2;media_horas_sol'];
    const h = resumir(r.amostras, r.horas, prj.northAngle || 0, r.ceuVisto).porDono, k = resumir(r.amostras, r.rad, prj.northAngle || 0, r.ceuVisto).porDono;
    for (const [id, q] of k) { const e = app.modelo.el(id); linhas.push([e?.name || e?.number || id, e?.cls, fmt(q.area, 2), fmt(q.soma / q.area, 1), fmt(h.get(id).soma / h.get(id).area, 0)].join(';')); }
    app.baixar(app.nomeArquivo('_analise_solar.csv'), new TextEncoder().encode('﻿' + linhas.join('\r\n')), 'text/csv');
  };

  app.aoSelecionarSolar = () => { if (!el.hidden && S.resultado) desenhar(); };
  desenhar();
}
