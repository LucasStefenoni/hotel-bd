from decimal import Decimal

import asyncpg
from fastapi import HTTPException


async def rf2_valor_quarto(conn: asyncpg.Connection, user_id: int) -> Decimal | None:
    sql = """
        SELECT q.preco_diaria * (r.check_out - r.check_in) AS valor_quarto
        FROM reserva AS r
        JOIN quarto AS q ON q.num_id = r.quarto_id
        WHERE r.id = $1
    """
    row = await conn.fetchrow(sql, user_id)
    if row is None:
        return None

    valor_quarto = row["valor_quarto"]
    if valor_quarto is None:
        raise HTTPException(status_code=409, detail="Quarto sem preço de diária cadastrado.")
    return valor_quarto


async def rf2_valor_saldo_devedor_sem_diaria(
    conn: asyncpg.Connection, user_id: int
) -> Decimal:
    sql = """
        SELECT c.valor_multa,
               (SELECT SUM(i.valor) FROM itens AS i
                WHERE i.conta_reserva_id = c.reserva_id) AS valores_itens,
               (SELECT SUM(p.valor) FROM pagamento AS p
                WHERE p.conta_reserva_id = c.reserva_id) AS valores_pagamentos
        FROM conta AS c
        JOIN reserva AS r ON r.id = c.reserva_id
        WHERE c.reserva_id = $1
          AND (
              c.status IN ('ABERTO', 'ESTORNADO')
              OR (
                  c.status = 'FECHADO'
                  AND COALESCE(c.valor_multa, 0) > 0
                  AND r.situacao = 'CANCELADO'
              )
          )
    """
    conta = await conn.fetchrow(sql, user_id)
    zero = Decimal(0)
    if conta is None:
        return zero

    valores_itens = conta["valores_itens"] or zero
    valores_pagamentos = conta["valores_pagamentos"] or zero
    valor_multa = conta["valor_multa"] or zero
    return valores_itens - valores_pagamentos + valor_multa
