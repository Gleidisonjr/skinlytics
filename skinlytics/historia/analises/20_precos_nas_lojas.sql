-- Pergunta: Quanto as outras lojas pedem?
-- Foto de 22/12/2026. O preço típico geral usa só versões com venda na Skinport em 90 dias.
with l as (select *, case when raridade = 'Faca ou luva' then 'Facas e luvas' else 'Armas' end as grupo from lojas join versoes using (nome))
select coalesce(grupo, 'Todas') as grupo, count(*) as versoes, count(*) filter (vendas_90d > 0) as com_venda_em_90_dias, median(menor_preco) as preco_tipico,
  median(menor_preco) filter (vendas_90d > 0) as preco_tipico_com_venda, count(*) filter (menor_preco >= 1000) as acima_de_1000,
  count(*) filter (no_historico) as tambem_no_historico, sum(vendas_90d * coalesce(mediana_90d, 0)) as dinheiro_90_dias_skinport
from l group by grouping sets ((), (grupo)) order by grouping(grupo) desc, grupo;
