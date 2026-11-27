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

QUERY_DISPONIBILIDADE_PERIODO = """
WITH Disponibilidade_Periodo AS (
    SELECT
        Q.Tipo_Quarto AS Categoria,
        COUNT(*) AS Total_Quartos,
        COUNT(CASE
            WHEN Q.STATUS <> 'MANUTENCAO'
             AND NOT EXISTS (
                 SELECT 1
                 FROM RESERVA R
                 WHERE R.Quarto_ID = Q.NUM_ID
                   AND R.Situacao IN ('RESERVADO', 'EM ANDAMENTO')
                   AND R.Check_in < $2::DATE
                   AND R.Check_out > $1::DATE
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
        ELSE 'HÁ DISPONIBILIDADE'
    END AS Alerta_Disponibilidade
FROM Disponibilidade_Periodo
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
    if check_out <= check_in:
        raise HTTPException(
            status_code=400,
            detail="ERRO: DATA DO CHECK-IN MAIOR QUE A DATA DO CHEK-OUT",
        )

    try:
        rows = await conn.fetch(
            QUERY_DISPONIBILIDADE_PERIODO,
            check_in,
            check_out,
        )
        return [dict(row) for row in rows]
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao consultar o banco de dados: {exc}",
        ) from exc
