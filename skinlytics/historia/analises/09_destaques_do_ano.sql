-- Pergunta: Quem mais subiu em cada ano?
-- De dezembro a dezembro; o último ano vai até o mês mais recente. Só versões que custavam US$ 1 ou mais no começo,
-- com 10 unidades ou mais nos dois meses, sem Souvenir.
with anos as (select range::int as ano from range(2014, (select year(max(mes)) + 1 from mensal))),
variacao as (
  select ano, a.nome, v.skin_id, v.raridade, v.tipo, a.preco as preco_inicial, b.preco as preco_final, b.preco / a.preco - 1 as variacao,
    a.vendidas >= 10 and b.vendidas >= 10 and not a.preco_repetido and not b.preco_repetido as firme
  from anos join mensal a on a.mes = make_date(ano - 1, 12, 1)
  join mensal b on b.nome = a.nome and b.mes = least(make_date(ano, 12, 1), (select max(mes) from mensal))
  join versoes v on v.nome = a.nome where a.preco >= 1
), fora as (
  select ano, count(*) filter (tipo = 'Souvenir') as fora_por_souvenir, count(*) filter (tipo <> 'Souvenir' and not firme) as fora_por_poucas_vendas from variacao group by ano
), melhor as (select * from variacao where firme and tipo <> 'Souvenir' qualify row_number() over (partition by ano, skin_id order by variacao desc, nome) = 1)
select ano, row_number() over (partition by ano order by variacao desc, nome) as posicao, nome, raridade, preco_inicial, preco_final, variacao,
  fora_por_souvenir, fora_por_poucas_vendas
from melhor join fora using (ano) qualify posicao <= 10 order by ano, posicao;
