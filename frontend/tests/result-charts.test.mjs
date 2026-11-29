import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildResultInsights } from '../src/result-charts.ts';

test('retorna null para respostas vazias, nulas ou operações sem gráficos', () => {
  assert.equal(buildResultInsights('consumos', []), null);
  assert.equal(buildResultInsights('quartos', null), null);
  assert.equal(buildResultInsights('checkin', { MENSAGEM: 'OK' }), null);
  assert.equal(buildResultInsights(undefined, [{ nome: 'Água' }]), null);
});

test('consumos (RF11) agrega unidades, valor total, ranking alternável e distribuição por origem', () => {
  const data = [
    { nome: 'Água mineral 500 ml', origem: 'FRIGOBAR', quantidade_consumida: 3, valor_total: '25.50' },
    { nome: 'Prato executivo', origem: 'RESTAURANTE', quantidade_consumida: 3, valor_total: '158.70' },
    { nome: 'Água mineral 500 ml', origem: 'PISCINA', quantidade_consumida: 1, valor_total: '8.50' },
  ];
  const insights = buildResultInsights('consumos', data);
  assert.ok(insights);
  assert.equal(insights.kpis.length, 4);
  assert.equal(insights.kpis[0].value, '3');
  assert.equal(insights.kpis[1].value, '7');
  assert.match(insights.kpis[2].value, /192,70/);
  assert.equal(insights.kpis[3].value, 'Água mineral 500 ml');

  const bars = insights.visuals.find(v => v.kind === 'bars');
  assert.ok(bars);
  assert.equal(bars.items.length, 3);
  assert.equal(bars.items[0].sublabel, 'Frigobar');
  assert.ok(bars.alternate);
  assert.equal(bars.alternate.items[0].label, 'Prato executivo');

  const donut = insights.visuals.find(v => v.kind === 'donut');
  assert.ok(donut);
  assert.equal(donut.segments.length, 3);
  assert.equal(donut.totalValue, '7');
});

test('quartos e quartos-periodo (RF7) geram donut de situação, barras por categoria e mapa por andar', () => {
  const rooms = [
    { num_id: 201, status: 'OCUPADO', andar: 2, lim_hospedes: 2, preco_diaria: '650.00', tipo_quarto: 'PREMIUM', com_varanda: true, com_piscina: false },
    { num_id: 101, status: 'DISPONIVEL', andar: 1, lim_hospedes: 1, preco_diaria: '350.00', tipo_quarto: 'PADRAO', com_varanda: false, com_piscina: false },
    { num_id: 306, status: 'DISPONIVEL', andar: 3, lim_hospedes: 2, preco_diaria: '2300.00', tipo_quarto: 'PRESIDENCIAL', com_varanda: false, com_piscina: true },
  ];

  const insights = buildResultInsights('quartos-periodo', rooms);
  assert.ok(insights);
  assert.equal(insights.kpis[0].value, '3');
  assert.equal(insights.kpis[1].value, '5 hósp.');
  assert.match(insights.kpis[2].value, /1\.100,00/);
  assert.equal(insights.kpis[3].value, '1 / 1');

  const donut = insights.visuals.find(v => v.kind === 'donut');
  assert.ok(donut);
  assert.deepEqual(donut.segments.map(s => [s.id, s.value]), [
    ['DISPONIVEL', 2],
    ['OCUPADO', 1],
  ]);

  const stacked = insights.visuals.find(v => v.kind === 'stacked');
  assert.ok(stacked);
  assert.deepEqual(stacked.items.map(i => i.id), ['PADRAO', 'PREMIUM', 'PRESIDENCIAL']);

  const map = insights.visuals.find(v => v.kind === 'room-map');
  assert.ok(map);
  assert.deepEqual(map.floors.map(f => f.floor), ['1º andar', '2º andar', '3º andar']);
  assert.equal(map.floors[1].rooms[0].id, '201');
  assert.deepEqual(map.floors[1].rooms[0].amenities, ['Varanda']);
});

test('disponibilidade (RF1) lê os aliases serializados pela API e calcula livres vs ocupados', () => {
  const data = [
    { CATEGORIA: 'PRESIDENCIAL', 'QUARTOS TOTAIS': 10, 'QUARTOS SOBRANDO': 1, DISPONIBILIDADE: 'ATENÇÃO' },
    { CATEGORIA: 'PADRAO', 'QUARTOS TOTAIS': 10, 'QUARTOS SOBRANDO': 10, DISPONIBILIDADE: 'DISPONIBILIDADE NORMAL' },
    { CATEGORIA: 'PREMIUM', 'QUARTOS TOTAIS': 10, 'QUARTOS SOBRANDO': 0, DISPONIBILIDADE: 'LOTADO' },
  ];

  const insights = buildResultInsights('disponibilidade', data);
  assert.ok(insights);
  assert.equal(insights.kpis[0].value, '30');
  assert.equal(insights.kpis[1].value, '11');
  assert.equal(insights.kpis[2].value, '19');

  const stacked = insights.visuals.find(v => v.kind === 'stacked');
  assert.ok(stacked);
  assert.equal(stacked.items[0].badgeTone, 'warning');
  assert.equal(stacked.items[1].badgeTone, 'green');
  assert.equal(stacked.items[2].badgeTone, 'danger');
});

test('ocupacao (RF9) calcula duração inclusiva do período e limita medidor entre 0 e 100', () => {
  const singleDay = buildResultInsights('ocupacao', {
    data_inicio: '2026-11-15',
    data_fim: '2026-11-15',
    taxa_ocupacao_percentual: 62.5,
  });
  assert.ok(singleDay);
  assert.equal(singleDay.kpis[2].value, '1 dia');
  const gauge = singleDay.visuals.find(v => v.kind === 'gauge');
  assert.ok(gauge);
  assert.equal(gauge.gauge.percent, 62.5);
  assert.equal(gauge.gauge.remainingPercent, 37.5);
  assert.equal(gauge.gauge.label, 'Ocupação moderada');
});

test('categorias (RF10), consultar (RF6), pagamentos (RF8) e calcular-reserva (RF2) geram gráficos consistentes', () => {
  const catInsights = buildResultInsights('categorias', [
    { tipo_quarto: 'PREMIUM', total_reservas: 12 },
    { tipo_quarto: 'PADRAO', total_reservas: 8 },
  ]);
  assert.ok(catInsights);
  assert.equal(catInsights.kpis[0].value, '20');
  assert.equal(catInsights.kpis[1].value, 'Premium');

  const resInsights = buildResultInsights('consultar', [
    {
      'ID DA RESERVA': 900013,
      CATEGORIA: 'PREMIUM',
      'SITUAÇÃO': 'EM ANDAMENTO',
      'VALOR_TOTAL_DIÁRIAS': '1300.00',
      ITENS_CONSUMIDOS: '8.50',
      TOTAL_PAGO: '250.00',
    },
  ]);
  assert.ok(resInsights);
  assert.match(resInsights.kpis[1].value, /1\.300,00/);
  assert.match(resInsights.kpis[2].value, /8,50/);
  assert.match(resInsights.kpis[3].value, /250,00/);

  const payInsights = buildResultInsights('buscar-pagamentos', [
    { id: 1, valor: '400.00', forma: 'PIX', tipo: 'ADIANTAMENTO' },
    { id: 2, valor: '600.00', forma: 'CREDITO', tipo: 'NORMAL' },
  ]);
  assert.ok(payInsights);
  assert.equal(payInsights.kpis[0].value, '2');
  assert.match(payInsights.kpis[1].value, /1\.000,00/);
  assert.match(payInsights.kpis[2].value, /500,00/);

  const rf2Insights = buildResultInsights('calcular-reserva', {
    user_id: 900013,
    valor_quarto: 1300,
    valor_saldo_devedor: -241.5,
    total: 1058.5,
  });
  assert.ok(rf2Insights);
  assert.equal(rf2Insights.kpis[1].tone, 'green');
  assert.equal(rf2Insights.visuals[0].kind, 'bars');
});
