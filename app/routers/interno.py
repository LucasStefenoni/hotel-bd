from datetime import date

import asyncpg
from fastapi import APIRouter, Depends

from app.dependencies.db import get_conn
from app.services.interno.rf4 import rf4_calcular_manutencao
from app.services.interno.rf7 import (
    rf7_atualizar_status,
    rf7_consultar_quartos,
    rf7_consultar_quartos_periodo,
)
from app.services.interno.rf9 import rf9_taxa_media_ocupacao
from app.services.interno.rf10 import rf10_tipos_quartos_mais_reservados
from app.services.interno.rf11 import rf11_itens_mais_consumidos

router = APIRouter(prefix="/interno", tags=["interno"])


@router.put("/rf4-calcular-manutencao")
async def calcular_manutencao(
    quarto_id: int,
    limite_dias_uso: int = 15,
    conn: asyncpg.Connection = Depends(get_conn),
):
    nova_data = await rf4_calcular_manutencao(
        conn=conn,
        quarto_id=quarto_id,
        limite_dias_uso=limite_dias_uso,
    )
    return {
        "quarto_id": quarto_id,
        "limite_dias_uso": limite_dias_uso,
        "nova_data_manutencao": nova_data,
    }


@router.put("/rf7-atualizar-status")
async def atualizar_status_quarto(
    quarto_id: int,
    novo_status: str,
    conn: asyncpg.Connection = Depends(get_conn),
):
    await rf7_atualizar_status(
        conn=conn,
        quarto_id=quarto_id,
        novo_status=novo_status,
    )
    return {
        "quarto_id": quarto_id,
        "novo_status": novo_status.strip().upper(),
        "detail": "Status atualizado com sucesso.",
    }


@router.get("/rf7-consultar-quartos")
async def consultar_quartos(
    situacao: str | None = None,
    categoria: str | None = None,
    conn: asyncpg.Connection = Depends(get_conn),
):
    return await rf7_consultar_quartos(
        conn=conn,
        situacao=situacao,
        categoria=categoria,
    )


@router.get("/rf7-consultar-quartos-periodo")
async def consultar_quartos_periodo(
    data_inicio: date,
    data_fim: date,
    situacao: str,
    categoria: str | None = None,
    conn: asyncpg.Connection = Depends(get_conn),
):
    return await rf7_consultar_quartos_periodo(
        conn=conn,
        data_inicio=data_inicio,
        data_fim=data_fim,
        situacao=situacao,
        categoria=categoria,
    )


@router.get("/rf9-taxa-media-ocupacao")
async def taxa_media_ocupacao(
    data_inicio: date,
    data_fim: date,
    conn: asyncpg.Connection = Depends(get_conn),
):
    taxa = await rf9_taxa_media_ocupacao(
        conn=conn,
        data_inicio=data_inicio,
        data_fim=data_fim,
    )
    return {
        "data_inicio": data_inicio,
        "data_fim": data_fim,
        "taxa_ocupacao_percentual": taxa,
    }


@router.get("/rf10-tipos-quartos-mais-reservados")
async def tipos_quartos_mais_reservados(
    data_inicio: date,
    data_fim: date,
    conn: asyncpg.Connection = Depends(get_conn),
):
    return await rf10_tipos_quartos_mais_reservados(
        conn=conn,
        data_inicio=data_inicio,
        data_fim=data_fim,
    )


@router.get("/rf11-itens-mais-consumidos")
async def itens_mais_consumidos(
    data_inicio: date,
    data_fim: date,
    origem: str | None = None,
    conn: asyncpg.Connection = Depends(get_conn),
):
    return await rf11_itens_mais_consumidos(
        conn=conn,
        data_inicio=data_inicio,
        data_fim=data_fim,
        origem=origem,
    )