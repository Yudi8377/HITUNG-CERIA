#!/usr/bin/env python3
"""Standalone internal DEMO only; never serves repo or student data."""
import http.server
import pathlib
import functools
import argparse
parser = argparse.ArgumentParser()
parser.add_argument('--port', type=int, default=4190)
args = parser.parse_args()
root = pathlib.Path(__file__).resolve().parent.parent / 'internal/platform'
class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        super().end_headers()
http.server.ThreadingHTTPServer(('0.0.0.0', args.port), functools.partial(Handler, directory=str(root))).serve_forever()
