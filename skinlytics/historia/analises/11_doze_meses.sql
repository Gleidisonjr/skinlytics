-- Pergunta: Quem guardou uma skin por um ano ganhou?
-- Subir não é lucrar: na Steam, o comprador paga 15% a mais do que o vendedor recebe. Há lucro quando o preço dividido por 1,15 passa do que foi pago.
-- Preço do próprio mês nas duas pontas. Quem não tem preço no fim fica fora das partes e é contado em sem_preco_no_fim.
select (a.mes + interval 12 month)::date as mes, count(b.preco) as versoes, avg((b.preco > a.preco)::int) as parte_subiu,
  avg((b.preco / 1.15 > a.preco)::int) as parte_lucrou_depois_da_taxa, median(b.preco / a.preco - 1) as variacao_tipica,
  quantile_cont(b.preco / a.preco - 1, .25) as quarto_pior, quantile_cont(b.preco / a.preco - 1, .75) as quarto_melhor, count(*) - count(b.preco) as sem_preco_no_fim
from proprio a left join proprio b on b.nome = a.nome and b.mes = a.mes + interval 12 month
where a.mes <= (select max(mes) - interval 12 month from mensal) group by a.mes order by a.mes;
