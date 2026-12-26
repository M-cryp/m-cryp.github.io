"""Runs the site on this computer.

Browsers do not load JavaScript modules straight from a folder, so the site needs a small server.
This one also tells the browser never to keep old copies, so a refresh always shows your last edit.
"""
import http.server
import sys
import webbrowser
from pathlib import Path

PORT = 5500
ADDRESS = f"http://localhost:{PORT}/"
ROOT = Path(__file__).resolve().parent.parent


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False  # a second copy should say the port is taken, not share it


def main():
    try:
        server = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"The site is already running, or another program uses port {PORT}: {ADDRESS}", flush=True)
        if "--no-browser" not in sys.argv:
            webbrowser.open(ADDRESS)
        return
    print(f"Site running at {ADDRESS}  (Ctrl+C stops it)", flush=True)
    if "--no-browser" not in sys.argv:
        webbrowser.open(ADDRESS)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("Stopped.")


if __name__ == "__main__":
    main()
