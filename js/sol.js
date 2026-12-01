// Posição do sol (algoritmo da NOAA, precisão de ~0,1° entre 1950 e 2050)
// a partir da latitude, longitude, fuso, data e hora local. Ângulos em graus.

const RAD = Math.PI / 180;

export function diaDoAno(ano, mes, dia) {
  const bis = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
  const ac = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  return ac[mes - 1] + dia + (bis && mes > 2 ? 1 : 0);
}

// hora: decimal (13,5 = 13h30), tz: horas em relação ao UTC (Brasília = −3)
export function posicaoSol({ lat, lon, tz }, ano, mes, dia, hora) {
  const N = diaDoAno(ano, mes, dia);
  const g = ((2 * Math.PI) / 365) * (N - 1 + (hora - 12) / 24);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const tst = hora * 60 + eqt + 4 * lon - 60 * tz; // tempo solar verdadeiro (min)
  const H = (tst / 4 - 180) * RAD; // ângulo horário
  const phi = lat * RAD;
  const cz = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
  const alt = 90 - Math.acos(Math.max(-1, Math.min(1, cz))) / RAD;
  // azimute a partir do norte, sentido horário
  let az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / RAD + 180;
  az = ((az % 360) + 360) % 360;
  // nascer e pôr (altitude −0,833° pela refração)
  const ch = (Math.cos(90.833 * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  let nascer = null, por = null;
  const meio = 720 - 4 * lon - eqt + 60 * tz; // meio-dia solar (min, hora local)
  if (ch >= -1 && ch <= 1) {
    const ha = Math.acos(ch) / RAD;
    nascer = (meio - 4 * ha) / 60;
    por = (meio + 4 * ha) / 60;
  }
  return { alt, az, dec: dec / RAD, nascer, por, meioDia: meio / 60 };
}

// direção para o sol no sistema do projeto (x, y, z), girando pelo norte verdadeiro
export function direcaoSol(alt, az, northAngle = 0) {
  const t = northAngle * RAD;
  const N = [-Math.sin(t), Math.cos(t)], E = [Math.cos(t), Math.sin(t)];
  const h = Math.cos(alt * RAD), a = az * RAD;
  return [h * (E[0] * Math.sin(a) + N[0] * Math.cos(a)), h * (E[1] * Math.sin(a) + N[1] * Math.cos(a)), Math.sin(alt * RAD)];
}

export const horaTexto = (h) => {
  if (h == null) return '—';
  const t = Math.round(h * 60);
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

export const PONTOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
export const rumo = (az) => PONTOS[Math.round(az / 45) % 8];
