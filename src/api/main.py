from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
import logging

from src.models.database import get_session, Skin, Price
from src.services.steam_service import SteamMarketService
from src.schemas.skin_schemas import SkinResponse, PriceResponse, SkinSearchResponse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Skinlytics API",
    description="API para rastreamento de preços de skins CS2 via Steam Market",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

steam_service = SteamMarketService()


@app.get("/")
async def root():
    return {"message": "Skinlytics API", "status": "running", "version": "2.0.0"}


@app.get("/skins", response_model=List[SkinResponse])
async def get_skins(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    weapon: Optional[str] = None,
    db: Session = Depends(get_session),
):
    """Lista skins com filtros opcionais."""
    query = db.query(Skin)
    if weapon:
        query = query.filter(Skin.item_name.ilike(f"%{weapon}%"))
    return query.offset(skip).limit(limit).all()


@app.get("/skins/search/{query}", response_model=List[SkinSearchResponse])
async def search_skins(query: str, limit: int = Query(20, ge=1, le=100), db: Session = Depends(get_session)):
    """Busca skins por nome."""
    return db.query(Skin).filter(Skin.market_hash_name.ilike(f"%{query}%")).limit(limit).all()


@app.get("/skins/{skin_id}", response_model=SkinResponse)
async def get_skin(skin_id: int, db: Session = Depends(get_session)):
    skin = db.query(Skin).filter(Skin.id == skin_id).first()
    if not skin:
        raise HTTPException(status_code=404, detail="Skin não encontrada")
    return skin


@app.get("/skins/{skin_id}/prices", response_model=List[PriceResponse])
async def get_skin_prices(
    skin_id: int,
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_session),
):
    """Histórico de preços de uma skin."""
    from datetime import datetime, timedelta
    cutoff = datetime.utcnow() - timedelta(days=days)
    prices = (
        db.query(Price)
        .filter(Price.skin_id == skin_id, Price.collected_at >= cutoff)
        .order_by(Price.collected_at.desc())
        .all()
    )
    if not prices:
        raise HTTPException(status_code=404, detail="Nenhum dado de preço encontrado")
    return prices


@app.post("/skins/{skin_id}/refresh-price")
async def refresh_skin_price(skin_id: int, db: Session = Depends(get_session)):
    """Busca o preço atual no Steam e salva no banco."""
    skin = db.query(Skin).filter(Skin.id == skin_id).first()
    if not skin:
        raise HTTPException(status_code=404, detail="Skin não encontrada")

    price_data = steam_service.get_skin_price(skin.market_hash_name)
    if not price_data:
        raise HTTPException(status_code=502, detail="Não foi possível buscar preço no Steam")

    new_price = Price(
        skin_id=skin_id,
        source=price_data["source"],
        price_median=price_data["price_median"],
        price_min=price_data["price_min"],
        price_max=price_data["price_max"],
        volume=price_data["volume"],
        currency=price_data["currency"],
        collected_at=price_data["collected_at"],
    )
    db.add(new_price)
    db.commit()
    db.refresh(new_price)
    return {"message": "Preço atualizado", "price": price_data}


@app.get("/stats")
async def get_stats(db: Session = Depends(get_session)):
    from datetime import datetime, timedelta
    total_skins = db.query(Skin).count()
    total_prices = db.query(Price).count()
    today = datetime.utcnow().date()
    prices_today = db.query(Price).filter(Price.collected_at >= today).count()
    return {
        "total_skins": total_skins,
        "total_prices": total_prices,
        "prices_today": prices_today,
        "last_updated": datetime.utcnow().isoformat(),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
