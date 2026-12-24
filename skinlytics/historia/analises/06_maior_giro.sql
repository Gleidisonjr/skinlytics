-- Pergunta: Quais skins movimentam mais dinheiro?
-- Mês mais recente, somando todas as versões da skin.
with s as (
  select any_value(arma) || coalesce(' | ' || any_value(pintura), '') as skin, raridade, count(*) filter (vendidas > 0) as versoes_vendidas,
    sum(vendidas)::bigint as unidades, sum(dinheiro) as dinheiro, arg_max(nome, (dinheiro, nome)) as versao_principal
  from agora group by skin_id, raridade
)
select row_number() over (order by dinheiro desc, skin) as posicao, * from s order by posicao limit 20;
