from __future__ import annotations

import hmac
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

from .sandbox import RunnerError, evaluate

MAX_BODY_BYTES = 80 * 1024
SLOTS = threading.BoundedSemaphore(int(os.environ.get("PATCHFORGE_RUNNER_CONCURRENCY", "2")))


class Handler(BaseHTTPRequestHandler):
    server_version = "PatchForgeRunner/0.1"

    def _send(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        if self.path != "/healthz":
            self._send(404, {"error": "not_found"})
            return
        self._send(200, {"status": "ok", "service": "patchforge-runner"})

    def do_POST(self) -> None:
        if self.path != "/v1/evaluations":
            self._send(404, {"error": "not_found"})
            return

        expected = os.environ.get("PATCHFORGE_RUNNER_TOKEN", "")
        supplied = self.headers.get("Authorization", "")
        if not expected or not hmac.compare_digest(supplied, f"Bearer {expected}"):
            self._send(401, {"error": "unauthorized"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send(400, {"error": "invalid_content_length"})
            return
        if length <= 0 or length > MAX_BODY_BYTES:
            self._send(413, {"error": "request_too_large"})
            return

        try:
            payload = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._send(400, {"error": "invalid_json"})
            return
        if not isinstance(payload, dict):
            self._send(400, {"error": "invalid_request"})
            return

        challenge_id = payload.get("challengeId")
        patch = payload.get("patch")
        if not isinstance(challenge_id, str) or not isinstance(patch, str):
            self._send(400, {"error": "challengeId_and_patch_required"})
            return
        if not SLOTS.acquire(blocking=False):
            self._send(429, {"error": "runner_at_capacity", "retryable": True})
            return

        try:
            source_root = os.environ.get("PATCHFORGE_SOURCE_ROOT", "")
            if not source_root:
                self._send(503, {"error": "runner_source_not_configured"})
                return
            result = evaluate(challenge_id, patch, Path(source_root))
            self._send(200, {"evaluation": result})
        except RunnerError as exc:
            self._send(400, {"error": str(exc)})
        except Exception:
            # Do not return host paths, command details, or tracebacks to callers.
            self._send(500, {"error": "runner_internal_error"})
        finally:
            SLOTS.release()

    def log_message(self, _format: str, *_args: object) -> None:
        # Never log request bodies or authorization headers.
        return


def main() -> None:
    token = os.environ.get("PATCHFORGE_RUNNER_TOKEN", "")
    if len(token) < 32:
        raise SystemExit("PATCHFORGE_RUNNER_TOKEN must be at least 32 characters.")
    host = os.environ.get("PATCHFORGE_RUNNER_HOST", "127.0.0.1")
    port = int(os.environ.get("PATCHFORGE_RUNNER_PORT", "8787"))
    server = ThreadingHTTPServer((host, port), Handler)
    print(f"PatchForge runner listening on {host}:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
