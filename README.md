# Hotel BD

O [compose.yaml](compose.yaml) sobe toda a aplicação de uma vez: **PostgreSQL 17** (`db`), **API FastAPI** (`api`) e **frontend React** (`frontend`). O frontend é compilado em um estágio Node.js e servido pelo Nginx, que encaminha as chamadas `/api` à API pela rede interna `hotel_net` do Docker.

## Ferramentas necessárias

Para rodar o projeto completo com Docker, você precisa ter instalado na máquina:

- **Git** (opcional, caso vá clonar o repositório)
- **Docker Engine** (ou **Docker Desktop** no Windows/macOS)
- **Docker Compose**:
  - **Compose v2** (`docker compose` — recomendado, já incluído no Docker Desktop e no pacote `docker-compose-plugin` no Linux), **ou**
  - **Compose v1** (`docker-compose` — neste caso, use `-f compose.yaml` nos comandos, pois a v1 procura `docker-compose.yml` por padrão).

> Não é necessário instalar Python, Node.js ou PostgreSQL localmente para rodar o projeto pelo Docker.

## Preparar permissão do Docker no Linux (se necessário)

No Linux, caso ao rodar comandos do Docker apareça erro de permissão no socket (`/var/run/docker.sock` / `Permission denied`), adicione seu usuário ao grupo `docker` e recarregue a sessão:

```bash
sudo usermod -aG docker $USER
newgrp docker
```

Se preferir, você também pode encerrar a sessão e fazer login novamente para aplicar o grupo `docker`.

## Subir a aplicação

1. Abra um terminal na pasta raiz do projeto (onde está o [`compose.yaml`](compose.yaml)).
2. Confira a versão instalada do Compose e suba os três serviços (`db`, `api` e `frontend`). Use sem `-d` se quiser ver os logs e os links de acesso direto no terminal (encerre com `Ctrl+C`), ou com `-d` para rodar em segundo plano:

   **Com Docker Compose v2:**

   ```bash
   docker compose version
   docker compose up --build
   # ou em segundo plano:
   # docker compose up -d --build
   ```

   **Com `docker-compose` v1:**

   ```bash
   docker-compose --version
   docker-compose -f compose.yaml up --build
   # ou em segundo plano:
   # docker-compose -f compose.yaml up -d --build
   ```

3. Aguarde os healthchecks ficarem saudáveis (`db` → `api` → `frontend`). Depois, acesse:
   - **Frontend:** [http://localhost:5173](http://localhost:5173)
   - **Documentação da API (via Nginx):** [http://localhost:5173/api/docs](http://localhost:5173/api/docs)
   - **Documentação da API (direta):** [http://localhost:8000/docs](http://localhost:8000/docs)

Confira o status com `docker compose ps` (ou `docker-compose -f compose.yaml ps`) e os logs com `docker compose logs -f frontend api db` (ou `docker-compose -f compose.yaml logs -f frontend api db`). Após alterações no código, execute novamente com `--build` para reconstruir as imagens.

Na primeira inicialização, o PostgreSQL executa o [`ScriptDDL.sql`](scriptsSQL/ScriptDDL.sql) para criar as tabelas e depois o [`PopularDB.sql`](scriptsSQL/PopularDB.sql) para inserir os dados fictícios. O volume `hotel_data` guarda os dados entre reinícios. A carga automática roda apenas quando o volume está vazio.

## Conferir a carga

Verifique se o PostgreSQL já aceita conexões TCP (substitua `docker compose` por `docker-compose -f compose.yaml` se estiver na v1):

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


