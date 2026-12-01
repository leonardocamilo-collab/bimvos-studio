// CONECTAR IA (Janela → Conectar IA): liga o Studio aberto ao servidor MCP local (tools/bimvos-mcp.mjs), para o
// Claude, o ChatGPT ou o Cursor modelarem, lerem quantitativos e exportarem IFC pelo Studio — como os conectores de IA
// do Revit, do ArchiCAD e do Rhino. A conexão é só na sua máquina (localhost); nada sai para a internet.
import { criarAPI } from '../api.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('bimvos-studio:ia:' + k); localStorage.setItem('bimvos-studio:ia:' + k, v); } catch { return null; } return null; };

export function apiDoApp(app) {
  if (!app.api) {
    app.api = criarAPI({ modelo: app.modelo, geos: () => app.geos, app, permitirScripts: () => LS('scripts') === '1' });
    window.bimvos = app.api; // console: await bimvos.criar_parede({ a: [0, 0], b: [5, 0] })
  }
  return app.api;
}

const estado = { ws: null, log: [], status: 'desligado' };
export function conectar(app, porta = +(LS('porta') || 8787)) {
  const api = apiDoApp(app);
  try { estado.ws?.close(); } catch { /* já fechado */ }
  estado.status = 'ligando'; atualizar(app);
  const ws = new WebSocket(`ws://localhost:${porta}`);
  estado.ws = ws;
  ws.onopen = () => { estado.status = 'ligado'; ws.send(JSON.stringify({ tipo: 'ola', versao: document.title, projeto: app.modelo.doc.project?.name || 'Projeto' })); app.aviso('IA conectada: o assistente já pode usar o Studio'); atualizar(app); };
  ws.onclose = () => { if (estado.ws === ws) { estado.status = 'desligado'; estado.ws = null; atualizar(app); } };
  ws.onerror = () => { estado.status = 'erro'; atualizar(app); };
  ws.onmessage = async (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.tipo !== 'chamar') return;
    const t0 = performance.now();
    try {
      const resultado = await api.chamar(m.nome, m.args || {});
      ws.send(JSON.stringify({ tipo: 'resposta', id: m.id, ok: true, resultado }));
      estado.log.unshift({ nome: m.nome, ok: true, ms: Math.round(performance.now() - t0) });
    } catch (e) {
      ws.send(JSON.stringify({ tipo: 'resposta', id: m.id, ok: false, erro: e.message }));
      estado.log.unshift({ nome: m.nome, ok: false, erro: e.message });
    }
    estado.log.length = Math.min(estado.log.length, 12);
    atualizar(app);
  };
  LS('porta', String(porta));
}
export function desligar(app) { try { estado.ws?.close(); } catch { /* */ } estado.ws = null; estado.status = 'desligado'; atualizar(app); }

function atualizar(app) {
  const p = $('#painelIA'); if (!p) return;
  const st = p.querySelector('.ia-status'), cor = { ligado: '#3d9a00', ligando: '#c58a00', erro: '#d9342b', desligado: '#8e8e93' }[estado.status];
  st.innerHTML = `<i style="background:${cor}"></i>${{ ligado: 'Conectado ao servidor MCP', ligando: 'Procurando o servidor…', erro: 'Servidor não encontrado: rode o comando abaixo e clique Conectar', desligado: 'Desligado' }[estado.status]}`;
  p.querySelector('#iaLigar').textContent = estado.status === 'ligado' ? 'Desligar' : 'Conectar';
  p.querySelector('.ia-log').innerHTML = estado.log.length ? estado.log.map((l) => `<div class="${l.ok ? '' : 'erro'}">${l.ok ? '✓' : '×'} <b>${esc(l.nome)}</b> ${l.ok ? `<small>${l.ms} ms</small>` : `<small>${esc(l.erro)}</small>`}</div>`).join('') : '<div class="vazio">Os pedidos da IA aparecem aqui.</div>';
}

export function abrirConectarIA(app) {
  let p = $('#painelIA');
  if (p) { p.remove(); return; }
  apiDoApp(app);
  p = document.createElement('div'); p.id = 'painelIA'; p.className = 'painel-ia';
  const porta = LS('porta') || '8787';
  const cfg = `{ "mcpServers": { "bimvos-studio": {\n  "command": "node",\n  "args": ["C:/…/bimvos-studio/tools/bimvos-mcp.mjs"] } } }`;
  p.innerHTML = `<div class="ia-tit">CONECTAR IA · MCP <button class="ia-x" title="Fechar">×</button></div>
    <div class="ia-status"></div>
    <div class="ia-linha"><label>Porta <input id="iaPorta" value="${esc(porta)}" size="5"></label><button class="botao primario" id="iaLigar">Conectar</button></div>
    <label class="check"><input type="checkbox" id="iaAuto"${LS('auto') === '1' ? ' checked' : ''}> Conectar sozinho ao abrir o Studio</label>
    <label class="check"><input type="checkbox" id="iaScripts"${LS('scripts') === '1' ? ' checked' : ''}> Permitir scripts (a IA pode rodar JavaScript no Studio)</label>
    <details><summary>Como ligar o Claude (uma vez)</summary>
      <ol><li>Tenha o <b>Node 18+</b> instalado.</li>
      <li><b>Claude Desktop</b>: Configurações → Desenvolvedor → Editar config, e ponha:<pre>${esc(cfg)}</pre>(o caminho da pasta do Studio no seu computador).</li>
      <li><b>Claude Code</b>: <code>claude mcp add bimvos-studio -- node tools/bimvos-mcp.mjs</code></li>
      <li>Reinicie o Claude, volte aqui e clique <b>Conectar</b>. Peça: "crie uma casa de 8 × 10 m com quatro quartos".</li></ol>
      <p class="sub">${app.api.catalogo.length} ferramentas: ler o projeto, criar paredes, lajes, pilares, vigas, esquadrias, objetos, ambientes, níveis e paramétricos, mover, alterar, apagar, desfazer, quantitativos, vista, imagem da tela e IFC. Tudo vira passo do Desfazer.</p></details>
    <div class="ia-log"></div>`;
  document.body.appendChild(p);
  p.querySelector('.ia-x').onclick = () => p.remove();
  p.querySelector('#iaLigar').onclick = () => (estado.status === 'ligado' ? desligar(app) : conectar(app, +p.querySelector('#iaPorta').value || 8787));
  p.querySelector('#iaAuto').onchange = (e) => LS('auto', e.target.checked ? '1' : '0');
  p.querySelector('#iaScripts').onchange = (e) => { LS('scripts', e.target.checked ? '1' : '0'); app.aviso(e.target.checked ? 'Scripts da IA permitidos' : 'Scripts da IA bloqueados'); };
  atualizar(app);
}

// ao abrir o Studio: conecta sozinho, se o usuário pediu
export function iniciarIA(app) { apiDoApp(app); if (LS('auto') === '1') setTimeout(() => conectar(app), 800); }
