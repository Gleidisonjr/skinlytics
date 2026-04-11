#!/usr/bin/env python3
"""
Steam Market Collector — coleta preços de skins CS2 via Steam Market API.

Salva os dados em data/steam_collection_{timestamp}.json para uso pelo dashboard.
Rate limit respeitado: 1 request/segundo (60/min).
"""

import asyncio
import aiohttp
import json
import time
import logging
import os
import csv
from datetime import datetime
from typing import Dict, List, Optional

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('data/steam_collector.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

STEAM_MARKET_URL = "https://steamcommunity.com/market/priceoverview/"
STEAM_DELAY = 1.2  # segundos entre requests
STEAM_MAX_PER_MIN = 50  # margem de segurança abaixo do limite de 60/min

POPULAR_SKINS = [
    "AK-47 | Redline (Field-Tested)",
    "AK-47 | Redline (Minimal Wear)",
    "AK-47 | Redline (Factory New)",
    "M4A4 | Desolate Space (Field-Tested)",
    "M4A4 | Desolate Space (Minimal Wear)",
    "AWP | Dragon Lore (Factory New)",
    "AWP | Dragon Lore (Minimal Wear)",
    "AWP | Dragon Lore (Field-Tested)",
    "M4A1-S | Hyper Beast (Field-Tested)",
    "M4A1-S | Hyper Beast (Minimal Wear)",
    "M4A1-S | Hyper Beast (Factory New)",
    "USP-S | Kill Confirmed (Field-Tested)",
    "USP-S | Kill Confirmed (Minimal Wear)",
    "USP-S | Kill Confirmed (Factory New)",
    "Glock-18 | Water Elemental (Field-Tested)",
    "Glock-18 | Water Elemental (Minimal Wear)",
    "Desert Eagle | Golden Koi (Field-Tested)",
    "Desert Eagle | Golden Koi (Factory New)",
    "Karambit | Fade (Factory New)",
    "Karambit | Fade (Minimal Wear)",
    "M9 Bayonet | Marble Fade (Factory New)",
    "M9 Bayonet | Marble Fade (Minimal Wear)",
    "Butterfly Knife | Fade (Factory New)",
    "Butterfly Knife | Fade (Minimal Wear)",
    "AK-47 | Case Hardened (Field-Tested)",
    "AK-47 | Asiimov (Field-Tested)",
    "AWP | Asiimov (Field-Tested)",
    "AWP | Fever Dream (Factory New)",
    "M4A4 | Howl (Field-Tested)",
    "Desert Eagle | Blaze (Factory New)",
]


class SteamCollector:
    def __init__(self):
        self.session: Optional[aiohttp.ClientSession] = None
        self._requests_this_minute = 0
        self._minute_start = time.time()

    async def __aenter__(self):
        self.session = aiohttp.ClientSession(
            timeout=aiohttp.ClientTimeout(total=30),
            headers={"User-Agent": "Skinlytics/2.0 (Portfolio Project)"}
        )
        return self

    async def __aexit__(self, *args):
        if self.session:
            await self.session.close()

    async def _wait_rate_limit(self):
        now = time.time()
        if now - self._minute_start >= 60:
            self._requests_this_minute = 0
            self._minute_start = now

        if self._requests_this_minute >= STEAM_MAX_PER_MIN:
            wait = 60 - (now - self._minute_start)
            if wait > 0:
                logger.info(f"Rate limit: aguardando {wait:.1f}s")
                await asyncio.sleep(wait)
            self._requests_this_minute = 0
            self._minute_start = time.time()

        self._requests_this_minute += 1
        await asyncio.sleep(STEAM_DELAY)

    async def fetch_price(self, market_hash_name: str) -> Optional[Dict]:
        await self._wait_rate_limit()
        params = {"appid": "730", "currency": "1", "market_hash_name": market_hash_name}
        try:
            async with self.session.get(STEAM_MARKET_URL, params=params) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    if data.get("success"):
                        return data
                    logger.warning(f"Steam: success=False para {market_hash_name}")
                else:
                    logger.warning(f"Steam: HTTP {resp.status} para {market_hash_name}")
        except Exception as e:
            logger.error(f"Erro ao buscar {market_hash_name}: {e}")
        return None

    def _load_skins_from_csv(self, csv_path: str = "data/skins_list_en.csv") -> List[str]:
        if not os.path.exists(csv_path):
            return []
        skins = []
        with open(csv_path, "r", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                name = row.get("market_hash_name", "").strip()
                if name:
                    skins.append(name)
        logger.info(f"CSV carregado: {len(skins)} skins")
        return skins

    def _parse_price(self, price_str: str) -> float:
        if not price_str:
            return 0.0
        try:
            return float(price_str.replace("$", "").replace(",", "").strip())
        except ValueError:
            return 0.0

    async def collect(self, max_skins: int = 50) -> Dict:
        csv_skins = self._load_skins_from_csv()
        skin_list = (csv_skins or POPULAR_SKINS)[:max_skins]

        logger.info(f"Iniciando coleta de {len(skin_list)} skins...")
        skins_data: Dict[str, Dict] = {}

        for i, name in enumerate(skin_list):
            raw = await self.fetch_price(name)
            if raw:
                median = self._parse_price(raw.get("median_price", "0"))
                lowest = self._parse_price(raw.get("lowest_price", "0"))
                skins_data[name] = {
                    "median_price": median,
                    "lowest_price": lowest,
                    "volume": raw.get("volume", "0"),
                    "best_price": median if median > 0 else lowest,
                    "collected_at": datetime.now().isoformat(),
                }
                logger.info(f"  [{i+1}/{len(skin_list)}] {name[:45]} — ${skins_data[name]['best_price']:.2f}")
            else:
                logger.warning(f"  [{i+1}/{len(skin_list)}] {name[:45]} — sem dados")

        return {
            "metadata": {
                "total_requested": len(skin_list),
                "total_collected": len(skins_data),
                "source": "steam_market",
                "collected_at": datetime.now().isoformat(),
            },
            "skins": skins_data,
        }

    def save(self, data: Dict, output_dir: str = "data") -> str:
        os.makedirs(output_dir, exist_ok=True)
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        path = os.path.join(output_dir, f"steam_collection_{timestamp}.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        logger.info(f"Dados salvos em {path}")
        return path


async def main():
    async with SteamCollector() as collector:
        data = await collector.collect(max_skins=30)
        if data["metadata"]["total_collected"] > 0:
            path = collector.save(data)
            logger.info(f"Coleta concluída: {data['metadata']['total_collected']} skins → {path}")
        else:
            logger.error("Nenhum dado coletado.")


if __name__ == "__main__":
    asyncio.run(main())
