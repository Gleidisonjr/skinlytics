#!/usr/bin/env python3
"""
Skinlytics Dashboard — visualização de preços de skins CS2 via Steam Market.

Execute com: streamlit run src/dashboard/app.py
Os dados são lidos de data/steam_collection_*.json gerados pelo coletor.
"""

import streamlit as st
import pandas as pd
import plotly.express as px
import json
import os
import glob
from datetime import datetime

st.set_page_config(
    page_title="Skinlytics — CS2 Market Analytics",
    page_icon="🎯",
    layout="wide",
    initial_sidebar_state="expanded",
)

st.markdown("""
<style>
    .metric-card {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        padding: 1.2rem;
        border-radius: 10px;
        color: white;
        text-align: center;
    }
</style>
""", unsafe_allow_html=True)


def load_latest_data(data_dir: str = "data") -> tuple:
    """Carrega o arquivo de coleta mais recente."""
    pattern = os.path.join(data_dir, "steam_collection_*.json")
    files = glob.glob(pattern)
    if not files:
        return None, None
    latest = max(files, key=os.path.getctime)
    try:
        with open(latest, "r", encoding="utf-8") as f:
            return json.load(f), latest
    except Exception as e:
        st.error(f"Erro ao carregar dados: {e}")
        return None, None


def build_dataframe(data: dict) -> pd.DataFrame:
    rows = []
    for name, info in data.get("skins", {}).items():
        rows.append({
            "Skin": name,
            "Preço Médio ($)": info.get("median_price", 0),
            "Preço Mínimo ($)": info.get("lowest_price", 0),
            "Melhor Preço ($)": info.get("best_price", 0),
            "Volume": info.get("volume", "0"),
        })
    df = pd.DataFrame(rows)
    df["Volume"] = pd.to_numeric(df["Volume"].str.replace(",", ""), errors="coerce").fillna(0).astype(int)
    return df


def main():
    st.title("🎯 Skinlytics")
    st.markdown("**CS2 Skin Market Analytics** — dados coletados via Steam Market API")

    data, filename = load_latest_data()

    if data is None:
        st.error("Nenhum dado encontrado em `data/steam_collection_*.json`.")
        st.info("Execute primeiro: `python -m src.collectors.steam_collector`")
        return

    meta = data.get("metadata", {})
    collected_at = meta.get("collected_at", "")
    try:
        dt = datetime.fromisoformat(collected_at)
        collected_label = dt.strftime("%d/%m/%Y %H:%M")
    except Exception:
        collected_label = collected_at

    # Sidebar
    st.sidebar.header("Coleta")
    st.sidebar.metric("Skins solicitadas", meta.get("total_requested", 0))
    st.sidebar.metric("Skins coletadas", meta.get("total_collected", 0))
    st.sidebar.info(f"Atualizado: {collected_label}")
    st.sidebar.caption(f"Arquivo: {os.path.basename(filename or '')}")

    df = build_dataframe(data)

    if df.empty:
        st.warning("Sem dados de preços para exibir.")
        return

    # Métricas principais
    col1, col2, col3, col4 = st.columns(4)
    with col1:
        st.metric("Skins com preço", len(df[df["Melhor Preço ($)"] > 0]))
    with col2:
        st.metric("Preço médio", f"${df['Melhor Preço ($)'].mean():.2f}")
    with col3:
        st.metric("Skin mais cara", f"${df['Melhor Preço ($)'].max():.2f}")
    with col4:
        st.metric("Volume total", f"{df['Volume'].sum():,}")

    st.divider()

    # Filtros
    col_f1, col_f2 = st.columns([2, 1])
    with col_f1:
        search = st.text_input("Buscar skin:", placeholder="ex: AK-47, AWP, Karambit...")
    with col_f2:
        faixa = st.selectbox(
            "Faixa de preço:",
            ["Todas", "$0–10", "$10–50", "$50–100", "$100–500", "$500+"],
        )

    filtered = df.copy()
    if search:
        filtered = filtered[filtered["Skin"].str.contains(search, case=False, na=False)]
    faixas = {
        "$0–10": (0, 10),
        "$10–50": (10, 50),
        "$50–100": (50, 100),
        "$100–500": (100, 500),
        "$500+": (500, float("inf")),
    }
    if faixa != "Todas":
        lo, hi = faixas[faixa]
        filtered = filtered[(filtered["Melhor Preço ($)"] > lo) & (filtered["Melhor Preço ($)"] <= hi)]

    # Gráficos
    tab1, tab2, tab3 = st.tabs(["Top Preços", "Volume", "Tabela"])

    with tab1:
        top = filtered[filtered["Melhor Preço ($)"] > 0].nlargest(15, "Melhor Preço ($)")
        if not top.empty:
            fig = px.bar(
                top,
                x="Melhor Preço ($)",
                y="Skin",
                orientation="h",
                color="Melhor Preço ($)",
                color_continuous_scale="viridis",
                title="Top 15 Skins Mais Caras",
            )
            fig.update_layout(yaxis=dict(tickfont=dict(size=11)), height=500, showlegend=False)
            st.plotly_chart(fig, use_container_width=True)

    with tab2:
        top_vol = filtered[filtered["Volume"] > 0].nlargest(15, "Volume")
        if not top_vol.empty:
            fig2 = px.bar(
                top_vol,
                x="Volume",
                y="Skin",
                orientation="h",
                color="Melhor Preço ($)",
                color_continuous_scale="plasma",
                title="Top 15 Skins por Volume de Vendas",
            )
            fig2.update_layout(yaxis=dict(tickfont=dict(size=11)), height=500, showlegend=False)
            st.plotly_chart(fig2, use_container_width=True)

    with tab3:
        show = filtered.sort_values("Melhor Preço ($)", ascending=False).reset_index(drop=True)
        st.dataframe(show, use_container_width=True, hide_index=True)
        st.caption(f"{len(show)} skins exibidas")

    st.divider()
    st.markdown(
        "<div style='text-align:center;color:#888;font-size:0.85rem'>"
        "Skinlytics v2 · Dados: Steam Market API · "
        "<a href='https://github.com/Gleidisonjr/skinlytics' target='_blank'>GitHub</a>"
        "</div>",
        unsafe_allow_html=True,
    )


if __name__ == "__main__":
    main()
