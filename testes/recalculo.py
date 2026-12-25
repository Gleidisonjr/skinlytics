"""Refaz os números das 29 análises por outro caminho e confere com os CSVs.

    pip install pandas
    python testes/recalculo.py PASTA [--ate AAAA-MM-DD] [--analises dados_analiticos/analises]

Parte do histórico bruto e do texto das perguntas e do DICIONARIO.md. Não usa o SQL nem as tabelas do projeto; só a taxa do dólar é a mesma.
Sai com erro se alguma análise não bate.
"""
import argparse
import pathlib
import sys

import numpy as np
import pandas as pd

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
from skinlytics.moeda import fatores  # noqa: E402

RARIDADES = {"Consumer Grade": "Consumidor", "Industrial Grade": "Industrial", "Mil-Spec Grade": "Militar", "Restricted": "Restrito",
             "Classified": "Secreto", "Covert": "Oculto", "Contraband": "Contrabandeado", "Rara especial": "Faca ou luva"}
DESGASTES = {"Factory New": "Nova de Fábrica", "Minimal Wear": "Pouco Usada", "Field-Tested": "Testada em Campo", "Well-Worn": "Bem Desgastada",
             "Battle-Scarred": "Veterana de Guerra"}
LOJAS = ["skinport", "csfloat", "market_csgo", "waxpeer", "lis_skins"]


def mercado(pasta, ate):
    """Matrizes versão x mês: preço em dólar (com repetição), unidades, dinheiro e preços medidos."""
    partes = sorted(pathlib.Path(pasta).glob("parte_*.parquet"))
    taxa, meses, dias = fatores(partes), [], []
    for p in partes:
        d = pd.read_parquet(p)
        d["dia"] = pd.to_datetime(d.dia)
        d = d[(d.vendas > 0) & (d.centavos > 0) & (d.dia <= (ate or d.dia.max()))]
        d["valor"] = d.centavos.astype(float) / 100 / taxa[str(p)] * d.vendas
        dia = d.groupby(["nome", "dia"], as_index=False).agg(valor=("valor", "sum"), vendas=("vendas", "sum"))
        dias.append(dia)
        dia["preco"] = dia.valor / dia.vendas
        dia["mes"] = dia.dia.dt.to_period("M").dt.to_timestamp()
        meses.append(dia.groupby(["nome", "mes"], as_index=False).agg(preco=("preco", "median"), vendidas=("vendas", "sum"), dinheiro=("valor", "sum"), dias=("preco", "size")))
    m = pd.concat(meses)
    assert not m.duplicated(["nome", "mes"]).any(), "versão em mais de uma parte"
    itens = pd.read_parquet(RAIZ / "dados_base/itens.parquet").set_index("nome")
    m = m[m.nome.isin(itens.index)]
    calendario = pd.date_range(m.mes.min(), m.mes.max(), freq="MS")
    larga = lambda c: m.pivot(index="nome", columns="mes", values=c).reindex(columns=calendario)
    medido = larga("preco").where(larga("dias") >= 3)
    primeiro = medido.notna().idxmax(axis=1)
    n = medido.notna().sum(axis=1)
    entra = (n >= 6) | ((n >= 2) & (primeiro >= calendario[-1] - pd.DateOffset(months=6)))
    medido = medido.round(6)  # preços iguais em meses diferentes continuam iguais
    dias = pd.concat([d[d.nome.isin(itens.index)] for d in dias]).groupby("dia")[["vendas", "valor"]].sum()
    preco = medido.ffill(axis=1, limit=6)[entra]
    soma = lambda c: larga(c).fillna(0)[entra].where(preco.notna())
    return preco, soma("vendidas"), soma("dinheiro"), medido[entra], itens, dias


def compara_meses(P, de, ate):
    """Variação de cada versão entre dois meses e a parte que subiu."""
    a, b = P[de], P[ate]
    dois = a.notna() & b.notna()
    return (b / a - 1)[dois], (b > a)[dois].mean()


def uma_por_skin(t, coluna, quantas):
    """As maiores da coluna, com a melhor versão de cada skin."""
    t = t.sort_values([coluna, "nome"], ascending=[False, True]).drop_duplicates("skin").head(quantas)
    return t.assign(posicao=range(1, len(t) + 1))


def calcula(pasta, ate):
    P, U, D, medido, itens, dias = mercado(pasta, ate)
    it, meses, fim = itens.loc[P.index], P.columns, P.columns[-1]
    rar = it.grupo.map(RARIDADES)
    tipo = np.where(it.souvenir, "Souvenir", np.where(it.stattrak, "StatTrak", "Normal"))
    estreia = medido.notna().idxmax(axis=1)
    preco_estreia = pd.Series([medido.at[n, e] for n, e in estreia.items()], P.index)
    ficha = pd.DataFrame({"nome": P.index, "skin": it.skin_id.values, "raridade": rar.values, "tipo": tipo}, P.index).rename_axis(None)
    firme = (U >= 10) & medido.notna()  # vendas bastantes e preço do próprio mês
    M = medido  # preço do próprio mês: vale para "quanto custa hoje" e para comparar dois meses
    UM, DM = U.where(M.notna()), D.where(M.notna())
    souvenir = tipo == "Souvenir"
    tres = estreia.map(lambda e: e + pd.DateOffset(months=2))
    preco_3 = pd.Series([medido.at[n, m] if m in meses else np.nan for n, m in tres.items()], P.index)
    completo = pd.Series({m: dias.index.max() >= m + pd.offsets.MonthEnd(0) for m in meses})
    r = {}

    def fora(tem_preco, vale):
        return {"fora_por_souvenir": (tem_preco & souvenir).sum(), "fora_por_poucas_vendas": (tem_preco & ~souvenir & ~vale).sum()}

    FAIXAS = (("vezes_normal_ate_1_dolar", 0, 1), ("vezes_normal_de_1_a_10", 1, 10), ("vezes_normal_de_10_a_100", 10, 100), ("vezes_normal_a_partir_de_100", 100, np.inf))

    def por_raridade(V, N, minimo):
        """Resumo mês a mês de uma divisão, no total e em cada raridade, e por faixa de preço da normal."""
        linhas = []
        for g, b in [("Todas", V)] + list(V.groupby(rar[V.index])):
            n = N.loc[b.index]
            x = pd.DataFrame({"mes": meses, "raridade": g, "pares": b.count().values, "vezes_tipico": b.median().values, "quarto_menor": b.quantile(.25).values,
                              "quarto_maior": b.quantile(.75).values, "parte_mais_barata": ((b < 1).sum() / b.count()).values})
            for c, de, ate_ in FAIXAS:
                f = b.where((n >= de) & (n < ate_))
                x[c] = f.median().where(f.count() >= 15).values
            linhas.append(x[x.pares >= (1 if g == "Todas" else minimo)])
        return pd.concat(linhas)

    def contra_a_normal(qual):
        """Preço da versão especial dividido pelo da normal da mesma skin e desgaste, as duas com preço do próprio mês. Devolve a divisão e o preço da normal."""
        chave = it.skin_id + "/" + it.desgaste.fillna("-")
        normal = M[tipo == "Normal"].set_axis(chave[tipo == "Normal"])
        especial = M[tipo == qual]
        normal = normal.reindex(chave[tipo == qual]).set_axis(especial.index)
        return especial / normal, normal.where(especial.notna())

    r["01"] = pd.DataFrame({
        "mes": meses, "versoes": M.count().values, "skins": [it.skin_id[M[m].notna()].nunique() for m in meses],
        "preco_tipico": M.median().values, "quarto_mais_barato": M.quantile(.25).values, "quarto_mais_caro": M.quantile(.75).values, "maior_preco": M.max().values,
        "parte_versoes_ate_1_dolar": ((M < 1).sum() / M.count()).values, "parte_unidades_ate_1_dolar": (UM.where(M < 1).sum() / UM.sum()).values,
        "parte_dinheiro_ate_1_dolar": (DM.where(M < 1).sum() / DM.sum()).values, "acima_de_100": (M >= 100).sum().values, "acima_de_1000": (M >= 1000).sum().values})

    topo = (P.count() * .1).round().astype(int)
    S = D.groupby(it.skin_id.values).sum(min_count=1)  # uma linha por skin: soma de todas as versões com preço no mês
    topo_s = (S.count() * .1).round().astype(int)
    r["02"] = pd.DataFrame({"mes": meses, "skins_no_topo": topo_s.values, "parte_dos_10_por_cento": [S[m].nlargest(topo_s[m]).sum() / S[m].sum() for m in meses],
                            "versoes_no_topo": topo.values, "parte_dos_10_por_cento_das_versoes": [D[m].nlargest(topo[m]).sum() / D[m].sum() for m in meses]})

    r["03"] = pd.DataFrame({"mes": meses, "mes_completo": completo.values, "unidades": U.sum().values, "dinheiro": D.sum().values,
                            "dinheiro_12_meses": D.sum().rolling(12).sum().values, "unidades_12_meses": U.sum().rolling(12).sum().values})

    hoje = ficha.assign(preco=P[fim], vendidas=U[fim], dinheiro=D[fim])
    r["04"] = uma_por_skin(hoje[firme[fim] & ~souvenir], "preco", 20).assign(**fora(P[fim].notna(), firme[fim]))
    apelido = pd.read_parquet(RAIZ / "dados_base/skins.parquet").set_index("skin_id")
    apelido = apelido.arma + (" | " + apelido.pintura).fillna("")
    for k, c, u in (("05", "vendidas", "unidades"), ("06", "dinheiro", "dinheiro")):
        x = hoje.dropna(subset="preco").sort_values([c, "nome"], ascending=False)
        x = x.groupby("skin").agg(raridade=("raridade", "first"), versoes_vendidas=("vendidas", lambda v: (v > 0).sum()), unidades=("vendidas", "sum"),
                                  dinheiro=("dinheiro", "sum"), versao_principal=("nome", "first"))
        x = x.rename_axis(None).assign(skin=apelido[x.index].values)
        r[k] = x.sort_values([u, "skin"], ascending=[False, True]).head(20).assign(posicao=range(1, 21))

    um_ano = (estreia <= fim - pd.DateOffset(months=12)) & P[fim].notna()
    x = pd.DataFrame({"raridade": rar, "tres": M[fim] / preco_3, "um": M[fim] / preco_estreia})[um_ano & M[fim].notna()]
    linhas = []
    for g, b in [("Todas", x)] + list(x.groupby("raridade")):
        v = b[b.tres.notna()]
        linhas.append({"raridade": g, "versoes": len(v), "vezes_desde_o_3_mes": v.tres.median(), "parte_abaixo_do_3_mes": (v.tres < 1).mean(), "parte_dobrou": (v.tres >= 2).mean(),
                       "parte_multiplicou_por_10": (v.tres >= 10).mean(), "vezes_desde_a_estreia": v.um.median(), "parte_abaixo_da_estreia": (v.um < 1).mean(), "sem_preco_no_3_mes": len(b) - len(v)})
    r["07"] = pd.DataFrame(linhas)

    preco_no_3 = pd.Series([P.at[n, m] if m in meses else np.nan for n, m in tres.items()], P.index)
    firme_no_3 = pd.Series([bool(firme.at[n, m]) if m in meses else False for n, m in tres.items()], P.index)
    a = ficha.assign(estreia=estreia, preco_estreia=preco_estreia, preco_3_mes=preco_no_3, preco=P[fim], vezes=P[fim] / preco_no_3)
    vale, r["08"] = firme_no_3 & firme[fim], []
    for n, i in (("todas", um_ano & preco_no_3.notna()), ("3º mês a partir de US$ 1", um_ano & (preco_no_3 >= 1))):
        r["08"].append(uma_por_skin(a[i & vale & ~souvenir], "vezes", 20).assign(recorte=n, **fora(i, vale)))
    r["08"] = pd.concat(r["08"])

    destaques, anos = [], []
    for ano in range(meses[0].year + 1, fim.year + 1):
        de, ate_ = pd.Timestamp(ano - 1, 12, 1), min(pd.Timestamp(ano, 12, 1), fim)
        v, subiu = compara_meses(M, de, ate_)
        x = ficha.assign(preco_inicial=P[de], preco_final=P[ate_], variacao=P[ate_] / P[de] - 1)
        i, vale = (P[de] >= 1) & P[ate_].notna(), firme[de] & firme[ate_] & (U[de] >= 30) & (U[ate_] >= 30)
        destaques.append(uma_por_skin(x[i & vale & ~souvenir], "variacao", 10).assign(ano=ano, **fora(i, vale)))
        anos.append({"ano": ano, "de": de, "ate": ate_, "versoes": len(v), "variacao_tipica": v.median(), "parte_subiu": subiu, "incompleto": ate_.month < 12})
    r["09"], r["10"] = pd.concat(destaques), pd.DataFrame(anos)

    linhas = []
    for m in meses[12:]:
        antes, depois = M[m - pd.DateOffset(months=12)].dropna(), M[m]
        depois = depois[antes.index]
        v = (depois / antes - 1).dropna()
        linhas.append({"mes": m, "versoes": len(v), "parte_subiu": (depois > antes).sum() / len(v), "parte_lucrou_depois_da_taxa": (depois > antes * 1.15).sum() / len(v),
                       "variacao_tipica": v.median(), "quarto_pior": v.quantile(.25), "quarto_melhor": v.quantile(.75), "sem_preco_no_fim": depois.isna().sum()})
    r["11"] = pd.DataFrame(linhas)

    Q = P.where(firme)[~souvenir]
    Q = Q / Q.cummax(axis=1) - 1
    r["12"] = pd.DataFrame({"mes": meses, "versoes": Q.count().values, "distancia_tipica": Q.median().values,
                            "parte_a_menos_de_10_por_cento": ((Q > -.1).sum() / Q.count()).values, "parte_abaixo_da_metade": ((Q < -.5).sum() / Q.count()).values,
                            "fora_por_souvenir": P[souvenir].count().values, "fora_por_poucas_vendas": (P[~souvenir].count() - Q.count()).values}).query("versoes > 0")

    idade = estreia.map(lambda e: (fim.year - e.year) * 12 + fim.month - e.month)
    x = pd.DataFrame({"raridade": rar, "preco": M[fim], "idade": pd.cut(idade, [-1, 23, 59, 95, 999], labels=["menos de 2 anos", "2 a 5 anos", "5 a 8 anos", "8 anos ou mais"]).astype(str)}).dropna()
    linhas = []
    for g, b in [("Todas", x)] + list(x.groupby("raridade")):
        ref = b.preco[b.idade == "2 a 5 anos"]
        for f, v in b.groupby("idade").preco:
            if len(v) >= 15:
                linhas.append({"raridade": g, "idade": f, "versoes": len(v), "preco_tipico": v.median(),
                               "parte_abaixo_do_tipico_de_2_a_5_anos": (v < ref.median()).mean() if len(ref) >= 15 else np.nan})
    r["13"] = pd.DataFrame(linhas)

    ano_e = estreia.dt.year
    novas = ano_e.value_counts().sort_index()
    r["14"] = pd.DataFrame({"ano": novas.index, "versoes_novas": novas.values, "skins_com_versao_nova": it.skin_id.groupby(ano_e).nunique().values,
                            "versoes_acumuladas": novas.cumsum().values, "com_preco_no_fim_do_ano": [P[min(pd.Timestamp(a, 12, 1), fim)].count() for a in novas.index]})

    base = pd.Timestamp(2015, 1, 1)
    V = M.div(M[base], axis=0)
    linhas = []
    for g, b in [("Todas", V)] + list(V.groupby(rar)):
        linhas.append(pd.DataFrame({"mes": meses, "raridade": g, "versoes": b.count().values, "vezes_o_preco_de_2015": b.median().values}))
    cesta = V[base].groupby(rar).count()
    r["15"] = pd.concat(linhas).query("versoes > 0")
    r["15"] = r["15"][~r["15"].raridade.isin(cesta[cesta < 15].index)]

    linhas = [pd.DataFrame({"mes": meses, "raridade": g, "versoes": P.loc[i].count().values, "dinheiro": D.loc[i].sum().values}) for g, i in P.groupby(rar).groups.items()]
    x = pd.concat(linhas).query("versoes > 0")
    r["16"] = x.assign(parte_das_versoes=x.versoes / x.groupby("mes").versoes.transform("sum"), parte_do_dinheiro=x.dinheiro / x.groupby("mes").dinheiro.transform("sum"))

    r["17"], r["26"] = (por_raridade(*contra_a_normal(t), 15) for t in ("StatTrak", "Souvenir"))
    V26, N26 = contra_a_normal("Souvenir")  # Souvenir antigas (estreia antes de maio de 2026) e novas, em separado
    antiga, blocos = estreia[V26.index] < pd.Timestamp(2026, 5, 1), []
    for g_, b in [("Todas", V26)] + list(V26.groupby(rar[V26.index])):
        a_, n_ = b[antiga[b.index]].where(N26.loc[b.index][antiga[b.index]] >= 1), b[~antiga[b.index]]
        blocos.append(pd.DataFrame({"mes": meses, "raridade": g_, "vezes_das_antigas": a_.median().where(a_.count() >= 15).values, "pares_das_antigas": a_.count().values,
                                    "vezes_das_novas": n_.median().where(n_.count() >= 15).values}))
    r["26"] = r["26"].merge(pd.concat(blocos), on=["mes", "raridade"])

    normais = {g: M[(tipo == "Normal") & (it.desgaste == g)] for g in DESGASTES}
    por_skin = {g: x.set_axis(it.skin_id[x.index]) for g, x in normais.items()}
    linhas = []
    for g, nome in DESGASTES.items():
        v = por_skin[g] / por_skin["Field-Tested"]
        linhas.append(pd.DataFrame({"mes": meses, "desgaste": nome, "pares": v.count().values, "vezes_a_testada_em_campo": v.median().values}))
    r["18"] = pd.concat(linhas).query("pares >= 30")

    dolar = pd.read_csv(RAIZ / "dados_base/dolar.csv", parse_dates=["dia"])
    cambio = dolar.groupby(dolar.dia.dt.to_period("M").dt.to_timestamp()).reais.mean().reindex(meses)
    em_dolar = M.div(M[base], axis=0).median()
    r["19"] = pd.DataFrame({"mes": meses, "reais_por_dolar": cambio.values, "vezes_em_dolar": em_dolar.values,
                            "vezes_em_real": (em_dolar * cambio / cambio[base]).values, "preco_tipico_em_real": (P.median() * cambio).values})

    lojas = pd.read_parquet(RAIZ / "dados_base/lojas_2026-12-22.parquet")
    L = (lojas[lojas.nome.isin(itens.index)].pivot(index="nome", columns="loja", values="centavos") / 100)[LOJAS]
    foto = pd.read_parquet(RAIZ / "dados_base/itens_2026-12-22.parquet").set_index("nome").reindex(L.index)
    menor, vende = L.min(axis=1), foto.skinport_vendas_90d.fillna(0) > 0
    faca = itens.grupo[L.index] == "Rara especial"
    giro = foto.skinport_vendas_90d * foto.skinport_mediana_90d / 100
    r["20"] = pd.DataFrame([{"grupo": g, "versoes": i.sum(), "com_venda_em_90_dias": (i & vende).sum(), "preco_tipico": menor[i].median(),
                             "preco_tipico_com_venda": menor[i & vende].median(), "acima_de_1000": (menor[i] >= 1000).sum(),
                             "tambem_no_historico": L.index[i].isin(P.index).sum(), "dinheiro_90_dias_skinport": giro[i].sum()}
                            for g, i in (("Todas", faca | ~faca), ("Armas", ~faca), ("Facas e luvas", faca))])
    cinco = L[L.count(axis=1) == 5]  # só versões nas cinco lojas, para nenhuma ganhar por ter mais itens
    m5, dif = cinco.min(axis=1), cinco.max(axis=1) / cinco.min(axis=1) - 1
    cortes = (("Todas", m5 >= 0), ("até US$ 1", m5 < 1), ("US$ 1 a 10", (m5 >= 1) & (m5 < 10)), ("US$ 10 ou mais", m5 >= 10))
    r["21"] = pd.DataFrame([{"faixa": g, "versoes": i.sum(), "diferenca_tipica": dif[i].median(), "quarto_menor": dif[i].quantile(.25), "quarto_maior": dif[i].quantile(.75)} for g, i in cortes])
    ganha = cinco.eq(m5, axis=0)
    r["22"] = pd.DataFrame({"loja": LOJAS, "versoes_a_venda": L.count().values, "vezes_mais_barata": ganha.sum().values, "parte_mais_barata": ganha.mean().values,
                            "parte_ate_1_dolar": ganha[m5 < 1].mean().values, "parte_de_1_a_10": ganha[(m5 >= 1) & (m5 < 10)].mean().values, "parte_a_partir_de_10": ganha[m5 >= 10].mean().values})
    x = pd.DataFrame({"nome": L.index, "raridade": itens.grupo[L.index].map(RARIDADES).values, "menor_preco": menor.values, "n_lojas": L.count(axis=1).values,
                      "vendas_90d": foto.skinport_vendas_90d.fillna(0).values, "skin": itens.skin_id[L.index].values})
    x = x[x.n_lojas >= 3].sort_values(["menor_preco", "nome"], ascending=[False, True])
    x["mais_cara_da_skin"] = ~x.duplicated("skin")
    r["23"] = x.head(100).assign(posicao=range(1, 101))

    com_caixa = pd.Series(pd.read_parquet(RAIZ / "dados_base/skins.parquet").drop_duplicates("skin_id").set_index("skin_id").caixa_principal.notna()[it.skin_id].values, P.index)
    linhas = []
    total = U.sum()
    for e in pd.read_csv(RAIZ / "dados_base/eventos.csv", parse_dates=["dia"]).itertuples():
        mes = e.dia.to_period("M").to_timestamp()
        passo = lambda n: mes + pd.DateOffset(months=n)
        de, ate_ = passo(-e.meses_antes), passo(e.meses_depois)
        v, subiu = compara_meses(M, de, ate_)
        g = rar[v.index].where((rar[v.index] != "Oculto") | com_caixa[v.index], "Oculto sem caixa")  # só dá faca ou luva a Oculta de coleção que sai de caixa
        demais = ~g.isin(["Oculto", "Oculto sem caixa", "Faca ou luva"])
        w = M.loc[v.index, fim] / M.loc[v.index, de] - 1
        antes, depois = total.reindex([passo(-2), passo(-1)]).sum(min_count=2), total.reindex([mes, passo(1)]).sum(min_count=2)
        linhas.append({"dia": e.dia, "titulo": e.titulo, "de": de, "ate": ate_, "versoes": len(v), "variacao_tipica": v.median(), "parte_subiu": subiu,
                       "variacao_ocultas": v[g == "Oculto"].median(), "variacao_secretas": v[g == "Secreto"].median(),
                       "variacao_facas_e_luvas": v[g == "Faca ou luva"].median(), "variacao_das_demais": v[demais].median(), "variacao_das_outras": v[g != "Oculto"].median(),
                       "variacao_ate_o_fim": w.median(), "ocultas_ate_o_fim": w[g == "Oculto"].median(),
                       "facas_e_luvas_ate_o_fim": w[g == "Faca ou luva"].median(), "demais_ate_o_fim": w[demais].median(), "outras_ate_o_fim": w[g != "Oculto"].median(), "sem_preco_no_fim": w.isna().sum(),
                       "unidades_no_mes_do_marco": total[mes] / total[de] - 1, "unidades_2_meses_contra_2_anteriores": depois / antes - 1})
    r["24"] = pd.DataFrame(linhas)

    velhas = [n for n in P.index[~souvenir] if estreia[n] + pd.DateOffset(months=24) <= fim and pd.notna(preco_3[n])]
    vida = pd.DataFrame({n: P.loc[n, estreia[n]:estreia[n] + pd.DateOffset(months=24)].values for n in velhas}).dropna(axis=1)
    x, y = vida / preco_estreia[vida.columns], vida / preco_3[vida.columns]
    r["25"] = pd.DataFrame({"meses_depois": range(25), "versoes": x.shape[1], "vezes_desde_a_estreia": x.median(axis=1), "parte_abaixo_da_estreia": (x < 1).mean(axis=1),
                            "vezes_desde_o_3_mes": y.median(axis=1).where(y.index >= 2)})

    cheios = completo[completo].index[-12:]
    arma = pd.read_parquet(RAIZ / "dados_base/skins.parquet").set_index("skin_id").arma
    x = pd.DataFrame({"arma": arma[it.skin_id].values, "skin": it.skin_id.values, "unidades": U[cheios].sum(axis=1).values, "dinheiro": D[cheios].sum(axis=1).values})[P[cheios].notna().any(axis=1).values]
    x = x.groupby("arma").agg(skins=("skin", "nunique"), unidades=("unidades", "sum"), dinheiro=("dinheiro", "sum")).query("unidades > 0").sort_values("dinheiro", ascending=False).reset_index()
    r["27"] = x.assign(posicao=x.index + 1, parte_do_dinheiro=x.dinheiro / x.dinheiro.sum(), preco_medio_por_unidade=x.dinheiro / x.unidades, de=cheios[0], ate=cheios[-1])

    v, linhas = dias.vendas, []
    anos_cheios = [a for a in sorted(set(v.index.year)) if completo[completo.index.year == a].sum() == 12]
    tabela = pd.DataFrame({a: v[v.index.year == a].groupby(v[v.index.year == a].index.month).mean() / v[v.index.year == a].mean() for a in anos_cheios})
    semana = v.groupby(v.index - pd.to_timedelta(v.index.dayofweek, "D"))
    razao = (v / semana.transform("mean"))[semana.transform("size") == 7]
    for recorte, grupos in (("mês", tabela.iterrows()), ("dia da semana", razao.groupby(razao.index.dayofweek + 1))):
        for o, x in grupos:
            linhas.append({"recorte": recorte, "ordem": o, "periodos": len(x), "vezes_a_media": x.median(), "parte_acima_da_media": (x > 1).mean()})
    r["28"] = pd.DataFrame(linhas)
    ext = pd.read_csv(RAIZ / "dados_base/precos_externos.csv", parse_dates=["mes"])
    ext = ext[ext.nome.isin(itens.index)]
    caras = set(ext.nome) | set(L.index[(L.count(axis=1) >= 3) & (menor >= 1800)])
    steam = M.loc[M.index.isin(caras), M.columns >= ext.mes.min()].rename_axis("nome").reset_index().melt("nome", var_name="mes", value_name="preco").dropna().assign(origem="Steam", tipo_de_preco="venda")
    loja = pd.DataFrame({"nome": L.index, "mes": fim, "preco": menor.values, "origem": "Lojas", "tipo_de_preco": "anúncio"})[(L.count(axis=1) >= 3).values]
    x = pd.concat([steam, ext.assign(tipo_de_preco="anúncio")[["nome", "mes", "preco", "origem", "tipo_de_preco"]], loja[loja.nome.isin(caras)]])
    r["29"] = x.assign(raridade=itens.grupo[x.nome].map(RARIDADES).values)
    return r


CHAVES = {"04": ["posicao"], "05": ["posicao"], "06": ["posicao"], "07": ["raridade"], "08": ["recorte", "posicao"], "09": ["ano", "posicao"], "10": ["ano"], "13": ["raridade", "idade"],
          "14": ["ano"], "15": ["mes", "raridade"], "16": ["mes", "raridade"], "17": ["mes", "raridade"], "26": ["mes", "raridade"], "25": ["meses_depois"], "27": ["posicao"], "28": ["recorte", "ordem"], "18": ["mes", "desgaste"], "20": ["grupo"], "21": ["faixa"], "29": ["nome", "mes", "origem"], "22": ["loja"],
          "23": ["posicao"], "24": ["dia", "titulo"]}


def compara(k, meu, arquivo):
    """Lista do que difere, coluna por coluna."""
    dele = pd.read_csv(arquivo)
    chave = CHAVES.get(k, ["mes"])
    for t in (meu, dele):
        for c in t.columns:
            if c in ("mes", "dia", "de", "ate", "estreia"):
                t[c] = pd.to_datetime(t[c]).dt.strftime("%Y-%m-%d")
    j = meu.merge(dele, on=chave, how="outer", suffixes=("_meu", "_dele"), indicator=True)
    erros = [f"{n} linhas só {onde}" for lado, onde in (("left_only", "no recálculo"), ("right_only", "no CSV")) if (n := (j._merge == lado).sum())]
    j = j[j._merge == "both"]
    if so_num := set(meu.columns) - set(dele.columns) - {"skin", "nome", "raridade", "tipo"}:
        erros.append(f"colunas que faltam no CSV: {', '.join(sorted(so_num))}")
    if sem_conta := set(dele.columns) - set(meu.columns) - {"quando", "verificacao", "fonte"}:
        erros.append(f"colunas sem recálculo: {', '.join(sorted(sem_conta))}")
    for c in [c for c in meu.columns if c in dele.columns and c not in chave]:
        a, b = j[c + "_meu"], j[c + "_dele"]
        if pd.api.types.is_numeric_dtype(a) and pd.api.types.is_numeric_dtype(b):
            a, b = a.astype(float), b.astype(float)
            ruim = ~(np.isclose(a, b, rtol=2e-4, atol=1.01e-4, equal_nan=True))
        else:
            ruim = (a.astype(str) != b.astype(str)) & ~(a.isna() & b.isna())
        if ruim.any():
            i = j[ruim].iloc[-1]
            erros.append(f"{c}: {ruim.sum()} de {len(j)} (ex.: {', '.join(str(i[x]) for x in chave)}: recálculo {i[c + '_meu']}, CSV {i[c + '_dele']})")
    return erros


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("pasta", help="pasta com os parte_*.parquet da branch historico")
    p.add_argument("--ate", help="último dia que entra na conta, igual ao usado em skinlytics.historia")
    p.add_argument("--analises", default=str(RAIZ / "dados_analiticos/analises"), help="pasta dos CSVs")
    a = p.parse_args()
    ruins = 0
    for k, tabela in calcula(a.pasta, a.ate).items():
        arquivo = next(pathlib.Path(a.analises).glob(f"{k}_*.csv"))
        erros = compara(k, tabela.reset_index(drop=True), arquivo)
        ruins += bool(erros)
        print(f"{'não bate' if erros else 'bate    '}  {arquivo.stem}")
        for e in erros:
            print(f"            {e}")
    sys.exit(bool(ruins))
