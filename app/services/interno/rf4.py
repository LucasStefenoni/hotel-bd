from datetime import date, timedelta
import asyncpg
from fastapi import HTTPException, status


async def rf4_calcular_manutencao(
    conn: asyncpg.Connection,
    quarto_id: int,
    limite_dias_uso: int = 15,
) -> date:
    if limite_dias_uso <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O limite de dias de uso deve ser maior que zero.",
        )

    sql_consulta = """
        SELECT
            Q.num_id,
            COALESCE(SUM(R.check_out - R.check_in), 0) AS dias_usados,
            MAX(R.check_out) AS ultimo_checkout
        FROM QUARTO AS Q
        LEFT JOIN RESERVA AS R
            ON Q.num_id = R.quarto_id
            AND R.situacao IN ('FINALIZADO', 'EM ANDAMENTO')
            AND R.check_out > R.check_in
        WHERE Q.num_id = $1
        GROUP BY Q.num_id
    """

    row = await conn.fetchrow(sql_consulta, quarto_id)

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Quarto {quarto_id} não encontrado.",
        )

    dias_usados = row["dias_usados"]
    ultimo_checkout = row["ultimo_checkout"]
    hoje = date.today()

    data_base = max(hoje, ultimo_checkout) if ultimo_checkout else hoje

    if dias_usados >= limite_dias_uso:
        nova_data_man = data_base + timedelta(days=1)
    else:
        dias_restantes = limite_dias_uso - dias_usados
        nova_data_man = data_base + timedelta(days=dias_restantes)

    sql_update = """
        UPDATE QUARTO
        SET DATA_MAN = $1
        WHERE NUM_ID = $2
    """

    await conn.execute(sql_update, nova_data_man, quarto_id)

    return nova_data_man