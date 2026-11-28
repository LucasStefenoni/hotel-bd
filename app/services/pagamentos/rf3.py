from datetime import date

import asyncpg


async def rf3_atualizar_multa(
    conn: asyncpg.Connection,
    reserva_id: int,
    data_cancelamento: date,
) -> bool:
    sql = """
        UPDATE conta AS c
        SET valor_multa = COALESCE(c.valor_multa, 0) + q.preco_diaria * (r.check_out - r.check_in) * 0.5
        FROM reserva AS r
        JOIN quarto AS q ON q.num_id = r.quarto_id
        WHERE c.reserva_id = r.id
          AND r.id = $1
          AND r.check_in >= $2
          AND r.situacao = 'CANCELADO'
        Returning r.check_in
    """
    resultado = await conn.fetchval(sql, reserva_id, data_cancelamento)
    return resultado is not None
