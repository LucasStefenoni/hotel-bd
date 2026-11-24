from datetime import date

import asyncpg
from fastapi import HTTPException


async def rf5_processar_naocomparecimento(
    conn: asyncpg.Connection,
    data_referencia: date | None = None,
) -> str:
    try:
        async with conn.transaction():
            if data_referencia is None:
                await conn.execute("CALL processar_naocomparecimento();")
                return "CURRENT_DATE (data atual do banco)"
            await conn.execute(
                "CALL processar_naocomparecimento($1::DATE);",
                data_referencia,
            )
            return data_referencia.isoformat()
    except asyncpg.RaiseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao executar procedure no banco de dados: {exc}",
        ) from exc
