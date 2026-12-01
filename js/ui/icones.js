// ÍCONES DO BIMVOS STUDIO · no desenho das SF Symbols da Apple:
// grade de 24 × 24, área útil de 3 a 21, traço único de 1,5 com pontas e cantos redondos,
// formas geométricas simples, sem perspectiva desnecessária, e o mesmo peso visual em todos.
// O traço e as pontas vêm do invólucro (icone); aqui ficam só as formas. class="f" = preenchido.

export const ICONES = {
  // ---------- seleção e medição ----------
  selecionar: '<path d="M6.5 3.5 18 10.6l-5.1 1.3 2.9 6-2.2 1.1-2.9-6.1L6.5 16.7z"/>',
  medir: '<rect x="3" y="8" width="18" height="8" rx="1.6"/><path d="M7 8v3M10.5 8v2M14 8v3M17.5 8v2"/>',

  // ---------- modelagem ----------
  parede: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M3.5 9.8h17M3.5 14.2h17M9.5 5.5v4.3M15 5.5v4.3M12 9.8v4.4M7 14.2v4.3M17 14.2v4.3"/>',
  laje: '<path d="M3 12.5 8.5 8.5h12.5l-5.5 4z"/><path d="M3 12.5v3h12.5l5.5-4v-3M15.5 12.5v3"/>',
  pilar: '<rect x="8.5" y="5" width="7" height="14" rx="1"/><path d="M6.5 3.5h11M6.5 20.5h11"/>',
  viga: '<rect x="3.5" y="7.5" width="17" height="5.5" rx="1"/><path d="M6.5 13v7M17.5 13v7"/>',
  porta: '<path d="M4 20.5h16M6.5 20.5V4.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16"/><circle class="f" cx="14.6" cy="12.5" r="1"/>',
  janela: '<rect x="4.5" y="4.5" width="15" height="15" rx="1.8"/><path d="M12 4.5v15M4.5 12h15"/>',
  objeto: '<path d="M5.5 11.5V9a2.5 2.5 0 0 1 2.5-2.5h8A2.5 2.5 0 0 1 18.5 9v2.5"/><path d="M3.5 13.5a1.5 1.5 0 0 1 3 0V15h11v-1.5a1.5 1.5 0 0 1 3 0v4h-17z"/><path d="M5.5 17.5v2M18.5 17.5v2"/>',
  luminaria: '<path d="M12 3.5a5.5 5.5 0 0 0-3.3 9.9c.8.6 1.3 1.4 1.3 2.3v1.3h4v-1.3c0-.9.5-1.7 1.3-2.3A5.5 5.5 0 0 0 12 3.5z"/><path d="M10 20h4"/>',
  cobertura: '<path d="M2.5 15 8.5 7.5h7l6 7.5z"/><path d="M8.5 7.5 10.5 15M15.5 7.5 13.5 15M5 15v4.5h14V15"/>',
  escada: '<path d="M3.5 20.5h17v-16H16v4h-4v4H8v4H3.5z"/>',
  guarda: '<path d="M3.5 7h17M3.5 20h17M5.5 7v13M18.5 7v13M9.8 7v13M14.2 7v13"/>',
  cortina: '<rect x="4" y="3.5" width="16" height="17" rx="1.2"/><path d="M9.3 3.5v17M14.7 3.5v17M4 9.2h16M4 14.8h16"/>',
  claraboia: '<path d="M2.5 18 12 6l9.5 12"/><path d="M9.6 13.4 12 10.4l2.4 3-2.4 2.4z"/>',
  abertura: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.8"/><path d="M8.5 19.5v-9h7v9" stroke-dasharray="2 2"/>',
  definicoes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.6"/>',
  plataforma: '<path d="M2.5 17c2.2-3 4-4.6 5.6-3.6L10 14.5h6l1.6-1.2c1.5-1 2.7.4 3.9 2"/><path d="M7 14.5 10 11h6l3 3.5"/><path d="M2.5 20h19"/>',
  subdivisao: '<path d="M2.5 15c2.5-3.6 4.6-5 7-3s4.4-4.4 7.2-4.4c2 0 3.4 1.4 4.8 3"/><path d="M7.5 12.8 11 16.8l5-6" stroke-dasharray="1.6 1.6"/><path d="M2.5 20h19"/>',
  lote: '<path d="M4 6.5 18.5 4 20 17.5 6 20z" stroke-dasharray="3 1.5 .6 1.5"/><circle cx="4" cy="6.5" r="1.2" class="f"/><circle cx="18.5" cy="4" r="1.2" class="f"/><circle cx="20" cy="17.5" r="1.2" class="f"/><circle cx="6" cy="20" r="1.2" class="f"/>',
  terreno: '<path d="M2.5 16c2.5-3.8 4.6-5.5 7-3.2s4.4-4.8 7.2-4.8c2 0 3.4 1.6 4.8 3.2"/><path d="M2.5 20h19"/>',
  ambiente: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M8 10.5h8M8 13.8h5"/>',

  // ---------- desenho livre ----------
  chanfro: '<path d="M4 20V9l5-5h11v16z"/><path d="M2.8 7.8 7.8 2.8"/>',
  retFace: '<path d="M4 4.5h16v15H4z"/><path d="M8 9h7v6H8z" stroke-dasharray="2 1.4"/><path d="M17.5 12h3.5M19.5 10.5 21 12l-1.5 1.5"/>',
  forma: '<path d="M3.5 9.3 12 5.3l8.5 4v5.4L12 18.7l-8.5-4z"/><path d="M3.5 9.3 12 13.3l8.5-4M12 13.3v5.4"/>',
  empurrar: '<path d="M3.5 15.5 12 19.5l8.5-4L12 11.5z"/><path d="M12 13V3.5M8.8 6.7 12 3.5l3.2 3.2"/>',
  siga: '<path d="M5 20.5c0-7.5 4-12.5 10.5-12.5H20M17 5l3 3-3 3"/><rect x="3" y="17.5" width="4" height="4" rx=".8"/>',
  escala: '<rect x="3.5" y="10.5" width="10" height="10" rx="1.6"/><path d="M10.5 3.5h10v10" stroke-dasharray="2 2"/><path d="M13.5 10.5l6.5-6.5M16 4h4v4"/>',

  // ---------- ponto de vista ----------
  corte: '<path d="M12 4v16" stroke-dasharray="3 2.5"/><path d="M12 3.5h6M12 20.5h6M16 1.8l2.5 1.7-2.5 1.7M16 18.8l2.5 1.7-2.5 1.7"/>',
  elevacao: '<path d="M3.5 19h17"/><path d="M12 6.5l5.5 8.5h-11z"/>',
  vistainterna: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M14.5 12h-7M10.5 9 7.5 12l3 3"/>',
  detalhe: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3 20.5 20.5M10.5 7.8v5.4M7.8 10.5h5.4"/>',
  camera: '<path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.8l1.7-2.5h5L16.2 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/><circle cx="12" cy="12.8" r="3.3"/>',

  // ---------- documentação ----------
  cota: '<path d="M3.5 7v10M20.5 7v10M3.5 12h17M6.5 10 3.5 12l3 2M17.5 10l3 2-3 2"/>',
  cotanivel: '<path d="M3.5 17.5h17M8.5 12 12 17.5l3.5-5.5z"/><path d="M8 6.5h8"/>',
  cotaraio: '<circle cx="12" cy="12" r="8"/><path d="M12 12l5.2-5.2M14.2 6.8h3v3"/><circle class="f" cx="12" cy="12" r="1.1"/>',
  cotaangulo: '<path d="M4 19.5h16.5M4 19.5 14.5 6"/><path d="M11 19.5a7 7 0 0 0-2.2-5.1"/>',
  texto: '<path d="M5 7.5v-3h14v3M12 4.5v15M9 19.5h6"/>',
  etiqueta: '<path d="M3.5 12V4.5a1 1 0 0 1 1-1H12l8.5 8.5-8.5 8.5z"/><circle cx="8" cy="8" r="1.4"/>',

  // ---------- eixos e guias ----------
  eixos: '<path d="M5.5 18.5V4.5M5.5 18.5h14M5.5 18.5l8.5-8.5"/><path d="M3.5 6.5l2-2 2 2M17.5 16.5l2 2-2 2"/>',
  guia: '<path d="M4 20 20 4" stroke-dasharray="2.2 2.6"/><circle cx="7.2" cy="16.8" r="2.4"/>',
  grelha: '<circle cx="6.5" cy="5.5" r="2"/><circle cx="17.5" cy="5.5" r="2"/><path d="M6.5 7.5v13M17.5 7.5v13M3.5 14h17"/>',

  // ---------- paramétrico ----------
  nos: '<circle cx="5.5" cy="6.5" r="2.2"/><circle cx="5.5" cy="17.5" r="2.2"/><rect x="14" y="9" width="7" height="6" rx="1.6"/><path d="M7.7 6.5c3.5 0 3 4 6.3 4M7.7 17.5c3.5 0 3-4 6.3-4"/>',
  nurbs: '<path d="M3.5 18C6.5 5 12 5 13 12s5.5 8 7.5-5"/><circle class="f" cx="3.5" cy="18" r="1.3"/><circle class="f" cx="20.5" cy="7" r="1.3"/>',

  // ---------- edição ----------
  mover: '<path d="M12 3.5v17M3.5 12h17M9.5 6 12 3.5 14.5 6M9.5 18l2.5 2.5 2.5-2.5M6 9.5 3.5 12 6 14.5M18 9.5l2.5 2.5-2.5 2.5"/>',
  copiar: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  girar: '<path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7"/><path d="M17.5 2.8v3.8h-3.8"/>',
  espelhar: '<path d="M12 3.5v17" stroke-dasharray="2 2"/><path d="M9 7 4 17h5zM15 7l5 10h-5z"/>',
  paralela: '<path d="M4 7.5h16M4 16.5h16M12 9.8v4.4M10.3 12.6l1.7 1.6 1.7-1.6"/>',
  estender: '<path d="M3.5 12h10.5M20.5 5v14M11 8.8 14.2 12 11 15.2"/><path d="M15.5 12h2" stroke-dasharray="1 2"/>',
  aparar: '<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.6 8.4 20 17M8.6 15.6 20 7"/>',
  dividir: '<path d="M3.5 12h6M14.5 12h6M12 5.5v13"/><circle class="f" cx="9.5" cy="12" r="1.2"/><circle class="f" cx="14.5" cy="12" r="1.2"/>',
  apagar: '<path d="M4.5 6.5h15M9.5 6.5V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5M6.5 6.5l.8 12.1A1.5 1.5 0 0 0 8.8 20h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12.1M10 10.5v6M14 10.5v6"/>',

  // ---------- métodos geométricos (barra de informações) ----------
  m_ret: '<rect x="4.5" y="6.5" width="15" height="11" rx="1"/><circle class="f" cx="4.5" cy="6.5" r="1.4"/><circle class="f" cx="19.5" cy="17.5" r="1.4"/>',
  m_poli: '<path d="M4.5 18.5 6 6l8 3.5 5.5-3-1 12z"/>',
  m_vara: '<path d="M4 20 14.5 9.5"/><path d="M14.5 9.5l2-2"/><path d="M18 3v3.5M16.2 4.8h3.6M20 10v2.4M18.8 11.2h2.4M10.5 3.5V6M9.3 4.7h2.4"/>',
  m_cadeia: '<path d="M4 18 9 8l6 6 5-9"/><circle class="f" cx="4" cy="18" r="1.3"/><circle class="f" cx="9" cy="8" r="1.3"/><circle class="f" cx="15" cy="14" r="1.3"/><circle class="f" cx="20" cy="5" r="1.3"/>',
  m_retgir: '<path d="M4 14 13 5l7 7-9 9z"/><circle class="f" cx="4" cy="14" r="1.3"/><circle class="f" cx="13" cy="5" r="1.3"/>',
  m_reta: '<path d="M5 19 19 5"/><circle class="f" cx="5" cy="19" r="1.4"/><circle class="f" cx="19" cy="5" r="1.4"/>',
  m_arco: '<path d="M4 17a9 9 0 0 1 16 0"/><circle class="f" cx="4" cy="17" r="1.4"/><circle class="f" cx="20" cy="17" r="1.4"/>',
  m_circ: '<circle cx="12" cy="12" r="7.5"/><circle class="f" cx="12" cy="12" r="1.2"/>',
  m_l: '<path d="M5 20.5V4h6.5v9.5H20v7z"/>',
  m_u: '<path d="M4.5 20V4.5h15V20H14v-9.5h-4V20z"/>',
  m_vidro: '<rect x="5" y="4.5" width="14" height="15" rx="1"/><path d="M8.5 14 14 8.5M10 17.5l7-7"/>',
  m_barras: '<path d="M4 5h16M4 19h16M6.5 5v14M10 5v14M14 5v14M17.5 5v14"/>',

  // ---------- vistas (abas e Navegador) ----------
  v_planta: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.6"/><path d="M11 4.5V13H3.5M15 19.5v-5h5.5"/>',
  v_corte: '<path d="M4 20h16M6 20V9.5l6-5 6 5V20M6 13.5h12"/>',
  v_fachada: '<path d="M4 20h16M5.5 20V10l6.5-5 6.5 5v10"/><rect x="8.5" y="12" width="2.6" height="2.6" rx=".4"/><rect x="12.9" y="12" width="2.6" height="2.6" rx=".4"/>',
  v_3d: '<path d="M12 3.5 19.5 7.5v9L12 20.5 4.5 16.5v-9z"/><path d="M4.5 7.5 12 11.5l7.5-4M12 11.5v9"/>',
  folha: '<rect x="3.5" y="5.5" width="17" height="13" rx="1.6"/><path d="M14 18.5v-4h6.5"/>',
};

// o invólucro único: traço de 1,5, pontas e cantos redondos (como as SF Symbols)
export const icone = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONES[id] || ''}</g></svg>`;
