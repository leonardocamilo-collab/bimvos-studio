#!/usr/bin/env node
// SERVIDOR MCP DO BIMVOS STUDIO (Model Context Protocol), sem dependências: só Node 18 ou mais novo.
// A IA (Claude Desktop, Claude Code, Cursor, ChatGPT com MCP…) fala com este processo pelo stdio; o Studio, aberto no
// navegador, se liga a ele por WebSocket em ws://localhost:8787 (Janela → Conectar IA). Cada ferramenta da IA vira
// um comando da API do Studio (js/apiCatalogo.js) e roda no modelo aberto, com Desfazer.
//
//   Claude Desktop (claude_desktop_config.json):
//     { "mcpServers": { "bimvos-studio": { "command": "node", "args": ["C:/caminho/bimvos-studio/tools/bimvos-mcp.mjs"] } } }
//   Claude Code:  claude mcp add bimvos-studio -- node /caminho/bimvos-studio/tools/bimvos-mcp.mjs
//   Porta: variável BIMVOS_PORTA (padrão 8787).
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { ferramentasMCP } from '../js/apiCatalogo.js';

const PORTA = +(process.env.BIMVOS_PORTA || 8787);
const VERSAO = '0.17.0';
const log = (...a) => process.stderr.write(`[bimvos-mcp] ${a.join(' ')}\n`);

// ---------- WebSocket mínimo (RFC 6455): handshake, quadros de texto, ping/pong, fechamento ----------
let navegador = null, info = null, seq = 0;
const pendentes = new Map();
function quadro(txt) {
  const p = Buffer.from(txt, 'utf8'), n = p.length;
  const cab = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([0x81, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b; })()]);
  return Buffer.concat([cab, p]);
}
function ligar(sock) {
  let buf = Buffer.alloc(0), partes = [];
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 0x80, opc = buf[0] & 0x0f, masc = buf[1] & 0x80; let n = buf[1] & 0x7f, o = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; }
      const k = masc ? buf.subarray(o, o + 4) : null; if (masc) o += 4;
      if (buf.length < o + n) return;
      const pl = Buffer.from(buf.subarray(o, o + n)); if (k) for (let i = 0; i < pl.length; i++) pl[i] ^= k[i & 3];
      buf = buf.subarray(o + n);
      if (opc === 8) { sock.end(Buffer.from([0x88, 0])); return; }
      if (opc === 9) { sock.write(Buffer.concat([Buffer.from([0x8a, pl.length]), pl])); continue; }
      if (opc === 1 || opc === 2 || opc === 0) { partes.push(pl); if (fin) { const txt = Buffer.concat(partes).toString('utf8'); partes = []; receber(sock, txt); } }
    }
  });
  sock.on('close', () => { if (navegador === sock) { navegador = null; info = null; log('Studio desligou'); for (const [, p] of pendentes) p.rej(new Error('O Studio desligou')); pendentes.clear(); } });
  sock.on('error', () => {});
}
function receber(sock, txt) {
  let m; try { m = JSON.parse(txt); } catch { return; }
  if (m.tipo === 'ola') { if (navegador && navegador !== sock) navegador.end(); navegador = sock; info = m; log(`Studio ligado: ${m.projeto || ''} (${m.versao || ''})`); return; }
  if (m.tipo === 'resposta' && pendentes.has(m.id)) { const p = pendentes.get(m.id); pendentes.delete(m.id); if (m.ok) p.res(m.resultado); else p.rej(new Error(m.erro || 'erro')); }
}
const http = createServer((req, res) => { res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); res.end(JSON.stringify({ bimvos: 'mcp', versao: VERSAO, studio: !!navegador, projeto: info?.projeto || null })); });
http.on('upgrade', (req, sock) => {
  const chave = req.headers['sec-websocket-key']; if (!chave) { sock.destroy(); return; }
  const aceite = createHash('sha1').update(chave + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${aceite}\r\n\r\n`);
  ligar(sock);
});
http.on('error', (e) => log(`porta ${PORTA}: ${e.message}`));
http.listen(PORTA, '127.0.0.1', () => log(`esperando o Studio em ws://localhost:${PORTA}`));

function chamarStudio(nome, args) {
  return new Promise((res, rej) => {
    if (!navegador) { rej(new Error(`O BIMVOS Studio não está ligado. Abra o Studio no navegador e clique em Janela → Conectar IA (porta ${PORTA}).`)); return; }
    const id = ++seq; pendentes.set(id, { res, rej });
    navegador.write(quadro(JSON.stringify({ tipo: 'chamar', id, nome, args })));
    setTimeout(() => { if (pendentes.has(id)) { pendentes.delete(id); rej(new Error('O Studio não respondeu em 60 s')); } }, 60000);
  });
}

// ---------- MCP pelo stdio (JSON-RPC 2.0, uma mensagem por linha) ----------
const enviar = (o) => process.stdout.write(JSON.stringify(o) + '\n');
async function tratar(msg) {
  const { id, method, params } = msg;
  if (method === 'initialize') return enviar({ jsonrpc: '2.0', id, result: { protocolVersion: params?.protocolVersion || '2025-06-18', capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'bimvos-studio', version: VERSAO },
    instructions: 'BIMVOS Studio: modelador BIM no navegador. Medidas em metros, pontos [x, y] em planta. Use info_projeto e listar_tipos antes de criar. Cada comando é um passo do Desfazer no Studio.' } });
  if (method === 'ping') return enviar({ jsonrpc: '2.0', id, result: {} });
  if (method === 'tools/list') return enviar({ jsonrpc: '2.0', id, result: { tools: ferramentasMCP() } });
  if (method === 'tools/call') {
    try {
      const r = await chamarStudio(params.name, params.arguments || {});
      const content = r?.imagem ? [{ type: 'image', data: String(r.imagem).replace(/^data:image\/png;base64,/, ''), mimeType: 'image/png' }] : [{ type: 'text', text: JSON.stringify(r, null, 1) }];
      return enviar({ jsonrpc: '2.0', id, result: { content } });
    } catch (e) { return enviar({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: e.message }], isError: true } }); }
  }
  if (id != null && method) return enviar({ jsonrpc: '2.0', id, error: { code: -32601, message: `Método ${method} não existe` } });
}
let entrada = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { entrada += d; let i; while ((i = entrada.indexOf('\n')) >= 0) { const linha = entrada.slice(0, i).trim(); entrada = entrada.slice(i + 1); if (linha) { try { tratar(JSON.parse(linha)); } catch (e) { log('mensagem inválida', e.message); } } } });
process.stdin.on('end', () => process.exit(0));
