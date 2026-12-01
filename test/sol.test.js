import { posicaoSol, direcaoSol, diaDoAno, horaTexto, rumo } from '../js/sol.js';
let falhas = 0;
const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHOU ') + m); if (!c) falhas++; };
const perto = (a, b, t) => Math.abs(a - b) < t;
const LDA = { lat: -23.3045, lon: -51.1696, tz: -3 };
ok(diaDoAno(2026, 1, 1) === 1 && diaDoAno(2024, 3, 1) === 61 && diaDoAno(2026, 12, 31) === 365, 'dia do ano (com ano bissexto)');
// ao meio-dia solar, altura = 90 − |lat − declinação|
for (const [m, d, dec] of [[12, 21, -23.44], [6, 21, 23.44], [3, 20, 0]]) {
  const s0 = posicaoSol(LDA, 2026, m, d, 12), s = posicaoSol(LDA, 2026, m, d, s0.meioDia);
  const esperado = 90 - Math.abs(LDA.lat - dec);
  ok(perto(s.alt, esperado, 0.6), `Londrina ${d}/${m}: altura ao meio-dia ${s.alt.toFixed(2)}° (≈ ${esperado.toFixed(2)}°)`);
}
const inv = posicaoSol(LDA, 2026, 6, 21, 12.4);
ok(inv.az < 10 || inv.az > 350, 'no inverno, ao meio-dia, o sol está ao norte (hemisfério sul)');
ok(inv.nascer > 6.8 && inv.nascer < 7.3 && inv.por > 17.5 && inv.por < 18, `inverno: nasce ${horaTexto(inv.nascer)} e põe ${horaTexto(inv.por)} (dia curto)`);
const ver = posicaoSol(LDA, 2026, 12, 21, 12);
ok(ver.por - ver.nascer > 13, `verão: ${(ver.por - ver.nascer).toFixed(1)} h de sol`);
// referência NOAA: São Paulo, 21/6, 9h → altura ≈ 24,5°, azimute ≈ 47,5° (NE)
const sp = posicaoSol({ lat: -23.55, lon: -46.63, tz: -3 }, 2026, 6, 21, 9);
ok(perto(sp.alt, 24.5, 0.5) && perto(sp.az, 47.5, 1) && rumo(sp.az) === 'NE', `São Paulo 21/6 9h: ${sp.alt.toFixed(1)}°, ${sp.az.toFixed(1)}° ${rumo(sp.az)}`);
ok(posicaoSol(LDA, 2026, 6, 21, 2).alt < 0, 'de madrugada o sol está abaixo do horizonte');
// direção no projeto: sol ao norte com o norte para cima → +y; norte girado 90° (para −x) → −x
const d0 = direcaoSol(30, 0, 0), d1 = direcaoSol(30, 0, 90), d2 = direcaoSol(30, 90, 0);
ok(perto(d0[1], Math.cos(30 * Math.PI / 180), 1e-9) && perto(d0[0], 0, 1e-9) && perto(d1[0], -Math.cos(30 * Math.PI / 180), 1e-9) && d2[0] > 0.8, 'direção do sol segue o norte verdadeiro do projeto');
ok(perto(Math.hypot(...d0), 1, 1e-9), 'direção unitária');
console.log(falhas ? `${falhas} FALHA(S)` : 'TODOS PASSARAM');
process.exit(falhas ? 1 : 0);
