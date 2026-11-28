# Front-end desktop do hotel

React + TypeScript + Vite, com o tema Rosa & Pérola. A página inicial organiza as operações nas áreas Pagamentos, Quartos, Reservas e Interno. Cada formulário mostra o RF, o método HTTP e a rota real.

## Executar

Na raiz do repositório, com Docker disponível:

```sh
docker compose up -d --build
npm --prefix frontend install
npm --prefix frontend run dev
```

Abra o endereço impresso pelo Vite. Para verificar tipos e gerar a distribuição:

```sh
npm --prefix frontend run build
npm --prefix frontend test
npm --prefix frontend run test:backend
```

## Conexão com a API

O navegador usa `/api`. O proxy de desenvolvimento e de `vite preview`, configurado em [vite.config.ts](./vite.config.ts), remove esse prefixo e encaminha ao FastAPI em `http://127.0.0.1:8000`. Não é necessário liberar CORS. Para outro endereço, copie [.env.example](./.env.example) para `.env.local`, configure `HOTEL_API_TARGET` e reinicie o Vite.

Um servidor que hospede o build estático de `dist/` precisa configurar o mesmo proxy para o FastAPI. O proxy do Vite não faz parte dos arquivos estáticos. A documentação está em `/api/docs`, e o documento OpenAPI em `/openapi.json` também é encaminhado à API para carregar o Swagger.

## Comportamento

- Sem dados fictícios, filtros de registros, rankings ou cálculos financeiros no navegador. Consultas são executadas explicitamente pelos formulários.
- Campos vazios são omitidos. O cliente envia somente os parâmetros aceitos pela rota, respeitando query, path e JSON body. Resultados mantêm as linhas e a ordem retornadas pelo back-end.
- Datas, moedas e booleanos recebem somente formatação de exibição.
- Respostas vazias, falhas HTTP/validação e indisponibilidade aparecem na interface. A última URL executada aparece junto ao resultado.
- Alterações exigem revisão dos parâmetros antes do envio. RF3 e a inserção RF8 são tratados como alterações mesmo usando GET; não são chamados automaticamente nem repetidos pelo cliente.
- As 18 operações expostas nos quatro roteadores estão disponíveis. RF8 inclui consulta e inserção de pagamentos; o saldo devedor é consultado pelo RF2.
- Inserção RF8: `GET /users/rf8-inserir-pagamento`, com `idreserva`, `tipo_pagamento`, `forma_pagamento` e `datahora_pagamento` como query parameters obrigatórios. A data usa `YYYY-MM-DD`. A rota atual não recebe valor monetário.
- Layout desktop a partir de 1180 px. Google Fonts é opcional, com fallback de sistema.

Os contratos dos formulários estão em [operations.ts](./src/operations.ts), o transporte em [api.ts](./src/api.ts) e a apresentação em [main.tsx](./src/main.tsx).

O teste de contratos exige a API e a carga de exemplo disponíveis; compara as 18 operações com o OpenAPI e executa 10 consultas reais. Os testes de transporte usam respostas simuladas, sem alterar o banco.
