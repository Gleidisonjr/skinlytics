"""
Rate Limiter adaptativo com backoff exponencial.
Usado pelos coletores para respeitar limites das APIs.
"""

import asyncio
import time
import logging
from datetime import datetime, timedelta
from typing import Optional
from dataclasses import dataclass

logger = logging.getLogger(__name__)


@dataclass
class RateLimitState:
    limit: Optional[int] = None
    remaining: Optional[int] = None
    reset_at: Optional[datetime] = None
    retry_after: Optional[int] = None


class AdaptiveRateLimiter:
    """
    Rate limiter que se ajusta automaticamente com base nos headers de resposta das APIs.
    Suporta backoff exponencial em erros e redução gradual do delay em sucessos.
    """

    def __init__(
        self,
        initial_delay: float = 1.0,
        max_delay: float = 60.0,
        backoff_factor: float = 1.5,
    ):
        self.initial_delay = initial_delay
        self.current_delay = initial_delay
        self.max_delay = max_delay
        self.backoff_factor = backoff_factor

        self._last_request = 0.0
        self._throttled_until: Optional[datetime] = None
        self._state = RateLimitState()

        self._total = 0
        self._successes = 0
        self._throttled_count = 0

    async def acquire(self) -> None:
        """Aguarda até ser seguro fazer a próxima requisição."""
        if self._throttled_until and datetime.now() < self._throttled_until:
            wait = (self._throttled_until - datetime.now()).total_seconds()
            logger.warning(f"Throttled — aguardando {wait:.1f}s")
            await asyncio.sleep(wait)
            self._throttled_until = None
            self._throttled_count += 1

        elapsed = time.time() - self._last_request
        if elapsed < self.current_delay:
            await asyncio.sleep(self.current_delay - elapsed)

        self._last_request = time.time()
        self._total += 1

    def on_success(self) -> None:
        self._successes += 1
        if self.current_delay > self.initial_delay:
            self.current_delay = max(self.current_delay * 0.95, self.initial_delay)

    def on_error(self, status_code: int = 0) -> None:
        if status_code in (429, 502, 503, 504):
            self.current_delay = min(self.current_delay * self.backoff_factor, self.max_delay)
            logger.warning(f"HTTP {status_code} — delay aumentado para {self.current_delay:.1f}s")
            if status_code == 429:
                self._throttled_until = datetime.now() + timedelta(seconds=self.current_delay)

    def process_headers(self, headers: dict) -> None:
        """Lê headers padrão de rate limit (X-RateLimit-*) e ajusta o limiter."""
        mapping = {
            "x-ratelimit-remaining": "remaining",
            "ratelimit-remaining": "remaining",
            "x-ratelimit-limit": "limit",
            "ratelimit-limit": "limit",
            "retry-after": "retry_after",
        }
        for header, attr in mapping.items():
            val = headers.get(header) or headers.get(header.upper())
            if val:
                try:
                    setattr(self._state, attr, int(val))
                except ValueError:
                    pass

        if self._state.retry_after:
            self._throttled_until = datetime.now() + timedelta(seconds=self._state.retry_after)
        elif self._state.remaining == 0 and self._state.reset_at:
            self._throttled_until = self._state.reset_at

    @property
    def stats(self) -> dict:
        return {
            "total_requests": self._total,
            "successful": self._successes,
            "throttled": self._throttled_count,
            "current_delay": self.current_delay,
        }
