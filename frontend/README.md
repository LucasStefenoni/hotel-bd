# Front-end desktop do hotel

React + TypeScript + Vite, com o tema Rosa & Pérola. A página inicial organiza as operações nas áreas Pagamentos, Quartos, Reservas e Interno. Cada formulário mostra o RF, o método HTTP e a rota real.

## Executar

Na raiz do repositório, com Docker disponível:

```sh
docker compose up -d --build
```

Abra [http://localhost:5173](http://localhost:5173). O Compose sobe banco, API e frontend; o build React é servido pelo Nginx, sem precisar instalar Node.js na máquina. Depois de alterar o frontend, execute novamente o comando com `--build`.

### Desenvolvimento local com recarga automática

Para usar o Vite fora do Docker, suba somente banco e API e instale as dependências locais:

```sh
docker compose up -d --build db api
npm --prefix frontend ci
npm --prefix frontend run dev
```

Se o frontend do Docker já estiver rodando, pare-o com `docker compose stop frontend` para liberar a porta 5173. Abra o endereço impresso pelo Vite. Para verificar tipos e gerar a distribuição:

```sh
npm --prefix frontend run build
npm --prefix frontend test
npm --prefix frontend run test:backend
```

## Conexão com a API

O navegador usa `/api`. No Docker, o [nginx.conf](./nginx.conf) remove esse prefixo e encaminha ao FastAPI em `http://api:8000` pela rede interna do Compose. Não é necessário liberar CORS nem configurar `HOTEL_API_TARGET` para os containers.

No desenvolvimento local, o proxy de desenvolvimento e de `vite preview`, configurado em [vite.config.ts](./vite.config.ts), encaminha à API em `http://127.0.0.1:8000`. Para outro endereço, copie [.env.example](./.env.example) para `.env.local`, configure `HOTEL_API_TARGET` e reinicie o Vite. O proxy do Vite não faz parte dos arquivos estáticos.

A documentação está em [http://localhost:5173/api/docs](http://localhost:5173/api/docs), e o documento OpenAPI em `/openapi.json` também é encaminhado à API para carregar o Swagger.

## Comportamento

- Sem dados fictícios, filtros de registros, rankings ou cálculos financeiros no navegador. Cada busca envia os filtros à API, que executa a consulta no PostgreSQL.
- Consultas GET carregam automaticamente ao abrir, quando os campos obrigatórios estão válidos. A área Pagamentos abre em Consultar pagamentos e lista todos os pagamentos sem filtros. Consultas com datas ou identificadores obrigatórios aguardam o preenchimento.
- Digitar dispara uma nova consulta após 350 ms sem alterações; selecionar opções ou datas atualiza imediatamente. Limpar filtros restaura os valores iniciais e consulta novamente. O botão de consulta continua disponível para atualização manual imediata.
- Os campos continuam editáveis durante a consulta. A tabela anterior permanece visível, identificada como em atualização, até a chegada do novo resultado. Alterar filtros ou sair da operação cancela a requisição pendente e descarta respostas antigas. A digitação não altera as regras dos filtros: IDs continuam usando igualdade no SQL.
- A espera reduz a frequência de requisições; abortar no navegador não garante interromper uma query já iniciada no servidor. As rotas atuais retornam todos os registros correspondentes, sem paginação. Para grandes volumes, é recomendável adicionar paginação no servidor e avaliar índices com os planos reais das consultas.
- Campos vazios são omitidos. O cliente envia somente os parâmetros aceitos pela rota, respeitando query, path e JSON body. Resultados mantêm as linhas e a ordem retornadas pelo back-end.
- Datas, moedas e booleanos recebem somente formatação de exibição.
- Respostas vazias, falhas HTTP/validação e indisponibilidade aparecem na interface. A última URL executada aparece junto ao resultado.
- Alterações exigem revisão dos parâmetros antes do envio. RF3 e a inserção RF8 usam POST; não são chamados automaticamente nem repetidos pelo cliente.
- As 17 operações expostas nos quatro roteadores estão disponíveis. RF8 inclui consulta e inserção de pagamentos; o saldo devedor é consultado pelo RF2.
- Inserção RF8: `POST /users/rf8-inserir-pagamento`, com `idreserva`, `valor_pagamento`, `tipo_pagamento`, `forma_pagamento` e `datahora_pagamento` como query parameters obrigatórios. A data usa `YYYY-MM-DD`. O valor é obrigatório, em reais, com mínimo de R$ 0,01 e até duas casas decimais. É enviado em `valor_pagamento` e exibido como moeda na revisão.
- Layout desktop a partir de 1180 px. Google Fonts é opcional, com fallback de sistema.

Os contratos dos formulários estão em [operations.ts](./src/operations.ts), o transporte em [api.ts](./src/api.ts) e a apresentação em [main.tsx](./src/main.tsx).

O teste de contratos exige a API e a carga de exemplo disponíveis; compara as 17 operações com o OpenAPI e executa 9 consultas reais. Os testes de transporte usam respostas simuladas, sem alterar o banco.
