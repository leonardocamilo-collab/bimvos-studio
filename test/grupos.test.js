// 0.9: grupos e componentes (SketchUp) e empurrar/puxar face lateral
import { Modelo, novoDocumento, migrar } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { copiar, moverElementos, girar, espelhar } from '../js/edicao.js';
import { membros, criarGrupo, criarComponente, sincronizarComponente, explodir, tornarUnico, contarInstancias, novaInstancia, grupoEmComponente } from '../js/grupos.js';
import { ladoEmpurrado } from '../js/tools.js';
import { exportarIFC } from '../js/ifc.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

const m = new Modelo(novoDocumento());
let w1, w2, ab, obj;
m.operar('base', (d) => {
  w1 = m.criarParede(d, [0, 0], [4, 0]); w2 = m.criarParede(d, [4, 0], [4, 3]);
  ab = m.criarAbertura ? m.criarAbertura(d, w1, d.openingTypes.find((t) => t.kind === 'window')?.id || d.openingTypes[0].id, 2) : null;
  obj = m.criarObjeto(d, 'OB-MESA4', [2, 1.5]);
});
// grupo
let gid; m.operar('g', (d) => { gid = criarGrupo(m, d, [w1, w2, obj]); });
ok(m.doc.grupos[gid]?.tipo === 'grupo' && membros(m.doc, gid).length === (ab ? 4 : 3), 'grupo com 2 paredes, a mesa e a janela da parede');
let copias; m.operar('c', (d) => { copias = copiar(m, d, membros(d, gid), (p) => [p[0] + 10, p[1]]); });
const g2 = m.el(copias[0]).grupo;
ok(g2 && g2 !== gid && copias.every((id) => m.el(id).grupo === g2), 'copiar o grupo cria outro grupo');
m.operar('x', (d) => explodir(d, g2));
ok(!m.doc.grupos[g2] && copias.every((id) => !m.el(id).grupo), 'explodir solta os elementos');

// componente
let cid; m.operar('k', (d) => { explodir(d, gid); cid = criarComponente(m, d, [w1, w2, obj], 'Módulo'); });
const def = m.doc.grupos[cid].def;
ok(def && m.doc.definicoes[def].elementos.length === (ab ? 4 : 3) && perto(m.doc.grupos[cid].tf.p[0], 0) , 'componente: definição em coordenadas locais, base no canto');
let cp2; m.operar('c2', (d) => { cp2 = copiar(m, d, membros(d, cid), (p) => [p[0] + 20, p[1] + 5]); });
const i2 = m.el(cp2[0]).grupo;
ok(m.doc.grupos[i2].def === def && contarInstancias(m.doc, def) === 2 && perto(m.doc.grupos[i2].tf.p[0], 20), 'copiar o componente: outra instância, base levada junto');
let i3; m.operar('i3', (d) => { i3 = novaInstancia(m, d, cid, [0, 10]); girar(d, membros(d, i3), [0, 10], Math.PI / 2); });
ok(contarInstancias(m.doc, def) === 3 && perto(m.doc.grupos[i3].tf.rot, 90), 'instância girada 90° guarda a rotação');
// editar uma instância e sincronizar
m.operar('edita', (d) => { const p = membros(d, cid).find((id) => d.elements[id].cls === 'wall' && d.elements[id].a[0] === 4); d.elements[p].b = [4, 5]; });
m.operar('sync', (d) => sincronizarComponente(m, d, cid));
const paredeDe = (g) => membros(m.doc, g).map((id) => m.el(id)).filter((e) => e.cls === 'wall');
const longas = (g) => paredeDe(g).map((w) => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1])).sort((a, b) => a - b);
ok(perto(longas(i2)[1], 5, 1e-6) && perto(longas(i3)[1], 5, 1e-6), 'editar uma instância muda as outras (parede de 3 → 5 m)');
const w3 = paredeDe(i3).find((w) => perto(Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), 5, 1e-6));
ok(w3 && perto(w3.a[0], -0, 1e-6) && perto(w3.a[1], 14, 1e-6) && perto(w3.b[0], -5, 1e-6), 'na instância girada a parede nova também gira');
ok(membros(m.doc, i2).length === (ab ? 4 : 3), 'a janela vai junto para a outra instância');
// tornar único
m.operar('u', (d) => tornarUnico(m, d, i3));
ok(m.doc.grupos[i3].def !== def && contarInstancias(m.doc, def) === 2, 'tornar único separa a definição');
// mover leva a base
m.operar('mv', (d) => moverElementos(d, membros(d, i2), [1, 1]));
ok(perto(m.doc.grupos[i2].tf.p[0], 21) && perto(m.doc.grupos[i2].tf.p[1], 6), 'mover leva a base do componente');
// espelhar vira grupo
m.operar('esp', (d) => espelhar(m, d, membros(d, i2), [30, 0], [30, 1]));
ok(m.doc.grupos[i2].tipo === 'grupo' && !m.doc.grupos[i2].def, 'componente espelhado vira grupo');
// grupo em componente
let gg; m.operar('gg', (d) => { gg = grupoEmComponente(m, d, i2); });
ok(m.doc.grupos[gg]?.tipo === 'componente', 'grupo vira componente');
// migração limpa grupos vazios
const doc = JSON.parse(JSON.stringify(m.doc)); doc.grupos['GRP-99'] = { id: 'GRP-99', nome: 'vazio', tipo: 'grupo' };
ok(!migrar(doc).grupos['GRP-99'], 'grupo sem membros some ao abrir');
// IFC continua com os elementos
const ifc = exportarIFC(m, construirTudo(m), { esquema: 'IFC4' });
ok((ifc.match(/IFCWALL\(/g) || []).length >= 6, 'IFC: os membros saem como elementos normais');

// empurrar/puxar face lateral
const caixa = [[0, 0], [4, 0], [4, 3], [0, 3]];
const e1 = ladoEmpurrado(caixa, 1, 2);
ok(perto(e1[1][0], 6) && perto(e1[2][0], 6) && perto(e1[2][1], 3), 'face leste puxada 2 m: caixa de 6 × 3');
const trap = [[0, 0], [4, 0], [3, 3], [1, 3]];
const e2 = ladoEmpurrado(trap, 2, 1);
ok(perto(e2[2][1], 4) && perto(e2[3][1], 4) && perto(e2[2][0], 3 - 1 / 3, 1e-6), 'trapézio: as faces vizinhas mantêm a inclinação');

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
