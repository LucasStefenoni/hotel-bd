from datetime import date

import asyncpg
from fastapi import HTTPException

QUERY_PROCESSAR_NAOCOMPARECIMENTO = """
WITH reservas_noshow AS (
    UPDATE RESERVA
    SET Situacao = 'CANCELADO'
    WHERE Situacao = 'RESERVADO'
      AND Check_in < COALESCE($1::DATE, CURRENT_DATE)
    RETURNING ID, Quarto_ID
),
liberar_quartos AS (
    UPDATE QUARTO
    SET STATUS = 'DISPONIVEL'
    WHERE NUM_ID IN (SELECT Quarto_ID FROM reservas_noshow)
      AND STATUS NOT IN ('OCUPADO', 'MANUTENCAO', 'LIMPEZA')
)
UPDATE CONTA C
SET Status = 'FECHADO',
    Valor_Multa = COALESCE((
        SELECT SUM(P.Valor)
        FROM PAGAMENTO P
        WHERE P.Conta_Reserva_ID = C.Reserva_ID
          AND P.Tipo = 'ADIANTAMENTO'
    ), 0)
WHERE C.Reserva_ID IN (SELECT ID FROM reservas_noshow)
  AND C.Status <> 'ESTORNADO';
"""


async def rf5_processar_naocomparecimento(
    conn: asyncpg.Connection,
    data_referencia: date | None = None,
) -> str:
    try:
        async with conn.transaction():
            await conn.execute(QUERY_PROCESSAR_NAOCOMPARECIMENTO, data_referencia)
        if data_referencia is None:
            return "CURRENT_DATE (data atual do banco)"
        return data_referencia.isoformat()
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao processar não comparecimento no banco de dados: {exc}",
        ) from exc
