SET client_encoding TO 'UTF8';

-- ============================================================================
-- ROTINAS PL/pgSQL - REQUISITOS FUNCIONAIS DO KREUZ (RF1, RF5, RF6)
-- Origem: branch origin/Kreuzinho-patch-1
-- ============================================================================

-- RF1 - Disponibilidade de quartos por periodo
CREATE OR REPLACE FUNCTION verificar_disponibilidade_periodo(
    p_checkin DATE,
    p_checkout DATE
)
RETURNS TABLE (
    Categoria VARCHAR(20),
    Total_Quartos BIGINT,
    Quartos_Sobrando BIGINT,
    Alerta_Disponibilidade TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- VERIFICA SE AS DATAS SÃO COERENTES
    IF p_checkout <= p_checkin THEN
        RAISE EXCEPTION 'ERRO: DATA DO CHECK-IN MAIOR QUE A DATA DO CHEK-OUT';
    END IF;

    RETURN QUERY
    WITH Disponibilidade_Periodo AS (
        SELECT
            Q.Tipo_Quarto AS Cat,
            COUNT(*) AS Tot,
            COUNT(CASE
                WHEN Q.STATUS <> 'MANUTENCAO'
                 AND NOT EXISTS (
                     SELECT 1
                     FROM RESERVA R
                     WHERE R.Quarto_ID = Q.NUM_ID
                       AND R.Situacao IN ('RESERVADO', 'EM ANDAMENTO')
                       AND R.Check_in < p_checkout
                       AND R.Check_out > p_checkin
                 ) THEN 1
            END) AS Sobrando
        FROM QUARTO Q
        GROUP BY Q.Tipo_Quarto
    )
    SELECT
        Cat,
        Tot,
        Sobrando,
        CASE Sobrando
            WHEN 0 THEN 'TODOS OS QUARTOS DESSA CATEGORIA ESTÃO OCUPADOS'
            WHEN 1 THEN 'ATENÇÃO: APENAS 1 QUARTO DESSA CATEGORIA SOBRANDO'
            WHEN 2 THEN 'ATENÇÃO: APENAS 2 QUARTOS DESSA CATEGORIA SOBRANDO'
            ELSE 'HÁ DISPONIBILIDADE'
        END
    FROM Disponibilidade_Periodo
    ORDER BY Sobrando ASC;
END;
$$;

-- RF5 - Processar nao comparecimento (no-show)
CREATE OR REPLACE PROCEDURE processar_naocomparecimento(
    p_data_referencia DATE DEFAULT CURRENT_DATE
)
LANGUAGE plpgsql
AS $$
BEGIN
    WITH reservas_noshow AS (
        -- CANCELAMENTO DAS RESERVAS CUJO O DIA DE CHECK-IN JÁ PASSOU O CLIENTE NÃO COMPARECEU
        UPDATE RESERVA
        SET Situacao = 'CANCELADO'
        WHERE Situacao = 'RESERVADO'
          AND Check_in < p_data_referencia
        RETURNING ID, Quarto_ID
    ),
    liberar_quartos AS (
        -- REALIZA A LIBERAÇÃO DOS QUARTOS RESERVADOS
        UPDATE QUARTO
        SET STATUS = 'DISPONIVEL'
        WHERE NUM_ID IN (SELECT Quarto_ID FROM reservas_noshow)
          AND STATUS NOT IN ('OCUPADO', 'MANUTENCAO', 'LIMPEZA')
    )
    -- ENCERRA A CONTA E REGISTRA OS 50% PAGOS, NESSE CASO, COMO MULTA
    UPDATE CONTA C
    SET Status = 'FECHADO',
        Valor_Multa = COALESCE((
            SELECT SUM(P.Valor)
            FROM PAGAMENTO P
            WHERE P.Conta_Reserva_ID = C.Reserva_ID
              AND P.Tipo = 'ADIANTAMENTO'
        ), 0)
    WHERE C.Reserva_ID IN (SELECT ID FROM reservas_noshow)
      AND C.Status <> 'ESTORNADO';
END;
$$;

-- RF6 - Cancelamento de reservas
CREATE OR REPLACE PROCEDURE cancelar_reservas(
    p_data_inicio DATE DEFAULT NULL,
    p_data_fim DATE DEFAULT NULL,
    p_categoria VARCHAR(20) DEFAULT NULL,
    p_reserva_id TIPO_ID DEFAULT NULL,
    p_estornar BOOLEAN DEFAULT TRUE
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_data_inicio IS NULL AND p_data_fim IS NULL AND p_categoria IS NULL AND p_reserva_id IS NULL THEN
        RAISE EXCEPTION 'INFORME MAIS DADOS PARA REALIZAR O CANCELAMENTO';
    END IF;

    WITH reservas_alvo AS (
        UPDATE RESERVA R
        SET Situacao = 'CANCELADO'
        FROM QUARTO Q
        WHERE R.Quarto_ID = Q.NUM_ID
          AND R.Situacao = 'RESERVADO'
          AND (p_reserva_id IS NULL OR R.ID = p_reserva_id)
          AND (p_categoria IS NULL OR Q.Tipo_Quarto = p_categoria)
          AND (p_data_inicio IS NULL OR R.Check_out > p_data_inicio)
          AND (p_data_fim IS NULL OR R.Check_in < p_data_fim)
        RETURNING R.ID, R.Quarto_ID
    ),
    atualizar_conta AS (
        UPDATE CONTA C
        SET Status = CASE WHEN p_estornar THEN 'ESTORNADO' ELSE 'FECHADO' END,
            Valor_Multa = CASE
                WHEN p_estornar THEN 0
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
END;
$$;

-- RF6 - Check-in de reserva
CREATE OR REPLACE PROCEDURE realizar_checkin(
    p_reserva_id TIPO_ID,
    p_forma_pagamento VARCHAR(15)
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_quarto_id TIPO_ID;
    v_situacao VARCHAR(20);
    v_status_quarto VARCHAR(20);
    v_valor_total TIPO_MONETARIO;
    v_valor_pago TIPO_MONETARIO;
    v_restante TIPO_MONETARIO;
    v_novo_pag_id TIPO_ID;
BEGIN
    SELECT R.Quarto_ID, R.Situacao, Q.STATUS, ((R.Check_out - R.Check_in) * Q.Preco_diaria)
    INTO v_quarto_id, v_situacao, v_status_quarto, v_valor_total
    FROM RESERVA R
    JOIN QUARTO Q ON Q.NUM_ID = R.Quarto_ID
    WHERE R.ID = p_reserva_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'RESERVA NÃO ENCONTRADA';
    END IF;

    IF v_situacao <> 'RESERVADO' THEN
        RAISE EXCEPTION 'CHECK-IN INVÁLIDO: A RESERVA % SE ENCONTRA EM: %.', p_reserva_id, v_situacao;
    END IF;

    IF v_status_quarto <> 'DISPONIVEL' THEN
        RAISE EXCEPTION 'QUARTO % INDISPONÍVEL, STATUS: %', v_quarto_id, v_status_quarto;
    END IF;

    -- CALCULA O RESTANTE DO VALOR A PAGAR
    SELECT COALESCE(SUM(Valor), 0) INTO v_valor_pago
    FROM PAGAMENTO
    WHERE Conta_Reserva_ID = p_reserva_id;

    v_restante := v_valor_total - v_valor_pago;

    IF v_restante > 0 THEN
        SELECT COALESCE(MAX(ID), 0) + 1 INTO v_novo_pag_id FROM PAGAMENTO;

        INSERT INTO PAGAMENTO (ID, Valor, Forma, Tipo, Data_Hora_Pag, Conta_Reserva_ID)
        VALUES (v_novo_pag_id, v_restante, p_forma_pagamento, 'NORMAL', CURRENT_TIMESTAMP, p_reserva_id);
    END IF;

    UPDATE RESERVA
    SET Situacao = 'EM ANDAMENTO'
    WHERE ID = p_reserva_id;

    UPDATE QUARTO
    SET STATUS = 'OCUPADO'
    WHERE NUM_ID = v_quarto_id;
END;
$$;

-- RF6 - Check-out de reserva
CREATE OR REPLACE PROCEDURE realizar_checkout(
    p_reserva_id TIPO_ID,
    p_forma_pagamento VARCHAR(15)
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_quarto_id TIPO_ID;
    v_situacao VARCHAR(20);
    v_valor_diarias TIPO_MONETARIO;
    v_total_itens TIPO_MONETARIO;
    v_total_pago TIPO_MONETARIO;
    v_multa TIPO_MONETARIO;
    v_saldo_final TIPO_MONETARIO;
    v_novo_pag_id TIPO_ID;
BEGIN
    SELECT R.Quarto_ID, R.Situacao, ((R.Check_out - R.Check_in) * Q.Preco_diaria)
    INTO v_quarto_id, v_situacao, v_valor_diarias
    FROM RESERVA R
    JOIN QUARTO Q ON Q.NUM_ID = R.Quarto_ID
    WHERE R.ID = p_reserva_id;

    IF NOT FOUND OR v_situacao <> 'EM ANDAMENTO' THEN
        RAISE EXCEPTION 'CHECK-OUT INVALIDO, A RESERVA % NÃO ESTÁ EM ANDAMENTO', p_reserva_id;
    END IF;

    SELECT COALESCE(SUM(Valor), 0) INTO v_total_itens
    FROM ITENS
    WHERE Conta_Reserva_ID = p_reserva_id;

    SELECT COALESCE(SUM(Valor_Multa), 0) INTO v_multa
    FROM CONTA
    WHERE Reserva_ID = p_reserva_id;

    SELECT COALESCE(SUM(Valor), 0) INTO v_total_pago
    FROM PAGAMENTO
    WHERE Conta_Reserva_ID = p_reserva_id;

    v_saldo_final := (v_valor_diarias + v_total_itens + v_multa) - v_total_pago;

    -- REGISTRA O VALOR TOTAL DOS ITENS E EVENTUAIS MULTAS E JÁ REGISTRA NA TABELA PAGAMENTO
    IF v_saldo_final > 0 THEN
        SELECT COALESCE(MAX(ID), 0) + 1 INTO v_novo_pag_id FROM PAGAMENTO;

        INSERT INTO PAGAMENTO (ID, Valor, Forma, Tipo, Data_Hora_Pag, Conta_Reserva_ID)
        VALUES (v_novo_pag_id, v_saldo_final, p_forma_pagamento, 'NORMAL', CURRENT_TIMESTAMP, p_reserva_id);
    END IF;

    UPDATE CONTA
    SET Status = 'FECHADO'
    WHERE Reserva_ID = p_reserva_id;

    UPDATE RESERVA
    SET Situacao = 'FINALIZADO'
    WHERE ID = p_reserva_id;

    -- ENCAMINHAMENTO DO QUARTO PARA A LIMPEZA
    UPDATE QUARTO
    SET STATUS = 'LIMPEZA'
    WHERE NUM_ID = v_quarto_id;
END;
$$;

-- RF6 - Consulta de reservas por periodo e/ou categoria
CREATE OR REPLACE FUNCTION consultar_reservas_periodo(
    p_data_inicio DATE,
    p_data_fim DATE,
    p_categoria VARCHAR(20) DEFAULT NULL
)
RETURNS TABLE (
    Reserva_ID TIPO_ID,
    Hospede VARCHAR(255),
    Quarto TIPO_ID,
    Categoria VARCHAR(20),
    Check_in DATE,
    Check_out DATE,
    Situacao VARCHAR(20),
    Valor_Total_Diarias TIPO_MONETARIO,
    Consumo_Itens TIPO_MONETARIO,
    Total_Pago TIPO_MONETARIO,
    Status_Conta VARCHAR(20)
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_data_inicio IS NOT NULL AND p_data_fim IS NOT NULL AND p_data_fim < p_data_inicio THEN
        RAISE EXCEPTION 'ERRO: DATA DO CHECK-IN MAIOR QUE A DATA DO CHEK-OUT';
    END IF;

    RETURN QUERY
    SELECT
        R.ID,
        H.Nome,
        Q.NUM_ID,
        Q.Tipo_Quarto,
        R.Check_in,
        R.Check_out,
        R.Situacao,
        ((R.Check_out - R.Check_in) * Q.Preco_diaria)::TIPO_MONETARIO,
        COALESCE((SELECT SUM(I.Valor) FROM ITENS I WHERE I.Conta_Reserva_ID = R.ID), 0)::TIPO_MONETARIO,
        COALESCE((SELECT SUM(P.Valor) FROM PAGAMENTO P WHERE P.Conta_Reserva_ID = R.ID), 0)::TIPO_MONETARIO,
        C.Status
    FROM RESERVA R
    JOIN QUARTO Q ON Q.NUM_ID = R.Quarto_ID
    LEFT JOIN HOSPEDE H ON H.CPF = R.Hosp_Resp_CPF
    LEFT JOIN CONTA C ON C.Reserva_ID = R.ID
    WHERE (p_data_inicio IS NULL OR R.Check_out > p_data_inicio)
      AND (p_data_fim IS NULL OR R.Check_in < p_data_fim)
      AND (p_categoria IS NULL OR Q.Tipo_Quarto = p_categoria)
    ORDER BY R.Check_in ASC;
END;
$$;
