import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestApi } from '../src/api.ts';
import { operations } from '../src/operations.ts';

test('GET envia filtros na query, omite vazios e preserva a resposta e sua ordem', async () => {
  const originalFetch = globalThis.fetch;
  const data = [{ id: 9 }, { id: 2 }];
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/users/rf8-buscar-pagamentos?forma_pagamento=PIX');
    assert.equal(options.method, 'GET');
    assert.equal(options.body, undefined);
    assert.equal(options.cache, 'no-store');
    return new Response(JSON.stringify(data), { status: 200 });
  };
  try {
    const response = await requestApi(operations.find(o => o.id === 'buscar-pagamentos'), { forma_pagamento: 'PIX', idpag: '', categoria: 'ignorado' });
    assert.deepEqual(response.data, data);
  } finally { globalThis.fetch = originalFetch; }
});

test('check-in envia ID no path e forma de pagamento no corpo JSON', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/reservas/900019/checkin');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), { forma_pagamento: 'PIX' });
    return new Response('{}', { status: 200 });
  };
  try { await requestApi(operations.find(o => o.id === 'checkin'), { reserva_id: '900019', forma_pagamento: 'PIX' }); }
  finally { globalThis.fetch = originalFetch; }
});

test('cancelamento preserva false como booleano e IDs como números', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/reservas/cancelar');
    assert.deepEqual(JSON.parse(options.body), { reserva_id: 900019, estornar: false });
    return new Response('"Cancelado"', { status: 200 });
  };
  try { await requestApi(operations.find(o => o.id === 'cancelar'), { reserva_id: '900019', estornar: 'false', data_inicio: '' }); }
  finally { globalThis.fetch = originalFetch; }
});

test('PUT de status usa query e não inventa corpo JSON', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/interno/rf7-atualizar-status?quarto_id=101&novo_status=LIMPEZA');
    assert.equal(options.method, 'PUT'); assert.equal(options.body, undefined);
    return new Response('{}', { status: 200 });
  };
  try { await requestApi(operations.find(o => o.id === 'atualizar-status'), { quarto_id: '101', novo_status: 'LIMPEZA' }); }
  finally { globalThis.fetch = originalFetch; }
});

test('CPF mantém zeros iniciais e mensagem de validação vem da API', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    assert.equal(url, '/api/users/rf8-verificar-saldo-devedor?hospede_id=00000000013');
    return new Response(JSON.stringify({ detail: [{ loc: ['query', 'hospede_id'], msg: 'CPF inválido' }] }), { status: 422 });
  };
  try { await assert.rejects(requestApi(operations.find(o => o.id === 'saldo-devedor'), { hospede_id: '00000000013' }), /HTTP 422.*CPF inválido/); }
  finally { globalThis.fetch = originalFetch; }
});

test('erro de conexão e erro não JSON são apresentados sem dados fictícios', async () => {
  const originalFetch = globalThis.fetch;
  const operation = operations.find(o => o.id === 'disponibilidade');
  try {
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    await assert.rejects(requestApi(operation, {}), /API indisponível/);
    globalThis.fetch = async () => new Response('Internal Server Error', { status: 500 });
    await assert.rejects(requestApi(operation, {}), /HTTP 500.*não JSON/);
  } finally { globalThis.fetch = originalFetch; }
});

test('RF3 é explicitamente mutável, mesmo sendo GET; as 18 operações têm identidade única', () => {
  const penalty = operations.find(o => o.id === 'verificar-multa');
  assert.equal(penalty.method, 'GET'); assert.equal(penalty.mutation, true);
  assert.equal(operations.length, 18);
  assert.equal(new Set(operations.map(o => `${o.module}/${o.id}`)).size, 18);
});
