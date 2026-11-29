-- ============================================================================
-- POPULAR BANCO DO HOTEL — 30 REGISTROS EM CADA TABELA (270 NO TOTAL)
-- Compatível com o arquivo ScriptDDL.sql e os requisitos enviados.
-- PostgreSQL | UTF-8 | Dados sintéticos para estudo e teste
-- ============================================================================
-- COMO EXECUTAR
-- 1. Execute o DDL em uma base de testes.
-- 2. Execute ESTE ARQUIVO INTEIRO no mesmo banco e schema do DDL.
-- 3. As nove tabelas devem estar vazias. O script verifica isso e interrompe
--    a carga se encontrar dados. Não apaga nem sobrescreve registros.
-- 4. CURRENT_DATE é a data de referência da sessão PostgreSQL. As datas são
--    relativas a esse dia, para manter os cenários coerentes na primeira carga.
-- 5. Se houver erro, execute ROLLBACK; antes de corrigir e tentar novamente.
--    Com psql, recomenda-se: psql -v ON_ERROR_STOP=1 -d NOME_DO_BANCO -f ARQUIVO.sql
--
-- ESCOLHAS DA MASSA DE TESTE
-- * Exatamente 30 linhas por tabela; portanto, 30 camas para os 30 quartos.
-- * 12 reservas finalizadas, 6 em andamento, 6 reservadas e 6 canceladas.
--   Das reservadas, 900019 tem check-in hoje e 900021 venceu ontem (RF5).
-- * 24 responsáveis + 6 acompanhantes; os responsáveis também constam em
--   EstaEm nas reservas não canceladas. Não devem ser contados em dobro.
-- * As 6 canceladas reutilizam responsáveis já cadastrados e foram canceladas
--   antecipadamente, sem consumo, pagamento ou multa. Não simulam estorno.
-- * Todos os pagamentos e consumos têm uma conta existente.
-- * Valores da reserva nesta massa = (Check_out - Check_in) * Preco_diaria.
-- * Tudo incluso: o consumo fica registrado com valor nominal, mas sua cobrança
--   adicional é zero. Nenhum acréscimo de pacote foi definido nos requisitos.
-- * Contas finalizadas quitadas; contas abertas/em fechamento com saldo positivo.
-- * RF1/RF7: quartos disponíveis, ocupados, em manutenção e em limpeza.
-- * RF2/RF6/RF8: checkout 900017 hoje, diárias pagas e R$ 8,50 de consumo pendente;
--   check-in 900019 hoje com R$ 650,00 de diárias a pagar; pagamentos nas quatro
--   formas e nos três tipos (700022 é BONIFICACAO). 900020/900022 permitem cancelar
--   com/sem estorno; 900025 permite aplicar a multa do RF3 (check-in previsto hoje).
-- * RF4: quarto 104 com histórico de uso; 210/301 com manutenção nos próximos dias.
-- * RF9/RF10: reservas de todas as categorias entre CURRENT_DATE - 42 e +24.
-- * RF11: nomes repetidos na mesma origem, inclusive nos últimos sete dias.
-- * Nomes, endereços, telefones, CPFs e CEPs são dados de teste. Os identificadores
--   têm o formato exigido pelo DDL, sem pretensão de validade documental/postal.
--
-- LIMITAÇÕES DO DDL QUE ESTE ARQUIVO NÃO ALTERA
-- * CONTA não tem colunas para valor da reserva, itens e total. Esses valores
--   são demonstrados pela consulta de conferência, não por colunas inventadas.
-- * A tarifa contratada não é guardada em RESERVA. Os totais aqui usam o preço
--   de QUARTO e não preservariam o histórico caso esse preço mudasse depois.
-- * Não existe data de cancelamento. A carga não pré-aplica multas; a reserva
--   cancelada 900025 permite testar a rotina de multa de 50% exposta no front end.
-- * Endereço: são preenchidos Rua, Numero e CEP, os campos existentes no DDL.
-- * PAGAMENTO permite conta nula no DDL, mas todos os 30 exemplos têm conta.
--
-- A carga inclui verificações antes do COMMIT e relatórios de contagem, reservas,
-- contas e origens do consumo. Uma falha de verificação aborta a transação.
-- ============================================================================

BEGIN;

DO $precondicoes$
BEGIN
    IF EXISTS (SELECT 1 FROM HOSPEDE)
       OR EXISTS (SELECT 1 FROM TELEFONES)
       OR EXISTS (SELECT 1 FROM QUARTO)
       OR EXISTS (SELECT 1 FROM CAMA)
       OR EXISTS (SELECT 1 FROM RESERVA)
       OR EXISTS (SELECT 1 FROM EstaEm)
       OR EXISTS (SELECT 1 FROM CONTA)
       OR EXISTS (SELECT 1 FROM ITENS)
       OR EXISTS (SELECT 1 FROM PAGAMENTO)
    THEN
        RAISE EXCEPTION 'A carga exige as nove tabelas vazias. Nenhum dado foi alterado.';
    END IF;
END;
$precondicoes$;

-- 1. HOSPEDE: 30 registros
-- 24 responsáveis e 6 acompanhantes; nomes e contatos sintéticos.
INSERT INTO HOSPEDE
    (CPF, Email, Nome, Rua, Numero, CEP)
VALUES
    ('00000000001', 'hospede01@example.invalid', 'Ana Clara Monteiro', 'Rua das Acácias', '107', '00000001'),
    ('00000000002', 'hospede02@example.invalid', 'Bruno Henrique Paiva', 'Alameda dos Ipês', '114', '00000002'),
    ('00000000003', 'hospede03@example.invalid', 'Camila Duarte Ramos', 'Rua das Palmeiras', '121', '00000003'),
    ('00000000004', 'hospede04@example.invalid', 'Diego Martins Leal', 'Avenida das Orquídeas', '128', '00000004'),
    ('00000000005', 'hospede05@example.invalid', 'Elisa Ferreira Prado', 'Rua dos Jacarandás', '135', '00000005'),
    ('00000000006', 'hospede06@example.invalid', 'Felipe Augusto Nunes', 'Alameda dos Cedros', '142', '00000006'),
    ('00000000007', 'hospede07@example.invalid', 'Gabriela Rocha Tavares', 'Rua das Acácias', '149', '00000007'),
    ('00000000008', 'hospede08@example.invalid', 'Henrique Costa Azevedo', 'Alameda dos Ipês', '156', '00000008'),
    ('00000000009', 'hospede09@example.invalid', 'Isabela Lima Siqueira', 'Rua das Palmeiras', '163', '00000009'),
    ('00000000010', 'hospede10@example.invalid', 'João Pedro Almeida', 'Avenida das Orquídeas', '170', '00000010'),
    ('00000000011', 'hospede11@example.invalid', 'Karina Moreira Farias', 'Rua dos Jacarandás', '177', '00000011'),
    ('00000000012', 'hospede12@example.invalid', 'Lucas Vieira Batista', 'Alameda dos Cedros', '184', '00000012'),
    ('00000000013', 'hospede13@example.invalid', 'Mariana Teixeira Lopes', 'Rua das Acácias', '191', '00000013'),
    ('00000000014', 'hospede14@example.invalid', 'Nicolas Ribeiro Melo', 'Alameda dos Ipês', '198', '00000014'),
    ('00000000015', 'hospede15@example.invalid', 'Olívia Barros Cardoso', 'Rua das Palmeiras', '205', '00000015'),
    ('00000000016', 'hospede16@example.invalid', 'Paulo César Andrade', 'Avenida das Orquídeas', '212', '00000016'),
    ('00000000017', 'hospede17@example.invalid', 'Renata Moura Campos', 'Rua dos Jacarandás', '219', '00000017'),
    ('00000000018', 'hospede18@example.invalid', 'Sérgio Pires Santana', 'Alameda dos Cedros', '226', '00000018'),
    ('00000000019', 'hospede19@example.invalid', 'Tatiana Alves Reis', 'Rua das Acácias', '233', '00000019'),
    ('00000000020', 'hospede20@example.invalid', 'Vitor Hugo Fonseca', 'Alameda dos Ipês', '240', '00000020'),
    ('00000000021', 'hospede21@example.invalid', 'Amanda Cristina Freitas', 'Rua das Palmeiras', '247', '00000021'),
    ('00000000022', 'hospede22@example.invalid', 'Bernardo Souza Brito', 'Avenida das Orquídeas', '254', '00000022'),
    ('00000000023', 'hospede23@example.invalid', 'Cecília Mendes Araújo', 'Rua dos Jacarandás', '261', '00000023'),
    ('00000000024', 'hospede24@example.invalid', 'Daniel Oliveira Castro', 'Alameda dos Cedros', '268', '00000024'),
    ('00000000025', 'hospede25@example.invalid', 'Eduarda Santos Peixoto', 'Rua das Acácias', '275', '00000025'),
    ('00000000026', 'hospede26@example.invalid', 'Fernando Silva Macedo', 'Alameda dos Ipês', '282', '00000026'),
    ('00000000027', 'hospede27@example.invalid', 'Giovana Dias Torres', 'Rua das Palmeiras', '289', '00000027'),
    ('00000000028', 'hospede28@example.invalid', 'Igor Carvalho Pinto', 'Avenida das Orquídeas', '296', '00000028'),
    ('00000000029', 'hospede29@example.invalid', 'Juliana Borges Xavier', 'Rua dos Jacarandás', '303', '00000029'),
    ('00000000030', 'hospede30@example.invalid', 'Leandro Gomes Figueira', 'Alameda dos Cedros', '310', '00000030');

-- 2. TELEFONES: 30 registros
-- Um telefone de teste por hóspede.
INSERT INTO TELEFONES
    (Telefone, Hosp_CPF)
VALUES
    ('00000100001', '00000000001'),
    ('00000100002', '00000000002'),
    ('00000100003', '00000000003'),
    ('00000100004', '00000000004'),
    ('00000100005', '00000000005'),
    ('00000100006', '00000000006'),
    ('00000100007', '00000000007'),
    ('00000100008', '00000000008'),
    ('00000100009', '00000000009'),
    ('00000100010', '00000000010'),
    ('00000100011', '00000000011'),
    ('00000100012', '00000000012'),
    ('00000100013', '00000000013'),
    ('00000100014', '00000000014'),
    ('00000100015', '00000000015'),
    ('00000100016', '00000000016'),
    ('00000100017', '00000000017'),
    ('00000100018', '00000000018'),
    ('00000100019', '00000000019'),
    ('00000100020', '00000000020'),
    ('00000100021', '00000000021'),
    ('00000100022', '00000000022'),
    ('00000100023', '00000000023'),
    ('00000100024', '00000000024'),
    ('00000100025', '00000000025'),
    ('00000100026', '00000000026'),
    ('00000100027', '00000000027'),
    ('00000100028', '00000000028'),
    ('00000100029', '00000000029'),
    ('00000100030', '00000000030');

-- 3. QUARTO: 30 registros
-- 14 disponíveis, 6 ocupados, 6 em manutenção e 4 em limpeza.
-- DATA_MAN representa a PRÓXIMA manutenção, inclusive nos quartos já em manutenção.
-- Varanda varia somente nos Premium; piscina privativa somente nos Presidenciais.
INSERT INTO QUARTO
    (NUM_ID, STATUS, DATA_MAN, ANDAR, Lim_hospedes, nro_camas, Preco_diaria, Tipo_Quarto, Com_Varanda, Com_Piscina)
VALUES
    (101, 'DISPONIVEL', CURRENT_DATE + 91, 1, 1, 1, 350.00, 'PADRAO', FALSE, FALSE),
    (102, 'DISPONIVEL', CURRENT_DATE + 92, 1, 1, 1, 375.00, 'PADRAO', FALSE, FALSE),
    (103, 'DISPONIVEL', CURRENT_DATE + 93, 1, 1, 1, 400.00, 'PADRAO', FALSE, FALSE),
    (104, 'DISPONIVEL', CURRENT_DATE + 94, 1, 1, 1, 425.00, 'PADRAO', FALSE, FALSE),
    (105, 'DISPONIVEL', CURRENT_DATE + 95, 1, 1, 1, 450.00, 'PADRAO', FALSE, FALSE),
    (106, 'DISPONIVEL', CURRENT_DATE + 96, 1, 1, 1, 475.00, 'PADRAO', FALSE, FALSE),
    (107, 'DISPONIVEL', CURRENT_DATE + 97, 1, 1, 1, 500.00, 'PADRAO', FALSE, FALSE),
    (108, 'DISPONIVEL', CURRENT_DATE + 98, 1, 1, 1, 525.00, 'PADRAO', FALSE, FALSE),
    (109, 'DISPONIVEL', CURRENT_DATE + 99, 1, 1, 1, 550.00, 'PADRAO', FALSE, FALSE),
    (110, 'DISPONIVEL', CURRENT_DATE + 100, 1, 1, 1, 575.00, 'PADRAO', FALSE, FALSE),
    (201, 'OCUPADO', CURRENT_DATE + 101, 2, 2, 1, 650.00, 'PREMIUM', FALSE, FALSE),
    (202, 'OCUPADO', CURRENT_DATE + 102, 2, 2, 1, 700.00, 'PREMIUM', TRUE, FALSE),
    (203, 'OCUPADO', CURRENT_DATE + 103, 2, 2, 1, 750.00, 'PREMIUM', FALSE, FALSE),
    (204, 'OCUPADO', CURRENT_DATE + 104, 2, 2, 1, 800.00, 'PREMIUM', TRUE, FALSE),
    (205, 'OCUPADO', CURRENT_DATE + 105, 2, 2, 1, 850.00, 'PREMIUM', FALSE, FALSE),
    (206, 'OCUPADO', CURRENT_DATE + 106, 2, 2, 1, 900.00, 'PREMIUM', TRUE, FALSE),
    (207, 'DISPONIVEL', CURRENT_DATE + 107, 2, 2, 1, 950.00, 'PREMIUM', FALSE, FALSE),
    (208, 'DISPONIVEL', CURRENT_DATE + 108, 2, 2, 1, 1000.00, 'PREMIUM', TRUE, FALSE),
    (209, 'DISPONIVEL', CURRENT_DATE + 109, 2, 2, 1, 1050.00, 'PREMIUM', FALSE, FALSE),
    (210, 'MANUTENCAO', CURRENT_DATE + 2, 2, 2, 1, 1100.00, 'PREMIUM', TRUE, FALSE),
    (301, 'MANUTENCAO', CURRENT_DATE + 3, 3, 2, 1, 1800.00, 'PRESIDENCIAL', FALSE, FALSE),
    (302, 'MANUTENCAO', CURRENT_DATE + 112, 3, 2, 1, 1900.00, 'PRESIDENCIAL', FALSE, TRUE),
    (303, 'MANUTENCAO', CURRENT_DATE + 113, 3, 2, 1, 2000.00, 'PRESIDENCIAL', FALSE, FALSE),
    (304, 'MANUTENCAO', CURRENT_DATE + 114, 3, 2, 1, 2100.00, 'PRESIDENCIAL', FALSE, TRUE),
    (305, 'MANUTENCAO', CURRENT_DATE + 115, 3, 2, 1, 2200.00, 'PRESIDENCIAL', FALSE, FALSE),
    (306, 'DISPONIVEL', CURRENT_DATE + 116, 3, 2, 1, 2300.00, 'PRESIDENCIAL', FALSE, TRUE),
    (307, 'LIMPEZA', CURRENT_DATE + 117, 3, 2, 1, 2400.00, 'PRESIDENCIAL', FALSE, FALSE),
    (308, 'LIMPEZA', CURRENT_DATE + 118, 3, 2, 1, 2500.00, 'PRESIDENCIAL', FALSE, TRUE),
    (309, 'LIMPEZA', CURRENT_DATE + 119, 3, 2, 1, 2600.00, 'PRESIDENCIAL', FALSE, FALSE),
    (310, 'LIMPEZA', CURRENT_DATE + 120, 3, 2, 1, 2700.00, 'PRESIDENCIAL', FALSE, TRUE);

-- 4. CAMA: 30 registros
-- Uma cama em cada quarto; a quantidade coincide com nro_camas.
INSERT INTO CAMA
    (N_Serie, Tipo, Quarto_ID)
VALUES
    ('CAMA-TESTE-0001', 'VIUVA', 101),
    ('CAMA-TESTE-0002', 'VIUVA', 102),
    ('CAMA-TESTE-0003', 'VIUVA', 103),
    ('CAMA-TESTE-0004', 'VIUVA', 104),
    ('CAMA-TESTE-0005', 'VIUVA', 105),
    ('CAMA-TESTE-0006', 'VIUVA', 106),
    ('CAMA-TESTE-0007', 'VIUVA', 107),
    ('CAMA-TESTE-0008', 'VIUVA', 108),
    ('CAMA-TESTE-0009', 'VIUVA', 109),
    ('CAMA-TESTE-0010', 'VIUVA', 110),
    ('CAMA-TESTE-0011', 'QUEEN', 201),
    ('CAMA-TESTE-0012', 'QUEEN', 202),
    ('CAMA-TESTE-0013', 'QUEEN', 203),
    ('CAMA-TESTE-0014', 'QUEEN', 204),
    ('CAMA-TESTE-0015', 'QUEEN', 205),
    ('CAMA-TESTE-0016', 'QUEEN', 206),
    ('CAMA-TESTE-0017', 'QUEEN', 207),
    ('CAMA-TESTE-0018', 'QUEEN', 208),
    ('CAMA-TESTE-0019', 'QUEEN', 209),
    ('CAMA-TESTE-0020', 'QUEEN', 210),
    ('CAMA-TESTE-0021', 'KING', 301),
    ('CAMA-TESTE-0022', 'KING', 302),
    ('CAMA-TESTE-0023', 'KING', 303),
    ('CAMA-TESTE-0024', 'KING', 304),
    ('CAMA-TESTE-0025', 'KING', 305),
    ('CAMA-TESTE-0026', 'KING', 306),
    ('CAMA-TESTE-0027', 'KING', 307),
    ('CAMA-TESTE-0028', 'KING', 308),
    ('CAMA-TESTE-0029', 'KING', 309),
    ('CAMA-TESTE-0030', 'KING', 310);

-- 5. RESERVA: 30 registros
-- 900001-900012: finalizadas; 900013-900018: em andamento;
-- 900019: check-in hoje; 900021: não comparecimento (check-in ontem);
-- 900020/900022-900024: futuras; 900025-900030: canceladas antecipadamente.
-- Os quartos 307-310 tiveram checkout hoje e estão em limpeza.
-- Canceladas sem multa pré-aplicada; 900025 tem check-in previsto para hoje,
-- e as demais têm check-in futuro, permitindo testar a rotina do RF3.
INSERT INTO RESERVA
    (ID, Situacao, Check_in, Check_out, Tudo_incluso, Hosp_Resp_CPF, Quarto_ID)
VALUES
    (900001, 'FINALIZADO', CURRENT_DATE - 42, CURRENT_DATE - 38, FALSE, '00000000001', 101),
    (900002, 'FINALIZADO', CURRENT_DATE - 39, CURRENT_DATE - 34, TRUE, '00000000002', 102),
    (900003, 'FINALIZADO', CURRENT_DATE - 36, CURRENT_DATE - 33, FALSE, '00000000003', 103),
    (900004, 'FINALIZADO', CURRENT_DATE - 33, CURRENT_DATE - 29, TRUE, '00000000004', 104),
    (900005, 'FINALIZADO', CURRENT_DATE - 30, CURRENT_DATE - 25, FALSE, '00000000005', 105),
    (900006, 'FINALIZADO', CURRENT_DATE - 27, CURRENT_DATE - 24, TRUE, '00000000006', 106),
    (900007, 'FINALIZADO', CURRENT_DATE - 24, CURRENT_DATE - 20, FALSE, '00000000007', 107),
    (900008, 'FINALIZADO', CURRENT_DATE - 21, CURRENT_DATE - 16, TRUE, '00000000008', 108),
    (900009, 'FINALIZADO', CURRENT_DATE - 2, CURRENT_DATE, FALSE, '00000000009', 307),
    (900010, 'FINALIZADO', CURRENT_DATE - 3, CURRENT_DATE, TRUE, '00000000010', 308),
    (900011, 'FINALIZADO', CURRENT_DATE - 4, CURRENT_DATE, FALSE, '00000000011', 309),
    (900012, 'FINALIZADO', CURRENT_DATE - 2, CURRENT_DATE, TRUE, '00000000012', 310),
    (900013, 'EM ANDAMENTO', CURRENT_DATE - 1, CURRENT_DATE + 2, FALSE, '00000000013', 201),
    (900014, 'EM ANDAMENTO', CURRENT_DATE - 2, CURRENT_DATE + 3, TRUE, '00000000014', 202),
    (900015, 'EM ANDAMENTO', CURRENT_DATE - 3, CURRENT_DATE + 4, FALSE, '00000000015', 203),
    (900016, 'EM ANDAMENTO', CURRENT_DATE - 4, CURRENT_DATE + 5, TRUE, '00000000016', 204),
    (900017, 'EM ANDAMENTO', CURRENT_DATE - 3, CURRENT_DATE, FALSE, '00000000017', 205),
    (900018, 'EM ANDAMENTO', CURRENT_DATE - 4, CURRENT_DATE, TRUE, '00000000018', 206),
    (900019, 'RESERVADO', CURRENT_DATE, CURRENT_DATE + 3, FALSE, '00000000019', 101),
    (900020, 'RESERVADO', CURRENT_DATE + 10, CURRENT_DATE + 14, TRUE, '00000000020', 102),
    (900021, 'RESERVADO', CURRENT_DATE - 1, CURRENT_DATE + 1, FALSE, '00000000021', 103),
    (900022, 'RESERVADO', CURRENT_DATE + 16, CURRENT_DATE + 19, TRUE, '00000000022', 104),
    (900023, 'RESERVADO', CURRENT_DATE + 19, CURRENT_DATE + 23, FALSE, '00000000023', 105),
    (900024, 'RESERVADO', CURRENT_DATE + 22, CURRENT_DATE + 24, TRUE, '00000000024', 106),
    (900025, 'CANCELADO', CURRENT_DATE, CURRENT_DATE + 3, FALSE, '00000000001', 210),
    (900026, 'CANCELADO', CURRENT_DATE + 12, CURRENT_DATE + 15, TRUE, '00000000002', 301),
    (900027, 'CANCELADO', CURRENT_DATE + 14, CURRENT_DATE + 17, FALSE, '00000000003', 302),
    (900028, 'CANCELADO', CURRENT_DATE + 16, CURRENT_DATE + 19, TRUE, '00000000004', 303),
    (900029, 'CANCELADO', CURRENT_DATE + 18, CURRENT_DATE + 21, FALSE, '00000000005', 304),
    (900030, 'CANCELADO', CURRENT_DATE + 20, CURRENT_DATE + 23, TRUE, '00000000006', 305);

-- 6. EstaEm: 30 registros
-- 24 responsáveis das reservas não canceladas + 6 acompanhantes atuais.
-- Nas seis canceladas, o responsável permanece registrado em RESERVA;
-- elas não têm vínculos de hospedagem nesta massa de teste.
INSERT INTO EstaEm
    (reservaID, hospedeCPF)
VALUES
    (900001, '00000000001'),
    (900002, '00000000002'),
    (900003, '00000000003'),
    (900004, '00000000004'),
    (900005, '00000000005'),
    (900006, '00000000006'),
    (900007, '00000000007'),
    (900008, '00000000008'),
    (900009, '00000000009'),
    (900010, '00000000010'),
    (900011, '00000000011'),
    (900012, '00000000012'),
    (900013, '00000000013'),
    (900014, '00000000014'),
    (900015, '00000000015'),
    (900016, '00000000016'),
    (900017, '00000000017'),
    (900018, '00000000018'),
    (900019, '00000000019'),
    (900020, '00000000020'),
    (900021, '00000000021'),
    (900022, '00000000022'),
    (900023, '00000000023'),
    (900024, '00000000024'),
    (900013, '00000000025'),
    (900014, '00000000026'),
    (900015, '00000000027'),
    (900016, '00000000028'),
    (900017, '00000000029'),
    (900018, '00000000030');

-- 7. CONTA: 30 registros
-- Uma conta por reserva. Canceladas: contas encerradas sem cobrança.
-- 900017 aberta (RF2) e 900018 em fechamento, com checkout previsto para hoje.
INSERT INTO CONTA
    (Reserva_ID, Valor_Multa, Status)
VALUES
    (900001, 0.00, 'FECHADO'),
    (900002, 0.00, 'FECHADO'),
    (900003, 0.00, 'FECHADO'),
    (900004, 0.00, 'FECHADO'),
    (900005, 0.00, 'FECHADO'),
    (900006, 0.00, 'FECHADO'),
    (900007, 0.00, 'FECHADO'),
    (900008, 0.00, 'FECHADO'),
    (900009, 0.00, 'FECHADO'),
    (900010, 0.00, 'FECHADO'),
    (900011, 0.00, 'FECHADO'),
    (900012, 0.00, 'FECHADO'),
    (900013, 0.00, 'ABERTO'),
    (900014, 0.00, 'ABERTO'),
    (900015, 0.00, 'ABERTO'),
    (900016, 0.00, 'ABERTO'),
    (900017, 0.00, 'ABERTO'),
    (900018, 0.00, 'EM FECHAMENTO'),
    (900019, 0.00, 'ABERTO'),
    (900020, 0.00, 'ABERTO'),
    (900021, 0.00, 'ABERTO'),
    (900022, 0.00, 'ABERTO'),
    (900023, 0.00, 'ABERTO'),
    (900024, 0.00, 'ABERTO'),
    (900025, 0.00, 'FECHADO'),
    (900026, 0.00, 'FECHADO'),
    (900027, 0.00, 'FECHADO'),
    (900028, 0.00, 'FECHADO'),
    (900029, 0.00, 'FECHADO'),
    (900030, 0.00, 'FECHADO');

-- 8. ITENS: 30 registros
-- Dois consumos por reserva finalizada e um por reserva em andamento.
-- Valor é o preço nominal do item, mesmo quando Tudo_incluso = TRUE.
-- PISCINA identifica a origem do consumo no hotel, não a piscina privativa do quarto.
-- Repetições de nome E origem para o RF11: água mineral/FRIGOBAR (3),
-- prato executivo/RESTAURANTE (3), água de coco/PISCINA (2), café espresso/LOUNGE (2).
INSERT INTO ITENS
    (ID, Nome, Valor, Origem, Data_Hora_Consumo, Conta_Reserva_ID)
VALUES
    (500001, 'Água mineral 500 ml', 8.50, 'FRIGOBAR', (CURRENT_DATE - 42) + TIME '18:30:00', 900001),
    (500002, 'Prato executivo', 52.90, 'RESTAURANTE', (CURRENT_DATE - 41) + TIME '12:15:00', 900001),
    (500003, 'Água de coco', 14.00, 'PISCINA', (CURRENT_DATE - 39) + TIME '18:30:00', 900002),
    (500004, 'Café espresso', 9.00, 'LOUNGE', (CURRENT_DATE - 38) + TIME '12:15:00', 900002),
    (500005, 'Chocolate', 12.50, 'FRIGOBAR', (CURRENT_DATE - 36) + TIME '18:30:00', 900003),
    (500006, 'Sanduíche', 29.00, 'RESTAURANTE', (CURRENT_DATE - 35) + TIME '12:15:00', 900003),
    (500007, 'Suco tropical', 18.00, 'PISCINA', (CURRENT_DATE - 33) + TIME '18:30:00', 900004),
    (500008, 'Cappuccino', 16.00, 'LOUNGE', (CURRENT_DATE - 32) + TIME '12:15:00', 900004),
    (500009, 'Refrigerante em lata', 10.00, 'FRIGOBAR', (CURRENT_DATE - 30) + TIME '18:30:00', 900005),
    (500010, 'Sobremesa', 24.00, 'RESTAURANTE', (CURRENT_DATE - 29) + TIME '12:15:00', 900005),
    (500011, 'Porção de frutas', 25.00, 'PISCINA', (CURRENT_DATE - 27) + TIME '18:30:00', 900006),
    (500012, 'Chá gelado', 13.00, 'LOUNGE', (CURRENT_DATE - 26) + TIME '12:15:00', 900006),
    (500013, 'Barra de cereal', 9.00, 'FRIGOBAR', (CURRENT_DATE - 24) + TIME '18:30:00', 900007),
    (500014, 'Salada', 37.00, 'RESTAURANTE', (CURRENT_DATE - 23) + TIME '12:15:00', 900007),
    (500015, 'Batata frita', 27.00, 'PISCINA', (CURRENT_DATE - 21) + TIME '18:30:00', 900008),
    (500016, 'Biscoitos', 11.00, 'LOUNGE', (CURRENT_DATE - 20) + TIME '12:15:00', 900008),
    (500017, 'Água com gás', 9.00, 'FRIGOBAR', (CURRENT_DATE - 2) + TIME '18:30:00', 900009),
    (500018, 'Massa ao molho', 59.00, 'RESTAURANTE', (CURRENT_DATE - 1) + TIME '12:15:00', 900009),
    (500019, 'Sanduíche natural', 31.00, 'PISCINA', (CURRENT_DATE - 3) + TIME '18:30:00', 900010),
    (500020, 'Café com leite', 12.00, 'LOUNGE', (CURRENT_DATE - 2) + TIME '12:15:00', 900010),
    (500021, 'Mix de castanhas', 19.00, 'FRIGOBAR', (CURRENT_DATE - 4) + TIME '18:30:00', 900011),
    (500022, 'Sopa do dia', 32.00, 'RESTAURANTE', (CURRENT_DATE - 3) + TIME '12:15:00', 900011),
    (500023, 'Água de coco', 14.00, 'PISCINA', (CURRENT_DATE - 2) + TIME '18:30:00', 900012),
    (500024, 'Café espresso', 9.00, 'LOUNGE', (CURRENT_DATE - 1) + TIME '12:15:00', 900012),
    (500025, 'Água mineral 500 ml', 8.50, 'FRIGOBAR', (CURRENT_DATE - 1) + TIME '18:30:00', 900013),
    (500026, 'Prato executivo', 52.90, 'RESTAURANTE', (CURRENT_DATE - 2) + TIME '18:30:00', 900014),
    (500027, 'Água mineral 500 ml', 8.50, 'PISCINA', (CURRENT_DATE - 3) + TIME '18:30:00', 900015),
    (500028, 'Cookie', 8.50, 'LOUNGE', (CURRENT_DATE - 4) + TIME '18:30:00', 900016),
    (500029, 'Água mineral 500 ml', 8.50, 'FRIGOBAR', (CURRENT_DATE - 3) + TIME '18:30:00', 900017),
    (500030, 'Prato executivo', 52.90, 'RESTAURANTE', (CURRENT_DATE - 4) + TIME '18:30:00', 900018);

-- 9. PAGAMENTO: 30 registros
-- 30 transações: 18 nas finalizadas, 6 nas atuais e 6 nas reservadas.
-- 900001-900006: adiantamento + saldo; 900007-900012: pagamento integral.
-- As demais não canceladas têm adiantamentos parciais, exceto 900016
-- (bonificação) e 900017 (adiantamento cobrindo todas as diárias).
-- Valores dos adiantamentos são exemplos, não uma porcentagem obrigatória.
-- BONIFICACAO segue o crédito somado pelo RF2/RF6, permitindo filtrar no RF8.
INSERT INTO PAGAMENTO
    (ID, Valor, Forma, Tipo, Data_Hora_Pag, Conta_Reserva_ID)
VALUES
    (700001, 225.00, 'PIX', 'ADIANTAMENTO', (CURRENT_DATE - 49) + TIME '10:00:00', 900001),
    (700002, 1236.40, 'CREDITO', 'NORMAL', (CURRENT_DATE - 39) + TIME '21:00:00', 900001),
    (700003, 250.00, 'DEBITO', 'ADIANTAMENTO', (CURRENT_DATE - 46) + TIME '10:00:00', 900002),
    (700004, 1625.00, 'DINHEIRO', 'NORMAL', (CURRENT_DATE - 35) + TIME '21:00:00', 900002),
    (700005, 275.00, 'PIX', 'ADIANTAMENTO', (CURRENT_DATE - 43) + TIME '10:00:00', 900003),
    (700006, 966.50, 'CREDITO', 'NORMAL', (CURRENT_DATE - 34) + TIME '21:00:00', 900003),
    (700007, 300.00, 'DEBITO', 'ADIANTAMENTO', (CURRENT_DATE - 40) + TIME '10:00:00', 900004),
    (700008, 1400.00, 'DINHEIRO', 'NORMAL', (CURRENT_DATE - 30) + TIME '21:00:00', 900004),
    (700009, 325.00, 'PIX', 'ADIANTAMENTO', (CURRENT_DATE - 37) + TIME '10:00:00', 900005),
    (700010, 1959.00, 'CREDITO', 'NORMAL', (CURRENT_DATE - 26) + TIME '21:00:00', 900005),
    (700011, 350.00, 'DEBITO', 'ADIANTAMENTO', (CURRENT_DATE - 34) + TIME '10:00:00', 900006),
    (700012, 1075.00, 'DINHEIRO', 'NORMAL', (CURRENT_DATE - 25) + TIME '21:00:00', 900006),
    (700013, 2046.00, 'PIX', 'NORMAL', (CURRENT_DATE - 21) + TIME '21:00:00', 900007),
    (700014, 2625.00, 'CREDITO', 'NORMAL', (CURRENT_DATE - 17) + TIME '21:00:00', 900008),
    (700015, 4868.00, 'DEBITO', 'NORMAL', (CURRENT_DATE - 1) + TIME '21:00:00', 900009),
    (700016, 7500.00, 'DINHEIRO', 'NORMAL', (CURRENT_DATE - 1) + TIME '21:00:00', 900010),
    (700017, 10451.00, 'PIX', 'NORMAL', (CURRENT_DATE - 1) + TIME '21:00:00', 900011),
    (700018, 5400.00, 'CREDITO', 'NORMAL', (CURRENT_DATE - 1) + TIME '21:00:00', 900012),
    (700019, 250.00, 'DEBITO', 'ADIANTAMENTO', (CURRENT_DATE - 6) + TIME '09:00:00', 900013),
    (700020, 275.00, 'DINHEIRO', 'ADIANTAMENTO', (CURRENT_DATE - 7) + TIME '09:00:00', 900014),
    (700021, 300.00, 'PIX', 'ADIANTAMENTO', (CURRENT_DATE - 8) + TIME '09:00:00', 900015),
    (700022, 325.00, 'CREDITO', 'BONIFICACAO', (CURRENT_DATE - 3) + TIME '09:00:00', 900016),
    (700023, 2550.00, 'DEBITO', 'ADIANTAMENTO', (CURRENT_DATE - 8) + TIME '09:00:00', 900017),
    (700024, 375.00, 'DINHEIRO', 'ADIANTAMENTO', (CURRENT_DATE - 9) + TIME '09:00:00', 900018),
    (700025, 400.00, 'PIX', 'ADIANTAMENTO', (CURRENT_DATE - 5) + TIME '09:00:00', 900019),
    (700026, 425.00, 'CREDITO', 'ADIANTAMENTO', (CURRENT_DATE - 5) + TIME '09:00:00', 900020),
    (700027, 450.00, 'DEBITO', 'ADIANTAMENTO', (CURRENT_DATE - 5) + TIME '09:00:00', 900021),
    (700028, 475.00, 'DINHEIRO', 'ADIANTAMENTO', (CURRENT_DATE - 5) + TIME '09:00:00', 900022),
    (700029, 500.00, 'PIX', 'ADIANTAMENTO', (CURRENT_DATE - 5) + TIME '09:00:00', 900023),
    (700030, 525.00, 'CREDITO', 'ADIANTAMENTO', (CURRENT_DATE - 5) + TIME '09:00:00', 900024);

-- ============================================================================
-- APURAÇÃO DA CONTA: estrutura temporária apenas para conferir esta carga.
-- Os valores dos itens são agregados antes do JOIN com os pagamentos, evitando
-- multiplicar consumos ou pagamentos em contas com várias transações.
-- ============================================================================
CREATE TEMP VIEW resumo_contas_carga_hotel AS
WITH consumo AS (
    SELECT Conta_Reserva_ID AS reserva_id,
           COUNT(*) AS qtd_consumos,
           SUM(Valor) AS valor_nominal
    FROM ITENS
    GROUP BY Conta_Reserva_ID
), pago AS (
    SELECT Conta_Reserva_ID AS reserva_id,
           COUNT(*) AS qtd_pagamentos,
           SUM(Valor) AS valor_pago
    FROM PAGAMENTO
    GROUP BY Conta_Reserva_ID
), base AS (
    SELECT r.ID AS reserva_id,
           h.Nome AS responsavel,
           r.Quarto_ID AS quarto,
           r.Situacao AS situacao_reserva,
           c.Status AS status_conta,
           r.Check_in,
           r.Check_out,
           r.Tudo_incluso,
           (r.Check_out - r.Check_in) AS diarias,
           q.Preco_diaria,
           ((r.Check_out - r.Check_in) * q.Preco_diaria)::NUMERIC(15,2)
               AS valor_reserva_previsto,
           CASE WHEN r.Situacao = 'CANCELADO' THEN 0.00
                ELSE (r.Check_out - r.Check_in) * q.Preco_diaria
           END::NUMERIC(15,2) AS hospedagem_cobrada,
           COALESCE(i.qtd_consumos, 0) AS qtd_consumos,
           COALESCE(i.valor_nominal, 0.00)::NUMERIC(15,2) AS consumo_registrado,
           CASE WHEN r.Tudo_incluso OR r.Situacao = 'CANCELADO' THEN 0.00
                ELSE COALESCE(i.valor_nominal, 0.00)
           END::NUMERIC(15,2) AS consumo_cobrado,
           COALESCE(c.Valor_Multa, 0.00)::NUMERIC(15,2) AS multa,
           COALESCE(p.qtd_pagamentos, 0) AS qtd_pagamentos,
           COALESCE(p.valor_pago, 0.00)::NUMERIC(15,2) AS total_pago
    FROM RESERVA AS r
    JOIN HOSPEDE AS h ON h.CPF = r.Hosp_Resp_CPF
    JOIN QUARTO AS q ON q.NUM_ID = r.Quarto_ID
    JOIN CONTA AS c ON c.Reserva_ID = r.ID
    LEFT JOIN consumo AS i ON i.reserva_id = r.ID
    LEFT JOIN pago AS p ON p.reserva_id = r.ID
)
SELECT base.*,
       (hospedagem_cobrada + consumo_cobrado + multa)::NUMERIC(15,2) AS total_devido,
       (hospedagem_cobrada + consumo_cobrado + multa - total_pago)::NUMERIC(15,2) AS saldo
FROM base;

-- ============================================================================
-- VERIFICAÇÕES DA MASSA (além das PK, FK e CHECK já presentes no DDL).
-- Estas verificações descrevem os cenários deste arquivo; não acrescentam
-- restrições permanentes nem novas regras de negócio às tabelas do hotel.
-- ============================================================================
DO $validacao$
DECLARE
    v RECORD;
BEGIN
    FOR v IN
        SELECT 'HOSPEDE' AS tabela, COUNT(*) AS total FROM HOSPEDE
        UNION ALL SELECT 'TELEFONES', COUNT(*) FROM TELEFONES
        UNION ALL SELECT 'QUARTO', COUNT(*) FROM QUARTO
        UNION ALL SELECT 'CAMA', COUNT(*) FROM CAMA
        UNION ALL SELECT 'RESERVA', COUNT(*) FROM RESERVA
        UNION ALL SELECT 'ESTAEM', COUNT(*) FROM EstaEm
        UNION ALL SELECT 'CONTA', COUNT(*) FROM CONTA
        UNION ALL SELECT 'ITENS', COUNT(*) FROM ITENS
        UNION ALL SELECT 'PAGAMENTO', COUNT(*) FROM PAGAMENTO
    LOOP
        IF v.total <> 30 THEN
            RAISE EXCEPTION 'A tabela % possui % linhas; esperado: 30.', v.tabela, v.total;
        END IF;
    END LOOP;

    IF EXISTS (
        SELECT 1 FROM RESERVA AS r
        LEFT JOIN CONTA AS c ON c.Reserva_ID = r.ID
        WHERE c.Reserva_ID IS NULL OR r.Hosp_Resp_CPF IS NULL
    ) THEN
        RAISE EXCEPTION 'Reserva sem responsável ou sem conta.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM RESERVA AS r
        WHERE r.Situacao <> 'CANCELADO'
          AND NOT EXISTS (
              SELECT 1 FROM EstaEm AS e
              WHERE e.reservaID = r.ID AND e.hospedeCPF = r.Hosp_Resp_CPF
          )
    ) THEN
        RAISE EXCEPTION 'Responsável ausente de EstaEm em reserva não cancelada.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM QUARTO AS q
        WHERE q.nro_camas <> (SELECT COUNT(*) FROM CAMA AS b WHERE b.Quarto_ID = q.NUM_ID)
           OR q.DATA_MAN <= CURRENT_DATE
           OR (q.Com_Varanda AND q.Tipo_Quarto <> 'PREMIUM')
           OR (q.Com_Piscina AND q.Tipo_Quarto <> 'PRESIDENCIAL')
    ) THEN
        RAISE EXCEPTION 'Quarto com camas, próxima manutenção ou características inconsistentes.';
    END IF;

    -- UNION elimina a repetição do responsável já cadastrado em EstaEm.
    IF EXISTS (
        WITH ocupantes AS (
            SELECT ID AS reserva_id, Hosp_Resp_CPF AS cpf FROM RESERVA
            UNION
            SELECT reservaID, hospedeCPF FROM EstaEm
        )
        SELECT 1
        FROM ocupantes AS o
        JOIN RESERVA AS r ON r.ID = o.reserva_id
        JOIN QUARTO AS q ON q.NUM_ID = r.Quarto_ID
        GROUP BY r.ID, q.Lim_hospedes
        HAVING COUNT(*) > q.Lim_hospedes
    ) THEN
        RAISE EXCEPTION 'Quantidade de hóspedes superior à capacidade do quarto.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM RESERVA
        WHERE Check_out <= Check_in
           OR (Situacao = 'FINALIZADO' AND Check_out > CURRENT_DATE)
           OR (Situacao = 'EM ANDAMENTO' AND
               (Check_in > CURRENT_DATE OR Check_out < CURRENT_DATE))
           -- 900021 permanece reservada com entrada vencida para testar o RF5.
           OR (Situacao = 'RESERVADO' AND Check_in < CURRENT_DATE AND ID <> 900021)
    ) THEN
        RAISE EXCEPTION 'Datas incompatíveis com a situação da reserva.';
    END IF;

    -- Duas estadias podem compartilhar a data de saída/entrada, pois o DDL
    -- armazena DATE, não o horário de checkout/check-in.
    IF EXISTS (
        SELECT 1 FROM RESERVA AS a
        JOIN RESERVA AS b ON a.Quarto_ID = b.Quarto_ID AND a.ID < b.ID
        WHERE a.Situacao <> 'CANCELADO' AND b.Situacao <> 'CANCELADO'
          AND a.Check_in < b.Check_out AND b.Check_in < a.Check_out
    ) THEN
        RAISE EXCEPTION 'Reservas não canceladas sobrepostas para o mesmo quarto.';
    END IF;

    IF EXISTS (
        WITH ocupantes AS (
            SELECT ID AS reserva_id, Hosp_Resp_CPF AS cpf FROM RESERVA
            UNION
            SELECT reservaID, hospedeCPF FROM EstaEm
        )
        SELECT 1 FROM ocupantes AS oa
        JOIN ocupantes AS ob ON oa.cpf = ob.cpf AND oa.reserva_id < ob.reserva_id
        JOIN RESERVA AS a ON a.ID = oa.reserva_id
        JOIN RESERVA AS b ON b.ID = ob.reserva_id
        WHERE a.Situacao <> 'CANCELADO' AND b.Situacao <> 'CANCELADO'
          AND a.Check_in < b.Check_out AND b.Check_in < a.Check_out
    ) THEN
        RAISE EXCEPTION 'Hóspede associado a estadias simultâneas.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM QUARTO AS q
        WHERE (q.Status = 'OCUPADO' AND NOT EXISTS (
                   SELECT 1 FROM RESERVA AS r
                   WHERE r.Quarto_ID = q.NUM_ID AND r.Situacao = 'EM ANDAMENTO'))
           OR (q.Status <> 'OCUPADO' AND EXISTS (
                   SELECT 1 FROM RESERVA AS r
                   WHERE r.Quarto_ID = q.NUM_ID AND r.Situacao = 'EM ANDAMENTO'))
    ) THEN
        RAISE EXCEPTION 'Status do quarto incompatível com as hospedagens em andamento.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM RESERVA AS r JOIN QUARTO AS q ON q.NUM_ID = r.Quarto_ID
        WHERE r.Situacao = 'RESERVADO' AND q.Status IN ('MANUTENCAO', 'LIMPEZA')
    ) OR EXISTS (
        SELECT 1 FROM QUARTO AS q
        WHERE q.Status = 'LIMPEZA' AND NOT EXISTS (
            SELECT 1 FROM RESERVA AS r
            WHERE r.Quarto_ID = q.NUM_ID AND r.Situacao = 'FINALIZADO'
              AND r.Check_out = CURRENT_DATE
        )
    ) THEN
        RAISE EXCEPTION 'Cenários de reserva futura ou de quarto em limpeza inconsistentes.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM ITENS AS i
        LEFT JOIN RESERVA AS r ON r.ID = i.Conta_Reserva_ID
        WHERE r.ID IS NULL OR i.Valor IS NULL OR i.Valor <= 0
           OR i.Data_Hora_Consumo IS NULL
           OR r.Situacao NOT IN ('EM ANDAMENTO', 'FINALIZADO')
           OR i.Data_Hora_Consumo::DATE < r.Check_in
           OR i.Data_Hora_Consumo::DATE > r.Check_out
           OR i.Data_Hora_Consumo > CURRENT_TIMESTAMP
    ) THEN
        RAISE EXCEPTION 'Consumo sem reserva, com valor inválido ou fora da hospedagem.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM PAGAMENTO AS p
        LEFT JOIN CONTA AS c ON c.Reserva_ID = p.Conta_Reserva_ID
        LEFT JOIN RESERVA AS r ON r.ID = c.Reserva_ID
        WHERE c.Reserva_ID IS NULL OR p.Valor IS NULL OR p.Valor <= 0
           OR p.Data_Hora_Pag IS NULL OR p.Data_Hora_Pag > CURRENT_TIMESTAMP
           OR (p.Tipo = 'ADIANTAMENTO' AND p.Data_Hora_Pag::DATE >= r.Check_in)
    ) THEN
        RAISE EXCEPTION 'Pagamento sem conta, com valor inválido ou data inconsistente.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM resumo_contas_carga_hotel
        WHERE (status_conta = 'FECHADO' AND saldo <> 0)
           OR (status_conta IN ('ABERTO', 'EM FECHAMENTO') AND saldo <= 0)
           OR (Tudo_incluso AND consumo_cobrado <> 0)
           OR (situacao_reserva = 'CANCELADO' AND
               (total_devido <> 0 OR total_pago <> 0 OR qtd_consumos <> 0))
           OR (situacao_reserva <> 'CANCELADO' AND multa <> 0)
    ) THEN
        RAISE EXCEPTION 'Saldo, tudo incluso ou cancelamento financeiramente inconsistente.';
    END IF;

    RAISE NOTICE 'Carga validada: 30 registros em cada tabela; datas, vínculos, ocupação e saldos conferidos.';
END;
$validacao$;

-- RELATÓRIO 1: deve mostrar 30 registros em cada uma das nove tabelas.
SELECT tabela, total
FROM (
    SELECT 'HOSPEDE' AS tabela, COUNT(*) AS total FROM HOSPEDE
    UNION ALL SELECT 'TELEFONES', COUNT(*) FROM TELEFONES
    UNION ALL SELECT 'QUARTO', COUNT(*) FROM QUARTO
    UNION ALL SELECT 'CAMA', COUNT(*) FROM CAMA
    UNION ALL SELECT 'RESERVA', COUNT(*) FROM RESERVA
    UNION ALL SELECT 'ESTAEM', COUNT(*) FROM EstaEm
    UNION ALL SELECT 'CONTA', COUNT(*) FROM CONTA
    UNION ALL SELECT 'ITENS', COUNT(*) FROM ITENS
    UNION ALL SELECT 'PAGAMENTO', COUNT(*) FROM PAGAMENTO
) AS contagem
ORDER BY tabela;

-- RELATÓRIO 2: reservas, consumos, pagamentos e saldos das 30 contas.
-- Em reservas canceladas, valor_reserva_previsto é apenas o valor planejado;
-- total_devido é zero porque estes exemplos não geraram cobrança nem multa.
SELECT reserva_id, responsavel, quarto, situacao_reserva, status_conta,
       Check_in, Check_out, Tudo_incluso, valor_reserva_previsto,
       consumo_registrado, consumo_cobrado, multa, qtd_pagamentos,
       total_devido, total_pago, saldo
FROM resumo_contas_carga_hotel
ORDER BY reserva_id;

-- RELATÓRIO 3: origem dos 30 consumos e parcela efetivamente cobrada.
SELECT i.Origem, COUNT(*) AS quantidade,
       SUM(i.Valor)::NUMERIC(15,2) AS valor_nominal,
       SUM(CASE WHEN r.Tudo_incluso THEN 0 ELSE i.Valor END)::NUMERIC(15,2)
           AS valor_cobrado
FROM ITENS AS i
JOIN RESERVA AS r ON r.ID = i.Conta_Reserva_ID
GROUP BY i.Origem
ORDER BY i.Origem;

-- RELATÓRIO 4: 14 DISPONIVEL, 6 OCUPADO, 6 MANUTENCAO e 4 LIMPEZA.
SELECT Status, COUNT(*) AS quantidade
FROM QUARTO
GROUP BY Status
ORDER BY Status;

-- RELATÓRIO 5: itens agrupados por nome e origem, como no RF11.
-- Período da carga: de CURRENT_DATE - 42 até CURRENT_DATE.
SELECT Nome, Origem, COUNT(*) AS quantidade_consumida,
       SUM(Valor)::NUMERIC(15,2) AS valor_total
FROM ITENS
WHERE Data_Hora_Consumo::DATE BETWEEN CURRENT_DATE - 42 AND CURRENT_DATE
GROUP BY Nome, Origem
ORDER BY quantidade_consumida DESC, valor_total DESC;

DROP VIEW resumo_contas_carga_hotel;
COMMIT;
