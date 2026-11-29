export type KpiTone = 'neutral' | 'accent' | 'green' | 'warning';

export type KpiItem = {
  label: string;
  value: string;
  hint?: string;
  tone?: KpiTone;
};

export type BarDatum = {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  formattedValue: string;
  secondaryLabel?: string;
  color: string;
  sharePercent: number;
};

export type SegmentDatum = {
  id: string;
  label: string;
  value: number;
  formattedValue: string;
  secondaryFormatted?: string;
  sharePercent: number;
  color: string;
};

export type StackedSegment = {
  key: string;
  label: string;
  value: number;
  color: string;
};

export type StackedCategoryDatum = {
  id: string;
  label: string;
  total: number;
  totalLabel: string;
  segments: StackedSegment[];
  badge?: string;
  badgeTone?: 'green' | 'warning' | 'danger' | 'neutral';
};

export type RoomChip = {
  id: string;
  category: string;
  status: string;
  statusLabel: string;
  color: string;
  bg: string;
  dailyRate: string;
  capacity: number;
  amenities: string[];
};

export type RoomFloorGroup = {
  floor: string;
  rooms: RoomChip[];
};

export type GaugeData = {
  percent: number;
  remainingPercent: number;
  days: number;
  startDate: string;
  endDate: string;
  label: string;
};

export type BarsSection = {
  kind: 'bars';
  title: string;
  subtitle: string;
  items: BarDatum[];
  alternate?: {
    primaryLabel: string;
    secondaryLabel: string;
    items: BarDatum[];
  };
};

export type DonutSection = {
  kind: 'donut';
  title: string;
  subtitle: string;
  totalLabel: string;
  totalValue: string;
  segments: SegmentDatum[];
};

export type StackedSection = {
  kind: 'stacked';
  title: string;
  subtitle: string;
  items: StackedCategoryDatum[];
  legend: { key: string; label: string; color: string }[];
};

export type RoomMapSection = {
  kind: 'room-map';
  title: string;
  subtitle: string;
  floors: RoomFloorGroup[];
  legend: { key: string; label: string; color: string; bg: string }[];
};

export type GaugeSection = {
  kind: 'gauge';
  title: string;
  subtitle: string;
  gauge: GaugeData;
};

export type VisualSection =
  | BarsSection
  | DonutSection
  | StackedSection
  | RoomMapSection
  | GaugeSection;

export type ResultInsightsModel = {
  title: string;
  subtitle: string;
  kpis: KpiItem[];
  visuals: VisualSection[];
};

type RawRecord = Record<string, unknown>;

const PALETTE = ['#a3486b', '#482936', '#3e684e', '#9a6a1d', '#4b6489', '#b5758e'];

const LABELS: Record<string, string> = {
  PADRAO: 'Padrão',
  PREMIUM: 'Premium',
  PRESIDENCIAL: 'Presidencial',
  FRIGOBAR: 'Frigobar',
  RESTAURANTE: 'Restaurante',
  PISCINA: 'Piscina',
  LOUNGE: 'Lounge',
  DISPONIVEL: 'Disponível',
  OCUPADO: 'Ocupado',
  LIMPEZA: 'Em limpeza',
  MANUTENCAO: 'Em manutenção',
  RESERVADO: 'Reservado',
  'EM ANDAMENTO': 'Em andamento',
  FINALIZADO: 'Finalizado',
  CANCELADO: 'Cancelado',
  PIX: 'Pix',
  CREDITO: 'Crédito',
  DEBITO: 'Débito',
  DINHEIRO: 'Dinheiro',
  NORMAL: 'Normal',
  ADIANTAMENTO: 'Adiantamento',
  BONIFICACAO: 'Bonificação',
};

const ROOM_STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
  DISPONIVEL: { label: 'Disponível', color: '#3e684e', bg: '#edf3ec' },
  OCUPADO: { label: 'Ocupado', color: '#a3486b', bg: '#f7e8ee' },
  LIMPEZA: { label: 'Em limpeza', color: '#805818', bg: '#faf0d9' },
  MANUTENCAO: { label: 'Em manutenção', color: '#4b6489', bg: '#edf1f8' },
};

const RESERVATION_STATUS_COLOR: Record<string, string> = {
  'EM ANDAMENTO': '#3e684e',
  RESERVADO: '#4b6489',
  FINALIZADO: '#7f7278',
  CANCELADO: '#9b5549',
};

const ORIGIN_COLOR: Record<string, string> = {
  FRIGOBAR: '#a3486b',
  RESTAURANTE: '#482936',
  PISCINA: '#3e684e',
  LOUNGE: '#9a6a1d',
};

const PAYMENT_FORMA_COLOR: Record<string, string> = {
  PIX: '#3e684e',
  CREDITO: '#a3486b',
  DEBITO: '#4b6489',
  DINHEIRO: '#9a6a1d',
};

const PAYMENT_TIPO_COLOR: Record<string, string> = {
  NORMAL: '#a3486b',
  ADIANTAMENTO: '#4b6489',
  BONIFICACAO: '#3e684e',
};

const CATEGORY_ORDER = ['PADRAO', 'PREMIUM', 'PRESIDENCIAL'];

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeRow(row: RawRecord): RawRecord {
  const out: RawRecord = {};
  for (const [key, value] of Object.entries(row)) {
    out[key.toLowerCase()] = value;
  }
  return out;
}

function pick(row: RawRecord, keys: string[]): unknown {
  for (const key of keys) {
    const val = row[key.toLowerCase()];
    if (val !== undefined) return val;
  }
  return undefined;
}

function toNum(value: unknown, fallback = 0): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

function toStr(value: unknown, fallback = '—'): string {
  if (value === null || value === undefined || value === '') return fallback;
  return String(value);
}

function displayCode(value: unknown): string {
  const raw = toStr(value, 'Outro');
  return LABELS[raw.toUpperCase()] ?? raw;
}

function fmtBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function fmtInt(value: number): string {
  return Math.round(value).toLocaleString('pt-BR');
}

function fmtPct(value: number): string {
  return `${value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function fmtDateBr(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').reverse().join('/') : value;
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function sortCategories<T extends { key: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a.key);
    const ib = CATEGORY_ORDER.indexOf(b.key);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.key.localeCompare(b.key, 'pt-BR');
  });
}

function buildSegmentsFromMap(
  entries: { key: string; label: string; value: number; formattedValue: string; secondaryFormatted?: string; color: string }[],
  total: number,
): SegmentDatum[] {
  return entries
    .filter(item => item.value > 0)
    .map(item => ({
      id: item.key,
      label: item.label,
      value: item.value,
      formattedValue: item.formattedValue,
      secondaryFormatted: item.secondaryFormatted,
      sharePercent: pct(item.value, total),
      color: item.color,
    }));
}

function buildConsumosInsights(rows: RawRecord[]): ResultInsightsModel {
  const parsed = rows.map((row, index) => {
    const norm = normalizeRow(row);
    const nome = toStr(pick(norm, ['nome']), `Item ${index + 1}`);
    const origem = toStr(pick(norm, ['origem']), 'OUTRO').toUpperCase();
    const quantidade = toNum(pick(norm, ['quantidade_consumida']), 0);
    const valor = toNum(pick(norm, ['valor_total']), 0);
    return { id: `${nome}::${origem}::${index}`, nome, origem, quantidade, valor };
  });

  const totalQtd = parsed.reduce((sum, item) => sum + item.quantidade, 0);
  const totalValor = parsed.reduce((sum, item) => sum + item.valor, 0);
  const leader = parsed[0];

  const byQtd: BarDatum[] = parsed.map((item, idx) => ({
    id: item.id,
    label: item.nome,
    sublabel: displayCode(item.origem),
    value: item.quantidade,
    formattedValue: `${fmtInt(item.quantidade)} un.`,
    secondaryLabel: fmtBrl(item.valor),
    color: ORIGIN_COLOR[item.origem] ?? PALETTE[idx % PALETTE.length],
    sharePercent: pct(item.quantidade, totalQtd),
  }));

  const byValor: BarDatum[] = [...parsed]
    .sort((a, b) => b.valor - a.valor || b.quantidade - a.quantidade)
    .map((item, idx) => ({
      id: item.id,
      label: item.nome,
      sublabel: displayCode(item.origem),
      value: item.valor,
      formattedValue: fmtBrl(item.valor),
      secondaryLabel: `${fmtInt(item.quantidade)} un.`,
      color: ORIGIN_COLOR[item.origem] ?? PALETTE[idx % PALETTE.length],
      sharePercent: pct(item.valor, totalValor),
    }));

  const originMap = new Map<string, { qty: number; val: number }>();
  for (const item of parsed) {
    const acc = originMap.get(item.origem) ?? { qty: 0, val: 0 };
    acc.qty += item.quantidade;
    acc.val += item.valor;
    originMap.set(item.origem, acc);
  }

  const originEntries = Array.from(originMap.entries())
    .sort((a, b) => b[1].qty - a[1].qty)
    .map(([origem, stats], idx) => ({
      key: origem,
      label: displayCode(origem),
      value: stats.qty,
      formattedValue: `${fmtInt(stats.qty)} un.`,
      secondaryFormatted: fmtBrl(stats.val),
      color: ORIGIN_COLOR[origem] ?? PALETTE[idx % PALETTE.length],
    }));

  return {
    title: 'Panorama dos itens consumidos',
    subtitle: 'Comparativo direto dos registros retornados pela consulta RF11.',
    kpis: [
      { label: 'Itens distintos', value: fmtInt(parsed.length), hint: 'Combinações item e origem' },
      { label: 'Unidades consumidas', value: fmtInt(totalQtd), hint: 'Soma das quantidades no período', tone: 'accent' },
      { label: 'Valor total apurado', value: fmtBrl(totalValor), hint: 'Soma nominal dos consumos', tone: 'green' },
      {
        label: 'Mais consumido',
        value: leader ? leader.nome : '—',
        hint: leader ? `${fmtInt(leader.quantidade)} un. · ${displayCode(leader.origem)}` : undefined,
      },
    ],
    visuals: [
      {
        kind: 'bars',
        title: 'Ranking de itens consumidos',
        subtitle: 'Alterne entre quantidade consumida e faturamento por item.',
        items: byQtd,
        alternate: {
          primaryLabel: 'Quantidade',
          secondaryLabel: 'Valor (R$)',
          items: byValor,
        },
      },
      {
        kind: 'donut',
        title: 'Consumo por origem',
        subtitle: 'Distribuição das unidades consumidas entre os pontos do hotel.',
        totalLabel: 'Unidades',
        totalValue: fmtInt(totalQtd),
        segments: buildSegmentsFromMap(originEntries, totalQtd),
      },
    ],
  };
}

function buildQuartosInsights(rows: RawRecord[], isPeriod: boolean): ResultInsightsModel {
  const parsed = rows.map(row => {
    const norm = normalizeRow(row);
    const numId = toStr(pick(norm, ['num_id']), '—');
    const status = toStr(pick(norm, ['status']), 'DISPONIVEL').toUpperCase();
    const categoria = toStr(pick(norm, ['tipo_quarto']), 'PADRAO').toUpperCase();
    const andar = toNum(pick(norm, ['andar']), 0);
    const capacidade = toNum(pick(norm, ['lim_hospedes']), 0);
    const diaria = toNum(pick(norm, ['preco_diaria']), 0);
    const varanda = Boolean(pick(norm, ['com_varanda']));
    const piscina = Boolean(pick(norm, ['com_piscina']));
    return { numId, status, categoria, andar, capacidade, diaria, varanda, piscina };
  });

  const totalRooms = parsed.length;
  const totalCapacity = parsed.reduce((sum, r) => sum + r.capacidade, 0);
  const avgDaily = totalRooms > 0 ? parsed.reduce((sum, r) => sum + r.diaria, 0) / totalRooms : 0;
  const varandaCount = parsed.filter(r => r.varanda).length;
  const piscinaCount = parsed.filter(r => r.piscina).length;

  const statusOrder = ['DISPONIVEL', 'OCUPADO', 'LIMPEZA', 'MANUTENCAO'];
  const statusCounts = new Map<string, number>();
  for (const room of parsed) {
    statusCounts.set(room.status, (statusCounts.get(room.status) ?? 0) + 1);
  }

  const statusEntries = Array.from(statusCounts.entries())
    .sort((a, b) => {
      const ia = statusOrder.indexOf(a[0]);
      const ib = statusOrder.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    })
    .map(([status, count], idx) => {
      const style = ROOM_STATUS_STYLE[status] ?? {
        label: displayCode(status),
        color: PALETTE[idx % PALETTE.length],
        bg: '#f7e8ee',
      };
      return {
        key: status,
        label: style.label,
        value: count,
        formattedValue: `${fmtInt(count)} ${count === 1 ? 'quarto' : 'quartos'}`,
        color: style.color,
      };
    });

  const catBuckets = new Map<string, Map<string, number>>();
  for (const room of parsed) {
    const inner = catBuckets.get(room.categoria) ?? new Map<string, number>();
    inner.set(room.status, (inner.get(room.status) ?? 0) + 1);
    catBuckets.set(room.categoria, inner);
  }

  const presentStatuses = statusOrder.filter(st => statusCounts.has(st));
  for (const st of statusCounts.keys()) {
    if (!presentStatuses.includes(st)) presentStatuses.push(st);
  }

  const stackedItems: StackedCategoryDatum[] = sortCategories(
    Array.from(catBuckets.entries()).map(([cat, inner]) => {
      const catTotal = Array.from(inner.values()).reduce((a, b) => a + b, 0);
      return {
        key: cat,
        id: cat,
        label: displayCode(cat),
        total: catTotal,
        totalLabel: `${fmtInt(catTotal)} ${catTotal === 1 ? 'quarto' : 'quartos'}`,
        segments: presentStatuses
          .filter(st => (inner.get(st) ?? 0) > 0)
          .map(st => ({
            key: st,
            label: ROOM_STATUS_STYLE[st]?.label ?? displayCode(st),
            value: inner.get(st) ?? 0,
            color: ROOM_STATUS_STYLE[st]?.color ?? '#a3486b',
          })),
      };
    }),
  );

  const floorMap = new Map<number, RoomChip[]>();
  for (const room of parsed) {
    const style = ROOM_STATUS_STYLE[room.status] ?? {
      label: displayCode(room.status),
      color: '#a3486b',
      bg: '#f7e8ee',
    };
    const amenities: string[] = [];
    if (room.varanda) amenities.push('Varanda');
    if (room.piscina) amenities.push('Piscina privativa');
    const list = floorMap.get(room.andar) ?? [];
    list.push({
      id: room.numId,
      category: displayCode(room.categoria),
      status: room.status,
      statusLabel: style.label,
      color: style.color,
      bg: style.bg,
      dailyRate: fmtBrl(room.diaria),
      capacity: room.capacidade,
      amenities,
    });
    floorMap.set(room.andar, list);
  }

  const floors: RoomFloorGroup[] = Array.from(floorMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([andar, rooms]) => ({
      floor: andar > 0 ? `${andar}º andar` : 'Sem andar definido',
      rooms: [...rooms].sort((a, b) => Number(a.id) - Number(b.id)),
    }));

  const legend = presentStatuses.map(st => {
    const style = ROOM_STATUS_STYLE[st] ?? {
      label: displayCode(st),
      color: '#a3486b',
      bg: '#f7e8ee',
    };
    return { key: st, label: style.label, color: style.color, bg: style.bg };
  });

  return {
    title: isPeriod ? 'Mapa e resumo dos quartos no período' : 'Panorama e mapa dos quartos',
    subtitle: 'Distribuição visual dos quartos retornados por situação, categoria e andar.',
    kpis: [
      { label: 'Quartos listados', value: fmtInt(totalRooms), hint: 'Total correspondente aos filtros', tone: 'accent' },
      { label: 'Capacidade total', value: `${fmtInt(totalCapacity)} hósp.`, hint: 'Soma do limite de hóspedes' },
      { label: 'Diária média', value: fmtBrl(avgDaily), hint: 'Média entre os quartos listados', tone: 'green' },
      {
        label: 'Comodidades',
        value: `${fmtInt(varandaCount)} / ${fmtInt(piscinaCount)}`,
        hint: 'Com varanda / com piscina',
      },
    ],
    visuals: [
      {
        kind: 'donut',
        title: 'Proporção por situação',
        subtitle: 'Quantidade de quartos em cada status retornado.',
        totalLabel: 'Quartos',
        totalValue: fmtInt(totalRooms),
        segments: buildSegmentsFromMap(statusEntries, totalRooms),
      },
      {
        kind: 'stacked',
        title: 'Quartos por categoria',
        subtitle: 'Composição das situações dentro de cada categoria.',
        items: stackedItems,
        legend: legend.map(({ key, label, color }) => ({ key, label, color })),
      },
      {
        kind: 'room-map',
        title: 'Mapa visual por andar',
        subtitle: 'Passe o cursor ou clique em um quarto para ver categoria, diária e comodidades.',
        floors,
        legend,
      },
    ],
  };
}

function buildDisponibilidadeInsights(rows: RawRecord[]): ResultInsightsModel {
  const parsed = rows.map(row => {
    const norm = normalizeRow(row);
    const categoria = toStr(pick(norm, ['categoria']), 'OUTRO').toUpperCase();
    const total = toNum(pick(norm, ['quartos totais', 'total_quartos']), 0);
    const sobrando = toNum(pick(norm, ['quartos sobrando', 'quartos_sobrando']), 0);
    const indisponivel = Math.max(total - sobrando, 0);
    const alerta = toStr(pick(norm, ['disponibilidade', 'alerta_disponibilidade']), '');
    return { categoria, total, sobrando, indisponivel, alerta };
  });

  const totalHotel = parsed.reduce((sum, item) => sum + item.total, 0);
  const totalLivres = parsed.reduce((sum, item) => sum + item.sobrando, 0);
  const totalIndisponiveis = Math.max(totalHotel - totalLivres, 0);
  const taxaDisp = pct(totalLivres, totalHotel);

  const stackedItems: StackedCategoryDatum[] = parsed.map(item => {
    const tone: StackedCategoryDatum['badgeTone'] =
      item.sobrando === 0 ? 'danger' : item.sobrando <= 2 ? 'warning' : 'green';
    const badge =
      item.sobrando === 0
        ? 'Esgotado'
        : item.sobrando <= 2
          ? `Atenção (${item.sobrando})`
          : 'Normal';
    return {
      id: item.categoria,
      label: displayCode(item.categoria),
      total: item.total,
      totalLabel: `${fmtInt(item.sobrando)} livres de ${fmtInt(item.total)}`,
      badge,
      badgeTone: tone,
      segments: [
        { key: 'LIVRE', label: 'Disponíveis', value: item.sobrando, color: '#3e684e' },
        { key: 'INDISPONIVEL', label: 'Ocupados / bloqueados', value: item.indisponivel, color: '#a3486b' },
      ].filter(s => s.value > 0),
    };
  });

  return {
    title: 'Visão de disponibilidade por categoria',
    subtitle: 'Comparativo entre unidades livres agora e quartos ocupados ou bloqueados.',
    kpis: [
      { label: 'Capacidade do hotel', value: fmtInt(totalHotel), hint: 'Total de quartos cadastrados' },
      { label: 'Disponíveis agora', value: fmtInt(totalLivres), hint: 'Prontos para novas reservas', tone: 'green' },
      { label: 'Ocupados / bloqueados', value: fmtInt(totalIndisponiveis), hint: 'Em uso, limpeza ou manutenção', tone: 'accent' },
      { label: 'Índice disponível', value: fmtPct(taxaDisp), hint: 'Percentual livre no momento' },
    ],
    visuals: [
      {
        kind: 'stacked',
        title: 'Disponibilidade por categoria',
        subtitle: 'Proporção de quartos sobrando em cada categoria com status de alerta.',
        items: stackedItems,
        legend: [
          { key: 'LIVRE', label: 'Disponíveis', color: '#3e684e' },
          { key: 'INDISPONIVEL', label: 'Ocupados / bloqueados', color: '#a3486b' },
        ],
      },
      {
        kind: 'donut',
        title: 'Consolidado do hotel',
        subtitle: 'Resumo geral da disponibilidade imediata.',
        totalLabel: 'Quartos',
        totalValue: fmtInt(totalHotel),
        segments: buildSegmentsFromMap(
          [
            {
              key: 'LIVRE',
              label: 'Disponíveis',
              value: totalLivres,
              formattedValue: `${fmtInt(totalLivres)} quartos`,
              color: '#3e684e',
            },
            {
              key: 'INDISPONIVEL',
              label: 'Ocupados / bloqueados',
              value: totalIndisponiveis,
              formattedValue: `${fmtInt(totalIndisponiveis)} quartos`,
              color: '#a3486b',
            },
          ],
          totalHotel,
        ),
      },
    ],
  };
}

function buildOcupacaoInsights(data: RawRecord): ResultInsightsModel {
  const norm = normalizeRow(data);
  const start = toStr(pick(norm, ['data_inicio']), '');
  const end = toStr(pick(norm, ['data_fim']), '');
  const rawRate = toNum(pick(norm, ['taxa_ocupacao_percentual']), 0);
  const clamped = Math.max(0, Math.min(100, rawRate));
  const remaining = Math.max(0, Math.round((100 - clamped) * 100) / 100);

  let days = 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end)) {
    const startMs = Date.parse(`${start}T00:00:00Z`);
    const endMs = Date.parse(`${end}T00:00:00Z`);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs) {
      days = Math.round((endMs - startMs) / 86_400_000) + 1;
    }
  }

  return {
    title: 'Leitura visual da taxa de ocupação',
    subtitle: 'Proporção média de diárias ocupadas sobre a capacidade total do hotel no período.',
    kpis: [
      { label: 'Taxa média ocupada', value: fmtPct(rawRate), hint: 'Retorno calculado pelo RF9', tone: 'accent' },
      { label: 'Capacidade ociosa média', value: fmtPct(remaining), hint: 'Parcela disponível no período', tone: 'green' },
      {
        label: 'Duração do período',
        value: days > 0 ? `${fmtInt(days)} ${days === 1 ? 'dia' : 'dias'}` : '—',
        hint: start && end ? `${fmtDateBr(start)} a ${fmtDateBr(end)}` : undefined,
      },
    ],
    visuals: [
      {
        kind: 'gauge',
        title: 'Medidor de ocupação média',
        subtitle: 'Escala de 0% a 100% da capacidade de hospedagem no intervalo informado.',
        gauge: {
          percent: clamped,
          remainingPercent: remaining,
          days,
          startDate: fmtDateBr(start),
          endDate: fmtDateBr(end),
          label: rawRate >= 80 ? 'Alta demanda' : rawRate >= 45 ? 'Ocupação moderada' : 'Baixa ocupação',
        },
      },
    ],
  };
}

function buildCategoriasInsights(rows: RawRecord[]): ResultInsightsModel {
  const parsed = rows.map((row, idx) => {
    const norm = normalizeRow(row);
    const cat = toStr(pick(norm, ['tipo_quarto']), `CAT_${idx}`).toUpperCase();
    const total = toNum(pick(norm, ['total_reservas']), 0);
    return { cat, total };
  });

  const sum = parsed.reduce((acc, item) => acc + item.total, 0);
  const top = parsed[0];

  const bars: BarDatum[] = parsed.map((item, idx) => ({
    id: item.cat,
    label: displayCode(item.cat),
    value: item.total,
    formattedValue: `${fmtInt(item.total)} ${item.total === 1 ? 'reserva' : 'reservas'}`,
    color: PALETTE[idx % PALETTE.length],
    sharePercent: pct(item.total, sum),
  }));

  const segments = buildSegmentsFromMap(
    parsed.map((item, idx) => ({
      key: item.cat,
      label: displayCode(item.cat),
      value: item.total,
      formattedValue: `${fmtInt(item.total)} ${item.total === 1 ? 'reserva' : 'reservas'}`,
      color: PALETTE[idx % PALETTE.length],
    })),
    sum,
  );

  return {
    title: 'Desempenho por categoria',
    subtitle: 'Ranking e participação percentual das reservas no período consultado.',
    kpis: [
      { label: 'Total de reservas', value: fmtInt(sum), hint: 'Soma entre todas as categorias', tone: 'accent' },
      {
        label: 'Categoria líder',
        value: top ? displayCode(top.cat) : '—',
        hint: top ? `${fmtInt(top.total)} reservas (${fmtPct(pct(top.total, sum))})` : undefined,
        tone: 'green',
      },
    ],
    visuals: [
      {
        kind: 'bars',
        title: 'Reservas por categoria',
        subtitle: 'Ordem exata retornada pelo back-end (RF10).',
        items: bars,
      },
      {
        kind: 'donut',
        title: 'Participação por categoria',
        subtitle: 'Fatia de cada tipo de quarto no total de reservas.',
        totalLabel: 'Reservas',
        totalValue: fmtInt(sum),
        segments,
      },
    ],
  };
}

function buildReservasInsights(rows: RawRecord[]): ResultInsightsModel {
  const parsed = rows.map(row => {
    const norm = normalizeRow(row);
    const categoria = toStr(pick(norm, ['categoria']), 'PADRAO').toUpperCase();
    const situacao = toStr(pick(norm, ['situação', 'situacao']), 'RESERVADO').toUpperCase();
    const diarias = toNum(pick(norm, ['valor_total_diárias', 'valor_total_diarias']), 0);
    const consumos = toNum(pick(norm, ['itens_consumidos', 'consumo_itens']), 0);
    const pago = toNum(pick(norm, ['total_pago']), 0);
    return { categoria, situacao, diarias, consumos, pago };
  });

  const totalReservas = parsed.length;
  const totalDiarias = parsed.reduce((sum, r) => sum + r.diarias, 0);
  const totalConsumos = parsed.reduce((sum, r) => sum + r.consumos, 0);
  const totalPago = parsed.reduce((sum, r) => sum + r.pago, 0);

  const statusCounts = new Map<string, number>();
  const categoryFinance = new Map<string, { diarias: number; consumos: number; pago: number; count: number }>();

  for (const r of parsed) {
    statusCounts.set(r.situacao, (statusCounts.get(r.situacao) ?? 0) + 1);
    const cat = categoryFinance.get(r.categoria) ?? { diarias: 0, consumos: 0, pago: 0, count: 0 };
    cat.diarias += r.diarias;
    cat.consumos += r.consumos;
    cat.pago += r.pago;
    cat.count += 1;
    categoryFinance.set(r.categoria, cat);
  }

  const statusEntries = Array.from(statusCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([sit, count], idx) => ({
      key: sit,
      label: displayCode(sit),
      value: count,
      formattedValue: `${fmtInt(count)} ${count === 1 ? 'reserva' : 'reservas'}`,
      color: RESERVATION_STATUS_COLOR[sit] ?? PALETTE[idx % PALETTE.length],
    }));

  const stackedFinance: StackedCategoryDatum[] = sortCategories(
    Array.from(categoryFinance.entries()).map(([cat, fin]) => ({
      key: cat,
      id: cat,
      label: displayCode(cat),
      total: fin.diarias + fin.consumos,
      totalLabel: fmtBrl(fin.diarias + fin.consumos),
      badge: `${fmtInt(fin.count)} res. · Pago ${fmtBrl(fin.pago)}`,
      badgeTone: 'neutral' as const,
      segments: [
        { key: 'DIARIAS', label: 'Diárias', value: fin.diarias, color: '#a3486b' },
        { key: 'CONSUMOS', label: 'Consumos', value: fin.consumos, color: '#9a6a1d' },
      ].filter(s => s.value > 0),
    })),
  );

  return {
    title: 'Resumo visual das reservas',
    subtitle: 'Situação das reservas e composição de diárias e consumos por categoria.',
    kpis: [
      { label: 'Reservas listadas', value: fmtInt(totalReservas), hint: 'Correspondentes aos filtros' },
      { label: 'Total em diárias', value: fmtBrl(totalDiarias), hint: 'Valor bruto de hospedagem', tone: 'accent' },
      { label: 'Total em consumos', value: fmtBrl(totalConsumos), hint: 'Itens lançados nas contas', tone: 'warning' },
      { label: 'Total já pago', value: fmtBrl(totalPago), hint: 'Pagamentos somados nas reservas', tone: 'green' },
    ],
    visuals: [
      {
        kind: 'donut',
        title: 'Reservas por situação',
        subtitle: 'Proporção entre reservadas, em andamento, finalizadas e canceladas.',
        totalLabel: 'Reservas',
        totalValue: fmtInt(totalReservas),
        segments: buildSegmentsFromMap(statusEntries, totalReservas),
      },
      {
        kind: 'stacked',
        title: 'Diárias e consumos por categoria',
        subtitle: 'Valores consolidados por categoria com referência do total pago.',
        items: stackedFinance,
        legend: [
          { key: 'DIARIAS', label: 'Diárias', color: '#a3486b' },
          { key: 'CONSUMOS', label: 'Consumos', color: '#9a6a1d' },
        ],
      },
    ],
  };
}

function buildPagamentosInsights(rows: RawRecord[]): ResultInsightsModel {
  const parsed = rows.map(row => {
    const norm = normalizeRow(row);
    const valor = toNum(pick(norm, ['valor']), 0);
    const forma = toStr(pick(norm, ['forma']), 'OUTRO').toUpperCase();
    const tipo = toStr(pick(norm, ['tipo']), 'NORMAL').toUpperCase();
    return { valor, forma, tipo };
  });

  const totalCount = parsed.length;
  const totalValor = parsed.reduce((sum, p) => sum + p.valor, 0);
  const ticketMedio = totalCount > 0 ? totalValor / totalCount : 0;

  const byForma = new Map<string, { valor: number; count: number }>();
  const byTipo = new Map<string, { valor: number; count: number }>();

  for (const p of parsed) {
    const f = byForma.get(p.forma) ?? { valor: 0, count: 0 };
    f.valor += p.valor;
    f.count += 1;
    byForma.set(p.forma, f);

    const t = byTipo.get(p.tipo) ?? { valor: 0, count: 0 };
    t.valor += p.valor;
    t.count += 1;
    byTipo.set(p.tipo, t);
  }

  const formaBars: BarDatum[] = Array.from(byForma.entries())
    .sort((a, b) => b[1].valor - a[1].valor)
    .map(([forma, stats], idx) => ({
      id: forma,
      label: displayCode(forma),
      value: stats.valor,
      formattedValue: fmtBrl(stats.valor),
      secondaryLabel: `${fmtInt(stats.count)} ${stats.count === 1 ? 'lançamento' : 'lançamentos'}`,
      color: PAYMENT_FORMA_COLOR[forma] ?? PALETTE[idx % PALETTE.length],
      sharePercent: pct(stats.valor, totalValor),
    }));

  const tipoEntries = Array.from(byTipo.entries())
    .sort((a, b) => b[1].valor - a[1].valor)
    .map(([tipo, stats], idx) => ({
      key: tipo,
      label: displayCode(tipo),
      value: stats.valor,
      formattedValue: fmtBrl(stats.valor),
      secondaryFormatted: `${fmtInt(stats.count)} ${stats.count === 1 ? 'pag.' : 'pags.'}`,
      color: PAYMENT_TIPO_COLOR[tipo] ?? PALETTE[idx % PALETTE.length],
    }));

  return {
    title: 'Análise dos pagamentos consultados',
    subtitle: 'Volume recebido por forma de pagamento e distribuição por tipo.',
    kpis: [
      { label: 'Lançamentos', value: fmtInt(totalCount), hint: 'Pagamentos retornados' },
      { label: 'Volume total', value: fmtBrl(totalValor), hint: 'Soma dos pagamentos listados', tone: 'green' },
      { label: 'Ticket médio', value: fmtBrl(ticketMedio), hint: 'Valor médio por lançamento', tone: 'accent' },
    ],
    visuals: [
      {
        kind: 'bars',
        title: 'Total por forma de pagamento',
        subtitle: 'Participação de Pix, crédito, débito e dinheiro no total consultado.',
        items: formaBars,
      },
      {
        kind: 'donut',
        title: 'Distribuição por tipo',
        subtitle: 'Proporção em valor entre normal, adiantamento e bonificação.',
        totalLabel: 'Volume',
        totalValue: fmtBrl(totalValor),
        segments: buildSegmentsFromMap(tipoEntries, totalValor),
      },
    ],
  };
}

function buildCalcularReservaInsights(data: RawRecord): ResultInsightsModel | null {
  const norm = normalizeRow(data);
  const valorQuarto = toNum(pick(norm, ['valor_quarto']), 0);
  const saldoSemDiaria = toNum(pick(norm, ['valor_saldo_devedor']), 0);
  const total = toNum(pick(norm, ['total']), 0);

  if (valorQuarto === 0 && saldoSemDiaria === 0 && total === 0) return null;

  const absSum = Math.abs(valorQuarto) + Math.abs(saldoSemDiaria);
  const bars: BarDatum[] = [
    {
      id: 'diarias',
      label: 'Diárias da estadia',
      sublabel: 'Valor base do quarto',
      value: Math.max(valorQuarto, 0),
      formattedValue: fmtBrl(valorQuarto),
      color: '#a3486b',
      sharePercent: pct(Math.abs(valorQuarto), absSum),
    },
    {
      id: 'outros',
      label: saldoSemDiaria >= 0 ? 'Consumos e multas líquidos' : 'Abatimento já pago',
      sublabel: 'Consumos + multas − pagamentos',
      value: Math.abs(saldoSemDiaria),
      formattedValue: fmtBrl(saldoSemDiaria),
      color: saldoSemDiaria >= 0 ? '#9a6a1d' : '#3e684e',
      sharePercent: pct(Math.abs(saldoSemDiaria), absSum),
    },
  ];

  return {
    title: 'Composição do valor da estadia',
    subtitle: 'Separação entre o valor das diárias e o saldo de consumos, multas e pagamentos.',
    kpis: [
      { label: 'Diárias', value: fmtBrl(valorQuarto), hint: 'Período × tarifa do quarto' },
      {
        label: 'Saldo extra / abatido',
        value: fmtBrl(saldoSemDiaria),
        hint: saldoSemDiaria < 0 ? 'Pagamentos abatem parte das diárias' : 'Consumos e multas em aberto',
        tone: saldoSemDiaria < 0 ? 'green' : 'warning',
      },
      {
        label: 'Saldo total',
        value: fmtBrl(total),
        hint: total <= 0 ? 'Conta quitada ou com crédito' : 'Valor restante apurado no RF2',
        tone: total <= 0 ? 'green' : 'accent',
      },
    ],
    visuals: [
      {
        kind: 'bars',
        title: 'Parcelas que formam o total',
        subtitle: 'Comparação visual entre as diárias e os lançamentos complementares.',
        items: bars,
      },
    ],
  };
}

export function buildResultInsights(
  operationId: string | undefined,
  data: unknown,
): ResultInsightsModel | null {
  if (!operationId || data === null || data === undefined) return null;

  if (Array.isArray(data)) {
    if (data.length === 0) return null;
    const rows = data.filter(isRecord);
    if (rows.length === 0) return null;

    switch (operationId) {
      case 'consumos':
        return buildConsumosInsights(rows);
      case 'quartos':
        return buildQuartosInsights(rows, false);
      case 'quartos-periodo':
        return buildQuartosInsights(rows, true);
      case 'disponibilidade':
        return buildDisponibilidadeInsights(rows);
      case 'categorias':
        return buildCategoriasInsights(rows);
      case 'consultar':
        return buildReservasInsights(rows);
      case 'buscar-pagamentos':
        return buildPagamentosInsights(rows);
      default:
        return null;
    }
  }

  if (isRecord(data)) {
    switch (operationId) {
      case 'ocupacao':
        return buildOcupacaoInsights(data);
      case 'calcular-reserva':
        return buildCalcularReservaInsights(data);
      default:
        return null;
    }
  }

  return null;
}
