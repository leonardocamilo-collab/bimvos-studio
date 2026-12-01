// Renderizador WebGL2 sem dependências: faces com luz suave, arestas, vidro, grade,
// planta com plano de corte (o miolo cortado fica escuro: poché), seleção por cor.

import { perspective, ortho, lookAt, mul4, invert4, transform4, v3 } from './math.js';

const VS = `#version 300 es
in vec3 aPos; in vec3 aNor;
uniform mat4 uVP; uniform float uOffset;
out vec3 vNor; out vec3 vPos;
void main(){ vNor = aNor; vPos = aPos; gl_Position = uVP * vec4(aPos, 1.0); gl_Position.z -= uOffset * gl_Position.w; }`;

const FS = `#version 300 es
precision highp float;
in vec3 vNor; in vec3 vPos;
uniform vec4 uCor; uniform vec4 uPlano; uniform float uCortando; uniform vec3 uPoche; uniform float uSel; uniform vec3 uSelCor; uniform vec3 uOlho; uniform float uDupla; uniform float uEstilo; uniform float uNevoa; uniform vec3 uNevoaCor;
uniform float uSol; uniform vec3 uSolDir; uniform mat4 uLuzVP; uniform highp sampler2DShadow uSombra; uniform float uTexel;
out vec4 cor;
// 1 = iluminado, 0 = na sombra (PCF 3 × 3 com comparação em hardware)
float sombra(vec3 n){
  vec4 lp = uLuzVP * vec4(vPos + n * 0.02, 1.0);
  vec3 q = lp.xyz / lp.w * 0.5 + 0.5;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float b = 0.0012, s = 0.0;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) s += texture(uSombra, vec3(q.xy + vec2(i, j) * uTexel * 0.9, q.z - b));
  return s / 25.0;
}
void main(){
  if (dot(uPlano.xyz, vPos) > uPlano.w) discard;
  // poché no corte; peças importadas (faces às vezes invertidas no SketchUp) aparecem dos dois lados no 3D
  if (!gl_FrontFacing && (uDupla < 0.5 || uCortando > 0.5)) { cor = vec4(uPoche, 1.0); return; }
  vec3 n = normalize(gl_FrontFacing ? vNor : -vNor);
  // luz de estúdio (como o sombreado do ArchiCAD e do Revit): céu e chão no ambiente, uma luz principal
  // quente e uma de preenchimento fria — as fachadas ficam com tons diferentes e as quinas se leem
  vec3 l1 = normalize(vec3(-0.45, -0.6, 0.85)), l2 = normalize(vec3(0.6, 0.35, 0.45));
  // as cores do material ficam fiéis (o branco continua branco, como no SketchUp): a face de costas para a luz
  // cai para ~0,82, a de frente chega a ~1,04 — as fachadas se distinguem sem acinzentar
  vec3 ceu = vec3(1.0, 1.0, 1.03), chao = vec3(0.93, 0.91, 0.88);
  vec3 amb = mix(chao, ceu, n.z * 0.5 + 0.5);
  vec3 luz = amb * 0.82 + vec3(1.0, 0.98, 0.94) * 0.22 * max(dot(n, l1), 0.0) + vec3(0.90, 0.94, 1.0) * 0.06 * max(dot(n, l2), 0.0);
  if (uSol > 0.5) {
    // sombras do sol: a parte na sombra fica com a luz do céu (azulada, ~0,70); ao sol, até ~1,08
    float lam = max(dot(n, uSolDir), 0.0);
    float s = lam > 0.0 ? sombra(n) : 0.0;
    luz = amb * vec3(0.68, 0.70, 0.75) + vec3(1.0, 0.95, 0.86) * 0.40 * pow(lam, 0.8) * s;
  }
  vec3 base = uCor.rgb;
  if (uEstilo > 1.5) { base = vec3(0.985); luz = mix(vec3(1.0), luz, 0.18); } // linhas ocultas: papel branco, quase sem sombra
  else if (uEstilo > 0.5) { base = vec3(0.975, 0.972, 0.965); luz = luz * 0.62 + 0.4; } // maquete branca (papel-pluma)
  vec3 c = base * luz;
  // névoa leve da distância (profundidade aérea), só no 3D
  if (uNevoa > 0.0) { float f = clamp((length(vPos - uOlho) - uNevoa) / (uNevoa * 5.0), 0.0, 0.35); c = mix(c, uNevoaCor, f); }
  c = mix(c, uSelCor, uSel * 0.22);
  cor = vec4(c, uCor.a);
}`;

const VSL = `#version 300 es
in vec3 aPos; uniform mat4 uVP; uniform float uLift;
out vec3 vPos;
void main(){ vPos = aPos; gl_Position = uVP * vec4(aPos, 1.0); gl_Position.z -= uLift * gl_Position.w; }`;

const FSL = `#version 300 es
precision highp float;
in vec3 vPos; uniform vec4 uCor; uniform vec4 uPlano; uniform vec3 uFade; uniform float uFadeR;
out vec4 cor;
void main(){
  if (dot(uPlano.xyz, vPos) > uPlano.w + 0.0005) discard;
  float a = uCor.a;
  if (uFadeR > 0.0) { float r = length(vPos.xy - uFade.xy); a *= clamp(1.0 - r / uFadeR, 0.0, 1.0); }
  cor = vec4(uCor.rgb, a);
}`;

// faces selecionadas (SketchUp): pontilhado azul por cima da face
const FSFACE = `#version 300 es
precision highp float;
in vec3 vPos; uniform vec4 uCor; uniform vec4 uPlano; uniform float uPont;
out vec4 cor;
void main(){
  if (dot(uPlano.xyz, vPos) > uPlano.w + 0.0005) discard;
  vec2 f = mod(floor(gl_FragCoord.xy), 4.0);
  if (uPont > 0.5 && f.x < 1.0 && f.y < 1.0) { cor = vec4(uCor.rgb * 0.75, 0.95); return; }
  cor = uCor;
}`;

const FSPICK = `#version 300 es
precision highp float;
in vec3 vNor; in vec3 vPos; uniform vec4 uCor; uniform vec4 uPlano;
out vec4 cor;
void main(){ if (dot(uPlano.xyz, vPos) > uPlano.w) discard; cor = uCor; }`;

function compilar(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aNor');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

export const hexRGB = (h) => { const v = parseInt(h.replace('#', ''), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('Este navegador não tem WebGL2.');
    this.gl = gl;
    this.prog = compilar(gl, VS, FS);
    this.progL = compilar(gl, VSL, FSL);
    this.progF = compilar(gl, VSL, FSFACE);
    this.faces = []; // faces selecionadas e a face sob o cursor: { pos, cor, pont }
    this.linhasFace = [];
    this.progP = compilar(gl, VS, FSPICK);
    // análise solar: cor por vértice (vai no atributo da normal), sem luz, como as legendas do Ladybug
    this.progA = compilar(gl, `#version 300 es
in vec3 aPos; in vec3 aNor; uniform mat4 uVP; out vec3 vCor; out vec3 vPos;
void main(){ vCor = aNor; vPos = aPos; gl_Position = uVP * vec4(aPos, 1.0); }`, `#version 300 es
precision highp float;
in vec3 vCor; in vec3 vPos; uniform vec4 uPlano; out vec4 cor;
void main(){ if (dot(uPlano.xyz, vPos) > uPlano.w) discard; cor = vec4(vCor, 1.0); }`);
    this.analise = null;
    this.progS = compilar(gl, VS, `#version 300 es
precision highp float;
void main(){}`);
    // estudo de sol: { ativo, dir: [x, y, z] (para o sol), caixa: [[min], [max]] }
    this.sol = { ativo: false, dir: [0.3, -0.5, 0.8], caixa: null };
    this.itens = new Map(); // id → { solid, frame, glass, leaf, cor, sel, hover, pickCor }
    this.linhasFixas = null; // planta: símbolos 2D
    this.temp = { linhas: [], pontos: [] }; // prévia da ferramenta
    this.destaque = []; // contorno da porta/janela selecionada
    this.modo = '3d';
    this.cam = { alvo: [3, 2, 1], yaw: -0.85, pitch: 0.62, dist: 22, fov: 0.75 };
    this.cam2 = { centro: [3, 2], escala: 0.025 }; // planta: metros por pixel
    this.clip = 1e9; // planta: z do corte
    // corte/fachada: o (ponto da linha), n (para onde se olha), centro [s, z] na tela, escala (m/px), cortar
    this.cam3 = { o: [0, 0], n: [0, 1], centro: [0, 1.5], escala: 0.02, cortar: true };
    this.fixas3d = []; // linhas de nível no corte
    this.fixasPlanta = []; // linhas com cor própria na planta (rótulos com a cor da linha de chamada)
    this.nivelZ = 0;
    this.poche = [0.17, 0.17, 0.18];
    this.pickFbo = null;
    this.precisa = true;
    this.mostrarGrade = true;
    gl.enable(gl.DEPTH_TEST);
    this.vaoLinhas = this._vao();
    this.bufTemp = gl.createBuffer();
    this.redimensionar();
  }

  _vao() { const gl = this.gl; const v = gl.createVertexArray(); return v; }

  _buf(dados, nor) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    let bn = null;
    if (nor) {
      bn = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferData(gl.ARRAY_BUFFER, nor, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    }
    gl.bindVertexArray(null);
    return { vao, b, bn, n: dados.length / 3 };
  }

  // resultado da análise solar: triângulos com cor por vértice
  definirAnalise(pos, cores) {
    if (this.analise) this._soltar({ tri: this.analise });
    this.analise = pos && pos.length ? this._buf(pos, cores) : null;
    this.desenhar?.();
  }

  _malha(m) {
    if (!m) return null;
    return { tri: m.pos.length ? this._buf(m.pos, m.nor) : null, ed: m.edges.length ? this._buf(m.edges, null) : null };
  }

  _soltar(m) {
    if (!m) return;
    const gl = this.gl;
    for (const k of ['tri', 'ed']) if (m[k]) { gl.deleteBuffer(m[k].b); if (m[k].bn) gl.deleteBuffer(m[k].bn); gl.deleteVertexArray(m[k].vao); }
  }

  // itens: [{ id, geo, cor:'#hex', nivel }]
  definirCena(itens) {
    for (const it of this.itens.values()) ['solid', 'frame', 'glass', 'leaf', 'veg'].forEach((k) => this._soltar(it[k]));
    this.itens.clear();
    let k = 1;
    for (const it of itens) {
      const pick = [((k >> 16) & 255) / 255, ((k >> 8) & 255) / 255, (k & 255) / 255, 1];
      this.itens.set(it.id, { id: it.id, k: k++, pick, cor: hexRGB(it.cor || '#eeeeee'), nivel: it.nivel, z0: it.z0,
        solid: this._malha(it.geo.solid), frame: this._malha(it.geo.frame), glass: this._malha(it.geo.glass), leaf: this._malha(it.geo.leaf), veg: this._malha(it.geo.veg),
        sel: false, hover: false, oculto: false, esmaecido: false, dupla: !!it.dupla, poche: it.poche || null });
    }
    this.precisa = true;
  }

  definirPlanta(segs, z) {
    const gl = this.gl;
    if (this.linhasFixas) { gl.deleteBuffer(this.linhasFixas.b); gl.deleteVertexArray(this.linhasFixas.vao); this.linhasFixas = null; }
    const a = [];
    for (const [p, q] of segs) a.push(p[0], p[1], z, q[0], q[1], z);
    if (a.length) this.linhasFixas = this._buf(new Float32Array(a), null);
    this.precisa = true;
  }

  marcar(sel, hover) {
    for (const it of this.itens.values()) { it.sel = sel.has(it.id); it.hover = it.id === hover; }
    this.precisa = true;
  }

  redimensionar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
    this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
    this.dpr = dpr;
    this.pickFbo = null;
    this.precisa = true;
  }

  // ---------- câmera ----------
  // a imagem pode subir na tela (quando a gaveta de nós cobre a parte de baixo)
  matrizes() {
    const r = this._matrizes();
    if (!this.desloc) return r;
    const T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, this.desloc, 0, 1];
    return { ...r, P: mul4(T, r.P), VP: mul4(T, r.VP) };
  }
  _matrizes() {
    const asp = this.W / this.H;
    if (this.modo === 'planta') {
      const c = this.cam2, hw = this.W / 2 * c.escala, hh = this.H / 2 * c.escala;
      const V = lookAt([c.centro[0], c.centro[1], 500], [c.centro[0], c.centro[1], 0], [0, 1, 0]);
      const P = ortho(-hw, hw, -hh, hh, 1, 1000);
      return { V, P, VP: mul4(P, V), olho: [c.centro[0], c.centro[1], 500] };
    }
    if (this.modo === 'corte') {
      const c = this.cam3, u = [c.n[1], -c.n[0]], hw = this.W / 2 * c.escala, hh = this.H / 2 * c.escala;
      const alvo = [c.o[0] + u[0] * c.centro[0], c.o[1] + u[1] * c.centro[0], c.centro[1]];
      const olho = [alvo[0] - c.n[0] * 500, alvo[1] - c.n[1] * 500, alvo[2]];
      const V = lookAt(olho, alvo, [0, 0, 1]);
      const P = ortho(-hw, hw, -hh, hh, 1, 1500);
      return { V, P, VP: mul4(P, V), olho };
    }
    const c = this.cam;
    const olho = [c.alvo[0] + c.dist * Math.cos(c.pitch) * Math.cos(c.yaw), c.alvo[1] + c.dist * Math.cos(c.pitch) * Math.sin(c.yaw),
      c.alvo[2] + c.dist * Math.sin(c.pitch)];
    const V = lookAt(olho, c.alvo, [0, 0, 1]);
    // axonometria (projeção paralela): a mesma câmera, sem a perspectiva
    if (c.orto) { const hh = c.dist * Math.tan(c.fov / 2), P = ortho(-hh * asp, hh * asp, -hh, hh, -c.dist * 40 - 500, c.dist * 60 + 500); return { V, P, VP: mul4(P, V), olho }; }
    const P = perspective(c.fov, asp, Math.max(0.05, c.dist / 500), c.dist * 60 + 200);
    return { V, P, VP: mul4(P, V), olho };
  }

  // raio do pixel (x, y em px CSS)
  raio(x, y) {
    const { VP, olho } = this.matrizes();
    const inv = invert4(VP);
    const nx = (x / this.W) * 2 - 1, ny = 1 - (y / this.H) * 2;
    const a = transform4(inv, [nx, ny, -1]), b = transform4(inv, [nx, ny, 1]);
    return { o: this.modo !== '3d' || this.cam.orto ? a : olho, d: v3.norm(v3.sub(b, a)), a };
  }

  // ponto do pixel no plano horizontal z
  noPlano(x, y, z) {
    const r = this.raio(x, y);
    if (Math.abs(r.d[2]) < 1e-6) return null;
    const t = (z - r.o[2]) / r.d[2];
    if (t < 0) return null;
    return v3.add(r.o, v3.mul(r.d, t));
  }

  naTela(p) {
    const { VP } = this.matrizes();
    const q = transform4(VP, p);
    return [(q[0] + 1) / 2 * this.W, (1 - q[1]) / 2 * this.H, q[2]];
  }

  orbitar(dx, dy) { this.cam.yaw -= dx * 0.006; this.cam.pitch = Math.max(-0.2, Math.min(1.55, this.cam.pitch + dy * 0.006)); this.precisa = true; }

  arrastar(dx, dy) {
    if (this.modo === 'planta') { this.cam2.centro[0] -= dx * this.cam2.escala; this.cam2.centro[1] += dy * this.cam2.escala; }
    else if (this.modo === 'corte') { this.cam3.centro[0] -= dx * this.cam3.escala; this.cam3.centro[1] += dy * this.cam3.escala; }
    else {
      // arrasta o chão junto com o cursor: direita da tela e "para frente" no plano
      const c = this.cam, k = c.dist * 0.0016;
      const dir = [-Math.sin(c.yaw), Math.cos(c.yaw)], frente = [-Math.cos(c.yaw), -Math.sin(c.yaw)];
      c.alvo[0] += -dir[0] * dx * k + frente[0] * dy * k;
      c.alvo[1] += -dir[1] * dx * k + frente[1] * dy * k;
    }
    this.precisa = true;
  }

  zoom(fator, x, y) {
    if (this.modo === 'corte') {
      const c = this.cam3, sx = c.centro[0] + (x - this.W / 2) * c.escala, sz = c.centro[1] - (y - this.H / 2) * c.escala;
      c.escala = Math.max(0.0005, Math.min(0.5, c.escala * fator));
      c.centro = [sx - (x - this.W / 2) * c.escala, sz + (y - this.H / 2) * c.escala];
    } else if (this.modo === 'planta') {
      const antes = this.noPlano(x, y, 0);
      this.cam2.escala = Math.max(0.0005, Math.min(0.5, this.cam2.escala * fator));
      const depois = this.noPlano(x, y, 0);
      if (antes && depois) { this.cam2.centro[0] += antes[0] - depois[0]; this.cam2.centro[1] += antes[1] - depois[1]; }
    } else {
      const p = this.noPlano(x, y, this.nivelZ);
      const c = this.cam;
      const nd = Math.max(0.5, Math.min(800, c.dist * fator));
      if (p && v3.len(v3.sub(p, c.alvo)) < c.dist * 4) {
        const k = 1 - nd / c.dist;
        c.alvo = v3.add(c.alvo, v3.mul(v3.sub(p, c.alvo), k));
      }
      c.dist = nd;
    }
    this.precisa = true;
  }

  enquadrar(caixa) {
    if (!caixa) return;
    const [mn, mx] = caixa;
    const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    const r = Math.max(2, v3.len(v3.sub(mx, mn)) / 2);
    this.cam.alvo = c;
    this.cam.dist = r / Math.sin(this.cam.fov / 2) * 1.35;
    this.cam2.centro = [c[0], c[1]];
    this.cam2.escala = Math.max((mx[0] - mn[0] + 2) / Math.max(this.W - 620, this.W * 0.5), (mx[1] - mn[1] + 2) / Math.max(this.H - 220, this.H * 0.5), 0.004) * 1.1;
    this.precisa = true;
  }

  // ---------- sombras: mapa de profundidade visto do sol ----------
  _mapaSombra() {
    const gl = this.gl, N = 2048;
    if (!this.sombraFbo) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, N, N);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      this.sombraFbo = { fb, tex, N };
    }
    const [mn, mx] = this.sol.caixa;
    const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    const r = Math.max(4, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2) * 1.6;
    const d = this.sol.dir, up = Math.abs(d[2]) > 0.98 ? [0, 1, 0] : [0, 0, 1];
    const V = lookAt([c[0] + d[0] * r * 2, c[1] + d[1] * r * 2, c[2] + d[2] * r * 2], c, up);
    const P = ortho(-r, r, -r, r, 0.1, r * 4);
    this.luzVP = mul4(P, V);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sombraFbo.fb);
    gl.viewport(0, 0, N, N);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const S = this.progS;
    gl.useProgram(S.p);
    gl.uniformMatrix4fv(S.u.uVP, false, this.luzVP);
    gl.uniform1f(S.u.uOffset, 0);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    for (const it of this.itens.values()) {
      if (it.oculto || it.semSombra) continue;
      for (const k of ['solid', 'frame', 'leaf', 'veg']) { const m = it[k]; if (m && m.tri) { gl.bindVertexArray(m.tri.vao); gl.drawArrays(gl.TRIANGLES, 0, m.tri.n); } }
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // chão para receber as sombras (só no estudo de sol)
  _chao() {
    const [mn, mx] = this.sol.caixa, f = Math.max(mx[0] - mn[0], mx[1] - mn[1], 8) * 1.2, z = this.sol.zChao ?? 0;
    const k = `${mn}|${mx}|${z}`;
    if (this.chao && this.chao.k === k) return this.chao.m;
    if (this.chao) this._soltar(this.chao.m);
    const x0 = mn[0] - f, x1 = mx[0] + f, y0 = mn[1] - f, y1 = mx[1] + f, zz = z - 0.004;
    const pos = new Float32Array([x0, y0, zz, x1, y0, zz, x1, y1, zz, x0, y0, zz, x1, y1, zz, x0, y1, zz]);
    const nor = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
    const m = this._malha({ pos, nor, edges: new Float32Array(0) });
    this.chao = { k, m };
    return m;
  }

  // plano de corte: descarta o que fica do lado de fora (dot(n, p) > d)
  plano() {
    if (this.modo === 'planta') return { v: [0, 0, 1, this.clip], cortando: 1 };
    if (this.modo === 'corte') {
      const c = this.cam3;
      if (!c.cortar) return { v: [0, 0, 1, 1e9], cortando: 0 };
      return { v: [-c.n[0], -c.n[1], 0, -(c.n[0] * c.o[0] + c.n[1] * c.o[1])], cortando: 1 };
    }
    return { v: [0, 0, 1, 1e9], cortando: 0 };
  }

  // enquadra o corte: caixa do modelo projetada na linha do corte
  enquadrarCorte(caixa) {
    if (!caixa) return;
    const [mn, mx] = caixa, c = this.cam3, u = [c.n[1], -c.n[0]];
    let s0 = Infinity, s1 = -Infinity;
    for (const x of [mn[0], mx[0]]) for (const y of [mn[1], mx[1]]) { const s = (x - c.o[0]) * u[0] + (y - c.o[1]) * u[1]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    c.centro = [(s0 + s1) / 2, (mn[2] + mx[2]) / 2];
    c.escala = Math.max((s1 - s0 + 3) / Math.max(this.W - 620, this.W * 0.5), (mx[2] - mn[2] + 2) / Math.max(this.H - 220, this.H * 0.5), 0.004) * 1.05;
    this.precisa = true;
  }

  // ---------- desenho ----------
  desenhar() {
    const gl = this.gl;
    const usarSol = this.sol.ativo && this.modo === '3d' && this.sol.caixa && this.sol.dir[2] > 0.01;
    if (usarSol) this._mapaSombra();
    const { VP, olho } = this.matrizes();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const planta = this.modo === 'planta', orto = this.modo !== '3d';
    const pl = this.plano();
    const selCor = [0.62, 0.86, 0.0];

    // grade
    if ((this.mostrarGrade || this.mostrarOrigem !== false) && this.modo !== 'corte' && !usarSol) this._grade(VP, planta);

    const P = this.prog;
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.uVP, false, VP);
    gl.uniform4fv(P.u.uPlano, pl.v);
    gl.uniform1f(P.u.uCortando, pl.cortando);
    gl.uniform3fv(P.u.uPoche, this.poche);
    gl.uniform3fv(P.u.uSelCor, selCor);
    gl.uniform3fv(P.u.uOlho, olho);
    const estilo = { branco: 1, linhas: 2 }[this.estilo] || 0;
    if (P.u.uEstilo) gl.uniform1f(P.u.uEstilo, this.modo === '3d' ? estilo : 0);
    if (P.u.uNevoa) gl.uniform1f(P.u.uNevoa, this.modo === '3d' && !this.cam.orto ? Math.max(25, this.cam.dist * 1.6) : 0);
    if (P.u.uNevoaCor) { const f3 = this.fundo3d || 'branco', hx = f3.startsWith('#') ? hexRGB(f3) : null; gl.uniform3fv(P.u.uNevoaCor, hx || { ceu: [0.9, 0.92, 0.95], cinza: [0.87, 0.87, 0.86], escuro: [0.18, 0.18, 0.2] }[f3] || [0.985, 0.985, 0.985]); }
    // fundo da vista: céu suave no 3D (como o ArchiCAD), papel na planta e no corte
    // fundo da vista (Vista → Fundo): branco por padrão; céu suave, cinza, escuro ou uma cor do usuário
    const F = { branco: '#ffffff', ceu: 'linear-gradient(180deg,#c9d5e2 0%,#e3e9ee 45%,#f1f1ee 70%,#ebeae6 100%)', cinza: 'linear-gradient(180deg,#e9e9e6 0%,#d9d9d5 100%)', escuro: 'linear-gradient(180deg,#3a3c40 0%,#232427 100%)' };
    const fundo = this.modo === '3d' ? (F[this.fundo3d] || (this.fundo3d && this.fundo3d.startsWith('#') ? this.fundo3d : F.branco)) : '#ffffff';
    if (this._fundo !== fundo) { this._fundo = fundo; this.canvas.style.background = fundo; }
    gl.uniform1f(P.u.uSol, usarSol ? 1 : 0);
    // a sombra fica sempre na unidade 1 (nada ligado quando o sol está desligado)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, usarSol ? this.sombraFbo.tex : null); gl.activeTexture(gl.TEXTURE0);
    if (P.u.uSombra) gl.uniform1i(P.u.uSombra, 1);
    if (usarSol) {
      gl.uniform3fv(P.u.uSolDir, this.sol.dir);
      gl.uniformMatrix4fv(P.u.uLuzVP, false, this.luzVP);
      gl.uniform1f(P.u.uTexel, 1 / this.sombraFbo.N);
    }
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1, 1);
    gl.disable(gl.CULL_FACE);
    gl.uniform1f(P.u.uOffset, 0);
    if (usarSol) { // chão claro que recebe as sombras
      const ch = this._chao();
      gl.uniform1f(P.u.uSel, 0); if (P.u.uDupla) gl.uniform1f(P.u.uDupla, 1);
      gl.uniform4f(P.u.uCor, 0.97, 0.965, 0.945, 1);
      gl.bindVertexArray(ch.tri.vao); gl.drawArrays(gl.TRIANGLES, 0, ch.tri.n);
    }
    const desenharItem = (it, alfa = 1) => {
      for (const [k, cor] of [['solid', it.cor], ['frame', [0.32, 0.33, 0.35]], ['leaf', [0.80, 0.70, 0.56]], ['veg', [0.45, 0.60, 0.33]]]) {
        const m = it[k];
        if (!m || !m.tri || (planta && k === 'leaf')) continue;
        gl.uniform4f(P.u.uCor, cor[0], cor[1], cor[2], alfa);
        gl.bindVertexArray(m.tri.vao);
        gl.drawArrays(gl.TRIANGLES, 0, m.tri.n);
      }
    };
    for (const it of this.itens.values()) {
      if (it.oculto || it.esmaecido) continue;
      const tint = it.sel ? 1 : it.hover ? 0.45 : 0;
      gl.uniform1f(P.u.uSel, tint);
      if (P.u.uDupla) gl.uniform1f(P.u.uDupla, it.dupla ? 1 : 0);
      gl.uniform3fv(P.u.uPoche, it.poche || this.poche); // sobreposição gráfica pinta também o corte
      for (const [k, cor] of [['solid', it.cor], ['frame', [0.32, 0.33, 0.35]], ['leaf', [0.80, 0.70, 0.56]], ['veg', [0.45, 0.60, 0.33]]]) {
        const m = it[k];
        if (!m || !m.tri) continue;
        if (planta && k === 'leaf') continue;
        gl.uniform4f(P.u.uCor, cor[0], cor[1], cor[2], 1);
        gl.bindVertexArray(m.tri.vao);
        gl.drawArrays(gl.TRIANGLES, 0, m.tri.n);
      }
    }
    // fora do grupo em edição: translúcido, como o SketchUp esmaece o resto do modelo
    const esmaecidos = [...this.itens.values()].filter((it) => it.esmaecido && !it.oculto);
    if (esmaecidos.length) {
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); // a tela é pré-multiplicada: o alfa acompanha a cor
      for (const it of esmaecidos) { gl.uniform1f(P.u.uSel, 0); if (P.u.uDupla) gl.uniform1f(P.u.uDupla, 1); gl.uniform3fv(P.u.uPoche, this.poche); desenharItem(it, 0.55); }
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (this.analise && !planta) {
      const A = this.progA; gl.useProgram(A.p);
      gl.uniformMatrix4fv(A.u.uVP, false, VP); gl.uniform4fv(A.u.uPlano, pl.v);
      gl.bindVertexArray(this.analise.vao); gl.drawArrays(gl.TRIANGLES, 0, this.analise.n);
      gl.useProgram(P.p);
    }

    // arestas
    const L = this.progL;
    gl.useProgram(L.p);
    gl.uniformMatrix4fv(L.u.uVP, false, VP);
    gl.uniform4fv(L.u.uPlano, pl.v);
    gl.uniform1f(L.u.uFadeR, 0);
    gl.uniform1f(L.u.uLift, orto ? 0.0 : 0.00002);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const it of this.itens.values()) {
      if (it.oculto) continue;
      const c = it.sel ? [0.45, 0.66, 0.0, 1] : it.hover ? [0.45, 0.66, 0.0, 0.8] : it.esmaecido ? [0.12, 0.12, 0.13, 0.28] : this.estilo === 'linhas' ? [0.05, 0.05, 0.06, 1] : [0.10, 0.10, 0.11, orto ? 0.92 : 0.8]; // arestas mais definidas
      gl.uniform4f(L.u.uCor, ...c);
      for (const k of ['solid', 'frame', 'glass', 'leaf', 'veg']) {
        const m = it[k];
        if (!m || !m.ed || (planta && k === 'leaf')) continue;
        gl.bindVertexArray(m.ed.vao);
        gl.drawArrays(gl.LINES, 0, m.ed.n);
      }
    }
    // vidros por último (transparentes)
    gl.useProgram(P.p);
    gl.depthMask(false);
    for (const it of this.itens.values()) {
      if (it.oculto || !it.glass || !it.glass.tri) continue;
      gl.uniform1f(P.u.uSel, it.sel ? 1 : 0);
      gl.uniform4f(P.u.uCor, 0.52, 0.70, 0.80, this.estilo === 'linhas' ? 0.18 : 0.42); // vidro azulado
      gl.bindVertexArray(it.glass.tri.vao);
      gl.drawArrays(gl.TRIANGLES, 0, it.glass.tri.n);
    }
    gl.depthMask(true);

    // faces selecionadas / sob o cursor
    if (this.faces.length && !planta) {
      const F = this.progF; gl.useProgram(F.p);
      gl.uniformMatrix4fv(F.u.uVP, false, VP); gl.uniform4fv(F.u.uPlano, pl.v);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2);
      gl.bindVertexArray(this.vaoLinhas);
      for (const f of this.faces) {
        gl.uniform4f(F.u.uCor, ...f.cor); gl.uniform1f(F.u.uPont, f.pont ? 1 : 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufTemp); gl.bufferData(gl.ARRAY_BUFFER, f.pos, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, f.pos.length / 3);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.depthFunc(gl.LESS);
    }

    // planta: símbolos (giro das portas) e prévia das ferramentas
    gl.useProgram(L.p);
    gl.uniform4fv(L.u.uPlano, [0, 0, 1, 1e9]);
    if (planta && this.linhasFixas) {
      gl.disable(gl.DEPTH_TEST);
      gl.uniform4f(L.u.uCor, 0.15, 0.15, 0.16, 0.95);
      gl.bindVertexArray(this.linhasFixas.vao);
      gl.drawArrays(gl.LINES, 0, this.linhasFixas.n);
      gl.enable(gl.DEPTH_TEST);
    }
    this._temporarios(VP);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    this.precisa = false;
  }

  _grade(VP, planta) {
    const gl = this.gl;
    const L = this.progL;
    const c = planta ? [this.cam2.centro[0], this.cam2.centro[1]] : [this.cam.alvo[0], this.cam.alvo[1]];
    const raio = planta ? Math.max(this.W, this.H) * this.cam2.escala : Math.max(20, this.cam.dist * 2.2);
    const passo = raio > 300 ? 10 : raio > 60 ? 5 : 1;
    // a grade segue o eixo de trabalho (origem e ângulo)
    const u = this.ucs || { origin: [0, 0], angle: 0 };
    const an = (u.angle || 0) * Math.PI / 180, co = Math.cos(an), si = Math.sin(an), o = u.origin || [0, 0];
    const W2 = (x, y) => [o[0] + x * co - y * si, o[1] + x * si + y * co];
    const lc = [(c[0] - o[0]) * co + (c[1] - o[1]) * si, -(c[0] - o[0]) * si + (c[1] - o[1]) * co];
    const x0 = Math.floor((lc[0] - raio) / passo) * passo, x1 = Math.ceil((lc[0] + raio) / passo) * passo;
    const y0 = Math.floor((lc[1] - raio) / passo) * passo, y1 = Math.ceil((lc[1] + raio) / passo) * passo;
    const fina = [], forte = [];
    const z = this.nivelZ - 0.001;
    const seg = (arr, a, b) => { const p = W2(a[0], a[1]), q = W2(b[0], b[1]); arr.push(p[0], p[1], z, q[0], q[1], z); };
    for (let x = x0; x <= x1; x += passo) seg(Math.abs(x % (passo * 5)) < 1e-9 ? forte : fina, [x, y0], [x, y1]);
    for (let y = y0; y <= y1; y += passo) seg(Math.abs(y % (passo * 5)) < 1e-9 ? forte : fina, [x0, y], [x1, y]);
    gl.useProgram(L.p);
    gl.uniformMatrix4fv(L.u.uVP, false, VP);
    gl.uniform4fv(L.u.uPlano, [0, 0, 1, 1e9]);
    gl.uniform1f(L.u.uLift, 0);
    gl.uniform3f(L.u.uFade, c[0], c[1], 0);
    gl.uniform1f(L.u.uFadeR, raio);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const [arr, a] of [[fina, 0.07], [forte, 0.14]]) {
      if (!arr.length || !this.mostrarGrade) continue;
      gl.bindVertexArray(this.vaoLinhas);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufTemp);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.uniform4f(L.u.uCor, 0.1, 0.1, 0.12, a);
      gl.drawArrays(gl.LINES, 0, arr.length / 3);
    }
    // eixos
    gl.bindVertexArray(this.vaoLinhas);
    gl.enableVertexAttribArray(0);
    const ex = [], ey = [], ez = [];
    seg(ex, [lc[0] - raio, 0], [lc[0] + raio, 0]); seg(ey, [0, lc[1] - raio], [0, lc[1] + raio]);
    // eixo azul (Z) na origem, só no 3D: sobe do chão (como no SketchUp, tracejado para baixo fica de fora)
    ez.push(0, 0, this.sol?.zChao ?? 0, 0, 0, (this.sol?.zChao ?? 0) + Math.max(6, raio * 0.35));
    const eixos = [[ex, [0.85, 0.25, 0.2, 0.35]], [ey, [0.25, 0.55, 0.25, 0.35]]];
    if (this.modo === '3d') eixos.push([ez, [0.12, 0.35, 0.9, 0.45]]);
    for (const [arr, cor] of (this.mostrarOrigem === false ? [] : eixos)) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufTemp);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.uniform4f(L.u.uCor, ...cor);
      gl.drawArrays(gl.LINES, 0, 2);
    }
    gl.depthMask(true);
    gl.uniform1f(L.u.uFadeR, 0);
  }

  _temporarios(VP) {
    const gl = this.gl;
    const L = this.progL;
    const t = { linhas: [...(this.modo === 'planta' ? this.fixasPlanta : []), ...(this.modo !== 'planta' ? this.linhasFace : []), ...this.temp.linhas, ...this.destaque, ...(this.modo === 'corte' ? this.fixas3d : [])] };
    if (!t.linhas.length) return;
    gl.disable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(L.u.uVP, false, VP);
    gl.uniform1f(L.u.uFadeR, 0);
    gl.bindVertexArray(this.vaoLinhas);
    for (const g of t.linhas) {
      const arr = [];
      for (const [p, q] of g.segs) arr.push(p[0], p[1], p[2], q[0], q[1], q[2]);
      if (!arr.length) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufTemp);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.uniform4f(L.u.uCor, ...(g.cor || [0.1, 0.1, 0.1, 1]));
      gl.drawArrays(gl.LINES, 0, arr.length / 3);
    }
    gl.enable(gl.DEPTH_TEST);
  }

  // ---------- seleção por cor ----------
  escolher(x, y) {
    const gl = this.gl;
    const w = this.canvas.width, h = this.canvas.height;
    if (!this.pickFbo || this.pickFbo.w !== w || this.pickFbo.h !== h) {
      const fb = gl.createFramebuffer(), tex = gl.createTexture(), rb = gl.createRenderbuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      this.pickFbo = { fb, tex, rb, w, h };
    }
    const { VP } = this.matrizes();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pickFbo.fb);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = this.progP;
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.uVP, false, VP);
    gl.uniform4fv(P.u.uPlano, this.plano().v);
    gl.uniform1f(P.u.uOffset, 0);
    gl.disable(gl.BLEND);
    for (const it of this.itens.values()) {
      if (it.oculto) continue;
      gl.uniform4fv(P.u.uCor, it.pick);
      for (const k of ['solid', 'frame', 'glass', 'leaf', 'veg']) {
        const m = it[k];
        if (!m || !m.tri) continue;
        gl.bindVertexArray(m.tri.vao);
        gl.drawArrays(gl.TRIANGLES, 0, m.tri.n);
      }
    }
    // procura num raio de 3 px (linhas finas, cantos)
    const px = Math.round(x * this.dpr), py = Math.round(h - y * this.dpr);
    const r = 3, buf = new Uint8Array((2 * r + 1) * (2 * r + 1) * 4);
    gl.readPixels(Math.max(0, px - r), Math.max(0, py - r), 2 * r + 1, 2 * r + 1, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const centro = ((r * (2 * r + 1)) + r) * 4;
    const ler = (i) => (buf[i] << 16) | (buf[i + 1] << 8) | buf[i + 2];
    let k = ler(centro);
    if (!k) for (let i = 0; i < buf.length; i += 4) { if (ler(i)) { k = ler(i); break; } }
    this.precisa = true;
    if (!k) return null;
    for (const it of this.itens.values()) if (it.k === k) return it.id;
    return null;
  }
}
