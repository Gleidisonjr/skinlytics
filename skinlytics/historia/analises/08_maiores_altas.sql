-- Pergunta: Quais skins mais valorizaram desde a estreia?
-- Do 3º mês até o mais recente, com 10 unidades ou mais nos dois meses, sem Souvenir. Versões com um ano ou mais, a melhor de cada skin.
with todas as (
  select a.nome, a.skin_id, a.raridade, a.tipo, a.estreia, a.preco_estreia, t.preco as preco_3_mes, a.preco, a.preco / t.preco as vezes,
    i.nome is not null and f.nome is not null as firme
  from agora a join mensal t on t.nome = a.nome and t.mes = a.estreia + interval 2 month
  left join firmes i on i.nome = a.nome and i.mes = t.mes left join firmes f on f.nome = a.nome and f.mes = a.mes
  where a.estreia <= a.mes - interval 12 month
), dois as (
  select 'todas' as recorte, * from todas union all select '3º mês a partir de US$ 1', * from todas where preco_3_mes >= 1
), fora as (
  select recorte, count(*) filter (tipo = 'Souvenir') as fora_por_souvenir, count(*) filter (tipo <> 'Souvenir' and not firme) as fora_por_poucas_vendas from dois group by recorte
), melhor as (
  select * from dois where firme qualify row_number() over (partition by recorte, skin_id order by vezes desc, nome) = 1
)
select recorte, row_number() over (partition by recorte order by vezes desc, nome) as posicao, nome, raridade, estreia, preco_estreia, preco_3_mes, preco, vezes,
  fora_por_souvenir, fora_por_poucas_vendas
from melhor join fora using (recorte) qualify posicao <= 20 order by recorte desc, posicao;
