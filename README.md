# Hotel BD

O Docker Compose sobe o PostgreSQL 17, a API FastAPI e o frontend React. O frontend é compilado em um estágio Node.js e servido pelo Nginx, que encaminha as chamadas à API pela rede interna do Docker.

## Subir a aplicação

1. Instale e inicie o Docker com o Compose. No Windows e no macOS, o Docker Desktop já inclui o Compose. No Linux, você também pode usar o Docker Engine com o plugin do Compose. [Guia de instalação](https://docs.docker.com/compose/install/)
2. Clone ou baixe este repositório e abra um terminal na pasta que contém o [`compose.yaml`](compose.yaml).
3. Confira a instalação e suba os três serviços em segundo plano.

   ```bash
   docker compose version
   docker compose up -d --build
   ```

Abra o frontend em [http://localhost:5173](http://localhost:5173). A documentação da API está em [http://localhost:5173/api/docs](http://localhost:5173/api/docs) e também diretamente em [http://localhost:8000/docs](http://localhost:8000/docs). Não é necessário executar Node.js ou Python na máquina para usar a aplicação pelo Docker.

Confira os serviços com `docker compose ps` e os logs com `docker compose logs frontend api db`. Após alterações no código, execute novamente `docker compose up -d --build` para reconstruir as imagens.

Na primeira inicialização, o PostgreSQL executa o [`ScriptDDL.sql`](scriptsSQL/ScriptDDL.sql) para criar as tabelas e depois o [`PopularDB.sql`](scriptsSQL/PopularDB.sql) para inserir os dados fictícios. O volume `hotel_data` guarda os dados entre reinícios. A carga automática roda apenas quando o volume está vazio.

## Conferir a carga

Verifique se o PostgreSQL já aceita conexões TCP.

```bash
docker compose exec -T db pg_isready -h 127.0.0.1 -U hotel -d hotel
```

Quando o comando retornar `accepting connections`, consulte a tabela `pagamento`. Logo após a carga inicial, o resultado esperado é `30`.

```bash
docker compose exec -T db psql -U hotel -d hotel -c "SELECT COUNT(*) FROM pagamento;"
```

Se o banco ainda estiver iniciando ou o contêiner tiver encerrado, veja os logs com `docker compose logs db`.

## Conectar ao banco

No DBeaver, no pgAdmin ou em outro cliente PostgreSQL, use estas credenciais de desenvolvimento local.

| Campo | Valor |
| --- | --- |
| Host | `127.0.0.1` |
| Porta | `5433` |
| Banco | `hotel` |
| Usuário | `hotel` |
| Senha | `hotel_local` |

### Rodar a API localmente

Para executar a API fora do Docker, suba somente o banco com `docker compose up -d db`. Se a API do Docker já estiver rodando, pare-a com `docker compose stop api` para liberar a porta 8000. Instale o [uv](https://docs.astral.sh/uv/getting-started/installation/) e crie um arquivo `.env` na raiz do projeto com a URL lida pela aplicação.

```dotenv
DATABASE_URL=postgresql://hotel:hotel_local@127.0.0.1:5433/hotel
```

Inicie a API. O `uv` prepara o ambiente Python e instala as dependências declaradas pelo projeto.

```bash
uv run --env-file .env fastapi dev
```

Abra [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) para acessar a documentação da API.

## Parar a aplicação ou recriar o banco

Para remover os contêineres e manter os dados no volume, execute `docker compose down`. Para subir novamente, use `docker compose up -d`.

Para voltar à carga inicial, execute os comandos abaixo. **O primeiro comando apaga os dados do banco local ao remover o volume.**

```bash
docker compose down --volumes
docker compose up -d
```


