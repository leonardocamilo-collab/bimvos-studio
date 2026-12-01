// BIBLIOTECA (lógica, sem tela): de onde vêm os objetos e como entram no projeto.
// Fontes: BIMVOS (de fábrica, js/bibliotecaBimvos.js), No projeto (doc.objectTypes) e Meus objetos (do navegador,
// e por arquivo .bvo para levar a outro computador ou à equipe). Uma loja online pode ser mais uma fonte depois.
import { BIBLIOTECA_BIMVOS } from './bibliotecaBimvos.js';
import { valores, avaliarObjeto, caixaPecas, validarObjeto, avaliar } from './bvo.js';

const CHAVE = 'bimvos-studio:meus-objetos';
export function meusObjetos() { try { return JSON.parse(localStorage.getItem(CHAVE) || '[]'); } catch { return []; } }
export function gravarMeus(lista) { try { localStorage.setItem(CHAVE, JSON.stringify(lista)); return true; } catch { return false; } }
export function salvarMeu(def) {
  const l = meusObjetos().filter((d) => d.id !== def.id); l.push({ ...def, fonte: 'meus' }); return gravarMeus(l);
}
export function apagarMeu(id) { gravarMeus(meusObjetos().filter((d) => d.id !== id)); }

// todos os objetos de uma fonte, como lista de definições
export function objetosDa(modelo, fonte) {
  if (fonte === 'bimvos') return BIBLIOTECA_BIMVOS;
  if (fonte === 'meus') return meusObjetos();
  // no projeto: os .bvo carregados e os objetos simples de sempre (como definição de uma caixa)
  return (modelo.doc.objectTypes || []).map((t) => t.bvo ? { ...t.bvo, _tipo: t.id } : { id: t.id, nome: t.name, categoria: t.cat, ifc: t.ifc, fonte: 'projeto', simples: true, _tipo: t.id,
    params: [{ k: 'A', nome: 'Largura', tipo: 'comp', pad: t.w }, { k: 'B', nome: 'Profundidade', tipo: 'comp', pad: t.d }, { k: 'ZZYZX', nome: 'Altura', tipo: 'comp', pad: t.h }],
    pecas: [{ t: 'caixa', a: ['-A/2', '0', '0'], b: ['A/2', 'B', 'ZZYZX'] }] });
}

// põe o objeto no projeto (ou atualiza a definição, se o id já existe) e devolve o id do tipo
export function carregarNoProjeto(modelo, d, def) {
  const erros = validarObjeto(def); if (erros.length) throw new Error(erros.join('; '));
  const V = valores(def), [mn, mx] = caixaPecas(avaliarObjeto(def, V));
  const limpo = JSON.parse(JSON.stringify(def)); delete limpo._tipo;
  const tipo = { id: def.id, cat: def.categoria || 'Biblioteca', name: def.nome, shape: 'bvo', bvo: limpo, w: +(mx[0] - mn[0]).toFixed(3), d: +(mx[1] - mn[1]).toFixed(3), h: +(mx[2] - mn[2]).toFixed(3), ifc: def.ifc || 'IfcFurniture', material: def.material || 'M-TEC' };
  d.objectTypes ||= [];
  const i = d.objectTypes.findIndex((t) => t.id === def.id);
  if (i >= 0) d.objectTypes[i] = { ...d.objectTypes[i], ...tipo }; else d.objectTypes.push(tipo);
  return def.id;
}

// propriedades calculadas (para o painel, o IFC e a IA): { nome: valor }
export function propriedadesObjeto(def, V) {
  const out = {};
  for (const [k, ex] of Object.entries(def.propriedades || {})) { try { out[k] = +avaliar(ex, V).toFixed(3); } catch { out[k] = null; } }
  return out;
}
// serviços de orçamento do objeto com as quantidades calculadas
export function servicosObjeto(def, V) {
  return (def.orcamento || []).map((s) => { let q = 0; try { q = avaliar(s.quantidade ?? '1', V); } catch { q = 0; } return { servico: s.servico, unidade: s.unidade || 'un', quantidade: +q.toFixed(4), etapa: s.etapa || '13', codigo: s.codigo || '' }; });
}

// "salvar no 3D Warehouse": a seleção vira um objeto de geometria fixa (malha), com o ponto de inserção no
// canto de baixo, no meio da largura e no fundo — igual aos objetos da biblioteca
export function objetoDaSelecao(modelo, geos, ids, nome = 'Meu objeto', categoria = 'Meus objetos') {
  const tris = [];
  for (const id of ids) { const g = geos.get(id); if (!g) continue; if (g.tris?.length) tris.push(...g.tris); else if (g.solid?.pos) { const P = g.solid.pos; for (let i = 0; i < P.length; i += 9) tris.push([[P[i], P[i + 1], P[i + 2]], [P[i + 3], P[i + 4], P[i + 5]], [P[i + 6], P[i + 7], P[i + 8]]]); } }
  if (!tris.length) return null;
  let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const t of tris) for (const p of t) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
  const o = [(mn[0] + mx[0]) / 2, mn[1], mn[2]], pos = [], idx = [], mapa = new Map();
  const r = (v) => Math.round(v * 1e4) / 1e4;
  for (const t of tris) for (const p of t) { const q = [r(p[0] - o[0]), r(p[1] - o[1]), r(p[2] - o[2])], k = q.join(','); let i = mapa.get(k); if (i == null) { i = pos.length / 3; pos.push(...q); mapa.set(k, i); } idx.push(i); }
  const w = mx[0] - mn[0], dd = mx[1] - mn[1], h = mx[2] - mn[2];
  const id = 'MEU-' + nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + Date.now().toString(36).slice(-4).toUpperCase();
  return { id, nome, categoria, ifc: 'IfcFurniture', autor: '', fonte: 'meus', descricao: `Geometria salva de ${ids.length} elemento(s) do projeto.`, tags: [],
    // escala pelos parâmetros: a malha estica até a largura, profundidade e altura pedidas
    params: [{ k: 'A', nome: 'Largura', tipo: 'comp', pad: +w.toFixed(3), min: 0.01 }, { k: 'B', nome: 'Profundidade', tipo: 'comp', pad: +dd.toFixed(3), min: 0.01 }, { k: 'ZZYZX', nome: 'Altura', tipo: 'comp', pad: +h.toFixed(3), min: 0.01 }],
    pecas: [{ t: 'malha', pos, idx, escala: [`A / ${+w.toFixed(4) || 1}`, `B / ${+dd.toFixed(4) || 1}`, `ZZYZX / ${+h.toFixed(4) || 1}`] }],
    orcamento: [{ servico: `${nome} (fornecimento)`, unidade: 'un', quantidade: '1', etapa: '13' }] };
}

// modelo de objeto novo para o editor (o "Novo objeto GDL")
export function objetoModelo() {
  return { id: 'MEU-OBJETO', nome: 'Meu objeto', categoria: 'Meus objetos', ifc: 'IfcFurniture', autor: '', descricao: 'Caixa com tampo e quatro pés: troque as peças e os parâmetros.', tags: [],
    params: [{ k: 'A', nome: 'Largura', tipo: 'comp', pad: 1.0, min: 0.2, max: 4 }, { k: 'B', nome: 'Profundidade', tipo: 'comp', pad: 0.5, min: 0.2, max: 2 }, { k: 'ZZYZX', nome: 'Altura', tipo: 'comp', pad: 0.75, min: 0.2, max: 3 }, { k: 'pe', nome: 'Pé', tipo: 'comp', pad: 0.05 }],
    pecas: [{ t: 'caixa', a: ['-A/2', '0', 'ZZYZX - 0.03'], b: ['A/2', 'B', 'ZZYZX'], parte: 'leaf' },
      { t: 'repetir', n: '4', var: 'i', pecas: [{ t: 'caixa', a: ['(i % 2 == 0 ? -1 : 1) * (A/2 - pe) - pe/2', '(i < 2 ? pe : B - pe) - pe/2', '0'], b: ['(i % 2 == 0 ? -1 : 1) * (A/2 - pe) + pe/2', '(i < 2 ? pe : B - pe) + pe/2', 'ZZYZX - 0.03'], parte: 'frame' }] }],
    orcamento: [{ servico: 'Meu objeto (fornecimento)', unidade: 'un', quantidade: '1', etapa: '13' }] };
}
