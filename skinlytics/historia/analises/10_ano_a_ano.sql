-- Pergunta: Qual foi o melhor e o pior ano?
-- Variação de dezembro a dezembro das versões com preço do próprio mês nas duas pontas. O último ano pode estar incompleto.
with anos as (select range::int as ano from range(2014, (select year(max(mes)) + 1 from mensal))),
pontas as (select ano, make_date(ano - 1, 12, 1) as de, least(make_date(ano, 12, 1), (select max(mes) from mensal)) as ate from anos)
select ano, de, ate, count(*) as versoes, median(b.preco / a.preco - 1) as variacao_tipica, avg((b.preco > a.preco)::int) as parte_subiu,
  month(ate) < 12 as incompleto
from pontas join proprio a on a.mes = de join proprio b on b.nome = a.nome and b.mes = ate
group by all order by ano;
