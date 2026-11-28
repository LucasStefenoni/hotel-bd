from datetime import date
from decimal import Decimal
from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query
from app.dependencies.db import get_conn
from app.services.pagamentos.rf2 import (
    rf2_valor_quarto,
    rf2_valor_saldo_devedor_sem_diaria,
)
from app.services.pagamentos.rf3 import rf3_atualizar_multa
from app.services.pagamentos.rf8 import rf8_buscar_pagamentos, rf8_inserir_pagamento

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/rf2-calcular-reserva")
async def calcular_reserva(
    id: int,
    conn: asyncpg.Connection = Depends(get_conn),
):
    valor_quarto = await rf2_valor_quarto(conn=conn, user_id=id)
    if valor_quarto is None:
        raise HTTPException(status_code=404, detail="Reserva não encontrada.")

    valor_pendente = await rf2_valor_saldo_devedor_sem_diaria(conn=conn, user_id=id)
    return {
        "user_id": id,
        "valor_quarto": valor_quarto,
        "valor_saldo_devedor": valor_pendente,
        "total": valor_quarto + valor_pendente,
    }


@router.post("/rf3-verificar-multa")
async def verificar_multa(
    id: int,
    conn: asyncpg.Connection = Depends(get_conn),
) -> bool:
    return await rf3_atualizar_multa(
        conn=conn,
        reserva_id=id,
        data_cancelamento=date.today(),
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
    # implementação da lógica de busca de pagamentos com base nos parâmetros fornecidos
    return await rf8_buscar_pagamentos(
        conn=conn,
        idpag = idpag,
        idreserva = idreserva,
        tipo_pagamento = tipo_pagamento,
        forma_pagamento = forma_pagamento,
        datahora_pagamento = datahora_pagamento

    )

@router.post("/rf8-inserir-pagamento")
async def inserir_pagamento(
    idreserva: int,
    valor_pagamento: Annotated[Decimal, Query(gt=0, max_digits=15, decimal_places=2)],
    tipo_pagamento: str,
    forma_pagamento: str,
    datahora_pagamento: date,
    conn: asyncpg.Connection = Depends(get_conn),
):
    await rf8_inserir_pagamento(
        conn=conn,
        idreserva=idreserva,
        valor_pagamento=valor_pagamento,
        tipo_pagamento=tipo_pagamento,
        forma_pagamento=forma_pagamento,
        datahora_pagamento=datahora_pagamento
    )
    return {"message": "Pagamento inserido com sucesso."}
