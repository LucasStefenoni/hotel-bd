from datetime import date, timedelta
import asyncpg
from fastapi import HTTPException, status

async def rf9_taxa_media_ocupacao(
    conn: asyncpg.Connection,
    data_inicio: date,
    data_fim: date,
) -> float:
    if data_inicio > data_fim:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A data de início não pode ser maior que a data de fim.",
        )

    # Trata data_fim como inclusiva (ex: 01/11 a 01/11 = 1 dia; 01/11 a 30/11 = 30 dias)
    fim_exclusivo = data_fim + timedelta(days=1)
    dias_periodo = (fim_exclusivo - data_inicio).days

    sql = """
        SELECT
            (SELECT COUNT(*) FROM QUARTO) AS total_quartos,
            (
                SELECT COALESCE(
                    SUM(GREATEST(LEAST(Check_out, $2) - GREATEST(Check_in, $1), 0)),
                    0
                )
                FROM RESERVA
                WHERE UPPER(Situacao) <> 'CANCELADO'
                  AND Check_out > Check_in
                  AND Check_in < $2
                  AND Check_out > $1
            ) AS diarias_ocupadas
    """
    row = await conn.fetchrow(sql, data_inicio, fim_exclusivo)

    total_quartos = row["total_quartos"]
    if total_quartos == 0:
        return 0.0

    capacidade_total = total_quartos * dias_periodo
    taxa = (row["diarias_ocupadas"] / capacidade_total) * 100

    return round(taxa, 2)