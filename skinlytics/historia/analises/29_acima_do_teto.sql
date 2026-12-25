-- Pergunta: Quanto valem as skins que não cabem na Steam?
-- A Steam não deixa anunciar acima de cerca de US$ 1.800. Entram as versões com menor anúncio de US$ 1.800 ou mais em três lojas ou mais, e as que a fonte de fora mostra acima disso.
-- Um ponto por versão, mês e origem. Steam é preço de venda (só mês com preço próprio); Buff163 e Lojas são o menor anúncio. São mercados diferentes: não ligue os pontos de origens diferentes.
-- De fevereiro de 2024 a novembro de 2026 não há fonte de fora: a lacuna é real.
with caras as (select nome from lojas where n_lojas >= 3 and menor_preco >= 1800 union select nome from externos),
pontos as (
  select nome, mes, 'Steam' as origem, 'venda' as tipo_de_preco, preco from mensal where not preco_repetido and mes >= (select min(mes) from externos)
  union all select nome, mes, origem, 'anúncio', preco from externos
  union all select nome, (select max(mes) from mensal), 'Lojas', 'anúncio', menor_preco from lojas where n_lojas >= 3
)
select nome, raridade, mes, origem, tipo_de_preco, preco from pontos semi join caras using (nome) join versoes using (nome) order by nome, mes, origem;
