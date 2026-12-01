// Caderno de Pranchas: folhas com várias vistas (plantas, cortes, fachadas, quadros) posicionadas em mm,
// cada uma na sua escala; quadros de áreas, esquadrias e Projeto legal; montagem automática do Projeto legal.

import { desenharDetalhePDF, tamanhoDetalhe } from './detalhes.js';
import { FORMATOS, ESCALAS, limitesPlanta, desenharPlanta, desenharImagem, desenharQuadro, tamanhoQuadro, tituloVista, norte, carimbo, montarPDF } from './pdf.js';
import { areaConstruida } from './ambientes.js';
import { representacao } from './atributos.js';

const MARGEM = 10, CARIMBO_H = 34;
const br = (v, c = 2) => Number(v || 0).toFixed(c).replace('.', ',');
const pct = (v) => `${br(v * 100, 1)}%`;

// ---------- quadros ----------
export function quadroAreas(modelo, geos, nivelId = null) {
  const zs = modelo.elementos.filter((e) => e.cls === 'zone' && (!nivelId || e.level === nivelId))
    .sort((a, b) => (a.level + a.number).localeCompare(b.level + b.number));
  const linhas = zs.map((z) => [z.number, z.name, modelo.nivel(z.level).name, z.floor || '—', br(geos.get(z.id)?.area)]);
  const tot = zs.reduce((s, z) => s + (geos.get(z.id)?.area || 0), 0);
  return { titulo: 'Quadro de áreas', colunas: [['Nº', 12, 'e'], ['Ambiente', 46, 'e'], ['Nível', 28, 'e'], ['Piso', 38, 'e'], ['Área (m²)', 22, 'd']],
    linhas, total: ['', 'Área útil total', '', '', br(tot)] };
}

export function quadroEsquadrias(modelo) {
  const grupos = new Map();
  for (const o of modelo.elementos.filter((e) => e.cls === 'opening')) {
    const md = modelo.medidasAbertura(o);
    const k = `${o.type}|${md.width}|${md.height}|${md.sill}`;
    if (!grupos.has(k)) grupos.set(k, { tipo: o.type, md, n: 0 });
    grupos.get(k).n++;
  }
  const lst = [...grupos.values()].sort((a, b) => (a.md.kind + a.tipo).localeCompare(b.md.kind + b.tipo));
  return { titulo: 'Quadro de esquadrias', colunas: [['Código', 18, 'e'], ['Descrição', 56, 'e'], ['L × H (m)', 26, 'd'], ['Peitoril', 18, 'd'], ['Qtd.', 14, 'd']],
    linhas: lst.map((g) => [g.tipo, g.md.nome, `${br(g.md.width)} × ${br(g.md.height)}`, br(g.md.sill), String(g.n)]),
    total: ['', 'Total', '', '', String(lst.reduce((s, g) => s + g.n, 0))] };
}

// área construída por nível (projeção com as paredes) e os índices do Projeto legal
export function estatisticasLegal(modelo, geos) {
  const porNivel = [];
  for (const l of modelo.niveisOrdenados()) {
    const obs = [];
    for (const e of modelo.elementos) {
      if (e.level !== l.id || !modelo.visivel(e)) continue;
      const g = geos.get(e.id);
      if ((e.cls === 'wall' || e.cls === 'column') && g?.contorno) obs.push(g.contorno);
    }
    const r = areaConstruida(obs, obs.flat());
    if (r.area > 0) porNivel.push({ id: l.id, nome: l.name, area: r.area, contornos: r.contornos });
  }
  const total = porNivel.reduce((s, n) => s + n.area, 0);
  const projecao = porNivel.reduce((s, n) => Math.max(s, n.area), 0);
  const t = modelo.doc.project?.terreno || {};
  const lote = modelo.elementos.find((e) => e.cls === 'lote');
  const ter = +t.area || (lote ? Math.abs(lote.pts.reduce((s, p, i, a) => s + p[0] * a[(i + 1) % a.length][1] - a[(i + 1) % a.length][0] * p[1], 0)) / 2 : 0), perm = +t.permeavel || 0;
  return { porNivel, total, projecao, terreno: ter, permeavel: perm,
    TO: ter ? projecao / ter : null, CA: ter ? total / ter : null, TP: ter ? perm / ter : null };
}

export function quadroLegal(est) {
  const linhas = est.porNivel.map((n) => [`Área construída · ${n.nome}`, `${br(n.area)} m²`]);
  linhas.push(['Área construída total', `${br(est.total)} m²`], ['Área de projeção', `${br(est.projecao)} m²`],
    ['Área do terreno', est.terreno ? `${br(est.terreno)} m²` : 'informar em Projeto → Local'],
    ['Taxa de ocupação (TO)', est.TO != null ? pct(est.TO) : '—'], ['Coeficiente de aproveitamento (CA)', est.CA != null ? br(est.CA) : '—'],
    ['Área permeável', est.permeavel ? `${br(est.permeavel)} m²` : '—'], ['Taxa de permeabilidade', est.TP != null ? pct(est.TP) : '—']);
  return { titulo: 'Estatísticas do projeto', colunas: [['Índice', 82, 'e'], ['Valor', 44, 'd']], linhas };
}

export function quadroDe(modelo, geos, ref) {
  if (ref === 'areas') return quadroAreas(modelo, geos);
  if (ref === 'esquadrias') return quadroEsquadrias(modelo);
  if (ref === 'legal') return quadroLegal(estatisticasLegal(modelo, geos));
  return null;
}

// ---------- vistas na folha ----------
// tamanho do desenho no papel (mm); img: a imagem do corte já feita (largura e altura em metros)
export function tamanhoVista(modelo, geos, v, img) {
  if (v.tipo === 'planta') {
    const { mn, mx } = limitesPlanta(modelo, geos, v.ref, !!representacao(modelo, v.repr).op.implantacao);
    return { w: ((mx[0] - mn[0]) * 1000) / v.escala, h: ((mx[1] - mn[1]) * 1000) / v.escala };
  }
  if (v.tipo === 'corte') return img ? { w: (img.larguraM * 1000) / v.escala + 26, h: (img.alturaM * 1000) / v.escala } : { w: 150, h: 60 };
  if (v.tipo === 'quadro') { const q = quadroDe(modelo, geos, v.ref); return q ? tamanhoQuadro(q) : { w: 60, h: 20 }; }
  if (v.tipo === 'detalhe') { const det = (modelo.doc.detalhes || []).find((x) => x.id === v.ref); return det ? tamanhoDetalhe(modelo, geos, det, v.escala || det.escala) : { w: 50, h: 30 }; }
  return { w: 50, h: 30 };
}

// retângulo da vista na folha (mm, y para cima): planta e corte centrados em (x, y); quadro a partir do canto superior esquerdo
export function caixaVista(modelo, geos, v, img) {
  const t = tamanhoVista(modelo, geos, v, img);
  if (v.tipo === 'quadro') return { x0: v.x, y0: v.y - t.h, x1: v.x + t.w, y1: v.y };
  const extra = v.tipo === 'corte' ? 26 : 0;
  return { x0: v.x - (t.w - extra) / 2, y0: v.y - t.h / 2, x1: v.x + (t.w - extra) / 2 + extra, y1: v.y + t.h / 2 };
}

export function nomeVista(modelo, v, secoes = []) {
  if (v.tipo === 'planta') return v.repr?.mvo === 'MV-SIT' ? 'Situação e implantação' : `Planta ${modelo.nivel(v.ref).name}`;
  if (v.tipo === 'corte') return secoes.find((s) => s.id === v.ref)?.name || 'Corte';
  if (v.tipo === 'detalhe') { const det = (modelo.doc.detalhes || []).find((x) => x.id === v.ref); return det ? `${det.numero} · ${det.nome}` : 'Detalhe'; }
  return { areas: 'Quadro de áreas', esquadrias: 'Quadro de esquadrias', legal: 'Estatísticas do projeto' }[v.ref] || 'Quadro';
}

// conteúdo PDF de uma folha do caderno; imgs: Map(chave → imagem do corte), chave = `${ref}|${escala}`
// prancha-modelo (mestre) da folha: a escolhida, ou a do formato
export function mestreDe(modelo, folha) {
  const ms = modelo.doc.masters || [];
  return ms.find((x) => x.id === folha.mestre) || ms.find((x) => x.formato === folha.formato) || null;
}

export function conteudoFolha(modelo, geos, folha, imgs, num, total, secoes = []) {
  const [W, H] = FORMATOS[folha.formato] || FORMATOS.A3;
  const c = [], imagens = [];
  const escalas = new Set();
  let temPlanta = false;
  for (const v of folha.vistas) {
    const nome = nomeVista(modelo, v, secoes);
    if (v.tipo === 'planta') {
      const nv = modelo.nivel(v.ref);
      desenharPlanta(c, modelo, geos, nv, v.x, v.y, v.escala, v.repr || null);
      const cx = caixaVista(modelo, geos, v);
      tituloVista(c, cx.x0, cx.y0 - 6, nome, `Escala 1:${v.escala} · cota ${nv.elevation >= 0 ? '+' : ''}${br(nv.elevation)}`);
      escalas.add(v.escala); temPlanta = true;
    } else if (v.tipo === 'corte') {
      const img = imgs?.get(`${v.ref}|${v.escala}`);
      const cx = caixaVista(modelo, geos, v, img);
      if (img?.vetor) desenharImagem(c, { ...img, repr: v.repr || null }, cx.x0, cx.y0, null, modelo);
      else if (img) { imagens.push(img); desenharImagem(c, img, cx.x0, cx.y0, `Im${imagens.length}`); }
      else c.push(`0.6 G ${(0.2 * 72 / 25.4).toFixed(2)} w [2 2] 0 d ${(cx.x0 * 72 / 25.4).toFixed(2)} ${(cx.y0 * 72 / 25.4).toFixed(2)} ${((cx.x1 - cx.x0) * 72 / 25.4).toFixed(2)} ${((cx.y1 - cx.y0) * 72 / 25.4).toFixed(2)} re S [] 0 d 0 G`);
      tituloVista(c, cx.x0, cx.y0 - 6, nome, `Escala 1:${v.escala}`);
      escalas.add(v.escala);
    } else if (v.tipo === 'quadro') {
      const q = quadroDe(modelo, geos, v.ref);
      if (q) desenharQuadro(c, q, v.x, v.y);
    } else if (v.tipo === 'detalhe') {
      const det = (modelo.doc.detalhes || []).find((x) => x.id === v.ref);
      if (!det) continue;
      const cx = caixaVista(modelo, geos, v);
      desenharDetalhePDF(c, modelo, geos, det, cx.x0, cx.y0, v.escala || det.escala, secoes);
      tituloVista(c, cx.x0, cx.y0 - 6, nome.toUpperCase(), `Escala 1:${v.escala || det.escala}`);
      escalas.add(v.escala || det.escala);
    }
  }
  if (temPlanta) norte(c, modelo, W - MARGEM - 14, H - MARGEM - 16);
  const esc = escalas.size === 1 ? [...escalas][0] : escalas.size ? 'INDICADA' : '—';
  c.push(carimbo(modelo, { data: folha.data, mestre: mestreDe(modelo, folha) }, W, H, String(folha.nome).toUpperCase(), esc, num, total));
  return { W, H, conteudo: c.join('\n'), imagens, escala: esc };
}

export function exportarCaderno(modelo, geos, folhas, imgs, secoes = []) {
  const pags = folhas.map((f, i) => conteudoFolha(modelo, geos, f, imgs, i + 1, folhas.length, secoes));
  return montarPDF(modelo, pags);
}

// ---------- montagem automática ----------
// área útil da folha (fora da margem, do carimbo e do norte)
export function areaUtil(formato) {
  const [W, H] = FORMATOS[formato] || FORMATOS.A3;
  return { x0: MARGEM + 6, y0: MARGEM + CARIMBO_H + 16, x1: W - MARGEM - 6, y1: H - MARGEM - 30, W, H };
}

// maior escala da lista em que o desenho (metros) cabe em (w × h) mm
export function escalaQueCabe(larguraM, alturaM, w, h) {
  return ESCALAS.find((e) => (larguraM * 1000) / e <= w && (alturaM * 1000) / e <= h) || 500;
}

// põe as vistas da folha em linha, da esquerda para a direita (quebra a linha quando acaba o espaço)
export function arrumar(modelo, geos, folha, imgs) {
  const u = areaUtil(folha.formato);
  let x = u.x0, yTopo = u.y1, alturaLinha = 0;
  for (const v of folha.vistas) {
    const img = v.tipo === 'corte' ? imgs?.get(`${v.ref}|${v.escala}`) : null;
    const t = tamanhoVista(modelo, geos, v, img);
    const h = t.h + 14; // título embaixo
    if (x + t.w > u.x1 && x > u.x0) { x = u.x0; yTopo -= alturaLinha + 8; alturaLinha = 0; }
    if (v.tipo === 'quadro') { v.x = Math.round(x); v.y = Math.round(yTopo); }
    else { const extra = v.tipo === 'corte' ? 26 : 0; v.x = Math.round(x + (t.w - extra) / 2); v.y = Math.round(yTopo - t.h / 2); }
    x += t.w + 14;
    alturaLinha = Math.max(alturaLinha, h);
  }
  return folha;
}

let seqVista = 1;
export const novaVista = (tipo, ref, escala, x = 0, y = 0) => ({ id: 'VT' + Date.now().toString(36) + (seqVista++), tipo, ref, escala, x, y });

// Projeto legal de um clique: plantas, cortes, fachadas, quadros e estatísticas, numerados
// medidas: função (ref) → { larguraM, alturaM } das vistas de corte (para escolher a escala)
export function montarProjetoLegal(modelo, geos, secoes, medidas, formato = 'A3') {
  const u = areaUtil(formato), W = u.x1 - u.x0, H = u.y1 - u.y0;
  const folhas = [];
  const nova = (nome, pasta) => { const f = { id: 'F' + (folhas.length + 1) + Date.now().toString(36), numero: '', nome, pasta, formato, vistas: [] }; folhas.push(f); return f; };
  const niveis = modelo.niveisOrdenados().filter((l) => modelo.elementos.some((e) => e.level === l.id && (e.cls === 'wall' || e.cls === 'zone')));
  // uma escala comum para as plantas (a que cabe a maior com o quadro ao lado)
  let escP = 50;
  for (const l of niveis) {
    const { mn, mx } = limitesPlanta(modelo, geos, l.id);
    escP = Math.max(escP, escalaQueCabe(mx[0] - mn[0] + 1, mx[1] - mn[1] + 2, W - 140, H));
  }
  // situação e implantação: quando há lote (o lote, os recuos, o terreno e a projeção do edifício)
  const lote = modelo.elementos.find((e) => e.cls === 'lote');
  if (lote && niveis.length) {
    const { mn, mx } = limitesPlanta(modelo, geos, lote.level, true);
    const esc = Math.max(100, escalaQueCabe(mx[0] - mn[0], mx[1] - mn[1], W - 140, H));
    const f = nova('Situação e implantação', 'Implantação');
    const v = novaVista('planta', lote.level, esc); v.repr = { mvo: 'MV-SIT', sobre: 'SG-NADA', canetas: 'CN-ARQ100' };
    f.vistas.push(v, novaVista('quadro', 'legal', 0));
  }
  niveis.forEach((l, i) => {
    const f = nova(`Planta ${l.name}`, 'Plantas');
    f.vistas.push(novaVista('planta', l.id, escP));
    if (i === 0) f.vistas.push(novaVista('quadro', 'areas', 0), ...(lote ? [] : [novaVista('quadro', 'legal', 0)]));
  });
  // cortes e fachadas: dois por folha, na escala das plantas quando couber
  const cs = secoes.filter((s) => s.kind === 'corte'), fs = secoes.filter((s) => s.kind === 'fachada');
  const porFolha = (lista, nome, pasta) => {
    for (let i = 0; i < lista.length; i += 2) {
      const par = lista.slice(i, i + 2), f = nova(par.map((s) => s.name).join(' e ') || nome, pasta);
      for (const s of par) {
        const md = medidas(s.id);
        const esc = Math.max(escP, escalaQueCabe(md.larguraM + 1.2, md.alturaM + 0.5, W - 40, H / 2 - 20));
        f.vistas.push(novaVista('corte', s.id, esc));
      }
    }
  };
  porFolha(cs, 'Cortes', 'Cortes');
  porFolha(fs, 'Fachadas', 'Fachadas');
  if (modelo.elementos.some((e) => e.cls === 'opening')) nova('Quadro de esquadrias', 'Quadros').vistas.push(novaVista('quadro', 'esquadrias', 0));
  folhas.forEach((f, i) => { f.numero = `A${String(i + 1).padStart(2, '0')}`; });
  return folhas;
}
