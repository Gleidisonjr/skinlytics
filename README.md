# Skinlytics

**CS2 Skin Market Analytics Platform** — coleta, armazena e visualiza preços de skins do CS2 via Steam Market API.

> Projeto em desenvolvimento ativo. Stack 100% gratuita, sem dependência de APIs pagas.

---

## Visão Geral

Skinlytics é uma plataforma de analytics para o mercado de skins do CS2, com foco em:

- **Coleta automatizada** de preços via Steam Market API
- **Dashboard interativo** com filtros, gráficos e tabela de preços
- **Banco de dados local** (SQLite) com histórico de coletas
- **API REST** (FastAPI) para consulta programática dos dados

---

## Stack

| Camada        | Tecnologia                        |
|---------------|-----------------------------------|
| Coleta        | Python + aiohttp (async)          |
| Armazenamento | SQLite → PostgreSQL (produção)    |
| Dashboard     | Streamlit + Plotly                |
| API           | FastAPI + SQLAlchemy              |
| Dados         | Steam Market API (gratuita)       |

---

## Estrutura do Projeto

```
skinlytics/
├── src/
│   ├── collectors/
│   │   └── steam_collector.py      # Coletor assíncrono via Steam Market
│   ├── dashboard/
│   │   └── app.py                  # Dashboard Streamlit
│   ├── api/
│   │   └── main.py                 # API REST (FastAPI)
│   ├── models/
│   │   └── database.py             # Modelos SQLAlchemy (Skin, Price, Alert)
│   ├── schemas/
│   │   └── skin_schemas.py         # Schemas Pydantic
│   └── services/
│       ├── steam_service.py        # Cliente Steam Market
│       └── rate_limiter.py         # Rate limiter adaptativo
├── data/
│   └── skins_list_en.csv           # Catálogo de skins
├── .streamlit/
│   └── config.toml
├── .env.example
└── requirements.txt
```

---

## Quickstart

### 1. Instalar dependências

```bash
pip install -r requirements.txt
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

### 3. Coletar dados

```bash
python -m src.collectors.steam_collector
```

Os dados são salvos em `data/steam_collection_{timestamp}.json`.

### 4. Rodar o dashboard

```bash
streamlit run src/dashboard/app.py
```

Acesse `http://localhost:8501`

### 5. Rodar a API (opcional)

```bash
uvicorn src.api.main:app --reload
```

Documentação em `http://localhost:8000/docs`

---

## APIs Utilizadas

| API | Custo | Status |
|-----|-------|--------|
| Steam Market (`/market/priceoverview`) | Gratuita | Funcionando |
| CSFloat API | Gratuita (com conta) | Planejado |
| Pricempire | Gratuito até 30k calls/mês | Planejado |

---

## Próximos Passos

- [ ] Integrar CSFloat API (float values + listings)
- [ ] Integrar Pricempire (comparação de preços entre marketplaces)
- [ ] Scheduler automático de coleta (APScheduler)
- [ ] Alertas de preço via Discord/Telegram
- [ ] Deploy no Railway ou Render

---

## Autor

**Gleidison Jr** — [LinkedIn](https://linkedin.com/in/gleidisonjr) · [GitHub](https://github.com/Gleidisonjr)
