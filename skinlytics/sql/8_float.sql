-- O preço dentro do mesmo desgaste muda com o float exato. Cada anúncio é comparado ao preço típico
-- do próprio item, e o resultado é a mediana de cada centésimo. Anúncios com adesivo já saíram na coleta.
create or replace table float_curva as
with itens_float as (
  select f.nome, f.centesimo, f.anuncios, f.tipico, c.desgaste, c.ordem_desgaste, c.grupo, c.skin_id,
    sum(f.anuncios) over (partition by f.nome) as total,
    median(f.tipico) over (partition by f.nome) as meio
  from '{dados}/floats.parquet' f join catalogo c using (nome)
  where not c.souvenir
)
select ordem_desgaste, centesimo, median(tipico / meio) as razao, quantile_cont(tipico / meio, .25) as q1, quantile_cont(tipico / meio, .75) as q3,
  count(*) as itens, sum(anuncios) as anuncios
from itens_float where total >= 50 and meio >= 200 and anuncios >= 2
group by all having count(*) >= 50 order by ordem_desgaste, centesimo;

-- A curva inteira de 0 a 1: a variação dentro do desgaste vezes o preço do desgaste, com Testada em Campo valendo 1.
create or replace view float_total as
with por_desgaste as (select ordem_desgaste, median(razao) as nivel from desgaste group by 1)
select f.centesimo, f.ordem_desgaste, f.razao * d.nivel as razao, f.q1 * d.nivel as q1, f.q3 * d.nivel as q3, f.itens, f.anuncios
from float_curva f join por_desgaste d using (ordem_desgaste) order by f.centesimo;
