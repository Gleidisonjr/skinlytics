"""As 29 respostas resumidas para tela: pergunta, frase curta, dado pronto para desenhar e aviso de uma linha.

Tudo sai dos CSVs de dados_analiticos/analises. As frases escolhem as palavras pelo sinal do número, para seguirem verdadeiras quando o dado muda."""
import pathlib

from .analises import perguntas
from .leiame import MESES, mudou, numero, parte

ORDEM_RARIDADE = ["Todas", "Consumidor", "Industrial", "Militar", "Restrito", "Secreto", "Oculto", "Faca ou luva", "Contrabando"]
ORDEM_DESGASTE = ["Nova de Fábrica", "Pouco Usada", "Testada em Campo", "Bem Desgastada", "Veterana de Guerra"]
ORDEM_IDADE = ["menos de 2 anos", "2 a 5 anos", "5 a 8 anos", "8 anos ou mais"]
LOJA = {"skinport": "Skinport", "csfloat": "CSFloat", "market_csgo": "Market.CSGO", "waxpeer": "Waxpeer", "lis_skins": "LIS-SKINS"}
TEMAS = {"preço": ("01", "04", "13", "17", "18", "26"), "dinheiro": ("02", "03", "05", "06", "16", "27", "28"),
         "valorização": ("07", "08", "09", "10", "11", "12", "15", "19", "24", "25"), "catálogo": ("14",), "lojas": ("20", "21", "22", "23", "29")}
TETO = "A Steam limita o preço: o que vale mais que cerca de US$ 2.000 quase não aparece."
FIXAS = "Segue as mesmas versões do começo ao fim, então a chegada de skins novas não muda a conta."
POUCAS = "Só versões com 10 vendas ou mais no mês, sem Souvenir."


def usd(v):
    return "US$ " + numero(v, 0 if abs(v) >= 100 else 2)


def milhoes(v):
    return f"US$ {numero(v / 1e6)} milhões"


def mes(d):
    return f"{MESES[d.month - 1]} de {d.year}"


def vezes(v):
    return numero(v, 2 if v < 10 else 0) + " vezes"


def monta(pasta, con):
    pasta = pathlib.Path(pasta) / "analises"
    t = {}
    for n in perguntas():
        r = con.execute(f"from read_csv('{pasta / n}.csv', header = true, sample_size = -1)")
        nomes = [d[0] for d in r.description]
        t[n[:2]] = [dict(zip(nomes, l)) for l in r.fetchall()]
    meses = [l["mes"] for l in t["01"]]
    fim, parcial = meses[-1], not t["03"][-1]["mes_completo"]
    info = {n: {"skin": s, "desgaste": d, "tipo": tp} for n, s, d, tp in con.execute("select nome, skin_id, desgaste, tipo from versoes").fetchall()}
    por_nome = dict(con.execute("select distinct arma || coalesce(' | ' || pintura, ''), skin_id from versoes").fetchall())
    curto = lambda nome: nome.rsplit(" (", 1)[0].removeprefix("★ ").replace("StatTrak™ ", "StatTrak ")
    com_desgaste = lambda nome: curto(nome) + ("" if info[nome]["desgaste"] == "Sem desgaste" else f" ({info[nome]['desgaste']})")
    todas = lambda k: [l for l in t[k] if l["raridade"] == "Todas"]
    r = {}

    def serie(k, colunas, filtro=None, unidade="usd"):
        """colunas: nome da série -> (coluna, filtro da linha). Sempre um valor por mês do pacote; null é ausência."""
        series = []
        for nome, (coluna, quem) in colunas.items():
            valores = {l["mes"]: l[coluna] for l in t[k] if quem is None or quem(l)}
            series.append({"nome": nome, "unidade": unidade, "valores": [valores.get(m) for m in meses]})
        return {"tipo": "linha", "x": "meses", "series": series}

    def barras(k, rotulo, colunas, linhas=None):
        linhas = linhas if linhas is not None else t[k]
        return {"tipo": "barras", "categorias": [rotulo(l) for l in linhas],
                "series": [{"nome": n, "unidade": u, "valores": [l[c] for l in linhas]} for n, (c, u) in colunas.items()]}

    def versoes(linhas, valor, unidade, *extras):
        return [{"posicao": l["posicao"], **info[l["nome"]], "nome": curto(l["nome"]), "raridade": l["raridade"], "valor": l[valor], "unidade": unidade,
                 **{e: str(l[e])[:7] if e == "estreia" else l[e] for e in extras}} for l in linhas]

    def por_raridade(k, coluna, unidade):
        quais = [x for x in ORDEM_RARIDADE if any(l["raridade"] == x for l in t[k])]
        return serie(k, {x: (coluna, lambda l, x=x: l["raridade"] == x) for x in quais}, unidade=unidade)

    def poe(k, resposta, destaque, dados, aviso, **extra):
        r[k] = {"resposta": resposta, "destaque": {"valor": destaque[0], "unidade": destaque[1]}, "dados": dados, "aviso": aviso, **extra}

    # ---------- preço ----------
    u = t["01"][-1]
    poe("01", f"Metade das versões custa menos de {usd(u['preco_tipico'])}. As de menos de US$ 1 são {parte(u['parte_unidades_ate_1_dolar'])} das vendas.",
        (u["preco_tipico"], "usd"), serie("01", {"preço típico": ("preco_tipico", None), "um quarto custa menos que": ("quarto_mais_barato", None), "um quarto custa mais que": ("quarto_mais_caro", None)}),
        "A lista de skins muda todo mês: esta linha não mostra se o mercado subiu.")
    a, b = t["04"][:2]
    poe("04", f"{com_desgaste(a['nome'])}: {usd(a['preco'])} na Steam.", (a["preco"], "usd"),
        {"tipo": "ranking", "itens": versoes(t["04"], "preco", "usd", "vendidas")}, f"{TETO} {POUCAS}")
    caras, base = {l["idade"]: l["preco_tipico"] for l in todas("13")}, todas("13")
    velha, nova = caras["8 anos ou mais"], caras["menos de 2 anos"]
    poe("13", f"{'Sim' if velha > nova else 'Não'}: a típica com 8 anos ou mais custa {usd(velha)}; a de menos de 2 anos, {usd(nova)}.", (velha, "usd"),
        {"tipo": "barras", "categorias": ORDEM_IDADE, "series": [{"nome": x, "unidade": "usd", "valores": [next((l["preco_tipico"] for l in t["13"] if l["raridade"] == x and l["idade"] == i), None) for i in ORDEM_IDADE]}
            for x in ORDEM_RARIDADE if any(l["raridade"] == x for l in t["13"])]},
        "Entre as velhas há mais skins raras. Compare dentro da mesma raridade.")
    s = todas("17")[-1]
    poe("17", f"A StatTrak típica custa {vezes(s['vezes_tipico'])} a normal. Em {parte(s['parte_mais_barata'])} dos casos, custa menos.", (s["vezes_tipico"], "vezes"),
        por_raridade("17", "vezes_tipico", "vezes"), "Compara a mesma skin no mesmo desgaste, as duas com preço do próprio mês.")
    d = {l["desgaste"]: l["vezes_a_testada_em_campo"] for l in t["18"] if l["mes"] == fim}
    poe("18", f"A Nova de Fábrica típica custa {vezes(d['Nova de Fábrica'])} a Testada em Campo da mesma skin.", (d["Nova de Fábrica"], "vezes"),
        serie("18", {x: ("vezes_a_testada_em_campo", lambda l, x=x: l["desgaste"] == x) for x in ORDEM_DESGASTE}, unidade="vezes"), "Só versões normais, sem StatTrak nem Souvenir.")
    s = todas("26")[-1]
    poe("26", f"As Souvenir de antes de maio de 2026 custam {parte(s['vezes_das_antigas'] or 0)} do preço da normal (normal de US$ 1 ou mais). Até abril, menos da metade.", (s["vezes_tipico"], "vezes"),
        por_raridade("26", "vezes_tipico", "vezes"), "Só pares com preço do próprio mês. Em 22/05/2026 a Souvenir passou a valer no contrato de troca; a coincidência não prova a causa.")

    # ---------- dinheiro ----------
    u = t["02"][-1]
    poe("02", f"Sim: 10% das skins ficam com {parte(u['parte_dos_10_por_cento'])} do dinheiro.", (u["parte_dos_10_por_cento"], "fracao"),
        serie("02", {"parte dos 10% que mais movimentam": ("parte_dos_10_por_cento", None)}, unidade="fracao"), "Cada skin soma todas as suas versões. O grupo dos 10% é escolhido de novo a cada mês.")
    cheio = [l for l in t["03"] if l["mes_completo"]][-1]
    pico = max((l for l in t["03"] if l["mes_completo"]), key=lambda l: l["dinheiro"])
    poe("03", f"{milhoes(cheio['dinheiro'])} em {mes(cheio['mes'])}. O recorde foi {mes(pico['mes'])}, com {milhoes(pico['dinheiro'])}.", (cheio["dinheiro"], "usd"),
        {"tipo": "linha", "x": "meses", "series": [{"nome": "dinheiro no mês", "unidade": "usd", "valores": [l["dinheiro"] for l in t["03"]]},
         {"nome": "unidades no mês", "unidade": "unidades", "valores": [l["unidades"] for l in t["03"]]},
         {"nome": "dinheiro em 12 meses", "unidade": "usd", "valores": [l["dinheiro_12_meses"] for l in t["03"]]}]},
        f"{mes(fim).capitalize()} vai só até o dia {con.execute('select max(dia) from por_dia').fetchone()[0].day}: não compare com mês cheio." if parcial else "Só vendas dentro da Steam.")
    skins = lambda k, valor, un, *extras: [{"posicao": l["posicao"], "skin": por_nome[l["skin"]], "nome": l["skin"], "raridade": l["raridade"], "valor": l[valor], "unidade": un, **{e: l[e] for e in extras}} for l in t[k]]
    no_mes = f"Soma todas as versões da skin em {mes(fim)}" + (", mês ainda incompleto." if parcial else ".")
    a = t["05"][0]
    poe("05", f"{a['skin']}: {numero(a['unidades'])} unidades em {mes(fim)}.", (a["unidades"], "unidades"),
        {"tipo": "ranking", "itens": skins("05", "unidades", "unidades", "dinheiro")}, no_mes)
    a = t["06"][0]
    poe("06", f"{a['skin']}: US$ {numero(a['dinheiro'] / 1000)} mil em {mes(fim)}.", (a["dinheiro"], "usd"),
        {"tipo": "ranking", "itens": skins("06", "dinheiro", "usd", "unidades")}, no_mes)
    a = max((l for l in t["16"] if l["mes"] == fim), key=lambda l: l["parte_do_dinheiro"])
    poe("16", f"{a['raridade']}: {parte(a['parte_do_dinheiro'])} do dinheiro com {parte(a['parte_das_versoes'])} das versões.", (a["parte_do_dinheiro"], "fracao"),
        por_raridade("16", "parte_do_dinheiro", "fracao"), "Mede vendas dentro da Steam; o que se negocia fora não aparece.")
    a = t["27"][0]
    poe("27", f"{a['arma']}: {milhoes(a['dinheiro'])} em 12 meses, {parte(a['parte_do_dinheiro'])} do total.", (a["dinheiro"], "usd"),
        {"tipo": "ranking", "itens": [{"posicao": l["posicao"], "arma": l["arma"], "nome": l["arma"], "valor": l["dinheiro"], "unidade": "usd", "parte": l["parte_do_dinheiro"], "unidades": l["unidades"], "skins": l["skins"]} for l in t["27"]]},
        f"De {mes(a['de'])} a {mes(a['ate'])}, só meses completos.")
    cal = {x: [l for l in t["28"] if l["recorte"] == x] for x in ("dia da semana", "mês")}
    dia, m = (max(cal[x], key=lambda l: l["vezes_a_media"]) for x in ("dia da semana", "mês"))
    poe("28", f"{dia['quando'].capitalize()}, {parte(dia['vezes_a_media'] - 1)} acima da média da semana, e {m['quando']}, {parte(m['vezes_a_media'] - 1)} acima da média do ano.", (dia["vezes_a_media"], "vezes"),
        {"tipo": "grupos", "grupos": {x: barras("28", lambda l: l["quando"], {"vezes a média": ("vezes_a_media", "vezes")}, linhas) for x, linhas in cal.items()}},
        "Dias no fuso da Steam (UTC). A diferença entre os meses varia muito de ano para ano.")

    # ---------- valorização ----------
    s = todas("07")[0]
    poe("07", f"A versão típica vale {vezes(s['vezes_desde_o_3_mes'])} o preço do 3º mês. {parte(s['parte_abaixo_do_3_mes'])} valem menos.", (s["vezes_desde_o_3_mes"], "vezes"),
        barras("07", lambda l: l["raridade"], {"vezes desde o 3º mês": ("vezes_desde_o_3_mes", "vezes"), "parte que vale menos": ("parte_abaixo_do_3_mes", "fracao"), "parte que dobrou": ("parte_dobrou", "fracao")},
               sorted(t["07"], key=lambda l: ORDEM_RARIDADE.index(l["raridade"]))), "Parte do 3º mês porque o preço de estreia é inflado pela novidade.")
    grupos = {x: [l for l in t["08"] if l["recorte"] == x] for x in ("todas", "3º mês a partir de US$ 1")}
    a = grupos["todas"][0]
    poe("08", f"{com_desgaste(a['nome'])}: de {usd(a['preco_3_mes'])} para {usd(a['preco'])}, {vezes(a['vezes'])} o preço do 3º mês.", (a["vezes"], "vezes"),
        {"tipo": "grupos", "grupos": {x: {"tipo": "ranking", "itens": versoes(l, "vezes", "vezes", "estreia", "preco_3_mes", "preco")} for x, l in grupos.items()}},
        f"Quem custava centavos multiplica fácil: veja também o grupo de US$ 1 ou mais. {POUCAS}")
    anos = sorted({l["ano"] for l in t["09"]})
    a = next(l for l in t["09"] if l["ano"] == anos[-1])
    poe("09", f"Em {a['ano']}, {com_desgaste(a['nome'])}: de {usd(a['preco_inicial'])} para {usd(a['preco_final'])}.", (a["variacao"], "fracao"),
        {"tipo": "grupos", "grupos": {str(y): {"tipo": "ranking", "itens": versoes([l for l in t["09"] if l["ano"] == y], "variacao", "fracao", "preco_inicial", "preco_final")} for y in anos}},
        f"De dezembro a dezembro, só quem custava US$ 1 ou mais. {POUCAS}")
    cheios = [l for l in t["10"] if not l["incompleto"]]
    bom, ruim = max(cheios, key=lambda l: l["variacao_tipica"]), min(cheios, key=lambda l: l["variacao_tipica"])
    poe("10", f"O melhor foi {bom['ano']}, em que a versão típica {mudou(bom['variacao_tipica'])}. O pior foi {ruim['ano']}, em que {mudou(ruim['variacao_tipica'])}.", (bom["variacao_tipica"], "fracao"),
        barras("10", lambda l: str(l["ano"]), {"variação típica": ("variacao_tipica", "fracao"), "parte que subiu": ("parte_subiu", "fracao")}), f"De dezembro a dezembro. {FIXAS}")
    u = t["11"][-1]
    poe("11", f"{parte(u['parte_subiu'])} subiram em um ano, e só {parte(u['parte_lucrou_depois_da_taxa'])} dariam lucro depois da taxa da Steam.", (u["parte_lucrou_depois_da_taxa"], "fracao"),
        serie("11", {"parte que subiu": ("parte_subiu", None), "parte que daria lucro": ("parte_lucrou_depois_da_taxa", None), "variação típica": ("variacao_tipica", None)}, unidade="fracao"),
        f"Cada mês compara com 12 meses antes. {numero(u['sem_preco_no_fim'])} versões sem preço no fim ficam fora.")
    u = t["12"][-1]
    poe("12", f"A versão típica está {parte(u['distancia_tipica'])} abaixo do próprio recorde.", (u["distancia_tipica"], "fracao"),
        serie("12", {"distância típica do recorde": ("distancia_tipica", None), "parte abaixo da metade": ("parte_abaixo_da_metade", None)}, unidade="fracao"), f"Recorde é o maior preço mensal. {POUCAS}")
    ult = sorted((l for l in t["15"] if l["mes"] == fim and l["raridade"] != "Todas"), key=lambda l: -l["vezes_o_preco_de_2015"])
    a = ult[0]
    poe("15", f"{a['raridade']}: a versão típica vale {vezes(a['vezes_o_preco_de_2015'])} o preço de janeiro de 2015.", (a["vezes_o_preco_de_2015"], "vezes"),
        por_raridade("15", "vezes_o_preco_de_2015", "vezes"), f"{numero(next(l['versoes'] for l in t['15'] if l['mes'] == fim and l['raridade'] == 'Todas'))} versões que já eram vendidas em janeiro de 2015. {FIXAS}")
    u = t["19"][-1]
    poe("19", f"Desde janeiro de 2015, a versão típica foi a {vezes(u['vezes_em_dolar'])} o preço em dólar e a {vezes(u['vezes_em_real'])} em real.", (u["vezes_em_real"], "vezes"),
        serie("19", {"em real": ("vezes_em_real", None), "em dólar": ("vezes_em_dolar", None)}, unidade="vezes"), "Não desconta a inflação.")
    f = next(l for l in t["24"] if "viram faca" in l["titulo"])
    poe("24", f"Quando cinco Ocultas passaram a virar faca ou luva, a Oculta típica {mudou(f['variacao_ocultas'])}, as facas e luvas {mudou(f['variacao_facas_e_luvas'], 'subiram', 'caíram')} e as demais {mudou(f['variacao_das_demais'], 'subiram', 'caíram')}.", (f["variacao_ocultas"], "fracao"),
        {"tipo": "marcos", "itens": [{"dia": str(l["dia"]), "nome": l["titulo"], "de": str(l["de"])[:7], "ate": str(l["ate"])[:7], "valor": l["variacao_tipica"], "unidade": "fracao", "ocultas": l["variacao_ocultas"],
                                      "outras": l["variacao_das_outras"], "facas_e_luvas": l["variacao_facas_e_luvas"], "demais": l["variacao_das_demais"], "unidades_no_mes": l["unidades_no_mes_do_marco"], "ate_hoje": l["variacao_ate_o_fim"], "fonte": l["fonte"], "verificacao": l["verificacao"]} for l in t["24"]]},
        "As datas coincidem; isso não prova a causa.")
    u = next(l for l in t["25"] if l["meses_depois"] == 12)
    poe("25", f"Um ano depois, a versão típica vale {parte(u['vezes_desde_a_estreia'])} do preço de estreia.", (u["vezes_desde_a_estreia"], "fracao"),
        {"tipo": "linha", "x": "meses depois da estreia", "categorias": [l["meses_depois"] for l in t["25"]],
         "series": [{"nome": "parte do preço de estreia", "unidade": "fracao", "valores": [l["vezes_desde_a_estreia"] for l in t["25"]]}, {"nome": "parte que vale menos que na estreia", "unidade": "fracao", "valores": [l["parte_abaixo_da_estreia"] for l in t["25"]]}]},
        "Sempre as mesmas versões, com 24 meses ou mais de Steam. Sem Souvenir.")

    # ---------- catálogo e lojas ----------
    u, m = t["14"][-1], max(t["14"], key=lambda l: l["versoes_novas"])
    total = con.execute("select count(distinct skin_id) from versoes where no_historico").fetchone()[0]
    poe("14", f"{numero(total)} skins em {numero(u['versoes_acumuladas'])} versões com preço na Steam. O ano com mais estreias foi {m['ano']}, com {numero(m['versoes_novas'])} versões.", (total, "skins"),
        barras("14", lambda l: str(l["ano"]), {"versões novas": ("versoes_novas", "versoes"), "skins com versão nova": ("skins_com_versao_nova", "skins"), "total acumulado de versões": ("versoes_acumuladas", "versoes")}),
        "Conta a primeira venda na Steam, não o anúncio. 2013 começa em agosto.")
    lojas = "Preço pedido em um único dia (22/12/2026), sem as taxas de cada loja."
    g = {l["grupo"]: l for l in t["20"]}
    poe("20", f"{usd(g['Todas']['preco_tipico_com_venda'])} pela versão típica: {usd(g['Armas']['preco_tipico_com_venda'])} nas armas e {usd(g['Facas e luvas']['preco_tipico_com_venda'])} nas facas e luvas.", (g["Todas"]["preco_tipico_com_venda"], "usd"),
        barras("20", lambda l: l["grupo"], {"preço típico": ("preco_tipico_com_venda", "usd"), "versões": ("com_venda_em_90_dias", "versoes")}), lojas)
    u = t["21"][0]
    poe("21", f"Na loja mais cara, a versão típica custa {parte(u['diferenca_tipica'])} a mais que na mais barata; nas de US$ 10 ou mais, {parte(t['21'][-1]['diferenca_tipica'])}.", (u["diferenca_tipica"], "fracao"),
        {"tipo": "barras", "categorias": ["um quarto fica abaixo de", "típica", "um quarto fica acima de"], "series": [{"nome": "diferença entre a loja mais cara e a mais barata", "unidade": "fracao", "valores": [u["quarto_menor"], u["diferenca_tipica"], u["quarto_maior"]]}]}, lojas)
    a = t["22"][0]
    poe("22", f"{LOJA[a['loja']]}: tem o menor preço em {parte(a['parte_mais_barata'])} das versões.", (a["parte_mais_barata"], "fracao"),
        barras("22", lambda l: LOJA[l["loja"]], {"parte das vezes com o menor preço": ("parte_mais_barata", "fracao"), "versões à venda": ("versoes_a_venda", "versoes")}), f"{lojas} Só versões à venda nas cinco lojas. Empate conta para as duas. A mais barata muda com o preço da skin.")
    a = t["23"][0]
    unicas = [l for l in t["23"] if l["mais_cara_da_skin"]][:20]
    poe("23", f"{com_desgaste(a['nome'])}: a partir de {usd(a['menor_preco'])}.", (a["menor_preco"], "usd"),
        {"tipo": "ranking", "itens": [{**i, "posicao": p} for p, i in enumerate(versoes(unicas, "menor_preco", "usd", "n_lojas", "vendas_90d"), 1)]}, f"{lojas} Uma versão por skin, em três lojas ou mais. Padrões raros, fases e adesivos não entram.")

    hoje29 = sorted((l for l in t["29"] if l["origem"] == "Lojas"), key=lambda l: -l["preco"])
    fora = {l["nome"] for l in t["29"] if l["origem"] != "Steam" and l["origem"] != "Lojas"}
    a, unicas, vistas = hoje29[0], [], set()
    for l in hoje29:
        if info[l["nome"]]["skin"] not in vistas and len(unicas) < 20:
            vistas.add(info[l["nome"]]["skin"]); unicas.append({**l, "posicao": len(unicas) + 1})
    poe("29", f"Bem mais que o teto de US$ 1.800: {com_desgaste(a['nome'])} é anunciada por {usd(a['preco'])}.", (a["preco"], "usd"),
        {"tipo": "ranking", "itens": versoes(unicas, "preco", "usd")}, f"{lojas} {len(fora)} versões têm também o anúncio mensal do Buff163 de 2021 a 2024; de 2024 a 2026 não há dado.")

    tema = {k: nome for nome, ks in TEMAS.items() for k in ks}
    return [{"id": n[:2], "arquivo": n, "pergunta": p, "tema": tema[n[:2]], **r[n[:2]]} for n, p in perguntas().items()]
