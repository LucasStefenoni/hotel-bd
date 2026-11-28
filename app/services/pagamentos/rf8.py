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

async def rf8_verificar_saldo_devedor(
    conn: asyncpg.Connection,
    reserva_id: int | None,
    hospede_id: str | None,
) -> Number | None:
    if hospede_id is None and reserva_id is None:
        raise HTTPException(
            status_code=400,
            detail="É necessário fornecer pelo menos um CPF de hóspede ou ID de reserva.",
        )

    # Agrega consumos e pagamentos separadamente para não multiplicar valores
    # quando uma conta tem vários itens e vários pagamentos.
    sql = """
        SELECT SUM(
            Q.preco_diaria * (R.check_out - R.check_in)
            + COALESCE(C.valor_multa, 0)
            + COALESCE((SELECT SUM(I.valor) FROM itens I
                        WHERE I.conta_reserva_id = R.id), 0)
            - COALESCE((SELECT SUM(P.valor) FROM pagamento P
                        WHERE P.conta_reserva_id = R.id), 0)
        ) AS saldo_devedor
        FROM reserva R
        JOIN quarto Q ON Q.num_id = R.quarto_id
        JOIN conta C ON C.reserva_id = R.id
        WHERE C.status = 'ABERTO'
          AND (($1::INT IS NOT NULL AND R.id = $1)
               OR ($1::INT IS NULL AND R.hosp_resp_cpf = $2::CHAR(11)))
    """
    return await conn.fetchval(sql, reserva_id, hospede_id)
