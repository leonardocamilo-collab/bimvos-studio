// Importar do SketchUp (.skp), sem SketchUp e sem SDK, com o OpenSKP (MIT, vendor/openskp.mjs).
// Cada peça do arquivo (componente ou grupo, por cor) vira um elemento "malha" do Studio,
// na camada da etiqueta do SketchUp. A geometria fica guardada no documento (doc.meshes),
// em base64, e o elemento pode ser movido, girado, espelhado e copiado como os outros.

import { r4 } from './model.js';

// base64 ⇄ arrays tipados (funciona no navegador e no Node)
export function paraB64(arr) {
  const u8 = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  if (typeof Buffer !== 'undefined') return Buffer.from(u8).toString('base64');
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export function deB64(b64, Tipo) {
  let u8;
  if (typeof Buffer !== 'undefined') u8 = new Uint8Array(Buffer.from(b64, 'base64'));
  else { const s = atob(b64); u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); }
  return new Tipo(u8.buffer, u8.byteOffset, u8.byteLength / Tipo.BYTES_PER_ELEMENT);
}

const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');

// cena do OpenSKP (metros, glTF Y para cima) → elementos do Studio (Z para cima)
export function importarCena(modelo, d, cena, skp, opcoes = {}) {
  const nivel = opcoes.level || d.levels[0].id;
  d.meshes ||= {};
  const prefixo = opcoes.prefixo || 'SKP';
  // camadas: uma por etiqueta do SketchUp
  const camadaDe = {};
  for (const tag of skp?.layers || [{ name: 'Layer0', hidden: false }]) {
    const nome = `${prefixo} · ${tag.name === 'Layer0' ? 'Sem etiqueta' : tag.name}`;
    let l = d.layers.find((x) => x.name === nome);
    if (!l) { l = { id: 'L-' + d.seq++, name: nome, visible: !tag.hidden, locked: false }; d.layers.push(l); }
    camadaDe[tag.name] = l.id;
  }
  const prims = cena.surfacePrimitives || cena.glbPrimitives;
  const ids = [];
  let tris = 0;
  for (const p of prims) {
    if (!p.indices || !p.indices.length) continue;
    const meta = cena.meshIndex[p.geomName] || {};
    const mat = cena.gltfMaterials[p.materialIndex] || {};
    const cor = mat.pbrMetallicRoughness?.baseColorFactor || [0.85, 0.85, 0.83, 1];
    // Y para cima → Z para cima: (x, y, z) → (x, -z, y)
    const pos = new Float32Array(p.positions.length);
    for (let i = 0; i < pos.length; i += 3) { pos[i] = p.positions[i]; pos[i + 1] = -p.positions[i + 2]; pos[i + 2] = p.positions[i + 1]; }
    const idx = p.indices instanceof Uint32Array ? p.indices : Uint32Array.from(p.indices);
    const chave = 'M' + d.seq++;
    d.meshes[chave] = { pos: paraB64(pos), idx: paraB64(idx), n: idx.length / 3 };
    const id = modelo.novoId('MAL');
    d.elements[id] = {
      id, cls: 'mesh', level: nivel, mesh: chave, p: [0, 0], rot: 0, z: 0, mirror: false,
      color: hex(cor), opacity: cor[3] ?? 1, layer: camadaDe[meta.layer] || camadaDe.Layer0 || Object.values(camadaDe)[0],
      name: meta.name || (meta.definitionName && meta.definitionName !== 'ROOT_MODEL' ? meta.definitionName : 'Geometria solta'), def: meta.definitionName || '', path: meta.path || '',
      props: Object.fromEntries(Object.entries(meta.properties || {}).slice(0, 30)), origem: 'skp',
    };
    ids.push(id);
    tris += idx.length / 3;
  }
  return { ids, tris, etiquetas: Object.keys(camadaDe).length };
}

// lê o arquivo .skp (Uint8Array) e põe no modelo, numa operação só (desfaz de uma vez)
export async function importarSkp(modelo, bytes, opcoes = {}) {
  const { buildScene, parseSkp } = await import('../vendor/openskp.mjs');
  const cena = buildScene(bytes);
  let skp = null;
  try { skp = parseSkp(bytes); } catch { /* só a cena já basta */ }
  const r = modelo.operar('Importar SketchUp', (d) => importarCena(modelo, d, cena, skp, opcoes));
  return { ...r, versao: skp?.version || '' };
}

// geometria da malha, com cache das arrays decodificadas
const cache = new Map();
export function dadosMalha(doc, chave) {
  const m = doc.meshes?.[chave];
  if (!m) return null;
  const k = chave + ':' + m.pos.length;
  if (!cache.has(k)) cache.set(k, { pos: deB64(m.pos, Float32Array), idx: deB64(m.idx, Uint32Array) });
  return cache.get(k);
}

export { r4 };
