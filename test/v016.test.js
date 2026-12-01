// 0.16: assar componentes (brise a brise, com classe IFC), API para IA e servidor MCP, lente (distância focal)
import { spawn } from 'node:child_process';
import { Modelo, novoDocumento } from '../js/model.js';
import { construirTudo } from '../js/geom.js';
import { casaExemplo } from '../js/exemplo.js';
import { exemplo, assar, separarPecas, geometriaParam } from '../js/parametrico.js';
import { exportarIFC } from '../js/ifc.js';
import { criarAPI } from '../js/api.js';
import { CATALOGO_API, ferramentasMCP } from '../js/apiCatalogo.js';
import { mmDeFov, fovDeMm, grausDeFov } from '../js/math.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t = 1e-6) => Math.abs(a - b) < t;

// ---------- assar componentes ----------
{ const m = new Modelo(casaExemplo()), w = m.paredes().find((x) => !x.bulge); let id;
  m.operar('p', (d) => { id = m.criarParam(d, exemplo('brisesAtrator', { parede: w.id, ponto: [w.a[0], w.a[1], 1.5] })); });
  const n0 = geometriaParam(m, m.el(id)).pecas;
  let r; m.operar('a', (d) => { r = assar(m, d, id); });
  const assados = m.elementos.filter((e) => e.origem === 'assado');
  ok(r.criados === n0 && assados.length === n0 && assados.every((e) => e.cls === 'mesh' && e.ifc === 'IFCSHADINGDEVICE'), `assar os brises: ${n0} peças, uma por brise, como IfcShadingDevice`);
  ok(geometriaParam(m, m.el(id)).pecas === 0, 'depois de assar, a prévia some (como o Bake do Grasshopper)');
  m.operar('a2', (d) => { r = assar(m, d, id); });
  ok(r.apagados === n0 && Object.keys(m.doc.meshes).length === n0, 'assar de novo substitui (e não deixa malhas órfãs)');
  const g = construirTudo(m), b = assados[0];
  ok(g.get(m.elementos.find((e) => e.origem === 'assado').id).plan.length >= 4, 'o brise assado aparece na planta (contorno de baixo)');
  const ifc = exportarIFC(m, g);
  ok((ifc.match(/IFCSHADINGDEVICE\(/g) || []).length === n0 && /BIMVOS_Assado/.test(ifc) && (ifc.match(/IFCRELASSOCIATESMATERIAL\(/g) || []).length >= n0, 'IFC: cada brise é um IfcShadingDevice com material e a origem paramétrica');
  void b;
  const P = []; const cubo = (x) => { for (let i = 0; i < 12; i++) P.push(x, 0, 0, x + 1, 0, 0, x, 1, 0); }; cubo(0); cubo(5);
  ok(separarPecas(P).length === 2, 'separar peças: triângulos que se tocam formam uma peça');
}

// ---------- lente ----------
ok(perto(mmDeFov(fovDeMm(35)), 35) && perto(grausDeFov(fovDeMm(50)), 26.99, 0.01) && Math.round(mmDeFov((35 * Math.PI) / 180)) === 38, 'lente: 50 mm = 27° na vertical; 35° (padrão do SketchUp) ≈ 38 mm');

// ---------- API ----------
const m = new Modelo(novoDocumento());
const api = criarAPI({ modelo: m, geos: () => construirTudo(m) });
ok(CATALOGO_API.length >= 24 && ferramentasMCP().every((t) => t.name && t.description && t.inputSchema.type === 'object'), `catálogo: ${CATALOGO_API.length} ferramentas no formato MCP`);
const info = await api.info_projeto({});
ok(info.niveis.length >= 1 && info.tipos.paredes > 0, 'info_projeto: níveis e tipos');
const c = await api.criar_paredes_contorno({ pontos: [[0, 0], [8, 0], [8, 10], [0, 10]] });
ok(c.criados.length === 4 && m.paredes().length === 4, 'criar_paredes_contorno: casa de 8 × 10 m');
const por = await api.criar_abertura({ parede: c.criados[0], tipo: 'porta', posicao: 2 });
ok(m.el(por.criado)?.cls === 'opening', 'criar_abertura: porta na parede');
await api.criar_laje({ pontos: [[0, 0], [8, 0], [8, 10], [0, 10]] });
const q = await api.quantitativos({});
ok(q.some((x) => x.classe === 'wall' && perto(x.comprimento, 36, 1e-6)) && q.some((x) => x.classe === 'slab' && perto(x.area, 80, 1e-6)), 'quantitativos: 36 m de parede e 80 m² de laje');
let erro = null; try { await api.alterar({ id: c.criados[0], campos: { cls: 'slab' } }); } catch (e) { erro = e.message; }
ok(/não permitidos/.test(erro || ''), 'alterar recusa campos fora da lista');
erro = null; try { await api.executar_script({ codigo: 'return 1' }); } catch (e) { erro = e.message; }
ok(/Scripts desligados/.test(erro || ''), 'scripts ficam bloqueados até o usuário permitir');
await api.mover({ ids: [c.criados[0]], dx: 1 });
ok(perto(m.el(c.criados[0]).a[0], 1), 'mover: dx');
const n = m.paredes().length; await api.desfazer({}); ok(perto(m.el(c.criados[0]).a[0], 0) && m.paredes().length === n, 'desfazer: volta o último passo');
const ifc = await api.exportar_ifc({ versao: '4' });
ok(ifc.bytes > 1000 && ifc.classes.IFCWALL >= 4 && ifc.classes.IFCSLAB >= 1, 'exportar_ifc: classes do modelo');

// ---------- servidor MCP de ponta a ponta (stdio ⇄ WebSocket ⇄ Studio) ----------
{ const porta = 8790 + Math.floor(Math.random() * 100);
  const srv = spawn(process.execPath, ['tools/bimvos-mcp.mjs'], { env: { ...process.env, BIMVOS_PORTA: String(porta) }, stdio: ['pipe', 'pipe', 'pipe'] });
  const respostas = new Map(); let buf = '';
  srv.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { const o = JSON.parse(l); respostas.set(o.id, o); } catch { /* */ } } });
  const rpc = (id, method, params) => { srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); return new Promise((res) => { const t = setInterval(() => { if (respostas.has(id)) { clearInterval(t); res(respostas.get(id)); } }, 20); setTimeout(() => { clearInterval(t); res(null); }, 8000); }); };
  await new Promise((r) => setTimeout(r, 400));
  const i0 = await rpc(1, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'teste', version: '1' } });
  ok(i0?.result?.serverInfo?.name === 'bimvos-studio' && i0.result.capabilities.tools, 'MCP initialize');
  const tl = await rpc(2, 'tools/list', {});
  ok(tl?.result?.tools?.length === CATALOGO_API.length, `MCP tools/list: ${tl?.result?.tools?.length} ferramentas`);
  const sem = await rpc(3, 'tools/call', { name: 'info_projeto', arguments: {} });
  ok(sem?.result?.isError && /não está ligado/.test(sem.result.content[0].text), 'sem o Studio aberto, a IA recebe a instrução de conectar');
  // "navegador" de mentira: a mesma API, falando pelo WebSocket como o Studio
  const m2 = new Modelo(novoDocumento()), api2 = criarAPI({ modelo: m2, geos: () => construirTudo(m2) });
  const ws = new WebSocket(`ws://localhost:${porta}`);
  await new Promise((r) => { ws.onopen = r; });
  ws.send(JSON.stringify({ tipo: 'ola', versao: 'teste', projeto: 'Casa teste' }));
  ws.onmessage = async (ev) => { const msg = JSON.parse(ev.data); try { ws.send(JSON.stringify({ tipo: 'resposta', id: msg.id, ok: true, resultado: await api2.chamar(msg.nome, msg.args) })); } catch (e) { ws.send(JSON.stringify({ tipo: 'resposta', id: msg.id, ok: false, erro: e.message })); } };
  await new Promise((r) => setTimeout(r, 200));
  const cp = await rpc(4, 'tools/call', { name: 'criar_parede', arguments: { a: [0, 0], b: [5, 0] } });
  ok(!cp?.result?.isError && m2.paredes().length === 1 && /PAR-/.test(cp.result.content[0].text), 'MCP tools/call criar_parede: a parede aparece no modelo do Studio');
  const big = await rpc(5, 'tools/call', { name: 'listar_elementos', arguments: {} });
  ok(/"total": 1/.test(big?.result?.content?.[0]?.text || ''), 'MCP listar_elementos pela conexão');
  const er = await rpc(6, 'tools/call', { name: 'criar_abertura', arguments: { parede: 'XX', posicao: 1 } });
  ok(er?.result?.isError && /não existe/.test(er.result.content[0].text), 'erro do Studio volta para a IA como isError');
  ws.close(); srv.kill();
}

if (falhas) { console.log(`${falhas} FALHA(S)`); process.exit(1); } else console.log('TODOS PASSARAM');
