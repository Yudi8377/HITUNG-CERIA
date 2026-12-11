#!/usr/bin/env python3
"""
serve8080.py — server statis untuk preview Hitung Ceria.
Kenapa bukan `python3 -m http.server`:
  - http.server single-threaded → deadlock saat browser membuka banyak berkas sekaligus
  - tidak mendukung HTTP Range → audio/video tidak bisa di-seek / kadang gagal diputar
  - cache agresif → perubahan berkas tidak terlihat saat pengembangan
Server ini: threaded, mendukung Range, no-store, tanpa X-Frame-Options
(supaya bisa tampil di iframe preview), bind 0.0.0.0.
"""
import os, re, sys, posixpath
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

ROOT = sys.argv[1] if len(sys.argv) > 1 else "/home/user/hitung-ceria/app"
PORT = int(sys.argv[2] if len(sys.argv) > 2 else 8080)


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    # ---------- util ----------
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Access-Control-Allow-Origin", "*")
        # sengaja TIDAK mengirim X-Frame-Options / CSP frame-ancestors
        super().end_headers()

    def log_message(self, fmt, *args):
        pass  # jangan banjiri log

    def translate_path(self, path):
        # buang query/fragment, cegah keluar dari ROOT
        p = unquote(urlsplit(path).path)
        p = posixpath.normpath(p).lstrip("/")
        if p.startswith("../"):
            return os.path.join(ROOT, "index.html")
        return os.path.join(ROOT, p) if p else os.path.join(ROOT, "index.html")

    # ---------- HTTP Range (audio/video/PDF) ----------
    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            # arahkan ke index.html bila ada
            if os.path.exists(os.path.join(path, "index.html")):
                path = os.path.join(path, "index.html")
            else:
                return super().send_head()

        if not os.path.exists(path):
            # SPA-friendly: halaman tak dikenal → 404 sederhana
            self.send_error(404, "Berkas tidak ditemukan")
            return None

        rng = self.headers.get("Range")
        if not rng:
            return super().send_head()

        try:
            size = os.path.getsize(path)
            m = re.match(r"bytes=(\d*)-(\d*)", rng.strip())
            if not m:
                return super().send_head()
            start = int(m.group(1)) if m.group(1) else 0
            end = int(m.group(2)) if m.group(2) else size - 1
            end = min(end, size - 1)
            if start > end:
                self.send_error(416, "Range tidak valid")
                return None
            f = open(path, "rb")
            f.seek(start)
            self.send_response(206)
            self.send_header("Content-Type", self.guess_type(path))
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(end - start + 1))
            self.end_headers()
            self._sisa = end - start + 1
            return f
        except Exception:
            return super().send_head()

    def do_GET(self):
        f = self.send_head()
        if f is None:
            return
        try:
            sisa = getattr(self, "_sisa", None)
            if sisa is None:
                self.copyfile(f, self.wfile)
            else:
                while sisa > 0:
                    chunk = f.read(min(65536, sisa))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    sisa -= len(chunk)
                self._sisa = None
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            try:
                f.close()
            except Exception:
                pass


if __name__ == "__main__":
    os.chdir(ROOT)
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    srv.daemon_threads = True
    print(f"menyajikan {ROOT} di http://0.0.0.0:{PORT}", flush=True)
    srv.serve_forever()
