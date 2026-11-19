from numbers import Number

import asyncpg
from fastapi import HTTPException, status

async def rf2_valor_quarto(conn: asyncpg.Connection, user_id: int) -> Number | None:
    sql = """
            SELECT Preco_diaria, Check_in, Check_out, Valor_Multa
            FROM RESERVA AS R JOIN QUARTO AS Q ON R.NUM_ID = Q.NUM_ID
            WHERE NUM_ID = $1
        """
    row = await conn.fetchrow(sql, user_id)
    if row is not None:
        return row["Preco_diaria"] * (row["Check_in"] - row["Check_out"]) + row["Valor_Multa"]
    return None



async def rf2_valor_itens_consumidos(conn: asyncpg.Connection, user_id: int) -> Number | None:
    sql = """
    SELECT SUM(valor) AS Preço
    FROM ITENS
    WHERE NUM_ID = $1 AND NOT EXISTS (
        SELECT * FROM RESERVA JOIN QUARTO
        
    """
    row = await conn.fetchrow(sql, user_id)
    if row is not None:
        return row["Preço"]
    return None


async def rf2_valor_ja_pago(conn: asyncpg.Connection, user_id: int) -> Number | None:
    sql = """
    SELECT SUM(valor) AS Valor_Pago
    FROM PAGAMENTOS
    WHERE Reserva_ID = $1 AND Status = 'Aprovado'
    """
    row = await conn.fetchrow(sql, user_id)
    if row is not None:
        return row["Valor_Pago"]
    return None