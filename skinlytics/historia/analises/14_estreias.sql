-- Pergunta: Quantas skins existem e quando chegaram?
with chegada as (select year(estreia) as ano, count(*) as versoes_novas, count(distinct skin_id) as skins from versoes where no_historico group by 1),
fim as (select year(mes) as ano, count(*) as versoes_com_preco from mensal where mes in (select max(mes) from mensal group by year(mes)) group by 1)
select ano, coalesce(versoes_novas, 0) as versoes_novas, coalesce(skins, 0) as skins_com_versao_nova,
  sum(coalesce(versoes_novas, 0)) over (order by ano)::int as versoes_acumuladas, versoes_com_preco as com_preco_no_fim_do_ano
from fim left join chegada using (ano) order by ano;
