"""Preços de fora da Steam para as skins que passam do teto de preço dela.

    python -m skinlytics.historia.externos --buff PASTA_DO_ARQUIVO --cambio daily.csv [--base dados_base] [--mensal dados_analiticos/mensal.parquet]

A Steam não deixa anunciar acima de cerca de US$ 1.800, então as skins mais caras somem do histórico dela.
Este passo lê uma fonte de fora, converte para dólar com o câmbio médio de cada mês e grava só o resumo mensal
das versões caras. A base bruta não entra no repositório.

Fonte de hoje: Buff163, menor anúncio por dia em yuan, de 26/07/2021 a 16/02/2024
(https://github.com/atalantus/buff-price-history-archive, dado cedido por twitter.com/cantryde; sem licença declarada).
Câmbio: Federal Reserve H.10, via https://github.com/datasets/exchange-rates (domínio público).

Para somar outra fonte (por exemplo, 2024 a 2026), escreva uma função que devolva nome, dia, preco_local, anuncios
e registre em FONTES com a moeda. O resto do caminho (limpeza, mês, câmbio, arquivo) é o mesmo.

Regras, iguais para qualquer fonte:
- preço zero não é preço; ponto do dia a mais de 3 vezes (ou menos de 1/3) da mediana do mês da versão sai;
- o mês vale com 10 dias ou mais de anúncio, e o último mês só vale se a fonte vai até o fim dele
  (isso tira julho de 2021, que começa no dia 25, e fevereiro de 2024, em que a coleta vai parando até o dia 16);
- mês a mais de 3 vezes (ou menos de 1/3) dos dois meses vizinhos sai: é anúncio absurdo, não preço;
- entra a versão que passa do teto: menor anúncio de US$ 1.800 ou mais em 3 das 5 lojas em 22/12/2026, ou
  preço típico de US$ 1.800 ou mais nos últimos 6 meses da fonte com 3 anúncios ou mais (com menos, é pedido de um vendedor só).
Nunca emende estas séries com a da Steam: lá é preço de venda, aqui é anúncio."""
import argparse
import json
import lzma
import pathlib

import pandas as pd

TETO = 1800
LOJAS = ["skinport", "csfloat", "market_csgo", "waxpeer", "lis_skins"]


def le_buff(pasta, nomes):
    """Arquivo diário do Buff163: {nome: [[segundos], [yuan x 100], [anúncios]]}."""
    bruto = json.load(lzma.open(pathlib.Path(pasta) / "price-history-daily.json.xz"))
    n, t, p, a = [], [], [], []
    for nome, (quando, preco, anuncios) in bruto.items():
        if nome in nomes:
            n += [nome] * len(quando); t += quando; p += preco; a += anuncios
    d = pd.DataFrame({"nome": n, "dia": pd.to_datetime(t, unit="s").normalize(), "preco_local": p, "anuncios": a})
    return d.assign(preco_local=d.preco_local / 100)


FONTES = {"Buff163": (le_buff, "China")}  # origem -> (leitor, país da moeda no arquivo de câmbio)


def cambio_mensal(arquivo, pais):
    c = pd.read_csv(arquivo)
    c = c[c.Country == pais].assign(dia=lambda x: pd.to_datetime(x.Date), valor=lambda x: pd.to_numeric(x["Exchange rate"], errors="coerce")).dropna(subset="valor")
    return c.groupby(c.dia.dt.to_period("M").dt.to_timestamp()).valor.mean()


def mensal(d, cambio):
    """Do ponto diário em moeda local ao preço mensal em dólar, com as regras de limpeza."""
    d = d[d.preco_local > 0].assign(mes=lambda x: x.dia.dt.to_period("M").dt.to_timestamp())
    tipico = d.groupby(["nome", "mes"]).preco_local.transform("median")
    d = d[(d.preco_local <= 3 * tipico) & (d.preco_local >= tipico / 3)]
    m = d.groupby(["nome", "mes"]).agg(preco_local=("preco_local", "median"), dias=("preco_local", "size"),
                                       anuncios=("anuncios", lambda a: a[a > 0].median())).reset_index()
    fim = d.dia.max()  # o último mês só vale se a fonte chega ao último dia dele
    m = m[(m.dias >= 10) & ((m.mes < fim.to_period("M").to_timestamp()) | (fim == fim + pd.offsets.MonthEnd(0)))].sort_values(["nome", "mes"])
    m["preco"] = m.preco_local / m.mes.map(cambio)
    def vizinhos(t):
        g = t.groupby("nome").preco
        antes, depois = g.shift(1), g.shift(-1)
        return antes.fillna(depois), depois.fillna(antes)

    antes, depois = vizinhos(m)  # primeiro saem os picos; só depois os vales, para um pico não derrubar o mês bom ao lado
    m = m[~((m.preco > 3 * antes) & (m.preco > 3 * depois))]
    antes, depois = vizinhos(m)
    return m[~((m.preco < antes / 3) & (m.preco < depois / 3))]

def acima_do_teto(m, base, nomes):
    """Versões que passam do teto da Steam: pelas lojas de hoje ou pelo fim da série da fonte."""
    lojas = pd.read_parquet(pathlib.Path(base) / "lojas_2026-12-22.parquet").pivot(index="nome", columns="loja", values="centavos")[LOJAS] / 100
    hoje = set(lojas.index[(lojas.count(axis=1) >= 3) & (lojas.min(axis=1) >= TETO)]) & nomes
    fim = m[m.mes > m.mes.max() - pd.DateOffset(months=6)].groupby("nome").agg(preco=("preco", "median"), anuncios=("anuncios", "median"))
    return hoje | set(fim.index[(fim.preco >= TETO) & (fim.anuncios >= 3)])


def confere(m, arquivo_mensal):
    """Fonte ÷ Steam no mesmo mês, onde as duas têm preço: versões de US$ 10 ou mais com 30 vendas ou mais na Steam e preço do próprio mês."""
    s = pd.read_parquet(arquivo_mensal)
    s = s[~s.preco_repetido & (s.preco >= 10) & (s.vendidas >= 30)].assign(mes=lambda x: pd.to_datetime(x.mes))
    j = m.merge(s[["nome", "mes", "preco"]], on=["nome", "mes"], suffixes=("", "_steam"))
    j["razao"] = j.preco / j.preco_steam
    return j.groupby("mes").agg(versoes=("razao", "size"), razao_tipica=("razao", "median"), quarto_menor=("razao", lambda r: r.quantile(.25)),
                                quarto_maior=("razao", lambda r: r.quantile(.75))).reset_index()


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--buff", required=True, help="pasta com price-history-daily.json.xz")
    p.add_argument("--cambio", required=True, help="daily.csv de datasets/exchange-rates")
    p.add_argument("--base", default="dados_base")
    p.add_argument("--mensal", default="dados_analiticos/mensal.parquet", help="para a conferência com a Steam")
    a = p.parse_args()
    base = pathlib.Path(a.base)
    nomes = set(pd.read_parquet(base / "itens.parquet").nome)
    partes, conferencias, cambios = [], [], []
    for origem, (leitor, pais) in FONTES.items():
        cambio = cambio_mensal(a.cambio, pais)
        m = mensal(leitor(a.buff, nomes), cambio)
        caras = acima_do_teto(m, base, nomes)
        print(f"{origem}: {m.nome.nunique()} versões, {len(m)} meses; {len(caras)} acima do teto, {m.nome.isin(caras).groupby(m.nome).any().sum()} delas com preço na fonte")
        partes.append(m[m.nome.isin(caras)].assign(origem=origem))
        if pathlib.Path(a.mensal).exists():
            conferencias.append(confere(m, a.mensal).assign(origem=origem))
        cambios.append(cambio[(cambio.index >= m.mes.min()) & (cambio.index <= m.mes.max())].round(4).rename("moeda_por_dolar").rename_axis("mes").reset_index().assign(origem=origem))
    pd.concat(cambios)[["origem", "mes", "moeda_por_dolar"]].to_csv(base / "cambio_externos.csv", index=False)
    t = pd.concat(partes)[["origem", "nome", "mes", "preco", "dias", "anuncios"]].sort_values(["origem", "nome", "mes"])
    t.assign(mes=t.mes.dt.strftime("%Y-%m-%d"), preco=t.preco.round(2), anuncios=t.anuncios.round(1)).to_csv(base / "precos_externos.csv", index=False)
    print(f"{base / 'precos_externos.csv'}: {len(t)} linhas")
    if conferencias:
        c = pd.concat(conferencias)[["origem", "mes", "versoes", "razao_tipica", "quarto_menor", "quarto_maior"]]
        c.assign(mes=c.mes.dt.strftime("%Y-%m-%d")).round(4).to_csv(base / "conferencia_externos.csv", index=False)
        print(f"{base / 'conferencia_externos.csv'}: {len(c)} meses, razão típica de {c.razao_tipica.min():.2f} a {c.razao_tipica.max():.2f}")
