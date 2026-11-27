from datetime import date

import asyncpg
from fastapi import HTTPException


async def rf6_cancelar_reservas(
    conn: asyncpg.Connection,
    data_inicio: date | None,
    data_fim: date | None,
    categoria: str | None,
    reserva_id: int | None,
    estornar: bool,
) -> None:
    try:
        async with conn.transaction():
            await conn.execute(
                """
                CALL cancelar_reservas(
                    $1::DATE,
                    $2::DATE,
                    $3::VARCHAR,
                    $4::INT,
                    $5::BOOLEAN
                );
                """,
                data_inicio,
                data_fim,
                categoria,
                reserva_id,
                estornar,
            )
    except asyncpg.RaiseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao executar cancelamento no banco de dados: {exc}",
        ) from exc


async def rf6_realizar_checkin(
    conn: asyncpg.Connection,
    reserva_id: int,
    forma_pagamento: str,
) -> None:
    try:
        async with conn.transaction():
            await conn.execute(
                "CALL realizar_checkin($1::INT, $2::VARCHAR);",
                reserva_id,
                forma_pagamento,
            )
    except asyncpg.RaiseError as exc:
        mensagem = str(exc)
        status_code = 404 if "NÃO ENCONTRADA" in mensagem.upper() else 400
        raise HTTPException(status_code=status_code, detail=mensagem) from exc
    except asyncpg.ForeignKeyViolationError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Violação de integridade (verifique se a CONTA da reserva já existe): {exc}",
        ) from exc
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao executar check-in no banco de dados: {exc}",
        ) from exc


async def rf6_realizar_checkout(
    conn: asyncpg.Connection,
    reserva_id: int,
    forma_pagamento: str,
) -> None:
    try:
        async with conn.transaction():
            await conn.execute(
                "CALL realizar_checkout($1::INT, $2::VARCHAR);",
                reserva_id,
                forma_pagamento,
            )
    except asyncpg.RaiseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except asyncpg.ForeignKeyViolationError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Violação de integridade (verifique se a CONTA da reserva existe): {exc}",
        ) from exc
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao executar check-out no banco de dados: {exc}",
        ) from exc


async def rf6_consultar_reservas_periodo(
    conn: asyncpg.Connection,
    data_inicio: date | None,
    data_fim: date | None,
    categoria: str | None,
) -> list[dict]:
    try:
        rows = await conn.fetch(
            "SELECT * FROM consultar_reservas_periodo($1::DATE, $2::DATE, $3::VARCHAR);",
            data_inicio,
            data_fim,
            categoria,
        )
        return [dict(row) for row in rows]
    except asyncpg.RaiseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao consultar o banco de dados: {exc}",
        ) from exc
