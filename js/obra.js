// ORÇAMENTO (5D) E PLANEJAMENTO (4D) PELO MODELO — a mesma lógica do plugin BIMVOS para SketchUp (1.55):
// cada camada de cada elemento é medida pela geometria do Studio; cada material (e cada tipo de esquadria, cobertura,
// acabamento do ambiente…) traz a sua lista de serviços (nome, código SINAPI ou próprio, unidade, base de medição,
// fator, etapa). Uma linha por elemento × camada × serviço vai para o quadro detalhado; o resumo soma por pavimento,
// etapa e serviço — é a planilha que recebe os preços (5D) e vira as tarefas do cronograma (4D).
// A Prévia da obra completa o que não está modelado pelo CUB/m² (Sinduscon-PR), sem o arquiteto digitar preço.
// Tudo fica no documento (doc.obra): preços, serviços, critérios, plano, linha de base, medição e prévia.

import { servicosObjeto } from './biblioteca.js';
import { valoresObjeto } from './objetos.js';

export const ETAPAS = [
  ['01', 'Serviços preliminares'], ['02', 'Fundação'], ['03', 'Estrutura'], ['04', 'Vedações'], ['05', 'Cobertura'], ['06', 'Instalações'],
  ['07', 'Revestimentos'], ['08', 'Pisos'], ['09', 'Esquadrias'], ['10', 'Pintura'], ['11', 'Serviços finais'],
].map(([id, nome]) => ({ id, nome }));
export const BASES = { area: 'Área (m²)', volume: 'Volume (m³)', comprimento: 'Comprimento (m)', forma: 'Área de forma (m²)', unidade: 'Unidade (un)', massa: 'Massa (kg)', perimetro: 'Perímetro (m)' };
export const UNIDADES = ['m²', 'm³', 'm', 'kg', 'un', 'vb'];
export const SITUACOES = { a_executar: 'A executar', parcial: 'Parcial', medido_mes: 'Medido no mês', medido_antes: 'Medido antes' };
export const RGB_ETAPA = { '01': [154, 154, 146], '02': [0, 131, 0], '03': [42, 120, 214], '04': [235, 104, 52], '05': [232, 123, 164],
  '06': [98, 80, 214], '07': [27, 175, 122], '08': [237, 161, 0], '09': [227, 73, 72], '10': [154, 154, 146], '11': [154, 154, 146] };

const sv = (servico, base, unidade, etapa, fator = 1) => ({ servico, base, unidade, fator, codigo: '', etapa });
// serviços iniciais de cada material do Studio (os do plugin, pelo mesmo critério); códigos em branco: o escritório preenche
export const SERVICOS_PADRAO = {
  'M-CON': [sv('Concreto estrutural (fornecimento e lançamento)', 'volume', 'm³', '03'), sv('Forma', 'forma', 'm²', '03'), sv('Armação (taxa estimada 80 kg/m³, ajustar ao projeto estrutural)', 'volume', 'kg', '03', 80)],
  'M-MAD': [sv('Estrutura de madeira', 'volume', 'm³', '03')],
  'M-BC9': [sv('Alvenaria de vedação com bloco cerâmico', 'area', 'm²', '04')],
  'M-BC14': [sv('Alvenaria de vedação com bloco cerâmico', 'area', 'm²', '04')],
  'M-MON': [sv('Estrutura de drywall (montantes e guias)', 'area', 'm²', '04')],
  'M-REB': [sv('Chapisco', 'area', 'm²', '07'), sv('Emboço ou reboco', 'area', 'm²', '07')],
  'M-GES': [sv('Chapa de gesso acartonado', 'area', 'm²', '04')],
  'M-CP': [sv('Contrapiso', 'area', 'm²', '08')],
  'M-ACO': [sv('Estrutura metálica em perfis de aço (fornecimento e montagem)', 'massa', 'kg', '03'), sv('Pintura de estrutura metálica (fundo anticorrosivo e acabamento)', 'area', 'm²', '10')],
  'M-ACOE': [sv('Estrutura metálica em perfis de aço (fornecimento e montagem)', 'massa', 'kg', '03'), sv('Pintura de estrutura metálica (fundo anticorrosivo e acabamento)', 'area', 'm²', '10')],
  'M-PED': [sv('Elemento em pedra ou mármore (coluna, peça ornamental)', 'volume', 'm³', '03')],
  'M-TEL': [sv('Telhamento com telha cerâmica', 'area', 'm²', '05'), sv('Estrutura de madeira para telhado (tesouras, terças, caibros e ripas)', 'area', 'm²', '05')],
  'M-FIB': [sv('Telhamento com telha metálica', 'area', 'm²', '05'), sv('Estrutura metálica para cobertura', 'area', 'm²', '05')],
  'M-ALU': [], 'M-VID': [], 'M-TEC': [], 'M-LOU': [], 'M-TER': [], 'M-GRA': [], 'M-BRI': [],
  'M-CAL': [sv('Calçada de concreto', 'area', 'm²', '11')], 'M-PAV': [sv('Piso intertravado', 'area', 'm²', '11')], 'M-ASF': [sv('Pavimento asfáltico', 'area', 'm²', '11')],
};
// acabamentos do ambiente (o "acabamento" do plugin): piso, paredes, forro e rodapé, pela área e o perímetro do ambiente
export const ACABAMENTOS_PADRAO = [
  sv('Revestimento de piso', 'area', 'm²', '08'), sv('Rodapé', 'perimetro', 'm', '08'),
  sv('Pintura de paredes internas (látex, duas demãos)', 'parede', 'm²', '10'), sv('Pintura de teto', 'area', 'm²', '10'),
];

// critérios de medição (como os vãos saem das áreas), iguais aos do plugin
export const CRITERIOS_VAO = { todos: 'Desconta todos os vãos', acima_2: 'Desconta só vãos maiores que 2 m²', excedente_2: 'Desconta o que passa de 2 m² em cada vão', nenhum: 'Não desconta vãos' };
export const CRITERIOS_PADRAO = { vaos_nucleo: 'todos', vaos_revestimento: 'todos', vaos_ambiente: 'todos', vergas: false, transpasse_verga: 0.30 };
export function desconto(areas, criterio) {
  if (criterio === 'nenhum') return 0;
  if (criterio === 'acima_2') return areas.filter((a) => a > 2 + 1e-9).reduce((s, a) => s + a, 0);
  if (criterio === 'excedente_2') return areas.reduce((s, a) => s + Math.max(a - 2, 0), 0);
  return areas.reduce((s, a) => s + a, 0);
}

// ---------- Prévia da obra pelo CUB/m² (níveis 1 e 3 do plano de orçamento) ----------
// Sinduscon-PR, Setembro/2026 (emitida em 01/10/2026), NBR 12.721:2006, R$/m².
export const CUB_PR = {
  fonte: 'Sinduscon-PR', mes: 'Set/2026',
  valores: { 'R-1': { B: 2681.59, N: 3365.21, A: 4109.51 }, 'PP-4': { B: 2459.78, N: 3144.71 }, 'R-8': { B: 2327.91, N: 2738.93, A: 3328.10 }, PIS: { B: 1869.10 },
    'R-16': { N: 2657.44, A: 3388.41 }, 'CAL-8': { N: 3101.53, A: 3333.78 }, 'CSL-8': { N: 2674.19, A: 2969.34 }, 'CSL-16': { N: 3577.05, A: 3968.94 }, RP1Q: { N: 2903.54 }, GI: { N: 1475.96 } },
};
export const PROJETOS = { 'R-1': 'R-1 · Residência unifamiliar', 'PP-4': 'PP-4 · Prédio popular (4 pav.)', 'R-8': 'R-8 · Residencial multifamiliar (8 pav.)', PIS: 'PIS · Projeto de interesse social',
  'R-16': 'R-16 · Residencial multifamiliar (16 pav.)', 'CAL-8': 'CAL-8 · Comercial andar livre', 'CSL-8': 'CSL-8 · Comercial salas e lojas', 'CSL-16': 'CSL-16 · Comercial salas e lojas (16 pav.)', RP1Q: 'RP1Q · Residência popular', GI: 'GI · Galpão industrial' };
export const FORA_DO_CUB = 'fundações; elevadores; equipamentos e instalações especiais (aquecedores, ar-condicionado, bombas); urbanização, piscina, paisagismo; impostos, taxas e cartório; projetos; remuneração do construtor e do incorporador';
export const ETAPAS_CUB = { '01': [3, '2 a 4%'], '03': [19, '14 a 25%'], '04': [11, '8 a 12%'], '05': [8, '5 a 12%'], '06': [15, '10 a 18%'], '07': [14, '10 a 22%'], '08': [9, 'com revestimentos: 12 a 22%'], '09': [8, '6 a 15%'], '10': [6, '4 a 8%'], '11': [7, 'louças, metais, limpeza: 3 a 13%'] };
export const extrasPadrao = () => [
  { id: 'fundacoes', nome: 'Fundações', modo: 'pct_cub', valor: 8, ativo: true, ref: 'O CUB não inclui fundações. Referência: 3 a 15% conforme solo e tipo' },
  { id: 'marcenaria', nome: 'Marcenaria planejada', modo: 'un', unidade: 'm linear', qtd: 0, valor: 3500, ativo: true, ref: 'Cozinha planejada: R$ 2.000 a 5.000 por metro linear (2026). Informe os metros do projeto' },
  { id: 'projetos', nome: 'Projetos e aprovações', modo: 'pct_cub', valor: 5, ativo: false, ref: 'Referência: 3 a 8%. Ative se a prévia for incluir os projetos' },
  { id: 'externa', nome: 'Área externa (muros, calçadas, paisagismo)', modo: 'pct_cub', valor: 5, ativo: false, ref: 'Referência: 3 a 12%' },
  { id: 'clima', nome: 'Climatização', modo: 'verba', valor: 0, ativo: false, ref: 'Ar-condicionado e infraestrutura: verba do projeto' },
  { id: 'piscina', nome: 'Piscina', modo: 'verba', valor: 0, ativo: false, ref: 'Verba do projeto' },
  { id: 'taxas', nome: 'Taxas, licenças e ligações', modo: 'verba', valor: 0, ativo: false, ref: 'Alvará, habite-se, ligações de água e energia' },
  { id: 'construtor', nome: 'Administração / remuneração do construtor', modo: 'pct_cub', valor: 0, ativo: false, ref: 'O CUB não inclui. Use o percentual do contrato (empreitada ou administração)' },
];
export const previaPadrao = () => ({ fonte: CUB_PR.fonte, mes: CUB_PR.mes, projeto: 'R-1', padrao: 'N', cub: CUB_PR.valores['R-1'].N, cub_manual: false, area_manual: null,
  etapas: Object.fromEntries(Object.entries(ETAPAS_CUB).map(([k, [pct]]) => [k, { pct, usar: 'cub' }])), extras: extrasPadrao(), contingencia: 10 });

// a configuração da obra no documento, completada com o que versões novas acrescentarem
export function configObra(doc) {
  const o = doc.obra || {};
  const hoje = new Date(), ini = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  const P = o.previa ? JSON.parse(JSON.stringify(o.previa)) : previaPadrao(), base = previaPadrao();
  for (const [k, v] of Object.entries(base)) if (!(k in P)) P[k] = v;
  for (const [k, v] of Object.entries(base.etapas)) P.etapas[k] ||= v;
  for (const x of base.extras) if (!P.extras.some((e) => e.id === x.id)) P.extras.push(x);
  return { precos: o.precos || {}, servicos: o.servicos || {}, esquadrias: o.esquadrias || {}, acabamentos: o.acabamentos || ACABAMENTOS_PADRAO,
    criterios: { ...CRITERIOS_PADRAO, ...(o.criterios || {}) }, plano: { inicio: ini, sequencia: 'casa', duracoes: {}, ...(o.plano || {}) },
    medicao: o.medicao || { registros: {} }, linhaBase: o.linhaBase || null, previa: P };
}
export const servicosDoMaterial = (cfg, matId) => cfg.servicos[matId] || SERVICOS_PADRAO[matId] || [];
export function servicosDaEsquadria(cfg, t) {
  if (cfg.esquadrias[t.id]) return cfg.esquadrias[t.id];
  if (t.kind === 'vao') return [];
  const nome = t.kind === 'door' ? `${t.name} completa (batente, folha, ferragens)` : `${t.name} em alumínio e vidro`;
  return [sv(nome, 'unidade', 'un', '09')];
}

// ---------- medição pelo modelo ----------
const r3 = (v) => Math.round(v * 1000) / 1000;
// Linhas do quadro detalhado: { id, elemento, tipo, material_id, material, funcao, pavimento, cota, etapa, codigo, servico, unidade, quantidade }
export function linhasDoModelo(modelo, geos, cfg = configObra(modelo.doc)) {
  const out = [], C = cfg.criterios;
  const nivel = (e) => modelo.nivel(e.level);
  const add = (base, medidas, servicos) => {
    for (const s of servicos) {
      const q = (medidas[s.base] ?? 0) * (+String(s.fator).replace(',', '.') || 0);
      if (!(q > 1e-9)) continue;
      out.push({ ...base, etapa: s.etapa, codigo: s.codigo || '', servico: s.servico, unidade: s.unidade, quantidade: r3(q) });
    }
  };
  const vaosDaParede = (w, g) => (g.aberturas || []).map((a) => (a.s1 - a.s0) * (a.z1 - a.z0));
  for (const e of modelo.elementos) {
    if (!modelo.visivel(e) && e.cls !== 'opening') continue;
    // reforma (como no plugin): o existente fica no quantitativo sem serviço; o que é a demolir troca os serviços
    // de construção pela demolição e soma a remoção de entulho (volume × 1,3)
    if (e.reforma === 'existente') continue;
    if (e.reforma === 'demolir') { demolicao(modelo, geos, e, out); continue; }
    const g = geos.get(e.id), lv = e.level ? nivel(e) : null;
    const base = (extra = {}) => ({ id: e.id, pavimento: lv?.name || '', cota: lv?.elevation ?? 0, ...extra });
    if (e.cls === 'wall' && g) {
      const t = modelo.tipoParede(e.type), camadas = t.layers?.length ? t.layers : [[modelo.material(t.material)?.name || 'Concreto', t.thickness]];
      const iNuc = camadas.reduce((b, l, i) => (l[1] > camadas[b][1] ? i : b), 0), vaos = vaosDaParede(e, g);
      camadas.forEach(([nome, esp], i) => {
        const mat = modelo.material(nome), nucleo = i === iNuc, area = Math.max(0, g.L * g.H - desconto(vaos, nucleo ? C.vaos_nucleo : C.vaos_revestimento));
        add(base({ elemento: 'Parede', tipo: t.name, material_id: mat?.id || '', material: nome, funcao: nucleo ? 'Núcleo' : 'Revestimento', camada: i }),
          { area, volume: area * esp, comprimento: g.L, forma: area * 2, unidade: 1 }, servicosDoMaterial(cfg, mat?.id));
      });
      // vergas e contravergas (alvenaria), com o transpasse dos dois lados
      if (C.vergas && camadas.some(([n]) => /bloco|tijolo|alvenaria/i.test(n))) for (const a of g.aberturas || []) {
        const l = a.s1 - a.s0 + 2 * (+C.transpasse_verga || 0), b0 = base({ elemento: 'Verga', tipo: t.name, material_id: 'M-CON', material: 'Concreto pré-moldado', funcao: 'Núcleo' });
        out.push({ ...b0, id: a.o.id, etapa: '04', codigo: '', servico: 'Verga pré-moldada de concreto', unidade: 'm', quantidade: r3(l) });
        if (a.m.sill > 0.05) out.push({ ...b0, id: a.o.id, elemento: 'Contraverga', etapa: '04', codigo: '', servico: 'Contraverga pré-moldada de concreto', unidade: 'm', quantidade: r3(l) });
      }
    } else if (e.cls === 'opening') {
      const w = modelo.el(e.wall), lw = w && modelo.nivel(w.level); if (!w || !modelo.visivel(w)) continue;
      const md = modelo.medidasAbertura(e), t = modelo.tipoAbertura(e.type);
      add({ id: e.id, pavimento: lw.name, cota: lw.elevation, elemento: md.kind === 'door' ? 'Porta' : md.kind === 'window' ? 'Janela' : 'Vão', tipo: t.name, material_id: '', material: '', funcao: 'Esquadria' },
        { unidade: 1, area: md.width * md.height, comprimento: 2 * (md.width + md.height) }, servicosDaEsquadria(cfg, t));
    } else if (e.cls === 'slab' && g) {
      const t = modelo.tipoLaje(e.type), mid = t.material || (/^PS/.test(t.id) ? 'M-CP' : 'M-CON'), per = (e.pts || []).reduce((s, p, i, P) => s + Math.hypot(P[(i + 1) % P.length][0] - p[0], P[(i + 1) % P.length][1] - p[1]), 0);
      add(base({ elemento: 'Laje', tipo: t.name, material_id: mid, material: modelo.material(mid)?.name || '', funcao: 'Núcleo' }),
        { area: g.area, volume: g.area * t.thickness, forma: g.area + per * t.thickness, comprimento: per, unidade: 1 }, servicosDoMaterial(cfg, mid));
    } else if ((e.cls === 'column' || e.cls === 'beam') && g) {
      const col = e.cls === 'column', t = col ? modelo.tipoPilar(e.type) : modelo.tipoViga(e.type), mid = t.perfil ? 'M-ACOE' : t.material || 'M-CON';
      const per = col ? 2 * ((t.w || 0.2) + (t.d || t.w || 0.2)) : 2 * (t.h || 0.3) + (t.w || 0.14), L = col ? g.H : g.L;
      add(base({ elemento: col ? 'Pilar' : 'Viga', tipo: t.name, material_id: mid, material: modelo.material(mid)?.name || '', funcao: 'Núcleo' }),
        { volume: g.volume || 0, forma: per * L, area: per * L, comprimento: L, massa: g.massa || (g.volume || 0) * (/ACO/.test(mid) ? 7850 : 0), unidade: 1 }, servicosDoMaterial(cfg, mid));
    } else if (e.cls === 'roof' && g) {
      const mid = e.material || 'M-TEL';
      add(base({ elemento: 'Cobertura', tipo: `Cobertura ${e.kind}`, material_id: mid, material: modelo.material(mid)?.name || '', funcao: 'Cobertura' }), { area: g.area, unidade: 1 }, servicosDoMaterial(cfg, mid));
    } else if (e.cls === 'stair' && g) {
      add(base({ elemento: 'Escada', tipo: `Escada ${e.kind}`, material_id: 'M-CON', material: 'Concreto', funcao: 'Núcleo' }), { unidade: 1, area: g.area || 0 },
        [sv('Escada de concreto armado (estrutura, forma e armação)', 'area', 'm²', '03'), sv('Revestimento de degraus e patamares', 'area', 'm²', '08')]);
    } else if (e.cls === 'railing' && g) add(base({ elemento: 'Guarda-corpo', tipo: e.kind, material_id: 'M-ALU', material: 'Alumínio', funcao: 'Esquadria' }), { comprimento: g.L }, [sv('Guarda-corpo', 'comprimento', 'm', '09')]);
    else if (e.cls === 'curtain' && g) add(base({ elemento: 'Pele de vidro', tipo: modelo.tipoCortina(e.type).name, material_id: 'M-ALU', material: 'Alumínio', funcao: 'Esquadria' }), { area: g.area, comprimento: g.L }, [sv('Fachada em pele de vidro (perfis e vidro)', 'area', 'm²', '09')]);
    else if (e.cls === 'skylight' && g) add(base({ elemento: 'Claraboia', tipo: 'Claraboia', material_id: 'M-VID', material: 'Vidro', funcao: 'Esquadria' }), { unidade: 1 }, [sv('Claraboia (domo ou vidro com caixilho)', 'unidade', 'un', '09')]);
    else if (e.cls === 'object') {
      const t = modelo.tipoObjeto(e.type); if (!t) continue;
      // objeto BIMVOS (.bvo): os serviços e as quantidades vêm do próprio objeto (por parâmetro)
      if (t.bvo?.orcamento?.length) {
        const ss = servicosObjeto(t.bvo, valoresObjeto(t, e)), med = {};
        ss.forEach((s, i) => { med['q' + i] = s.quantidade; });
        add(base({ elemento: t.cat === 'Banheiro' ? 'Louça / metal' : 'Objeto', tipo: t.name, material_id: t.material || '', material: modelo.material(t.material)?.name || '', funcao: 'Objeto' }), med, ss.map((s, i) => ({ ...sv(s.servico, 'q' + i, s.unidade, s.etapa), codigo: s.codigo })));
        continue;
      }
      // móveis e decoração ficam fora do orçamento; louças, metais e eletros entram por unidade
      if (t.ifc === 'IfcSanitaryTerminal' || /banheiro|lavabo|louça/i.test(t.cat || '')) add(base({ elemento: 'Louça / metal', tipo: t.name, material_id: t.material || '', material: '', funcao: 'Instalação' }), { unidade: 1 }, [sv(`${t.name} (fornecimento e instalação)`, 'unidade', 'un', '11')]);
    } else if (e.cls === 'mesh' && e.origem === 'assado') add(base({ elemento: e.ifc === 'IFCSHADINGDEVICE' ? 'Brise' : e.ifc === 'IFCPLATE' ? 'Painel' : 'Peça', tipo: e.def || e.name, material_id: e.material || '', material: modelo.material(e.material)?.name || '', funcao: 'Esquadria' }),
      { unidade: 1 }, [sv(`${e.ifc === 'IFCSHADINGDEVICE' ? 'Brise' : 'Peça'} · ${modelo.material(e.material)?.name || 'material do projeto'} (fornecimento e instalação)`, 'unidade', 'un', '09')]);
    else if (e.cls === 'zone' && g) {
      const pe = Math.max(0, modelo.topoNivel(e.level) - nivel(e).elevation - 0.12), vaos = vaosDoAmbiente(modelo, geos, e);
      const parede = Math.max(0, g.perimetro * pe - desconto(vaos, C.vaos_ambiente));
      const servs = (cfg.acabamentos || ACABAMENTOS_PADRAO).map((s) => (s.base === 'area' && /piso/i.test(s.servico) && e.floor ? { ...s, servico: `${s.servico} · ${e.floor}` } : s));
      add(base({ elemento: 'Ambiente', tipo: e.name, material_id: '', material: e.floor || '', funcao: 'Acabamento' }), { area: g.area, perimetro: g.perimetro, parede, unidade: 1 }, servs);
    }
  }
  return out;
}

function demolicao(modelo, geos, e, out) {
  const g = geos.get(e.id), lv = e.level ? modelo.nivel(e.level) : null, b = { id: e.id, pavimento: lv?.name || '', cota: lv?.elevation ?? 0, material_id: '', material: '', funcao: 'Demolição', etapa: '01', codigo: '' };
  const linha = (elemento, servico, unidade, q) => { if (q > 1e-9) out.push({ ...b, elemento, tipo: elemento, servico, unidade, quantidade: r3(q) }); };
  let vol = 0;
  if (e.cls === 'wall' && g) { const t = modelo.tipoParede(e.type), a = Math.max(0, g.L * g.H - (g.aberturas || []).reduce((s, x) => s + (x.s1 - x.s0) * (x.z1 - x.z0), 0)); vol = a * t.thickness;
    if ((t.layers || []).some(([n]) => /concreto/i.test(n))) linha('Parede', 'Demolição de concreto', 'm³', vol); else linha('Parede', 'Demolição de alvenaria', 'm²', a);
    for (const o of modelo.aberturasDe(e.id)) linha('Esquadria', 'Retirada de esquadria', 'un', 1); }
  else if (e.cls === 'opening') linha('Esquadria', 'Retirada de esquadria', 'un', 1);
  else if ((e.cls === 'slab' || e.cls === 'column' || e.cls === 'beam' || e.cls === 'stair') && g) { vol = e.cls === 'slab' ? g.area * modelo.tipoLaje(e.type).thickness : g.volume || 0; linha({ slab: 'Laje', column: 'Pilar', beam: 'Viga', stair: 'Escada' }[e.cls], 'Demolição de concreto', 'm³', vol); }
  else if (e.cls === 'roof' && g) linha('Cobertura', 'Retirada de telhado', 'm²', g.area);
  else if (e.cls === 'railing' && g) linha('Guarda-corpo', 'Retirada de guarda-corpo', 'm', g.L);
  if (vol > 0) linha('Entulho', 'Remoção de entulho (caçamba)', 'm³', vol * 1.3);
}

// vãos que dão para o ambiente (o centro do vão perto do contorno, na espessura da parede)
function vaosDoAmbiente(modelo, geos, z) {
  const out = [], C = z.pts || [];
  for (const w of modelo.paredes(z.level)) {
    const g = geos.get(w.id); if (!g?.aberturas?.length) continue;
    const t = modelo.tipoParede(w.type).thickness;
    for (const a of g.aberturas) {
      const c = g.caminho ? g.caminho.P((a.s0 + a.s1) / 2) : null; if (!c) continue;
      const perto = C.some((p, i) => { const q = C[(i + 1) % C.length], dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy, s = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / l2)); return Math.hypot(c[0] - p[0] - s * dx, c[1] - p[1] - s * dy) <= t / 2 + 0.05; });
      if (perto) out.push((a.s1 - a.s0) * (a.z1 - a.z0));
    }
  }
  return out;
}

// itens compactos (uma linha por serviço de cada elemento), como no plugin: { id, el, mat, pav, et, k, cod, serv, un, q, pr }
export const chavePreco = (r) => [r.codigo, r.servico, r.unidade].join('|');
export function itensDe(linhas, precos = {}) {
  return linhas.filter((r) => r.servico && r.quantidade != null).map((r) => ({ id: r.id, el: r.elemento, mat: r.material_id, pav: r.pavimento, et: r.etapa, k: chavePreco(r), cod: r.codigo, serv: r.servico, un: r.unidade, q: r.quantidade, pr: precos[chavePreco(r)] ?? null }));
}
// resumo: soma por pavimento, etapa e serviço (a planilha dos preços e a base do cronograma)
export function resumoDe(linhas, precos = {}) {
  const g = new Map();
  for (const r of linhas) {
    const k = [r.cota, r.pavimento, r.etapa, r.codigo, r.servico, r.unidade].join('§');
    const x = g.get(k) || { pavimento: r.pavimento, cota: r.cota, etapa_id: r.etapa, codigo: r.codigo, servico: r.servico, unidade: r.unidade, quantidade: 0, chave: chavePreco(r) };
    x.quantidade += r.quantidade; g.set(k, x);
  }
  return [...g.values()].map((x) => ({ ...x, quantidade: r3(x.quantidade), preco: precos[x.chave] ?? null }))
    .sort((a, b) => a.cota - b.cota || a.etapa_id.localeCompare(b.etapa_id) || a.servico.localeCompare(b.servico));
}

// área construída pelas lajes: cada pavimento com paredes conta a laje que o cobre (a de cima); sem laje acima, a do piso
export function areaConstruida(modelo, geos) {
  const ns = modelo.niveisOrdenados(), comParedes = new Set(modelo.paredes().map((w) => w.level)), area = {};
  for (const s of modelo.elementos.filter((e) => e.cls === 'slab')) area[s.level] = (area[s.level] || 0) + (geos.get(s.id)?.area || 0);
  const por = {}, contorno = [];
  ns.forEach((nv, i) => {
    if (!comParedes.has(nv.id)) return;
    const acima = ns[i + 1]; let a = acima && area[acima.id] > 0 ? area[acima.id] : area[nv.id] || 0;
    if (a <= 0) { // sem laje: o retângulo envolvente das paredes do pavimento
      const ps = modelo.paredes(nv.id).flatMap((w) => [w.a, w.b]); if (ps.length) { const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]); a = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)); contorno.push(nv.name); }
    }
    por[nv.name] = Math.round(a * 100) / 100;
  });
  const total = Math.round(Object.values(por).reduce((s, v) => s + v, 0) * 100) / 100;
  const aviso = !comParedes.size ? 'Sem paredes no modelo: informe a área construída.' : !total ? 'Sem lajes nem paredes para medir a área: informe a área construída.'
    : Object.values(por).some((v) => !v) ? 'Algum pavimento ficou sem área: confira.' : contorno.length ? `Sem laje em ${contorno.join(', ')}: área pelo retângulo das paredes.` : null;
  return { total, por_pavimento: por, aviso };
}

export function quadroAreas(modelo, geos) {
  return modelo.elementos.filter((e) => e.cls === 'zone' && geos.get(e.id)).map((z) => ({ pavimento: modelo.nivel(z.level).name, cota: modelo.nivel(z.level).elevation, nome: z.name, piso: z.floor || '',
    pe_direito: Math.max(0, modelo.topoNivel(z.level) - modelo.nivel(z.level).elevation), perimetro: geos.get(z.id).perimetro || 0, area: geos.get(z.id).area || 0 })).sort((a, b) => a.cota - b.cota || a.nome.localeCompare(b.nome));
}

// Prévia: medido no modelo (etapas que o escritório marca), estimado pelo CUB, fora do CUB e reserva
export function calcPrevia(P, resumo, precos, areaModelo) {
  const custo = (r) => (precos[r.chave] != null ? r.quantidade * precos[r.chave] : 0);
  const area = P.area_manual != null ? P.area_manual : areaModelo, cubTotal = area * P.cub, mod = {};
  resumo.forEach((r) => { mod[r.etapa_id] = (mod[r.etapa_id] || 0) + custo(r); });
  const ids = [...new Set([...Object.keys(P.etapas), ...Object.keys(mod)])].sort();
  const etapas = ids.map((id) => { const c = P.etapas[id] || { pct: 0, usar: 'modelo' }, est = (cubTotal * c.pct) / 100, m = mod[id] || 0; return { id, pct: c.pct, usar: c.usar, est, mod: m, adot: c.usar === 'modelo' ? m : est, noCub: !P.etapas[id] }; });
  const extras = P.extras.map((x) => { const v = x.modo === 'pct_cub' ? (cubTotal * x.valor) / 100 : x.modo === 'm2' ? area * x.valor : x.modo === 'un' ? (x.qtd || 0) * x.valor : x.valor; return { ...x, total: x.ativo ? v : 0 }; });
  const medido = etapas.filter((e) => e.usar === 'modelo').reduce((a, e) => a + e.adot, 0), estimado = etapas.filter((e) => e.usar !== 'modelo').reduce((a, e) => a + e.adot, 0);
  const fora = extras.reduce((a, x) => a + x.total, 0), sub = medido + estimado + fora, reserva = (sub * P.contingencia) / 100;
  return { area, cubTotal, etapas, extras, medido, estimado, fora, reserva, total: sub + reserva, somaPct: Object.values(P.etapas).reduce((a, e) => a + e.pct, 0) };
}

// medir: o acumulado do elemento até o mês passa a ser pct (0 a 100); o que foi medido antes fica e o mês recebe a diferença
export function medir(medicao, ids, mes, pct) {
  if (!/^\d{4}-\d{2}$/.test(mes)) throw new Error('mês inválido');
  const reg = (medicao.registros ||= {}), alvo = Math.max(0, Math.min(1, pct / 100));
  for (const id of ids) {
    const r = (reg[id] ||= {}), antes = Object.entries(r).filter(([m]) => m < mes).reduce((s, [, v]) => s + v, 0), inc = Math.max(0, Math.min(1, alvo - antes));
    if (inc <= 1e-9) delete r[mes]; else r[mes] = Math.round(inc * 1e6) / 1e6;
    if (!Object.keys(r).length) delete reg[id];
  }
  medicao.mes = mes;
  return medicao;
}

// tudo o que o painel precisa, de uma vez
export function estadoObra(modelo, geos) {
  const cfg = configObra(modelo.doc), linhas = linhasDoModelo(modelo, geos, cfg), resumo = resumoDe(linhas, cfg.precos);
  const pavimentos = [...new Set(resumo.map((r) => r.pavimento))].sort((a, b) => (resumo.find((r) => r.pavimento === a)?.cota ?? 0) - (resumo.find((r) => r.pavimento === b)?.cota ?? 0));
  const usados = new Set(linhas.map((l) => l.material_id));
  return { cfg, linhas, resumo, itens: itensDe(linhas, cfg.precos), pavimentos, area: areaConstruida(modelo, geos), quadro_areas: quadroAreas(modelo, geos),
    elementos: new Set(linhas.map((l) => l.id)).size, materiais: modelo.doc.materials.map((m) => ({ id: m.id, nome: m.name, usado: usados.has(m.id), orcamento: servicosDoMaterial(cfg, m.id) })) };
}

// CSV (abre no Excel com ; e vírgula decimal)
export function csv(colunas, linhas) {
  const c = (v) => { if (v == null) return ''; if (typeof v === 'number') return String(Math.round(v * 1000) / 1000).replace('.', ','); const s = String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [colunas.map(([, n]) => n).join(';'), ...linhas.map((l) => colunas.map(([k]) => c(l[k])).join(';'))].join('\r\n');
}
