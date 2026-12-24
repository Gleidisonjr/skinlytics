"""Confere se o histórico oficial tem todas as skins e se as linhas fazem sentido.

    python -m skinlytics.confere_historico PASTA_HISTORICO CATALOGO [faltas.csv]

Sai com erro se houver versão não lida, série perdida ou item gravado duas vezes.
Souvenir com 0 pontos na página da skin, ainda não relida pelo próprio nome, só gera aviso (limite descrito no README).
"""
import csv, datetime, json, pathlib, sys
import duckdb, numpy as np

ESTREIA, HORARIO, BURACO = datetime.date(2013, 8, 13), 32, 7

def fator(con, arquivo):
    """Quanto vale 1 dólar na moeda da coleta: vendas únicas caem em centavos inteiros de dólar vezes esse número."""
    p = con.execute(f"select centavos::double p from '{arquivo}' where vendas = 1 and centavos between 10 and 400 limit 20000").fetchnumpy()["p"]
    if len(p) < 500: return None
    def melhor(taxas):
        forca = [abs(np.exp(2j * np.pi * p / t).mean()) for t in taxas]
        return taxas[int(np.argmax(forca))], max(forca)
    taxa, _ = melhor(np.arange(.9, 1.7, .001)); taxa, forca = melhor(np.arange(taxa - .002, taxa + .002, .0001))
    return round(float(taxa), 4) if forca > .1 else None

def confere(pasta, catalogo):
    pasta, con = pathlib.Path(pasta), duckdb.connect()
    abre = lambda n: json.loads((pasta / n).read_text("utf8")) if (pasta / n).exists() else {}
    lidos, situacao, partes = abre("lidos.json"), abre("situacao.json"), sorted(pasta.glob("parte_*.parquet"))
    if not partes: raise SystemExit(f"nenhuma parte em {pasta}")
    ultimo = con.execute(f"select max(dia) from '{pasta}/parte_*.parquet'").fetchone()[0]
    con.execute("create table resumo (nome varchar, parte int, linhas bigint, dias bigint, primeiro date, ultimo date, repetidos bigint, repetidas_antigas bigint, invalidas bigint, zeradas bigint)")
    con.execute("create table buracos (nome varchar, de date, ate date, dias int)")
    fatores = {}
    for i, parte in enumerate(partes):
        con.execute(f"""create or replace temp table d as select nome, dia, count(*) n, count(*) filter (centavos is null or isnan(centavos) or isinf(centavos) or centavos < 0
            or vendas is null or vendas <= 0 or dia is null or dia < date '{ESTREIA}' or dia > current_date + 1) ruins, count(*) filter (centavos = 0) zeros from '{parte}' group by all""")
        con.execute(f"""insert into resumo select nome, {i}, sum(n), count(*), min(dia), max(dia), count(*) filter (n > 1),
            coalesce(sum(n - 1) filter (dia < date '{ultimo}' - {HORARIO}), 0), sum(ruins), sum(zeros) from d group by nome""")
        con.execute(f"""insert into buracos select nome, antes, dia, dia - antes from (select nome, dia, lag(dia) over w antes, lag(dia, 20) over w bem_antes, lead(dia, 19) over w depois
            from d window w as (partition by nome order by dia)) where dia - antes >= {BURACO} and antes - bem_antes <= 21 and depois - dia <= 21""")
        fatores[parte.name] = fator(con, parte)
    con.execute("create table itens as select nome, sum(linhas) linhas, min(primeiro) primeiro, max(ultimo) ultimo, count(*) partes from resumo group by nome")
    linhas = dict(con.execute("select nome, linhas from itens").fetchall())
    faltas, com_venda = [], 0
    skins = {}
    for nome, skin, souvenir in con.execute("select nome, skin_id, souvenir from read_parquet(?) order by souvenir, nome", [str(catalogo)]).fetchall():
        com_ponto = nome in linhas; com_venda += com_ponto
        skins.setdefault(skin, []).append(com_ponto)
        if com_ponto: continue
        if nome not in lidos: motivo = "não lida"
        elif lidos[nome]: motivo = "série perdida"
        elif nome in situacao: motivo = "sem venda"
        else: motivo = "0 pontos sem confirmação"
        faltas.append((nome, skin, souvenir, motivo, situacao.get(nome, "")))
    um = lambda sql: con.execute(sql).fetchone()
    return {"skins": len(skins), "skins_com_venda": sum(any(v) for v in skins.values()), "versoes": com_venda + len(faltas), "versoes_com_venda": com_venda,
        "faltas": faltas, "linhas": sum(linhas.values()), "itens": len(linhas), "periodo": um("select min(primeiro), max(ultimo) from itens"),
        "em_duas_partes": [n for n, in con.execute("select nome from itens where partes > 1 order by nome").fetchall()],
        **dict(zip(("dias_repetidos", "duplicatas", "invalidas", "zeradas"), um("select sum(repetidos), sum(repetidas_antigas), sum(invalidas), sum(zeradas) from resumo"))),
        "contagem_diferente": sum(1 for n, v in lidos.items() if v and n in linhas and v != linhas[n]),
        "buracos": con.execute("select * from buracos order by dias desc, nome").fetchall(), "fatores": fatores}

def mostra(r):
    mil = lambda n: f"{n:,}".replace(",", ".")
    print(f"skins com venda: {mil(r['skins_com_venda'])} de {mil(r['skins'])}")
    print(f"versões com venda: {mil(r['versoes_com_venda'])} de {mil(r['versoes'])}")
    for motivo in ("sem venda", "não lida", "0 pontos sem confirmação", "série perdida"):
        nomes = [f for f in r["faltas"] if f[3] == motivo]
        print(f"{motivo}: {mil(len(nomes))} versões ({mil(sum(not f[2] for f in nomes))} fora as de lembrança)")
        for f in nomes[:20] if motivo != "sem venda" else []: print("   ", f[0])
    print(f"{mil(r['linhas'])} linhas de {mil(r['itens'])} itens, de {r['periodo'][0]:%d/%m/%Y} a {r['periodo'][1]:%d/%m/%Y}")
    print(f"dias com mais de um ponto: {mil(r['dias_repetidos'])}; repetidos fora do último mês: {mil(r['duplicatas'])}; itens em mais de uma parte: {len(r['em_duas_partes'])}")
    print(f"linhas inválidas: {mil(r['invalidas'])}; preço arredondado a zero: {mil(r['zeradas'])}; itens com contagem diferente do livro: {r['contagem_diferente']}")
    print(f"buracos de {BURACO} dias ou mais em item vendido todo dia: {mil(len(r['buracos']))}")
    for nome, de, ate, dias in r["buracos"][:10]: print(f"    {nome}: {de:%d/%m/%Y} a {ate:%d/%m/%Y} ({dias} dias)")
    taxas = [t for t in r["fatores"].values() if t]
    if taxas: print(f"moeda da coleta: 1 dólar = {min(taxas)} a {max(taxas)}" + ("" if max(abs(t - 1) for t in taxas) < .003 else "  ATENÇÃO: centavos não está em dólar"))

def aprovado(r):
    return not any(f[3] != "sem venda" and not (f[3] == "0 pontos sem confirmação" and f[2]) for f in r["faltas"]) and not r["duplicatas"] and not r["em_duas_partes"] and not r["invalidas"] and not r["contagem_diferente"]

if __name__ == "__main__":
    r = confere(*sys.argv[1:3]); mostra(r)
    if len(sys.argv) > 3:
        with open(sys.argv[3], "w", newline="", encoding="utf8") as f: csv.writer(f).writerows([("nome", "skin_id", "souvenir", "motivo", "situacao"), *r["faltas"]])
    sys.exit(0 if aprovado(r) else 1)
