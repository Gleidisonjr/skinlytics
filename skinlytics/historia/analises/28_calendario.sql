-- Pergunta: Em que mês e dia da semana se vende mais?
-- Unidades por dia no mês divididas pela média do próprio ano, só anos completos; unidades do dia divididas pela média da própria semana, só semanas completas.
with por_mes as (
  select year(dia) as periodo, month(dia) as ordem, avg(unidades) as valor from por_dia group by all
), anos as (
  select 'mês' as recorte, ordem, valor / (select avg(unidades) from por_dia where year(dia) = periodo) as vezes from por_mes
  where periodo in (select year(mes) from meses where completo group by 1 having count(*) = 12)
), semanas as (
  select 'dia da semana' as recorte, isodow(dia) as ordem, unidades / avg(unidades) over semana as vezes, count(*) over semana as dias
  from por_dia window semana as (partition by date_trunc('week', dia))
), tudo as (select * from anos union all select recorte, ordem, vezes from semanas where dias = 7)
select recorte, ordem, case when recorte = 'mês' then ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][ordem]
    else ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'][ordem] end as quando,
  count(*) as periodos, median(vezes) as vezes_a_media, avg((vezes > 1)::int) as parte_acima_da_media
from tudo group by recorte, ordem order by recorte desc, ordem;
