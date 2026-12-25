-- Pergunta: Nova de Fábrica vale quanto a mais?
-- Cada desgaste dividido pela Testada em Campo da mesma skin, versão normal, as duas com preço do próprio mês. Mês com menos de 30 pares fica fora.
select d.mes, d.desgaste, count(*) as pares, median(d.preco / t.preco) as vezes_a_testada_em_campo
from proprio d join proprio t on t.skin_id = d.skin_id and t.mes = d.mes and t.tipo = 'Normal' and t.desgaste = 'Testada em Campo'
where d.tipo = 'Normal' and d.desgaste <> 'Sem desgaste' group by d.mes, d.desgaste having count(*) >= 30 order by d.mes, d.desgaste;
