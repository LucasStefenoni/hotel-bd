from datetime import date
from decimal import Decimal
from typing import Literal

import asyncpg
from fastapi import APIRouter, Depends, Path, Query
from pydantic import BaseModel, Field

from app.dependencies.db import get_conn
from app.services.locacao.rf5 import rf5_processar_naocomparecimento
from app.services.locacao.rf6 import (
    rf6_cancelar_reservas,
    rf6_consultar_reservas_periodo,
    rf6_realizar_checkin,
    rf6_realizar_checkout,
)

router = APIRouter(prefix="/reservas", tags=["reservas (RF5 / RF6)"])


class RespostaNoShow(BaseModel):
    mensagem: str
    data_referencia: str


class CancelamentoRequest(BaseModel):
    data_inicio: date | None = None
    data_fim: date | None = None
    categoria: Literal["PADRAO", "PREMIUM", "PRESIDENCIAL"] | None = None
    reserva_id: int | None = None
    estornar: bool = True


class CheckinRequest(BaseModel):
    forma_pagamento: Literal["CREDITO", "DEBITO", "DINHEIRO", "PIX"]


class RespostaCheckin(BaseModel):
    MENSAGEM: str
    ID_RESERVA: int
    PAGAMENTO: str


class CheckoutRequest(BaseModel):
    forma_pagamento: Literal["CREDITO", "DEBITO", "DINHEIRO", "PIX"]


class RespostaCheckout(BaseModel):
    MENSAGEM: str
    ID_RESERVA: int
    PAGAMENTO: str


class ReservaPeriodo(BaseModel):
    reserva_id: int = Field(serialization_alias="ID DA RESERVA")
    hospede: str | None = Field(default=None, serialization_alias="HÓSPEDE")
    quarto: int = Field(serialization_alias="QUARTO")
    categoria: str = Field(serialization_alias="CATEGORIA")
    check_in: date = Field(serialization_alias="CHECK_IN")
    check_out: date = Field(serialization_alias="CHECK_OUT")
    situacao: str = Field(serialization_alias="SITUAÇÃO")
    valor_total_diarias: Decimal | None = Field(
        default=None, serialization_alias="VALOR_TOTAL_DIÁRIAS"
    )
    consumo_itens: Decimal = Field(serialization_alias="ITENS_CONSUMIDOS")
    total_pago: Decimal = Field(serialization_alias="TOTAL_PAGO")
    status_conta: str | None = Field(default=None, serialization_alias="CONTA")


@router.post(
    "/processar-naocomparecimento",
    response_model=RespostaNoShow,
    summary="Processa reservas com não comparecimento (no-show)",
)
async def executar_naocomparecimento(
    data_referencia: date | None = Query(
        default=None,
        description="Data de referência (YYYY-MM-DD). Se omitida, usa CURRENT_DATE.",
        examples=["2026-12-12"],
    ),
    conn: asyncpg.Connection = Depends(get_conn),
):
    data_usada = await rf5_processar_naocomparecimento(
        conn=conn,
        data_referencia=data_referencia,
    )
    return RespostaNoShow(
        mensagem="LIBERAÇÃO REALIZADA COM SUCESSO",
        data_referencia=data_usada,
    )


@router.post(
    "/cancelar",
    response_model=str,
    summary="Cancela uma ou mais reservas por ID, período e/ou categoria",
)
async def executar_cancelamento(
    dados: CancelamentoRequest,
    conn: asyncpg.Connection = Depends(get_conn),
):
    await rf6_cancelar_reservas(
        conn=conn,
        data_inicio=dados.data_inicio,
        data_fim=dados.data_fim,
        categoria=dados.categoria,
        reserva_id=dados.reserva_id,
        estornar=dados.estornar,
    )
    return "CANCELAMENTO PROCESSADO COM SUCESSO"


@router.post(
    "/{reserva_id}/checkin",
    response_model=RespostaCheckin,
    summary="Realiza o check-in de uma reserva e quita o saldo restante das diárias",
)
async def executar_checkin(
    reserva_id: int = Path(..., gt=0, description="ID da reserva", examples=[900017]),
    dados: CheckinRequest = ...,
    conn: asyncpg.Connection = Depends(get_conn),
):
    await rf6_realizar_checkin(
        conn=conn,
        reserva_id=reserva_id,
        forma_pagamento=dados.forma_pagamento,
    )
    return RespostaCheckin(
        MENSAGEM="CHECK-IN FEITO COM SUCESSO.",
        ID_RESERVA=reserva_id,
        PAGAMENTO=dados.forma_pagamento,
    )


@router.post(
    "/{reserva_id}/checkout",
    response_model=RespostaCheckout,
    summary="Realiza o check-out de uma reserva, quita itens/multas e envia o quarto para limpeza",
)
async def executar_checkout(
    reserva_id: int = Path(..., gt=0, description="ID da reserva", examples=[900011]),
    dados: CheckoutRequest = ...,
    conn: asyncpg.Connection = Depends(get_conn),
):
    await rf6_realizar_checkout(
        conn=conn,
        reserva_id=reserva_id,
        forma_pagamento=dados.forma_pagamento,
    )
    return RespostaCheckout(
        MENSAGEM="CHECK-OUT REALIZADO COM SUCESSO.",
        ID_RESERVA=reserva_id,
        PAGAMENTO=dados.forma_pagamento,
    )


@router.get(
    "/periodo",
    response_model=list[ReservaPeriodo],
    summary="Consulta reservas filtrando por ID, hóspede, situação, período e/ou categoria",
)
async def consultar_reservas_por_periodo(
    reserva_id: int | None = Query(
        default=None,
        gt=0,
        description="ID da reserva (opcional)",
        examples=[900013],
    ),
    hospede: str | None = Query(
        default=None,
        description="Nome do hóspede responsável (busca parcial, opcional)",
        examples=["Ana"],
    ),
    situacao: Literal["RESERVADO", "EM ANDAMENTO", "CANCELADO", "FINALIZADO"] | None = Query(
        default=None,
        description="Situação da reserva (opcional)",
    ),
    data_inicio: date | None = Query(
        default=None,
        description="Data inicial do período (YYYY-MM-DD)",
        examples=["2026-11-01"],
    ),
    data_fim: date | None = Query(
        default=None,
        description="Data final do período (YYYY-MM-DD)",
        examples=["2026-12-31"],
    ),
    categoria: Literal["PADRAO", "PREMIUM", "PRESIDENCIAL"] | None = Query(
        default=None,
        description="Categoria do quarto (opcional)",
    ),
    conn: asyncpg.Connection = Depends(get_conn),
):
    return await rf6_consultar_reservas_periodo(
        conn=conn,
        data_inicio=data_inicio,
        data_fim=data_fim,
        categoria=categoria,
        reserva_id=reserva_id,
        hospede=hospede,
        situacao=situacao,
    )
