from datetime import date
import asyncpg
from fastapi import HTTPException, status


async def rf10_tipos_quartos_mais_reservados(
    conn: asyncpg.Connection,
    data_inicio: date,
    data_fim: date,
) -> list[dict]:
    if data_inicio > data_fim:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A data de início não pode ser maior que a data de fim.",
        )

    sql = """
        SELECT
            Q.tipo_quarto,
            COUNT(R.id) AS total_reservas
        FROM QUARTO AS Q
        LEFT JOIN RESERVA AS R
            ON Q.num_id = R.quarto_id
            AND R.situacao <> 'CANCELADO'
            AND R.check_in <= $2
            AND R.check_out >= $1
        GROUP BY Q.tipo_quarto
        ORDER BY total_reservas DESC
    """

    rows = await conn.fetch(sql, data_inicio, data_fim)
    return [dict(row) for row in rows]