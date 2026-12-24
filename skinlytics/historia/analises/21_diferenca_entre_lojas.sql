-- Pergunta: Quanto o preço da mesma skin muda de loja para loja?
-- Versões à venda em três lojas ou mais: loja mais cara dividida pela mais barata.
with d as (select greatest(skinport, csfloat, market_csgo, waxpeer, lis_skins) / least(skinport, csfloat, market_csgo, waxpeer, lis_skins) - 1 as diferenca from lojas where n_lojas >= 3)
select count(*) as versoes, median(diferenca) as diferenca_tipica, quantile_cont(diferenca, .25) as quarto_menor, quantile_cont(diferenca, .75) as quarto_maior from d;
