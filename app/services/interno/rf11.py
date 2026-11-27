from datetime import date
import asyncpg
from fastapi import HTTPException, status


ORIGENS_VALIDAS = {"FRIGOBAR", "RESTAURANTE", "PISCINA", "LOUNGE"}


async def rf11_itens_mais_consumidos(
    conn: asyncpg.Connection,
    data_inicio: date,
    data_fim: date,
    origem: str | None = None,
) -> list[dict]:
    if data_inicio > data_fim:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A data de início não pode ser maior que a data de fim.",
        )

    origem_normalizada = origem.upper() if origem else None
    if origem_normalizada and origem_normalizada not in ORIGENS_VALIDAS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Origem inválida. Use: FRIGOBAR, RESTAURANTE, PISCINA ou LOUNGE.",
        )

    sql = """
        SELECT
            nome,
            origem,
            COUNT(*) AS quantidade_consumida,
            COALESCE(SUM(valor), 0) AS valor_total
        FROM ITENS
        WHERE data_hora_consumo::DATE BETWEEN $1 AND $2
          AND ($3::VARCHAR IS NULL OR origem = $3)
        GROUP BY nome, origem
        ORDER BY quantidade_consumida DESC, valor_total DESC
    """

    rows = await conn.fetch(sql, data_inicio, data_fim, origem_normalizada)
    return [dict(row) for row in rows]