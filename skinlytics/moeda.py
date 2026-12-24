"""Fator que leva o histórico da Steam para dólar.

A página vem convertida para a moeda de quem lê, com uma taxa só para todas as datas. Em boa parte dos dias com uma única venda,
preço ÷ taxa dá centavos inteiros de dólar: a taxa certa é a que mais acerta isso. Conferido em 23/12/2026 com o preço em dólar
da própria Steam (AK-47 | Redline FT: mediana de US$ 29,09 no site, 41,2 a 41,9 no histórico, taxa 1,4349).
Cada parte da coleta tem a sua, porque a taxa pode mudar de um dia para o outro.
"""
import duckdb, numpy as np

def fator(parte, de=0.95, ate=1.75):
    x = np.array(duckdb.sql(f"select centavos from '{parte}' where vendas = 1 and centavos between 5 and 1500").fetchnumpy()["centavos"], float)
    if len(x) < 100: return None
    x = x[:: max(1, len(x) // 5000)]
    taxas = np.arange(de, ate, 0.00005)
    erro = np.array([np.abs(x / t - np.round(x / t)).mean() for t in taxas]); melhor = int(erro.argmin())
    if np.median(erro) - erro[melhor] < 0.03: raise ValueError(f"{parte}: não achei a taxa do dólar")
    return round(float(taxas[melhor]), 5)

def fatores(partes):
    """Parte -> taxa. Parte pequena demais para medir usa a da parte medida mais próxima."""
    achados = [fator(p) for p in partes]; medidos = [i for i, f in enumerate(achados) if f]
    return {str(p): f or achados[min(medidos, key=lambda j: abs(j - i))] for i, (p, f) in enumerate(zip(partes, achados))}
