"""Lightweight thread-safe per-IP + daily global rate limiter for AI/expensive endpoints."""

import os
import re
import threading
import time
from collections import deque
from django.http import JsonResponse

_LOCK = threading.Lock()
_IP_BUCKETS: dict[str, deque[float]] = {}
_GLOBAL_BUCKET: deque[float] = deque()

_AI_POST_PATTERNS = (
    re.compile(r"^/api/agent/(?:execute|pipeline/\d+)/?$"),
    re.compile(r"^/api/email/generate/?$"),
    re.compile(r"^/api/candidates/\d+/(?:summary|interview-questions)/?$"),
    re.compile(r"^/api/interview/questions/\d+/?$"),
    re.compile(r"^/api/resumes/upload(?:-path)?/?$"),
)


def _get_client_ip(request) -> str:
    xff = request.META.get("HTTP_X_FORWARDED_FOR")
    if xff:
        return xff.split(",")[0].strip() or "unknown"
    return request.META.get("REMOTE_ADDR") or "unknown"


def _prune(q: deque[float], cutoff: float) -> None:
    while q and q[0] < cutoff:
        q.popleft()


def _is_protected_endpoint(request) -> bool:
    if request.method != "POST":
        return False
    path = request.path_info or request.path or ""
    return any(pat.match(path) for pat in _AI_POST_PATTERNS)


def reset_rate_limits() -> None:
    """Clear rate-limit buckets (for testing)."""
    with _LOCK:
        _IP_BUCKETS.clear()
        _GLOBAL_BUCKET.clear()


class AIRateLimitMiddleware:
    """Protects LLM/upload endpoints from spam using per-IP hourly and global daily caps."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        enabled = os.environ.get("AI_RATE_LIMIT_ENABLED", "True").lower() in ("true", "1", "yes")
        if enabled and _is_protected_endpoint(request):
            per_ip_limit = int(os.environ.get("AI_RATE_LIMIT_PER_IP_HOUR", "15"))
            global_daily_limit = int(os.environ.get("AI_RATE_LIMIT_DAILY_GLOBAL", "120"))
            now = time.monotonic()
            ip = _get_client_ip(request)

            with _LOCK:
                _prune(_GLOBAL_BUCKET, now - 86400.0)
                if len(_GLOBAL_BUCKET) >= global_daily_limit:
                    retry_after = max(1, int(86400.0 - (now - _GLOBAL_BUCKET[0])))
                    resp = JsonResponse(
                        {"detail": "Daily AI demo limit reached. Please try again tomorrow."},
                        status=429,
                    )
                    resp["Retry-After"] = str(retry_after)
                    return resp

                ip_q = _IP_BUCKETS.setdefault(ip, deque())
                _prune(ip_q, now - 3600.0)
                if len(ip_q) >= per_ip_limit:
                    retry_after = max(1, int(3600.0 - (now - ip_q[0])))
                    resp = JsonResponse(
                        {"detail": f"Rate limit exceeded (max {per_ip_limit} AI actions/hour). Please try again shortly."},
                        status=429,
                    )
                    resp["Retry-After"] = str(retry_after)
                    return resp

                ip_q.append(now)
                _GLOBAL_BUCKET.append(now)

                # Keep IP table bounded on long-lived servers
                if len(_IP_BUCKETS) > 2000:
                    stale = [k for k, v in _IP_BUCKETS.items() if not v or v[-1] < now - 3600.0]
                    for k in stale[:500]:
                        _IP_BUCKETS.pop(k, None)

        return self.get_response(request)
