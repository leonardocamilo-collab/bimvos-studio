// ATALHOS DE TECLADO PERSONALIZÁVEIS (SketchUp: Preferências → Atalhos · ArchiCAD: Atalhos de teclado).
// Todo comando dos menus, toda ferramenta e todo comando de edição pode ter uma tecla. O padrão vem do catálogo;
// o que o usuário muda fica no navegador e pode ser exportado/importado (levar para outra máquina ou para a equipe).

import { MENUS, FERRAMENTAS, EDICAO } from './catalogo.js';

const CHAVE = 'bimvos-studio:atalhos';

// "Ctrl Shift G" ou o evento → "ctrl+shift+g"
export function normalizar(txt) {
  const p = String(txt).toLowerCase().replace(/\s*\+\s*/g, ' ').split(/\s+/).filter(Boolean);
  const mods = ['ctrl', 'alt', 'shift'].filter((m) => p.includes(m) || (m === 'ctrl' && (p.includes('cmd') || p.includes('meta'))));
  const tecla = p.filter((x) => !['ctrl', 'alt', 'shift', 'cmd', 'meta'].includes(x)).pop();
  return tecla ? [...mods, tecla].join('+') : '';
}
export function deEvento(e) {
  let k = e.key.toLowerCase();
  if (k === ' ') k = 'espaco';
  if (['control', 'shift', 'alt', 'meta'].includes(k)) return '';
  if (k.length === 1 && e.shiftKey && /[^a-z0-9]/.test(k) && e.code?.startsWith('Digit')) k = e.code.slice(5); // Shift+1 → 1
  const mods = [(e.ctrlKey || e.metaKey) && 'ctrl', e.altKey && 'alt', e.shiftKey && 'shift'].filter(Boolean);
  return [...mods, k].join('+');
}
export const rotulo = (combo) => combo.split('+').map((x) => ({ ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', espaco: 'Espaço', escape: 'Esc', delete: 'Del', '\\': '\\' }[x] || (x.length === 1 ? x.toUpperCase() : x[0].toUpperCase() + x.slice(1)))).join(' ');

// todos os comandos que podem ter atalho: [id, nome, grupo]
export function listaComandos() {
  const out = [], vistos = new Set();
  const add = (id, nome, grupo) => { if (!id || vistos.has(id)) return; vistos.add(id); out.push([id, nome, grupo]); };
  for (const [id, f] of Object.entries(FERRAMENTAS)) if (f.pronta) add(`ferramenta:${id}`, f.nome, 'Ferramentas');
  for (const e of EDICAO) if (e !== '|' && e[0] !== 'apagar') add(`edicao:${e[0]}`, e[1], 'Edição');
  for (const m of MENUS) for (const it of m.itens) if (it !== '-' && !String(it[0]).startsWith('ferramenta:') && !String(it[0]).startsWith('edicao:') && !it[3]) add(it[0], it[1], m.nome);
  add('alternarVista', 'Alternar 3D e planta', 'Vista');
  add('marca:ocultarResto', 'Ocultar o resto do modelo (edição de grupo)', 'Vista');
  add('marca:ocultarSemelhantes', 'Ocultar os outros componentes iguais', 'Vista');
  return out;
}

// padrão: teclas das ferramentas e da edição + os atalhos que já estavam nos menus
export function atalhosPadrao() {
  const p = {};
  for (const [id, f] of Object.entries(FERRAMENTAS)) if (f.pronta && f.tecla) p[normalizar(f.tecla)] = `ferramenta:${id}`;
  for (const e of EDICAO) if (e !== '|' && e[2]?.length === 1) p[normalizar(e[2])] = `edicao:${e[0]}`;
  p.l = 'ferramenta:forma'; // L também abre a Forma (contorno), como a Linha do SketchUp
  Object.assign(p, {
    'ctrl+z': 'desfazer', 'ctrl+shift+z': 'refazer', 'ctrl+y': 'refazer', 'ctrl+s': 'salvar', 'ctrl+a': 'selTudo', 'ctrl+p': 'pdf', 'ctrl+o': 'abrir', 'ctrl+n': 'novo',
    'ctrl+t': 'definicoes', 'ctrl+g': 'criarGrupo', 'ctrl+shift+g': 'criarComponente', 'ctrl+shift+h': 'marca:ocultarResto', 'ctrl+7': 'niveis', 'ctrl+\\': 'foco',
    f2: 'vistaPlanta', f3: 'vista3d', 'alt+f7': 'salvarVista', 'alt+r': 'analiseSolar', 'alt+o': 'painelObra', 'ctrl+shift+a': 'selSemelhantes', 'shift+s': 'sol', 'alt+b': 'bibliotecaBimvos', 'shift+z': 'enquadrar', p: 'alternarVista', delete: 'apagar', backspace: 'apagar',
  });
  return p;
}
export function lerAtalhos() {
  let u = {}; try { u = JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch { u = {}; }
  const p = { ...atalhosPadrao() };
  for (const [k, v] of Object.entries(u)) { if (v === null) delete p[k]; else p[k] = v; } // null = o usuário tirou o atalho
  return p;
}
export function gravarAtalhos(mapa) {
  const pad = atalhosPadrao(), dif = {};
  for (const k of new Set([...Object.keys(pad), ...Object.keys(mapa)])) if (pad[k] !== mapa[k]) dif[k] = mapa[k] ?? null;
  try { localStorage.setItem(CHAVE, JSON.stringify(dif)); } catch { /* sem armazenamento */ }
}
export function teclaDe(mapa, cmd) { return Object.entries(mapa).filter(([, v]) => v === cmd).map(([k]) => k).sort((a, b) => a.length - b.length)[0] || ''; }
