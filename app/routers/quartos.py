from datetime import date

import asyncpg
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field

from app.dependencies.db import get_conn
from app.services.quartos.rf1 import (
    rf1_disponibilidade_atual,
    rf1_disponibilidade_periodo,
)

router = APIRouter(prefix="/quartos", tags=["quartos (RF1)"])


class DisponibilidadeCategoria(BaseModel):
    categoria: str = Field(serialization_alias="CATEGORIA")
    total_quartos: int = Field(serialization_alias="QUARTOS TOTAIS")
    quartos_sobrando: int = Field(serialization_alias="QUARTOS SOBRANDO")
    alerta_disponibilidade: str = Field(serialization_alias="DISPONIBILIDADE")


@router.get(
    "/disponibilidade",
    response_model=list[DisponibilidadeCategoria],
    summary="Consulta a disponibilidade atual de quartos por categoria",
)
async def consultar_disponibilidade_atual(
    conn: asyncpg.Connection = Depends(get_conn),
):
    return await rf1_disponibilidade_atual(conn=conn)


@router.get(
    "/disponibilidade/periodo",
    response_model=list[DisponibilidadeCategoria],
    summary="Consulta a disponibilidade de quartos por categoria em um período",
)
async def consultar_disponibilidade_periodo(
    check_in: date = Query(
        ...,
        description="Data de check-in (YYYY-MM-DD)",
        examples=["2026-12-10"],
    ),
    check_out: date = Query(
        ...,
        description="Data de check-out (YYYY-MM-DD)",
        examples=["2026-12-15"],
    ),
    conn: asyncpg.Connection = Depends(get_conn),
):
    return await rf1_disponibilidade_periodo(
        conn=conn,
        check_in=check_in,
        check_out=check_out,
    )
