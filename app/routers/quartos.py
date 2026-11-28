import asyncpg
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.dependencies.db import get_conn
from app.services.locacao.rf1 import rf1_disponibilidade_atual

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
