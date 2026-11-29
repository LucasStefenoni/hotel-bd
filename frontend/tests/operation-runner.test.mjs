import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { createOperationRunner } from '../src/operation-runner.ts';
import { operations } from '../src/operations.ts';

const payments = operations.find(operation => operation.id === 'buscar-pagamentos');
const json = data => new Response(JSON.stringify(data), { status: 200 });

test('a abertura consulta todos; digitação agrupa alterações e limpar restaura a consulta sem filtros', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => { calls.push(url); return json([{ id: 1 }]); });
  const states = [];
  const runner = createOperationRunner(payments, state => states.push(state));
  runner.schedule({}, true, 0);
  t.mock.timers.tick(0);
  await setImmediate();
  assert.deepEqual(calls, ['/api/users/rf8-buscar-pagamentos']);
  assert.deepEqual(states.at(-1).response.data, [{ id: 1 }]);

  runner.schedule({ idpag: '1' }, true);
  t.mock.timers.tick(200);
  runner.schedule({ idpag: '12' }, true);
  t.mock.timers.tick(349);
  assert.equal(calls.length, 1);
  assert.deepEqual(states.at(-1).response.data, [{ id: 1 }], 'mantém a tabela enquanto atualiza');
  t.mock.timers.tick(1);
  await setImmediate();
  assert.equal(calls.at(-1), '/api/users/rf8-buscar-pagamentos?idpag=12');

  runner.schedule({ forma_pagamento: 'PIX' }, true, 0);
  t.mock.timers.tick(0);
  await setImmediate();
  assert.equal(calls.at(-1), '/api/users/rf8-buscar-pagamentos?forma_pagamento=PIX');
  runner.schedule({ idpag: '', forma_pagamento: '' }, true, 0);
  t.mock.timers.tick(0);
  await setImmediate();
  assert.equal(calls.at(-1), '/api/users/rf8-buscar-pagamentos');
  runner.cancel();
});

test('alterar filtro aborta imediatamente e descarta resposta antiga mesmo durante a espera', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const requests = [];
  t.mock.method(globalThis, 'fetch', (url, options) => new Promise(resolve => requests.push({ url, signal: options.signal, resolve })));
  const states = [];
  const runner = createOperationRunner(payments, state => states.push(state));
  const old = runner.execute({ idpag: '1' });
  runner.schedule({ idpag: '12' }, true);
  assert.equal(requests[0].signal.aborted, true);
  requests[0].resolve(json([{ id: 1 }]));
  await old;
  assert.equal(states.at(-1).response, null);
  t.mock.timers.tick(350);
  requests[1].resolve(json([{ id: 12 }]));
  await setImmediate();
  assert.deepEqual(states.at(-1).response.data, [{ id: 12 }]);
  assert.equal(states.at(-1).pending, false);
  runner.cancel();
});

test('envio manual cancela a espera, e sair cancela timer e resposta pendente', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const requests = [];
  t.mock.method(globalThis, 'fetch', (url, options) => new Promise(resolve => requests.push({ signal: options.signal, resolve })));
  const states = [];
  const runner = createOperationRunner(payments, state => states.push(state));
  runner.schedule({ idpag: '1' }, true);
  const manual = runner.execute({ idpag: '1' });
  t.mock.timers.tick(350);
  assert.equal(requests.length, 1);
  runner.cancel();
  const count = states.length;
  requests[0].resolve(json([{ id: 1 }]));
  await manual;
  assert.equal(states.length, count);
  assert.equal(requests[0].signal.aborted, true);
  runner.schedule({}, true);
  runner.cancel();
  t.mock.timers.tick(350);
  assert.equal(requests.length, 1);
});

test('campos inválidos cancelam a busca e consultas obrigatórias aguardam preenchimento', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return json([]); });
  const states = [];
  const runner = createOperationRunner(operations.find(operation => operation.id === 'ocupacao'), state => states.push(state));
  runner.schedule({}, false, 0);
  t.mock.timers.tick(350);
  assert.equal(calls, 0);
  runner.schedule({ data_inicio: '2026-11-01', data_fim: '2026-11-30' }, true);
  runner.schedule({ data_inicio: '2026-11-01', data_fim: '' }, false);
  t.mock.timers.tick(350);
  assert.equal(calls, 0);
  assert.deepEqual(states.at(-1), { response: null, pending: false, error: '' });
  runner.cancel();
});

test('nenhuma alteração é agendada automaticamente', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(globalThis, 'fetch', () => assert.fail('não deve enviar alterações'));
  for (const operation of operations.filter(operation => operation.mutation)) {
    const runner = createOperationRunner(operation, () => assert.fail('não deve iniciar automaticamente'));
    runner.schedule({}, true, 0);
    t.mock.timers.tick(350);
    runner.cancel();
  }
});

test('erro encerra carregamento e a próxima consulta pode recuperar os resultados', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ detail: 'Filtro inválido' }), { status: 400 }));
  const states = [];
  const runner = createOperationRunner(payments, state => states.push(state));
  await runner.execute({});
  assert.match(states.at(-1).error, /HTTP 400.*Filtro inválido/);
  assert.equal(states.at(-1).pending, false);
  globalThis.fetch = async () => json([]);
  await runner.execute({});
  assert.equal(states.at(-1).error, '');
  assert.deepEqual(states.at(-1).response.data, []);
  runner.cancel();
});
