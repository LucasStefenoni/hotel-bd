from datetime import date
from decimal import Decimal

import asyncpg
from fastapi import HTTPException

QUERY_CANCELAR_RESERVAS = """
WITH reservas_alvo AS (
    UPDATE RESERVA R
    SET Situacao = 'CANCELADO'
    FROM QUARTO Q
    WHERE R.Quarto_ID = Q.NUM_ID
      AND R.Situacao = 'RESERVADO'
      AND ($4::INT IS NULL OR R.ID = $4::INT)
      AND ($3::VARCHAR IS NULL OR Q.Tipo_Quarto = $3::VARCHAR)
      AND ($1::DATE IS NULL OR R.Check_out > $1::DATE)
      AND ($2::DATE IS NULL OR R.Check_in < $2::DATE)
    RETURNING R.ID, R.Quarto_ID
),
atualizar_conta AS (
    UPDATE CONTA C
    SET Status = CASE WHEN $5::BOOLEAN THEN 'ESTORNADO' ELSE 'FECHADO' END,
        Valor_Multa = CASE
            WHEN $5::BOOLEAN THEN 0
            ELSE COALESCE((
                SELECT SUM(P.Valor)
                FROM PAGAMENTO P
                WHERE P.Conta_Reserva_ID = C.Reserva_ID
                  AND P.Tipo = 'ADIANTAMENTO'
            ), 0)
        END
    WHERE C.Reserva_ID IN (SELECT ID FROM reservas_alvo)
)
UPDATE QUARTO
SET STATUS = 'DISPONIVEL'
WHERE NUM_ID IN (SELECT Quarto_ID FROM reservas_alvo)
  AND STATUS NOT IN ('OCUPADO', 'MANUTENCAO', 'LIMPEZA');
"""

QUERY_BUSCAR_RESERVA_QUARTO = """
SELECT
    R.Quarto_ID,
    R.Situacao,
    Q.STATUS,
    ((R.Check_out - R.Check_in) * Q.Preco_diaria) AS valor_diarias
FROM RESERVA R
JOIN QUARTO Q ON Q.NUM_ID = R.Quarto_ID
WHERE R.ID = $1::INT;
"""

QUERY_INSERIR_PAGAMENTO_NORMAL = """
INSERT INTO PAGAMENTO (ID, Valor, Forma, Tipo, Data_Hora_Pag, Conta_Reserva_ID)
VALUES (
    (SELECT COALESCE(MAX(ID), 0) + 1 FROM PAGAMENTO),
    $1::NUMERIC,
    $2::VARCHAR,
    'NORMAL',
    CURRENT_TIMESTAMP,
    $3::INT
);
"""

QUERY_TOTAIS_CHECKOUT = """
SELECT
    COALESCE((SELECT SUM(Valor) FROM ITENS WHERE Conta_Reserva_ID = $1::INT), 0) AS total_itens,
    COALESCE((SELECT SUM(Valor_Multa) FROM CONTA WHERE Reserva_ID = $1::INT), 0) AS multa,
    COALESCE((SELECT SUM(Valor) FROM PAGAMENTO WHERE Conta_Reserva_ID = $1::INT), 0) AS total_pago;
"""

QUERY_CONSULTAR_RESERVAS_PERIODO = """
SELECT
    R.ID AS reserva_id,
    H.Nome AS hospede,
    Q.NUM_ID AS quarto,
    Q.Tipo_Quarto AS categoria,
    R.Check_in AS check_in,
    R.Check_out AS check_out,
    R.Situacao AS situacao,
    ((R.Check_out - R.Check_in) * Q.Preco_diaria) AS valor_total_diarias,
    COALESCE((SELECT SUM(I.Valor) FROM ITENS I WHERE I.Conta_Reserva_ID = R.ID), 0) AS consumo_itens,
    COALESCE((SELECT SUM(P.Valor) FROM PAGAMENTO P WHERE P.Conta_Reserva_ID = R.ID), 0) AS total_pago,
    C.Status AS status_conta
FROM RESERVA R
JOIN QUARTO Q ON Q.NUM_ID = R.Quarto_ID
LEFT JOIN HOSPEDE H ON H.CPF = R.Hosp_Resp_CPF
LEFT JOIN CONTA C ON C.Reserva_ID = R.ID
WHERE ($1::DATE IS NULL OR R.Check_out > $1::DATE)
  AND ($2::DATE IS NULL OR R.Check_in < $2::DATE)
  AND ($3::VARCHAR IS NULL OR Q.Tipo_Quarto = $3::VARCHAR)
  AND ($4::INT IS NULL OR R.ID = $4::INT)
  AND ($5::VARCHAR IS NULL OR H.Nome ILIKE '%' || $5::VARCHAR || '%')
  AND ($6::VARCHAR IS NULL OR R.Situacao = $6::VARCHAR)
ORDER BY R.Check_in ASC;
"""


async def rf6_cancelar_reservas(
    conn: asyncpg.Connection,
    data_inicio: date | None,
    data_fim: date | None,
    categoria: str | None,
    reserva_id: int | None,
    estornar: bool,
) -> None:
    if (
        data_inicio is None
        and data_fim is None
        and categoria is None
        and reserva_id is None
    ):
        raise HTTPException(
            status_code=400,
            detail="INFORME MAIS DADOS PARA REALIZAR O CANCELAMENTO",
        )

    try:
        async with conn.transaction():
            await conn.execute(
                QUERY_CANCELAR_RESERVAS,
                data_inicio,
                data_fim,
                categoria,
                reserva_id,
                estornar,
            )
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao executar cancelamento no banco de dados: {exc}",
        ) from exc


async def rf6_realizar_checkin(
    conn: asyncpg.Connection,
    reserva_id: int,
    forma_pagamento: str,
) -> None:
    try:
        async with conn.transaction():
            reserva = await conn.fetchrow(QUERY_BUSCAR_RESERVA_QUARTO, reserva_id)
            if reserva is None:
                raise HTTPException(
                    status_code=404,
                    detail="RESERVA NÃO ENCONTRADA",
                )

            if reserva["situacao"] != "RESERVADO":
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"CHECK-IN INVÁLIDO: A RESERVA {reserva_id} "
                        f"SE ENCONTRA EM: {reserva['situacao']}."
                    ),
                )

            if reserva["status"] != "DISPONIVEL":
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"QUARTO {reserva['quarto_id']} INDISPONÍVEL, "
                        f"STATUS: {reserva['status']}"
                    ),
                )

            valor_pago = await conn.fetchval(
                """
                SELECT COALESCE(SUM(Valor), 0)
                FROM PAGAMENTO
                WHERE Conta_Reserva_ID = $1::INT;
                """,
                reserva_id,
            )
            valor_total = reserva["valor_diarias"] or Decimal(0)
            restante = valor_total - (valor_pago or Decimal(0))

            if restante > 0:
                await conn.execute(
                    QUERY_INSERIR_PAGAMENTO_NORMAL,
                    restante,
                    forma_pagamento,
                    reserva_id,
                )

            await conn.execute(
                "UPDATE RESERVA SET Situacao = 'EM ANDAMENTO' WHERE ID = $1::INT;",
                reserva_id,
            )
            await conn.execute(
                "UPDATE QUARTO SET STATUS = 'OCUPADO' WHERE NUM_ID = $1::INT;",
                reserva["quarto_id"],
            )
    except HTTPException:
        raise
    except asyncpg.ForeignKeyViolationError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Violação de integridade (verifique se a CONTA da reserva já existe): {exc}",
        ) from exc
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao executar check-in no banco de dados: {exc}",
        ) from exc


async def rf6_realizar_checkout(
    conn: asyncpg.Connection,
    reserva_id: int,
    forma_pagamento: str,
) -> None:
    try:
        async with conn.transaction():
            reserva = await conn.fetchrow(QUERY_BUSCAR_RESERVA_QUARTO, reserva_id)
            if reserva is None or reserva["situacao"] != "EM ANDAMENTO":
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"CHECK-OUT INVALIDO, A RESERVA {reserva_id} "
                        "NÃO ESTÁ EM ANDAMENTO"
                    ),
                )

            totais = await conn.fetchrow(QUERY_TOTAIS_CHECKOUT, reserva_id)
            valor_diarias = reserva["valor_diarias"] or Decimal(0)
            total_itens = totais["total_itens"] or Decimal(0)
            multa = totais["multa"] or Decimal(0)
            total_pago = totais["total_pago"] or Decimal(0)

            saldo_final = (valor_diarias + total_itens + multa) - total_pago

            if saldo_final > 0:
                await conn.execute(
                    QUERY_INSERIR_PAGAMENTO_NORMAL,
                    saldo_final,
                    forma_pagamento,
                    reserva_id,
                )

            await conn.execute(
                "UPDATE CONTA SET Status = 'FECHADO' WHERE Reserva_ID = $1::INT;",
                reserva_id,
            )
            await conn.execute(
                "UPDATE RESERVA SET Situacao = 'FINALIZADO' WHERE ID = $1::INT;",
                reserva_id,
            )
            await conn.execute(
                "UPDATE QUARTO SET STATUS = 'LIMPEZA' WHERE NUM_ID = $1::INT;",
                reserva["quarto_id"],
            )
    except HTTPException:
        raise
    except asyncpg.ForeignKeyViolationError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Violação de integridade (verifique se a CONTA da reserva existe): {exc}",
        ) from exc
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao executar check-out no banco de dados: {exc}",
        ) from exc


async def rf6_consultar_reservas_periodo(
    conn: asyncpg.Connection,
    data_inicio: date | None = None,
    data_fim: date | None = None,
    categoria: str | None = None,
    reserva_id: int | None = None,
    hospede: str | None = None,
    situacao: str | None = None,
) -> list[dict]:
    if (
        data_inicio is not None
        and data_fim is not None
        and data_fim < data_inicio
    ):
        raise HTTPException(
            status_code=400,
            detail="ERRO: DATA DO CHECK-IN MAIOR QUE A DATA DO CHEK-OUT",
        )

    hospede_filtro = hospede.strip() if hospede else None
    if hospede_filtro == "":
        hospede_filtro = None

    try:
        rows = await conn.fetch(
            QUERY_CONSULTAR_RESERVAS_PERIODO,
            data_inicio,
            data_fim,
            categoria,
            reserva_id,
            hospede_filtro,
            situacao,
        )
        return [dict(row) for row in rows]
    except asyncpg.PostgresError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Erro ao consultar o banco de dados: {exc}",
        ) from exc
