"""Loopback-only viewer. Never expose the working tree."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import shutil
class Viewer(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] not in ('/', '/Kop01.html'):
            return self.send_error(404)
        page = Path(__file__).with_name('Kop01.html')
        with page.open('rb') as f:
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Cache-Control','no-store')
            self.send_header('Content-Length',str(page.stat().st_size))
            self.end_headers()
            if self.command == 'GET':
                shutil.copyfileobj(f,self.wfile)
    do_HEAD=do_GET
if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1',8768),Viewer).serve_forever()
