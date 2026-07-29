from __future__ import annotations

from collections import defaultdict, deque
from threading import Lock
import time
from uuid import uuid4

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from .config import Config
from .services.help_assistant import answer_help_question


assistant_bp = Blueprint("assistant", __name__)
_request_times: dict[str, deque[float]] = defaultdict(deque)
_rate_limit_lock = Lock()

MAX_MESSAGE_LENGTH = 2_000
MAX_CONTEXT_LENGTH = 500
MAX_HISTORY_ITEMS = 8
MAX_HISTORY_CONTENT_LENGTH = 2_000


def _consume_rate_limit(user_id: str) -> tuple[bool, int]:
    now = time.monotonic()
    window_start = now - 60

    with _rate_limit_lock:
        timestamps = _request_times[user_id]
        while timestamps and timestamps[0] < window_start:
            timestamps.popleft()

        if len(timestamps) >= Config.ASSISTANT_RATE_LIMIT_PER_MINUTE:
            retry_after = max(1, int(60 - (now - timestamps[0])))
            return False, retry_after

        timestamps.append(now)
        return True, 0


def _validate_history(value) -> tuple[list[dict[str, str]] | None, str | None]:
    if value is None:
        return [], None
    if not isinstance(value, list):
        return None, "History must be a list."

    normalized: list[dict[str, str]] = []
    for item in value[-MAX_HISTORY_ITEMS:]:
        if not isinstance(item, dict):
            return None, "Each history item must be an object."

        role = item.get("role")
        content = item.get("content")
        if role not in {"user", "assistant"} or not isinstance(content, str):
            return None, "History items require a valid role and text content."

        content = content.strip()
        if not content or len(content) > MAX_HISTORY_CONTENT_LENGTH:
            return None, (
                f"History messages must contain 1 to "
                f"{MAX_HISTORY_CONTENT_LENGTH} characters."
            )
        normalized.append({"role": role, "content": content})

    return normalized, None


@assistant_bp.get("/assistant/status")
@jwt_required()
def assistant_status():
    return jsonify(
        {
            "mode": "ai" if Config.OPENAI_API_KEY else "local",
            "model": Config.OPENAI_MODEL if Config.OPENAI_API_KEY else None,
            "remoteConfigured": bool(Config.OPENAI_API_KEY),
            "message": (
                "Secure server-side AI is connected."
                if Config.OPENAI_API_KEY
                else "Verified local CloudOps knowledge is ready."
            ),
        }
    )


@assistant_bp.post("/assistant/chat")
@jwt_required()
def assistant_chat():
    user_id = str(get_jwt_identity())
    allowed, retry_after = _consume_rate_limit(user_id)
    if not allowed:
        response = jsonify(
            {
                "error": (
                    "Too many assistant requests. Please wait a moment and try again."
                )
            }
        )
        response.status_code = 429
        response.headers["Retry-After"] = str(retry_after)
        return response

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON request body is required."}), 400

    message = data.get("message", "")
    if not isinstance(message, str):
        return jsonify({"error": "Message must be text."}), 400

    message = message.strip()
    if not message:
        return jsonify({"error": "Enter a question for CloudOps Guide."}), 400
    if len(message) > MAX_MESSAGE_LENGTH:
        return jsonify(
            {
                "error": (
                    f"Questions are limited to {MAX_MESSAGE_LENGTH} characters."
                )
            }
        ), 400

    page_context = data.get("pageContext", "")
    if not isinstance(page_context, str):
        return jsonify({"error": "Page context must be text."}), 400
    page_context = page_context.strip()
    if len(page_context) > MAX_CONTEXT_LENGTH:
        return jsonify(
            {
                "error": (
                    f"Page context is limited to {MAX_CONTEXT_LENGTH} characters."
                )
            }
        ), 400

    history, history_error = _validate_history(data.get("history"))
    if history_error:
        return jsonify({"error": history_error}), 400

    result = answer_help_question(
        message=message,
        history=history or [],
        page_context=page_context,
        user_id=user_id,
    )
    return jsonify(
        {
            **result,
            "requestId": uuid4().hex,
        }
    )
