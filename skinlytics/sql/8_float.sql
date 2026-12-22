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
