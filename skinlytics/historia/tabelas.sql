-- Tabelas limpas. {mensal} é o resumo da etapa 1 e {base} é a pasta das tabelas de apoio. Preços em dólar.

create or replace table bruto as
select m.*, max(m.mes) over () as fim from '{mensal}' m semi join '{base}/itens.parquet' using (nome);

-- Um mês só tem preço próprio com 3 dias ou mais de venda. A versão entra com 6 desses meses ou, se estreou há pouco, com 2.
create or replace table entram as
select nome, min(mes) as estreia from bruto where dias >= 3 group by nome, fim
having count(*) >= 6 or (count(*) >= 2 and min(mes) >= fim - interval 6 month);

-- Todos os meses da estreia ao fim. Mês sem preço próprio repete o último, por até 6 meses; depois disso fica fora.
create or replace table mensal as
with meses as (select nome, unnest(generate_series(estreia, (select max(mes) from bruto), interval 1 month))::date as mes from entram),
cheio as (
  select e.nome, e.mes, coalesce(b.vendidas, 0) as vendidas, coalesce(b.dinheiro, 0) as dinheiro, coalesce(b.dias, 0) as dias, b.dias >= 3 as proprio,
    last_value(case when b.dias >= 3 then b.preco end ignore nulls) over w as preco,
    last_value(case when b.dias >= 3 then e.mes end ignore nulls) over w as mes_do_preco
  from meses e left join bruto b on b.nome = e.nome and b.mes = e.mes
  window w as (partition by e.nome order by e.mes rows unbounded preceding)
)
select nome, mes, preco, vendidas, dinheiro, dias, not coalesce(proprio, false) as preco_repetido
from cheio where datediff('month', mes_do_preco, mes) <= 6 order by nome, mes;

create or replace table versoes as
select i.nome, i.skin_id, s.arma, s.pintura,
  case i.grupo when 'Consumer Grade' then 'Consumidor' when 'Industrial Grade' then 'Industrial' when 'Mil-Spec Grade' then 'Militar'
    when 'Restricted' then 'Restrito' when 'Classified' then 'Secreto' when 'Covert' then 'Oculto' when 'Rara especial' then 'Faca ou luva'
    when 'Contraband' then 'Contrabandeado' end as raridade,
  case i.desgaste when 'Factory New' then 'Nova de Fábrica' when 'Minimal Wear' then 'Pouco Usada' when 'Field-Tested' then 'Testada em Campo'
    when 'Well-Worn' then 'Bem Desgastada' when 'Battle-Scarred' then 'Veterana de Guerra' else 'Sem desgaste' end as desgaste,
  case when i.stattrak then 'StatTrak' when i.souvenir then 'Souvenir' else 'Normal' end as tipo,
  s.colecao, s.caixa_principal, s.lancamento, m.estreia, m.ultimo_mes, m.preco_estreia, t.preco as preco_3_mes, m.nome is not null as no_historico
from '{base}/itens.parquet' i join '{base}/skins.parquet' s using (skin_id)
left join (select nome, min(mes) as estreia, max(mes) as ultimo_mes, arg_min(preco, mes) as preco_estreia from mensal group by nome) m using (nome)
left join mensal t on t.nome = m.nome and t.mes = m.estreia + interval 2 month and not t.preco_repetido
order by i.nome;

create or replace table cambio as
select date_trunc('month', dia)::date as mes, avg(reais) as reais_por_dolar from '{base}/dolar.csv'
where dia >= (select min(mes) from mensal) group by 1 order by 1;

-- Foto das lojas em um dia: preço pedido. Entram todas as versões de skin do catálogo com anúncio em alguma das cinco lojas.
create or replace table lojas as
select h.nome, h.menor_centavos / 100 as menor_preco, h.a_venda::int as a_venda, coalesce(h.skinport_vendas_90d, 0) as vendas_90d,
  h.skinport_mediana_90d / 100 as mediana_90d, p.* exclude (nome),
  (p.skinport is not null)::int + (p.csfloat is not null)::int + (p.market_csgo is not null)::int + (p.waxpeer is not null)::int + (p.lis_skins is not null)::int as n_lojas
from '{base}/itens_2026-12-22.parquet' h join versoes v using (nome)
left join (pivot (select nome, loja, centavos / 100 as preco from '{base}/lojas_2026-12-22.parquet')
  on loja in ('skinport', 'csfloat', 'market_csgo', 'waxpeer', 'lis_skins') using max(preco) group by nome) p using (nome)
where h.tipo_item = 'Skin' and h.menor_centavos is not null
order by h.nome;

-- Preços de fora da Steam para as versões que passam do teto dela (resumo mensal feito por externos.py). É anúncio, não venda: nunca emendar com o mensal.
create or replace table externos as
select origem, nome, mes::date as mes, preco::double as preco, dias::int as dias, anuncios::double as anuncios
from read_csv('{base}/precos_externos.csv', header = true) semi join versoes using (nome) order by origem, nome, mes;

-- Fonte de fora ÷ Steam, mês a mês, onde as duas têm preço: serve para dizer quanto as duas diferem.
create or replace table conferencia_externos as
select origem, mes::date as mes, versoes::int as versoes, razao_tipica, quarto_menor, quarto_maior from read_csv('{base}/conferencia_externos.csv', header = true) order by origem, mes;

create or replace table acontecimentos as select * from '{base}/eventos.csv' order by dia, titulo;
