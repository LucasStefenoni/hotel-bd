from datetime import date
import asyncpg
from fastapi import HTTPException, status

async def rf9_taxa_media_ocupacao(
    conn: asyncpg.Connection,
    data_inicio: date,
    data_fim: date,
) -> float:
    if data_inicio >= data_fim:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A data de início deve ser menor que a data de fim.",
        )

    dias_periodo = (data_fim - data_inicio).days

    sql = """
        SELECT
            (SELECT COUNT(*) FROM QUARTO) AS total_quartos,
            (
                SELECT COALESCE(SUM(LEAST(Check_out, $2) - GREATEST(Check_in, $1)), 0)
                FROM RESERVA
                WHERE Situacao <> 'CANCELADO'
                  AND Check_in < $2
                  AND Check_out > $1
            ) AS diarias_ocupadas
    """
    row = await conn.fetchrow(sql, data_inicio, data_fim)

    total_quartos = row["total_quartos"]
    if total_quartos == 0:
        return 0.0

    capacidade_total = total_quartos * dias_periodo
    taxa = (row["diarias_ocupadas"] / capacidade_total) * 100

    return round(taxa, 2)