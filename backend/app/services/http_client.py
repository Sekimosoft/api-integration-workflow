import httpx

from app.config import Settings


class HttpClientError(Exception):
    def __init__(self, message: str, status_code: int | None = None, retryable: bool = False):
        super().__init__(message)
        self.status_code = status_code
        self.retryable = retryable


class HttpClient:
    def __init__(self, settings: Settings, transport: httpx.AsyncBaseTransport | None = None):
        self._settings = settings
        self._transport = transport

    async def post_json(
        self,
        path: str,
        payload: dict,
        *,
        retry_on_status: frozenset[int] = frozenset({503}),
    ) -> tuple[dict, int]:
        url = f"{self._settings.internal_api_base_url.rstrip('/')}{path}"
        timeout = httpx.Timeout(self._settings.http_timeout_seconds)
        last_error: HttpClientError | None = None
        max_attempts = self._settings.http_max_retries + 1

        async with httpx.AsyncClient(timeout=timeout, transport=self._transport) as client:
            for attempt in range(1, max_attempts + 1):
                try:
                    response = await client.post(url, json=payload)
                except httpx.TimeoutException as exc:
                    last_error = HttpClientError(
                        "External service request timed out.",
                        retryable=True,
                    )
                    if attempt >= max_attempts:
                        raise last_error from exc
                    continue
                except httpx.RequestError as exc:
                    last_error = HttpClientError(
                        "External service is unavailable.",
                        retryable=True,
                    )
                    if attempt >= max_attempts:
                        raise last_error from exc
                    continue

                if response.status_code < 400:
                    return response.json(), attempt

                detail = _safe_detail(response)
                retryable = response.status_code in retry_on_status

                if retryable and attempt < max_attempts:
                    last_error = HttpClientError(detail, response.status_code, retryable=True)
                    continue

                raise HttpClientError(
                    detail,
                    status_code=response.status_code,
                    retryable=retryable,
                )

        if last_error:
            raise last_error
        raise HttpClientError("External service request failed.")


def _safe_detail(response: httpx.Response) -> str:
    try:
        data = response.json()
        if isinstance(data, dict):
            detail = data.get("detail") or data.get("error")
            if isinstance(detail, str):
                return detail
            if isinstance(detail, list) and detail:
                first = detail[0]
                if isinstance(first, dict) and "msg" in first:
                    return str(first["msg"])
    except Exception:
        pass
    return f"External service returned status {response.status_code}."
