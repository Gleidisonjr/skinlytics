"""Checagens feitas antes de publicar. Cada consulta conta linhas erradas: qualquer resultado acima de zero trava tudo."""

CHECAGENS = {
    "item repetido no retrato atual": "select count(*) - count(distinct nome) from itens",
    "mais de um preço da Steam por item e dia": "select count(*) from (select 1 from steam_dia group by nome, dia having count(*) > 1)",
    "preço zerado ou negativo": "select count(*) from itens where preco <= 0 or steam <= 0 or menor_anuncio <= 0",
    "preço apoiado em menos de três vendas":
        "select count(*) from itens where preco is not null and case janela when 7 then vendas_7d when 30 then vendas_30d else vendas_90d end < 3",
    "janelas de venda incoerentes": "select count(*) from skinport_dia where vendas_7d > vendas_30d or vendas_30d > vendas_90d",
    "leitura da Steam com data futura": "select count(*) from steam_dia where dia > current_date + 1",
    "desgaste desconhecido": "select count(*) from catalogo where desgaste is not null and ordem_desgaste is null",
    "raridade fora da lista":
        "select count(*) from itens where grupo not in ('Consumer Grade','Industrial Grade','Mil-Spec Grade','Restricted','Classified','Covert','Contraband','Rara especial')",
    "poucos itens com preço": "select greatest(0, 6000 - count(*)) from itens where preco is not null",
    "índice vazio": "select (count(*) = 0)::int from indice where grupo = 'Todas'",
    "loja com preços fora da unidade certa": "select count(*) from ranking_lojas where contra_meio not between -.4 and .4",
    "menos de quatro lojas na comparação": "select greatest(0, 4 - count(*)) from ranking_lojas",
    "chances da caixa não somam 1": "select count(*) from (select caixa from caixa_skins group by 1 having count(distinct grupo) > 5)",
    "poucas caixas com conta completa": "select greatest(0, 35 - count(*)) from caixas",
    "retorno de caixa impossível": "select count(*) from caixas where devolve not between .05 and 5",
    "buraco no índice longo": "select count(*) from (select datediff('month', lag(mes) over (order by mes), mes) d from historia_indice where grupo = 'Todas') where d > 1",
    "salto impossível no índice": "select count(*) from (select indice / lag(indice) over (partition by grupo order by dia) r from indice) where r > 2 or r < .5",
}


def confere(con, checagens=CHECAGENS):
    """Devolve a lista de problemas encontrados, vazia se está tudo certo."""
    return [f"{nome}: {n}" for nome, sql in checagens.items() if (n := con.execute(sql).fetchone()[0])]
