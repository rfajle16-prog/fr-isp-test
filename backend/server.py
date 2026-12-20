#!/usr/bin/env python3
"""Lightweight zero-dependency local server for FR ISP Test."""

import argparse
import functools
import json
import os
import time
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

WWW_DIR = os.path.realpath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www")
)
MAX_DOWNLOAD_BYTES = 25 * 1024 * 1024
MAX_UPLOAD_BYTES = 30 * 1024 * 1024
CHUNK_SIZE = 65536


class ReusableThreadingServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


class FRISPHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, HEAD, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Cache-Control")
        super().end_headers()

    def log_message(self, format, *args):
        # Keep Termux logs concise
        print(f"[FR-ISP] {self.address_string()} - {format % args}")

    def _send_json(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        route = parsed.path

        if route == "/health":
            return self._send_json(
                200,
                {
                    "status": "ok",
                    "service": "fr-isp-test-local",
                    "ts": int(time.time() * 1000),
                },
            )

        if route == "/ping":
            return self._send_json(
                200, {"ok": True, "ts": int(time.time() * 1000)}
            )

        if route == "/download":
            qs = parse_qs(parsed.query)
            try:
                req_bytes = int(qs.get("bytes", ["2097152"])[0])
            except ValueError:
                req_bytes = 2097152
            size = max(1024, min(req_bytes, MAX_DOWNLOAD_BYTES))
            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Length", str(size))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            block = b"F" * CHUNK_SIZE
            remaining = size
            try:
                while remaining > 0:
                    chunk = block if remaining >= CHUNK_SIZE else block[:remaining]
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
            except (BrokenPipeError, ConnectionResetError):
                pass
            return

        if route == "/isp":
            return self._send_json(200, fetch_isp_metadata())

        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/upload":
            return self._send_json(404, {"error": "Not found"})

        try:
            content_len = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            content_len = 0

        if content_len > MAX_UPLOAD_BYTES:
            return self._send_json(413, {"error": "Payload too large"})

        received = 0
        try:
            remaining = content_len
            while remaining > 0:
                chunk = self.rfile.read(min(CHUNK_SIZE, remaining))
                if not chunk:
                    break
                received += len(chunk)
                remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            return

        return self._send_json(
            200, {"ok": True, "received_bytes": received, "ts": int(time.time() * 1000)}
        )


def fetch_isp_metadata():
    # On-demand lookup only; no background polling
    for url, kind in [
        ("https://ipwho.is/", "ipwho"),
        ("https://ipinfo.io/json", "ipinfo"),
    ]:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "FR-ISP-Test/1.0"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8", "ignore"))
            if kind == "ipwho" and data.get("success", True):
                conn = data.get("connection", {})
                return {
                    "ok": True,
                    "source": "ipwho.is",
                    "isp": conn.get("isp") or conn.get("org") or "Unknown",
                    "asn": f"AS{conn['asn']}" if conn.get("asn") else "",
                    "country": data.get("country_code", ""),
                }
            if kind == "ipinfo" and data.get("org"):
                parts = str(data.get("org", "")).split(" ", 1)
                return {
                    "ok": True,
                    "source": "ipinfo.io",
                    "isp": parts[1] if len(parts) > 1 else parts[0],
                    "asn": parts[0] if parts[0].startswith("AS") else "",
                    "country": data.get("country", ""),
                }
        except Exception:
            continue
    return {"ok": False, "source": "none", "isp": "", "asn": "", "country": ""}


def main():
    parser = argparse.ArgumentParser(description="FR ISP Test Local Server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()

    handler = functools.partial(FRISPHandler, directory=WWW_DIR)
    server = ReusableThreadingServer((args.host, args.port), handler)
    print(f"FR ISP Test server running at http://{args.host}:{args.port} (www={WWW_DIR})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
