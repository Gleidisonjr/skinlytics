-- Comparações entre versões da mesma skin, com vendas da Skinport em 30 dias (ao menos três de cada lado).
-- O preço de referência é de ao menos US$ 1, porque em itens de centavos o arredondamento distorce a razão.

create or replace view desgaste as
select i.nome, i.desgaste, i.ordem_desgaste, i.grupo, i.mediana_30d / t.mediana_30d as razao
from itens i
join itens t on t.skin_id = i.skin_id and t.stattrak = i.stattrak and t.souvenir = i.souvenir and t.desgaste = 'Field-Tested'
where not i.souvenir and i.vendas_30d >= 3 and t.vendas_30d >= 3 and t.mediana_30d >= 100;

create or replace view stattrak as
select s.nome, s.desgaste, s.ordem_desgaste, s.grupo, s.mediana_30d / n.mediana_30d as razao
from itens s
join itens n on n.skin_id = s.skin_id and n.desgaste is not distinct from s.desgaste and not n.stattrak and not n.souvenir
where s.stattrak and s.vendas_30d >= 3 and n.vendas_30d >= 3 and n.mediana_30d >= 100;

-- Steam contra Skinport no mesmo dia: menor anúncio nas duas lojas, para as skins consultadas direto na Steam.
create or replace view lojas as
select i.nome, i.grupo, i.steam, i.menor_anuncio, i.menor_anuncio / i.steam as razao
from itens i
where i.steam_dia = (select max(dia) from skinport_dia) and i.menor_anuncio is not null and i.steam >= 100;
