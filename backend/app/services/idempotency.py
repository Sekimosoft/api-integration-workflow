from app.models.schemas import LeadHandoffResponse


class IdempotencyStore:
    def __init__(self) -> None:
        self._store: dict[str, LeadHandoffResponse] = {}

    def get(self, key: str) -> LeadHandoffResponse | None:
        return self._store.get(key)

    def set(self, key: str, response: LeadHandoffResponse) -> None:
        self._store[key] = response

    def clear(self) -> None:
        self._store.clear()


idempotency_store = IdempotencyStore()
