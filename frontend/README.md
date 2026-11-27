# Prévia desktop do hotel

Estudo visual local com React, TypeScript e Vite. Inclui Visão geral, Reservas e detalhes de reserva, com o tema Rosa & Pérola. Não realiza chamadas à API nem altera o banco.

## Executar

Na pasta `frontend`:

```sh
npm install
npm run dev
```

Abra o endereço informado pelo Vite. A navegação de Reservas usa `#reservas`.

```sh
npm run build
```

O build verifica os tipos e gera a versão estática em `dist/`.

## Escopo da avaliação

- Desktop a partir de 1180 px, com rolagem horizontal em janelas menores.
- Tema único Rosa & Pérola, com rosa queimado nos destaques, lateral profunda e superfícies peroladas.
- Navegação, abas, busca por hóspede/ID/quarto, filtros de categoria e situação, detalhes e fechamento com Escape.
- Tipografia remota opcional via Google Fonts; fontes do sistema são usadas se a conexão não estiver disponível.
- Data demonstrativa fixa: 27/11/2026. Os registros são uma amostra adaptada de [PopularDB.sql](../scriptsSQL/PopularDB.sql), e os valores são ilustrativos. Não representam uma consulta ao banco, cuja carga usa datas relativas à inicialização.
- Os três cartões mostram o inventário atual ilustrativo (10, 2 e 2 disponíveis), não disponibilidade futura. Os demais totais do painel representam o cenário completo da demonstração; a lista de Reservas exibe somente 10 registros.
- Os valores do detalhe demonstram a hierarquia visual do resumo financeiro. Tudo incluso não acrescenta cobrança de consumo. Canceladas exibem saldo zero neste estudo; regras reais dependem da API.

Após a avaliação visual, integrar disponibilidade e reservas, validar os cálculos financeiros e conectar ações. Não há criação de reservas, checkout, cancelamento, pagamentos ou status de quartos operacionais nesta prévia.
