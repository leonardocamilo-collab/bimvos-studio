// API DO STUDIO: executa os comandos do catálogo (js/apiCatalogo.js) sobre o modelo aberto. Cada comando que muda
// o modelo é um passo do Desfazer. Serve à IA (pelo servidor MCP, tools/bimvos-mcp.mjs) e a scripts (window.bimvos).
// ctx = { modelo, geos: () => Map, app? } — sem app (nos testes) os comandos de vista e imagem respondem que não há tela.
import { CATALOGO_API } from './apiCatalogo.js';
import { quantitativos } from './geom.js';
import { exportarIFC } from './ifc.js';
import { moverElementos, moverVertical } from './edicao.js';
import { exemplo, assar } from './parametrico.js';
import { estadoObra, calcPrevia, ETAPAS } from './obra.js';
import { calcTarefas, somaDias } from './obra5dCalc.js';
import { BIBLIOTECA_BIMVOS } from './bibliotecaBimvos.js';
import { carregarNoProjeto } from './biblioteca.js';

const r3 = (v) => Math.round(v * 1000) / 1000;
const pt = (p) => [r3(+p[0]), r3(+p[1])];

export function criarAPI(ctx) {
  const m = ctx.modelo, G = () => ctx.geos();
  const nivelDe = (n) => {
    if (n == null || n === '') return ctx.app?.nivelAtualId || m.niveisOrdenados()[0].id;
    const l = m.doc.levels.find((x) => x.id === n || x.name.toLowerCase() === String(n).toLowerCase());
    if (!l) throw new Error(`Nível "${n}" não existe. Níveis: ${m.doc.levels.map((x) => x.name).join(', ')}`);
    return l.id;
  };
  const tipoDe = (lista, id, nome) => { if (!id) return undefined; if (!(m.doc[lista] || []).some((t) => t.id === id)) throw new Error(`Tipo de ${nome} "${id}" não existe (veja listar_tipos)`); return id; };
  const resumo = (e) => {
    const o = { id: e.id, classe: e.cls, nivel: e.level && m.nivel(e.level).name };
    if (e.type) o.tipo = e.type; if (e.name) o.nome = e.name;
    for (const k of ['a', 'b', 'p', 'height', 'base', 'z', 'offset', 's', 'wall', 'kind']) if (e[k] != null && e[k] !== '') o[k] = e[k];
    if (e.pts) o.pontos = e.pts.length;
    return o;
  };
  const op = (nome, fn) => { let r; m.operar(`IA · ${nome}`, (d) => { r = fn(d); }); return r; };

  const H = {
    info_projeto: () => {
      const cont = {}; for (const e of m.elementos) cont[e.cls] = (cont[e.cls] || 0) + 1;
      const p = m.doc.project || {};
      return { nome: p.name || p.nome || 'Projeto', endereco: p.address || p.endereco || '', niveis: m.niveisOrdenados().map((l) => ({ id: l.id, nome: l.name, cota: l.elevation, altura: l.height })), elementos: cont,
        tipos: { paredes: m.doc.wallTypes.length, lajes: m.doc.slabTypes.length, pilares: (m.doc.columnTypes || []).length, esquadrias: m.doc.openingTypes.length, objetos: (m.doc.objectTypes || []).length }, nivelAberto: ctx.app ? m.nivel(ctx.app.nivelAtualId).name : null };
    },
    listar_elementos: ({ classe, nivel, limite = 200 }) => {
      const nv = nivel ? nivelDe(nivel) : null;
      const l = m.elementos.filter((e) => (!classe || e.cls === classe) && (!nv || e.level === nv));
      return { total: l.length, elementos: l.slice(0, Math.min(2000, limite)).map(resumo) };
    },
    ler_elemento: ({ id }) => {
      const e = m.el(id); if (!e) throw new Error(`Elemento ${id} não existe`);
      const q = quantitativos(m, G()).filter((x) => x.id === id);
      return { ...JSON.parse(JSON.stringify(e)), quantidades: q };
    },
    listar_tipos: ({ categoria }) => {
      const k = { paredes: 'wallTypes', lajes: 'slabTypes', pilares: 'columnTypes', vigas: 'beamTypes', esquadrias: 'openingTypes', objetos: 'objectTypes', materiais: 'materials' }[categoria];
      if (!k) throw new Error('Categoria: paredes, lajes, pilares, vigas, esquadrias, objetos ou materiais');
      return (m.doc[k] || []).map((t) => ({ id: t.id, nome: t.name || t.nome, ...(t.thickness != null ? { espessura: t.thickness } : {}), ...(t.kind ? { tipo: t.kind } : {}), ...(t.width != null ? { largura: t.width, altura: t.height } : {}), ...(t.cat ? { categoria: t.cat } : {}) }));
    },
    quantitativos: ({ agrupar = true }) => {
      const q = quantitativos(m, G());
      if (!agrupar) return q;
      const g = new Map();
      for (const x of q) { const k = `${x.cls}|${x.tipo}`; const s = g.get(k) || { classe: x.cls, tipo: x.tipo, quantos: 0, comprimento: 0, area: 0, volume: 0, unidades: 0 }; s.quantos++; for (const c of ['comprimento', 'area', 'volume']) s[c] += x[c] || 0; s.unidades += x.un || 0; g.set(k, s); }
      return [...g.values()].map((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'number' ? r3(v) : v])));
    },
    orcamento: ({ pavimento }) => {
      const E = estadoObra(m, G()), P = E.cfg.precos, linhas = E.resumo.filter((r) => !pavimento || r.pavimento === pavimento);
      const tot = linhas.reduce((s, r) => s + (P[r.chave] != null ? r.quantidade * P[r.chave] : 0), 0), pv = calcPrevia(E.cfg.previa, E.resumo, P, E.area.total);
      const ts = calcTarefas(E.resumo, E.pavimentos, E.cfg.plano.duracoes, E.cfg.plano.sequencia, P);
      return { servicos: linhas.map((r) => ({ pavimento: r.pavimento, etapa: `${r.etapa_id} ${ETAPAS.find((e) => e.id === r.etapa_id)?.nome || ''}`, codigo: r.codigo, servico: r.servico, unidade: r.unidade, quantidade: r.quantidade, preco: P[r.chave] ?? null, total: P[r.chave] != null ? r3(r.quantidade * P[r.chave]) : null })),
        medido_no_modelo: r3(tot), sem_preco: [...new Set(linhas.filter((r) => P[r.chave] == null).map((r) => r.servico))].length,
        previa: { total: r3(pv.total), area_m2: pv.area, por_m2: pv.area ? r3(pv.total / pv.area) : null, cub: E.cfg.previa.cub, projeto: E.cfg.previa.projeto, medido: r3(pv.medido), estimado_cub: r3(pv.estimado), fora_do_cub: r3(pv.fora), reserva: r3(pv.reserva) },
        prazo_dias: Math.max(0, ...ts.map((t) => t.fim)) };
    },
    definir_precos: ({ precos }) => {
      const E = estadoObra(m, G()), n = { ok: 0, nao: [] };
      op('Preços', (d) => { d.obra ||= {}; d.obra.precos = { ...(d.obra.precos || {}) };
        for (const p of precos) { const r = E.resumo.find((x) => x.servico === p.servico && x.unidade === p.unidade && (p.codigo == null || x.codigo === p.codigo)); if (!r) { n.nao.push(p.servico); continue; } d.obra.precos[r.chave] = +p.preco; n.ok++; } });
      return { definidos: n.ok, nao_encontrados: n.nao };
    },
    cronograma: ({ inicio, sequencia, duracoes }) => {
      if (inicio || sequencia || duracoes) op('Cronograma', (d) => { d.obra ||= {}; const E0 = estadoObra(m, G()); d.obra.plano = { ...E0.cfg.plano, ...(inicio ? { inicio } : {}), ...(sequencia ? { sequencia } : {}), duracoes: { ...E0.cfg.plano.duracoes, ...(duracoes || {}) } }; });
      const E = estadoObra(m, G()), ts = calcTarefas(E.resumo, E.pavimentos, E.cfg.plano.duracoes, E.cfg.plano.sequencia, E.cfg.precos), dt = (n) => somaDias(E.cfg.plano.inicio, n).toISOString().slice(0, 10);
      return { inicio: E.cfg.plano.inicio, sequencia: E.cfg.plano.sequencia, prazo_dias: Math.max(0, ...ts.map((t) => t.fim)), tarefas: ts.map((t) => ({ chave: t.chave, etapa: `${t.etapa} ${ETAPAS.find((e) => e.id === t.etapa)?.nome || ''}`, pavimento: t.pavimento, inicio: dt(t.ini), fim: dt(t.fim), dias: t.dias, folga: t.folga, critica: t.critica, custo: r3(t.custo) })) };
    },
    captura_tela: () => {
      if (!ctx.app) throw new Error('Sem tela (rodando sem o navegador)');
      ctx.app.renderer.desenhar();
      return { imagem: ctx.app.canvas.toDataURL('image/png') };
    },

    criar_parede: ({ a, b, nivel, tipo, altura, flecha }) => {
      const level = nivelDe(nivel), type = tipoDe('wallTypes', tipo, 'parede');
      const id = op('Parede', (d) => m.criarParede(d, pt(a), pt(b), { level, type, height: altura ?? null, bulge: flecha || 0 }));
      return { criado: id };
    },
    criar_paredes_contorno: ({ pontos, nivel, tipo, altura }) => {
      const level = nivelDe(nivel), type = tipoDe('wallTypes', tipo, 'parede'), P = pontos.map(pt);
      const ids = op('Paredes', (d) => P.map((p, i) => m.criarParede(d, p, P[(i + 1) % P.length], { level, type, height: altura ?? null })));
      return { criados: ids };
    },
    criar_laje: ({ pontos, nivel, tipo, desnivel }) => ({ criado: op('Laje', (d) => m.criarLaje(d, pontos.map(pt), { level: nivelDe(nivel), type: tipoDe('slabTypes', tipo, 'laje'), offset: desnivel || 0 })) }),
    criar_pilar: ({ p, nivel, tipo, altura, giro }) => ({ criado: op('Pilar', (d) => m.criarPilar(d, pt(p), { level: nivelDe(nivel), type: tipoDe('columnTypes', tipo, 'pilar'), height: altura ?? null, rot: giro || 0 })) }),
    criar_viga: ({ a, b, nivel, tipo }) => ({ criado: op('Viga', (d) => m.criarViga(d, pt(a), pt(b), { level: nivelDe(nivel), type: tipoDe('beamTypes', tipo, 'viga') })) }),
    criar_abertura: ({ parede, tipo, posicao }) => {
      const w = m.el(parede); if (!w || w.cls !== 'wall') throw new Error(`Parede ${parede} não existe`);
      const t = tipo === 'porta' || !tipo ? m.doc.openingTypes.find((x) => x.kind === 'door') : tipo === 'janela' ? m.doc.openingTypes.find((x) => x.kind === 'window') : m.doc.openingTypes.find((x) => x.id === tipo);
      if (!t) throw new Error(`Tipo de esquadria "${tipo}" não existe (veja listar_tipos esquadrias)`);
      return { criado: op('Abertura', (d) => m.criarAbertura(d, parede, t.id, +posicao)) };
    },
    biblioteca: ({ busca, categoria }) => {
      const b = String(busca || '').toLowerCase(), noProj = new Set((m.doc.objectTypes || []).map((t) => t.id));
      return BIBLIOTECA_BIMVOS.filter((d) => (!categoria || d.categoria === categoria) && (!b || [d.nome, d.categoria, ...(d.tags || [])].join(' ').toLowerCase().includes(b)))
        .map((d) => ({ id: d.id, nome: d.nome, categoria: d.categoria, ifc: d.ifc, descricao: d.descricao, noProjeto: noProj.has(d.id), params: (d.params || []).map((q) => ({ k: q.k, nome: q.nome, tipo: q.tipo, padrao: q.pad, min: q.min, max: q.max })), orcamento: (d.orcamento || []).map((s) => s.servico) }));
    },
    criar_objeto: ({ tipo, p, nivel, giro, params }) => {
      const daBib = BIBLIOTECA_BIMVOS.find((d) => d.id === tipo);
      if (!(m.doc.objectTypes || []).some((t) => t.id === tipo) && !daBib) throw new Error(`Objeto "${tipo}" não existe (veja listar_tipos objetos ou biblioteca)`);
      return { criado: op('Objeto', (d) => { if (daBib && !d.objectTypes.some((t) => t.id === tipo)) carregarNoProjeto(m, d, daBib); const id = m.criarObjeto(d, tipo, pt(p), { level: nivelDe(nivel), rot: giro || 0 }); if (params && typeof params === 'object') d.elements[id].params = { ...params }; return id; }) };
    },
    criar_ambiente: ({ pontos, nome, nivel }) => ({ criado: op('Ambiente', (d) => m.criarAmbiente(d, pontos.map(pt), { level: nivelDe(nivel), name: nome })) }),
    criar_forma: ({ pontos, altura, base, nivel }) => ({ criado: op('Forma', (d) => m.criarForma(d, pontos.map(pt), { level: nivelDe(nivel), h: +altura, z: base || 0 })) }),
    criar_nivel: ({ nome, cota }) => ({ criado: op('Nível', (d) => { const id = 'N' + d.seq++; d.levels.push({ id, name: nome, elevation: r3(+cota), height: 2.8 }); return id; }) }),
    criar_parametrico: ({ exemplo: ex, assar: bake, parede }) => {
      const w = parede || m.elementos.find((e) => e.cls === 'wall' && !(Math.abs(e.bulge || 0) > 1e-4))?.id;
      const g = exemplo(ex, { parede: w, ponto: [0, 0, 1.5] });
      if (!g.nos.length) throw new Error(`Exemplo "${ex}" não existe`);
      const id = op('Paramétrico', (d) => m.criarParam(d, g, { level: nivelDe() }));
      let r = null; if (bake) r = op('Assar', (d) => assar(m, d, id));
      return { criado: id, ...(r ? { assados: r.criados } : {}) };
    },

    mover: ({ ids, dx = 0, dy = 0, dz = 0 }) => {
      const ok = ids.filter((id) => m.el(id)); if (!ok.length) throw new Error('Nenhum elemento encontrado');
      op('Mover', (d) => { if (dx || dy) moverElementos(d, ok, [+dx, +dy]); if (dz) moverVertical(d, ok, +dz); });
      return { movidos: ok.length };
    },
    alterar: ({ id, campos }) => {
      const e = m.el(id); if (!e) throw new Error(`Elemento ${id} não existe`);
      const PERM = ['type', 'level', 'height', 'name', 'rot', 'base', 'z', 'offset', 'a', 'b', 'p', 'pts', 'operacao', 'aberta', 'bulge', 'h', 'width', 'sill', 'flip', 'hand', 'number', 'cat', 'material', 'color'];
      const fora = Object.keys(campos).filter((k) => !PERM.includes(k)); if (fora.length) throw new Error(`Campos não permitidos: ${fora.join(', ')}`);
      if (campos.level) campos.level = nivelDe(campos.level);
      op('Alterar', (d) => Object.assign(d.elements[id], campos));
      return { alterado: id };
    },
    apagar: ({ ids }) => { const ok = ids.filter((id) => m.el(id)); op('Apagar', (d) => m.remover(d, ok)); return { apagados: ok.length }; },
    desfazer: () => ({ desfeito: m.undo() }),

    vista: ({ modo, nivel, estilo, lente_mm }) => {
      const app = ctx.app; if (!app) throw new Error('Sem tela (rodando sem o navegador)');
      if (nivel) app.nivelAtualId = nivelDe(nivel);
      if (modo === '3d' || modo === 'planta') app.modo(modo); else if (modo === 'enquadrar') app.enquadrar();
      if (estilo) app.estilo3d(estilo);
      if (lente_mm) app.definirCampoVisao((2 * Math.atan(12 / lente_mm) * 180) / Math.PI, true);
      return { modo: app.renderer.modo, nivel: m.nivel(app.nivelAtualId).name };
    },
    exportar_ifc: ({ versao = '4', baixar = false }) => {
      const esquema = { '2x3': 'IFC2X3', 4: 'IFC4', '4.3': 'IFC4X3' }[versao] || 'IFC4';
      const txt = exportarIFC(m, G(), { esquema });
      if (baixar && ctx.app) ctx.app.baixar(ctx.app.nomeArquivo(`_${esquema}.ifc`), txt, 'application/x-step');
      const classes = {}; for (const c of txt.matchAll(/=\s*(IFC[A-Z0-9]+)\(/g)) if (/WALL|SLAB|DOOR|WINDOW|COLUMN|BEAM|SPACE|ROOF|STAIR|RAILING|SHADING|PLATE|MEMBER|PROXY|FURNI|CURTAIN|COVERING/.test(c[1])) classes[c[1]] = (classes[c[1]] || 0) + 1;
      return { esquema, bytes: txt.length, classes, baixado: !!(baixar && ctx.app) };
    },
    executar_script: async ({ codigo }) => {
      if (!ctx.permitirScripts?.()) throw new Error('Scripts desligados: o usuário precisa ligar "Permitir scripts" em Janela → Conectar IA');
      // eslint-disable-next-line no-new-func
      const f = new Function('studio', 'modelo', 'app', `"use strict"; return (async () => { ${codigo} })();`);
      const r = await f(api, m, ctx.app);
      return { resultado: r === undefined ? null : JSON.parse(JSON.stringify(r)) };
    },
  };

  const api = {
    catalogo: CATALOGO_API,
    async chamar(nome, args = {}) {
      const h = H[nome]; if (!h) throw new Error(`Comando "${nome}" não existe`);
      const c = CATALOGO_API.find((x) => x.nome === nome);
      for (const k of c?.req || []) if (args[k] == null) throw new Error(`Falta o parâmetro "${k}"`);
      return await h(args || {});
    },
  };
  // atalhos: studio.criar_parede({…})
  for (const c of CATALOGO_API) api[c.nome] = (a) => api.chamar(c.nome, a);
  return api;
}
