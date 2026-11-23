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

async def rf8_verificar_saldo_devedor(conn: asyncpg.Connection, reserva_id: int | None, hospede_id: int | None) -> Number | None:
    if hospede_id is None and reserva_id is None:
        raise HTTPException(status_code=400, detail="É necessário fornecer pelo menos um ID de hóspede ou ID de reserva.")
    # consulta por reserva_id se fornecido, caso contrario consulta por hospede_id
    if reserva_id is not None:
        sql = """
            SELECT SUM(I.valor) AS Valores_itens, SUM(P.valor) AS Valores_pagamentos, C.Valor_multa
            FROM Conta AS C join itens AS I ON C.Reserva_ID = I.Conta_Reserva_ID
            JOIN Pagamento AS P ON C.Reserva_ID = P.Conta_Reserva_ID
            WHERE Reserva_ID = $1 AND Status = 'ABERTO'
            GROUP BY C.Reserva_ID
        """
        sql2 = """
            SELECT Preco_diaria, Check_in, Check_out
            FROM RESERVA AS R JOIN QUARTO AS Q ON R.Quarto_ID = Q.NUM_ID
            WHERE R.ID = $1
            """
        row = await conn.fetchrow(sql, reserva_id)
        row2 = await conn.fetchrow(sql2, reserva_id)
        
    # seleciona a partir de hospede_id, ja que nao existe reserva_id
    if hospede_id is not None and reserva_id is None:
        sql = """
        SELECT SUM(I.valor) AS Valores_itens, SUM(P.valor) AS Valores_pagamentos, C.Valor_multa
        FROM Conta AS C join itens AS I ON C.Reserva_ID = I.Conta_Reserva_ID
        JOIN Pagamento AS P ON C.Reserva_ID = P.Conta_Reserva_ID
        WHERE C.Reserva_ID = (SELECT Reserva_ID FROM Conta WHERE Hospede_ID = $1) AND Status = 'ABERTO'
        GROUP BY C.Reserva_ID
        """
        sql2 = """
            SELECT Preco_diaria, Check_in, Check_out
            FROM RESERVA AS R JOIN QUARTO AS Q ON R.Quarto_ID = Q.NUM_ID
            WHERE R.Reserva_ID = (SELECT Reserva_ID FROM Conta WHERE Hospede_ID = $1)
            """
        row = await conn.fetchrow(sql, hospede_id)
        row2 = await conn.fetchrow(sql2, hospede_id)
    
    if row is not None and row2 is not None:
        return row["Valores_itens"] - row["Valores_pagamentos"] + row["Valor_multa"] + row2["Preco_diaria"] * (row2["Check_in"] - row2["Check_out"])     
    return None