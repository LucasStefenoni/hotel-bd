-- ============================================================================
-- CARGA DE TESTE - SISTEMA DE HOTEL | POSTGRESQL
-- Versao compativel com o DDL atualizado (inclui CHECK chk_origem)
-- 30 registros em cada uma das 9 tabelas = 270 registros no total
-- ============================================================================
-- PRE-REQUISITOS
-- 1. Execute primeiro o DDL atualizado; este arquivo popula as tabelas.
-- 2. Execute preferencialmente em banco de teste vazio e no schema public.
-- 3. Todos os dados sao FICTICIOS; CPFs/telefones/CEPs nao representam
--    documentos ou contatos reais, nem sao necessariamente validos fora do DDL.
-- 4. Precos, multas, pagamentos e classificacoes sao apenas dados de teste.
--    Nenhuma regra financeira, de ocupacao ou de calculo de conta foi presumida.
-- 5. DATA_MAN fica NULL porque nao foi informada regra para seu preenchimento.
-- 6. Este script usa ON CONFLICT DO NOTHING para evitar duplicacoes em novas
--    execucoes. Nao modifica registros preexistentes com chaves iguais.
-- 7. Datas de reserva usam CURRENT_DATE para montar cenarios de teste relativos
--    ao dia de execucao (finalizada, em andamento, reservada, cancelada).
--
-- IDs reservados para os registros de teste:
-- HOSPEDE.CPF = '00000000001' ate '00000000030'
-- QUARTO.NUM_ID = 101..110, 201..210, 301..310
-- RESERVA.ID = 900001..900030
-- ITENS.ID = 500001..500030
-- PAGAMENTO.ID = 700001..700030
-- ============================================================================

BEGIN;
SET LOCAL search_path TO public;

-- Dados auxiliares da carga. A tabela temporaria e excluida no COMMIT.
CREATE TEMP TABLE tmp_carga_hotel_30 ON COMMIT DROP AS
SELECT
    g.n,
    ('000000' || LPAD(g.n::TEXT, 5, '0'))::CHAR(11) AS cpf_teste,
    (900000 + g.n)::INTEGER AS id_reserva,
    (100 * (((g.n - 1) / 10) + 1) + ((g.n - 1) % 10) + 1)::INTEGER AS id_quarto,
    CASE
        WHEN g.n BETWEEN  1 AND 10 THEN CURRENT_DATE - (20 + g.n)
        WHEN g.n BETWEEN 11 AND 16 THEN CURRENT_DATE - 1
        ELSE CURRENT_DATE + (10 + g.n)
    END AS data_entrada
FROM GENERATE_SERIES(1, 30) AS g(n);

-- 1. HOSPEDE (30)
INSERT INTO HOSPEDE (CPF, Email, Nome, Rua, Numero, CEP)
SELECT
    t.cpf_teste,
    'hospede' || LPAD(t.n::TEXT, 3, '0') || '@example.invalid',
    'Hospede Ficticio ' || LPAD(t.n::TEXT, 2, '0'),
    'Rua de Teste ' || t.n,
    t.n::TEXT,
    '0000' || LPAD(t.n::TEXT, 4, '0')
FROM tmp_carga_hotel_30 AS t
ON CONFLICT DO NOTHING;

-- 2. TELEFONES (30, um por hospede)
INSERT INTO TELEFONES (Telefone, Hosp_CPF)
SELECT
    '000001' || LPAD(t.n::TEXT, 5, '0'),
    t.cpf_teste
FROM tmp_carga_hotel_30 AS t
ON CONFLICT DO NOTHING;

-- 3. QUARTO (30)
-- 10 PADRAO, 10 PREMIUM e 10 PRESIDENCIAL.
INSERT INTO QUARTO
    (NUM_ID, STATUS, DATA_MAN, ANDAR, Lim_hospedes, nro_camas,
     Preco_diaria, Tipo_Quarto, Com_Varanda, Com_Piscina)
SELECT
    t.id_quarto,
    CASE
        WHEN t.n BETWEEN 11 AND 16 THEN 'OCUPADO'
        WHEN t.n BETWEEN 20 AND 25 THEN 'MANUTENCAO'
        WHEN t.n BETWEEN 27 AND 30 THEN 'LIMPEZA'
        ELSE 'DISPONIVEL'
    END,
    NULL::DATE,
    ((t.n - 1) / 10) + 1,
    2,
    1,
    (200 + ((t.n - 1) % 3) * 150)::NUMERIC(15, 2),
    CASE (t.n - 1) % 3
        WHEN 0 THEN 'PADRAO'
        WHEN 1 THEN 'PREMIUM'
        ELSE 'PRESIDENCIAL'
    END,
    (t.n % 2 = 0),
    (t.n % 5 = 0)
FROM tmp_carga_hotel_30 AS t
ON CONFLICT DO NOTHING;

-- 4. RESERVA (30)
-- 10 FINALIZADO, 6 EM ANDAMENTO, 8 RESERVADO e 6 CANCELADO.
-- Check_out sempre dois dias depois do Check_in.
INSERT INTO RESERVA
    (ID, Situacao, Check_in, Check_out, Tudo_incluso,
     Hosp_Resp_CPF, Quarto_ID)
SELECT
    t.id_reserva,
    CASE
        WHEN t.n BETWEEN  1 AND 10 THEN 'FINALIZADO'
        WHEN t.n BETWEEN 11 AND 16 THEN 'EM ANDAMENTO'
        WHEN t.n BETWEEN 17 AND 24 THEN 'RESERVADO'
        ELSE 'CANCELADO'
    END,
    t.data_entrada,
    t.data_entrada + 2,
    (t.n % 2 = 0),
    t.cpf_teste,
    t.id_quarto
FROM tmp_carga_hotel_30 AS t
ON CONFLICT DO NOTHING;

-- 5. CAMA (30, uma por quarto; coincide com QUARTO.nro_camas = 1)
INSERT INTO CAMA (N_Serie, Tipo, Quarto_ID)
SELECT
    'CAMA-TESTE-' || LPAD(t.n::TEXT, 4, '0'),
    CASE (t.n - 1) % 3
        WHEN 0 THEN 'VIUVA'
        WHEN 1 THEN 'QUEEN'
        ELSE 'KING'
    END,
    t.id_quarto
FROM tmp_carga_hotel_30 AS t
ON CONFLICT DO NOTHING;

-- 6. EstaEm (30, cada hospede associado a sua respectiva reserva)
INSERT INTO EstaEm (reservaID, hospedeCPF)
SELECT t.id_reserva, t.cpf_teste
FROM tmp_carga_hotel_30 AS t
ON CONFLICT DO NOTHING;

-- 7. CONTA (30, uma conta para cada reserva)
INSERT INTO CONTA (Reserva_ID, Valor_Multa, Status)
SELECT
    t.id_reserva,
    0.00::NUMERIC(15, 2),
    CASE
        WHEN t.n BETWEEN  1 AND 10 THEN 'FECHADO'
        WHEN t.n BETWEEN 11 AND 14 THEN 'EM FECHAMENTO'
        WHEN t.n BETWEEN 15 AND 24 THEN 'ABERTO'
        ELSE 'ESTORNADO'
    END
FROM tmp_carga_hotel_30 AS t
ON CONFLICT DO NOTHING;

-- 8. ITENS (30)
-- Cada Origem respeita chk_origem e cada Nome e compativel com seu local.
-- Distribuidos entre as 10 reservas finalizadas (3 itens por conta).
-- Precos ilustrativos; NAO sao uma tabela de precos do hotel.
WITH catalogo (n, nome, valor, origem) AS (
    VALUES
      ( 1, 'Agua mineral 500 ml',        8.50, 'FRIGOBAR'),
      ( 2, 'Prato executivo',           52.90, 'RESTAURANTE'),
      ( 3, 'Agua de coco',              14.00, 'PISCINA'),
      ( 4, 'Cafe espresso',              9.00, 'LOUNGE'),
      ( 5, 'Chocolate',                 12.50, 'FRIGOBAR'),
      ( 6, 'Sanduiche',                 29.00, 'RESTAURANTE'),
      ( 7, 'Suco tropical',             18.00, 'PISCINA'),
      ( 8, 'Cappuccino',                16.00, 'LOUNGE'),
      ( 9, 'Refrigerante lata',         10.00, 'FRIGOBAR'),
      (10, 'Sobremesa',                 24.00, 'RESTAURANTE'),
      (11, 'Porcao de frutas',          25.00, 'PISCINA'),
      (12, 'Cha gelado',                13.00, 'LOUNGE'),
      (13, 'Barra de cereal',            9.00, 'FRIGOBAR'),
      (14, 'Salada',                    37.00, 'RESTAURANTE'),
      (15, 'Batata frita',              27.00, 'PISCINA'),
      (16, 'Biscoitos',                 11.00, 'LOUNGE'),
      (17, 'Agua com gas',               9.00, 'FRIGOBAR'),
      (18, 'Massa ao molho',            59.00, 'RESTAURANTE'),
      (19, 'Sanduiche natural',         31.00, 'PISCINA'),
      (20, 'Cafe com leite',            12.00, 'LOUNGE'),
      (21, 'Mix de castanhas',          19.00, 'FRIGOBAR'),
      (22, 'Sopa do dia',               32.00, 'RESTAURANTE'),
      (23, 'Salada de frutas',          24.00, 'PISCINA'),
      (24, 'Torta de chocolate',        23.00, 'LOUNGE'),
      (25, 'Suco em caixa',             11.00, 'FRIGOBAR'),
      (26, 'Omelete',                   26.00, 'RESTAURANTE'),
      (27, 'Agua mineral 500 ml',        8.50, 'PISCINA'),
      (28, 'Cookie',                     8.50, 'LOUNGE'),
      (29, 'Biscoito salgado',           9.50, 'FRIGOBAR'),
      (30, 'Jantar a la carte',         85.00, 'RESTAURANTE')
)
INSERT INTO ITENS
    (ID, Nome, Valor, Origem, Data_Hora_Consumo, Conta_Reserva_ID)
SELECT
    500000 + i.n,
    i.nome,
    i.valor::NUMERIC(15, 2),
    i.origem,
    r.data_entrada::TIMESTAMP
        + INTERVAL '1 day'
        + (((i.n - 1) / 10) * INTERVAL '1 hour'),
    r.id_reserva
FROM catalogo AS i
JOIN tmp_carga_hotel_30 AS r
  ON r.n = ((i.n - 1) % 10) + 1
ON CONFLICT DO NOTHING;

-- 9. PAGAMENTO (30)
-- Sao 3 pagamentos por cada uma das 10 contas de reservas finalizadas.
-- Os 3 tipos e as 4 formas permitidas pelo DDL aparecem nos exemplos.
-- A coluna Conta_Reserva_ID referencia CONTA(Reserva_ID), conforme confirmado.
-- Valores sao arbitrarios: nao inferir regras de desconto, saldo ou quitacao.
INSERT INTO PAGAMENTO
    (ID, Valor, Forma, Tipo, Data_Hora_Pag, Conta_Reserva_ID)
SELECT
    700000 + p.n,
    (75 + 5 * p.n)::NUMERIC(15, 2),
    CASE (p.n - 1) % 4
        WHEN 0 THEN 'CREDITO'
        WHEN 1 THEN 'DEBITO'
        WHEN 2 THEN 'DINHEIRO'
        ELSE 'PIX'
    END,
    CASE (p.n - 1) % 3
        WHEN 0 THEN 'ADIANTAMENTO'
        WHEN 1 THEN 'BONIFICACAO'
        ELSE 'NORMAL'
    END,
    CASE (p.n - 1) % 3
        WHEN 0 THEN (r.data_entrada - 3) + TIME '10:00:00'
        WHEN 1 THEN (r.data_entrada + 1) + TIME '11:00:00'
        ELSE (r.data_entrada + 2) + TIME '10:00:00'
    END,
    r.id_reserva
FROM tmp_carga_hotel_30 AS p
JOIN tmp_carga_hotel_30 AS r
  ON r.n = ((p.n - 1) % 10) + 1
ON CONFLICT DO NOTHING;

-- Conferencia antes do COMMIT: aborta a transacao caso alguma tabela tenha
-- menos de 30 registros. As restricoes PK/FK/CHECK sao validadas pelo SGBD.
DO $$
BEGIN
    IF (SELECT COUNT(*) FROM HOSPEDE) < 30
       OR (SELECT COUNT(*) FROM TELEFONES) < 30
       OR (SELECT COUNT(*) FROM QUARTO) < 30
       OR (SELECT COUNT(*) FROM RESERVA) < 30
       OR (SELECT COUNT(*) FROM CAMA) < 30
       OR (SELECT COUNT(*) FROM EstaEm) < 30
       OR (SELECT COUNT(*) FROM CONTA) < 30
       OR (SELECT COUNT(*) FROM ITENS) < 30
       OR (SELECT COUNT(*) FROM PAGAMENTO) < 30
    THEN
        RAISE EXCEPTION 'Carga incompleta: uma ou mais tabelas possuem menos de 30 registros';
    END IF;
END;
$$;

COMMIT;

-- RELATORIO: total de registros por tabela.
SELECT 'HOSPEDE' AS tabela, COUNT(*) AS total FROM HOSPEDE
UNION ALL SELECT 'TELEFONES', COUNT(*) FROM TELEFONES
UNION ALL SELECT 'QUARTO', COUNT(*) FROM QUARTO
UNION ALL SELECT 'RESERVA', COUNT(*) FROM RESERVA
UNION ALL SELECT 'CAMA', COUNT(*) FROM CAMA
UNION ALL SELECT 'ESTAEM', COUNT(*) FROM EstaEm
UNION ALL SELECT 'CONTA', COUNT(*) FROM CONTA
UNION ALL SELECT 'ITENS', COUNT(*) FROM ITENS
UNION ALL SELECT 'PAGAMENTO', COUNT(*) FROM PAGAMENTO
ORDER BY tabela;

-- RELATORIO: distribuicao dos itens por origem.
SELECT Origem, COUNT(*) AS quantidade
FROM ITENS
GROUP BY Origem
ORDER BY Origem;
