"""Integração HTTP/SQL com transação externa revertida em cada teste.

Defina HOTEL_TEST_DATABASE_URL para executar contra um banco de desenvolvimento.
Nenhum pagamento de teste permanece gravado.
"""

import os
import unittest
from decimal import Decimal

import asyncpg
import httpx
from fastapi import FastAPI

from app.dependencies.db import get_conn
from app.routers.pagamentos import router


@unittest.skipUnless(os.getenv("HOTEL_TEST_DATABASE_URL"), "Defina HOTEL_TEST_DATABASE_URL")
class InserirPagamentoTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.conn = await asyncpg.connect(os.environ["HOTEL_TEST_DATABASE_URL"])
        self.transaction = self.conn.transaction()
        await self.transaction.start()
        self.app = FastAPI()
        self.app.include_router(router)

        async def test_connection():
            yield self.conn

        self.app.dependency_overrides[get_conn] = test_connection
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=self.app, raise_app_exceptions=False),
            base_url="http://test",
        )

    async def asyncTearDown(self):
        await self.client.aclose()
        await self.transaction.rollback()
        await self.conn.close()

    async def insert(self, **overrides):
        params = {
            "idreserva": 900013,
            "valor_pagamento": "100",
            "tipo_pagamento": "NORMAL",
            "forma_pagamento": "PIX",
            "datahora_pagamento": "2026-11-28",
        }
        params.update(overrides)
        return await self.client.post("/users/rf8-inserir-pagamento", params=params)

    async def test_valores_informados_pelo_usuario(self):
        previous_max = (await self.conn.fetchval("SELECT MAX(id) FROM pagamento")) or 0
        response = await self.insert()
        self.assertEqual(response.status_code, 200, response.text)
        row = await self.conn.fetchrow("SELECT * FROM pagamento WHERE id > $1", previous_max)
        self.assertIsNotNone(row)
        self.assertEqual(row["conta_reserva_id"], 900013)
        self.assertEqual(row["valor"], Decimal("100.00"))
        self.assertEqual(row["tipo"], "NORMAL")
        self.assertEqual(row["forma"], "PIX")
        self.assertEqual(row["data_hora_pag"].isoformat(), "2026-11-28T00:00:00")

    async def test_centavos_nomes_e_ids_distintos(self):
        previous_max = (await self.conn.fetchval("SELECT MAX(id) FROM pagamento")) or 0
        for amount in ("0.01", "125.50"):
            response = await self.insert(
                valor_pagamento=amount, tipo_pagamento="Normal", forma_pagamento="Pix"
            )
            self.assertEqual(response.status_code, 200, response.text)
        rows = await self.conn.fetch("SELECT id, valor FROM pagamento WHERE id > $1 ORDER BY id", previous_max)
        self.assertEqual([row["valor"] for row in rows], [Decimal("0.01"), Decimal("125.50")])
        self.assertNotEqual(rows[0]["id"], rows[1]["id"])

    async def test_valores_invalidos_nao_gravam_pagamento(self):
        before = await self.conn.fetchval("SELECT COUNT(*) FROM pagamento")
        for amount in ("0", "-100", "1.001"):
            response = await self.insert(valor_pagamento=amount)
            self.assertEqual(response.status_code, 422, response.text)
        self.assertEqual(await self.conn.fetchval("SELECT COUNT(*) FROM pagamento"), before)

    async def test_conta_inexistente(self):
        response = await self.insert(idreserva=2147483647)
        self.assertEqual(response.status_code, 404, response.text)

    async def test_get_nao_executa_operacoes_de_escrita(self):
        for path in ("/users/rf8-inserir-pagamento", "/users/rf3-verificar-multa"):
            response = await self.client.get(path)
            self.assertEqual(response.status_code, 405, response.text)

    async def test_multa_aceita_post(self):
        response = await self.client.post(
            "/users/rf3-verificar-multa", params={"id": 2147483647}
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertFalse(response.json())

    async def test_primeiro_pagamento_recebe_id_um(self):
        # A tabela temporária vazia esconde a real somente nesta conexão.
        await self.conn.execute(
            "CREATE TEMP TABLE pagamento (LIKE public.pagamento INCLUDING ALL) ON COMMIT DROP"
        )
        response = await self.insert()
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(await self.conn.fetchval("SELECT id FROM pagamento"), 1)


if __name__ == "__main__":
    unittest.main()
