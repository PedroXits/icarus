INSERT INTO categorias_financeiras (nome, tipo_movimento, ativo)
SELECT nova.nome, nova.tipo_movimento, TRUE
FROM (VALUES
    ('Consultas jurídicas', 'entrada'),
    ('Honorários contratuais', 'entrada'),
    ('Honorários de êxito', 'entrada'),
    ('Honorários de sucumbência', 'entrada'),
    ('Assessoria jurídica mensal', 'entrada'),
    ('Elaboração de contratos e pareceres', 'entrada'),
    ('Reembolso de despesas pelo cliente', 'entrada'),
    ('Custas judiciais e preparo recursal', 'saida'),
    ('Emolumentos de cartório', 'saida'),
    ('Diligências e correspondentes jurídicos', 'saida'),
    ('Perícias e assistência técnica', 'saida'),
    ('Repasse de honorários a parceiros', 'saida'),
    ('Deslocamentos e hospedagem', 'saida'),
    ('Anuidade da OAB', 'saida'),
    ('Certificados digitais', 'saida'),
    ('Software jurídico e pesquisa de jurisprudência', 'saida'),
    ('Folha de pagamento e encargos', 'saida'),
    ('Tributos do escritório', 'saida')
) AS nova(nome, tipo_movimento)
WHERE NOT EXISTS (
    SELECT 1
    FROM categorias_financeiras existente
    WHERE lower(translate(trim(existente.nome), 'ÁÀÂÃÉÊÍÓÔÕÚÜÇ', 'áàâãéêíóôõúüç')) = lower(nova.nome)
      AND existente.tipo_movimento IN (nova.tipo_movimento, 'ambas')
);
