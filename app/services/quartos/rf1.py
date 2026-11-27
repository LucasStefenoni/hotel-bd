from datetime import date

import asyncpg
from fastapi import HTTPException

QUERY_DISPONIBILIDADE_ATUAL = """
WITH Disponibilidade_Categoria AS (
    SELECT
        Q.Tipo_Quarto AS Categoria,
        COUNT(*) AS Total_Quartos,
        COUNT(CASE
            WHEN Q.STATUS = 'DISPONIVEL'
             AND NOT EXISTS (
                 SELECT 1
                 FROM RESERVA R
                 WHERE R.Quarto_ID = Q.NUM_ID
                   AND R.Situacao IN ('RESERVADO', 'EM ANDAMENTO')
                   AND CURRENT_DATE >= R.Check_in
                   AND CURRENT_DATE < R.Check_out
             ) THEN 1
        END) AS Quartos_Sobrando
    FROM QUARTO Q
    GROUP BY Q.Tipo_Quarto
)
SELECT
    Categoria,
    Total_Quartos,
    Quartos_Sobrando,
    CASE Quartos_Sobrando
        WHEN 0 THEN 'TODOS OS QUARTOS DESSA CATEGORIA ESTÃO OCUPADOS'
        WHEN 1 THEN 'ATENÇÃO: APENAS 1 QUARTO DESSA CATEGORIA SOBRANDO'
        WHEN 2 THEN 'ATENÇÃO: APENAS 2 QUARTOS DESSA CATEGORIA SOBRANDO'
        ELSE 'DISPONIBILIDADE NORMAL'
    END AS Alerta_Disponibilidade
FROM Disponibilidade_Categoria
ORDER BY Quartos_Sobrando ASC;
"""


async def rf1_disponibilidade_atual(conn: asyncpg.Connection) -> list[dict]:
    try:
        rows = await conn.fetch(QUERY_DISPONIBILIDADE_ATUAL)
        return [dict(row) for row in rows]
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao consultar o banco de dados: {exc}",
        ) from exc


async def rf1_disponibilidade_periodo(
    conn: asyncpg.Connection,
    check_in: date,
    check_out: date,
) -> list[dict]:
    try:
        rows = await conn.fetch(
            "SELECT * FROM verificar_disponibilidade_periodo($1::DATE, $2::DATE);",
            check_in,
            check_out,
        )
        return [dict(row) for row in rows]
    except asyncpg.RaiseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao consultar o banco de dados: {exc}",
        ) from exc
