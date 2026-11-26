from collections import deque
from threading import Lock
import time

from fastapi import HTTPException, Request, status


class InMemoryRateLimiter:
    def __init__(self, *, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: dict[str, deque[float]] = {}
        self._lock = Lock()

    def __call__(self, request: Request) -> None:
        now = time.monotonic()
        client_ip = request.client.host if request.client else "unknown"
        key = f"{request.url.path}:{client_ip}"
        cutoff = now - self.window_seconds

        with self._lock:
            for tracked_key, timestamps in list(self._requests.items()):
                while timestamps and timestamps[0] <= cutoff:
                    timestamps.popleft()
                if not timestamps:
                    del self._requests[tracked_key]

            if key not in self._requests and len(self._requests) >= 10000:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many authentication attempts. Try again later.",
                    headers={"Retry-After": str(self.window_seconds)},
                )
            requests = self._requests.setdefault(key, deque())
            if len(requests) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many authentication attempts. Try again later.",
                    headers={"Retry-After": str(self.window_seconds)},
                )
            requests.append(now)

    def clear(self) -> None:
        with self._lock:
            self._requests.clear()
