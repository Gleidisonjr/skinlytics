-- Pergunta: Qual raridade valorizou mais?
-- Sempre as mesmas versões, já vendidas em janeiro de 2015, comparadas com o próprio preço daquele mês. Só meses com preço próprio. Raridade com menos de 15 versões fica fora.
with cesta as (select nome, raridade, preco as inicial from proprio where mes = date '2015-01-01'),
grupos as (select nome, inicial, 'Todas' as raridade from cesta union all select nome, inicial, raridade from cesta qualify count(*) over (partition by raridade) >= 15)
select mes, raridade, count(*) as versoes, median(preco / inicial) as vezes_o_preco_de_2015
from grupos join (select nome, mes, preco from proprio) using (nome) group by mes, raridade order by raridade = 'Todas' desc, raridade, mes;
