-- As mesmas skins em cinco lojas. Só entram itens de US$ 1 ou mais anunciados em pelo menos quatro delas.
-- Um anúncio abaixo de metade ou acima do dobro da mediana das lojas é quase sempre erro ou item preso, e fica fora.
create or replace table comparador as
with valores as (
  select nome, loja, centavos, median(centavos) over (partition by nome) as meio, count(*) over (partition by nome) as lojas
  from lojas_dia semi join catalogo using (nome)
)
select nome, loja, centavos, centavos / min(centavos) over (partition by nome) - 1 as acima_do_menor,
  centavos / meio as contra_meio, centavos = min(centavos) over (partition by nome) as e_a_menor
from valores where lojas >= 4 and meio >= 100 and centavos between meio / 2 and meio * 2;

create or replace view ranking_lojas as
select loja, count(*) as itens, median(acima_do_menor) as acima_do_menor, avg(e_a_menor::int) as vezes_menor, median(contra_meio) - 1 as contra_meio
from comparador group by loja order by acima_do_menor;
