import assert from 'node:assert/strict';
import { operations } from '../src/operations.ts';

// Requer a API local em execução. Somente consultas; RF3 e a inserção RF8 são excluídos por alterarem dados.
const base = process.env.HOTEL_TEST_API_URL || 'http://127.0.0.1:8000';
const schema = await fetch(`${base}/openapi.json`).then(response => response.json());
for (const operation of operations) {
  const route = schema.paths[operation.path]?.[operation.method.toLowerCase()];
  assert.ok(route, `${operation.method} ${operation.path} existe no OpenAPI`);
  const fields = (route.parameters ?? []).map(field => `${field.in}:${field.name}`);
  if (route.requestBody) {
    const ref = route.requestBody.content['application/json'].schema.$ref;
    const bodySchema = ref ? schema.components.schemas[ref.split('/').pop()] : route.requestBody.content['application/json'].schema;
    fields.push(...Object.keys(bodySchema.properties).map(name => `body:${name}`));
  }
  assert.deepEqual(operation.fields.map(field => `${field.location ?? 'query'}:${field.name}`).sort(), fields.sort(), `${operation.id}: parâmetros correspondem à API`);
}
console.log('18 contratos de rotas conferidos com o OpenAPI real.');

const samples = {
  'calcular-reserva': '?id=900013',
  'buscar-pagamentos': '?forma_pagamento=PIX',
  disponibilidade: '',
  'disponibilidade-periodo': '?check_in=2026-11-27&check_out=2026-12-05',
  consultar: '?categoria=PREMIUM',
  quartos: '?situacao=DISPONIVEL&categoria=PADRAO',
  'quartos-periodo': '?data_inicio=2026-11-01&data_fim=2026-12-31&situacao=OCUPADO',
  ocupacao: '?data_inicio=2026-11-01&data_fim=2026-12-31',
  categorias: '?data_inicio=2026-11-01&data_fim=2026-12-31',
  consumos: '?data_inicio=2026-11-01&data_fim=2026-12-31&origem=FRIGOBAR',
};
for (const operation of operations.filter(item => item.method === 'GET' && !item.mutation)) {
  const response = await fetch(`${base}${operation.path}${samples[operation.id]}`);
  assert.equal(response.status, 200, operation.id);
  const data = await response.json();
  assert.ok(data !== undefined, operation.id);
  console.log(`HTTP 200 · ${operation.rf} · ${operation.path}`);
}
assert.equal((await fetch(`${base}/users/rf2-calcular-reserva?id=2147483647`)).status, 404, 'RF2: reserva inexistente retorna 404');
assert.ok(!schema.paths['/users/rf8-verificar-saldo-devedor'], 'A antiga consulta RF8 de saldo foi removida da API');
console.log('10 consultas reais verificadas; nenhuma alteração enviada.');
