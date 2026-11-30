// Projeto de exemplo: casa térrea de 10 × 7,5 m com sala, cozinha, dois quartos e banheiro,
// laje de cobertura, um muro curvo no jardim e o mobiliário da biblioteca.

import { Modelo, novoDocumento } from './model.js';

export function casaExemplo() {
  const m = new Modelo(novoDocumento());
  m.operar('Exemplo', (d) => {
    d.name = 'Casa térrea (exemplo)';
    const ext = { type: 'ALV-19', level: 'N0' }, int = { type: 'ALV-14', level: 'N0' };
    const P = [[0, 0], [10, 0], [10, 7.5], [0, 7.5]];
    const w = P.map((a, i) => m.criarParede(d, a, P[(i + 1) % 4], ext));
    // divisões: corredor no meio, quartos ao norte, banheiro entre eles
    const c1 = m.criarParede(d, [5.6, 0], [5.6, 7.5], int);
    const c2 = m.criarParede(d, [5.6, 4.2], [10, 4.2], int);
    const c3 = m.criarParede(d, [7.9, 4.2], [7.9, 7.5], int);
    const c4 = m.criarParede(d, [0, 3.6], [3.2, 3.6], int);
    // portas
    m.criarAbertura(d, w[0], 'P-90', 1.6);            // entrada
    m.criarAbertura(d, c1, 'P-80', 5.4);              // sala → quartos
    m.criarAbertura(d, c1, 'P-80', 1.4, { flip: true });
    m.criarAbertura(d, c3, 'P-70', 0.8);
    m.criarAbertura(d, c2, 'P-80', 1.1, { flip: true });
    // janelas
    m.criarAbertura(d, w[0], 'J-200', 4.0);
    m.criarAbertura(d, w[0], 'J-120', 7.8);
    m.criarAbertura(d, w[1], 'J-120', 5.9);
    m.criarAbertura(d, w[2], 'J-120', 1.1);
    m.criarAbertura(d, w[2], 'J-60', 3.25);
    m.criarAbertura(d, w[2], 'J-120', 7.2);
    m.criarAbertura(d, w[3], 'PJ-240', 2.0);
    // piso e cobertura
    m.criarLaje(d, P, { type: 'PS-05', level: 'N0', offset: 0 });
    m.criarLaje(d, [[-0.4, -0.4], [10.4, -0.4], [10.4, 7.9], [-0.4, 7.9]], { type: 'LJ-12', level: 'N1', offset: 0 });
    // jardim: muro curvo baixo
    m.criarParede(d, [-1.5, 8.5], [-1.5, -1.0], { type: 'ALV-14', level: 'N0', bulge: -1.6, height: 1.2 });
    // varanda
    m.criarLaje(d, [[10, 1.0], [12.2, 1.0], [12.2, 6.5], [10, 6.5]], { type: 'PS-05', level: 'N0', offset: -0.05 });
    // mobiliário da biblioteca (encostado nas paredes)
    const ob = (t, p, rot) => m.criarObjeto(d, t, p, { level: 'N0', rot });
    ob('OB-CAMA-C', [2.4, 7.405], 180);
    ob('OB-SOFA3', [1.6, 3.53], 180);
    ob('OB-MESA6', [3.9, 1.2], 0);
    ob('OB-BANC', [9.905, 2.0], 90);
    ob('OB-FOG', [9.905, 3.3], 90);
    ob('OB-GEL', [9.905, 0.55], 90);
    ob('OB-MESA4', [7.4, 1.4], 0);
    ob('OB-BACIA', [6.3, 7.405], 180);
    ob('OB-LAV', [7.45, 4.27], 0);
    ob('OB-BOX', [7.83, 6.95], 90);
    ob('OB-CAMA-S', [8.95, 7.405], 180);
    void c4;
  });
  return m.doc;
}
