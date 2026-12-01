// LICENÇAS EDUCACIONAIS: aluno, professor e instituição (como o ArchiCAD Education e o Autodesk Education).
// Protótipo offline: a licença fica no navegador e o código é conferido por um dígito de controle.
// Quando houver servidor, `validarCodigo` passa a consultar a BIMVOS; o resto do fluxo não muda.
//
// Regras, iguais às dos programas de mercado:
//  - uso só para ensino e pesquisa, sem fins comerciais;
//  - todo arquivo criado ou salvo com licença educacional fica marcado (doc.project.educacional) e a marca
//    sai no carimbo das pranchas, no PDF e no cabeçalho do IFC, mesmo se depois for aberto numa licença comercial;
//  - aluno e professor: 1 ano, renovável; instituição: até 31/12 do ano, com número de assentos.

export const TIPOS_LICENCA = {
  aluno: { nome: 'Aluno', letra: 'A', meses: 12, desc: 'Estudante de arquitetura, engenharia, design ou curso técnico' },
  professor: { nome: 'Professor', letra: 'P', meses: 12, desc: 'Docente: cria turmas e distribui códigos de aluno' },
  instituicao: { nome: 'Instituição', letra: 'I', meses: 0, desc: 'Universidade, escola técnica ou laboratório, com assentos' },
};
export const CHAVE = 'bimvos.licenca';
const ALFA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I

function controle(txt) {
  let h = 7;
  for (const ch of txt) h = (h * 31 + ALFA.indexOf(ch) + 1) % 1021;
  return ALFA[h % 32] + ALFA[Math.floor(h / 32) % 32];
}
// EDU-A-XXXX-XXXX-CC (o tipo vai no código)
export function gerarCodigo(tipo, aleatorio = Math.random) {
  const t = TIPOS_LICENCA[tipo]?.letra || 'A';
  const bloco = () => Array.from({ length: 4 }, () => ALFA[Math.floor(aleatorio() * 32)]).join('');
  const corpo = `${t}${bloco()}${bloco()}`;
  return `EDU-${t}-${corpo.slice(1, 5)}-${corpo.slice(5, 9)}-${controle(corpo)}`;
}
export function validarCodigo(codigo) {
  const c = String(codigo || '').toUpperCase().replace(/\s/g, '');
  const m = c.match(/^EDU-([API])-([A-Z2-9]{4})-([A-Z2-9]{4})-([A-Z2-9]{2})$/);
  if (!m) return { ok: false, erro: 'Formato: EDU-A-XXXX-XXXX-XX' };
  if (controle(m[1] + m[2] + m[3]) !== m[4]) return { ok: false, erro: 'Código inválido (confira as letras)' };
  const tipo = Object.keys(TIPOS_LICENCA).find((k) => TIPOS_LICENCA[k].letra === m[1]);
  return { ok: true, tipo, codigo: c };
}

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; // data local, não UTC
const EMAIL_EDU = /@[^@\s]+\.(edu|edu\.br|br)$|\.(edu|ac|edu\.br)(\.[a-z]{2})?$/i;
export function ativarLicenca(dados, hoje = new Date()) {
  const v = validarCodigo(dados.codigo);
  if (!v.ok) return v;
  if (!dados.nome?.trim()) return { ok: false, erro: 'Informe o nome' };
  if (!dados.instituicao?.trim()) return { ok: false, erro: 'Informe a instituição de ensino' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(dados.email || '')) return { ok: false, erro: 'Informe um e-mail válido' };
  const t = TIPOS_LICENCA[v.tipo];
  const fim = t.meses ? new Date(hoje.getFullYear(), hoje.getMonth() + t.meses, hoje.getDate()) : new Date(hoje.getFullYear(), 11, 31);
  return {
    ok: true,
    licenca: { tipo: v.tipo, codigo: v.codigo, nome: dados.nome.trim(), email: dados.email.trim(), instituicao: dados.instituicao.trim(), curso: (dados.curso || '').trim(),
      assentos: v.tipo === 'instituicao' ? Math.max(1, parseInt(dados.assentos, 10) || 30) : null,
      inicio: iso(hoje), validade: iso(fim), emailInstitucional: EMAIL_EDU.test(dados.email || '') },
  };
}
export function estadoLicenca(lic, hoje = new Date()) {
  if (!lic) return { ativa: false, rotulo: 'Sem licença ativada', dias: 0 };
  const dias = Math.ceil((new Date(lic.validade + 'T23:59:59') - hoje) / 86400000);
  if (dias < 0) return { ativa: false, rotulo: `Vencida em ${br(lic.validade)} · renove com um novo código`, dias };
  return { ativa: true, rotulo: `${TIPOS_LICENCA[lic.tipo].nome} · válida até ${br(lic.validade)}${dias <= 30 ? ` (faltam ${dias} dias)` : ''}`, dias };
}
export const br = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');

export function lerLicenca() { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch { return null; } }
export function guardarLicenca(lic) { try { if (lic) localStorage.setItem(CHAVE, JSON.stringify(lic)); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ } }

// marca do arquivo: uma vez educacional, sempre educacional
export function marcaEducacional(lic) {
  return lic ? { tipo: lic.tipo, instituicao: lic.instituicao, desde: lic.inicio } : { tipo: 'prototipo', instituicao: '', desde: iso(new Date()) };
}
export const TEXTO_MARCA = 'LICENÇA EDUCACIONAL BIMVOS STUDIO · USO NÃO COMERCIAL';
