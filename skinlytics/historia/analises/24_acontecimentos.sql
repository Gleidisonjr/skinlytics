-- Pergunta: O que aconteceu com os preços em volta de cada marco?
-- Mesmas versões antes e depois. As colunas até o fim seguem essas versões até o mês mais recente e mostram o que sobrou da variação. A coincidência de datas não prova a causa.
with janela as (
  select *, date_trunc('month', dia)::date as mes, (date_trunc('month', dia) - to_months(meses_antes))::date as de,
    least((date_trunc('month', dia) + to_months(meses_depois))::date, (select max(mes) from mensal)) as ate
  from acontecimentos where dia < (select max(mes) from mensal)
), pares as (
  select j.titulo, j.dia, b.preco / a.preco - 1 as variacao, f.preco / a.preco - 1 as ate_o_fim, v.raridade
  from janela j join mensal a on a.mes = j.de join mensal b on b.nome = a.nome and b.mes = j.ate join versoes v on v.nome = a.nome
  left join mensal f on f.nome = a.nome and f.mes = (select max(mes) from mensal)
), vendas as (select mes, sum(vendidas) as unidades from mensal group by mes)
select j.dia, j.titulo, j.de, j.ate, count(*) as versoes, median(variacao) as variacao_tipica, avg((variacao > 0)::int) as parte_subiu,
  median(variacao) filter (raridade = 'Oculto') as variacao_ocultas, median(variacao) filter (raridade = 'Secreto') as variacao_secretas,
  median(variacao) filter (raridade <> 'Oculto') as variacao_das_outras,
  median(ate_o_fim) as variacao_ate_o_fim, median(ate_o_fim) filter (raridade = 'Oculto') as ocultas_ate_o_fim,
  median(ate_o_fim) filter (raridade <> 'Oculto') as outras_ate_o_fim, count(*) - count(ate_o_fim) as sem_preco_no_fim,
  (select unidades from vendas where mes = j.mes) / (select unidades from vendas where mes = j.de) - 1 as unidades_no_mes_do_marco,
  (select sum(unidades) from vendas where mes between j.mes and j.mes + interval 1 month)
    / (select sum(unidades) from vendas where mes between j.mes - interval 2 month and j.mes - interval 1 month) - 1 as unidades_2_meses_contra_2_anteriores,
  j.verificacao, j.fonte
from janela j join pares using (titulo, dia) group by all order by j.dia, j.titulo;
