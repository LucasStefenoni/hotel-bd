from datetime import date

import asyncpg
from fastapi import APIRouter, Depends, Query
from app.dependencies.db import get_conn
from app.services import pagamentos

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/rf2-calcular-reserva")
async def calcular_reserva(
    id: int,
    conn: asyncpg.Connection = Depends(get_conn),
):
    valor_quarto = await pagamentos.rf2_valor_quarto(
        conn=conn,
        user_id = id
    )
    valor_pendente = await pagamentos.rf2_valor_saldo_devedor_sem_diaria(
            conn=conn,
            user_id = id
    )
    return {
        "user_id": id,
        "valor_quarto": valor_quarto,
        "valor_saldo_devedor": valor_pendente,
        "total": valor_quarto + valor_pendente,
    }


@router.get("/rf3-verificar-multa")
async def verificar_multa(
    id: int,
    conn: asyncpg.Connection = Depends(get_conn),
):  
    return await pagamentos.rf3_atualizar_multa(
        conn=conn,
        user_id = id,
        date = date.today()
    )

@router.get("/rf8-buscar-pagamentos")
async def buscar_pagamentos(
    idpag: int | None = None,
    idreserva: int | None = None,
    tipo_pagamento: str | None = None,
    forma_pagamento: str | None = None,
    datahora_pagamento: date | None = None,
    conn: asyncpg.Connection = Depends(get_conn),
):
    # Implement the logic for managing payments here
    return await pagamentos.rf8_buscar_pagamentos(
        conn=conn,
        idpag = idpag,
        idreserva = idreserva,
        tipo_pagamento = tipo_pagamento,
        forma_pagamento = forma_pagamento,
        datahora_pagamento = datahora_pagamento

    )