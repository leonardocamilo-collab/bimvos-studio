// BIBLIOTECA BIMVOS: objetos paramétricos de fábrica (como a biblioteca do ArchiCAD). Cada um é um .bvo:
// parâmetros com padrão e limites, peças por expressão, classe IFC, propriedades e serviços de orçamento.
// x centrado na largura, y = 0 no fundo (encostado na parede), z para cima.
const P = (k, nome, tipo, pad, min, max, extra = {}) => ({ k, nome, tipo, pad, ...(min != null ? { min } : {}), ...(max != null ? { max } : {}), ...extra });
const base = { autor: 'BIMVOS', versao_obj: '1.0', fonte: 'bimvos' };

export const BIBLIOTECA_BIMVOS = [
  { ...base, id: 'BV-MESA-JANTAR', nome: 'Mesa de jantar', categoria: 'Sala', ifc: 'IfcFurniture', tags: ['mesa', 'jantar', 'madeira'],
    descricao: 'Tampo e quatro pés; o recuo dos pés e o pé redondo são parâmetros. Lugares calculados pela largura.',
    params: [P('A', 'Largura', 'comp', 1.6, 0.6, 3.6), P('B', 'Profundidade', 'comp', 0.9, 0.6, 1.4), P('ZZYZX', 'Altura', 'comp', 0.76, 0.6, 1.1),
      P('tampo', 'Espessura do tampo', 'comp', 0.035, 0.015, 0.1), P('pe', 'Seção do pé', 'comp', 0.06, 0.03, 0.15), P('recuo', 'Recuo dos pés', 'comp', 0.06, 0, 0.4), P('redondo', 'Pé redondo', 'bool', 0)],
    derivadas: [{ k: 'lugares', v: '2 * floor(A / 0.6) + 2' }],
    pecas: [
      { t: 'caixa', a: ['-A/2', '0', 'ZZYZX - tampo'], b: ['A/2', 'B', 'ZZYZX'], parte: 'leaf' },
      { t: 'repetir', n: '4', var: 'i', pecas: [
        { t: 'se', cond: 'redondo', pecas: [{ t: 'cil', c: ['(i % 2 == 0 ? -1 : 1) * (A/2 - recuo - pe/2)', 'i < 2 ? recuo + pe/2 : B - recuo - pe/2'], r: 'pe/2', z0: '0', z1: 'ZZYZX - tampo', parte: 'leaf', n: 16 }],
          senao: [{ t: 'caixa', a: ['(i % 2 == 0 ? -1 : 1) * (A/2 - recuo - pe/2) - pe/2', '(i < 2 ? recuo + pe/2 : B - recuo - pe/2) - pe/2', '0'], b: ['(i % 2 == 0 ? -1 : 1) * (A/2 - recuo - pe/2) + pe/2', '(i < 2 ? recuo + pe/2 : B - recuo - pe/2) + pe/2', 'ZZYZX - tampo'], parte: 'leaf' }] }] }],
    propriedades: { Lugares: 'lugares' },
    orcamento: [{ servico: 'Mesa de jantar (fornecimento)', unidade: 'un', quantidade: '1', etapa: '13' }] },

  { ...base, id: 'BV-CADEIRA', nome: 'Cadeira', categoria: 'Sala', ifc: 'IfcFurniture', tags: ['cadeira', 'assento'],
    descricao: 'Assento, encosto e pés; braços opcionais.',
    params: [P('A', 'Largura', 'comp', 0.45, 0.38, 0.7), P('B', 'Profundidade', 'comp', 0.5, 0.4, 0.7), P('ZZYZX', 'Altura do encosto', 'comp', 0.85, 0.6, 1.2),
      P('hs', 'Altura do assento', 'comp', 0.45, 0.35, 0.7), P('bracos', 'Braços', 'bool', 0)],
    pecas: [
      { t: 'caixa', a: ['-A/2', '0', 'hs - 0.04'], b: ['A/2', 'B', 'hs'], parte: 'solid' },
      { t: 'caixa', a: ['-A/2', '0', 'hs'], b: ['A/2', '0.03', 'ZZYZX'], parte: 'solid' },
      { t: 'repetir', n: '4', var: 'i', pecas: [{ t: 'cil', c: ['(i % 2 == 0 ? -1 : 1) * (A/2 - 0.025)', 'i < 2 ? 0.025 : B - 0.025'], r: '0.015', z0: '0', z1: 'hs - 0.04', parte: 'frame', n: 10 }] },
      { t: 'se', cond: 'bracos', pecas: [{ t: 'caixa', a: ['-A/2', '0.03', 'hs + 0.2'], b: ['-A/2 + 0.04', 'B - 0.05', 'hs + 0.23'], parte: 'frame' }, { t: 'caixa', a: ['A/2 - 0.04', '0.03', 'hs + 0.2'], b: ['A/2', 'B - 0.05', 'hs + 0.23'], parte: 'frame' }] }],
    orcamento: [{ servico: 'Cadeira (fornecimento)', unidade: 'un', quantidade: '1', etapa: '13' }] },

  { ...base, id: 'BV-ESTANTE', nome: 'Estante', categoria: 'Sala', ifc: 'IfcFurniture', tags: ['estante', 'prateleira', 'livros', 'marcenaria'],
    descricao: 'Laterais, base, topo e prateleiras igualmente espaçadas; divisórias verticais opcionais.',
    params: [P('A', 'Largura', 'comp', 1.2, 0.4, 4), P('B', 'Profundidade', 'comp', 0.35, 0.2, 0.7), P('ZZYZX', 'Altura', 'comp', 2.0, 0.5, 3),
      P('n', 'Prateleiras', 'int', 4, 0, 12), P('div', 'Divisórias', 'int', 1, 0, 8), P('esp', 'Espessura do MDF', 'comp', 0.018, 0.012, 0.04)],
    derivadas: [{ k: 'vao', v: '(ZZYZX - 2 * esp) / (n + 1)' }],
    pecas: [
      { t: 'caixa', a: ['-A/2', '0', '0'], b: ['-A/2 + esp', 'B', 'ZZYZX'], parte: 'leaf' }, { t: 'caixa', a: ['A/2 - esp', '0', '0'], b: ['A/2', 'B', 'ZZYZX'], parte: 'leaf' },
      { t: 'caixa', a: ['-A/2 + esp', '0', '0'], b: ['A/2 - esp', 'B', 'esp'], parte: 'leaf' }, { t: 'caixa', a: ['-A/2 + esp', '0', 'ZZYZX - esp'], b: ['A/2 - esp', 'B', 'ZZYZX'], parte: 'leaf' },
      { t: 'repetir', n: 'n', var: 'i', pecas: [{ t: 'caixa', a: ['-A/2 + esp', '0', 'esp + (i + 1) * vao - esp/2'], b: ['A/2 - esp', 'B - 0.01', 'esp + (i + 1) * vao + esp/2'], parte: 'leaf' }] },
      { t: 'repetir', n: 'div', var: 'j', pecas: [{ t: 'caixa', a: ['-A/2 + (j + 1) * A / (div + 1) - esp/2', '0', 'esp'], b: ['-A/2 + (j + 1) * A / (div + 1) + esp/2', 'B - 0.01', 'ZZYZX - esp'], parte: 'leaf' }] }],
    propriedades: { 'Área de MDF (m²)': '2 * B * ZZYZX + (n + 2) * A * B + div * B * ZZYZX' },
    orcamento: [{ servico: 'Estante em MDF (marcenaria)', unidade: 'm²', quantidade: '2 * B * ZZYZX + (n + 2) * A * B + div * B * ZZYZX', etapa: '13' }] },

  { ...base, id: 'BV-BANCADA-CUBA', nome: 'Bancada com cuba', categoria: 'Banheiro', ifc: 'IfcSanitaryTerminal', tags: ['bancada', 'cuba', 'lavatório', 'granito', 'cozinha'],
    descricao: 'Tampo de pedra com saia, cuba de embutir (uma ou duas) e torneira. Entra no orçamento por metro e por unidade.',
    params: [P('A', 'Largura', 'comp', 1.2, 0.5, 4), P('B', 'Profundidade', 'comp', 0.55, 0.4, 0.7), P('ZZYZX', 'Altura', 'comp', 0.9, 0.7, 1.0),
      P('cubas', 'Cubas', 'int', 1, 1, 2), P('lc', 'Largura da cuba', 'comp', 0.4, 0.3, 0.6), P('saia', 'Altura da saia', 'comp', 0.1, 0, 0.3)],
    pecas: [
      { t: 'caixa', a: ['-A/2', '0', 'ZZYZX - 0.03'], b: ['A/2', 'B', 'ZZYZX'], parte: 'solid' },
      { t: 'se', cond: 'saia > 0', pecas: [{ t: 'caixa', a: ['-A/2', 'B - 0.02', 'ZZYZX - saia'], b: ['A/2', 'B', 'ZZYZX - 0.03'], parte: 'solid' }] },
      { t: 'repetir', n: 'cubas', var: 'i', pecas: [
        { t: 'cil', c: ['cubas == 1 ? 0 : (i == 0 ? -A/4 : A/4)', 'B/2 + 0.02'], rx: 'lc/2', ry: 'min(lc/2, B/2 - 0.06)', z0: 'ZZYZX - 0.18', z1: 'ZZYZX + 0.002', parte: 'glass', n: 24 },
        { t: 'cil', c: ['cubas == 1 ? 0 : (i == 0 ? -A/4 : A/4)', '0.06'], r: '0.018', z0: 'ZZYZX', z1: 'ZZYZX + 0.25', parte: 'frame', n: 10 }] }],
    orcamento: [{ servico: 'Bancada em granito com saia', unidade: 'm', quantidade: 'A', etapa: '12' }, { servico: 'Cuba de embutir', unidade: 'un', quantidade: 'cubas', etapa: '12' }, { servico: 'Torneira de mesa', unidade: 'un', quantidade: 'cubas', etapa: '12' }] },

  { ...base, id: 'BV-GUARDA-ROUPA', nome: 'Guarda-roupa modular', categoria: 'Dormitório', ifc: 'IfcFurniture', tags: ['armário', 'guarda-roupa', 'marcenaria'],
    descricao: 'Módulos de portas com gaveteiro opcional no meio; puxadores em perfil.',
    params: [P('A', 'Largura', 'comp', 2.4, 0.6, 5), P('B', 'Profundidade', 'comp', 0.6, 0.45, 0.7), P('ZZYZX', 'Altura', 'comp', 2.5, 1.8, 2.8),
      P('mod', 'Módulos (portas)', 'int', 4, 1, 10), P('gav', 'Gaveteiro', 'bool', 1)],
    pecas: [
      { t: 'caixa', a: ['-A/2', '0', '0.08'], b: ['A/2', 'B - 0.02', 'ZZYZX'], parte: 'leaf' },
      { t: 'caixa', a: ['-A/2 + 0.03', '0.03', '0'], b: ['A/2 - 0.03', 'B - 0.05', '0.08'], parte: 'frame' },
      { t: 'repetir', n: 'mod', var: 'i', pecas: [
        { t: 'caixa', a: ['-A/2 + i * A/mod + 0.002', 'B - 0.02', '0.09'], b: ['-A/2 + (i + 1) * A/mod - 0.002', 'B', 'ZZYZX - 0.01'], parte: 'leaf' },
        { t: 'caixa', a: ['-A/2 + (i + 0.5) * A/mod + (i % 2 == 0 ? 1 : -1) * (A/mod/2 - 0.04) - 0.006', 'B', '0.9'], b: ['-A/2 + (i + 0.5) * A/mod + (i % 2 == 0 ? 1 : -1) * (A/mod/2 - 0.04) + 0.006', 'B + 0.02', '1.3'], parte: 'frame' }] },
      { t: 'se', cond: 'gav && mod >= 3', pecas: [{ t: 'repetir', n: '3', var: 'g', pecas: [{ t: 'caixa', a: ['-A/mod/2 + 0.01', 'B', '0.12 + g * 0.22'], b: ['A/mod/2 - 0.01', 'B + 0.005', '0.32 + g * 0.22'], parte: 'leaf' }] }] }],
    orcamento: [{ servico: 'Guarda-roupa em MDF (marcenaria, frente)', unidade: 'm²', quantidade: 'A * ZZYZX', etapa: '13' }] },

  { ...base, id: 'BV-PENDENTE', nome: 'Luminária pendente', categoria: 'Iluminação', ifc: 'IfcLightFixture', tags: ['luminária', 'pendente', 'iluminação'],
    descricao: 'Cúpula cilíndrica presa pelo cabo ao teto; o ponto de inserção é o chão, a cúpula fica à altura pedida.',
    params: [P('A', 'Diâmetro da cúpula', 'comp', 0.35, 0.12, 1.2), P('ZZYZX', 'Altura do teto', 'comp', 2.7, 2.2, 6), P('hc', 'Altura da cúpula (do piso)', 'comp', 1.7, 0.6, 5), P('alt', 'Altura da cúpula', 'comp', 0.22, 0.05, 0.6)],
    derivadas: [{ k: 'B', v: 'A' }],
    pecas: [
      { t: 'cil', c: ['0', 'A/2'], r: 'A/2', z0: 'hc', z1: 'hc + alt', parte: 'frame', n: 28 },
      { t: 'cil', c: ['0', 'A/2'], r: 'A/2 - 0.01', z0: 'hc - 0.005', z1: 'hc', parte: 'glass', n: 28 },
      { t: 'cil', c: ['0', 'A/2'], r: '0.004', z0: 'hc + alt', z1: 'ZZYZX', parte: 'frame', n: 6 },
      { t: 'cil', c: ['0', 'A/2'], r: '0.05', z0: 'ZZYZX - 0.02', z1: 'ZZYZX', parte: 'frame', n: 16 }],
    orcamento: [{ servico: 'Luminária pendente (fornecimento e instalação)', unidade: 'un', quantidade: '1', etapa: '14' }, { servico: 'Ponto de luz', unidade: 'un', quantidade: '1', etapa: '11' }] },

  { ...base, id: 'BV-VASO', nome: 'Vaso com planta', categoria: 'Paisagismo', ifc: 'IfcFurniture', tags: ['vaso', 'planta', 'paisagismo', 'decoração'],
    descricao: 'Vaso cilíndrico com a copa em camadas. A altura total cresce com a idade da planta.',
    params: [P('A', 'Diâmetro do vaso', 'comp', 0.45, 0.15, 1.5), P('hv', 'Altura do vaso', 'comp', 0.45, 0.1, 1.2), P('ZZYZX', 'Altura total', 'comp', 1.4, 0.3, 4), P('copa', 'Diâmetro da copa', 'comp', 0.8, 0.2, 3)],
    derivadas: [{ k: 'B', v: 'max(A, copa)' }],
    pecas: [
      { t: 'cil', c: ['0', 'B/2'], r: 'A/2', z0: '0', z1: 'hv', parte: 'solid', n: 24 },
      { t: 'cil', c: ['0', 'B/2'], r: '0.025', z0: 'hv', z1: 'hv + (ZZYZX - hv) * 0.45', parte: 'leaf', n: 8 },
      { t: 'repetir', n: '4', var: 'i', pecas: [{ t: 'cil', c: ['0', 'B/2'], r: 'copa/2 * (1 - abs(i - 1.5) / 3)', z0: 'hv + (ZZYZX - hv) * (0.4 + i * 0.15)', z1: 'hv + (ZZYZX - hv) * (0.55 + i * 0.15)', parte: 'veg', n: 16 }] }],
    orcamento: [{ servico: 'Vaso com planta (fornecimento e plantio)', unidade: 'un', quantidade: '1', etapa: '15' }] },

  { ...base, id: 'BV-ESCRIVANINHA', nome: 'Escrivaninha com gaveteiro', categoria: 'Escritório', ifc: 'IfcFurniture', tags: ['mesa', 'escritório', 'home office', 'gaveteiro'],
    descricao: 'Tampo, painel lateral e gaveteiro do lado escolhido.',
    params: [P('A', 'Largura', 'comp', 1.2, 0.8, 2.4), P('B', 'Profundidade', 'comp', 0.6, 0.45, 0.9), P('ZZYZX', 'Altura', 'comp', 0.75, 0.65, 1.1),
      P('gav', 'Gavetas', 'int', 3, 0, 5), P('direita', 'Gaveteiro à direita', 'bool', 1)],
    derivadas: [{ k: 's', v: 'direita ? 1 : -1' }],
    pecas: [
      { t: 'caixa', a: ['-A/2', '0', 'ZZYZX - 0.025'], b: ['A/2', 'B', 'ZZYZX'], parte: 'leaf' },
      { t: 'caixa', a: ['-s * A/2 - (s > 0 ? 0 : 0) + (s > 0 ? 0 : -0.025)', '0', '0'], b: ['-s * A/2 + (s > 0 ? 0.025 : 0)', 'B', 'ZZYZX - 0.025'], parte: 'leaf' },
      { t: 'se', cond: 'gav > 0', pecas: [
        { t: 'caixa', a: ['s > 0 ? A/2 - 0.42 : -A/2', '0', '0'], b: ['s > 0 ? A/2 : -A/2 + 0.42', 'B', 'ZZYZX - 0.025'], parte: 'leaf' },
        { t: 'repetir', n: 'gav', var: 'g', pecas: [{ t: 'caixa', a: ['s > 0 ? A/2 - 0.41 : -A/2 + 0.01', 'B', '0.02 + g * (ZZYZX - 0.06) / gav'], b: ['s > 0 ? A/2 - 0.01 : -A/2 + 0.41', 'B + 0.005', '0.02 + (g + 1) * (ZZYZX - 0.06) / gav - 0.004'], parte: 'leaf' }] }] }],
    orcamento: [{ servico: 'Escrivaninha (marcenaria)', unidade: 'un', quantidade: '1', etapa: '13' }] },

  { ...base, id: 'BV-BANCO-RIPAS', nome: 'Banco de ripas', categoria: 'Paisagismo', ifc: 'IfcFurniture', tags: ['banco', 'jardim', 'ripas', 'madeira', 'externo'],
    descricao: 'Assento de ripas com apoios de concreto; o número de ripas sai da profundidade.',
    params: [P('A', 'Comprimento', 'comp', 1.8, 0.6, 6), P('B', 'Profundidade', 'comp', 0.45, 0.3, 0.8), P('ZZYZX', 'Altura', 'comp', 0.45, 0.3, 0.6), P('ripa', 'Largura da ripa', 'comp', 0.07, 0.03, 0.15), P('folga', 'Folga entre ripas', 'comp', 0.01, 0.003, 0.05)],
    derivadas: [{ k: 'nr', v: 'floor((B + folga) / (ripa + folga))' }],
    pecas: [
      { t: 'repetir', n: 'nr', var: 'i', pecas: [{ t: 'caixa', a: ['-A/2', 'i * (ripa + folga)', 'ZZYZX - 0.035'], b: ['A/2', 'i * (ripa + folga) + ripa', 'ZZYZX'], parte: 'leaf' }] },
      { t: 'caixa', a: ['-A/2 + 0.12', '0.03', '0'], b: ['-A/2 + 0.24', 'B - 0.03', 'ZZYZX - 0.035'], parte: 'solid' },
      { t: 'caixa', a: ['A/2 - 0.24', '0.03', '0'], b: ['A/2 - 0.12', 'B - 0.03', 'ZZYZX - 0.035'], parte: 'solid' }],
    propriedades: { Ripas: 'nr' },
    orcamento: [{ servico: 'Banco de madeira com apoio de concreto', unidade: 'm', quantidade: 'A', etapa: '15' }] },

  { ...base, id: 'BV-PAINEL-RIPADO', nome: 'Painel ripado', categoria: 'Revestimentos', ifc: 'IfcCovering', tags: ['painel', 'ripado', 'muxarabi', 'madeira', 'revestimento'],
    descricao: 'Ripas verticais sobre a parede; o número de ripas sai da largura, da ripa e do espaço entre elas.',
    params: [P('A', 'Largura', 'comp', 2.0, 0.3, 10), P('ZZYZX', 'Altura', 'comp', 2.6, 0.3, 6), P('ripa', 'Largura da ripa', 'comp', 0.04, 0.015, 0.2), P('vao', 'Espaço entre ripas', 'comp', 0.02, 0.005, 0.2), P('prof', 'Espessura da ripa', 'comp', 0.03, 0.01, 0.1), P('fundo', 'Painel de fundo', 'bool', 1)],
    derivadas: [{ k: 'n', v: 'floor((A + vao) / (ripa + vao))' }, { k: 'B', v: 'prof + (fundo ? 0.015 : 0)' }, { k: 'x0', v: '-(n * ripa + (n - 1) * vao) / 2' }],
    pecas: [
      { t: 'se', cond: 'fundo', pecas: [{ t: 'caixa', a: ['-A/2', '0', '0'], b: ['A/2', '0.015', 'ZZYZX'], parte: 'solid' }] },
      { t: 'repetir', n: 'n', var: 'i', pecas: [{ t: 'caixa', a: ['x0 + i * (ripa + vao)', 'B - prof', '0'], b: ['x0 + i * (ripa + vao) + ripa', 'B', 'ZZYZX'], parte: 'leaf' }] }],
    propriedades: { Ripas: 'n', 'Metros de ripa': 'n * ZZYZX' },
    orcamento: [{ servico: 'Painel ripado de madeira', unidade: 'm²', quantidade: 'A * ZZYZX', etapa: '13' }] },

  { ...base, id: 'BV-SOFA', nome: 'Sofá', categoria: 'Sala', ifc: 'IfcFurniture', tags: ['sofá', 'estar', 'assento'],
    descricao: 'Base, almofadas de assento (uma por lugar), encosto e braços.',
    params: [P('lugares', 'Lugares', 'int', 3, 1, 6), P('B', 'Profundidade', 'comp', 0.9, 0.7, 1.2), P('ZZYZX', 'Altura', 'comp', 0.8, 0.6, 1.0), P('braco', 'Largura do braço', 'comp', 0.16, 0, 0.3)],
    derivadas: [{ k: 'A', v: 'lugares * 0.62 + 2 * braco' }, { k: 'la', v: '(A - 2 * braco) / lugares' }],
    pecas: [
      { t: 'caixa', a: ['-A/2', '0', '0.12'], b: ['A/2', 'B', '0.42'], parte: 'solid' },
      { t: 'repetir', n: 'lugares', var: 'i', pecas: [{ t: 'caixa', a: ['-A/2 + braco + i * la + 0.005', '0.24', '0.42'], b: ['-A/2 + braco + (i + 1) * la - 0.005', 'B - 0.02', '0.5'], parte: 'solid' }] },
      { t: 'caixa', a: ['-A/2', '0', '0.42'], b: ['A/2', '0.22', 'ZZYZX'], parte: 'solid' },
      { t: 'se', cond: 'braco > 0', pecas: [{ t: 'caixa', a: ['-A/2', '0', '0.42'], b: ['-A/2 + braco', 'B', '0.64'], parte: 'solid' }, { t: 'caixa', a: ['A/2 - braco', '0', '0.42'], b: ['A/2', 'B', '0.64'], parte: 'solid' }] },
      { t: 'repetir', n: '4', var: 'i', pecas: [{ t: 'caixa', a: ['(i % 2 == 0 ? -1 : 1) * (A/2 - 0.08) - 0.025', 'i < 2 ? 0.05 : B - 0.1', '0'], b: ['(i % 2 == 0 ? -1 : 1) * (A/2 - 0.08) + 0.025', 'i < 2 ? 0.1 : B - 0.05', '0.12'], parte: 'frame' }] }],
    orcamento: [{ servico: 'Sofá (fornecimento)', unidade: 'un', quantidade: '1', etapa: '13' }] },

  { ...base, id: 'BV-BOX-VIDRO', nome: 'Box de vidro', categoria: 'Banheiro', ifc: 'IfcBuildingElementProxy', tags: ['box', 'vidro', 'banheiro', 'chuveiro'],
    descricao: 'Vidro fixo e porta de correr sobre o trilho; em L opcional.',
    params: [P('A', 'Largura', 'comp', 1.2, 0.6, 2.4), P('B', 'Profundidade (em L)', 'comp', 0.9, 0.6, 1.6), P('ZZYZX', 'Altura', 'comp', 1.9, 1.6, 2.6), P('emL', 'Em L (lateral)', 'bool', 0)],
    pecas: [
      { t: 'caixa', a: ['-A/2', 'B - 0.03', '0'], b: ['A/2', 'B', '0.015'], parte: 'frame' },
      { t: 'caixa', a: ['-A/2', 'B - 0.03', 'ZZYZX - 0.03'], b: ['A/2', 'B', 'ZZYZX'], parte: 'frame' },
      { t: 'caixa', a: ['-A/2', 'B - 0.022', '0.015'], b: ['0.02', 'B - 0.014', 'ZZYZX - 0.03'], parte: 'glass' },
      { t: 'caixa', a: ['-0.02', 'B - 0.012', '0.015'], b: ['A/2', 'B - 0.004', 'ZZYZX - 0.03'], parte: 'glass' },
      { t: 'se', cond: 'emL', pecas: [{ t: 'caixa', a: ['A/2 - 0.008', '0', '0.015'], b: ['A/2', 'B - 0.03', 'ZZYZX - 0.03'], parte: 'glass' }] }],
    orcamento: [{ servico: 'Box de vidro temperado 8 mm', unidade: 'm²', quantidade: '(A + (emL ? B : 0)) * ZZYZX', etapa: '12' }] },
];
