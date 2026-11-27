from datetime import date
import asyncpg
from fastapi import HTTPException, status

STATUS_VALIDOS = ["OCUPADO", "DISPONIVEL", "LIMPEZA", "MANUTENCAO"]

async def rf7_atualizar_status(
    conn: asyncpg.Connection,
    quarto_id: int,
    novo_status: str,
) -> None:
    novo_status = novo_status.upper()

    if novo_status not in STATUS_VALIDOS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Status inválido. Use: OCUPADO, DISPONIVEL, LIMPEZA ou MANUTENCAO.",
        )

    sql = """
        UPDATE QUARTO
        SET STATUS = $1
        WHERE NUM_ID = $2
    """
    resultado = await conn.execute(sql, novo_status, quarto_id)

    if resultado == "UPDATE 0":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Quarto {quarto_id} não encontrado.",
        )

async def rf7_consultar_quartos(
    conn: asyncpg.Connection,
    situacao: str | None = None,
    categoria: str | None = None,
) -> list[dict]:
    situacao = situacao.upper() if situacao else None
    categoria = categoria.upper() if categoria else None

    sql = """
        SELECT *
        FROM QUARTO
        WHERE STATUS = COALESCE($1, STATUS)
          AND Tipo_Quarto = COALESCE($2, Tipo_Quarto)
        ORDER BY NUM_ID
    """
    rows = await conn.fetch(sql, situacao, categoria)
    return [dict(r) for r in rows]

async def rf7_consultar_quartos_periodo(
    conn: asyncpg.Connection,
    data_inicio: date,
    data_fim: date,
    situacao: str,
    categoria: str | None = None,
) -> list[dict]:
    if data_inicio > data_fim:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A data de início não pode ser maior que a data de fim.",
        )

    situacao = situacao.upper()
    categoria = categoria.upper() if categoria else None

    if situacao == "LIMPEZA":
        return await rf7_consultar_quartos(conn, "LIMPEZA", categoria)

    if situacao == "OCUPADO":
        sql = """
            SELECT *
            FROM QUARTO
            WHERE NUM_ID IN (
                SELECT Quarto_ID
                FROM RESERVA
                WHERE Situacao <> 'CANCELADO'
                  AND Check_in <= $2
                  AND Check_out > $1
            )
              AND Tipo_Quarto = COALESCE($3, Tipo_Quarto)
            ORDER BY NUM_ID
        """
    elif situacao == "DISPONIVEL":
        sql = """
            SELECT *
            FROM QUARTO
            WHERE STATUS <> 'MANUTENCAO'
              AND (DATA_MAN IS NULL OR DATA_MAN NOT BETWEEN $1 AND $2)
              AND NUM_ID NOT IN (
                SELECT Quarto_ID
                FROM RESERVA
                WHERE Situacao <> 'CANCELADO'
                  AND Check_in <= $2
                  AND Check_out > $1
            )
              AND Tipo_Quarto = COALESCE($3, Tipo_Quarto)
            ORDER BY NUM_ID
        """
    elif situacao == "MANUTENCAO":
        sql = """
            SELECT *
            FROM QUARTO
            WHERE (DATA_MAN BETWEEN $1 AND $2 OR STATUS = 'MANUTENCAO')
              AND Tipo_Quarto = COALESCE($3, Tipo_Quarto)
            ORDER BY NUM_ID
        """
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Situação inválida. Use: OCUPADO, DISPONIVEL, LIMPEZA ou MANUTENCAO.",
        )

    rows = await conn.fetch(sql, data_inicio, data_fim, categoria)
    return [dict(r) for r in rows]