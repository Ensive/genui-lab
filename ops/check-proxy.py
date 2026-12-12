"""Check the supplied Caddyfile with an isolated, temporary loopback proxy."""
from contextlib import closing
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from socket import socket
from subprocess import Popen
from tempfile import TemporaryDirectory
from threading import Event, Thread
from time import sleep
import os
import sys

HOST = "127.0.0.1"
cancelled = Event()


class Upstream(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        self.send_response(200)
        if self.path == "/api/agent":
            self.send_header("Content-Type", "text/event-stream")
            self.end_headers()
            self.wfile.write(b"data: ready\n\n")
            self.wfile.flush()
            self.connection.settimeout(4)
            self.close_connection = True
            if not self.connection.recv(1):
                cancelled.set()
            return
        if self.path == "/pinned":
            self.send_header("Content-Security-Policy", "default-src 'none'")
        self.send_header("Content-Length", "0")
        self.end_headers()


def check(port):
    for path in ["/legacy", "/pinned", "/api/agent"]:
        with closing(HTTPConnection(HOST, port, timeout=3)) as client:
            client.request("GET", path, headers={"Accept-Encoding": "gzip"})
            with client.getresponse() as response:
                assert response.status == 200, response.status
                policies = response.headers.get_all("Content-Security-Policy")
                assert policies and len(policies) == 1, policies
                if path == "/legacy":
                    assert "sha256-UClicn+KHM7QEpLHP5uCzqJ7sbZQcWI6NrP5rRrK7zM=" in policies[0]
                elif path == "/pinned":
                    assert policies[0] == "default-src 'none'", policies
                else:
                    assert not response.headers.get("Content-Encoding")
                    assert response.readline() == b"data: ready\n"
    assert cancelled.wait(2), "Upstream stayed open after client cancellation"


def run(source):
    with TemporaryDirectory() as tmp, ThreadingHTTPServer((HOST, 0), Upstream) as httpd:
        with socket() as listener:
            listener.bind((HOST, 0))
            port = listener.getsockname()[1]
        assert source.startswith("genui.ensive.dev {") and source.count("127.0.0.1:8080") == 1
        config = source.replace("genui.ensive.dev", f"http://{HOST}:{port}")
        config = config.replace("127.0.0.1:8080", f"{HOST}:{httpd.server_port}")
        config = config.replace("/var/log/caddy/", tmp + "/")
        path = Path(tmp, "Caddyfile")
        path.write_text("{\n admin off\n auto_https off\n}\n" + config)
        Thread(target=httpd.serve_forever, daemon=True).start()
        env = dict(os.environ, XDG_CONFIG_HOME=tmp, XDG_DATA_HOME=tmp)
        proxy = Popen(["caddy", "run", "--config", str(path), "--adapter", "caddyfile"],
                      cwd=tmp, env=env)
        try:
            for _ in range(50):
                with socket() as probe:
                    if not probe.connect_ex((HOST, port)):
                        break
                sleep(0.1)
            check(port)
            print("Passed legacy CSP, release CSP, SSE delivery and upstream cancellation")
        finally:
            proxy.terminate()
            proxy.wait(timeout=5)
            httpd.shutdown()


if __name__ == "__main__":
    run(Path(sys.argv[1]).read_text())
