from datetime import date

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query
from app.dependencies.db import get_conn
from app.services import pagamentos
from app.services.pagamentos.rf2 import (
    rf2_valor_quarto,
    rf2_valor_saldo_devedor_sem_diaria,
)
from app.services.pagamentos.rf3 import rf3_atualizar_multa
from app.services.pagamentos.rf8 import rf8_buscar_pagamentos
from app.services.pagamentos.rf8 import rf8_verificar_saldo_devedor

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


@router.get("/rf3-verificar-multa")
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

@router.get("/rf8-verificar-saldo-devedor")
async def verificar_saldo_devedor(
    hospede_id: str | None = Query(default=None, pattern=r"^\d{11}$", description="CPF do hóspede responsável, com 11 dígitos"),
    reserva_id: int | None = None,
    conn: asyncpg.Connection = Depends(get_conn),
):
    saldo = await rf8_verificar_saldo_devedor(conn=conn, reserva_id=reserva_id, hospede_id=hospede_id)
    if saldo is None:
        raise HTTPException(status_code=404, detail="Saldo devedor não encontrado.")
    return {"saldo_devedor": saldo}
