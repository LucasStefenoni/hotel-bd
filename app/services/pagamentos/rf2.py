from numbers import Number

import asyncpg
from fastapi import HTTPException, status

async def rf2_valor_quarto(conn: asyncpg.Connection, user_id: int) -> Number | None:
    sql = """
            SELECT Preco_diaria, Check_in, Check_out
            FROM RESERVA AS R JOIN QUARTO AS Q ON R.NUM_ID = Q.NUM_ID
            WHERE NUM_ID = $1
        """
    row = await conn.fetchrow(sql, user_id)
    if row is not None:
        return row["Preco_diaria"] * (row["Check_in"] - row["Check_out"])
    return None



async def rf2_valor_saldo_devedor_sem_diaria(conn: asyncpg.Connection, user_id: int) -> Number | None:
    sql = """
    SELECT SUM(I.valor) AS Valores_itens, SUM(P.valor) AS Valores_pagamentos, C.Valor_multa
    FROM Conta AS C join Item AS I ON C.Reserva_ID = I.Conta_Reserva_ID
    JOIN Pagamento AS P ON C.Reserva_ID = P.Conta_Reserva_ID
    WHERE Reserva_ID = $1 AND Status = 'Aberto'
    """
    row = await conn.fetchrow(sql, user_id)
    if row is not None:
        return row["Valores_itens"] - row["Valores_pagamentos"] + row["Valor_multa"]     
    return None

