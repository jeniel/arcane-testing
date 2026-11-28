import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path(__file__).parent
DATA_FILE = Path(os.environ.get("DATA_DIR", BASE / "data")) / "todos.json"
PORT = int(os.environ.get("PORT", "8080"))
LOCK = threading.Lock()


def load():
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return []


def save(todos):
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = DATA_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(todos), encoding="utf-8")
    tmp.replace(DATA_FILE)


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body, ctype="application/json"):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def todo_id(self):
        prefix = "/api/todos/"
        tail = self.path[len(prefix):] if self.path.startswith(prefix) else ""
        return int(tail) if tail.isdecimal() else None

    def do_GET(self):
        if self.path == "/":
            self.reply(200, (BASE / "static" / "index.html").read_bytes(), "text/html")
        elif self.path == "/health":
            self.reply(200, {"status": "ok"})
        elif self.path == "/api/todos":
            with LOCK:
                self.reply(200, load())
        else:
            self.reply(404, {"error": "not found"})

    def do_POST(self):
        if self.path != "/api/todos":
            return self.reply(404, {"error": "not found"})
        if not self.headers.get("Content-Type", "").startswith("application/json"):
            return self.reply(415, {"error": "JSON only"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 4096:
                raise ValueError
            text = json.loads(self.rfile.read(length))["text"].strip()
            if not 0 < len(text) <= 200:
                raise ValueError
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.reply(400, {"error": "invalid input"})
        with LOCK:
            todos = load()
            todo = {"id": max((t["id"] for t in todos), default=0) + 1,
                    "text": text, "done": False}
            todos.append(todo)
            save(todos)
        self.reply(201, todo)

    def do_PATCH(self):
        """I-toggle ang done / hindi pa."""
        tid = self.todo_id()
        with LOCK:
            todos = load()
            for t in todos:
                if t["id"] == tid:
                    t["done"] = not t["done"]
                    save(todos)
                    return self.reply(200, t)
        self.reply(404, {"error": "not found"})

    def do_DELETE(self):
        tid = self.todo_id()
        with LOCK:
            todos = load()
            rest = [t for t in todos if t["id"] != tid]
            if len(rest) == len(todos):
                return self.reply(404, {"error": "not found"})
            save(rest)
        self.reply(200, {"deleted": tid})


if __name__ == "__main__":
    print(f"Tumatakbo sa port {PORT}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
