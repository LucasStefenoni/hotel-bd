from datetime import datetime
from numbers import Number
from typing import Optional
import asyncpg

from fastapi import HTTPException, status

#   cada uma das variaveis serve para buscar o pagamento a partir deles,
#   podendo juntar varios para encontrar um pagamento especifico, ou nao passar algum,
#   o que vai trazer todos os pagamentos
# 
#   O datetime eh utilizado para buscar pagamentos a partir de uma data especifica,
#   sendo retornados em ordem crescente
#
async def rf8_buscar_pagamentos(
        conn: asyncpg.Connection,
        idpag: Optional[int] = None,
        idreserva: Optional[int] = None,
        tipo_pagamento: Optional[str] = None,
        forma_pagamento: Optional[str] = None,
        datahora_pagamento: Optional[datetime] = None
    
    ) -> list[asyncpg.Record]:
    sql = """
        SELECT *
        FROM Pagamento
    """
    condicoes = []
    parametros = []
    if idpag is not None:

        parametros.append(idpag)
        condicoes.append(f"P.ID = ${len(parametros)}")
    
    if idreserva is not None:
        parametros.append(idreserva)
        condicoes.append(f"P.Conta_Reserva_ID = ${len(parametros)}")
    if(tipo_pagamento != None):
        parametros.append(tipo_pagamento)
        condicoes.append(f"P.Tipo = ${len(parametros)}")
    if(forma_pagamento != None):
        parametros.append(forma_pagamento)
        condicoes.append(f"P.Forma = ${len(parametros)}")
    if(datahora_pagamento != None):
        parametros.append(datahora_pagamento)
        condicoes.append(f"P.Data_Hora_Pag >= ${len(parametros)}")

    if condicoes:
        sql += "AS P WHERE " + " AND ".join(condicoes)

    if datahora_pagamento is not None:
        sql += " ORDER BY P.Data_Hora_Pag ASC"

    return await conn.fetch(sql, *parametros)

async def rf8_inserir_pagamento(
        conn: asyncpg.Connection,
        idreserva: int,
        tipo_pagamento: str,
        forma_pagamento: str,
        datahora_pagamento: datetime,
    ) -> None:
    if forma_pagamento not in ["DINHEIRO", "CREDITO", "DEBITO", "PIX"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Forma de pagamento inválido. Os tipos válidos são: DINHEIRO, CREDITO, DEBITO, PIX.",
        )

    if tipo_pagamento not in ["BONIFICACAO", "NORMAL", "ADIANTAMENTO"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tipo de pagamento inválido. Os tipos válidos são: BONIFICACAO, NORMAL, ADIANTAMENTO.",
        )
    sql = """
        INSERT INTO Pagamento (Conta_Reserva_ID, Tipo, Forma, Data_Hora_Pag)
        VALUES ($1, $2, $3, $4)
    """
    await conn.execute(sql, idreserva, tipo_pagamento, forma_pagamento, datahora_pagamento)
