-- Pergunta: Quanto o preço da mesma skin muda de loja para loja?
-- Só versões à venda nas cinco lojas: loja mais cara dividida pela mais barata. Skins de centavos puxam a diferença para cima; por isso as faixas, pelo menor preço.
with d as (
  select greatest(skinport, csfloat, market_csgo, waxpeer, lis_skins) / least(skinport, csfloat, market_csgo, waxpeer, lis_skins) - 1 as diferenca,
    case when least(skinport, csfloat, market_csgo, waxpeer, lis_skins) < 1 then 'até US$ 1' when least(skinport, csfloat, market_csgo, waxpeer, lis_skins) < 10 then 'US$ 1 a 10' else 'US$ 10 ou mais' end as faixa
  from lojas where n_lojas = 5
)
select coalesce(faixa, 'Todas') as faixa, count(*) as versoes, median(diferenca) as diferenca_tipica, quantile_cont(diferenca, .25) as quarto_menor, quantile_cont(diferenca, .75) as quarto_maior
from d group by grouping sets ((), (faixa)) order by grouping(faixa) desc, case faixa when 'até US$ 1' then 1 when 'US$ 1 a 10' then 2 else 3 end;
