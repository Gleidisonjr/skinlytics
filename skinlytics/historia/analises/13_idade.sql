-- Pergunta: Skin velha vale mais?
-- Dentro de cada raridade, porque a mistura de raridades muda com a idade. Grupo com menos de 15 versões fica fora.
with i as (
  select raridade, preco, datediff('month', estreia, mes) as meses,
    case when meses < 24 then 'menos de 2 anos' when meses < 60 then '2 a 5 anos' when meses < 96 then '5 a 8 anos' else '8 anos ou mais' end as idade
  from agora
), dois as (select 'Todas' as grupo, * from i union all select raridade, * from i),
referencia as (select grupo, median(preco) as preco_2_a_5 from dois where idade = '2 a 5 anos' group by grupo having count(*) >= 15)
select grupo as raridade, idade, count(*) as versoes, median(preco) as preco_tipico,
  case when any_value(preco_2_a_5) is not null then avg((preco < preco_2_a_5)::int) end as parte_abaixo_do_tipico_de_2_a_5_anos
from dois left join referencia using (grupo) group by grupo, idade having count(*) >= 15 order by grupo = 'Todas' desc, grupo, min(meses);
