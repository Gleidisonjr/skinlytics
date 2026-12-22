-- Retrato atual de cada item. O preço é o de vendas concluídas na Skinport: a mediana da janela mais curta
-- (7, 30 ou 90 dias) que tenha ao menos três vendas. Com menos que isso, o item aparece sem preço.

create or replace table itens as
with
  vendas as (select * exclude (dia) from skinport_dia where dia = (select max(dia) from skinport_dia)),
  steam as (
    select nome, max(dia) as steam_dia, arg_max(centavos, dia) as steam from steam_dia group by nome
  )
select c.*,
  case when vendas_7d >= 3 then mediana_7d when vendas_30d >= 3 then mediana_30d when vendas_90d >= 3 then mediana_90d end as preco,
  case when vendas_7d >= 3 then 7 when vendas_30d >= 3 then 30 when vendas_90d >= 3 then 90 end as janela,
  v.* exclude (nome), a.centavos as menor_anuncio, o.skinport_n as a_venda, o.a_venda as a_venda_total, s.steam, s.steam_dia,
  -- variação: última semana contra os 90 dias, só com amostra razoável nas duas pontas
  case when vendas_7d >= 3 and vendas_90d >= 20 then mediana_7d / mediana_90d - 1 end as variacao
from catalogo c
left join vendas v using (nome)
left join (from lojas_dia where loja = 'skinport') a using (nome)
left join lojas_oferta o using (nome)
left join steam s using (nome)
where v.vendas_90d > 0 or o.a_venda > 0 or s.steam is not null;
