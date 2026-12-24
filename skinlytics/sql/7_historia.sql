-- Treze anos de mercado: resumos do histórico oficial da Steam, feitos por skinlytics/historia (já em dólar, com facas e luvas).
create or replace view historia_ano as from '{analiticos}/painel/ano.parquet';
create or replace view historia_indice as from '{analiticos}/painel/indice.parquet';
create or replace view historia_lancamento as from '{analiticos}/painel/lancamento.parquet';
create or replace view historia_semanal as from '{analiticos}/painel/semanal.parquet';
create or replace view historia_coleta as from '{analiticos}/coleta.parquet';
-- No gráfico de cada skin, só meses com preço próprio (3 dias de venda ou mais).
create or replace view historia_mensal as select nome, mes, preco * 100 as centavos, vendidas as vendas from '{analiticos}/mensal.parquet' where not preco_repetido;

create or replace table noticias as select dia::date as dia, titulo, texto, link from '{dados}/noticias.parquet';

-- Datas conhecidas, com a variação medida na semana seguinte. A coincidência de datas não prova a causa.
create or replace view eventos as
select e.dia, e.titulo, e.texto, e.fonte, s.variacao, s.itens,
  (select variacao from historia_semanal o where o.grupo = 'Covert' and o.dia = e.medir_em) as ocultas,
  (select variacao from historia_semanal m where m.grupo = 'Mil-Spec Grade' and m.dia = e.medir_em) as militares
from read_csv('{pacote}/eventos.csv', header = true) e
join historia_semanal s on s.grupo = 'Todas' and s.dia = e.medir_em
order by e.dia;
