import datetime
from numbers import Number

import asyncpg
from fastapi import HTTPException, status

async def rf3_atualizar_multa(
        conn: asyncpg.Connection,
        reserva_id: int,
        data_cancelamento: datetime,
    ) -> None:
        sql = """
            UPDATE reserva
            SET valor_multa = valor_multa + (valor_reserva * 0.5)
            WHERE id = $1
              AND check_in >= $2
        """
        await conn.execute(sql, reserva_id, data_cancelamento)